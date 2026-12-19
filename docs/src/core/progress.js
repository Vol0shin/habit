import {distance,shift} from './dates.js'
import {scheduled,checked} from './schedule.js'

// Only scheduled dates can break an individual series. An unfinished today
// remains open until local midnight.
export function streak(dates,day,habit=null) {
  let current=0, best=0, previous=null, start=null
  function missed(a,b) {
    if(!habit) return distance(a,b)>1
    if(distance(a,b)===1) return false
    for(let d=shift(a,1); d<b; d=shift(d,1)) if(scheduled(habit,d)) return true
    return false
  }
  for(const d of dates) {
    if(d>day) break
    if(!previous || missed(previous,d)) { current=0; start=d }
    best=Math.max(best,++current)
    previous=d
  }
  if(previous && missed(previous,day)) current=0
  return {current,best,span:current ? distance(start,previous)+1 : 0}
}

// Profiles are updated immutably. Only changed habits lose their cached series.
const personal = new WeakMap()
const aggregate = new WeakMap()

export function personalRun(h,day) {
  const cached=personal.get(h)
  if(cached?.day===day) return cached.value
  const value=streak(h.checks,day,h)
  personal.set(h,{day,value})
  return value
}

export function overview(habits,day) {
  const cached=aggregate.get(habits)
  if(cached?.day===day) return cached.value
  const hits=new Set()
  for(const h of habits) for(const d of h.checks) if(d<=day) hits.add(d)
  const all=Array.from(hits).sort()
  const value={hits,all,run:streak(all,day)}
  aggregate.set(habits,{day,value})
  return value
}

export const activeDays = habits => overview(habits,'9999-12-31').all

const percent = (done,total) => total ? Math.round(done/total*100) : 0

// A single pass produces the chart, summary and per-habit rows.
export function reportFor(habits,dates,end) {
  const rows=new Map()
  const bars=dates.map(()=>({planned:0,done:0}))
  let planned=0,done=0
  for(const h of habits) {
    const row={done:0,planned:0}
    rows.set(h,row)
    for(let i=0;i<dates.length && dates[i]<=end;i++) {
      const d=dates[i]
      if(!scheduled(h,d)) continue
      bars[i].planned++
      row.planned++
      if(checked(h,d)) { bars[i].done++; row.done++ }
    }
    planned+=row.planned
    done+=row.done
  }
  let active=0
  for(const bar of bars) {
    if(bar.done) active++
    bar.percent=percent(bar.done,bar.planned)
  }
  return {bars,rows,summary:{planned,done,active,percent:percent(done,planned)}}
}

export function totals(habits,from,to) {
  const dates=[]
  for(let d=from;d<=to;d=shift(d,1)) dates.push(d)
  return reportFor(habits,dates,to).summary
}

const stages=new Map([
  [1,['Первый росточек!', 'Ты начала. Сегодня этого уже достаточно.', 'Попробуй повторить это после знакомого действия, например сразу после завтрака.',0]],
  [5,['Дай пять, лапка!', 'Пять отметок подряд. Банни уже тянет к тебе обе лапки.', 'Если день загружен, оставь самый маленький вариант привычки. Одна страница тоже считается.',1]],
  [10,['У тебя получается!', 'Десять раз подряд ты нашла время для себя. Целый букет маленьких побед!', 'Оставь на виду подсказку. Например, положи книгу на подушку, если читаешь перед сном.',2]],
  [15,['Пятнадцать поводов гордиться', 'Банни пересчитала все твои отметки. Лапок не хватило!', 'Заметь, что помогает тебе начинать. Время, место или действие перед этим?',1]],
  [20,['Ты расцветаешь!', 'Двадцать раз подряд. Тебе уже впору открыть свою школу упорства.', 'Один пропуск не стирает проделанную работу. Продолжай в ближайший удобный день.',3]],
  [30,['Тридцать маленьких побед', 'Кажется, у тебя появился свой любимый ритуал.', 'Сравни первый раз и сегодняшний. Что стало даваться легче?',2]],
  [50,['Полсотни сердечек', 'Банни приготовила тебе пятьдесят объятий. Начнём с одного?', 'Подумай, как сохранить ритуал в поездке или в выходной.',1]],
  [100,['Сотня! Это ты сделала', 'Сто раз подряд ты выбирала себя. Какой же ты молодец!', 'Запиши, что изменилось за это время. Пусть у тебя останется маленькое письмо себе.',3]]
])
export function reward(before,after) {
  if(before.span<66 && after.span>=66) return [
    'Рубеж в 66 дней!', 'Ты так долго заботишься о себе. Возможно, привычка уже стала частью твоей жизни. Начинать стало проще?',
    'В исследовании Филиппы Лалли медиана времени до почти автоматического действия составила 66 дней. Оценки варьировались от 18 до 254 дней. У тебя свой темп.',3
  ]
  return stages.get(after.current) || (after.current%25===0 && after.current>0 ?
    ['Ещё один букет!', 'Ты снова удивила Банни. Столько маленьких шагов за плечами!', 'Как тебе хочется отметить этот день?',3] : null)
}
