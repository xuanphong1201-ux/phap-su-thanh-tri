import {training,maxRank} from '../spells/book.js'

export const upgrades=[
  ['power','Sức mạnh phép','+20% sát thương',45],
  ['regen','Hồi ma lực','+2 mỗi giây',35],
  ['capacity','Bể ma lực','+25 ma lực tối đa',40],
  ['wall','Gia cố cổng','+60 máu tối đa và hiện tại',45],
  ['haste','Thi triển nhanh','Giảm 8% hồi chiêu',55],
  ['repair','Sửa cổng','Hồi 100 máu',25],
  ['ice','Học Băng tiễn','Bắn quạt, làm chậm',55],
  ['bolt','Học Sét liên hoàn','Đánh lan đến 6 mục tiêu',110],
  ['meteor','Học Thiên thạch','Nổ diện rộng',220],
  ...training
]
const ranked=new Set(training.map(item=>item[0]))
const key='thanh-tri-v1'
export function load(){
  let data={}
  try{data=JSON.parse(localStorage.getItem(key))||{}}catch{}
  const p={gold:0,power:0,regen:0,capacity:0,wall:0,haste:0,ice:0,bolt:0,meteor:0}
  for(const id of ranked)p[id]=0
  for(const k in p)if(Number.isSafeInteger(data[k])&&data[k]>0)p[k]=data[k]
  for(const id of ranked)p[id]=Math.min(maxRank,p[id])
  return p
}
export function save(p){
  try{localStorage.setItem(key,JSON.stringify(p));return true}catch{return false}
}
export const maxHP=p=>300+60*p.wall
export const maxMana=p=>100+25*p.capacity
export function price(p,[id,,,base]){
  if(id==='repair')return base
  const limit=ranked.has(id)?maxRank:['ice','bolt','meteor'].includes(id)?1:id==='haste'?7:12
  return p[id]>=limit?Infinity:base+25*p[id]
}
export function buy(game,item){
  const {p}=game,cost=price(p,item),id=item[0]
  if(cost>p.gold || (id==='repair'&&game.hp>=maxHP(p)))return false
  p.gold-=cost
  if(id==='repair')game.hp=Math.min(game.hp+100,maxHP(p))
  else p[id]++
  if(id==='wall')game.hp+=60
  game.mana=maxMana(p)
  return true
}

// A broken gate ends the run: gold, upgrades and learned spells are wiped.
// Only the best wave ever reached survives, as a record to beat.
export function fresh(){
  const p={gold:0,power:0,regen:0,capacity:0,wall:0,haste:0,ice:0,bolt:0,meteor:0}
  for(const id of ranked)p[id]=0
  return p
}
const BEST='thanh-tri-best'
export function best(){try{return +localStorage.getItem(BEST)||0}catch{return 0}}
export function record(wave){
  const old=best()
  if(wave>old)try{localStorage.setItem(BEST,String(wave))}catch{}
  return wave>old
}
