import {practiceState,clearTargets,tickPractice} from './state/practice.js'
import {openPractice} from './ui/practice.js'
import {handUI} from './input/picker.js'
import {mapMenu} from './ui/maps.js'
import {mapOf,campaignMap,initTerrain,terrainTick} from './state/maps.js'
import {rankOf} from './spells/book.js'
import {recordMap,prepareRun,saveRun,loadRun,wipe,threshold,earn,score} from './state/progress.js'
import {achieved,beginField,fieldTick,collateral,build,slots,structures,shove} from './state/field.js'
import {refresh,showTower} from './ui/tower.js'
import {beginRun,beginWave,tickRun,finishWave} from './state/run.js'
import {journal} from './state/medals.js'
import {toast,rewards,achievements,draft,summary} from './ui/rewards.js'
import {hit} from './spells/combat.js'
import {startWave,advance,types} from './enemies/waves.js'
import {cast,stepMagic,spells} from './spells/magic.js'
import {load,save,maxHP,maxMana,fresh,best,record} from './state/save.js'
import {keyboard} from './input/keyboard.js'
import {webcam} from './input/gestures.js'
import {action,cameraActions,stepActions,cancelAction} from './input/actions.js'
import {$,init,notice,update,modal,shop,guide,floaters} from './ui/hud.js'
import * as sfx from './audio/sfx.js'
import {openTrainer} from './ui/trainer.js'
import {assist,autoAim} from './input/aim.js'
import {duelUI} from './ui/duel.js'


const g={map:0,rotate:false,mode:'menu',p:load(),effects:[],enemies:[],arrows:[],shots:[],active:0,shield:0,shake:0}
// Test link: http://localhost:5173/?mokhoa learns every spell (rank 1) and
// tops gold up to 5000, then removes itself from the address bar.
let debug=new URLSearchParams(globalThis.location?.search||'').has('mokhoa')
if(debug){
  for(const s of spells)if(s.unlock&&!s.pair)g.p[s.unlock]=Math.max(1,g.p[s.unlock]||0)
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
  if(i<6&&i!==2||spells[i].pair)return use(i)
  if(i===8||i===13)return act({i,action:'cast'})
  act({i,action:g.channel?.i===i&&g.channel.stage==='holding'?'end':'arm',cursor:g.cursor})
})
g.medals=journal(name=>{toast(name);earn(g)})
g.collateral=(p,r)=>collateral(g,p,r)
g.shove=()=>{if(!ending&&g.mode==='play')shove(g)}
$('mode').onchange=refresh
$('tower').onclick=()=>showTower(close)
$('achievements').onclick=()=>achievements(g,close)
$('help').onclick=()=>guide(close)

