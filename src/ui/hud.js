import {lockTarget} from '../input/aim.js'
import {spells,manaCost} from '../spells/magic.js'
import {maxHP,maxMana,upgrades,buy,price} from '../state/save.js'
import {keyLabels} from '../input/keyboard.js'
import {threshold,modes,effects} from '../state/progress.js'
import {goalText,structures,slots as sites} from '../state/field.js'
import {rankOf,consumed} from '../spells/book.js'


export const $=id=>document.getElementById(id)
const format=new Intl.NumberFormat('vi-VN').format
const key=i=>keyLabels[i]??''
const icon=id=>`<svg class="ico" aria-hidden="true" viewBox="0 0 64 64"><use href="#i-${id}"/></svg>`
const themes=[
  {pose:'Một ngón trỏ',a:'#ff833c',b:'#8a341a'},
  {pose:'Dấu OK',a:'#86dafa',b:'#20495d'},
  {pose:'Hai ngón út',a:'#f6c865',b:'#704e1a'},
  {pose:'2 nắm tay',a:'#d3a2fc',b:'#51336f'},
  {pose:'Kết ấn',a:'#ff7444',b:'#732619'},
  {pose:'Búng tay',a:'#67ffde',b:'#14564a'},
  {pose:'Giữ trỏ và giữa',a:'#ff8852',b:'#6b1f33'},
  {pose:'Ba ngón sát nhau',a:'#84eeff',b:'#1d5a47'},
  {pose:'Vỗ tay',a:'#ffd279',b:'#6a4c16'},
  {pose:'Cái và út',a:'#ffe17c',b:'#6b3a14'},
  {pose:'Nắm tay → xòe',a:'#8ecbff',b:'#1c3c6b'},
  {pose:'Vẽ kiếm khí',a:'#91f7ff',b:'#1a4f59'},
  {pose:'Giữ ngón út',a:'#cf93ff',b:'#43206b'},
  {pose:'Dấu đầu sói',a:'#9fe3ff',b:'#1c4a63'},
  {pose:'2 tay trỏ+giữa chạm',a:'#d9a8ff',b:'#4b2470'}
]
themes[21]={pose:'Giơ ngón cái → xòe',a:'#dabaff',b:'#32125e'}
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
  meter('xp',g.xp,threshold(g.level))
  label($('goal'),goalText(g.goal)+(g.wave%2?' · +50 vàng':' · +1 vé đổi'))
  label($('climate'),modes[g.kind]+(g.kind==='daily'?' ×2':'')+' · '+['Sáng','Trưa','Hoàng hôn','Đêm · Lửa +15%'][g.day]+(g.rain?' · Mưa · Sét +20% · Lửa −10%':''))
  const wall=g.climber
  setHidden($('shove'),!wall||!!wall.flight)
  if(wall)label($('shove'),wall.age<1?'Thang!':'Đẩy tay · F / Chuột phải · '+Math.ceil(5-wall.age)+' giây')
  meter('hp',Math.ceil(g.hp),maxHP(p))
  meter('mp',Math.floor(g.mana),maxMana(p))
  $('stats').classList.toggle('shield',g.shield>0)
  label($('gold'),format(p.gold))
  label($('waveLabel'),'Đợt '+g.wave)
  label($('remaining'),'Còn '+(g.queue.length+g.enemies.length)+' quái')
  label($('gesture'),themes[active]?.pose??spells[active]?.name??'Đưa tay lên')
  setHidden($('pose'),!$('preview').hidden)

  const c=g.channel,combo=g.combo
  let text='',fill=0
  if(c){
    const mouse=c.source==='mouse'
    const next={
      2:mouse?'Thả phím 3 để phóng sét':'Xòe cả hai tay để phóng sét',
      11:mouse?(c.stroke?'Thả chuột để phóng kiếm khí':'Kéo chuột trái để vẽ'):'Di ngón trỏ để vẽ · Gập ngón trỏ để phóng kiếm khí',
      12:mouse?'Thả phím 0 để đập xuống':'Giữ ngón út để gồng · Nắm kín để đập xuống',
      21:mouse?'Thả để phát nổ':'Xòe 5 ngón để nổ · Nắm kín để hủy',
      13:'Xoay ngang bàn tay',
      14:mouse?'Thả phím':'Đẩy tay tới'
    }
    fill=c.charge
    text=spells[c.i].name+' · '+(next[c.i]||(mouse?'Thả phím hoặc nhấn lại biểu tượng':c.i===6?'Nắm tay để phóng':'Xòe để tung phép'))
    if(![11,13].includes(c.i))text+=' · '+Math.floor(fill*100)+'%'
  }else if(g.advancedLock>0){text='Đang hồi sức';fill=1-g.advancedLock/.42}
  else if(g.camera){
    text=combo?.i?spells[combo.i].name+' · '+(themes[combo.i]?.pose||spells[combo.i].hint):combo?.ready?'✋ Sẵn sàng · Chọn thế tay':'Xòe 5 ngón để bắt đầu'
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
    $('boss').style.transform=`translate(${Math.max(110,Math.min(innerWidth-110,x))}px,${Math.max(innerHeight*.2,y-12)}px) translate(-50%,-100%)`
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
    const rank=rankOf(p,i),locked=!rank,cd=g.cool[i],selected=active===i
    if(slot.locked!==locked)slot.locked=button.disabled=locked
    // Đạn Búng is retired: a flick now throws Hỏa cầu.
    setHidden(button,i===5||locked&&(i>=5||consumed(p,i)))
    const upgrades=(g.mods['special'+i]?1:0)+(g.mods['frost'+i]?1:0)
    if(slot.mods!==upgrades){
      slot.mods=upgrades
      button.querySelector('.caption').textContent=s.name+' ✦'.repeat(upgrades)
      button.title=[s.name,s.hint,g.mods['special'+i]&&(effects[i]||'Sóng lửa tại tâm'),
        g.mods['frost'+i]&&'Nổ băng làm chậm'].filter(Boolean).join(' · ')
    }
    label(cost,locked?'Chưa học':(i===3?'+'+(36+6*(rank-1)):manaCost(g,i))+' ♦ · '+rank+'/4')
    if(slot.selected!==selected){
      slot.selected=selected
      button.setAttribute('aria-pressed',String(selected))
    }
    if(slot.cd!==cd){
      slot.cd=cd
      shade.style.height=100*cd/(s.cd*(1-.08*p.haste)*(1-.06*(rank-1)))+'%'
      label(timer,cd?(Math.ceil(cd*10)/10).toFixed(1).replace('.',','):'')
    }
  })
}

