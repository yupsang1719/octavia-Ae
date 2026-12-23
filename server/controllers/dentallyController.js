import axios from 'axios'
import EmailTemplate from '../models/EmailTemplate.js'
import DentallyPatient from '../models/DentallyPatient.js'
import { sendTemplateEmail } from '../utils/email.js'

const BASE        = process.env.DENTALLY_BASE_URL || 'https://api.dentally.co/v1'
const authHeaders = () => ({
  Authorization: `Bearer ${process.env.DENTALLY_API_KEY}`,
  Accept: 'application/json',
  'User-Agent': 'OctaviaDental/1.0',
})

// Turn a failed Dentally request into a message an admin can act on.
function dentallyError(err) {
  const status = err.response?.status
  if (!status) return `Could not reach Dentally (${err.message})`
  if (status === 429) return 'Dentally rate limit reached. Wait a few minutes and try again.'
  if (status === 401) {
    const auth    = err.response.headers?.['www-authenticate'] || ''
    const expired = /expired/i.test(auth)
    return expired
      ? 'Dentally API token has expired. Create a new token in Dentally and update DENTALLY_API_KEY on the server.'
      : 'Dentally rejected the API token. Check DENTALLY_API_KEY on the server.'
  }
  const data = err.response.data || {}
  const msg  = data.error?.message || data.message || (typeof data.error === 'string' ? data.error : '') || err.message
  return `Dentally responded ${status}: ${msg}`
}

// ── Recent patients (from completed appointments) ─────────────────────────────

// Patient-friendly wording for Dentally appointment reasons, used in {{treatment}}.
const REASON_LABELS = {
  'hygiene':               'hygiene appointment',
  'exam':                  'check-up',
  'exam and hygiene':      'check-up and hygiene appointment',
  'exam + scale & polish': 'check-up and hygiene appointment',
  'continuing treatment':  'treatment',
  'emergency':             'emergency appointment',
  'review':                'review appointment',
  'implant consultation':  'implant consultation',
  'rct final':             'root canal treatment',
  'other':                 'appointment',
}
const friendlyReason = reason =>
  REASON_LABELS[(reason || '').trim().toLowerCase()] || (reason ? reason.trim().toLowerCase() : 'appointment')

const titleCase = s => (s || '').trim().toLowerCase().replace(/(^|[\s-])\p{L}/gu, m => m.toUpperCase())

// "Dr Ana Biel" from Dentally's practitioner record (drops "- Ex", fixes ALL CAPS).
// Only dentists get their title; therapists/hygienists are shown by name.
function clinicianName(p) {
  const u     = p?.user || {}
  const clean = v => titleCase((v || '').replace(/\s*-\s*ex\s*$/i, ''))
  const name  = `${clean(u.first_name)} ${clean(u.last_name)}`.trim()
  const title = (u.title || '').trim().replace(/\.$/, '')
  return /^dr$/i.test(title) ? `Dr ${name}` : name
}

async function dentallyGetAll(path, key, params, maxPages = 20) {
  let page = 1, all = []
  while (true) {
    const { data, headers } = await axios.get(`${BASE}${path}`, {
      headers: authHeaders(), params: { ...params, per_page: 100, page }, timeout: 20000,
    })
    trackRate(headers)
    all = all.concat(data[key] || [])
    const totalPages = data.meta?.total_pages || 1
    if (page >= totalPages || page >= maxPages) break
    page++
  }
  return all
}

// Dentally allows 100 requests per hour for the whole practice (all tokens share it).
// Patient details are cached in MongoDB for 30 days; new lookups stop while some
// allowance is left for other admin pages.
const PATIENT_CACHE_MS   = 30 * 24 * 60 * 60 * 1000
const RESERVE_REQUESTS   = 10
const rateLimit          = { remaining: null, reset: null }
function trackRate(headers = {}) {
  if (headers['x-ratelimit-remaining'] != null) rateLimit.remaining = Number(headers['x-ratelimit-remaining'])
  if (headers['x-ratelimit-reset'] != null)     rateLimit.reset     = Number(headers['x-ratelimit-reset']) * 1000
}

let practitionerCache = { list: null, at: 0 }
async function getPractitioners() {
  if (practitionerCache.list && Date.now() - practitionerCache.at < 24 * 60 * 60 * 1000) return practitionerCache.list
  const list = await dentallyGetAll('/practitioners', 'practitioners', {}, 5)
  practitionerCache = { list, at: Date.now() }
  return list
}

