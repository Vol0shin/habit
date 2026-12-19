// IDs are persisted in local profiles and JSON backups. Append new sheets only.
export const icons=[
  'Вода','Йога','Растение','Книга','Цветок','Сон','Спорт','Сердце',
  'Питание','Аудио','Записи','Солнце','Чай','Прогулка','Музыка','Огонёк',
  'Чистка зубов','Уход за кожей','Уход за волосами','Ванна',
  'Яблоко','Салат','Завтрак','Витамины','Отдых','Будильник','Одежда','Мыло',
  'Велосипед','Теннис','Плавание','Баскетбол',
  'Ноутбук','Иностранные языки','Учёба','Копилка','Рисование','Фотография','Гитара','Вязание',
  'Дом','Уборка','Полив цветов','Питомец','Письмо','Звонок','Медитация','Горы'
]

export function visibleIcons(selected,expanded) {
  const ids=[0,1,3,4,5,13]
  if(!ids.includes(selected)) ids[ids.length-1]=selected
  if(expanded) return ids.concat(icons.map((_,i)=>i).filter(i=>!ids.includes(i)))
  return ids
}
