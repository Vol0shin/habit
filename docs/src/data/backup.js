import {icons} from '../core/icons.js'
import {shift,today} from '../core/dates.js'
import {scheduled} from '../core/schedule.js'

const ensure = ok => { if (!ok) throw Error('Проверь файл. Нужна целая копия Bunny версии 1.') }
const date = d => typeof d==='string' && /^20\d\d-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && shift(d,0)===d
const inRange = (v,min,max)=>Number.isInteger(v) && v>=min && v<=max

function validatePlan(p) {
  ensure(date(p.from) && typeof p.time==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.time))
  const plan={from:p.from,kind:p.kind,time:p.time}
  if(p.kind==='weekly') {
    ensure(Array.isArray(p.days) && p.days.length && p.days.length<=7 && p.days.every(d=>inRange(d,0,6)))
    plan.days=[...new Set(p.days)].sort()
  } else if(p.kind==='interval') {
    ensure(inRange(p.every,2,365))
    plan.every=p.every
    if(p.anchor!=null) {
      ensure(date(p.anchor) && p.anchor<=p.from)
      plan.anchor=p.anchor
    }
  } else if(p.kind==='monthly') {
    ensure(inRange(p.day,1,31))
    plan.day=p.day
  } else ensure(p.kind==='daily')
  return plan
}

export function parseBackup(raw) {
  ensure(typeof raw==='string' && raw.length<=10*1024*1024)
  const data=JSON.parse(raw)
  ensure(data?.app==='bunny' && data.version===1 && Array.isArray(data.habits) && data.habits.length<=1000)
  const ids=new Set()
  const habits=data.habits.map(item=>{
    const {id,name,description,icon,remind,archive,checks}=item
    ensure(typeof id==='string' && /^[a-z0-9-]{8,64}$/i.test(id) && !ids.has(id))
    ids.add(id)
    ensure(typeof name==='string' && name.trim() && name.length<=80)
    ensure(typeof description==='string' && description.length<=500 && inRange(icon,0,icons.length-1))
    ensure(typeof remind==='boolean' && (archive===null || date(archive)))
    ensure(Array.isArray(item.plans) && item.plans.length && item.plans.length<=36525)
    const plans=item.plans.map(validatePlan)
    ensure(plans.every((p,i)=>!i || p.from>plans[i-1].from))
    const pauses=item.pauses??[]
    ensure(Array.isArray(pauses) && pauses.length<=36525)
    ensure(pauses.every((p,i)=>Array.isArray(p) && p.length===2 && date(p[0]) && date(p[1]) &&
      p[0]<p[1] && (!i || pauses[i-1][1]<=p[0])))
    const h={id,name:name.trim(),description,icon,remind,archive,plans,pauses}
    ensure(Array.isArray(checks) && checks.length<=36525)
    ensure(checks.every((d,i)=>date(d) && d<=shift(today(),1) && (!i || d>checks[i-1]) && scheduled(h,d)))
    return {...h,checks}
  })
  return habits
}

// Stable, device-independent payload for a future authenticated import endpoint.
export function serialize(habits) {
  return JSON.stringify({app:'bunny',version:1,exportedAt:new Date().toISOString(),habits},null,2)
}
export function download(habits) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([serialize(habits)],{type:'application/json'}))
  a.download='bunny-'+today()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
