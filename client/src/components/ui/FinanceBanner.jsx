import { Link } from 'react-router-dom'
import { ArrowRight, CreditCard } from 'lucide-react'
import { usePractice } from '../../contexts/PracticeContext'
import { hasFinance } from '../../utils/finance'

// Plain "spread the cost" nudge linking to /finance. No monthly figures here:
// prices vary per patient, and any figure would need a representative example.
export default function FinanceBanner({ className = '' }) {
  const { slug } = usePractice()
  if (!hasFinance(slug)) return null

  return (
    <Link
      to="/finance"
      className={`group flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 rounded-xl border border-brand-border bg-brand-green-bg/60 px-6 py-5 transition-colors hover:border-brand-green/40 ${className}`}
    >
      <span className="w-10 h-10 rounded-full bg-white flex items-center justify-center flex-shrink-0">
        <CreditCard className="w-5 h-5 text-brand-green" />
      </span>
      <span className="flex-1">
        <span className="block font-sans font-medium text-brand-dark">Spread the cost of your treatment</span>
        <span className="block font-sans text-sm text-brand-muted mt-0.5">
          Pay in monthly instalments with Chrysalis Finance. Acceptance is subject to status.
        </span>
      </span>
      <span className="inline-flex items-center gap-1.5 font-sans text-sm font-medium text-brand-green whitespace-nowrap">
        See payment plans
        <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}
