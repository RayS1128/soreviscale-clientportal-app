import { photo } from './media'
import { useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, ChevronLeft, ChevronRight, Download, FileSpreadsheet, Printer, Search } from 'lucide-react'
import { campaigns, creatives, csv, currency, format, isoDate, metrics, report, shortDate, stageColors, stages } from './data'
import type { Reviews } from './creative'
import type { Lead, Report } from './data'
import { Change } from './charts'
import { Dialog, Empty, MetaLogo, Status } from './ui'

export function Campaigns({days, open, compact = false, scope = -1}: {days:number, scope?:number, open:(id:number)=>void, compact?:boolean}) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  type Column = 'spend'|'leads'|'cpl'|'booked'
  const [sort,setSort] = useState<{column:Column,desc:boolean}>({column:'spend',desc:true})
  const header = (column:Column,label:string) => {
    const active = column === sort.column
    const Icon = sort.desc ? ArrowDown : ArrowUp
    return <th aria-sort={!active ? 'none' : sort.desc ? 'descending' : 'ascending'}>
      <button title={column==='cpl'?'Cost per lead':label} onClick={()=>setSort({column,desc:active?!sort.desc:true})}>
        {label}{active && <Icon size={12}/>}
      </button>
    </th>
  }
  const rows = campaigns.map((c, i) => ({...c, id: i, ...report(days,i).stats}))
    .filter(c => (compact ? c.status === 'Active' && (scope < 0 || scope === c.id) : (filter === 'All' || filter === c.status)) && c.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a,b) => {
      if (sort.column==='cpl' && (!a.leads || !b.leads)) return b.leads-a.leads
      return (a[sort.column]-b[sort.column])*(sort.desc?-1:1)
    })
  if (compact && scope>=0) {
    const c = campaigns[scope]
    return <section className="card scoped-campaign">
      <div className="card-head"><h2>{c.name}</h2><Status>{c.status}</Status></div>
      <dl>
        <dt>Goal</dt><dd>{c.goal}</dd>
        <dt>Audience</dt><dd>{c.audience}</dd>
        <dt>Cost per booking</dt><dd>{rows[0].booked ? currency(rows[0].spend/rows[0].booked) : '—'}</dd>
      </dl>
      <button className="text-link" onClick={()=>open(scope)}>Campaign details <ArrowRight size={15}/></button>
    </section>
  }
  return <section className={compact ? "card campaign-list" : "card campaign-list campaign-details"}>
    {compact ? <div className="card-head"><h2>Active campaigns <span className="count">{rows.length}</span></h2><a className="text-link" href="#campaigns">View all <ArrowRight size={15}/></a></div>
      : <div className="filters"><div className="tabs">{['All','Active','Paused'].map(s => <button key={s} onClick={() => setFilter(s)} aria-pressed={filter === s}>{s}</button>)}</div>
        <label className="search"><Search size={16}/><input placeholder="Search campaigns" type="search" value={query} onChange={e => setQuery(e.target.value)} /></label></div>}
    <div className="table-wrap">
      <table>
        <thead><tr><th>Campaign</th>{!compact && <th>Status</th>}{header('spend','Spend')}{header('leads','Leads')}{header('cpl','CPL')}{header('booked','Booked')}{!compact && <th>Won</th>}<th/></tr></thead>
        <tbody>{rows.map(c => <tr key={c.id} onClick={() => open(c.id)}>
          <td><button className="campaign-name">{compact ? <i className="active-dot"/> : <img src={photo(c.image)} alt=""/>}<span>{c.name}</span></button></td>
          {!compact && <td><Status>{c.status}</Status></td>}
          <td data-title="Spend">{currency(c.spend, compact?0:2)}</td><td data-title="Leads">{c.leads}</td><td data-title="CPL">{c.leads ? currency(c.cpl) : '—'}</td>
          <td data-title="Booked">{c.booked}</td>{!compact && <td data-title="Won">{c.counts[4]}</td>}<td><ChevronRight size={16}/></td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <Empty>No campaigns match your search.</Empty>}
    </div>
  </section>
}
export function CampaignDialog({id, reviews, days, openCreative, pipeline, close}: {id:number, reviews:Reviews, days:number, openCreative:(i:number)=>void, pipeline:()=>void, close:()=>void}) {
  const c = campaigns[id]
  const data = report(days,id)
  return <Dialog title={c.name} close={close}>
    <div className="dialog-content">
      <div className="row"><MetaLogo/>Meta Ads <Status>{c.status}</Status></div>
      <p>{c.goal} · {c.audience}</p>
      <h3>{data.range}</h3>
      <div className="mini-stats">{metrics.map(m => <div key={m.key}><small>{m.label}</small><b>{m.key === 'cpl' && !data.stats.leads ? '—' : format(m.key,data.stats[m.key])}</b></div>)}</div>
      <button className="text-link" onClick={pipeline}>View campaign pipeline <ArrowRight size={15}/></button>
      <hr/><h3>Campaign creatives</h3>
      {creatives.map((a,i) => a.campaign === id && <button key={a.name} className="mini-link" onClick={() => openCreative(i)}>
        <img src={photo(a.poster)} alt=""/><span>{a.name}<small>{reviews[i].status}</small></span><ArrowUpRight size={16}/>
      </button>)}
    </div>
  </Dialog>
}

