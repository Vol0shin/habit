import {today,week,days,label,shift,clock,count} from '../core/dates.js'
import {agenda,planAt,pattern,nextDate,nextLabel,timing} from '../core/schedule.js'
import {streak,activeDays} from '../core/progress.js'
import {esc,icon,mini,ideas,sticker,capitalize} from './common.js'

export function header(habits,stats) {
  const run=streak(activeDays(habits),today()).current
  return `<header>
    <button class="logo" data-do="home"><img src="./assets/bunny.svg" alt="">Bunny</button>
    <nav class="tabs ${stats?'second':''}">
      <button data-do="home" aria-pressed="${!stats}">${icon('home')}Сегодня</button>
      <button data-do="stats" aria-pressed="${stats}">${icon('stats')}Статистика</button>
    </nav>
    <div class="tools"><button class="run" data-do="series" aria-label="Общая серия, ${count(run)}">${sticker(15)}${count(run)}</button>
    ${mini('settings','settings','Настройки')}</div></header>`
}

function calendar(date,habits) {
  const hits=new Set(activeDays(habits))
  return `<div class="week glass">
    ${mini('prev','left','Предыдущая неделя')}
    ${week(date).map((d,i)=>`<button data-do="day" data-date="${d}" aria-label="${label(d)}" class="${hits.has(d)?'hit':''} ${d===today()?'today':''}" aria-pressed="${date===d}"><small>${days[i]}</small><b>${+d.slice(-2)}</b></button>`).join('')}
    ${mini('next','right','Следующая неделя')}
  </div>`
}

function row(h,date,upcoming=false) {
  const p=planAt(h,date), done=h.checks.includes(date), future=date>today()
  const run=streak(h.checks,today(),h).current
  const hint=!done && date===today() ? timing(p.time,clock()) : ''
  return `<article class="card glass reveal ${done?'done':''}" data-id="${h.id}">
    <button class="body" data-do="edit">
      <span class="tile t${h.icon}">${sticker(h.icon)}</span>
      <span class="info"><strong>${esc(h.name)}</strong>
      <span class="meta">${icon(h.remind?'bell':'clock')}${upcoming?nextLabel(date,today())+', ':''}${p.time}
      ${!upcoming?`<span class="sep">·</span><span>${pattern(p)}</span>`:''}</span></span>
    </button>
    ${hint?`<small class="tag">${hint}</small>`:''}
    ${run?`<span class="fire" aria-label="Серия ${run}">${sticker(15)}${run}</span>`:''}
    ${future?mini('edit','right','Изменить'):`<button class="check" data-do="toggle" role="checkbox" aria-checked="${done}" aria-label="${esc(h.name)}">${icon('check')}</button>`}
  </article>`
}

export function home(habits,date) {
  const day=today(),list=agenda(habits,date,clock())
  const done=list.filter(h=>h.checks.includes(date)).length
  const percent=list.length?Math.round(done/list.length*100):0
  const title=date===day?'Мой день':date===shift(day,1)?'Завтра':date===shift(day,-1)?'Вчера':label(date)
  const upcoming=date===day ? habits.filter(h=>!list.includes(h)&&!h.archive)
    .map(h=>[h,nextDate(h,day)]).filter(([,d])=>d)
    .sort(([a,x],[b,y])=>(x+planAt(a,x).time).localeCompare(y+planAt(b,y).time)) : []
  const noHabits=!habits.some(h=>!h.archive) && date===day
  const message=noHabits?'Начни с одной маленькой привычки':list.length?'Выполнено '+done+' из '+list.length:'На этот день планов нет'
  return `<section class="hero">
      <div class="intro">
        <time>${capitalize(label(date,{weekday:'long',day:'numeric',month:'long'}))}</time>
        <h1>${title} ${icon('heart')}</h1>
        <div class="progress">${message}${list.length?`<b>${percent}%</b>`:''}</div>
        ${list.length?`<div class="track"><progress value="${percent}" max="100"></progress></div>`:''}
      </div>
    </section>
    ${calendar(date,habits)}
    <div class="heading"><h2>${noHabits?'Мои привычки':date===day?'На сегодня':'Привычки'}</h2>
      <button class="primary" data-do="new">${icon('plus')}Создать привычку</button>
    </div>
    ${noHabits?`<p class="hint">Идеи для старта</p>
      ${ideas.map(([name,i,time],j)=>`<button class="card glass suggestion reveal" data-do="idea" data-index="${j}">
      <span class="tile t${i}">${sticker(i)}</span><span class="info"><strong>${name}</strong><span class="meta">${icon('clock')}${time} <span>·</span> Каждый день</span></span>
      <span class="add">${icon('plus')}</span></button>`).join('')}`:
      list.map(h=>row(h,date)).join('') || `<p class="empty glass">На этот день ничего не запланировано</p>`}
    ${upcoming.length?`<h2 class="later">Дальше по плану</h2>${upcoming.map(([h,d])=>row(h,d,true)).join('')}`:''}`
}
