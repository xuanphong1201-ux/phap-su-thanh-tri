// Every sound is synthesised with Web Audio: no files to download, no licences.
// All calls are safe no-ops until unlock() runs inside a user gesture, and in
// environments without AudioContext (tests, very old browsers).
const KEY='thanh-tri-sound'
let ctx,master,bus,amb,wet,noiseBuf,volume=.9,muted=false,ambient=null,loops=new Map(),lastHit=0
try{
  const saved=JSON.parse(globalThis.localStorage?.getItem(KEY)||'{}')
  if(typeof saved.volume==='number')volume=saved.volume
  muted=!!saved.muted
}catch{}

const rand=(a,b)=>a+Math.random()*(b-a)
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))

export function unlock(){
  const AC=globalThis.AudioContext||globalThis.webkitAudioContext
  if(!AC)return
  if(!ctx){
    ctx=new AC()
    master=ctx.createGain();master.connect(ctx.destination)
    // Gentle bus compression keeps big combos from clipping.
    // Chain: bus -> soft saturation (crunch) -> compressor -> makeup -> master,
    // with a parallel reverb send so blasts ring out over the valley.
    const comp=ctx.createDynamicsCompressor()
    comp.threshold.value=-20;comp.knee.value=8;comp.ratio.value=5;comp.attack.value=.002;comp.release.value=.25
    const makeup=ctx.createGain();makeup.gain.value=1.9
    comp.connect(makeup);makeup.connect(master)
    const drive=ctx.createWaveShaper()
    const curve=new Float32Array(1024)
    for(let i=0;i<1024;i++){const x=i/511.5-1;curve[i]=Math.tanh(x*2.2)/Math.tanh(2.2)}
    drive.curve=curve;drive.oversample='2x'
    drive.connect(comp)
    bus=ctx.createGain();bus.connect(drive)
    noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const d=noiseBuf.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const verb=ctx.createConvolver()
    const len=ctx.sampleRate*2.4,ir=ctx.createBuffer(2,len,ctx.sampleRate)
    for(let c=0;c<2;c++){const ch=ir.getChannelData(c);for(let i=0;i<len;i++)ch[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)}
    verb.buffer=ir
    wet=ctx.createGain();wet.gain.value=.32
    wet.connect(verb);verb.connect(comp)
    bus.connect(wet)
    amb=ctx.createGain();amb.gain.value=.5;amb.connect(comp)
    apply()
  }
  if(ctx.state==='suspended')ctx.resume()
}
function apply(){if(master)master.gain.value=muted?0:volume}
function persist(){try{localStorage.setItem(KEY,JSON.stringify({volume,muted}))}catch{}}
export function setMuted(v){muted=v;apply();persist()}
export function isMuted(){return muted}
export function setVolume(v){volume=clamp(v,0,1);apply();persist()}

