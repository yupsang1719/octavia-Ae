import { useState, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, Phone, ChevronDown } from 'lucide-react'
import MobileMenu from './MobileMenu'
import BookingModal from '../ui/BookingModal'
import { useBookingModal } from '../../hooks/useBookingModal'
import { useTreatments } from '../../hooks/useTreatments'
import { usePractice } from '../../contexts/PracticeContext'
import { splitPracticeName } from '../../utils/splitPracticeName'
import { hasPriceList } from '../../utils/priceList'
import { hasFinance } from '../../utils/finance'

const FALLBACK_TREATMENTS = [
  { label: 'General Dentistry',    href: '/treatments/general-dentistry' },
  { label: 'Dental Implants',      href: '/treatments/dental-implants' },
  { label: 'Invisalign',           href: '/treatments/invisalign' },
  { label: 'Composite Bonding',    href: '/treatments/composite-bonding' },
  { label: 'Porcelain Veneers',    href: '/treatments/veneers' },
  { label: 'Teeth Whitening',      href: '/treatments/teeth-whitening' },
  { label: '6 Month Smile',        href: '/treatments/six-month-smile' },
  { label: 'Air Flow Hygiene',     href: '/treatments/air-flow-hygiene' },
  { label: 'Anti-Wrinkle Injections', href: '/treatments/botox-anti-wrinkle' },
]

const NHS_BAND_LINKS = [
  { label: 'Band 1 — £27.90 · Examination & Prevention', href: '/nhs/band-1' },
  { label: 'Band 2 — £76.60 · Fillings & Extractions',   href: '/nhs/band-2' },
  { label: 'Band 3 — £332.10 · Crowns & Dentures',       href: '/nhs/band-3' },
]

const LOCATION_LINKS_BY_PRACTICE = {
  'octavia-aesthetic': [
    { label: 'Godalming',       href: '/dentist-godalming' },
    { label: 'Guildford',       href: '/dentist-guildford' },
    { label: 'Haslemere',       href: '/dentist-haslemere' },
    { label: 'Farnham',         href: '/dentist-farnham' },
    { label: 'Cranleigh',       href: '/dentist-cranleigh' },
    { label: 'Hampshire',       href: '/dentist-hampshire' },
    { label: 'NHS Alternative', href: '/nhs-alternative-surrey' },
  ],
  'octavia-house': [
    { label: 'Godalming',  href: '/dentist-godalming' },
    { label: 'Guildford',  href: '/dentist-guildford' },
    { label: 'Haslemere',  href: '/dentist-haslemere' },
    { label: 'Farnham',    href: '/dentist-farnham' },
    { label: 'Cranleigh',  href: '/dentist-cranleigh' },
  ],
  'new-octavia': [
    { label: 'Hindhead',  href: '/dentist-hindhead' },
    { label: 'Grayshott', href: '/dentist-grayshott' },
    { label: 'Haslemere', href: '/dentist-haslemere' },
    { label: 'Liphook',   href: '/dentist-liphook' },
    { label: 'Bordon',    href: '/dentist-bordon' },
    { label: 'Hampshire', href: '/dentist-hampshire' },
  ],
}

