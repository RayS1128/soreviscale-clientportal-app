// A deterministic, fictional account. Keep network data out of the design build.
export const campaigns = [
  { name: 'Kitchen Remodels', image: 'kitchen-after', audience: 'Homeowners in Scottsdale and Paradise Valley', goal: 'Book a kitchen consultation', status: 'Active' },
  { name: 'Whole Home Renovation', image: 'living-after', audience: 'Homeowners in the East Valley', goal: 'Request a renovation estimate', status: 'Active' },
  { name: 'Bathroom Makeovers', image: 'bath-after', audience: 'Homeowners within 25 miles of Gilbert', goal: 'Schedule a bathroom design call', status: 'Active' },
  { name: 'Design Consultation', image: 'remodeling-set', audience: 'Past visitors to the design gallery', goal: 'Meet the design team', status: 'Paused' },
]
export const activeCount = campaigns.filter(c => c.status === 'Active').length

export type ReviewStatus = 'Needs review' | 'Approved' | 'Changes requested' | 'Live' | 'Paused'
export interface Creative {
  name: string
  campaign: number
  poster: string
  type: 'Video' | 'Image' | 'Carousel'
  version: number
  status: ReviewStatus
  ago: string
  slides?: string[]
  placements?: string[]
}
export const creatives: Creative[] = [
  { name: 'Meet Your Designer', campaign: 0, poster: 'remodeling-portrait', type: 'Video', version: 2, status: 'Needs review', ago: '2 hours ago' },
  { name: 'The Bath Transformation', campaign: 2, poster: 'bath-after', type: 'Carousel', version: 1, status: 'Needs review', slides: ['bath-before', 'bath-after'], ago: '5 hours ago' },
  { name: 'The Heart of the Home', placements: ['Facebook Feed', 'Instagram Feed'], campaign: 0, poster: 'remodeling-job', type: 'Image', version: 3, status: 'Live', ago: 'Yesterday' },
  { name: 'A Brighter Living Room', placements: ['Facebook Feed', 'Instagram Stories'], campaign: 1, poster: 'living-after', type: 'Carousel', version: 2, status: 'Live', slides: ['living-before', 'living-after'], ago: '3 days ago' },
  { name: 'Desert Retreat', placements: ['Facebook Feed', 'Instagram Feed', 'Instagram Stories'], campaign: 2, poster: 'bath-after', type: 'Image', version: 2, status: 'Live', ago: '6 days ago' },
  { name: 'A New Kitchen', placements: ['Facebook Feed', 'Instagram Feed'], campaign: 0, poster: 'kitchen-after', type: 'Carousel', version: 1, status: 'Live', slides: ['kitchen-before', 'kitchen-after'], ago: '8 days ago' },
  { name: 'Behind the Design', campaign: 3, poster: 'remodeling-set', type: 'Image', version: 1, status: 'Paused', ago: '34 days ago' },
]
export type Metric = 'spend' | 'leads' | 'cpl' | 'booked'
export const metrics: { key: Metric, label: string, definition: string }[] = [
  { key: 'spend', label: 'Ad spend', definition: 'Total spent across your Meta campaigns.' },
  { key: 'leads', label: 'Leads', definition: 'People who submitted a lead form on Facebook or Instagram.' },
  { key: 'cpl', label: 'Cost per lead', definition: 'Total Meta ad spend divided by the number of leads.' },
  { key: 'booked', label: 'Appointments', definition: 'Leads from the selected period who booked a consultation, including closed deals.' },
]
export const stages = ['Leads', 'Contacted', 'Qualified', 'Booked', 'Won']
export const stageColors = ['#42cafe', '#40bcf5', '#3faeed', '#4b9ded', '#6494ee']
export const periods = [7, 14, 30, 90]
export const currency = (n: number, digits = 2) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: digits, maximumFractionDigits: digits })
export const format = (metric: Metric, n: number) => metric === 'spend' || metric === 'cpl' ? currency(n, metric === 'spend' && Number.isInteger(n) ? 0 : 2) : n.toLocaleString('en-US')
export const shortDate = (date: Date, year = false) => date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: year ? 'numeric' : undefined, timeZone: 'UTC'})
export const isoDate = (date: Date) => date.toISOString().slice(0, 10)
export const day = (offset: number) => new Date(Date.UTC(2026, 11, 15 + offset))