// ---------- building blocks ----------
function out(pan=0,gain=1,dest=bus){
  const g=ctx.createGain();g.gain.value=gain
  if(ctx.createStereoPanner){
    const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1)
    g.connect(p);p.connect(dest)
  }else g.connect(dest)
  return g
}
function env(node,t,a,d,peak=1,sustain=0){
  const g=ctx.createGain()
  g.gain.setValueAtTime(0,t)
  g.gain.linearRampToValueAtTime(peak,t+a)
  g.gain.exponentialRampToValueAtTime(Math.max(.0001,sustain||.0001),t+a+d)
  node.connect(g)
  return g
}
function tone(type,f0,f1,dur,{t=ctx.currentTime,a=.005,peak=.5,pan=0,dest,detune=0}={}){
  const o=ctx.createOscillator();o.type=type;o.detune.value=detune
  o.frequency.setValueAtTime(f0,t)
  if(f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+dur)
  env(o,t,a,dur,peak).connect(out(pan,1,dest))
  o.start(t);o.stop(t+a+dur+.05)
  return o
}
function noise(dur,{t=ctx.currentTime,a=.004,peak=.5,pan=0,type='bandpass',f0=1000,f1=f0,q=1,dest}={}){
  const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true
  const f=ctx.createBiquadFilter();f.type=type;f.Q.value=q
  f.frequency.setValueAtTime(f0,t)
  if(f1!==f0)f.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur)
  s.connect(f)
  env(f,t,a,dur,peak).connect(out(pan,1,dest))
  s.start(t,rand(0,1.5));s.stop(t+a+dur+.05)
  return s
}
// A layered explosion: transient click, chest-thumping sub drop, body roar
// and a crumbling debris tail. size scales length and weight.
function boom(t,pan,size=1){
  noise(.03,{t,peak:1,pan,type:'highpass',f0:1800})
  tone('sine',120,28,.5+.45*size,{t,peak:1.2,pan,a:.002})
  tone('triangle',70,30,.35+.3*size,{t,peak:.7,pan})
  noise(.5+.6*size,{t,peak:.9,pan,type:'lowpass',f0:2400,f1:90})
  noise(.25*size,{t,peak:.45,pan,f0:600,f1:200,q:1.2})
  if(size>.8)for(let k=0;k<Math.round(8*size);k++)noise(.05,{t:t+.12+rand(0,.7*size),peak:rand(.12,.3),pan:pan+rand(-.5,.5),f0:rand(300,1500),q:2})
}
function thump(t,pan,peak=1){tone('sine',150,40,.18,{t,peak,pan,a:.001});noise(.02,{t,peak:peak*.7,pan,type:'highpass',f0:2500})}
function whoosh(t,pan,dur=.3,f0=500,f1=2500,peak=.4){noise(dur,{t,peak,pan,f0,f1,q:1.4,a:dur*.4})}
function crackle(t,pan,dur=.35,peak=.45){
  for(let k=0;k<10;k++)noise(.03,{t:t+rand(0,dur),peak:peak*rand(.4,1),pan:pan+rand(-.2,.2),type:'highpass',f0:rand(2500,6000)})
}

