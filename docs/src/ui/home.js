import {today,week,days,label,shift,clock,count} from '../core/dates.js'
import {agenda,checked,planAt,pattern,nextDate,nextLabel,timing} from '../core/schedule.js'
import {personalRun,overview} from '../core/progress.js'
import {esc,icon,mini,ideas,sticker,capitalize} from './common.js'

export function header(habits,stats) {
  const run=overview(habits,today()).run.current
  return `<header>
    <button class="logo" data-do="home"><img src="./assets/bunny.svg" alt="">Bunny</button>
    <nav class="tabs ${stats?'second':''}">
      <button data-do="home" aria-pressed="${!stats}">${icon('home')}Сегодня</button>
      <button data-do="stats" aria-pressed="${stats}">${icon('stats')}Статистика</button>
    </nav>
    <div class="tools"><button class="run" data-do="series" aria-label="Общая серия, ${count(run)}">${sticker(15)}<span>${count(run)}</span></button>
    ${mini('settings','settings','Настройки')}</div></header>`
}

function calendar(date,habits) {
  const hits=overview(habits,today()).hits
  return `<div class="week">
    ${mini('prev','left','Предыдущая неделя')}
    ${week(date).map((d,i)=>`<button data-do="day" data-date="${d}" aria-label="${label(d)}" class="${hits.has(d)?'hit':''} ${d===today()?'today':''}" aria-pressed="${date===d}"><small>${days[i]}</small><b>${+d.slice(-2)}</b></button>`).join('')}
    ${mini('next','right','Следующая неделя')}
  </div>`
}

export function row(h,date,upcoming=false) {
  const p=planAt(h,date), done=checked(h,date), future=date>today()
  const run=personalRun(h,today()).current
  const hint=!done && date===today() ? timing(p.time,clock()) : ''
  return `<article class="card glass reveal ${done?'done':''}" data-id="${h.id}" data-time="${p.time}">
    <button class="body" data-do="edit">
      <span class="tile t${h.icon}">${sticker(h.icon)}</span>
      <span class="info"><strong>${esc(h.name)}</strong>
      <span class="meta">${icon(h.remind?'bell':'clock')}${upcoming?nextLabel(date,today())+', ':''}${p.time}
      ${!upcoming?`<span class="sep">·</span><span>${pattern(p)}</span>`:''}</span></span>
    </button>
    ${!upcoming && date===today()?`<small class="tag" ${hint?'':'hidden'}>${hint}</small>`:''}
    ${run?`<span class="fire" aria-label="Серия ${run}">${sticker(15)}${run}</span>`:''}
    ${future?mini('edit','right','Изменить'):`<button class="check" data-do="toggle" role="checkbox" aria-checked="${done}" aria-label="${esc(h.name)}">${icon('check')}</button>`}
  </article>`
}

export function home(habits,date) {
  const day=today(),list=agenda(habits,date,clock())
  const done=list.filter(h=>checked(h,date)).length
  const percent=list.length?Math.round(done/list.length*100):0
  const title=date===day?'Мой день':date===shift(day,1)?'Завтра':date===shift(day,-1)?'Вчера':label(date)
  const planned=new Set(list)
  const upcoming=date===day ? habits.filter(h=>!planned.has(h)&&!h.archive)
    .map(h=>[h,nextDate(h,day)]).filter(([,d])=>d)
    .sort(([a,x],[b,y])=>(x+planAt(a,x).time).localeCompare(y+planAt(b,y).time)) : []
  const noHabits=!habits.some(h=>!h.archive) && date===day
  const message=noHabits?'Начни с одной маленькой привычки':list.length?'Выполнено '+done+' из '+list.length:'На этот день планов нет'
  return `<section class="hero">
      <img class="mascot" src="./assets/hero.webp" alt="" fetchpriority="high">
      <div class="intro">
        <time>${capitalize(label(date,{weekday:'long',day:'numeric',month:'long'}))}</time>
        <h1>${title} ${icon('heart')}</h1>
        <div class="progress"><span>${message}</span>${list.length?`<b>${percent}%</b>`:''}</div>
        ${list.length?`<div class="track"><progress value="${percent}" max="100"></progress></div>`:''}
      </div>
    </section>
    ${calendar(date,habits)}
    <div class="heading"><h2>${noHabits?'Мои привычки':date===day?'На сегодня':'Привычки'}</h2>
      <button type="button" class="primary" data-do="new" aria-haspopup="dialog">${icon('plus')}Создать привычку</button>
    </div>
    ${noHabits?`<p class="hint">Идеи для старта</p>
      ${ideas.map(([name,i,time],j)=>`<button class="card glass suggestion reveal" data-do="idea" data-index="${j}">
      <span class="tile t${i}">${sticker(i)}</span><span class="info"><strong>${name}</strong><span class="meta">${icon('clock')}${time} <span>·</span> Каждый день</span></span>
      <span class="add">${icon('plus')}</span></button>`).join('')}`:
      list.length?`<div id="agenda">${list.map(h=>row(h,date)).join('')}</div>`: `<p class="empty glass">На этот день ничего не запланировано</p>`}
    ${upcoming.length?`<h2 class="later">Дальше по плану</h2>${upcoming.map(([h,d])=>row(h,d,true)).join('')}`:''}`
}
