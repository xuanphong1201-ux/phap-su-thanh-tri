import {runeCount} from '../spells/rune-stack.js'

const profiles={21:'abyss',2:'pylon',4:'meteor',6:'flame',7:'ice',9:'choir',10:'lightning',11:'blade',12:'gravity',14:'fusion'}
export const chargeProfile=i=>profiles[i]??null

// A fixed graph per hold. Even the intermittent sparks and bells reuse voices.
export function chargeSound(ctx,bus,buffer,channel){
  const kind=chargeProfile(channel.i)
  const nodes=[],sources=[],layers=[]
  function own(node){nodes.push(node);return node}
  function gain(dest,value=0){
    const node=own(ctx.createGain())
    node.gain.value=value
    node.connect(dest)
    return node
  }
  function filter(dest,type,hz,Q){
    const f=own(ctx.createBiquadFilter())
    f.type=type;f.frequency.value=hz;f.Q.value=Q;f.connect(dest)
    return f
  }
  const master=gain(bus),bed=filter(master,'lowpass',1100,.6)
  function voice(type,hz,dest=bed,Q=1){
    const amp=gain(dest),noise=type==='noise'
    const src=own(noise?ctx.createBufferSource():ctx.createOscillator())
    let pitch
    if(noise){
      src.buffer=buffer;src.loop=true
      const f=filter(amp,'bandpass',hz,Q)
      pitch=f.frequency
      src.connect(f)
      src.start(0,Math.random()*buffer.duration)
    }else{
      src.type=type
      pitch=src.frequency;pitch.value=hz
      src.connect(amp);src.start()
    }
    sources.push(src)
    return {pitch,volume:amp.gain}
  }
  function layer(type,hz,rise,level,at=0,bend=0,dest=bed,Q=1){
    layers.push({...voice(type,hz,dest,Q),hz,rise,level,at,bend})
  }
  const fusion=kind==='fusion',gravity=kind==='gravity'
  const fire=fusion||kind==='meteor'||kind==='flame'
  const electric=kind==='lightning'||kind==='pylon'
  const ice=fusion||kind==='ice'
  function swirl(){
    if(!fusion||!ctx.createStereoPanner)return bed
    const pan=own(ctx.createStereoPanner());pan.connect(bed)
    return pan
  }
  const warm=swirl(),cold=swirl()
  if(fire){
    const meteor=kind==='meteor'
    layer('noise',meteor?140:320,650,.68,0,65,warm,.65)
    layer('triangle',meteor?42:103,meteor?22:154,.17,0,3,warm)
    layer('noise',850,1450,.21,.33,170,warm)
    layer('sine',meteor?32:206,meteor?12:308,.1,.66,2,warm)
  }
  if(electric){
    const base=kind==='pylon'?50:93
    layer('sawtooth',base,base,.13)
    layer('sine',base*2,base*2,.16)
    layer('noise',1250,3200,.17)
    layer('square',base*2+2,base*2,.05,.33)
    layer('sawtooth',base*4,base*4,.04,.66,7)
  }
  if(ice){
    layer('noise',520,880,.52,0,110,cold,3)
    layer('sine',460,240,.055,0,14,cold)
    layer('sine',1381,720,.034,.33,3,cold)
    layer('sine',1390,720,.03,.66,-3,cold)
  }
  if(kind==='abyss'){
    layer('sine',29,29,.52,0,3)
    layer('triangle',58,58,.16,0,7)
    layer('noise',115,840,.46,0,95)
  }
  if(gravity){
    layer('sine',38,9,.34,0,6)
    layer('triangle',76,18,.12,0,12)
    layer('sine',57,14,.12,.33,-8)
    layer('noise',135,310,.48,.66,95)
  }
  if(kind==='choir'){
    for(const hz of [220,221.4,330,439,441,554,660]){
      layer('sine',hz,0,.077,hz>550?.66:hz>400?.33:0,hz*.005)
    }
  }
  if(kind==='blade'){
    layer('noise',730,2400,.18)
    layer('triangle',312,160,.1)
    layer('sine',844,432,.06,.33)
    layer('sine',1320,677,.04,.66)
  }
  const spark=fire||electric?voice('noise',900,warm):null
  const bell=ice||kind==='choir'?voice('sine',1320,cold):null
  const tick=voice('sine',880,master),ring=voice('sine',880,master)
  function strike(v,hz,peak,duration){
    const t=ctx.currentTime
    v.pitch.setValueAtTime(hz,t)
    v.volume.cancelScheduledValues(t)
    v.volume.setValueAtTime(.0001,t)
    v.volume.linearRampToValueAtTime(peak,t+.003)
    v.volume.exponentialRampToValueAtTime(.0001,t+duration)
  }
  const start=ctx.currentTime
  let phase=0,last=start,nextSpark=0,nextBell=0,count=0,full=false
  function update(q,detail){
    const t=ctx.currentTime,age=t-start
    phase+=(t-last)*(gravity?6+13*q:9+25*q)
    last=t
    const pulse=(1+Math.sin(phase))*.5
    const bend=Math.sin(age*(gravity?4:5.5))
    master.gain.setTargetAtTime((fusion?.23:.32)*(.54+.46*q),t,.022)
    bed.frequency.setTargetAtTime(1100+5400*q,t,.035)
    if(warm!==bed){
      const pan=.8*Math.sin(phase*.22)
      warm.pan.setTargetAtTime(pan,t,.03)
      cold.pan.setTargetAtTime(-pan,t,.03)
    }
    for(const v of layers){
      v.pitch.setTargetAtTime(v.hz+q*v.rise+v.bend*bend,t,.025)
      const depth=gravity?.65:.24
      v.volume.setTargetAtTime(q>=v.at?v.level*(1-depth+depth*pulse):0,t,.025)
    }
    if(spark&&t>=nextSpark){
      const hz=(electric?2200:800)*(1+Math.random())
      strike(spark,hz,electric?.52:.37,electric?.065:.04)
      spark.pitch.exponentialRampToValueAtTime(hz*.21,t+.033)
      nextSpark=t+(.07+.28*Math.random())/(1+2*q)
    }
    if(bell&&t>=nextBell){
      const note=[1,1.25,1.5,2][Math.floor(Math.random()*4)]
      strike(bell,(ice?1318:880)*note,.105,.45)
      nextBell=t+(.46+.38*Math.random())/(1+3*q)
    }
    const n=runeCount(q,detail)
    if(n>count){
      strike(tick,660*2**((n-1)/4),.14,.145)
      count=n
    }
    if(q>=1&&!full){
      full=true
      const hz=gravity?330:ice?1318:electric?988:kind==='choir'?880:660
      strike(ring,hz,.27,.83)
      strike(tick,hz*1.5,.16,.54)
    }
  }
  function stop(){
    const t=ctx.currentTime
    master.gain.setTargetAtTime(0,t,.014)
    sources[0].onended=()=>{for(const node of nodes)node.disconnect()}
    for(const src of sources)src.stop(t+.1)
  }
  return {channel,update,stop}
}