// Patients with a completed appointment between `from` and `to` (Date objects),
// newest visit first, with their latest treatment and clinician for personalisation.
async function fetchRecentPatients(from, to) {
  let appointments, practitioners
  try {
    [appointments, practitioners] = await Promise.all([
      dentallyGetAll('/appointments', 'appointments', { after: from.toISOString(), before: to.toISOString() }),
      getPractitioners(),
    ])
  } catch (err) {
    const message = dentallyError(err)
    console.error('[Dentally] Appointments error:', message)
    throw new Error(message)
  }

  const clinicians = new Map(practitioners.map(p => [p.id, clinicianName(p)]))

  // Latest completed appointment per patient
  const latest = new Map()
  for (const a of appointments) {
    if (a.state !== 'Completed' || !a.patient_id) continue
    const prev = latest.get(a.patient_id)
    const visits = (prev?.visits || 0) + 1
    if (!prev || new Date(a.start_time) > new Date(prev.appt.start_time)) latest.set(a.patient_id, { appt: a, visits })
    else prev.visits = visits
  }

  // Newest visits first, so if the hourly allowance runs out the most recent patients are filled in
  const ids = [...latest.keys()].sort((a, b) => new Date(latest.get(b).appt.start_time) - new Date(latest.get(a).appt.start_time))
  const cached = new Map(
    (await DentallyPatient.find({ dentallyId: { $in: ids }, fetchedAt: { $gt: new Date(Date.now() - PATIENT_CACHE_MS) } }).lean())
      .map(d => [d.dentallyId, d])
  )

  let pending = 0
  for (const id of ids) {
    if (cached.has(id)) continue
    if (rateLimit.remaining !== null && rateLimit.remaining <= RESERVE_REQUESTS) { pending++; continue }
    try {
      const { data, headers } = await axios.get(`${BASE}/patients/${id}`, { headers: authHeaders(), timeout: 15000 })
      trackRate(headers)
      const p = data.patient || data
      const doc = {
        dentallyId: p.id, firstName: p.first_name, preferredName: p.preferred_name, lastName: p.last_name,
        email: p.email_address, phone: p.mobile_phone, marketing: p.marketing === true,
        useEmail: p.use_email !== false, active: p.active !== false, fetchedAt: new Date(),
      }
      await DentallyPatient.updateOne({ dentallyId: p.id }, { $set: doc }, { upsert: true })
      cached.set(id, doc)
    } catch (err) {
      const status = err.response?.status
      if (status === 401) throw new Error(dentallyError(err))
      if (status === 429) { rateLimit.remaining = 0; pending++; continue }
      // any other error: skip this patient
    }
  }

  const patients = ids
    .map(id => cached.get(id))
    .filter(p => p && p.active && p.email && p.useEmail)
    .map(p => {
      const { appt, visits } = latest.get(p.dentallyId)
      const first = titleCase(p.preferredName || p.firstName)
      return {
        id:               String(p.dentallyId),
        firstName:        first,
        lastName:         titleCase(p.lastName),
        name:             `${first} ${titleCase(p.lastName)}`.trim(),
        email:            p.email,
        phone:            p.phone || '',
        marketingConsent: p.marketing === true,
        lastVisit:        appt.start_time,
        lastTreatment:    friendlyReason(appt.reason),
        lastReason:       appt.reason || '',
        lastClinician:    clinicians.get(appt.practitioner_id) || titleCase(appt.practitioner_name),
        visits,
      }
    })

  return { patients, pending, resetAt: pending && rateLimit.reset ? new Date(rateLimit.reset).toISOString() : null }
}

// Personal merge values for one patient (bulk and single sends).
export function patientVars(patient) {
  return {
    firstName: patient.firstName || (patient.name || '').split(' ')[0],
    treatment: patient.lastTreatment || '',
    clinician: patient.lastClinician || '',
    visitDate: patient.lastVisit
      ? new Date(patient.lastVisit).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'Europe/London' })
      : '',
  }
}

export async function getSlots(req, res) {
  if (!process.env.DENTALLY_API_KEY) {
    return res.json({ slots: [], message: 'Dentally not configured' })
  }
  try {
    const { data } = await axios.get(`${BASE}/availability`, {
      headers: authHeaders(),
      params: req.query,
    })
    res.json(data)
  } catch {
    res.status(502).json({ error: 'Failed to fetch slots from Dentally' })
  }
}

export async function bookAppointment(req, res) {
  if (!process.env.DENTALLY_API_KEY) {
    return res.status(503).json({ error: 'Dentally not configured' })
  }
  try {
    const { data } = await axios.post(`${BASE}/appointments`, req.body, {
      headers: authHeaders(),
    })
    res.status(201).json(data)
  } catch {
    res.status(502).json({ error: 'Failed to book appointment via Dentally' })
  }
}

// GET /api/dentally/patients?from=YYYY-MM-DD&to=YYYY-MM-DD  (default: last 30 days)
export async function getMarketingPatients(req, res) {
  if (!process.env.DENTALLY_API_KEY) {
    return res.json({ patients: [], configured: false })
  }
  const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '')
  const to   = isDate(req.query.to)   ? new Date(`${req.query.to}T23:59:59Z`)   : new Date()
  const from = isDate(req.query.from) ? new Date(`${req.query.from}T00:00:00Z`) : new Date(to.getTime() - 30 * 864e5)
  if (from > to)                        return res.status(400).json({ error: 'Start date must be before end date.' })
  if (to - from > 366 * 864e5)          return res.status(400).json({ error: 'Choose a range of a year or less.' })
  try {
    const { patients, pending, resetAt } = await fetchRecentPatients(from, to)
    res.json({ patients, pending, resetAt, configured: true, from: from.toISOString(), to: to.toISOString() })
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
}

