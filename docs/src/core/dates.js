const pad = n => String(n).padStart(2, '0')
export const today = (d = new Date()) => [d.getFullYear(), pad(d.getMonth()+1), pad(d.getDate())].join('-')
export const clock = (d = new Date()) => pad(d.getHours()) + ':' + pad(d.getMinutes())
// Calendar arithmetic uses civil dates, independent of DST and device offsets.
export const shift = (date, n) => new Date(Date.parse(date) + n * 86400000).toISOString().slice(0,10)
export const distance = (a,b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000)
export const weekday = date => (new Date(date).getUTCDay()+6)%7
export const week = date => Array.from({length:7}, (_,i) => shift(date, i-weekday(date)))
export const monthEnd = date => new Date(Date.UTC(+date.slice(0,4),+date.slice(5,7),0)).getUTCDate()
const formats=new Map()
export function label(date,opts={day:'numeric',month:'long'}) {
  const key=JSON.stringify(opts)
  if(!formats.has(key)) formats.set(key,new Intl.DateTimeFormat('ru-RU',{timeZone:'UTC',...opts}))
  return formats.get(key).format(new Date(date))
}
export const days = ['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const ru = new Intl.PluralRules('ru')
export function count(n, forms=['день','дня','дней']) {
  return n+' '+(forms[{one:0,few:1}[ru.select(n)] ?? 2])
}
export const times = n => count(n,['раз','раза','раз'])