export function Pipeline({data, stage, choose, campaign, filter, showLead}: {
  data: Report, stage:number, choose:(s:number)=>void, campaign:number, filter:(n:number)=>void, showLead:(l:Lead)=>void
}) {
  const [query,setQuery] = useState('')
  const [page,setPage] = useState(0)
  const {stats} = campaign < 0 ? data : report(data.days,campaign)
  const contacts = stats.contacts.filter(c => c.stage >= stage && c.name.toLowerCase().includes(query.toLowerCase()))
  const size = 10
  const last = Math.max(Math.ceil(contacts.length / size) - 1, 0)
  const current = Math.min(page,last)
  const start = current*size
  return <>
    <div className="stage-tabs">{stages.map((name,i) =>
      <button key={name} className="card" aria-pressed={stage===i} onClick={() => {choose(i);setPage(0)}}>
        <span><i style={{backgroundColor:stageColors[i]}}/>{name}</span><b>{stats.counts[i]}</b>
      </button>)}</div>
    <section className="card pipeline-list">
      <div className="filters">
        <select value={campaign} aria-label="Campaign" onChange={e => {filter(+e.target.value);setPage(0)}}>
          <option value={-1}>All campaigns</option>{campaigns.map((c,i) => <option key={i} value={i}>{c.name}</option>)}
        </select>
        <label className="search"><Search size={16}/><input type="search" placeholder="Search leads" value={query} onChange={e => {setQuery(e.target.value);setPage(0)}}/></label>
      </div>
      <div className="table-wrap"><table>
        <thead><tr><th>Lead</th><th>Campaign</th><th>Source</th><th>Received</th><th>Current stage</th><th/></tr></thead>
        <tbody>{contacts.slice(start,start+size).map(c => <tr key={c.id} onClick={() => showLead(c)}>
          <td><button className="lead-name">{c.name}</button></td><td>{campaigns[c.campaign].name}</td><td>{c.source}</td><td>{shortDate(c.date,true)}</td>
          <td><Status>{c.stage===0?'New':stages[c.stage]}</Status></td><td><ChevronRight size={16}/></td>
        </tr>)}</tbody>
      </table></div>
      {!contacts.length ? <Empty>No leads match these filters.</Empty> : <div className="pagination">
        <span>{start+1}–{Math.min(start+size,contacts.length)} of {contacts.length} leads</span>
        <button className="icon-btn" aria-label="Previous page" disabled={!current} onClick={() => setPage(current-1)}><ChevronLeft size={17}/></button>
        <button className="icon-btn" aria-label="Next page" disabled={current===last} onClick={() => setPage(current+1)}><ChevronRight size={17}/></button>
      </div>}
    </section>
  </>
}
export function LeadDialog({lead, close, campaign}: {lead: Lead, close:()=>void, campaign:()=>void}) {
  return <Dialog title={lead.name} close={close}><div className="dialog-content">
    <p>{lead.source} lead · Received {shortDate(lead.date,true)}</p>
    <button className="text-link" onClick={campaign}>{campaigns[lead.campaign].name} <ArrowRight size={15}/></button>
    <hr/><h3>Progress</h3>
    <ol className="progress">{stages.map((name,i) => <li key={name} className={lead.stage>=i?'reached':''}>
      {i===0?'Lead received':name} {lead.stage===i && <small>Current stage</small>}
    </li>)}</ol>
  </div></Dialog>
}
export function Reports({data}: {data:Report}) {
  return <div className="reports">
    <section className="card">
      <div className="card-head"><h2><MetaLogo/>Meta Ads summary</h2><small>{data.range}</small></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Metric</th><th>This period</th><th>Previous period</th><th>Change</th></tr></thead>
        <tbody>{metrics.map(m => <tr key={m.key}><td>{m.label}</td><td>{format(m.key,data.stats[m.key])}</td><td>{format(m.key,data.prev[m.key])}</td><td><Change metric={m.key} {...data}/></td></tr>)}</tbody>
      </table></div>
    </section>
    <section className="card report-campaigns">
      <div className="card-head"><h2>Campaign breakdown</h2></div>
      <div className="table-wrap"><table>
        <thead><tr><th>Campaign</th><th>Spend</th><th>Leads</th><th>CPL</th><th>Booked</th><th>Won</th></tr></thead>
        <tbody>{campaigns.map((c,i) => {
          if (data.campaign>=0 && data.campaign!==i) return null
          const {stats} = report(data.days,i)
          return <tr key={i}><td>{c.name}</td><td data-title="Spend">{currency(stats.spend)}</td><td data-title="Leads">{stats.leads}</td><td data-title="CPL">{stats.leads ? currency(stats.cpl) : '—'}</td><td data-title="Booked">{stats.booked}</td><td data-title="Won">{stats.counts[4]}</td></tr>
        })}</tbody>
      </table></div>
    </section>
    <section className="card report-note"><h3>About this report</h3><p>Compared with {data.prevRange}. Bookings and wins include anyone who entered the pipeline during the selected period and later reached that stage. All amounts are in USD.</p><small>Alder Homes · Sorevi Scale · Demo data</small></section>
  </div>
}
export function ExportDialog({data,close,print}: {data:Report, close:()=>void, print:()=>void}) {
  function download() {
    const href = URL.createObjectURL(new Blob([csv(data)], {type:'text/csv;charset=utf-8'}))
    const a = document.createElement('a')
    a.href = href
    a.download = 'Alder-Homes-'+(campaigns[data.campaign]?.name.replaceAll(' ','-') ?? 'Meta-Ads')+'-'+isoDate(data.current[0].date)+'-to-'+isoDate(data.current[data.days-1].date)+'.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(href),1000)
    close()
  }
  return <Dialog title="Export report" close={close}><div className="dialog-content">
    <p>{campaigns[data.campaign]?.name ?? 'All campaigns'} · {data.range} · Demo data</p>
    <button className="option-row" onClick={download}><FileSpreadsheet/><span>Download CSV<small>Daily results by campaign</small></span><Download size={18}/></button>
    <button className="option-row" onClick={print}><Printer/><span>Print or save as PDF<small>Performance summary and campaign breakdown</small></span><ArrowUpRight size={18}/></button>
  </div></Dialog>
}