function DropdownMenu({ items }) {
  return (
    <motion.div
      className="absolute top-full left-0 mt-2 w-60 bg-white/95 backdrop-blur-sm border border-brand-border/60 shadow-xl shadow-brand-dark/8 rounded-lg py-2 z-50"
      initial={{ opacity: 0, y: -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -6, scale: 0.97 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      {items.map((item, i) =>
        item.isHeader ? (
          <p
            key={`hdr-${i}`}
            className="px-4 pt-3 pb-1 text-[10px] uppercase tracking-widest text-brand-gold font-sans font-semibold"
          >
            {item.label}
          </p>
        ) : (
          <Link
            key={item.href}
            to={item.href}
            className="block px-4 py-2.5 text-sm font-sans text-brand-dark hover:bg-brand-green-bg hover:text-brand-green transition-colors duration-150"
            style={{ transitionDelay: `${i * 15}ms` }}
          >
            {item.label}
          </Link>
        )
      )}
      <div className="absolute top-0 left-5 w-8 h-0.5 bg-brand-gold rounded-full" />
    </motion.div>
  )
}

function NavItem({ label, href, dropdown, transparent, onHover, onLeave, isHovered }) {
  const [open, setOpen] = useState(false)
  const location = useLocation()

  if (dropdown) {
    return (
      <div
        className="relative"
        onMouseEnter={() => { setOpen(true); onHover?.() }}
        onMouseLeave={() => { setOpen(false); onLeave?.() }}
      >
        <button className="relative flex items-center gap-1 text-sm font-sans font-medium px-2.5 py-2 rounded-full cursor-pointer z-10 whitespace-nowrap">
          {isHovered && (
            <motion.span
              layoutId="nav-pill"
              className={`absolute inset-0 rounded-full ${transparent ? 'bg-white/12' : 'bg-brand-green-bg'}`}
              transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            />
          )}
          <span className="relative z-10">{label}</span>
          <ChevronDown className={`relative z-10 w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
        </button>
        <AnimatePresence>{open && <DropdownMenu items={dropdown} />}</AnimatePresence>
      </div>
    )
  }

  const isActive = location.pathname === href
  return (
    <Link
      to={href}
      className="relative text-sm font-sans font-medium px-2.5 py-2 rounded-full whitespace-nowrap"
      onMouseEnter={onHover}
      onMouseLeave={onLeave}
    >
      {isHovered && (
        <motion.span
          layoutId="nav-pill"
          className={`absolute inset-0 rounded-full ${transparent ? 'bg-white/12' : 'bg-brand-green-bg'}`}
          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
        />
      )}
      <span className="relative z-10">{label}</span>
      {isActive && (
        <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-brand-gold" />
      )}
    </Link>
  )
}

export default function Navbar() {
  const [scrolled, setScrolled]         = useState(false)
  const [mobileOpen, setMobileOpen]     = useState(false)
  const [hoveredNav, setHoveredNav]     = useState(null)
  const [treatments, setTreatments]     = useState(FALLBACK_TREATMENTS)
  const { isOpen, open, close }         = useBookingModal()
  const { phone, phoneTel, name, slug, type, bookingLabel }  = usePractice()
  const isPrivate     = type === 'private'
  const locationLinks = LOCATION_LINKS_BY_PRACTICE[slug] ?? LOCATION_LINKS_BY_PRACTICE['octavia-aesthetic']
  const [logoTitle, logoSub]            = splitPracticeName(name)
  const { treatments: allTreatments }   = useTreatments()

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 60) }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!allTreatments.length) return
    const uncategorized = allTreatments.filter(t => !t.category)
    const categorized   = allTreatments.filter(t => t.category)
    const categories    = [...new Set(categorized.map(t => t.category))]
    const items = []
    for (const t of uncategorized) {
      items.push({ label: t.name, href: `/treatments/${t.slug}` })
    }
    for (const cat of categories) {
      items.push({ isHeader: true, label: cat, href: '' })
      categorized.filter(t => t.category === cat).forEach(t => {
        items.push({ label: t.name, href: `/treatments/${t.slug}` })
      })
    }
    setTreatments(items)
  }, [allTreatments])

  const transparent = !scrolled
  const textColor   = transparent ? 'text-white' : 'text-brand-dark'

  return (
    <>
      <motion.header
        className={`fixed left-0 right-0 z-40 transition-all duration-400 ${
          transparent
            ? 'bg-brand-dark/40 backdrop-blur-md'
            : 'bg-white/95 backdrop-blur-md border-b border-brand-border/50 shadow-sm shadow-brand-dark/4'
        }`}
        style={{ top: 'var(--notice-banner-height, 0px)' }}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <div className="container-wide flex items-center justify-between h-[72px] lg:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group transition-opacity hover:opacity-80">
            <img
              src="/images/logo.png"
              alt="Octavia Dental"
              className="w-9 h-9 rounded-xl object-contain bg-white flex-shrink-0"
            />
            <div className="leading-none">
              <span className={`font-serif text-[1.1rem] font-medium tracking-tight leading-none ${textColor}`}>
                {logoTitle}
              </span>
              {logoSub && (
                <span className={`block font-sans text-[9px] uppercase tracking-[0.16em] mt-[3px] ${transparent ? 'text-white/50' : 'text-brand-muted'}`}>
                  {logoSub}
                </span>
              )}
            </div>
          </Link>

          {/* Desktop nav */}
          <nav className={`hidden xl:flex items-center gap-0.5 ${textColor}`} onMouseLeave={() => setHoveredNav(null)}>
            {[
              { id: 'treatments',  label: isPrivate ? 'Treatments' : 'NHS Treatments', dropdown: isPrivate ? treatments : NHS_BAND_LINKS },
              slug === 'octavia-aesthetic' && { id: 'aesthetics', label: 'Facial Aesthetics', href: '/facial-aesthetics' },
              hasPriceList(slug) && { id: 'prices',     label: 'Prices',            href: '/prices' },
              hasFinance(slug)   && { id: 'finance',    label: 'Finance',           href: '/finance' },
              { id: 'team',        label: 'Our Team',          href: '/our-team'     },
              { id: 'gallery',     label: 'Gallery',           href: '/gallery'      },
              { id: 'locations',   label: 'Locations',         dropdown: locationLinks},
              { id: 'blog',        label: 'Blog',              href: '/blog'         },
            ].filter(Boolean).map(nav => (
              <NavItem
                key={nav.id}
                label={nav.label}
                href={nav.href}
                dropdown={nav.dropdown}
                transparent={transparent}
                isHovered={hoveredNav === nav.id}
                onHover={() => setHoveredNav(nav.id)}
                onLeave={() => setHoveredNav(null)}
              />
            ))}
          </nav>

          {/* Desktop right */}
          <div className="hidden xl:flex items-center gap-4">
            <a
              href={`tel:${phoneTel}`}
              className={`flex items-center gap-1.5 text-sm font-sans font-medium whitespace-nowrap transition-colors hover:text-brand-gold ${textColor}`}
            >
              <Phone className="w-3.5 h-3.5" />
              {phone}
            </a>
            {type === 'private' ? (
              <button onClick={() => open()} className="btn-primary text-sm">
                {bookingLabel}
              </button>
            ) : (
              <Link to="/contact" className="btn-primary text-sm">
                Contact Us
              </Link>
            )}
          </div>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen(true)}
            className={`xl:hidden p-2 cursor-pointer ${textColor}`}
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </motion.header>

      <MobileMenu
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onOpenBooking={open}
        treatments={treatments}
      />

      <BookingModal isOpen={isOpen} onClose={close} />
    </>
  )
}
