import {lockTarget} from '../input/aim.js'
import {spells} from '../spells/magic.js'
import {maxHP,maxMana,upgrades,buy,price} from '../state/save.js'
import {keyLabels} from '../input/keyboard.js'
import {training} from '../spells/book.js'
const ranked=new Set(training.map(t=>t[0]))

export const $=id=>document.getElementById(id)
const format=new Intl.NumberFormat('vi-VN').format
const key=i=>keyLabels[i]??''
const icon=id=>`<svg class="ico" aria-hidden="true" viewBox="0 0 64 64"><use href="#i-${id}"/></svg>`
const themes=[
  {pose:'Một ngón trỏ',a:'#ff833c',b:'#8a341a'},
  {pose:'Chữ V',a:'#86dafa',b:'#20495d'},
  {pose:'3 ngón',a:'#f6c865',b:'#704e1a'},
  {pose:'Nắm tay',a:'#d3a2fc',b:'#51336f'},
  {pose:'Kết ấn',a:'#ff7444',b:'#732619'},
  {pose:'Búng tay',a:'#67ffde',b:'#14564a'},
  {pose:'Móng vuốt',a:'#ff8852',b:'#6b1f33'},
  {pose:'Ba ngón sát nhau',a:'#84eeff',b:'#1d5a47'},
  {pose:'Vỗ tay',a:'#ffd279',b:'#6a4c16'},
  {pose:'Cái và út',a:'#ffe17c',b:'#6b3a14'},
  {pose:'Nắm tay → xòe',a:'#8ecbff',b:'#1c3c6b'},
  {pose:'Vẽ kiếm',a:'#91f7ff',b:'#1a4f59'},
  {pose:'Trọng lực',a:'#cf93ff',b:'#43206b'},
  {pose:'Dấu đầu sói',a:'#9fe3ff',b:'#1c4a63'},
  {pose:'Bắt chéo ngón',a:'#d9a8ff',b:'#4b2470'}
]
let slots
export function init(use){
  slots=spells.map((s,i)=>{
    const button=document.createElement('button')
    button.className='spell'
    const t=themes[i]||{a:'#c9a25a',b:'#3a2a14'}
    button.style.setProperty('--a',t.a)
    button.style.setProperty('--b',t.b)
    button.title=s.name+' · '+s.hint
    button.innerHTML=`<span class="tile">${icon(s.icon)}<span class="shade"></span><b></b></span>
      <kbd>${key(i)}</kbd><span class="caption">${s.name}</span><span class="cost"></span>`
    button.onclick=()=>use(i)
    $('dock').append(button)
    return {button,shade:button.querySelector('.shade'),timer:button.querySelector('b'),cost:button.querySelector('.cost')}
  })
}

let timer
export function notice(msg,ms=1600){
  clearTimeout(timer)
  $('notice').hidden=false
  $('notice').textContent=msg
  timer=setTimeout(()=>$('notice').hidden=true,ms)
}

function label(el,text){
  if(el.textContent!==text)el.textContent=text
}
function meter(id,v,max){
  const value=format(v)+' / '+format(max)
  if($(id+'val').textContent===value)return
  $(id).style.width=(100*v/max)+'%'
  $(id+'val').textContent=value
}
function setHidden(el,hidden){
  if(el.hidden!==hidden)el.hidden=hidden
}

export function update(g,view){
  const p=g.p,active=g.active??0
  meter('hp',Math.ceil(g.hp),maxHP(p))
  meter('mp',Math.floor(g.mana),maxMana(p))
  $('stats').classList.toggle('shield',g.shield>0)
  label($('gold'),format(p.gold))
  label($('waveLabel'),'Đợt '+g.wave)
  label($('remaining'),'Còn '+(g.queue.length+g.enemies.length)+' quái')
  label($('gesture'),themes[active]?.pose??'Đưa tay lên')
  setHidden($('pose'),!$('preview').hidden)

  const c=g.channel,combo=g.combo
  let text='',fill=0
  if(c){
    const mouse=c.source==='mouse'
    const next={
      11:mouse?(c.stroke?'Thả chuột để chém':'Kéo chuột trái để vẽ'):'Giữ chụm để vẽ · Nắm tay để chém',
      12:mouse?'Nhấp chuột trái':'Nắm kín tay',
      13:'Xoay ngang bàn tay',
      14:mouse?'Thả phím':'Đẩy tay tới'
    }
    fill=c.charge
    text=spells[c.i].name+' · '+(next[c.i]||(mouse?'Thả phím hoặc nhấn lại biểu tượng':c.i===6?'Xòe hoặc đẩy tới':'Xòe để tung phép'))
    if(![11,12,13].includes(c.i))text+=' · '+Math.floor(fill*100)+'%'
  }else if(g.advancedLock>0){text='Đang hồi sức';fill=1-g.advancedLock/.42}
  else if(g.camera){
    text=combo?.i?spells[combo.i].name+' · '+themes[combo.i].pose:combo?.ready?'✋ Sẵn sàng · Chọn thế tay':'Xòe 5 ngón để bắt đầu'
    fill=combo?.progress||0
  }
  label($('combo'),text)
  setHidden($('combo'),!text)
  $('combo').style.setProperty('--fill',100*fill+'%')
  $('stroke').setAttribute('points',c?.stroke?.map(p=>p.x+','+p.y).join(' ')||'')
  $('trail').removeAttribute?.('hidden')
  const boss=g.enemies.find(e=>e.boss&&e.hp>0)
  if(boss){
    label($('bossname'),boss.name+(boss.rage?' · Cuồng nộ':''))
    const [x,y,z]=view.project(boss.x,5.65,boss.z)
    setHidden($('boss'),z>1||z< -1)
    $('boss').style.transform=`translate(${x}px,${y}px) translate(-50%,-100%)`
    $('bossfill').style.width=100*boss.hp/boss.max+'%'
    setHidden($('danger'),boss.special>=1.5)
  }else setHidden($('boss'),true)
  // Lock-on bracket over the monster that auto-aim would hit right now.
  const locked=g.mode==='play'?lockTarget(g):null
  setHidden($('lock'),!locked)
  if(locked){
    const [lx,ly]=view.project(locked.x,locked.size*.95+(locked.altitude||0),locked.z)
    $('lock').style.left=lx+'px';$('lock').style.top=ly+'px'
    $('lock').style.width=$('lock').style.height=Math.max(2.4,locked.size*2.2)+'em'
  }
  const [x,y]=g.cursor?[g.cursor.x,g.cursor.y]:view.project(g.aim.x,0,g.aim.z)
  $('aim').style.left=x+'px'
  $('aim').style.top=y+'px'

  spells.forEach((s,i)=>{
    const slot=slots[i],{button,shade,timer,cost}=slot
    const locked=!!s.unlock&&!p[s.unlock],cd=g.cool[i],selected=active===i
    if(slot.locked!==locked){
      slot.locked=button.disabled=locked
      // Keep the dock short: unlearned gesture spells stay in the shop and spellbook.
      button.hidden=locked&&i>=5
      label(cost,locked?'Chưa học':(s.cost||'+36')+' ♦')
    }
    if(slot.selected!==selected){
      slot.selected=selected
      button.setAttribute('aria-pressed',String(selected))
    }
    if(slot.cd!==cd){
      slot.cd=cd
      shade.style.height=100*cd/(s.cd*(1-.08*p.haste))+'%'
      label(timer,cd?(Math.ceil(cd*10)/10).toFixed(1).replace('.',','):'')
    }
  })
}

