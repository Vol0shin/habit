const paths={
  home:'M3 11 12 3l9 8v8a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
  stats:'M4 20v-7a2 2 0 0 1 4 0v7ZM10 20V5a2 2 0 0 1 4 0v15ZM16 20V9a2 2 0 0 1 4 0v11Z',
  settings:'M9.6 3.7 10.2 2h3.6l.6 1.7 2.4 1.4 1.9-.3 1.9 3.3-1.3 1.6v4.6l1.3 1.6-1.9 3.3-1.9-.3-2.4 1.4-.6 1.7h-3.6l-.6-1.7-2.4-1.4-1.9.3-1.9-3.3 1.3-1.6V9.7L3.4 8.1l1.9-3.3 1.9.3Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
  left:'M14 6l-6 6 6 6', right:'M10 6l6 6-6 6', plus:'M12 5v14M5 12h14',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  bell:'M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7M10 20q2 2 4 0',
  close:'M6 6l12 12M6 18 18 6',check:'m5 12 4.5 4.5L19 7',
  download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',
  upload:'M4 16v4h16v-4M12 16V4m-5 5 5-5 5 5',
  heart:'M12 21C9 17 2 13 2 7.6 2 2 9 1 12 7 15 1 22 2 22 8c0 5-7 10-10 13Z',
  calendar:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M7 3v4m10-4v4M3 10h18',
}
export const icon = key=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`
export const esc = str=>String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const names=['Вода','Йога','Растение','Книга','Цветок','Сон','Спорт','Сердце','Питание','Аудио','Записи','Солнце','Чай','Прогулка','Музыка','Огонёк']
export const sticker=i=>`<i aria-hidden="true" class="pic p${i}"></i>`
export const mini=(act,key,name)=>`<button type="button" class="mini" data-do="${act}" aria-label="${name}">${icon(key)}</button>`
export const ideas=[
  ['Выпить стакан воды',0,'08:00'],['Утренняя растяжка',1,'08:30'],['Прогулка на свежем воздухе',2,'17:00'],
  ['Почитать 15 минут',3,'20:00'],['Записать мысли за день',10,'21:00'],['Лечь спать пораньше',5,'22:30']
]
export const capitalize = s=>s[0].toUpperCase()+s.slice(1)