const firstNames = 'James Emma David Mia Chris Elena Daniel Alicia Grace Ben Leah Nate Lucas Sofia Jackson Ava Ezra Ruby Maya Ethan Liam Alex Evelyn Noah Henry Charlotte Gabriel Luna Ella Luca Millie Isabelle Harper Leo Hazel Amara Violet Zoe Kai Isaac Layla Jade'.split(' ')
const lastNames = 'Miller Adams Perez Wilson Zhang Morris Grant Anderson Reyes Scott Thomas Martin Diaz Beck Campbell Torres Reed Bennett Kim Nguyen Hill Collins Patel Garcia Brooks Foster James Davis Jordan Wallace Harris Moorefield Harper Hall Burns Moore Kelly Baker Allen Taylor Peterson Chen West Cole Powell Shah Wells Marshall Cooper Young Tran Lopez King'.split(' ')
const trend = [4,5,4,7,9,6,5,7,6,9,12,9,7,8,10,9,6,8,13,15,11,8,10,13,11,9,10,13,12,16]
const previous = [2,3,5,3,4,6,5,4,6,7,5,4,6,6,8,7,5,6,8,10,8,6,7,6,7,9,8,7,10,11]
export type Lead = { id: number, name: string, stage: number, campaign: number, source: string, date: Date }
export type Stats = Record<Metric, number> & { contacts: Lead[], counts: number[] }
export type Daily = Stats & { date: Date }
function summarize(spend: number, contacts: Lead[]): Stats {
  const counts = stages.map((_, i) => contacts.filter(l => l.stage >= i).length)
  return { spend: Math.round(spend * 100) / 100, leads: counts[0], cpl: counts[0] ? spend / counts[0] : 0, booked: counts[3], counts, contacts }
}

function sampleDays() {
  let seed = 17
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  let id = 0
  return Array.from({length: 180}, (_, index) => {
    const date = day(index - 179)
    const count = trend[index - 150] ?? previous[index - 120] ?? (2 + Math.floor(random() * 7))
    const old = index < 146
    const spend = Math.round((index < 150 ? 70 : 87) + count * 8 + random() * 46)
    const contacts = Array.from({length: count}, (): Lead => {
      id++
      const slug = (id * 811) % (firstNames.length * lastNames.length)
      const p = random()
      const stage = p < .060 ? 4 : p < (index < 150 ? .22 : .27) ? 3 : p < .46 ? 2 : p < .76 ? 1 : 0
      const channel = random()
      return {
        id, date, stage,
        name: firstNames[slug % firstNames.length] + ' ' + lastNames[Math.floor(slug / firstNames.length)],
        campaign: channel < .45 ? 0 : channel < .77 ? 1 : (old && channel > .93) ? 3 : 2,
        source: random() < .55 ? 'Facebook' : 'Instagram',
      }
    })
    const shares = [0.42, 0.33, old ? 0.18 : 0.25, old ? 0.07 : 0]
    return { date, spend, shares, contacts }
  })
}
const history = sampleDays()
export function report(days: number, campaign = -1) {
  const series: Daily[] = history.slice(-days * 2).map(row => {
    const spend = campaign < 0 ? row.spend : row.spend * row.shares[campaign]
    const contacts = campaign < 0 ? row.contacts : row.contacts.filter(l => l.campaign === campaign)
    return { date: row.date, ...summarize(spend, contacts) }
  })
  const total = (rows: Daily[]) => summarize(rows.reduce((a, b) => a + b.spend, 0), rows.flatMap(row => row.contacts).reverse())
  const current = series.slice(-days)
  const prior = series.slice(0, days)
  const range = (rows: Daily[]) => shortDate(rows[0].date) + ' – ' + shortDate(rows[days - 1].date, true)
  return { days, campaign, current, prior, stats: total(current), prev: total(prior), range: range(current), prevRange: range(prior) }
}
export type Report = ReturnType<typeof report>
export const change = (current: number, prev: number) => prev ? Math.round((current - prev) / prev * 1000) / 10 : null

export function csv(data: Report) {
  const {current, days} = data
  const rows = campaigns.map((c, i) => ({ name: c.name, ...report(days, i) })).filter(r => data.campaign < 0 || r.campaign === data.campaign)
  const values = rows.flatMap(c => c.current.map(d => [isoDate(d.date), c.name, d.spend.toFixed(2), d.leads, d.leads ? d.cpl.toFixed(2) : '', ...d.counts.slice(1)]))
  return [
    ['Alder Homes', 'Meta Ads', 'Demo data', isoDate(current[0].date), isoDate(current[days - 1].date)],
    ['Date','Campaign','Ad spend (USD)','Leads','CPL (USD)','Contacted','Qualified','Booked','Won'],
    ...values
  ].map(row => row.join(',')).join('\r\n')
}
