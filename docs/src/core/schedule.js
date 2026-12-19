import {shift, distance, weekday, days, monthEnd, count, label} from './dates.js'

const lookup = new WeakMap()
export function checked(h,date) {
  let dates=lookup.get(h.checks)
  if(!dates) { dates=new Set(h.checks); lookup.set(h.checks,dates) }
  return dates.has(date)
}

export function planAt(h,date) {
  for(let i=h.plans.length-1;i>=0;i--) {
    if(h.plans[i].from<=date) return h.plans[i]
  }
}
export function scheduled(h,date) {
  const p = planAt(h,date)
  if (!p || (h.archive && date>=h.archive)) return false
  if(h.pauses?.some(([from,to])=>date>=from && date<to)) return false
  switch(p.kind) {
    case 'daily': return true
    case 'weekly': return p.days.includes(weekday(date))
    case 'interval': return distance(p.anchor || p.from,date)%p.every === 0
    case 'monthly': return +date.slice(-2) === Math.min(p.day,monthEnd(date))
  }
}

export function pattern(p) {
  switch(p.kind) {
    case 'daily': return 'Каждый день'
    case 'weekly': return p.days.map(i=>days[i]).join(', ')
    case 'interval': return 'Раз в '+count(p.every)
    case 'monthly': return p.day+'-го числа'
  }
}

export function nextDate(h,after) {
  if(h.archive && h.archive<=after) return null
  let d = [shift(after,1),h.plans[0].from].sort()[1]
  for(let i=0;i<366;i++,d=shift(d,1)) if(scheduled(h,d)) return d
  return null
}

export function agenda(habits,date,now) {
  const time = h => planAt(h,date).time
  const rank = h => checked(h,date) ? 3 : time(h)<=now ? 0 : 1
  return habits.filter(h=>scheduled(h,date)).sort((a,b)=>
    rank(a)-rank(b) || time(a).localeCompare(time(b)) || a.name.localeCompare(b.name,'ru'))
}

export function timing(time,now) {
  const minutes = t => +t.slice(0,2)*60 + +t.slice(3)
  const left = minutes(time)-minutes(now)
  if (left>60) return ''
  if (left>0) return 'Через '+left+' мин'
  return left>=-15 ? 'Сейчас' : 'Пора'
}

// Already completed and past occurrences keep the original schedule.
export function reschedule(h,plan,day) {
  const start = h.plans[0].from
  const from = day < start ? plan.from : h.checks.includes(day) ? shift(day,1) : day
  const old = h.plans.at(-1)
  const same = old.kind===plan.kind && old.day===plan.day && old.every===plan.every &&
    String(old.days)===String(plan.days)
  if(same && old.time===plan.time && (start<=day || start===from)) return h.plans
  const updated = {...plan,from}
  if(same && start<=day && plan.kind==='interval') {
    // Changing only the reminder time must not reset the interval phase.
    updated.anchor = old.anchor || old.from
  }
  return [...h.plans.filter(p=>p.from<from),updated]
}

export function nextLabel(date,day) {
  return date===shift(day,1) ? 'Завтра' : label(date)
}
