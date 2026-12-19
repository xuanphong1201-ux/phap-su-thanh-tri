import {startWave,advance,types,bossType} from './enemies/waves.js'
import {cast,stepMagic,spells} from './spells/magic.js'
import {load,save,maxHP,maxMana,fresh,best,record} from './state/save.js'
import {keyboard} from './input/keyboard.js'
import {webcam} from './input/gestures.js'
import {action,cameraActions,stepActions,cancelAction} from './input/actions.js'
import {$,init,notice,update,modal,shop,guide,floaters} from './ui/hud.js'
import * as sfx from './audio/sfx.js'
import {openTrainer} from './ui/trainer.js'
import {assist,autoAim} from './input/aim.js'


const g={mode:'menu',p:load(),effects:[],enemies:[],arrows:[],shots:[],active:0,shield:0,shake:0}
// Test link: http://localhost:5173/?mokhoa learns every spell (rank 1) and
// tops gold up to 5000, then removes itself from the address bar.
if(new URLSearchParams(globalThis.location?.search||'').has('mokhoa')){
  for(const s of spells)if(s.unlock)g.p[s.unlock]=Math.max(1,g.p[s.unlock]||0)
  g.p.gold=Math.max(g.p.gold,5000)
  save(g.p)
  history.replaceState(null,'',location.pathname)
}
const showcase=[
  ['boss',.45,-18.1,1.3],['orc',-3.62,-13.55,.92],['archer',3.66,-13.72,2.7],
  ['goblin',-1.18,-10.1,1.45],['goblin',1.51,-11.8,.12],['goblin',-2.64,-20.1,.84],
  ['orc',3.17,-20.7,4.7],['archer',-3.56,-24.8,5.43],['goblin',2.17,-26.5,3.2]
].map(([type,x,z,phase])=>({...types[type],type,x,z,phase,special:6}))
let worldClock=0,readHands,controller,timeout,clock=0,previous=0,ending=0,dirty=true
init(i=>{
  if(i<6)return use(i)
  if(i===8||i===13)return act({i,action:'cast'})
  act({i,action:g.channel?.i===i&&g.channel.stage==='holding'?'end':'arm',cursor:g.cursor})
})
$('help').onclick=()=>guide(close)

