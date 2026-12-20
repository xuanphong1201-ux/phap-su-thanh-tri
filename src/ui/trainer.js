import {getSensitivity,setSensitivity} from '../input/sensitivity.js'
import {handUI} from '../input/picker.js'
import {spells} from '../spells/book.js'
import {drawLandmarks,getCalibration,setCalibration,getReach,setReach} from '../input/gestures.js'

// Hand training room: a large mirrored camera view with the tracked skeleton,
// a live bar per finger, drills for every gesture and a two-step calibration.
const fingerNames=['Cái','Trỏ','Giữa','Áp út','Út']
const drills=[
  {name:'Cầu lửa',how:'Giơ 1 ngón trỏ',pose:0},
  {name:'Băng tiễn',how:'Dấu OK: cái chạm trỏ, 3 ngón duỗi',pose:1},
  {name:'Lôi Trụ',how:'Hai tay chỉ duỗi ngón út → giữ đến 2,5 giây → xòe đủ cả hai bàn tay',event:2},
  {name:'Hộ thuẫn',how:'Nắm chặt cả hai tay',pose:3},
  {name:'Xòe tay',how:'Duỗi thẳng 5 ngón',pose:-2},
  {name:'Thiên thạch',how:'Hai tay xòe, chụm lại gần nhau',pose:4},
  {name:'Búng Hỏa cầu',how:'Ép trỏ vào ngón cái rồi búng ra',event:0},
  {name:'Đẩy yêu tinh',how:'Xòe một tay rồi đẩy nhanh về camera · F / chuột phải',event:-3},
  {name:'Cuồng Nộ',how:'Giơ cao hai bàn tay xòe xa nhau 0,5 giây · R',raised:true},
  {name:'Nhặt đồ',how:'Chỉ vào vòng tròn giữa hình 0,22 giây · E',hold:220},
  {name:'Đặt phòng thủ',how:'Chỉ vào vòng tròn 0,6 giây hoặc chụm trỏ và cái · Tab, Enter',hold:600},
  {name:'Chọn thẻ',how:'Chỉ vào vòng tròn 0,6 giây hoặc chụm trỏ và cái',hold:600},
  {name:'Đổi thẻ',how:'Nắm tay 0,85 giây',hold:850},
  ...spells.slice(6).map((s,j)=>({name:s.name,event:j+6,how:[
    'Xòe → trỏ + giữa, giữ → nắm tay để phóng','Xòe → ba ngón sát nhau → giữ → xòe','Xòe hai tay → vỗ',
    'Xòe → cái và út → giữ → xòe','Xòe → nắm 0,3 giây → xòe','Xòe → giơ trỏ vẽ nét → gập trỏ để phóng kiếm khí',
    'Xòe một tay → chỉ duỗi út → giữ đến 2,5 giây → nắm kín để đập xuống','Xòe → dấu đầu sói → xoay ngang','2 tay trỏ + giữa chạm nhau → giữ → gập 1 tay'
  ][j]||s.hint}))
]
const actionNames={cast:'ra chiêu',arm:'sẵn sàng',start:'bắt đầu',move:null,end:'tung',cancel:'hủy',bite:'cắn'}