export async function getPatientAppointments(req, res) {
  if (!process.env.DENTALLY_API_KEY) return res.status(503).json({ error: 'Dentally not configured' })
  try {
    const { data } = await axios.get(`${BASE}/appointments`, {
      headers: authHeaders(),
      params:  { patient_id: req.params.id, per_page: 50 },
      timeout: 15000,
    })

    const appointments = (data.appointments || [])
      .filter(a => !a.cancelled_at && !a.did_not_attend_at)
      .map(a => ({
        id:        a.id,
        date:      a.start_time,
        treatment: a.reason || '',
        clinician: titleCase((a.practitioner_name || '').replace(/\s*-\s*ex\s*$/i, '')),
        status:    a.state || '',
      }))

    const now  = new Date()
    const past = appointments
      .filter(a => new Date(a.date) < now)
      .sort((a, b) => new Date(b.date) - new Date(a.date))
    const upcoming = appointments
      .filter(a => new Date(a.date) >= now)
      .sort((a, b) => new Date(a.date) - new Date(b.date))

    res.json({ past, upcoming })
  } catch (err) {
    res.status(502).json({ error: dentallyError(err) })
  }
}

export async function sendSingle(req, res) {
  const { patient, templateId, vars = {} } = req.body
  if (!templateId || !patient) return res.status(400).json({ error: 'templateId and patient required' })

  const template = await EmailTemplate.findById(templateId)
  if (!template) return res.status(404).json({ error: 'Template not found' })

  try {
    await sendTemplateEmail({
      to:           patient.email,
      name:         patient.name,
      subject:      template.subject,
      bodyHtml:     template.bodyHtml,
      templateType: template.type,
      vars:         { ...patientVars(patient), ...vars },
    })
    res.json({ ok: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
}

// Debug — raw first page of patients
export async function debugDentally(_req, res) {
  if (!process.env.DENTALLY_API_KEY) {
    return res.status(503).json({ error: 'DENTALLY_API_KEY not set' })
  }
  try {
    const { data } = await axios.get(`${BASE}/patients`, {
      headers: authHeaders(),
      params:  { per_page: 5, page: 1 },
      timeout: 15000,
    })
    res.json({ base: BASE, raw: data })
  } catch (err) {
    const detail = err.response?.data || err.message
    res.status(502).json({ base: BASE, error: err.message, detail })
  }
}

// Debug — tries four different param combinations so we can see which one Dentally accepts
export async function debugAppointments(_req, res) {
  if (!process.env.DENTALLY_API_KEY) {
    return res.status(503).json({ error: 'DENTALLY_API_KEY not set' })
  }
  const today     = new Date().toISOString().split('T')[0]           // YYYY-MM-DD
  const startDate = new Date(Date.now() - 30 * 86400000).toISOString().split('T')[0]
  const todayISO  = new Date().toISOString()                          // full ISO
  const startISO  = new Date(Date.now() - 30 * 86400000).toISOString()

  const attempts = [
    { label: 'start_date/finish_date (YYYY-MM-DD)',    params: { start_date: startDate, finish_date: today,    per_page: 3 } },
    { label: 'start_time/finish_time (YYYY-MM-DD)',    params: { start_time: startDate, finish_time: today,    per_page: 3 } },
    { label: 'start_time/finish_time (ISO datetime)',  params: { start_time: startISO,  finish_time: todayISO, per_page: 3 } },
    { label: 'no date params',                         params: { per_page: 3, page: 1 } },
  ]

  const results = {}
  for (const { label, params } of attempts) {
    try {
      const { data } = await axios.get(`${BASE}/appointments`, {
        headers: authHeaders(), params, timeout: 10000,
      })
      results[label] = { ok: true, count: (data.appointments || data.data || []).length, data }
    } catch (err) {
      results[label] = { ok: false, status: err.response?.status, error: err.response?.data || err.message }
    }
  }

  res.json({ base: BASE, results })
}

export async function sendCampaign(req, res) {
  const { patients: patientList, templateId, extraVars = {} } = req.body
  if (!templateId || !Array.isArray(patientList) || !patientList.length) {
    return res.status(400).json({ error: 'templateId and patients array are required' })
  }

  const template = await EmailTemplate.findById(templateId)
  if (!template) return res.status(404).json({ error: 'Template not found' })

  const results = { sent: [], failed: [] }

  for (const patient of patientList) {
    try {
      await sendTemplateEmail({
        to:           patient.email,
        name:         patient.name,
        subject:      template.subject,
        bodyHtml:     template.bodyHtml,
        templateType: template.type,
        vars:         { ...patientVars(patient), ...extraVars },
      })
      results.sent.push(patient.email)
    } catch (err) {
      results.failed.push({ email: patient.email, error: err.message })
    }
  }

  res.json(results)
}
