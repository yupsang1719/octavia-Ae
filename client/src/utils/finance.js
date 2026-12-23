// Chrysalis Finance — only practices with a Chrysalis retailer account.
// Widget code and disclosure text come from the Chrysalis retailer portal (Support page).
const CHRYSALIS = {
  'new-octavia': {
    widgetSrc:  'https://cfl-retailer.chrysalisfinance.com/new-octavia-dental-surgery-6833/finance/c15c7303.js',
    webpageUrl: 'https://cfl-retailer.chrysalisfinance.com/new-octavia-dental-surgery-6833',
    disclosure:
      'EKDANT LIMITED trading as New Octavia Dental Surgery is an Appointed Representative of Chrysalis Finance Limited, ' +
      'which is authorised and regulated by the Financial Conduct Authority. New Octavia Dental Surgery is a credit broker, ' +
      'not a lender. The provider of a payment scheme which is not offered through or by Chrysalis Finance Limited may not ' +
      'be so authorised and regulated.',
  },
}

export const getFinance = slug => CHRYSALIS[slug] || null
export const hasFinance = slug => Boolean(CHRYSALIS[slug])
