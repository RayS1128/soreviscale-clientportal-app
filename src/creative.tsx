import spot from './media/remodeling.mp4'
import { photo } from './media'
import { useRef, useState } from 'react'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Film, Image as ImageIcon, Images, MessageSquare, Play, Send, Undo2 } from 'lucide-react'
import type { ReviewStatus } from './data'
import { campaigns, creatives } from './data'
import { Dialog, Empty, Status } from './ui'

interface Comment {author:string, body:string, time?:number, at:number}
export interface Review { comments: Comment[], status: ReviewStatus }
export type Reviews = Record<number, Review>
export const initialReviews = Object.fromEntries(creatives.map((c,i) => [i, { comments: [], status:c.status }])) as Reviews
export const pending = (reviews: Reviews) => creatives.flatMap((_,i) => reviews[i].status === 'Needs review' ? [i] : [])
const types = {Video: Film, Image: ImageIcon, Carousel: Images}

function Thumb({id}: {id:number}) {
  const creative = creatives[id]
  return <span className="thumb">
    <img src={photo(creative.poster)} alt="" />
    {creative.type === 'Video' && <span className="play"><Play size={11} fill="currentColor"/></span>}
  </span>
}
type ListProps = {reviews:Reviews, open:(id:number)=>void}
export function NeedsReview({reviews,open}: ListProps) {
  const ids = pending(reviews)
  return <section className="card review-list">
    <div className="card-head"><h2>Needs review <span className="count">{ids.length}</span></h2><a href="#creatives" className="text-link">View all <ArrowRight size={15}/></a></div>
    {ids.map(i => <button key={i} onClick={() => open(i)} className="review-item">
      <Thumb id={i}/><span className="item-title">{creatives[i].name}<small>{creatives[i].type} ad · Version {creatives[i].version}</small></span>
      <ChevronRight size={17}/>
    </button>)}
    {!ids.length && <Empty><Check size={20}/> You’re all caught up.</Empty>}
  </section>
}