export function floaters(view){
  const words=[]
  function number(x,y,z,text,color,quip=false){
    const el=document.createElement('div')
    el.className='floater'+(quip?' quip':'')
    el.textContent=text
    if(color)el.style.color=color
    $('floaters').append(el)
    words.push({el,x,y,z,age:0,life:quip?1.24:.86,lean:Math.random()*24-12})
  }
  function update(dt){
    for(let i=words.length-1;i>=0;i--){
      const f=words[i],t=(f.age+=dt)/f.life
      if(t>=1){f.el.remove();words.splice(i,1);continue}
      const [x,y,z]=view.project(f.x,f.y,f.z)
      const scale=1-.24*t+.34*Math.sin(Math.min(t*4,1)*Math.PI)
      const top=y-innerHeight*(.06*t+.065*Math.sqrt(t))
      f.el.style.opacity=z>1||z< -1?0:Math.min(1,(1-t)*3.3)
      f.el.style.transform=`translate(${x}px,${top}px) translate(-50%,-50%) rotate(${f.lean}deg) scale(${scale})`
    }
  }
  function clear(){
    $('floaters').textContent=''
    words.length=0
  }
  return {number,update,clear}
}

export function modal(title,body,actions){
  clearTimeout(timer);$('notice').hidden=true
  const article=document.querySelector('article')
  article.innerHTML='<h2 id="modalTitle">'+title+'</h2>'+body
  actions.forEach(([label,action],i)=>{
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=action
    if(!i)b.className='primary'
    article.append(b)
  })
  $('modal').hidden=false
}

export function guide(back){
  const rows=spells.map((s,i)=>`<div class="guide" style="--a:${themes[i]?.a||'#c9a25a'}">
    ${icon(s.icon)}<strong>${s.name}<small>${key(i)}</small></strong><span>${s.hint}</span></div>`).join('')
  modal('Sổ phép',rows+
    '<p>Giữ phép cơ bản 0,3 giây. Phép nâng cao cần xòe đủ 5 ngón trước mỗi lần dùng, đổi thế trong 2 giây. Sau khi tung phép, chờ 0,42 giây rồi xòe lại. Nắm trực tiếp để tạo khiên, dùng hai nắm tay nếu đã xòe.</p>'+
    '<p>Giữ rồi thả 5, 6, Q để tích tối đa 2,5 giây. Phím 8 và = cũng giữ rồi thả. Nhấn 9 rồi kéo chuột trái để vẽ kiếm, thả để chém. Nhấn 0 rồi nhấp trái để ép. Nhấn 7 để vỗ, - để gọi sói. Chuột trái búng đạn. Nhấn T đổi tự ngắm, P hoặc Esc tạm dừng.</p>',[['Quay lại',back]])
}

export function shop(g,next){
  const {p}=g
  modal('Hoàn thành đợt '+g.wave,
    `<div class="balance">${icon('coin')}${format(p.gold)} vàng ${icon('gate')} Cổng thành ${format(g.hp)}/${format(maxHP(p))}</div>
    <div class="grid"></div>`,[['Bắt đầu đợt '+(g.wave+1),next]])
  for(const item of upgrades){
    const [id,name,hint]=item,cost=price(p,item)
    const b=document.createElement('button')
    const full=id==='repair'&&g.hp===maxHP(p)
    const tag=full?'Đã đầy':isFinite(cost)?icon('coin')+format(cost):name.startsWith('Học')?'Đã học':'Tối đa'
    const title=ranked.has(id)?(p[id]?name+' · cấp '+p[id]:'Học '+name):name
    b.disabled=cost>p.gold||full
    b.innerHTML=`<span>${ranked.has(id)?title:name+(p[id]&&isFinite(cost)?' · '+p[id]:'')}<small>${hint}</small></span><span class="price">${tag}</span>`
    b.onclick=()=>{if(buy(g,item)){g.persist();shop(g,next)}}
    document.querySelector('.grid').append(b)
  }
}