export function openTrainer(read,{onPlay,onBack}){
  const root=document.getElementById('trainer')
  const controls=handUI()
  root.hidden=false
  root.innerHTML=`
    <div class="tr-main">
      <div class="tr-view"><canvas></canvas><div class="tr-gesture"></div><div class="tr-tip"></div></div>
      <div class="tr-side">
        <h2>Luyện tay</h2>
        <div class="tr-fingers"></div>
        <div class="tr-calib">
          <p class="tr-calib-text"></p>
          <div class="tr-row"><button data-act="calib" class="primary">Hiệu chỉnh theo tay mình</button><button data-act="reset">Xóa hiệu chỉnh</button></div>
        </div>
        <label class="tr-reach">Độ nhạy di chuyển <b></b><input type="range" min="1" max="3" step="0.1"></label>
        <small class="tr-note">Cao hơn: chỉ cần đưa tay một đoạn ngắn là tay trong game quét hết màn hình (hợp khi ngồi xa camera).</small>
        <label class="tr-reach tr-sensitivity">Độ nhạy cử chỉ
          <input type="range" min="0" max="100" step="1">
          <small>Chậm chắc chắn ↔ Nhanh nhạy</small>
        </label>
        <div class="tr-log"></div>
      </div>
    </div>
    <div class="tr-drills"></div>
    <div class="tr-row tr-foot"><button data-act="back">Quay lại</button><button data-act="play" class="primary">Vào chơi</button></div>`
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d')
  const overlay=document.createElement('canvas'),octx=overlay.getContext('2d')
  const $=q=>root.querySelector(q)
  const fingers=$('.tr-fingers')
  fingers.innerHTML=fingerNames.map(n=>`<div class="tr-finger"><span>${n}</span><i><b></b></i><em></em></div>`).join('')
  const bars=[...fingers.querySelectorAll('.tr-finger')]
  const done=new Set()
  let target=0,log=[],calib=null,raf=0,closed=false,successAt=-Infinity
  $('.tr-drills').innerHTML=drills.map((d,i)=>`<button data-drill="${i}"><b>${d.name}</b><small>${d.how}</small></button>`).join('')
  const drillButtons=[...root.querySelectorAll('[data-drill]')]
  let startHold=null,lastSample,holdSide
  const ring=document.createElement('div')
  ring.className='practiceRing'
  $('.tr-view').append(ring)
  function paintDrills(){
    startHold=null
    ring.hidden=!drills[target].hold||drills[target].hold===850
    drillButtons.forEach((b,i)=>{b.classList.toggle('on',i===target);b.classList.toggle('done',done.has(i))})
    $('.tr-tip').textContent='Bài tập: '+drills[target].name+' · '+drills[target].how
  }
  function paintCalib(){
    const c=getCalibration()
    $('.tr-calib-text').textContent=calib?calib.text:c?'Đã hiệu chỉnh theo tay bạn. Làm lại nếu đổi chỗ ngồi hoặc ánh sáng.':'Chưa hiệu chỉnh. Bấm nút rồi làm theo hướng dẫn (khoảng 5 giây).'
  }
  root.onclick=e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.dataset.drill){target=+b.dataset.drill;successAt=-Infinity;read.reset();paintDrills();return}
    const act=b.dataset.act
    if(act==='calib')calib={step:'open',start:0,samples:[],open:null,text:'Bước 1/2 · Xòe thẳng 5 ngón, lòng bàn tay hướng vào camera, giữ yên…'}
    if(act==='reset'){setCalibration(null);calib=null}
    if(act==='back'){close();onBack()}
    if(act==='play'){close();onPlay()}
    paintCalib()
  }
  function close(){document.getElementById('handDot').hidden=true;closed=true;cancelAnimationFrame(raf);root.hidden=true;root.innerHTML='';root.onclick=null}
  // Average the raw curls of the visible hand over ~2 seconds.
  function stepCalib(now,hand){
    if(!calib)return
    if(!hand){calib.start=0;calib.samples=[];return}
    calib.start||=now
    calib.samples.push(hand.raw)
    const left=2-(now-calib.start)/1000
    const label=calib.step==='open'?'Bước 1/2 · Xòe thẳng 5 ngón, giữ yên':'Bước 2/2 · Nắm chặt tay, giữ yên'
    calib.text=label+' · '+Math.max(0,left).toFixed(1)+' giây'
    if(left>0)return
    const avg=calib.samples[0].map((_,i)=>calib.samples.reduce((a,s)=>a+s[i],0)/calib.samples.length)
    if(calib.step==='open'){
      calib={step:'closed',start:0,samples:[],open:avg,text:'Bước 2/2 · Nắm chặt tay, giữ yên…'}
    }else{
      const ok=avg.every((c,i)=>c-calib.open[i]>.15)
      if(ok){setCalibration({open:calib.open,closed:avg});calib=null}
      else calib={step:'open',start:0,samples:[],open:null,text:'Chưa rõ khác biệt giữa xòe và nắm. Thử lại: Bước 1/2 · Xòe thẳng 5 ngón…'}
    }
  }
  function frame(now){
    if(closed)return
    raf=requestAnimationFrame(frame)
    let sign
    try{sign=read(now)}catch(err){$('.tr-gesture').textContent='Lỗi camera: '+err.message;return}
    if(!calib)controls(sign,{mode:'trainer'},root)
    if(closed)return
    const video=read.video
    const w=video.videoWidth||640,h=video.videoHeight||480
    if(canvas.width!==w){canvas.width=w;canvas.height=h;overlay.width=w;overlay.height=h}
    ctx.save();ctx.translate(w,0);ctx.scale(-1,1);ctx.drawImage(video,0,0,w,h)
    const data=read.latest
    if(data&&read.connections()){drawLandmarks(octx,data.landmarks||[],read.connections());ctx.drawImage(overlay,0,0)}
    ctx.restore()
    const hand=sign.hands.find(x=>x.side===sign.side)||sign.hands[0]
    dot.hidden=!hand
    if(hand){dot.style.left=hand.aimX*100+'%';dot.style.top=hand.aimY*100+'%'}
    stepCalib(now,calib?hand:null)
    if(calib)paintCalib()
    bars.forEach((bar,i)=>{
      const c=hand?hand.curls[i]:0
      bar.querySelector('b').style.width=(hand?100-c*100:0)+'%'
      const up=hand?(i===0?c<.55:hand.pose?.[i-1]==='1'):false
      bar.classList.toggle('up',!!hand&&up)
      bar.querySelector('em').textContent=hand?(up?'duỗi':'co'):''
    })
    const name=sign.combo?.i?spells[sign.combo.i].name+' '+Math.floor(sign.combo.progress*100)+'%':sign.id===-2?'Xòe tay':sign.id===3&&sign.side===0?'Hai nắm tay':spells[sign.id]?.name
    $('.tr-gesture').textContent=!sign.hands.length?'Không thấy tay · đưa tay vào khung, đủ sáng':
      (sign.hands.length===2?'2 tay · ':'')+(name||'Chưa rõ cử chỉ')+(sign.progress>0&&sign.progress<1?' '+Math.round(sign.progress*100)+'%':'')
    for(const e of sign.events||[]){
      const verb=actionNames[e.action]
      if(verb)log.unshift((spells[e.i]?.name||'Đẩy yêu tinh')+' · '+verb)
      const d=drills[target]
      if(d.event===e.i&&['end','cast'].includes(e.action))successAt=now
    }
    log=log.slice(0,6)
    $('.tr-log').innerHTML=log.length?'<b>Vừa nhận:</b><br>'+log.join('<br>'):'<b>Vừa nhận:</b><br>(chưa có)'
    const d=drills[target]
    if(d.raised&&sign.raised)successAt=now
    if(d.hold){
      const valid=d.hold===850?hand?.id===3&&!hand.pinched:hand?.id===0&&!hand.pinched&&Math.hypot(hand.aimX-.5,hand.aimY-.5)<.1
      if(sign.time-lastSample>250||holdSide!==hand?.side)startHold=null
      if(d.hold===600&&hand?.pinched&&startHold!=null&&sign.time-startHold>=60)successAt=now
      startHold=valid?startHold??sign.time:null
      holdSide=hand?.side;lastSample=sign.time
      if(valid&&sign.time-startHold>=d.hold)successAt=now
    }
    if(d.pose!==undefined&&(sign.id===d.pose&&(sign.progress>=1||d.pose===-2)))successAt=now
    const ok=now-successAt<700
    root.classList.toggle('success',ok)
    if(ok&&!done.has(target)){done.add(target);paintDrills()}
  }
  const sensitivity=$('.tr-sensitivity input')
  sensitivity.value=String(getSensitivity())
  sensitivity.oninput=()=>setSensitivity(+sensitivity.value)
  const slider=$('.tr-reach input'),value=$('.tr-reach b')
  slider.value=String(getReach());value.textContent='×'+getReach().toFixed(1)
  slider.oninput=()=>{setReach(+slider.value);value.textContent='×'+getReach().toFixed(1)}
  // A dot shows where the game puts the hand on screen, with reach applied.
  const dot=document.createElement('div');dot.className='tr-dot';$('.tr-view').append(dot)
  paintDrills();paintCalib()
  raf=requestAnimationFrame(frame)
  return close
}
