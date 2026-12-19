import test from 'node:test'
import assert from 'node:assert/strict'
import {shift,week,clock,count,distance} from '../docs/src/core/dates.js'
import {agenda,scheduled,nextDate,reschedule,planAt,timing} from '../docs/src/core/schedule.js'
import {activeDays,streak,reward,totals,personalRun,overview,reportFor} from '../docs/src/core/progress.js'
import {parseBackup,serialize} from '../docs/src/data/backup.js'

const base='2024-01-01'
const at=n=>shift(base,n)
const series=n=>Array.from({length:n},(_,i)=>at(i))
const habit=(plan={},checks=[])=>({
  id:'sample-001',name:'Дневник',description:'',icon:10,archive:null,pauses:[],remind:true,
  plans:[{from:base,time:'11:00',kind:'daily',...plan}],checks
})

test('local time, civil calendar and leap day',()=>{
  assert.equal(shift('2024-02-28',2),'2024-03-01')
  assert.equal(week('2023-01-01')[0],'2022-12-26')
  assert.equal(distance('2024-03-08','2024-03-12'),4)
  assert.equal(clock(new Date(2026,1,1,0,3)),'00:03')
  assert.equal(count(21),'21 день')
  assert.equal(count(12),'12 дней')
})
test('monthly on the 31st returns to the 31st after February',()=>{
  const h=habit({kind:'monthly',day:31})
  assert.equal(nextDate(h,'2024-01-31'),'2024-02-29')
  assert.equal(nextDate(h,'2024-02-29'),'2024-03-31')
  assert.equal(nextDate(h,'2025-01-31'),'2025-02-28')
})
test('weekly streak skips rest days but breaks on missed planned day',()=>{
  const h=habit({kind:'weekly',days:[0,3]},[base,at(3),at(7)])
  assert.equal(streak(h.checks,at(10),h).current,3)
  assert.equal(streak(h.checks,at(11),h).current,0)
  assert.deepEqual(totals([h],base,at(10)),{active:3,done:3,planned:4,percent:75})
})
test('intervals have a stable anchor and cannot start early',()=>{
  const h=habit({kind:'interval',every:3})
  assert(!scheduled(h,at(-3)))
  assert.equal(nextDate(h,at(1)),at(3))
  h.plans=reschedule(h,{...h.plans[0],time:'12:00'},at(4))
  assert.equal(nextDate(h,at(4)),at(6))
  assert.equal(planAt(h,at(3)).time,'11:00')
})
test('changing a schedule preserves completed days including today',()=>{
  const h=habit({},series(4))
  h.plans=reschedule(h,{kind:'weekly',days:[6],time:'21:00'},at(3))
  assert.equal(nextDate(h,at(3)),at(6))
  assert(h.checks.every(d=>scheduled(h,d)))
})
test('overdue first, nearest next, completed last',()=>{
  const habits=['22:00','14:00','08:00','13:00'].map(time=>habit({time},time==='08:00'?[base]:[]))
  assert.deepEqual(agenda(habits,base,'13:10').map(h=>h.plans[0].time),['13:00','14:00','22:00','08:00'])
  assert.equal(timing('14:00','13:10'),'Через 50 мин')
})
test('global day is unique, unfinished today stays open and best persists',()=>{
  const dates=activeDays([habit({},series(3)),habit({},[base,at(4)])])
  assert.equal(dates.length,4)
  assert.equal(streak(dates,at(3)).current,3)
  assert.deepEqual(streak(dates,at(4)),{current:1,best:3,span:1})
  assert.equal(streak(dates.slice(0,-1),at(4)).current,0)
})
test('personal rewards include milestones and the 66-day threshold even for spaced repetitions',()=>{
  for(const n of [1,5,10,15,20,30,50,66,100]) {
    assert(reward(streak(series(n-1),at(n-1)),streak(series(n),at(n-1))))
  }
  assert.equal(reward({span:63},{current:23,span:67})[0],'Рубеж в 66 дней!')
  assert.equal(reward({span:67},{current:24,span:70}),null)
})
test('archived dates do not count as missed plans after restoration',()=>{
  const h=habit({},[base,at(4)])
  h.pauses=[[at(1),at(4)]]
  assert.equal(totals([h],base,at(4)).percent,100)
  assert.equal(streak(h.checks,at(4),h).current,2)
  assert.deepEqual(parseBackup(serialize([h])),[h])
})
test('backup preserves Cyrillic title, description and historical schedule',()=>{
  const h=habit({},series(3))
  h.description='Три строчки перед сном'
  h.plans.push({kind:'monthly',day:8,from:at(4),time:'15:45'})
  assert.deepEqual(parseBackup(serialize([h])),[h])
})
test('invalid backups, duplicate IDs and impossible checks are rejected',()=>{
  for(const data of [[habit(),habit()],[habit({time:'24:00'})],[habit({kind:'interval',every:0})],
    [habit({},['2024-02-30'])],[habit({},[base,base])],[habit({kind:'weekly',days:[5]},[base])],
    [{...habit(),id:'"><script>'}],[habit({kind:'weekly',days:[]})]]) {
    assert.throws(()=>parseBackup(serialize(data)))
  }
  assert.throws(()=>parseBackup('{"app":"bunny","version":2,"habits":[]}'))
})

test('only replaced habits invalidate their cached series, midnight recalculates both',()=>{
  const a=habit({},series(3))
  const b={...a,checks:series(4)}
  const first=personalRun(a,at(3))
  assert.equal(first,personalRun(a,at(3)))
  assert.equal(first.current,3)
  assert.equal(personalRun(b,at(3)).current,4)
  assert.equal(personalRun(a,at(4)).current,0)
  const list=[a,b]
  assert.equal(overview(list,at(3)).run.current,4)
  assert.equal(overview(list,at(5)).run.current,0)
})

test('chart and totals use the same cutoff with mixed schedules',()=>{
  const h=habit({},[base,at(2)])
  const w={...habit({kind:'weekly',days:[0,3]},[base]),id:'sample-002'}
  const {summary,rows,bars}=reportFor([h,w],series(7),at(2))
  assert.deepEqual(summary,{planned:4,done:3,active:2,percent:75})
  assert.deepEqual(rows.get(w),{planned:1,done:1})
  assert.equal(bars[0].done,2)
  assert.equal(bars[3].planned,0)
})
