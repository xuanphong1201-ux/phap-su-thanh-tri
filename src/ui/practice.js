import {spells} from '../spells/book.js'
import {keyLabels} from '../input/keyboard.js'
import {addTarget,clearTargets} from '../state/practice.js'

const $=id=>document.getElementById(id)
const signs=[
  'Chỉ trỏ hoặc búng tay','Dấu OK','Giữ hai ngón út → xòe hai tay','Nắm cả hai tay',
  'Chụm hai bàn tay xòe → nắm một tay','Búng tay (camera dùng Hỏa cầu)',
  'Xòe → chữ V → nắm','Xòe → ba ngón sát nhau → xòe','Xòe hai tay → vỗ',
  'Xòe → cái và út → xòe','Xòe → nắm → xòe','Xòe → vẽ bằng trỏ → gập trỏ',
  'Xòe → chỉ duỗi út → nắm','Xòe → đầu sói → xoay ngang','Chạm hai chữ V → gập một tay'
]
signs[21]='Xòe → giơ ngón cái lên → xòe'
function gesture(sign){
  if(!sign?.hands.length)return 'Không thấy tay'
  if(sign.hands.some(h=>h.thumb))return 'Giơ ngón cái'
  if(sign.combo?.i)return spells[sign.combo.i].name
  if(sign.id===4)return 'Hai tay kết ấn'
  return sign.hands.map(h=>h.id===3?'Nắm tay':h.id===-2?'Xòe tay':
    h.id===1?'Dấu OK':h.id===0?'Ngón trỏ':h.pinky?'Ngón út':h.call?'Cái và út':
    h.spear?'Chữ V':h.fox?'Đầu sói':h.together?'Ba ngón':h.pinched?'Chụm ngón':'…').join(' · ')
}
export function openPractice(g,reset,exit,camera){
  const room=g.practice,list=$('practiceList')
  list.textContent=''
  $('lab').hidden=false
  $('hud').classList.toggle('testing',true)
  $('leavePractice').onclick=exit
  $('practiceCamera').onclick=camera
  $('clearPractice').onclick=()=>{reset();clearTargets(g)}
  $('posts').onclick=()=>{reset();clearTargets(g,true)}
  for(const type of ['goblin','orc','bat','boss']){
    $('add-'+type).onclick=()=>{
      for(let k=0;k<(type==='goblin'?6:1);k++)addTarget(g,type,k)
    }
  }
  const toggle=$('noCooldown')
  toggle.checked=true
  toggle.onchange=()=>{
    room.free=toggle.checked
    if(room.free)g.cool.fill(0)
  }
  const buttons=spells.map((s,i)=>{
    const b=document.createElement('button')
    b.title=s.hint
    b.style.setProperty('--ink',s.color)
    b.innerHTML='<svg class="ico"><use href="#i-'+s.icon+'"/></svg><b>'+s.name+'</b><kbd>'+
      keyLabels[i]+'</kbd><small>'+(signs[i]||s.hint.split('. ')[0])+'</small>'
    b.onclick=()=>select(i)
    list.append(b)
    return b
  })
  function select(i){
    buttons[room.selected].setAttribute('aria-pressed','false')
    room.selected=g.active=i
    buttons[i].setAttribute('aria-pressed','true')
    const s=spells[i]
    $('picked').textContent=s.name+' · '+(i===11?'Kéo chuột để vẽ':s.charge||i===10?'Giữ rồi thả chuột trái hoặc Enter':'Nhấp chuột trái hoặc Enter')
  }
  select(room.selected)
  list.scrollTop=list.scrollHeight
  function label(id,value){
    const el=$(id)
    if(el.textContent!==value)el.textContent=value
  }
  room.update=sign=>{
    const h=room.last
    label('lastHit',h?spells[h.i].name+' · '+h.damage+' sát thương · '+h.targets.size+' mục tiêu · gồng '+Math.round(h.charge*100)+'%':'Chưa trúng mục tiêu')
    label('livePose',g.camera?gesture(sign):'Chuột và bàn phím')
    label('practiceCamera',g.camera?'Tắt camera':'Bật camera')
    for(let i=0;i<buttons.length;i++){
      const t=Math.ceil(g.cool[i])
      if(buttons[i].remaining===t)continue
      buttons[i].remaining=t
      buttons[i].querySelector('kbd').textContent=t?t+'s':keyLabels[i]
    }
  }
  room.update(null)
}
