import {spells} from '../spells/book.js'

export const flight={2:1800,4:2400,6:1600,7:2200,9:1700,10:1500,12:2100,14:2500,21:2600}
export const chargeTime=i=>(spells[i].charge??2)*1000
export const multiplier=ms=>Math.abs(ms)<=250?0:Math.abs(ms)<=500?.5:1

export function draw(seed,round){
  let x=(seed^Math.imul(round+1,0x9e3779b9))>>>0
  return [0,1].map(()=>{
    const pool=Object.keys(flight).map(Number)
    return Array.from({length:3},()=>{
      x=(Math.imul(x,1664525)+1013904223)>>>0
      return pool.splice(Math.floor(x/2**32*pool.length),1)[0]
    })
  })
}

// Times are milliseconds on the host's monotonic clock.
export function match(seed,now,practice=false){
  return {seed,practice,hp:[1000,1000],turn:0,attacker:practice?1:seed&1,
    hands:draw(seed,0),phase:'aim',until:now+12000,winner:null}
}

export function input(s,player,event,now){
  if(event.turn!==s.turn||event.seed!==s.seed||s.winner!==null)return false
  if(event.type==='cast'){
    const {i,charge}=event
    if(s.phase!=='aim'||player!==s.attacker||now>s.until||!s.hands[player].includes(i)||
      !Number.isFinite(charge)||charge<0||charge>1)return false
    s.shot={i,damage:Math.round(100+220*charge)}
    s.phase='flight'
    s.until=now+flight[i]
    return true
  }
  // The defender measures against the displayed ring. Allow transit time,
  // but reject timestamps far from the host's own impact clock.
  if(event.type!=='block'||s.phase!=='flight'||player===s.attacker||
    s.offset!=null||!Number.isFinite(event.offset)||Math.abs(event.offset)>flight[s.shot.i]||
    Math.abs(now-s.until-event.offset)>800||now>s.until+800)return false
  s.offset=event.offset
  return true
}

export function advance(s,now){
  if(s.winner!==null)return false
  if(s.practice&&s.phase==='aim'&&now>=s.until-10000){
    return input(s,1,{type:'cast',seed:s.seed,turn:s.turn,i:s.hands[1][0],charge:1},s.until-10000)
  }
  if(now<s.until)return false
  if(s.phase==='flight'){
    if(s.offset==null&&now<s.until+(s.attacker===0?800:500))return false
    s.damage=Math.round(s.shot.damage*multiplier(s.offset??Infinity))
    const target=1-s.attacker
    s.hp[target]=Math.max(0,s.hp[target]-s.damage)
    if(!s.hp[target])s.winner=s.attacker
  }
  if(s.phase==='result'){
    s.turn++
    if(!s.practice)s.attacker=1-s.attacker
    if(s.practice||s.turn%2===0)s.hands=draw(s.seed,s.practice?s.turn:s.turn/2)
    s.phase='aim'
    s.shot=s.offset=s.damage=null
    s.until=now+12000
  }else{
    s.phase='result'
    s.until=now+1600
  }
  return true
}
