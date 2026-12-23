// Chrysalis Finance — practices trading under EKDANT LIMITED.
// Widget code and disclosure wording come from the Chrysalis retailer portal (Support page).
// Both sites use the New Octavia retailer account (6833).
const WIDGET_SRC  = 'https://cfl-retailer.chrysalisfinance.com/new-octavia-dental-surgery-6833/finance/c15c7303.js'
const WEBPAGE_URL = 'https://cfl-retailer.chrysalisfinance.com/new-octavia-dental-surgery-6833'

const disclosure = tradingName =>
  `EKDANT LIMITED trading as ${tradingName} is an Appointed Representative of Chrysalis Finance Limited, ` +
  `which is authorised and regulated by the Financial Conduct Authority. ${tradingName} is a credit broker, ` +
  'not a lender. The provider of a payment scheme which is not offered through or by Chrysalis Finance Limited may not ' +
  'be so authorised and regulated.'

const CHRYSALIS = {
  'new-octavia':       { widgetSrc: WIDGET_SRC, webpageUrl: WEBPAGE_URL, disclosure: disclosure('New Octavia Dental Surgery') },
  'octavia-aesthetic': { widgetSrc: WIDGET_SRC, webpageUrl: WEBPAGE_URL, disclosure: disclosure('Octavia Dental') },
}

export const getFinance = slug => CHRYSALIS[slug] || null
export const hasFinance = slug => Boolean(CHRYSALIS[slug])
