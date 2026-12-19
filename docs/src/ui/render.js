import {today,count,clock} from '../core/dates.js'
import {timing,agenda,checked} from '../core/schedule.js'
import {overview} from '../core/progress.js'
import {header,home,row} from './home.js'
import {stats} from './stats.js'

const $=selector=>document.querySelector(selector)
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const observer='IntersectionObserver' in window ? new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries) if(isIntersecting) {
    target.classList.remove('waiting')
    observer.unobserve(target)
  }
},{rootMargin:'0px 0px 35px 0px'}) : null

function updateRun(summary) {
  const button=$('header .run')
  const value=count(summary.run.current)
  button.querySelector('span').textContent=value
  button.setAttribute('aria-label','Общая серия, '+value)
}

export function render(habits,screen,date,period,cursor,animate=false) {
  const showStats=screen==='stats'
  const main=$('main')
  if(!$('#view')) {
    main.innerHTML=header(habits,showStats)+'<div id="view"></div>'
  } else {
    updateRun(overview(habits,today()))
    const nav=$('header nav')
    nav.classList.toggle('second',showStats)
    nav.querySelectorAll('button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===Number(showStats))))
  }
  observer?.disconnect()
  const view=$('#view')
  view.innerHTML=showStats?stats(habits,period,cursor):home(habits,date)
  if(reduce.matches) return
  if(animate) {
    view.querySelector('h1')?.animate?.([{opacity:0,filter:'blur(4px)',transform:'translateY(4px)'},{opacity:1,filter:'none',transform:'none'}],{duration:270,easing:'ease-out'})
  }
  if(!observer) return
  // Avoid measuring individual cards. Leave the first screen ready to read.
  const cards=view.querySelectorAll('.reveal')
  for(let i=3;i<cards.length;i++) {
    cards[i].classList.add('waiting')
    observer.observe(cards[i])
  }
}

export function updateTimes() {
  const now=clock()
  for(const el of document.querySelectorAll('#agenda article:not(.done) .tag')) {
    const hint=timing(el.closest('article').dataset.time,now)
    if(el.textContent!==hint) {
      el.textContent=hint
      el.hidden=!hint
    }
  }
}

export function updateCheck(habits,habit,date) {
  const list=$('#agenda')
  const previous=list?.querySelector('[data-id="'+habit.id+'"]')
  if(!previous) return false
  const items=agenda(habits,date,clock())
  const total=items.length
  const done=items.reduce((sum,h)=>sum+Number(checked(h,date)),0)
  const percent=Math.round(100*done/total)
  const next=items[items.indexOf(habit)+1]
  const before=next?list.querySelector('[data-id="'+next.id+'"]'):null
  const focused=previous.contains(document.activeElement) && document.activeElement.matches(':focus-visible')
  const template=document.createElement('template')
  template.innerHTML=row(habit,date)
  const card=template.content.firstElementChild
  observer?.unobserve(previous)
  previous.remove()
  list.insertBefore(card,before)
  if(focused) card.querySelector('.check').focus({preventScroll:true})
  const summary=overview(habits,today())
  updateRun(summary)
  $('.progress span').textContent='Выполнено '+done+' из '+total
  $('.progress b').textContent=percent+'%'
  $('progress').value=percent
  $('.week [aria-pressed=true]').classList.toggle('hit',summary.hits.has(date))
  if(!reduce.matches) card.animate?.([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:220})
  return true
}
