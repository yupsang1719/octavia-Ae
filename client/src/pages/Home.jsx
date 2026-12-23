import { Helmet } from 'react-helmet-async'
import FinanceBanner from '../components/ui/FinanceBanner'
import { hasFinance } from '../utils/finance'
import Hero           from '../components/sections/Hero'
import TrustBar       from '../components/sections/TrustBar'
import ServicesGrid   from '../components/sections/ServicesGrid'
import USPSection     from '../components/sections/USPSection'
import TeamSection    from '../components/sections/TeamSection'
import ReviewsMarquee from '../components/sections/ReviewsMarquee'
import PatientStories from '../components/sections/PatientStories'
import GalleryPreview from '../components/sections/GalleryPreview'
import LocationsBar   from '../components/sections/LocationsBar'
import BlogPreview    from '../components/sections/BlogPreview'
import CTASection     from '../components/sections/CTASection'
import SchemaMarkup   from '../components/ui/SchemaMarkup'
import { dentalClinicSchema } from '../utils/schema'
import { SITE_URL, SITE_DESC } from '../utils/seo'
import { usePractice } from '../contexts/PracticeContext'
import { hasPriceList } from '../utils/priceList'

export default function Home() {
  const { metaTitle, metaDesc, slug } = usePractice()

  const title = metaTitle || 'Private Dentist & Facial Aesthetics Godalming | Octavia Dental'
  const desc  = metaDesc  || SITE_DESC

  return (
    <>
      <Helmet>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <link rel="canonical" href={SITE_URL} />

        {/* Open Graph */}
        <meta property="og:type"        content="website" />
        <meta property="og:url"         content={SITE_URL} />
        <meta property="og:title"       content={title} />
        <meta property="og:description" content={desc} />
        <meta property="og:image"       content={`${SITE_URL}/images/og-default.webp`} />

        {/* Twitter Card */}
        <meta name="twitter:card"        content="summary_large_image" />
        <meta name="twitter:title"       content={title} />
        <meta name="twitter:description" content={desc} />
        <meta name="twitter:image"       content={`${SITE_URL}/images/og-default.webp`} />
      </Helmet>

      <SchemaMarkup schema={dentalClinicSchema} />

      {/* Section 1: Hero */}
      <Hero />

      {/* Section 2: Trust Bar */}
      <TrustBar />

      {/* Section 3: Services — practices with a /prices page use that + the menu instead */}
      {!hasPriceList(slug) && <ServicesGrid />}

      {/* Section 4: USPs + NHS card */}
      <USPSection />

      {/* Finance nudge — practices with Chrysalis finance only */}
      {hasFinance(slug) && (
        <div className="container-wide">
          <FinanceBanner />
        </div>
      )}

      {/* Section 5: Team */}
      <TeamSection />

      {/* Section 6: Reviews marquee — only renders if published reviews exist */}
      <ReviewsMarquee />

      {/* Section 6b: Patient video stories — only renders if published videos exist */}
      <PatientStories />

      {/* Section 7: Gallery preview */}
      <GalleryPreview />

      {/* Section 7: Locations bar */}
      <LocationsBar />

      {/* Section 9: Blog preview */}
      <BlogPreview />

      {/* Section 10: CTA */}
      <CTASection />
    </>
  )
}