// ---------- spell and game sounds ----------
const spells={
  0(t,p){whoosh(t,p,.25,400,3000,.5);noise(.4,{t,peak:.7,pan:p,type:'lowpass',f0:3000,f1:300});tone('sine',220,60,.22,{t,peak:.6,pan:p})},
  1(t,p){for(let k=0;k<5;k++)tone('sine',rand(1900,3400),rand(1500,2600),.25,{t:t+k*.03,peak:.16,pan:p+(k-2)*.15});noise(.2,{t,peak:.2,pan:p,type:'highpass',f0:5000})},
  2(t,p){noise(.04,{t,peak:1,pan:p,type:'highpass',f0:3000});crackle(t,p,.45,.8);tone('sawtooth',160,50,.4,{t,peak:.45,pan:p});boom(t+.03,p,1.9);tone('sine',74,26,1.45,{t,peak:1.25,pan:0});noise(1.65,{t,peak:.9,pan:p,type:'lowpass',f0:680,f1:45})},
  3(t,p){[392,523,659].forEach((f,k)=>tone('sine',f,f*1.5,.7,{t:t+k*.05,peak:.18,pan:p,a:.08}))},
  4(t,p){whoosh(t,p,.9,200,3500,.6);tone('sawtooth',60,180,.8,{t,peak:.3,pan:p,a:.3})},
  5(t,p){tone('square',1500,420,.07,{t,peak:.18,pan:p});noise(.02,{t,peak:.3,pan:p,type:'highpass',f0:4000})},
  6(t,p){whoosh(t,p,.42,250,3800,.75);crackle(t,p,.6,.6)},
  7(t,p){whoosh(t,p,1.7,4500,650,.6);tone('triangle',1650,800,.8,{t,pan:p,peak:.16})},
  8(t,p){noise(.05,{t,peak:1.2,pan:p,f0:1500,q:.6});boom(t,p,.8);[0,.12,.24].forEach((d,k)=>tone('sine',260/(k+1),110/(k+1),.6,{t:t+d,peak:.5,pan:p}))},
  9(t,p){[440,660,880].forEach((f,k)=>tone('sine',f,f*2,1.2,{t:t+k*.06,peak:.2,pan:p}))},
  10(t,p){noise(.05,{t,peak:1.3,pan:p,type:'highpass',f0:2500});crackle(t,p,.3,1);boom(t+.02,p,1.6);noise(2.2,{t:t+.1,peak:.5,pan:p,type:'lowpass',f0:500,f1:50})},
  11(t,p){whoosh(t,p,.19,6500,350,.85);noise(.45,{t,peak:.55,pan:p-.5,f0:900,f1:6000,q:4});tone('triangle',880,860,.9,{t:t+.05,peak:.18,pan:p});tone('triangle',1320,1300,.7,{t:t+.05,peak:.1,pan:p})},
  12(t,p){boom(t,p,1.8);tone('sine',48,22,1.6,{t,peak:1.3,pan:p});noise(1.8,{t,peak:.8,pan:p,type:'lowpass',f0:700,f1:40});for(let k=0;k<14;k++)noise(.05,{t:t+.15+rand(0,1.2),peak:rand(.15,.35),pan:p+rand(-.6,.6),type:'bandpass',f0:rand(200,900),q:2})},
  13(t,p){growl(t,p,.7);whoosh(t+.2,p,.4,200,1500,.5)},
  14(t,p){noise(.5,{t,peak:.6,pan:p,f0:400,f1:4000,q:1.5});tone('sawtooth',110,55,.8,{t,peak:.3,pan:p});tone('sine',660,1320,.5,{t,peak:.15,pan:p})}
}
function growl(t,pan,dur){
  const o=ctx.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(85,t);o.frequency.linearRampToValueAtTime(120,t+dur)
  const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=700;f.Q.value=6
  const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=28;depth.gain.value=.5
  const g=ctx.createGain();g.gain.value=.5
  lfo.connect(depth);depth.connect(g.gain)
  o.connect(f);f.connect(g)
  env(g,t,.08,dur,.7).connect(out(pan))
  o.start(t);lfo.start(t);o.stop(t+dur+.1);lfo.stop(t+dur+.1)
}
const impacts={
  8(t,p){boom(t,p,1)},
  0(t,p){boom(t,p,.55);crackle(t,p,.2,.4)},
  1(t,p){tone('sine',rand(2200,3000),1800,.15,{t,peak:.12,pan:p})},
  4(t,p){boom(t,p,2.2);tone('sine',40,20,2,{t,peak:1.2,pan:p});noise(2.6,{t:t+.1,peak:.5,pan:p,type:'lowpass',f0:600,f1:40})},
  5(t,p){tone('square',700,200,.05,{t,peak:.12,pan:p})},
  6(t,p){boom(t,p,1.4)},
  7(t,p){crackle(t,p,.7,.35)},
  9(t,p){tone('sine',1300,650,.7,{t,pan:p,peak:.2})},
  10(t,p){boom(t,p,1.4);crackle(t,p,.3,.8)},
  12(t,p){boom(t,p,2);for(let k=0;k<16;k++)noise(.06,{t:t+.1+rand(0,1.2),peak:rand(.2,.45),pan:p+rand(-.7,.7),f0:rand(200,1100),q:2})},
  11(t,p){noise(.05,{t,peak:1,pan:p,type:'highpass',f0:3000});noise(.3,{t,peak:.6,pan:p,f0:3500,f1:600,q:2});thump(t,p,.8)},
  13(t,p){noise(.08,{t,peak:1.2,pan:p,f0:900,q:.5});tone('sine',130,40,.3,{t,peak:1.2,pan:p});boom(t+.02,p,.7);growl(t+.3,p,.5)},
  14(t,p){boom(t,p,2);crackle(t,p,.5,.4);for(let k=0;k<4;k++)tone('sine',rand(1800,3000),1500,.3,{t:t+k*.05,peak:.12,pan:p})}
}
const pan=x=>clamp((x||0)/14,-1,1)

