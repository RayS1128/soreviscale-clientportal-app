import logo from './media/sorevi.png'
import { photo } from './media'
import { StrictMode, useEffect, useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity as Pulse, Bell, Check, ChevronDown, ChevronRight, ChevronsUpDown, CircleHelp, Clapperboard, Columns3,
  Download, FileChartColumn, LayoutDashboard, Megaphone, Menu, PanelLeft, Settings, X,
} from 'lucide-react'
import { campaigns, metrics, report } from './data'
import type { Lead, Metric } from './data'
import { Dialog, HouseMark, MetaLogo, PeriodPicker, Popover, SlackLink } from './ui'
import { Metrics, Performance, PipelineSummary } from './charts'
import { CampaignDialog, Campaigns, ExportDialog, LeadDialog, Pipeline, Reports } from './campaigns'
import { Activity, events, initialReviews, Library, AdQueue, pending, ReviewDialog } from './creative'
import './style.css'

const pages = {
  overview: {title:'Overview', icon:LayoutDashboard},
  campaigns: {title:'Campaigns', icon:Megaphone},
  pipeline: {title:'Pipeline', icon:Columns3},
  reports: {title:'Reports', icon:FileChartColumn},
  creatives: {title:'Creatives', icon:Clapperboard},
  updates: {title:'Updates', icon:Pulse}
}
type Page = keyof typeof pages
type Overlay = {type:'settings'|'help'|'account'|'export'} | {type:'campaign'|'creative', id:number} | {type:'lead', lead:Lead}
function locationPage(): Page {
  const key = window.location.hash.slice(1)
  return Object.hasOwn(pages,key) ? key as Page : 'overview'
}
const defaultState = {name:'Olivia Bennett', reviews:initialReviews, read:false, period:30}
const storeKey = 'sorevi.alder-homes.demo-v1'
function loadDemo() {
  try {
    const saved = localStorage.getItem(storeKey)
    return saved ? JSON.parse(saved) as typeof defaultState : defaultState
  } catch { return defaultState }
}