async function openScene(){
  const emit=(...args)=>g.number(...args)
  if(window.WebGL2RenderingContext){
    try{
      const {createRenderer}=await import('./scene/renderer.js')
      return createRenderer($('world'),g,emit)
    }catch(error){
      console.warn('Không tải được cảnh WebGL.',error)
    }
  }
  const {createCanvas}=await import('./scene/fallback.js')
  return createCanvas($('world'),g,emit)
}
const view=await openScene()
const words=floaters(view)
g.number=words.number
g.fx=view
// Sound rides on the visual hooks so every spell path gets it for free.
// Game feel: every impact gets a hit-stop, a camera kick, shake and a flash
// scaled to the spell, so heavy spells land with weight.
const punchOf={
  0:[5,.035,.35,0],2:[9,.05,.6,.12,'#cfe8ff'],4:[34,.16,1.8,.6,'#ffb066'],5:[1.5,0,.12,0],6:[22,.1,1.2,.32,'#ffae62'],7:[13,.07,.8,.23,'#94eeff'],
  8:[12,.08,.9,.18,'#fff1c4'],9:[11,.07,.7,.21,'#fff5b2'],10:[26,.13,1.5,.65,'#d8f0ff'],11:[12,.07,.8,.18,'#dff4ff'],
  12:[34,.17,2,.4,'#c48bff'],13:[18,.1,1.1,.22,'#bff0ff'],14:[30,.15,1.8,.55,'#f0d0ff']
}
function feel(i,end){
  const f=punchOf[i]
  if(!f||(i===14&&!end))return
  const [shake,stop,punch,flash,color]=f
  g.shake=Math.max(g.shake,shake)
  g.hitstop=Math.max(g.hitstop||0,stop)
  g.punch=Math.max(g.punch||0,punch)
  if(flash){g.flashA=Math.max(g.flashA||0,flash);flashEl.style.background=color}
}
const flashEl=$('flash')
for(const [name,play] of [['launch',(i)=>{sfx.cast(i,g.aim?.x);if(i===2)feel(2)}],['impact',(e)=>{sfx.impact(e.i,e.x,e.end);feel(e.i,e.end)}],['kill',(e)=>{sfx.kill(e.x,e.type);g.hitstop=Math.max(g.hitstop||0,e.boss?.3:.03)}]]){
  const base=view[name]
  if(typeof base==='function')view[name]=(...args)=>{play(...args);return base.apply(view,args)}
}
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>sfx.unlock(),{capture:true})
const mute=$('mute')
function showMute(){mute.classList.toggle('off',sfx.isMuted());mute.title=sfx.isMuted()?'Bật âm thanh (M)':'Tắt âm thanh (M)'}
mute.onclick=()=>{sfx.unlock();sfx.setMuted(!sfx.isMuted());showMute()}
window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyM')mute.onclick()
  if(e.code==='KeyT'&&g.mode==='play'){autoAim.on=!autoAim.on;notice('Tự ngắm: '+(autoAim.on?'Bật':'Tắt'),1200)}
})
showMute()
const held=keyboard(g,pause,use,act)
const cam=/** @type {HTMLButtonElement} */($('cam'))
const keys=/** @type {HTMLButtonElement} */($('keys'))
$('loading').textContent=view.webgl?'':'Đang dùng đồ họa dự phòng.'
const train=/** @type {HTMLButtonElement} */($('train'))
cam.disabled=keys.disabled=train.disabled=false
$('pause').onclick=pause
keys.onclick=()=>{stopCamera();start()}
let training=false
async function connect(then,forTrainer=false){
  training=forTrainer
  if(readHands){then();return}
  cam.disabled=train.disabled=true
  $('loading').textContent='Đang khởi động camera và nhận diện tay (lần đầu có thể mất ~20 giây)… Có thể chọn bàn phím ngay.'
  controller=new AbortController()
  const {signal}=controller
  timeout=setTimeout(fallback,60000)
  try{
    const read=await webcam(signal)
    if(signal.aborted)return
    clearTimeout(timeout);readHands=read;g.camera=true
    $('preview').hidden=false
    train.disabled=false
    then()
  }catch{if(!signal.aborted)fallback()}
}
cam.onclick=()=>connect(start)
// The training room works from the menu and from the pause screen.
function trainer(back){
  sfx.unlock()
  connect(()=>openTrainer(readHands,{onPlay:()=>{if(g.mode==='pause'){pause()}else start()},onBack:back}),true)
}
train.onclick=()=>trainer(()=>{$('loading').textContent=''})
function stopCamera(){
  clearTimeout(timeout);controller?.abort();readHands=null;g.camera=false
  $('preview').hidden=true;cam.disabled=train.disabled=false
}
function fallback(){
  stopCamera();cancelAction(g);g.combo=null
  // From the training room, stay on the menu instead of starting a game.
  if(g.mode==='menu'&&!training)start()
  notice(training?'Không mở được camera. Kiểm tra quyền camera của trình duyệt rồi thử lại.':'Camera không khả dụng. Dùng chuột và bàn phím (xem Sổ phép).',5000)
}

