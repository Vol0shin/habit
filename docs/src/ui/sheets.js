import {today,weekday,days,count,times,label} from '../core/dates.js'
import {seriesContent} from './series.js'
import {icons,visibleIcons} from '../core/icons.js'
import {mini,icon,esc,ideas,sticker} from './common.js'

export const sheet=(title,body,scene=0,kind='')=>`<div class="sheet ${kind}">
  <div class="art scene${scene}">${mini('close','close','Закрыть')}</div>
  <div class="content"><h2 id="modal-title">${title}</h2>${body}</div></div>`

function iconChoices(selected,expanded) {
  return visibleIcons(selected,expanded).map(i=>`<label class="tile t${i}" title="${icons[i]}">
    <input type="radio" name="icon" aria-label="${icons[i]}" value="${i}" ${i===selected?'checked':''}>${sticker(i)}</label>`).join('')
}

export function toggleIcons(button) {
  const box=button.closest('fieldset').querySelector('.choices')
  const selected=Number(box.querySelector(':checked').value)
  const expand=button.getAttribute('aria-expanded')!=='true'
  button.setAttribute('aria-expanded',String(expand))
  button.querySelector('span').textContent=expand?'Свернуть':'Ещё '+(icons.length-6)
  box.innerHTML=iconChoices(selected,expand)
}

export function editor(h,index,selected) {
  const [name,pic,time]=ideas[index]||['',4,'09:00']
  const plan=h?.plans.at(-1), from=h?.plans[0].from || selected
  const freq=plan?.kind||'daily'
  const locked=h && from<=today()
  return sheet(h?'Моя привычка':'Новая привычка',`
    <form id="habit" data-id="${h?.id||''}">
    <label>Название<input name="name" required maxlength="80" placeholder="Например, читать перед сном" value="${esc(h?.name??name)}"></label>
    <fieldset class="picker"><legend>Значок</legend>
      <button type="button" class="more-icons" data-do="icons" aria-expanded="false" aria-controls="habit-icons"><span>Ещё ${icons.length-6}</span>${icon('down')}</button>
      <div class="choices" id="habit-icons">${iconChoices(h?.icon??pic,false)}</div>
    </fieldset>
    <label>Описание <small>Необязательно</small><textarea name="description" rows="2" maxlength="500" placeholder="Что хочется сделать?">${esc(h?.description??'')}</textarea></label>
    <label>Повторять<select name="kind">${[['daily','Каждый день'],['weekly','По дням недели'],['interval','Раз в несколько дней'],['monthly','Раз в месяц']].map(([key,title])=>`<option value="${key}" ${freq===key?'selected':''}>${title}</option>`).join('')}</select></label>
    <fieldset data-option="weekly"><legend>Дни недели</legend><div class="dow">${days.map((n,i)=>`<label><input type="checkbox" name="days" value="${i}" ${(plan?.days||[weekday(from)]).includes(i)?'checked':''}>${n}</label>`).join('')}</div></fieldset>
    <label data-option="interval">Интервал в днях<input name="every" type="number" min="2" max="365" required value="${plan?.every||2}"></label>
    <label data-option="monthly">Число месяца<input name="day" type="number" min="1" max="31" required value="${plan?.day||+from.slice(-2)}"><small>В коротком месяце — в последний день.</small></label>
    <div class="pair"><label>Начало<input name="from" type="date" min="${today()}" max="2099-12-31" required value="${from}" ${locked?'disabled':''}></label>
    <label>Время<input name="time" type="time" required value="${plan?.time||time}"></label></div>
    <label class="switch">Напоминать в это время<input type="checkbox" name="remind" ${(h?.remind??true)?'checked':''}></label>
    ${h?'<small>Прошлые отметки сохранятся. Если сегодня уже есть отметка, новое расписание начнётся завтра.</small>':''}
    <button type="submit" class="primary">${h?'Сохранить':'Создать привычку'}</button>
    ${h?'<button class="subtle" type="button" data-do="archive">В архив</button>':''}
    </form>`,0,'editor')
}

export function readForm(form) {
  const data=new FormData(form)
  const name=data.get('name').trim()
  if(!name) throw Error('Введи название привычки')
  const plan={from:data.get('from')||today(),kind:data.get('kind'),time:data.get('time')}
  if(plan.kind==='weekly') {
    plan.days=data.getAll('days').map(Number)
    if(!plan.days.length) throw Error('Выбери хотя бы один день недели')
  }
  if(plan.kind==='monthly') plan.day=+data.get('day')
  if(plan.kind==='interval') plan.every=+data.get('every')
  return {name,icon:+data.get('icon'),description:data.get('description').trim(),remind:data.has('remind'),plan}
}

export function celebration(h,run,[title,message,fact,scene]) {
  return sheet(title,`<p class="caption">${esc(h.name)} · ${run.current===1?'Первая отметка':times(run.current)+' подряд'}</p><p>${message}</p>
    <aside>${fact}${scene===3 && fact.includes('Лалли')?' <a href="https://doi.org/10.1002/ejsp.674" target="_blank" rel="noopener noreferrer">Исследование</a>':''}</aside>
    <button class="primary" data-do="close">Я молодец!</button>`,scene,'celebrate')
}
export function series(habits) {
  const {title,body}=seriesContent(habits)
  return sheet(title,body,4,'streak-sheet')
}
export function settings(profile) {
  const archived=profile.habits.filter(h=>h.archive)
  const enabled=profile.notifications && window.Notification?.permission==='granted'
  return sheet('Настройки',`<div class="stack">
    <button class="switch" role="switch" aria-checked="${enabled}" data-do="notices">Уведомления браузера<span></span></button>
    <small>Напоминания работают, пока приложение активно. В фоне браузер может их задержать. На iPhone сначала добавь Bunny на экран «Домой».</small>
    <h3>Резервная копия</h3>
    <small>Данные хранятся только в этом браузере. До очистки данных сайта сохрани JSON в файлы телефона или в облако.</small>
    ${profile.backupAt?`<small>Последняя выгрузка — ${label(profile.backupAt,{day:'numeric',month:'long',year:'numeric'})}</small>`:''}
    <button class="primary" data-do="export">${icon('download')}Скачать JSON</button>
    <button class="secondary" data-do="import">${icon('upload')}Восстановить из JSON</button>
    <input hidden type="file" id="import" accept=".json,application/json">
    ${archived.length?`<h3>Архив</h3>${archived.map(h=>`<button class="secondary" data-id="${h.id}" data-do="restore">Вернуть · ${esc(h.name)}</button>`).join('')}`:''}
  </div>`,2)
}