function App() {
  const [demo, setDemo] = useState(loadDemo)
  const [page, setPage] = useState(locationPage)
  const [days,setDays] = useState(demo.period)
  const [metric, setMetric] = useState<Metric>('leads')
  const [modal, setModal] = useState<Overlay|null>(null)
  const [stage, setStage] = useState(0)
  const [campaign, filterCampaign] = useState(-1)
  const [collapsed, setCollapsed] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [scope, setScope] = useState(-1)
  const selected = page === 'overview' || page === 'reports' ? scope : -1
  const data = useMemo(() => report(days,selected),[days,selected])
  const count = pending(demo.reviews).length
  const close = () => setModal(null)
  const openCreative = (id:number) => setModal({type:'creative',id})
  const openCampaign = (id:number) => setModal({type:'campaign',id})
  function openEvent(e:typeof events[number]) {
    setDemo({...demo,read:true})
    if (e.type === 'creative') openCreative(e.id)
    else openCampaign(e.id)
  }
  function pipeline(i:number, campaignId = -1) {
    close()
    setStage(i)
    filterCampaign(campaignId)
    window.location.hash = 'pipeline'
  }
  useEffect(() => {
    try {localStorage.setItem(storeKey, JSON.stringify(demo))} catch { /* Allow a temporary session when storage is disabled. */ }
  },[demo])
  useEffect(() => {
    function sync() {
      setPage(locationPage());setMobile(false);setModal(null)
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',sync)
    return () => window.removeEventListener('hashchange',sync)
  },[])
  useEffect(() => {
    document.title = pages[page].title + ' · Alder Homes | Sorevi Scale'
    if (page === 'updates') setDemo(old => ({...old,read:true}))
  },[page])
  useEffect(() => {
    if (!mobile) return
    function dismiss(e:KeyboardEvent) { if (e.key==='Escape') setMobile(false) }
    const large = window.matchMedia('(min-width:981px)')
    function resize() { if (large.matches) setMobile(false) }
    large.addEventListener('change',resize)
    document.addEventListener('keydown',dismiss)
    return () => {
      large.removeEventListener('change', resize)
      document.removeEventListener('keydown',dismiss)
    }
  },[mobile])
  const overview = page==='overview'
  const filterable = page!=='creatives' && page!=='updates'
  const subhead = {
    overview: null,
    campaigns: 'Meta Ads · '+data.range,
    pipeline: 'Select a stage to see every lead that reached it.',
    reports: 'Alder Homes · Meta Ads · '+data.range,
    creatives: 'Preview your ads, leave feedback and approve new versions.',
    updates: 'Campaign changes and new creative from your team.',
  }
  const nav = (links:Page[]) => links.map(key => {
    const {icon:Icon,title} = pages[key]
    return <a key={key} className="nav-item" href={'#'+key} aria-current={page===key?'page':undefined}
      onClick={() => {setMobile(false); if (key==='pipeline') {setStage(0);filterCampaign(-1)}}}>
      <Icon size={18}/>{title}{key==='creatives' && count>0 && <span className="count">{count}</span>}
      {key==='updates' && !demo.read && <span className="unread"/>}
    </a>
  })
  function show(type: 'account'|'help'|'settings'|'export') { setMobile(false); setModal({type}) }
  return <>
    <div className={'app' + (collapsed?' collapsed':'') + (mobile?' mobile-open':'')}>
      {mobile && <button aria-label="Dismiss menu" className="shade" onClick={() => setMobile(false)}/>}
      <aside>
        <a href="#overview" className="wordmark" onClick={() => setMobile(false)}><img src={logo} alt=""/>Sorevi Scale</a>
        <button className="icon-btn close-menu" aria-label="Close menu" onClick={() => setMobile(false)}><X size={18}/></button>
        <button className="account" onClick={() => show('account')}><HouseMark/><span>Alder Homes<small>Demo workspace</small></span><ChevronsUpDown size={15}/></button>
        <nav aria-label="Client portal">
          <div className="nav-label">Workspace</div>
          {nav(['overview','campaigns','pipeline','reports'])}
          <div className="nav-label">Collaboration</div>
          {nav(['creatives','updates'])}
        </nav>
        <div className="nav-foot">
          <button className="nav-item" onClick={() => show('settings')}><Settings size={18}/>Settings</button>
          <button className="nav-item" onClick={() => show('help')}><CircleHelp size={18}/>Help & support</button>
          <button className="profile" onClick={() => show('settings')}>
            <img className="avatar" src={photo('remodeling-portrait')} alt=""/><span>{demo.name}<small>Client admin</small></span><ChevronDown size={15}/>
          </button>
        </div>
      </aside>
      <main inert={mobile}>
        <div className="content">
          <header>
            <button className="icon-btn collapse" aria-label={collapsed?'Show sidebar':'Hide sidebar'} onClick={() => setCollapsed(!collapsed)}><PanelLeft size={18}/></button>
            <button className="icon-btn hamburger" aria-label="Open menu" onClick={() => setMobile(true)}><Menu size={21}/></button>
            <span className="divider"/><span className="brand-crumb">Alder Homes <ChevronRight size={14}/></span><span className="breadcrumb">{pages[page].title}</span><span className="demo-label">Demo</span>
            <SlackLink/><span className="divider"/>
            <Popover label="Notifications" buttonClass="icon-btn bell" trigger={<><Bell size={19}/>{!demo.read && <i className="unread"/>}</>}>
              {dismiss => <div className="notifications">
                <div className="card-head"><h3>Notifications</h3>{!demo.read && <button className="text-link" onClick={() => setDemo({...demo,read:true})}>Mark all read</button>}</div>
                <Activity reviews={demo.reviews} open={e => {dismiss();openEvent(e)}} limit={3}/>
                <a className="text-link" href="#updates" onClick={dismiss}>All updates <ChevronRight size={14}/></a>
              </div>}
            </Popover>
          </header>
          <div className="page-head">
            <div><h1>{overview ? <><MetaLogo/>Meta Ads dashboard</> : pages[page].title}</h1>
              {subhead[page] && <div className="subhead">{subhead[page]}</div>}
            </div>
            {filterable && <div className="page-actions">
              <PeriodPicker days={days} setDays={setDays}/>
              {(overview || page === 'reports') && <Popover buttonClass="button scope" label="Filter by campaign"
                trigger={<><Megaphone size={16}/><span>{campaigns[scope]?.name ?? 'All campaigns'}</span><ChevronDown size={14}/></>}>
                {dismiss => <div className="choices campaign-options">
                  {[-1,...campaigns.flatMap((c,i)=>c.status==='Active'?[i]:[])].map(i =>
                    <button key={i} aria-pressed={scope===i} onClick={() => {setScope(i); dismiss()}}>
                      {campaigns[i]?.name ?? 'All campaigns'}{i===scope && <Check size={15}/>}
                    </button>)}
                </div>}
              </Popover>}
              {(overview || page==='reports' || page==='campaigns') && <button className="button primary" aria-label="Export report" onClick={() => show('export')}><Download size={16}/>Export report</button>}
            </div>}
          </div>
          {overview && <>
            <Metrics data={data} active={metric} select={m => {
              setMetric(m)
              if (window.matchMedia('(max-width: 700px)').matches) document.querySelector('.performance')?.scrollIntoView({behavior:'smooth',block:'center'})
            }}/>
            <div className="overview-grid">
              <Performance data={data} metric={metric} select={setMetric}/>
              <AdQueue key={scope} campaign={scope} reviews={demo.reviews} open={openCreative}/>
              <Campaigns compact scope={scope} days={days} open={openCampaign}/>
              <PipelineSummary stats={data.stats} open={i=>pipeline(i,scope)}/>
            </div>
          </>}
          {page === 'campaigns' && <Campaigns days={days} open={openCampaign}/>}
          {page === 'pipeline' && <Pipeline key={days+':'+campaign} data={data} stage={stage} choose={setStage} campaign={campaign} filter={filterCampaign} showLead={lead => setModal({type:'lead',lead})}/>}
          {page === 'reports' && <Reports data={data}/>}
          {page === 'creatives' && <Library reviews={demo.reviews} open={openCreative}/>}
          {page === 'updates' && <section className="card updates"><Activity open={openEvent} reviews={demo.reviews}/></section>}
          <footer>Demo data · Alder Homes{filterable && ' · '+data.range}</footer>
        </div>
      </main>
    </div>
    <div className="print-only"><h1>Alder Homes</h1><Reports data={data}/></div>
    {modal?.type === 'campaign' && <CampaignDialog id={modal.id} reviews={demo.reviews} days={days} openCreative={openCreative} close={close} pipeline={() => pipeline(0,modal.id)}/>}
    {modal?.type === 'lead' && <LeadDialog lead={modal.lead} close={close} campaign={() => openCampaign(modal.lead.campaign)}/>}
    {modal?.type === 'creative' && <ReviewDialog days={days} openCampaign={openCampaign} author={demo.name} id={modal.id} review={demo.reviews[modal.id]} save={review => setDemo({...demo,reviews:{...demo.reviews,[modal.id]:review}})} close={close}/>}
    {modal?.type === 'export' && <ExportDialog data={data} close={close} print={() => {close(); requestAnimationFrame(() => window.print())}}/>}
    {modal?.type === 'settings' && <SettingsDialog demo={demo} close={close} save={next => {setDemo(next);setDays(next.period);close()}}/>}
    {modal?.type === 'account' && <Dialog title="Your workspace" close={close}>
      <div className="dialog-content"><div className="row"><HouseMark/><h3>Alder Homes</h3></div>
        <p>Remodeling · Phoenix, Arizona</p><hr/><div className="row"><MetaLogo/>Meta Ads · {campaigns.filter(c=>c.status==='Active').length} active campaigns</div>
        <p>This demo uses fictional campaign and pipeline data. Activity and reviews are local to this browser.</p>
        <button className="text-link" onClick={() => show('settings')}>Workspace settings <ChevronRight size={15}/></button></div>
    </Dialog>}
    {modal?.type === 'help' && <Dialog title="Help & support" close={close}><div className="dialog-content">
      <h3>Talk to Sorevi Scale</h3><p>Open Slack and select your shared channel for questions about your campaigns.</p><SlackLink/><hr/>
      <h3>Reading your dashboard</h3>{metrics.map(m => <details key={m.key}><summary>{m.label}</summary><p>{m.definition}</p></details>)}
      <details><summary>How do I review an ad?</summary><p>Open Creatives, choose Needs review and select a draft. Pause the video to comment on a specific moment. You can approve the draft or request changes.</p></details>
      <details><summary>What do the pipeline numbers mean?</summary><p>Each count includes every lead that reached that stage. The percentages show the share of all leads from the selected period.</p></details>
    </div></Dialog>}
  </>
}
function SettingsDialog({demo,close,save}: {demo:typeof defaultState,close:()=>void,save:(d:typeof defaultState)=>void}) {
  const [reset,setReset] = useState(false)
  const [name,setName] = useState(demo.name)
  const [period,setPeriod] = useState(demo.period)
  return <Dialog title="Settings" close={close}><form className="dialog-content" onSubmit={e=>{e.preventDefault();if(name.trim())save({...demo, name:name.trim(),period})}}>
    <label>Display name<input required maxLength={32} value={name} onChange={e=>setName(e.target.value)}/></label>
    <label>Default date range<select value={period} onChange={e=>setPeriod(+e.target.value)}>{[7,14,30,90].map(n=><option key={n} value={n}>Last {n} days</option>)}</select></label>
    <button className="button primary" disabled={!name.trim()}>Save settings</button><hr/>
    <p>{reset?'Reset profile, approvals and comments in this browser?':'You’re viewing a demo workspace. Changes are saved in this browser.'}</p>
    <button type="button" className="text-link" onClick={()=>reset?save(defaultState):setReset(true)}>{reset?'Confirm reset':'Reset demo'}</button>
  </form></Dialog>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>)