export function Library({reviews,open}: ListProps) {
  const [filter,setFilter] = useState('All')
  const tabs = ['All', 'Needs review', 'Live', 'Approved', 'Changes requested','Paused']
  return <>
    <div className="tabs library-tabs">{tabs.map(t => <button key={t} aria-pressed={filter===t} onClick={() => setFilter(t)}>{t}</button>)}</div>
    <div className="library">{creatives.map((c,i) => {
      const Icon = types[c.type]
      if (filter !== 'All' && reviews[i].status!==filter) return null
      return <button className="card creative" key={i} onClick={() => open(i)}>
        <Thumb id={i}/><div className="creative-caption">
          <span className="row"><Icon size={15}/>{c.type} · V{c.version}<Status>{reviews[i].status}</Status></span>
          <h3>{c.name}</h3><small>{campaigns[c.campaign].name}</small>
        </div>
      </button>
    })}</div>
    {!Object.values(reviews).some(r => filter === 'All' || r.status===filter) && <section className="card"><Empty>No creatives in this view yet.</Empty></section>}
  </>
}
const stamp = (t:number) => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export function ReviewDialog({id, author, review, save, close}: {
  id:number, author:string, review:Review, save:(r:Review)=>void, close:()=>void
}) {
  const creative = creatives[id]
  const [slide,setSlide] = useState(0)
  const [comment,setComment] = useState('')
  const [prompt,setPrompt] = useState(false)
  const [timed, setTimed] = useState(true)
  const [time, setTime] = useState(0)
  const video = useRef<HTMLVideoElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const comments = useRef<HTMLDivElement>(null)
  const frames = creative.slides ?? [creative.poster]
  const isVideo = creative.type === 'Video'
  const canReview = review.status === 'Needs review'
  function update(status:ReviewStatus) {
    const body = comment.trim()
    if (status === 'Changes requested' && !body && !review.comments.length) {
      setPrompt(true);input.current?.focus();return
    }
    const next = body ? [...review.comments, {body, author, time: timed && isVideo ? time : undefined, at: Date.now()}] : review.comments
    save({status, comments:next})
    setComment('')
    setPrompt(false)
    requestAnimationFrame(() => comments.current?.scrollTo({top:comments.current.scrollHeight}))
  }
  return <Dialog title={creative.name} wide close={close}>
    <div className="review-layout">
      <div className="viewer">
        {isVideo ? <video ref={video} controls playsInline preload="metadata" poster={photo(creative.poster)} src={spot} onTimeUpdate={e => setTime(e.currentTarget.currentTime)}/>
          : <img src={photo(frames[slide])} alt={creative.name + ' · slide ' + (slide+1)}/>}
        {frames.length>1 && <div className="slide-controls"><button aria-label="Previous image" className="icon-btn" disabled={slide===0} onClick={() => setSlide(slide-1)}><ChevronLeft size={18}/></button>
          {slide+1} / {frames.length}<button aria-label="Next image" className="icon-btn" disabled={slide===frames.length-1} onClick={() => setSlide(slide+1)}><ChevronRight size={18}/></button></div>}
      </div>
      <div className="feedback">
        <div className="row"><Status>{review.status}</Status><span>{creative.type} ad · V{creative.version}</span></div>
        <p>{campaigns[creative.campaign].name} · Meta Ads</p>
        <h3><MessageSquare size={16}/> Comments ({review.comments.length})</h3>
        <div className="comments" ref={comments}>
          {!review.comments.length && <p>Leave feedback for your creative team.</p>}
          {review.comments.map((c,i) => <div className="comment" key={i}><strong>{c.author}</strong>
            {c.time !== undefined && <button onClick={() => {if (video.current) video.current.currentTime = c.time!}}>{stamp(c.time)}</button>}<div>{c.body}</div></div>)}
        </div>
        <div className="comment-form">
          <textarea ref={input} aria-label="Comment" value={comment} onChange={e => {setComment(e.target.value);setPrompt(false)}} onFocus={() => video.current?.pause()} placeholder="Add a comment…"/>
          <div>{isVideo && <label><input type="checkbox" checked={timed} onChange={e => setTimed(e.target.checked)}/>At {stamp(time)}</label>}
            <button className="icon-btn" aria-label="Post comment" disabled={!comment.trim()} onClick={() => update(review.status)}><Send size={16}/></button>
          </div>
        </div>
        {prompt && <span role="alert">Add a comment describing the changes.</span>}
        {canReview ? <div className="decision">
          <button className="button" onClick={() => update('Changes requested')}>Request changes</button>
          <button className="button primary" onClick={() => update('Approved')}><Check size={16}/>Approve</button>
        </div> : creative.status==='Needs review' && <button className="button" onClick={() => update('Needs review')}><Undo2 size={16}/>Undo decision</button>}
        <small>Demo only. Feedback stays in this browser.</small>
      </div>
    </div>
  </Dialog>
}

export const events = [
  { type: 'creative', id:0, title:'Meet Your Designer is ready for review', detail:'Video ad · Version 2', time:'2 hours ago' },
  { type: 'creative', id:1, title:'The Bath Transformation is ready for review', detail:'Carousel ad · Version 1', time:'5 hours ago' },
  { type: 'creative', id:2, title:'The Heart of the Home went live', detail:'Kitchen Remodels · Facebook and Instagram', time:'Yesterday' },
  { type: 'campaign', id:1, title:'Whole Home Renovation expanded to Mesa', detail:'Audience updated · East Valley', time:'3 days ago' },
  { type: 'campaign', id:2, title:'Bathroom Makeovers added a new audience', detail:'Campaign · Meta Ads', time:'40 days ago' },
]
export function Activity({open, reviews, limit = events.length}: {open:(e:typeof events[number])=>void,reviews:Reviews,limit?:number}) {
  return <div className="activity">{events.slice(0,limit).map(e => {
    const c = e.type === 'creative'
    const decided = c && creatives[e.id].status==='Needs review' && reviews[e.id].status!=='Needs review'
    return <button key={e.title} onClick={() => open(e)}>
      <img src={photo((c ? creatives[e.id].poster : campaigns[e.id].image))} alt=""/>
      <span className="item-title">{decided ? creatives[e.id].name+' · '+reviews[e.id].status : e.title}<small>{e.detail} · {e.time}</small></span>
      <ChevronRight size={16}/>
    </button>
  })}</div>
}
