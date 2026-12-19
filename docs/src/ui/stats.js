import {today,week,days,label,shift,monthEnd,count,times} from '../core/dates.js'
import {personalRun,overview,reportFor} from '../core/progress.js'
import {esc,mini,sticker,icon} from './common.js'

export function stats(habits,period,cursor) {
  const day=today(), {all,run}=overview(habits,day)
  const monthly=period==='month'
  const first=monthly ? cursor.slice(0,8)+'01' : week(cursor)[0]
  const dates=monthly ? Array.from({length:monthEnd(first)},(_,i)=>shift(first,i)) : week(cursor)
  const last=dates.at(-1), end=last>day?day:last
  const {summary:report,bars:columns,rows}=reportFor(habits,dates,end)
  const bars=dates.map((d,i)=>{
    const {planned,done,percent}=columns[i]
    return `<button data-date="${d}" data-do="day" aria-label="${label(d)}, выполнено ${done} из ${planned}" class="${d===day?'now':''}">
      <span class="column"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <rect x="0" width="100" y="${100-percent}" height="${percent}" fill="currentColor"/>
      </svg></span>
      <small>${monthly?(i%5===0?i+1:''):days[i]}</small></button>`
  }).join('')
  return `<div class="stathead"><h1>Статистика</h1>
    <div class="tabs ${monthly?'second':''}">
    <button data-do="week" aria-pressed="${!monthly}">Неделя</button>
    <button data-do="month" aria-pressed="${monthly}">Месяц</button></div></div>
    <div class="metrics">
      <button type="button" class="glass series-button" data-do="series" aria-haspopup="dialog">
        ${sticker(15)}${icon('right')}<strong>${count(run.current)}</strong><span>Текущая серия</span>
      </button>
      <div class="glass">${sticker(11)}<strong>${count(run.best)}</strong>Лучшая серия</div>
      <div class="glass">${sticker(4)}<strong>${count(all.length)}</strong>Всего с отметками</div>
    </div>
    <section class="glass chart">
      <div class="range">${mini('earlier','left','Назад')}<b>${monthly?label(first,{month:'long',year:'numeric'}):label(first)+' — '+label(last,{day:'numeric',month:'long',year:'numeric'})}</b>
      <button class="mini" aria-label="Вперёд" data-do="later" ${last>=day?'disabled':''}>${icon('right')}</button></div>
      <h2><span>${report.percent}%</span><small>Выполнено ${report.done} из ${report.planned}<br>Дней с отметками — ${report.active}</small></h2>
      <div class="bars ${monthly?'month':''}">${bars}</div>
    </section>
    <h2 class="later">По привычкам</h2>
    ${habits.map(h=>{
      const s=personalRun(h,day), rec=rows.get(h)
      if(h.archive && !rec.planned) return ''
      return `<button class="card glass reveal" data-do="edit" data-id="${h.id}">
        <span class="tile t${h.icon}">${sticker(h.icon)}</span>
        <span class="info"><strong>${esc(h.name)}${h.archive?' · Архив':''}</strong>
        <small>Серия · ${times(s.current)} &nbsp; Рекорд · ${times(s.best)}</small></span>
        <b>${rec.done} из ${rec.planned}</b></button>`
    }).join('') || '<p class="empty glass">Здесь появятся твои привычки</p>'}`
}
