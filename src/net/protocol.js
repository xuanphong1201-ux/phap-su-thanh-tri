import {flight} from '../state/duel.js'

export const version=1
const types=['hello','ready','cast','block','state','ping','leave']
export function encode(event){
  return JSON.stringify({...event,v:version})
}
export function decode(raw){
  if(typeof raw!=='string'||raw.length>2048)return null
  let m
  try{m=JSON.parse(raw)}catch{return null}
  if(m?.v!==version||!types.includes(m.type))return null
  if(m.type==='hello'&&(typeof m.name!=='string'||!m.name.trim()||m.name.length>20))return null
  if(m.type==='state'){
    const s=m.game
    if(!Array.isArray(m.ready)||m.ready.length!==2||!m.ready.every(b=>typeof b==='boolean'))return null
    if(s!==null&&(!s||!Number.isFinite(s.until)||!Number.isInteger(s.turn)||!Number.isInteger(s.seed)||
      !['aim','flight','result'].includes(s.phase)||![0,1].includes(s.attacker)||
      !Array.isArray(s.hp)||s.hp.length!==2||!s.hp.every(h=>Number.isInteger(h)&&h>=0&&h<=1000)||
      !Array.isArray(s.hands)||s.hands.length!==2||!s.hands.every(a=>Array.isArray(a)&&a.length===3&&a.every(validSpell))||
      ((s.phase==='flight'||s.shot)&&!validSpell(s.shot?.i))))return null
  }
  return m
}
function validSpell(i){return Number.isInteger(i)&&Object.hasOwn(flight,i)}