function setting(id,choices,fallback){
  const input=$(id),key='thanh-tri-'+id
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  g[id]=choices.includes(saved)?saved:fallback
  if(g[id])input.value=g[id]
  input.onchange=()=>{
    g[id]=input.value
    try{localStorage.setItem(key,input.value)}catch{}
    view.resize()
  }
}
setting('resolution',['auto','high','medium','low'],'auto')
setting('aa',['off','fxaa','smaa'],null)
g.showAA=mode=>{$('aa').value=mode}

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
$('aa').disabled=!view.webgl
const menuHands=handUI(),mapLabel=mapMenu(g,view,debug,close)
const words=floaters(view)
g.number=words.number
g.fx=view
// Sound rides on the visual hooks so every spell path gets it for free.
// Game feel: every impact gets a hit-stop, a camera kick, shake and a flash
// scaled to the spell, so heavy spells land with weight.
const punchOf={
  0:[5,.035,.35,0],2:[32,.12,1.9,.62,'#cfe8ff'],4:[34,.16,1.8,.6,'#ffb066'],5:[1.5,0,.12,0],6:[22,.1,1.2,.32,'#ffae62'],7:[13,.07,.8,.23,'#94eeff'],
  8:[12,.08,.9,.18,'#fff1c4'],9:[11,.07,.7,.21,'#fff5b2'],10:[26,.13,1.5,.65,'#d8f0ff'],11:[12,.07,.8,.18,'#dff4ff'],
  21:[38,.18,2,.8,'#ffffff'],12:[34,.17,2,.4,'#c48bff'],13:[18,.1,1.1,.22,'#bff0ff'],14:[30,.15,1.8,.55,'#f0d0ff']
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
g.wallHit=()=>{flashEl.style.background='#ff3523';sfx.hurt()}
for(const [name,play] of [['launch',(i)=>{sfx.cast(i,g.aim?.x);if(i===2)feel(2)}],['impact',(e)=>{sfx.impact(e.i,e.x,e.end);feel(e.i,e.end)}],['kill',(e)=>{sfx.kill(e.x,e.type);g.hitstop=Math.max(g.hitstop||0,e.boss?.3:.03)}]]){
  const base=view[name]
  if(typeof base==='function')view[name]=(...args)=>{play(...args);return base.apply(view,args)}
}
for(const type of ['pointerdown','keydown'])window.addEventListener(type,()=>sfx.unlock(),{capture:true})
const shake=$('shake'),stats=$('frameStats')
try{shake.selectedIndex=['0','1','2'].includes(localStorage.getItem('thanh-tri-shake'))?Number(localStorage.getItem('thanh-tri-shake')):1}catch{shake.selectedIndex=1}
g.shakeLevel=shake.selectedIndex
shake.onchange=()=>{
  g.shakeLevel=shake.selectedIndex
  try{localStorage.setItem('thanh-tri-shake',String(g.shakeLevel))}catch{}
}
let count=0,interval=0,worst=0
window.addEventListener('keydown',e=>{
  if(e.code!=='F3')return
  e.preventDefault()
  if(!e.repeat){stats.hidden=!stats.hidden;count=interval=worst=0}
})
function profile(ms,sign){
  if(stats.hidden||ms<=0||ms>500)return
  const m=readHands?.metrics
  if(m&&sign?.time!==undefined&&sign.time!==m.sample){
    m.sample=sign.time
    m.render=Math.max(0,performance.now()-(m.source??sign.time))
  }
  count++;interval+=ms;worst=Math.max(worst,ms)
  if(interval<500)return
  stats.textContent=Math.round(count*1000/interval)+' FPS · '+(interval/count).toFixed(1)+' ms · đỉnh '+worst.toFixed(1)+' ms'+
    (m?'\nẢnh '+m.bitmap.toFixed(1)+' · Mô hình '+m.inference.toFixed(1)+' · Cử chỉ '+m.classify.toFixed(2)+' · Đến lúc vẽ '+m.render.toFixed(1)+' ms':'')
  count=interval=worst=0
}
const mute=$('mute')
function showMute(){mute.classList.toggle('off',sfx.isMuted());mute.title=sfx.isMuted()?'Bật âm thanh (M)':'Tắt âm thanh (M)'}
mute.onclick=()=>{sfx.unlock();sfx.setMuted(!sfx.isMuted());showMute()}
window.addEventListener('keydown',e=>{
  if(e.repeat)return
  if(e.code==='KeyM'&&e.target?.tagName!=='INPUT')mute.onclick()
  if(e.code==='KeyT'&&g.mode==='play'){autoAim.on=!autoAim.on;notice('Tự ngắm: '+(autoAim.on?'Bật':'Tắt'),1200)}
})
showMute()
const held=keyboard(g,pause,use,act)
const cam=/** @type {HTMLButtonElement} */($('cam'))
const keys=/** @type {HTMLButtonElement} */($('keys'))
$('loading').textContent=view.webgl?'':'Đang dùng đồ họa dự phòng.'
const train=/** @type {HTMLButtonElement} */($('train'))
$('sandbox').disabled=cam.disabled=keys.disabled=train.disabled=false
$('sandbox').onclick=enterPractice
$('pause').onclick=pause
let restoring=null
function newGame(camera,confirmed=false){
  if(!confirmed&&loadRun()){
    const question='Bắt đầu lại sẽ xóa lượt đang chơi?'
    if(readHands)return modal(question,'',[
      ['Bắt đầu lại',()=>{close();newGame(camera,true)}],['Quay lại',close]
    ])
    if(!confirm(question))return
  }
  restoring=null
  if(camera)return connect(start)
  stopCamera();start()
}
keys.onclick=()=>newGame(false)
function resumeMenu(){
  refresh()
  const saved=loadRun()
  $('resume').hidden=!saved
  if(!saved)return
  $('resume').textContent='Chơi tiếp · Đợt '+saved.wave+(saved.map?' · '+mapOf(saved.map).name:'')
  $('resume').onclick=()=>{
    const resume=camera=>{
      close()
      restoring=saved
      if(camera)return connect(start)
      stopCamera();start()
    }
    if(saved.camera)return resume(true)
    modal('Chơi tiếp · Đợt '+saved.wave,'<p>Chọn cách điều khiển</p>',[['Chơi bằng bàn phím',()=>resume(false)],['Bật camera',()=>resume(true)],['Quay lại',close]])
  }
}
resumeMenu()
let training=false
async function connect(then,forTrainer=false){
  training=forTrainer
  if(controller&&!readHands)stopCamera()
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
cam.onclick=()=>newGame(true)
$('handMenu').onclick=()=>{
  if(readHands){stopCamera();$('loading').textContent='';return}
  connect(()=>{
    cam.disabled=false
    $('handMenu').textContent='Tắt camera trình đơn'
    $('loading').textContent='Chỉ 0,6 giây hoặc chụm trỏ và cái · Chỉ mép để cuộn'
  },true)
}
// The training room works from the menu and from the pause screen.
function trainer(back){
  sfx.unlock()
  const keepCamera=!!readHands
  connect(()=>{
    readHands.enabled=()=>true
    openTrainer(readHands,{onPlay:()=>{if(g.mode==='pause')pause();else newGame(true)},onBack:()=>{if(g.mode==='menu'&&!keepCamera)stopCamera();back()}})
  },true)
}
train.onclick=()=>trainer(()=>{$('loading').textContent=''})
function stopCamera(){
  $('handMenu').textContent='Điều khiển trình đơn bằng tay'
  $('handDot').hidden=true
  clearTimeout(timeout);controller?.abort();readHands=null;g.camera=false
  $('preview').hidden=true;cam.disabled=train.disabled=false
}
function fallback(){
  stopCamera();cancelAction(g);g.combo=null
  if(g.mode==='pvp')return duel.camera('Không mở được camera. Hãy dùng bàn phím hoặc kiểm tra quyền camera.')
  // From the training room, stay on the menu instead of starting a game.
  if(g.mode==='menu'&&!training)start()
  notice(training?'Không mở được camera. Kiểm tra quyền camera của trình duyệt rồi thử lại.':'Camera không khả dụng. Dùng chuột và bàn phím (xem Sổ phép).',5000)
}

let warned=false
g.persist=()=>{
  if(!['play','pause','draft','shop','place'].includes(g.mode)||!g.hp)return
  const between=g.mode==='shop'||g.mode==='place'||g.pending==='rush'&&!g.replayingOffer
  const state=between?{...g,map:campaignMap(g.startMap,g.wave+1,g.rotate&&g.kind==='campaign'),wave:g.wave+1,mana:maxMana(g.p),event:undefined,goal:null,clean:true,pure:true}:g
  if((!saveRun(state)||!save(g.p))&&!warned){warned=true;notice('Không thể lưu tiến trình trên trình duyệt này.')}
}
window.addEventListener('pagehide',event=>{
  g.persist()
  if(!event.persisted){controller?.abort();view.dispose?.()}
})
document.addEventListener?.('visibilitychange',()=>{if(document.hidden){if(g.mode==='play'&&!g.practice)pause();else g.persist()}})
g.hurt=(damage,source)=>{
  if(g.shield>0)return
  g.clean=false
  if(g.perks.armor)damage=Math.round(damage*.75)
  if(g.goal.type==='gate')g.goal.count+=Math.min(g.hp,damage)
  g.hp=Math.max(0,g.hp-damage)
  if(!g.hp&&g.perks.last&&!g.revived){
    g.revived=true;g.hp=Math.round(maxHP(g.p)*.4)
    rewards.pop('banner','Cửa sau · Còn thở là còn gỡ!')
  }
  if(source&&g.perks.thorn&&g.hp)hit(g,source,48)
  sfx.hurt()
  g.shake=Math.max(g.shake,damage*.52)
  g.number(0,4,-6,'−'+damage,'#ff725c')
}
function close(){$('modal').hidden=true}
function resetScene(){
  rewards.clear();rewards.weather(null)
  g.hole=null;g.hazard=null;g.sand=0;g.thaw=0;g.vision=null;g.climber=null;g.villagers=[];g.day=1;g.rain=false;g.flash=null
  g.event=null;g.zoom=0;g.fires=[];g.loot=[]
  held.clear();words.clear();view.clear()
  cancelAction(g);g.wolves=[];g.combo=null;g.advancedLock=0;readHands?.reset()
  g.shots=[];g.arrows=[];g.shield=g.shake=ending=0;g.active=0;g.hitstop=g.punch=g.flashA=0
  g.cursor=null;g.aim={x:0,z:-18}
}
function menu(){
  g.persist();close();resetScene();g.mode='menu';resumeMenu();mapLabel()
  if(readHands){cam.disabled=false;$('handMenu').textContent='Tắt camera trình đơn'}
  sfx.stopAmbient();sfx.channel(null)
  g.enemies=[];g.perks={};g.fury=g.meter=0
  $('hud').hidden=true;$('menu').hidden=false
  $('loading').textContent=view.webgl?'':'Đang dùng đồ họa dự phòng.'
}
function tracking(){
  if(readHands){
    readHands.enabled=i=>!!rankOf(g.p,i)
    readHands.reset()
  }
}
// The renderer and keyboard keep a stable reference to g. Swap only the
// session fields, restoring the menu's references before it can persist again.
function enterPractice(){
  if(g.mode!=='menu')return
  if(!readHands)stopCamera()
  resetScene()
  const session=practiceState()
  const previous=Object.fromEntries(Object.keys(session).map(k=>[k,g[k]]))
  Object.assign(g,session)
  clearTargets(g,true)
  tracking()
  $('menu').hidden=true
  $('hud').hidden=false
  $('rainfall').hidden=true
  g.practice.exit=()=>{
    if(!g.practice)return
    stopCamera()
    $('lab').hidden=true
    $('hud').classList.toggle('testing',false)
    Object.assign(g,previous)
    menu()
  }
  openPractice(g,resetScene,g.practice.exit,()=>{
    if(readHands){cancelAction(g);stopCamera()}
    else connect(tracking,true)
  })
}
function start(){
  const saved=restoring
  restoring=null
  const p=debug?g.p:null
  debug=false
  Object.assign(g,prepareRun($('mode').value),{map:g.map,startMap:g.map,rotate:g.rotate})
  if(p&&g.kind!=='daily')g.p=p
  $('menu').hidden=true;$('hud').hidden=false
  beginRun(g,rewards)
  g.hp=maxHP(g.p);g.wave=0
  if(saved){
    const camera=g.camera
    Object.assign(g,saved,{camera,wave:saved.wave-1})
    rewards.owned(g)
  }
  sfx.unlock()
  next(saved)
}
function next(saved=null){
  g.mode='play';close();resetScene();tracking()
  g.mana=saved?.mana??maxMana(g.p);g.cool=spells.map(()=>0)
  const {last,chain}=g.run
  const rotate=g.rotate&&g.kind==='campaign'
  g.map=campaignMap(g.startMap,g.wave+1,rotate)
  startWave(g);beginWave(g);beginField(g);initTerrain(g)
  recordMap(g.map,rotate?(g.wave-1)%10+1:g.wave)
  sfx.stopAmbient();sfx.startAmbient(g.map)
  if(g.map||rotate)notice(mapOf(g.map).name+' · '+mapOf(g.map).tip,3200)
  if(saved){
    Object.assign(g.run,{last,chain})
    if(saved.goal)Object.assign(g,{goal:saved.goal,clean:saved.clean,pure:saved.pure})
    if(saved.event!==undefined)g.event=saved.event
    rewards.weather(g.event)
    g.drum=0
  }
  $('rainfall').hidden=!g.rain
  g.replayingOffer=!!g.pending
  g.persist();sfx.waveStart()
  if(g.pending)cards(()=>{
    g.replayingOffer=false
    g.mode='play';close();g.persist()
  })
}
function cards(done){
  readHands?.reset()
  g.mode='draft';held.clear();cancelAction(g);sfx.channel(null)
  g.persist()
  draft(g,()=>{tracking();done()})
}
function shopping(){
  $('placements').hidden=true
  g.placeFill=0;g.mode='shop';g.persist()
  shop(g,()=>next())
}

g.install=(type,j)=>{
  if(build(g,type,j)){sfx.pickup();view.cue(24);g.animate=.72}
  shopping()
}
g.place=type=>{
  g.mode='place';close();dirty=true;readHands?.reset()
  const box=$('placements')
  box.hidden=false;box.textContent=''
  function marker(x,y,label,action){
    const b=document.createElement('button')
    b.style.left=x+'px';b.style.top=y+'px';b.textContent=label;b.onclick=action
    box.append(b)
  }
  slots.forEach(([x,z],j)=>{
    if(g.defenses[j]||(j<2)!==['bow','frost'].includes(type))return
    const [u,v]=view.project(x,j<2?3.6:1,z)
    marker(Math.max(80,Math.min(innerWidth-80,u)),v,'Ô '+(j+1)+' · '+structures[type][0],()=>g.install(type,j))
  })
  marker(innerWidth/2,innerHeight*.84,'Quay lại',shopping)
}
function pause(){
  if(g.practice)return g.practice.exit()
  if(g.mode==='place')return shopping()
  if(g.mode==='pause'){tracking();g.mode='play';close();return}
  if(g.mode!=='play')return
  g.mode='pause';g.persist();held.clear();cancelAction(g);readHands?.reset();sfx.channel(null)
  const show=()=>modal('Tạm dừng','<p>Đợt '+g.wave+' · '+g.p.gold+' vàng</p>',
    [['Chơi tiếp',pause],['Sổ phép',()=>guide(show)],['Rung màn hình · '+shake.value,()=>{shake.selectedIndex=(g.shakeLevel+1)%3;shake.onchange();show()}],['Tự ngắm: '+(autoAim.on?'Bật':'Tắt'),()=>{autoAim.on=!autoAim.on;show()}],...(g.camera?[['Luyện tay',()=>{close();trainer(show)}]]:[]),['Về trình đơn',menu]])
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
    $('sign').textContent=sign.hands.some(h=>h.thumb)?'Giơ ngón cái':spells[sign.id]?.name||(sign.id===-2?'Xòe tay · chờ combo':'Đưa tay lên')
    if(g.mode==='play'&&!g.channel&&sign.id>=0)g.active=sign.id
    if(g.mode==='play'&&g.channel?.source!=='mouse'&&sign.hands.length)g.cursor={x:sign.x*innerWidth,y:sign.y*innerHeight}
    return sign
  }catch{fallback();return null}
}
// While Kiếm Ảnh is primed or being drawn, the world nearly stops so the
// player can trace the slash calmly; input and the hands keep real time.
const slowmo=()=>g.channel?.i===11?.06:g.slow>0?.23:g.intro>0?.35:1
function tick(dt,sign,world,real){
  if(!g.practice)tickRun(g,real,world,sign)
  for(const i of held)use(i)
  if(sign&&(g.channel||!g.loot.some(p=>p.hold>0)))say(cameraActions(g,sign,innerWidth,innerHeight))
  say(stepActions(g,dt))
  dt=world
  stepMagic(g,g.usedSlow&&g.slow>0&&g.enemies.some(e=>e.boss&&e.hp>0)?real:dt)
  sfx.channel(g.channel,g.detail)
  if(!g.practice)terrainTick(g,dt,hit)
  advance(g,dt)
  if(!g.practice)fieldTick(g,dt,real)
  if(g.vision&&(g.vision.age+=dt)>1)g.vision=null


  update(g,view)
  if(g.practice){
    tickPractice(g,dt)
    g.practice.update(sign)
    return
  }
  if(!g.hp){
    g.mode='over'
    sfx.channel(null)
    const cleared=g.wave-1,newBest=record(cleared)
    const stats=summary(g)
    rewards.clear();g.perks={};rewards.owned(g);g.fury=g.meter=0
    sfx.stopAmbient()
    if(g.kind==='endless')score(g)
    wipe();g.p=fresh();save(g.p);g.defenses=[];g.mods={}
    modal('Cổng thành đã vỡ','<p>Bạn đã vượt qua '+cleared+' đợt'+(newBest?' · <b>kỷ lục mới!</b>':' · kỷ lục: '+best()+' đợt')+'.</p>'+stats+'<p>★ +'+g.stars+' Sao Pháp Sư</p><p>Mất vàng, bùa, nâng cấp và chiêu đã học. Thành tựu vẫn còn. Chơi lại từ đầu.</p>',
      [['Chơi lại',()=>{$('mode').value=g.kind;start()}],['Về trình đơn',menu]])
  }else if(g.xp>=threshold(g.level)){
    g.xp-=threshold(g.level++)
    g.pending='level'
    cards(()=>{g.mode='play';close();g.persist()})
  }else if(!g.queue.length&&!g.enemies.length&&!g.arrows.length&&!g.climber&&!g.villagers.length&&!g.ladders.length){
    // Leave the last airborne enemy and its quip visible before opening the shop.
    ending+=dt
    if(ending>=1.56){
      g.mode='draft';held.clear();sfx.channel(null);sfx.waveClear()
      finishWave(g)
      earn(g)
      g.result='★ +1 Sao Pháp Sư · '
      if(achieved(g.goal)){
        if(g.wave%2){g.p.gold+=50;g.run.gold+=50}else g.tokens++
        g.result+=g.wave%2?'Đạt mục tiêu · +50 vàng':'Đạt mục tiêu · +1 vé đổi'
      }else g.result+='Chưa đạt mục tiêu phụ'
      if(g.kind==='rush'){g.pending='rush';cards(shopping)}
      else shopping()
    }
  }
}
const duel=duelUI(g,view,{
  enter(){
    if(!readHands)stopCamera()
    resetScene();g.mode='pvp';g.enemies=[];$('menu').hidden=true
    if(readHands)readHands.enabled=()=>true
    $('handDot').hidden=true
  },
  camera:()=>connect(()=>{readHands.enabled=()=>true;duel.camera()},true),
  reset:hand=>{if(readHands){readHands.enabled=i=>hand.includes(i);readHands.reset()}},
  leave(){stopCamera();menu()}
})
window.addEventListener('resize',()=>{dirty=true})
function step(now){
  const moving=g.mode==='play'||g.mode==='menu'||g.mode==='pvp'
  let dt=moving?Math.max(0,Math.min(.05,(now-previous)/1000)):0
  const real=dt
  const elapsed=Math.max(0,Math.min(.05,(now-previous)/1000))
  let menuSign
  if(readHands&&g.mode!=='play'&&$('trainer').hidden){
    menuSign=input(now)
    if(g.mode!=='pvp')menuHands(menuSign,g)
    if(g.mode==='play'){tracking();$('handDot').hidden=true;previous=now;return}
  }else if($('trainer').hidden)$('handDot').hidden=true
  if(!moving&&(menuSign||g.animate>0)){
    dirty=true
    g.animate=Math.max(0,(g.animate||0)-elapsed)
  }
  g.frameMs=now-previous
  previous=now
  g.shake=Math.max(0,Math.min(32,g.shake)-105*real)
  g.kick=Math.min(1,g.shake/28)*g.shakeLevel*.5
  g.shakeTime=(g.shakeTime||0)+real
  // Hit-stop: the world nearly freezes for a few frames after a heavy blow.
  if(g.hitstop>0){g.hitstop-=dt;dt*=.07}
  g.punch=Math.max(0,(g.punch||0)-real*9)
  g.flashA=Math.max(0,(g.flashA||0)-dt*3.2)
  flashEl.style.opacity=String(g.flashA)
  if(moving||dirty){
    dirty=false;clock+=dt
    const sign=g.mode==='play'?input(now):menuSign
    const onControl=g.mode==='play'&&sign&&!g.channel&&menuHands(sign,g,g.practice?$('lab'):$('pause').parentElement)
    if(g.mode==='menu'&&onControl)return
    if(g.mode==='pvp')duel.frame(now,sign)
    view.prepare(moving?dt:elapsed,clock,sign)
    const slow=g.mode==='play'?slowmo():1
    document.body?.classList?.toggle('slowmo',slow<1)
    if(g.mode==='play')tick(dt,onControl?null:sign,dt*slow,real)
    worldClock+=dt*slow
    view.draw(g.mode==='menu'?showcase:g.enemies,dt*slow,worldClock)
    words.update(real)
    profile(g.frameMs,sign)
  }
}
// One bad frame must never freeze the game: report the error on screen and keep looping.
const seenErrors=new Set()
function frame(now){
  try{step(now)}
  catch(error){
    previous=now
    const text=String(error?.message||error)
    console.error(error)
    if(!seenErrors.has(text)){
      seenErrors.add(text)
      let box=document.getElementById('crash')
      if(!box){
        box=document.createElement('div');box.id='crash'
        box.style.cssText='position:fixed;z-index:200;left:8px;bottom:8px;max-width:60vw;padding:6px 10px;border-radius:6px;background:#3a0d0de6;color:#ffd6d6;font:12px/1.4 monospace;white-space:pre-wrap;pointer-events:auto;cursor:pointer'
        box.title='Bấm để ẩn';box.onclick=()=>box.remove()
        document.body.append(box)
      }
      box.textContent='Lỗi (game vẫn chạy tiếp, chụp gửi để sửa): '+text+'\n'+String(error?.stack||'').split('\n').slice(1,3).join('\n')
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