let warned=false
g.persist=()=>{
  if(!save(g.p)&&!warned){warned=true;notice('Không thể lưu tiến trình trên trình duyệt này.')}
}
g.hurt=damage=>{
  if(g.shield>0)return
  g.hp=Math.max(0,g.hp-damage)
  sfx.hurt()
  g.shake=Math.max(g.shake,damage*.52)
  g.number(0,4,-6,'−'+damage,'#ff725c')
}
function close(){$('modal').hidden=true}
function resetScene(){
  held.clear();words.clear();view.clear()
  cancelAction(g);g.wolves=[];g.combo=null;g.advancedLock=0;readHands?.reset()
  g.shots=[];g.arrows=[];g.shield=g.shake=ending=0;g.active=0;g.hitstop=g.punch=g.flashA=0
  g.cursor=null;g.aim={x:0,z:-18}
}
function menu(){
  stopCamera();close();resetScene();g.mode='menu'
  sfx.stopAmbient();sfx.channel(null)
  g.enemies=[]
  $('hud').hidden=true;$('menu').hidden=false
  $('loading').textContent=view.webgl?'':'Đang dùng đồ họa dự phòng.'
}
function start(){
  $('menu').hidden=true;$('hud').hidden=false
  g.hp=maxHP(g.p);g.wave=0
  sfx.unlock();sfx.startAmbient()
  next()
}
function next(){
  g.mode='play';close();resetScene()
  g.mana=maxMana(g.p);g.cool=spells.map(()=>0)
  startWave(g)
  sfx.waveStart()
  if(g.wave%5===0){notice('Đợt trùm · '+types[bossType(g.wave)].name+' nổi giận!');setTimeout(()=>sfx.boss(bossType(g.wave)),700)}
}
function pause(){
  if(g.mode==='pause'){readHands?.reset();g.mode='play';close();return}
  if(g.mode!=='play')return
  g.mode='pause';held.clear();cancelAction(g);readHands?.reset();sfx.channel(null)
  const show=()=>modal('Tạm dừng','<p>Đợt '+g.wave+' · '+g.p.gold+' vàng</p>',
    [['Tiếp tục',pause],['Sổ phép',()=>guide(show)],['Tự ngắm: '+(autoAim.on?'Bật':'Tắt'),()=>{autoAim.on=!autoAim.on;show()}],...(g.camera?[['Luyện tay',()=>{close();trainer(show)}]]:[]),['Về trình đơn',menu]])
  show()
}
function use(i,sign=null){
  if(g.mode!=='play'||ending)return
  if(g.cursor)g.aim=view.ground(g.cursor.x,g.cursor.y)
  if(g.channel)return
  if(i!==3&&i!==11)assist(g,i)
  const msg=cast(g,i,sign)
  if(msg&&$('notice').hidden)notice(msg,900)
}
function say(msg){if(msg&&$('notice').hidden)notice(msg,900)}
function act(event){
  if(g.mode!=='play'||ending)return
  const msg=action(g,event)
  say(msg)
  return msg
}
function input(now){
  if(!readHands)return null
  try{
    const sign=readHands(now)
    $('camdebug').textContent=readHands.status?.()||''
    $('ring').style.setProperty('--fill',sign.progress*100+'%')
    $('sign').textContent=spells[sign.id]?.name||(sign.id===-2?'Xòe tay · chờ combo':'Đưa tay lên')
    if(!g.channel&&sign.id>=0)g.active=sign.id
    if(g.channel?.source!=='mouse'&&sign.hands.length)g.cursor={x:sign.x*innerWidth,y:sign.y*innerHeight}
    return sign
  }catch{fallback();return null}
}
// While Kiếm Ảnh is primed or being drawn, the world nearly stops so the
// player can trace the slash calmly; input and the hands keep real time.
const slowmo=()=>g.channel?.i===11?.06:1
function tick(dt,sign,world=dt){
  for(const i of held)use(i)
  if(sign)say(cameraActions(g,sign,innerWidth,innerHeight))
  say(stepActions(g,dt))
  dt=world
  stepMagic(g,dt)
  const c=g.channel
  sfx.channel(c&&(c.i===10||c.i===14||spells[c.i].charge)?c.i:null)
  advance(g,dt)
  g.shake=Math.max(0,g.shake-45*dt)
  update(g,view)
  if(!g.hp){
    g.mode='over'
    sfx.channel(null)
    const cleared=g.wave-1,newBest=record(cleared)
    g.p=fresh();g.persist()
    modal('Cổng thành đã vỡ','<p>Bạn đã vượt qua '+cleared+' đợt'+(newBest?' · <b>kỷ lục mới!</b>':' · kỷ lục: '+best()+' đợt')+'.</p><p>Toàn bộ vàng, nâng cấp và chiêu đã học bị mất. Chơi lại từ đầu.</p>',
      [['Chơi lại',start],['Về trình đơn',menu]])
  }else if(!g.queue.length&&!g.enemies.length&&!g.arrows.length){
    // Leave the last airborne enemy and its quip visible before opening the shop.
    ending+=dt
    if(ending>=1.56){g.mode='shop';held.clear();sfx.channel(null);sfx.waveClear();shop(g,next)}
  }
}
window.addEventListener('resize',()=>{dirty=true})
function frame(now){
  const moving=g.mode==='play'||g.mode==='menu'
  let dt=moving?Math.max(0,Math.min(.05,(now-previous)/1000)):0
  previous=now
  // Hit-stop: the world nearly freezes for a few frames after a heavy blow.
  if(g.hitstop>0){g.hitstop-=dt;dt*=.07}
  g.punch=Math.max(0,(g.punch||0)-dt*6)
  g.flashA=Math.max(0,(g.flashA||0)-dt*3.2)
  flashEl.style.opacity=String(g.flashA)
  if(moving||dirty){
    dirty=false;clock+=dt
    const sign=g.mode==='play'?input(now):null
    view.prepare(dt,clock,sign)
    const slow=g.mode==='play'?slowmo():1
    document.body?.classList?.toggle('slowmo',slow<1)
    if(g.mode==='play')tick(dt,sign,dt*slow)
    worldClock+=dt*slow
    view.draw(g.mode==='menu'?showcase:g.enemies,dt*slow,worldClock)
    words.update(dt)
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