export function cast(i,x){if(ctx&&spells[i])spells[i](ctx.currentTime,pan(x))}
export function impact(i,x,end){if(ctx&&impacts[i]&&(i!==14||end))impacts[i](ctx.currentTime,pan(x))}
export function hit(x,dmg=40,type){
  if(!ctx)return
  const t=ctx.currentTime
  if(t-lastHit<.04)return
  lastHit=t
  const w=clamp(dmg/120,.35,1.4),p=pan(x)
  if(type==='guard')tone('triangle',rand(1200,1600),530,.2,{pan:p,peak:.2})
  if(type==='orc'||type==='troll')tone('sawtooth',100,38,.17,{pan:p,peak:.16})
  tone('sine',rand(170,230),45,.1+.08*w,{t,peak:.55*w,pan:p,a:.001})
  noise(.09,{t,peak:.5*w,pan:p,type:'lowpass',f0:2600,f1:350})
  noise(.015,{t,peak:.35*w,pan:p,type:'highpass',f0:3500})
}
// Comedic death: a quick slide-whistle drop and a pop.
export function kill(x,type){
  if(!ctx)return
  const t=ctx.currentTime,p=pan(x)
  if(type==='bomb')return boom(t,p,1.2)
  if(type==='guard'){thump(t,p);return tone('triangle',890,390,.55,{t,pan:p})}
  if(type==='shaman')return [740,550,370].forEach((f,k)=>tone('sine',f,f*.72,.28,{t:t+k*.09,pan:p}))
  if(type==='bat'||type==='monarch')return tone('sawtooth',type==='bat'?1800:800,130,.43,{t,pan:p,peak:.15})
  if(type==='troll')return growl(t,p,1.2)
  if(type==='boss'){squawk(t,p,1.4);boom(t+.2,p,2.2);return}
  if(type==='orc')return growl(t,p,.43)
  if(type==='archer')return tone('triangle',920,60,.52,{pan:p})
  thump(t,p,.9)
  tone('sine',rand(900,1300),rand(180,260),.4,{t,peak:.25,pan:p,a:.01})
  noise(.05,{t:t+.38,peak:.6,pan:p,f0:2500,q:.7});tone('sine',600,200,.08,{t:t+.38,peak:.4,pan:p})
  coin(t+.25)
}
function coin(t){tone('square',1320,1320,.06,{t,peak:.06});tone('square',1760,1760,.12,{t:t+.06,peak:.06})}
function squawk(t,p,len=.6){
  for(let k=0;k<3;k++){
    const s=t+k*len/3
    tone('sawtooth',rand(650,800),rand(1000,1300),len/4,{t:s,peak:.25,pan:p,a:.01})
    noise(len/4,{t:s,peak:.12,pan:p,f0:1800,q:3})
  }
}
export function boss(type){if(ctx)type==='boss'?squawk(ctx.currentTime,0,1.1):growl(ctx.currentTime,0,1)}
export function hurt(){if(!ctx)return;const t=ctx.currentTime;boom(t,0,.6);noise(.2,{t,peak:.5,f0:400,f1:150,q:3})}
export function pickup(){if(ctx)coin(ctx.currentTime)}
export function punch(){
  if(!ctx)return
  const t=ctx.currentTime
  thump(t,0)
  tone('triangle',350,830,.21,{t,peak:.45})
  tone('sawtooth',620,1240,.18,{t:t+.08,peak:.11})
}
export function beat(fast){
  if(!ctx)return
  const t=ctx.currentTime
  tone('sine',fast?170:105,37,.26,{t,peak:.85})
  if(fast)noise(.09,{t:t+.14,f0:2900,peak:.22})
  else tone('sine',88,40,.22,{t:t+.19,peak:.58})
}
export function waveStart(){
  if(!ctx)return
  const t=ctx.currentTime
  ;[[196,0],[262,.18],[330,.36]].forEach(([f,d])=>{
    tone('sawtooth',f,f,.5,{t:t+d,peak:.12,a:.04});tone('sawtooth',f*1.005,f*1.005,.5,{t:t+d,peak:.08,a:.04})
  })
}
export function waveClear(){
  if(!ctx)return
  const t=ctx.currentTime
  ;[523,659,784,1047].forEach((f,k)=>tone('triangle',f,f,.5,{t:t+k*.1,peak:.16}))
}
export function click(){if(ctx)tone('triangle',900,700,.05,{peak:.1})}

