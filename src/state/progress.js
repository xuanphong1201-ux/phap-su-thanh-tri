
import {maps} from './maps.js'
export function recordMap(id,wave){
  const m=tower()
  m.bests??=[]
  if((m.bests[id]||0)>=wave)return true
  m.bests[id]=wave
  return store(metaKey,m)
}
import {spells,rankOf,consumed,maxRank} from '../spells/book.js'
import {perks} from './rules.js'
import {fresh} from './save.js'

export const modes={campaign:'Chiến dịch',endless:'Vô tận',rush:'Đấu Boss',daily:'Thử thách hằng ngày'}
export function mode(id,date=new Date()){
  const kind=Object.hasOwn(modes,id)?id:'campaign'
  return {kind,seed:kind==='daily'?date.toISOString().slice(0,10):String(Math.random())}
}
export function randomFor(seed,label){
  let n=2166136261
  for(const c of seed+':'+label)n=Math.imul(n^c.charCodeAt(0),16777619)
  return ()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296
}
const runKey='thanh-tri-run-2',metaKey='thanh-tri-tower'
function read(key){
  try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function store(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function saveRun(g){
  const fields=['map','startMap','rotate','kind','seed','wave','hp','mana','p','perks','run','meter','fury','revived','camera','event','defenses','level','xp','tokens','mods','bonusChoice','roll','draftId','goal','clean','pure','stars','pending']
  return store(runKey,Object.fromEntries(fields.map(k=>[k,g[k]])))
}
export function loadRun(){
  const s=read(runKey)
  if(!s?.p||!s.run||!(s.wave>=1)||!Object.hasOwn(modes,s.kind))return null
  if(!Number.isInteger(s.map)||s.map<0||s.map>=maps.length)s.map=0
  s.startMap??=s.map
  s.run.last??=-Infinity
  return s
}
export function wipe(){
  try{localStorage.removeItem(runKey)}catch{store(runKey,null)}
}
export const tower=()=>({stars:0,scores:[],...read(metaKey)})
export const towerCosts={gold:3,mana:4,spell:6,choice:9}
export function earn(g,n=1){
  const m=tower()
  m.stars+=n
  g.stars+=n
  return store(metaKey,m)
}
export function score(g){
  const m=tower()
  m.scores=[...m.scores,(g.wave-1)*1000+g.run.kills*10].sort((a,b)=>b-a).slice(0,5)
  store(metaKey,m)
}
export function purchase(id,value=true){
  const m=tower(),cost=m[id]&&id==='spell'?0:towerCosts[id]
  if(!Object.hasOwn(towerCosts,id)||m.stars<cost||m[id]&&id!=='spell')return false
  if(id==='spell'&&!spells.some(s=>s.unlock&&!s.pair&&s.unlock===value))return false
  m.stars-=cost;m[id]=value
  return store(metaKey,m)
}
export function prepareRun(id,m=tower()){
  const options=mode(id),p=fresh()
  if(options.kind==='daily')m={}
  if(m.gold)p.gold=100
  if(m.mana)p.bonusMana=true
  if(m.spell)p[m.spell]=1
  return {...options,map:0,startMap:0,rotate:false,p,bonusChoice:!!m.choice,level:0,xp:0,tokens:0,stars:0,roll:0,draftId:0,pending:null,defenses:[],mods:{}}
}

export const threshold=level=>15+5*level
export const rerollCost=roll=>roll===0?0:30*roll
export const effects=[
  'Nổ lan 5 m','Xuyên nhiều mục tiêu','Thêm 2 lần nảy','Khiên kéo dài thêm 1 giây',
  'Để lại biển lửa','Bắn ba viên','Để lại vệt cháy','Tăng gấp rưỡi bán kính',
  'Đẩy lùi 8 m','Tia rộng gấp đôi','Gọi ba tia','Vệt chém bốc cháy',
  'Tăng gấp rưỡi bán kính','Thêm một đầu sói','Cầu lớn gấp rưỡi'
]
effects[21]='Tăng 50% bán kính hút'
export function pool(g){
  const cards=perks.filter(p=>p.stack||!g.perks[p.id]).map(p=>({...p,type:'Bùa'}))
  spells.forEach((s,i)=>{
    if(consumed(g.p,i))return
    const rank=rankOf(g.p,i)
    const add=(kind,type,hint,tier=1)=>cards.push({type,kind,i,hint,tier,id:kind+i,name:s.name,icon:s.icon})
    if(!rank){
      if(!s.pair)add('learn','Học chiêu mới',s.hint)
      else if(s.pair.every(j=>rankOf(g.p,j)>=2))add('merge','Kết hợp 2 chiêu',s.pair.map(j=>spells[j].name).join(' + ')+' → '+s.key+' · '+s.hint,2)
      return
    }
    if(rank<maxRank)add('rank','Tăng cấp sát thương','Cấp '+(rank+1)+'/4 · '+(i===3?'Hồi thêm ma lực':'Tăng sát thương')+' và giảm hồi chiêu',0)
    for(const [kind,hint] of [['special',effects[i]||'Sóng lửa tại tâm'],['frost',i===3?'Xung băng quanh cổng':'Nổ băng làm chậm quanh mục tiêu']]){
      if(!g.mods[kind+i])add(kind,'Hiệu ứng chiêu',hint)
    }
  })
  return cards
}
export function deal(g){
  const random=randomFor(g.seed,'cards'+g.draftId+'/'+g.roll)
  const deck=pool(g),cards=[]
  const draw=choices=>{
    const c=choices[Math.floor(random()*choices.length)]
    cards.push(c)
    deck.splice(deck.indexOf(c),1)
  }
  const merges=deck.filter(c=>c.kind==='merge')
  if(merges.length)draw(merges)
  if(g.pending==='rush')draw(deck.filter(c=>c.type==='Bùa'))
  for(const kind of ['learn','rank',undefined]){
    const choices=deck.filter(c=>c.kind===kind)
    if(choices.length&&random()<.48&&cards.length<2)draw(choices)
  }
  while(cards.length<(g.bonusChoice?4:3)&&deck.length)draw(deck)
  return cards
}
export function choose(g,c,take){
  if(c.type==='Bùa')take(g,c)
  else if(['rank','merge','learn'].includes(c.kind)){
    const key=spells[c.i].unlock||'rank'+c.i
    g.p[key]=rankOf(g.p,c.i)+1
  }else g.mods[c.id]=true
  g.roll=0;g.draftId++;g.pending=null
}
export function reroll(g){
  const cost=g.tokens&&g.roll?0:rerollCost(g.roll)
  if(cost>g.p.gold)return false
  if(g.roll&&g.tokens)g.tokens--
  g.p.gold-=cost;g.roll++
  return true
}
