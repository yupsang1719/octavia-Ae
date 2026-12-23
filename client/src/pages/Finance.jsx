import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ExternalLink } from 'lucide-react'
import BookingModal from '../components/ui/BookingModal'
import ChrysalisCalculator from '../components/ui/ChrysalisCalculator'
import FAQAccordion from '../components/ui/FAQAccordion'
import SchemaMarkup from '../components/ui/SchemaMarkup'
import { useBookingModal } from '../hooks/useBookingModal'
import { usePractice } from '../contexts/PracticeContext'
import { getFinance } from '../utils/finance'
import { faqSchema } from '../utils/schema'
import { SITE_URL } from '../utils/seo'
import NotFound from './NotFound'

const fadeUp = (delay = 0) => ({
  initial:     { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport:    { once: true },
  transition:  { duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] },
})

const STEPS = [
  { title: 'Consultation',     text: 'We assess your needs and give you a written treatment plan with the full cost.' },
  { title: 'Choose your plan', text: 'Use the calculator to compare terms and deposits, then apply online in a few minutes.' },
  { title: 'Start treatment',  text: 'Once your application is approved, we book you in and you pay in monthly instalments.' },
]

export default function Finance() {
  const { name, metaTitle, bookingLabel, slug, phone, phoneTel } = usePractice()
  const { isOpen, open, close } = useBookingModal()
  const finance = getFinance(slug)

  if (!finance) return <NotFound />

  const faqs = [
    {
      q: 'Who provides the finance?',
      a: `Finance is provided by Chrysalis Finance Limited. ${name} is a credit broker, not a lender: we introduce you to Chrysalis, who make the lending decision.`,
    },
    {
      q: 'Which treatments can I spread the cost of?',
      a: 'Most of our private treatments, including dental implants, Invisalign and veneers. Ask us at your consultation if you are unsure whether your treatment qualifies.',
    },
    {
      q: 'Do I need to pay a deposit?',
      a: 'A deposit is optional. You can enter one in the calculator to see how it changes your monthly payment.',
    },
    {
      q: 'How do I apply?',
      a: 'Choose a plan in the calculator above and press Apply now. You can also ask our team, and we can send you the application link by text or email.',
    },
    {
      q: 'Is finance subject to approval?',
      a: 'Yes. Acceptance is subject to status, and terms and conditions apply. Chrysalis Finance will let you know the outcome of your application.',
    },
  ]

  const desc = `Spread the cost of your dental treatment at ${name} with monthly payment plans from Chrysalis Finance. See your monthly payments with our calculator.`

  return (
    <>
      <Helmet>
        <title>{`Dental Finance | ${metaTitle}`}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={`${SITE_URL}/finance`} />
        <meta property="og:title"       content={`Dental Finance | ${name}`} />
        <meta property="og:description" content={desc} />
        <meta property="og:url"         content={`${SITE_URL}/finance`} />
        <meta name="twitter:card"       content="summary_large_image" />
      </Helmet>
      <SchemaMarkup schema={faqSchema(faqs)} />

      {/* Hero */}
      <section className="bg-brand-green pt-16">
        <div className="container-wide py-20 lg:py-24">
          <motion.div className="max-w-xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="font-sans text-xs uppercase tracking-widest text-brand-gold font-semibold mb-3">Patient finance</p>
            <h1 className="font-display text-4xl sm:text-5xl text-white font-medium leading-[1.08] mb-4">Spread the cost.</h1>
            <p className="font-sans text-lg text-white/70 leading-relaxed">
              Pay for your treatment in monthly instalments, so you can start when it suits you rather than waiting to save up.
            </p>
          </motion.div>
        </div>
      </section>

      {/* How it works + calculator */}
      <section className="section-padding bg-white">
        <div className="container-wide grid lg:grid-cols-[1fr_1.15fr] gap-12 lg:gap-16 items-start">
          <motion.div {...fadeUp(0)}>
            <p className="section-label">How it works</p>
            <span className="gold-rule" />
            <h2 className="font-serif text-3xl lg:text-4xl text-brand-dark font-medium leading-snug mb-8">
              Three simple steps
            </h2>
            <ol className="space-y-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span className="flex-shrink-0 w-9 h-9 rounded-full border border-brand-gold/50 text-brand-gold font-serif text-sm flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-sans font-medium text-brand-dark mb-1">{s.title}</h3>
                    <p className="font-sans text-sm text-brand-muted leading-relaxed">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-3">
              <button onClick={() => open()} className="btn-primary text-sm inline-flex items-center gap-2">
                {bookingLabel || 'Book a consultation'} <ArrowRight className="w-4 h-4" />
              </button>
              <Link to="/prices" className="btn-secondary text-sm">View our prices</Link>
            </div>
          </motion.div>

          <motion.div {...fadeUp(0.1)}>
            <h2 className="font-sans text-xl font-medium text-brand-dark mb-2">Work out your monthly payments</h2>
            <p className="font-sans text-sm text-brand-muted mb-6">
              Enter your treatment cost and any deposit to see the plans available.
            </p>
            <ChrysalisCalculator src={finance.widgetSrc} />
          </motion.div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section-padding bg-brand-cream">
        <div className="container-wide max-w-3xl">
          <motion.div {...fadeUp(0)}>
            <p className="section-label">Questions</p>
            <span className="gold-rule" />
            <h2 className="font-serif text-3xl lg:text-4xl text-brand-dark font-medium leading-snug mb-8">Finance FAQs</h2>
          </motion.div>
          <FAQAccordion faqs={faqs} />
          <div className="mt-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 font-sans text-sm text-brand-muted">
            <p>
              Still have questions? Call us on{' '}
              <a href={`tel:${phoneTel}`} className="text-brand-dark font-medium hover:text-brand-green transition-colors">{phone}</a>.
            </p>
            <a
              href={finance.webpageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-brand-dark font-medium hover:text-brand-green transition-colors"
            >
              More about our finance options <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
          <p className="mt-10 pt-6 border-t border-brand-border font-sans text-xs text-brand-subtle leading-relaxed">
            Acceptance is subject to status. Terms and conditions apply. {finance.disclosure}
          </p>
        </div>
      </section>

      <BookingModal isOpen={isOpen} onClose={close} />
    </>
  )
}