// Held channels (thunder, fusion orb) hum while charging.
export function channel(i){
  if(!ctx)return
  for(const [k,l] of loops)if(k!==i){l.stop();loops.delete(k)}
  if(i==null||loops.has(i))return
  const o=ctx.createOscillator(),o2=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  o.type='sawtooth';o2.type='sine'
  const base=({2:55,12:64,6:85,7:180,9:220,10:70})[i]||110
  for(const [osc,freq] of [[o,base],[o2,base*2]]){
    osc.frequency.setValueAtTime(freq,ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(freq*2.5,ctx.currentTime+2.5)
  }
  f.type='lowpass';f.frequency.value=i===10?900:1400;f.Q.value=4
  g.gain.setValueAtTime(0,ctx.currentTime);g.gain.linearRampToValueAtTime(.16,ctx.currentTime+.3)
  if(i===2)g.gain.linearRampToValueAtTime(.33,ctx.currentTime+2.5)
  o.connect(f);o2.connect(f);f.connect(g);g.connect(out(0))
  o.start();o2.start()
  const timer=setInterval(()=>{

    if(i===10||i===2)crackle(ctx.currentTime,rand(-.3,.3),.1,.2)
  },90)
  loops.set(i,{stop(){clearInterval(timer);g.gain.cancelScheduledValues(ctx.currentTime);g.gain.setTargetAtTime(0,ctx.currentTime,.05);o.stop(ctx.currentTime+.3);o2.stop(ctx.currentTime+.3)}})
}

// Ambient bed: wind through the valley and the odd bird.
export function startAmbient(map=0){
  if(!ctx||ambient)return
  const s=ctx.createBufferSource();s.buffer=noiseBuf;s.loop=true
  const f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=[420,930,1750,320,115][map];f.Q.value=.6
  const g=ctx.createGain();g.gain.value=.08
  const lfo=ctx.createOscillator(),depth=ctx.createGain();lfo.frequency.value=.11;depth.gain.value=.05
  lfo.connect(depth);depth.connect(g.gain)
  s.connect(f);f.connect(g);g.connect(amb)
  s.start();lfo.start()
  const birds=setInterval(()=>{
    if(Math.random()<.55)return
    const t=ctx.currentTime,p=rand(-.9,.9),n=2+Math.floor(rand(0,4)),base=[rand(2600,3800),630,1530,215,78][map]
    if(map===4||map===1){noise(1.3,{t,pan:p,f0:base,f1:base/2,peak:.12,dest:amb});return}
    for(let k=0;k<n;k++)tone('sine',base,base*rand(1.15,1.4),.07,{t:t+k*.11,peak:.035,pan:p,dest:amb})
  },1800)
  ambient={stop(){clearInterval(birds);s.stop();lfo.stop()}}
}
export function stopAmbient(){ambient?.stop();ambient=null}

export function chord(j){
  if(!ctx)return
  const root=[110,196,293,147,73,220][j]
  for(const [n,k] of [1,1.5,2,3].entries()){
    tone(j%2?'sine':'triangle',root*k,root*k*(j===4?.25:1.5),.68,{t:ctx.currentTime+n*.065,peak:.26})
  }
}
