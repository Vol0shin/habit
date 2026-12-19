import {today,days,weekday,shift,label,count} from '../core/dates.js'
import {overview} from '../core/progress.js'
import {checked} from '../core/schedule.js'
import {encouragement} from '../core/encouragement.js'
import {icon,sticker,esc} from './common.js'

function rangeText(first,last) {
  if(first===last) return label(last)
  if(first.slice(0,7)===last.slice(0,7)) return +first.slice(-2)+'–'+label(last)
  if(first.slice(0,4)===last.slice(0,4)) return label(first)+' – '+label(last)
  const year={day:'numeric',month:'short',year:'numeric'}
  return label(first,year)+' – '+label(last,year)
}

function summary(habits,date,day) {
  const habitsDone=habits.filter(h=>checked(h,date))
  const heading=date===day?'Сегодня':date===shift(day,-1)?'Вчера':label(date)
  return `<div class="history-title"><b>${heading}</b><small>${habitsDone.length?count(habitsDone.length,['отметка','отметки','отметок']):'Нет отметок'}</small></div>
    ${habitsDone.length?`<ul>${habitsDone.map(h=>`<li>${sticker(h.icon)}<span>${esc(h.name)}</span></li>`).join('')}</ul>`:''}`
}

// Seven rolling days keep yesterday next to today even on a Monday.
export function history(habits,end,selected,day=today()) {
  const {hits,all,run}=overview(habits,day)
  const start=shift(end,-6)
  const first=run.current?all[all.length-run.current]:null
  const cells=Array.from({length:7},(_,i)=>{
    const date=shift(start,i)
    const state=hits.has(date)?(first && date>=first?'lit':'past'):''
    return `<button type="button" class="${state}" aria-pressed="${date===selected}" data-do="series-day"
      data-date="${date}" aria-label="${label(date)}, ${state?'есть отметки':'нет отметок'}">
      <small>${days[weekday(date)]}</small><b>${+date.slice(-2)}</b>
      <span>${state?icon('check'):' '}</span></button>`
  }).join('')
  return `<div class="history-head">
      <button type="button" data-do="series-back" aria-label="На неделю назад" ${!all.length||start<=all[0]?'disabled':''}>${icon('left')}</button>
      <b>${rangeText(start,end)}</b>
      <button type="button" data-do="series-forward" aria-label="На неделю вперёд" ${end>=day?'disabled':''}>${icon('right')}</button>
    </div>
    <div class="history-days" data-end="${end}">${cells}</div>
    <div class="history-detail" aria-live="polite">${summary(habits,selected,day)}</div>`
}

export function browseHistory(button,habits) {
  const panel=button.closest('.history')
  const day=today()
  if(button.dataset.do==='series-day') {
    for(const cell of panel.querySelectorAll('[data-date]')) cell.setAttribute('aria-pressed',String(cell===button))
    panel.querySelector('.history-detail').innerHTML=summary(habits,button.dataset.date,day)
    return
  }
  const back=button.dataset.do==='series-back'
  const next=shift(panel.querySelector('.history-days').dataset.end,back?-7:7)
  const end=next>day?day:next
  const {hits}=overview(habits,day)
  const selected=Array.from({length:7},(_,i)=>shift(end,-i)).find(d=>hits.has(d)) || end
  panel.innerHTML=history(habits,end,selected,day)
  const control=panel.querySelector('[data-do="'+button.dataset.do+'"]')
  const focus=control.disabled?panel.querySelector('[aria-pressed=true]'):control
  focus.focus({preventScroll:true})
}

export function seriesContent(habits,day=today()) {
  const {run,all,hits}=overview(habits,day)
  const {title,text}=encouragement(run,hits.has(day))
  const selected=run.current?all.at(-1):day
  const period=run.current?rangeText(all[all.length-run.current],selected):''
  const record=run.best?'Рекорд — '+count(run.best):''
  const detail=[period,record].filter(Boolean).join(' · ')
  const body=`<p class="praise">${text}</p>
    ${detail?`<p class="personal-best">${detail}</p>`:''}
    <section class="history" aria-label="Дни с отметками">${history(habits,day,selected,day)}</section>
    <details><summary>Как считается серия?</summary>
    <p>Одна выполненная привычка засчитывает весь день. Если сегодня ещё нет отметки, серия сохранится до полуночи. Дни текущей серии выделены розовым, прошлые отметки — сиреневым.</p>
    <p>У каждой привычки есть своя серия по расписанию. Банни приготовила открытки за 5, 10, 15, 20 и больше выполнений подряд.</p></details>
    <button class="primary" data-do="${hits.has(day)?'close':'series-home'}">${hits.has(day)?'Так держать!':'К привычкам'}</button>`
  return {title,body}
}