export function floaters(view){
  const words=[],free=Array.from({length:56},()=>({el:document.createElement('div')}))
  let lane=0
  function number(x,y,z,text,color,quip=false){
    const f=free.pop()||words.shift(),el=f.el
    el.className='floater'+(quip?' quip':/^−|^Chí mạng/.test(text)?' damage':'')
    el.textContent=text
    el.style.color=color||''
    $('floaters').append(el)
    f.x=x;f.y=y;f.z=z;f.age=0;f.life=quip?1.24:.86
    f.offset=quip?0:((lane++%3)-1)*18
    words.push(f)
  }
  function update(dt){
    for(let i=words.length-1;i>=0;i--){
      const f=words[i],t=(f.age+=dt)/f.life
      if(t>=1){f.el.remove();free.push(f);const tail=words.pop();if(i<words.length)words[i]=tail;continue}
      const [x,y,z]=view.project(f.x,f.y,f.z)
      const scale=1-.12*t+.22*Math.sin(Math.min(t*4,1)*Math.PI)
      const top=y-innerHeight*(.06*t+.065*Math.sqrt(t))
      f.el.style.opacity=z>1||z< -1?0:Math.min(1,(1-t)*3.3)
      f.el.style.transform=`translate(${x+f.offset*(.4+t)}px,${top}px) translate(-50%,-50%) scale(${scale})`
    }
  }
  function clear(){
    $('floaters').textContent=''
    while(words.length)free.push(words.pop())
  }
  return {number,update,clear}
}

export function modal(title,body,actions){
  clearTimeout(timer);$('notice').hidden=true
  const article=document.querySelector('#modal article')
  $('modal').scrollTop=0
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
    ${icon(s.icon)}<strong>${s.name}<small>${key(i)}</small></strong><span>${s.pair?s.pair.map(j=>spells[j].name).join(' + ')+' · ':''}${s.hint}</span></div>`).join('')
  modal('Sổ phép',`<p>Hạ 15 quái để Lĩnh ngộ, mỗi cấp cần thêm 5 mạng. Chọn học phép, hiệu ứng, cấp, kết hợp hoặc Bùa. Đổi lần đầu miễn phí rồi 30, 60… vàng. Hai phép cấp 2 trở lên có thể hợp nhất, thay cả hai trên thanh phép.</p>
    <p>Yêu tinh leo thang? Xòe một tay rồi đẩy nhanh về camera, nhấn F hoặc chuột phải trước khi mất 35 ma lực. Phá máy bắn đá và xe phá cổng. Né dân làng để nhận 40 vàng, trúng dân mất 25. Chọn công trình rồi chỉ ô trống, nâng tối đa cấp 3.</p>
    <p>Đêm tăng 15% sức lửa. Mưa tăng 20% sét và giảm 10% lửa. Mục tiêu phụ thưởng vàng hoặc vé đổi thẻ. Vượt đợt và mở thành tựu nhận Sao Pháp Sư. Rê chuột lên bùa để đọc tác dụng. Chỉ vào đồ rơi 0,22 giây để nhặt hoặc chờ 4 giây. Rương có bùa hoặc vàng.</p>
    <p>Hạ liên tiếp cách nhau tối đa 2 giây để nhân vàng đến ×3. Đầy nộ, nhấn R hoặc giơ cao hai bàn tay xòe cách xa nhau nửa giây. Trong 8 giây, phép miễn ma lực và hồi nhanh gấp đôi.</p>
    <p>Băng cứng + lửa → Hơi Nước Nổ. Lôi Trụ qua sông hoặc quái đóng băng → gấp đôi số mục tiêu và gây choáng. Trong 4 giây sau Trọng Lực, Thiên thạch gây gấp đôi sát thương. Gió từ Sóng Âm + lửa → cháy lan.</p>
    <p>Từ đợt 3 có thể gặp Trăng Máu, Mưa Vàng, Sương Mù, Quái Khổng Lồ hoặc Bão Sét. Trùm nổi giận ở vạch nửa máu. Xem Thành tựu ở trình đơn.</p>`+rows+
    '<p>Mặc định, giữ phép cơ bản 0,2 giây. Phép nâng cao cần xòe đủ 5 ngón trước mỗi lần dùng, đổi thế trong 2 giây. Sau khi tung phép, chờ 0,42 giây rồi xòe lại. Nắm cả hai tay để tạo khiên. Lôi Trụ bắt đầu trực tiếp bằng hai ngón út.</p>'+
    '<p>Chỉ nút 0,6 giây hoặc chụm trỏ và cái để chọn. Nắm tay 0,85 giây để đổi thẻ. Dùng Tab và Enter để mua và đặt. E nhặt đồ, D búng, phím mũi tên để ngắm. Bắn tinh thể vàng để kích hoạt bẫy theo lối. Nhấn 9, vẽ bằng phím mũi tên rồi Enter để phóng kiếm khí.</p>'+
    '<p>Giữ H tối đa 3 giây rồi thả để kích nổ Hố Đen. Giữ rồi thả 3, 5, 6, Q, 0 để tích tối đa 2,5 giây. Phím 8 và = cũng giữ rồi thả. Nhấn 9 rồi kéo chuột trái để vẽ kiếm, thả để phóng kiếm khí. Nhấn 7 để vỗ, - để gọi sói. Chuột trái búng đạn. Nhấn T đổi tự ngắm, P hoặc Esc tạm dừng.</p>',[['Quay lại',back]])
}

export function shop(g,next){
  const {p}=g
  modal('Hoàn thành đợt '+g.wave,
    `<div class="balance">${icon('coin')}${format(p.gold)} vàng ${icon('gate')} Cổng thành ${format(g.hp)}/${format(maxHP(p))}</div>
    <p>${g.result||''}</p><div class="grid"></div><h3>Phòng thủ · Chỉ vào vị trí để đặt</h3><div class="grid forts"></div>`,[['Chơi tiếp · Đợt '+(g.wave+1),next]])
  for(const item of upgrades){
    const [id,name,hint]=item,cost=price(p,item)
    const b=document.createElement('button')
    const full=id==='repair'&&g.hp===maxHP(p)
    const tag=full?'Đã đầy':isFinite(cost)?icon('coin')+format(cost):name.startsWith('Học')?'Đã học':'Tối đa'

    b.disabled=cost>p.gold||full
    b.innerHTML=`<span>${name+(p[id]&&isFinite(cost)?' · '+p[id]:'')}<small>${hint}</small></span><span class="price">${tag}</span>`
    b.onclick=()=>{if(buy(g,item)){g.persist();shop(g,next)}}
    document.querySelector('#modal .grid').append(b)
  }
  for(const [type,[name,cost,hint]] of Object.entries(structures)){
    const b=document.createElement('button')
    b.innerHTML='<span>'+name+'<small>'+hint+'</small></span><span class="price">'+cost+' ◈</span>'
    b.disabled=p.gold<cost||!sites.some((_,j)=>(j<2)===['bow','frost'].includes(type)&&!g.defenses[j])
    b.onclick=()=>g.place(type)
    document.querySelector('#modal .forts').append(b)
  }
  g.defenses.forEach((d,j)=>{
    if(!d)return
    const [name,cost]=structures[d.type],b=document.createElement('button')
    b.textContent='Ô '+(j+1)+' · '+name+' '+d.level+'/3'+(d.level<3?' ↑ '+cost*(d.level+1)+' ◈':'')
    b.disabled=d.level===3||p.gold<cost*(d.level+1)
    b.onclick=()=>g.install(d.type,j)
    document.querySelector('#modal .forts').append(b)
  }
)
}
