import {
  T, V, TAU, sin, rand, pick, sides, group, halo, shadow, textureCanvas, limitHighlights
} from '../scene/common.js'
import {makeFigure, ironCrown, makeLinen} from './figures.js'
import {flatten} from './road.js'

const variantTint=new T.Color()
const stats = {
  goblin: {lift:1.18, feet:.72, scale:1.09, pace:10.8, bob:.076},
  orc: {lift:1.39, feet:1.13, scale:1.13, pace:4.9, bob:.022},
  archer: {lift:1.04, feet:.68, scale:1.07, pace:7.35, bob:.022},
  boss: {lift:2.31, feet:2.27, scale:1.08, pace:4.4, bob:.04}
}
Object.assign(stats,{
  guard:stats.orc,bomb:stats.goblin,shaman:{...stats.goblin,scale:1.28},
  bat:{...stats.goblin,scale:.88},monarch:{...stats.goblin,scale:2.05},
  troll:{...stats.orc,scale:2.02,feet:2}
})
const gags={guard:'Khiên đâu rồi?',bomb:'Quên tắt ngòi!',bat:'Chóng mặt quá!',shaman:'Thuốc hết hạn!',troll:'Vỡ cả búa!',monarch:'Mất vương miện!'}
const quips = ['Toang!', 'Bay màu!', 'Ối giời ơi!', 'Đi chỗ khác chơi!', 'Á đù!']

function feathers() {
  const map=textureCanvas(128,256,(g,w,h)=>{
    g.fillStyle='#eee8e0';g.fillRect(0,0,w,h)
    for(let y=-64;y<h;y+=2)for(const s of sides){
      g.strokeStyle='rgba(80,71,65,'+rand(.03,.45)+')';g.lineWidth=rand(.5,1.85)
      g.beginPath();g.moveTo(w*.5,y);g.quadraticCurveTo(w*.5+s*26,y+26,w*.5+s*64,y+rand(42,55));g.stroke()
    }
    g.fillStyle='#fcf7eaff';g.fillRect(w*.5-1,0,2,h)
  })
  return new T.MeshStandardMaterial({map,roughness:.62,vertexColors:true,side:T.DoubleSide,shadowSide:T.DoubleSide})
}

// Keep only one posing rig per species. Each pose is copied to the instance
// buffers before reusing the same joints for the next member of the wave.
export function createActors(scene,deathFX,number,groundOffset) {
  const skin=new T.MeshStandardMaterial({vertexColors:true,roughness:.82,side:T.DoubleSide,shadowSide:T.FrontSide})
  const vane=feathers(), linen=makeLinen()
  for(const mat of [skin,vane,ironCrown,linen]) mat.onBeforeCompile=limitHighlights

  const rigs={}, shared=new Map(), white=new T.Color(1,1,1)
  const shade=shadow(new T.Group(),0,0,1,1)
  for(const [kind,spec] of Object.entries(stats)){
    const {model,head,animate}=makeFigure(kind,linen)
    const root=new T.Group(), holder=group(root), pivot=group(holder,0,spec.lift,0)
    pivot.add(model)
    model.position.y=-spec.lift
    const parts=[]
    model.traverse(m=>{
      if(!m.isMesh)return
      // Animated joints are groups. The mesh transforms never change.
      m.updateMatrix()
      m.matrixAutoUpdate=false
      const mat=m.material, geometry=m.geometry
      const material=mat===ironCrown||mat===linen ? mat : geometry.userData.feather ? vane : skin
      const key=geometry.id+':'+material.id
      if(!shared.has(key))shared.set(key,{geometry,material,counts:{},total:0})
      const bin=shared.get(key)
      bin.counts[kind]=(bin.counts[kind]||0)+1
      bin.total++
      parts.push({m,bin,tint:material===mat ? white : mat.color})
    })
    rigs[kind]={spec,root,holder,pivot,animate,head,parts,copies:0}
  }
  const batches=[...shared.values()].sort((a,b)=>b.total-a.total)
  batches.forEach((bin,i)=>bin.cast=i<16)
  const footprints={geometry:shade.geometry,material:shade.material,cast:false}
  batches.push(footprints)
  const warning=halo(scene,0xff6b1b,1)
  warning.visible=false

  // Grow geometrically at spawn time, then reuse the allocated slots on kills
  // and between waves. No geometry or material is owned by a single monster.
  function reserve(bin,count){
    if(!bin.batch||count>bin.batch.instanceMatrix.count){
      if(bin.batch){
        scene.remove(bin.batch)
        bin.batch.dispose()
      }
      const capacity=T.MathUtils.ceilPowerOfTwo(Math.max(4,count,bin.total||0))
      const batch=bin.batch=new T.InstancedMesh(bin.geometry,bin.material,capacity)
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.setColorAt(0,white)
      batch.instanceColor.setUsage(T.DynamicDrawUsage)
      batch.castShadow=bin.cast
      batch.receiveShadow=bin!==footprints
      batch.frustumCulled=false
      scene.add(batch)
    }
    bin.batch.count=0
  }

  const amber=new T.Color(0xff691a),tintColor=new T.Color(), frozen=new T.Color(0x62dfff)
  function pose(e,time,flight=0){
    const {root,holder,pivot,head,spec,animate,parts}=rigs[e.type]
    const t=(e.frozen>0?0:time)+(e.phase||0), wobble=sin(t*spec.pace)
    const bob=(1-Math.abs(wobble))*spec.bob, boss=e.type==='boss'
    const squash=e.flat>0 ? flatten(e.flat) : e.flash>0 ? .11*sin((1-e.flash/.11)*TAU) : 0
    const size=spec.scale*(e.giant?2.15:1)*(e.elite?1.13:1)
    animate(t,1,e.ward)
    holder.scale.set(size*(1+.52*squash),size*(1-squash),size*(1+.38*squash))
    root.rotation.y=-Math.atan2(e.x,-e.z)
    if(flight&&!e.flat){
      pivot.rotation.set(e.spin*flight*TAU*(e.type==='guard'?2.5:1.19),e.type==='bat'?flight*TAU*4:0,flight*TAU*e.spin)
      pivot.scale.setScalar(e.type==='shaman'?1-.92*flight:e.type==='bomb'?1+flight**5:1+.14*flight)
      root.position.set(e.x,.12+(boss?4.2:3.25)*(2.72*flight-1.86*flight*flight),e.z)
    }else{
      const roll=e.grabbed?.32*sin(9*t):e.roll||0
      const recoil=e.recoil||0
      pivot.rotation.set(-recoil*.55,0,roll+(e.stun>0?.23*sin(12*t):0))
      pivot.scale.setScalar(1)
      const ground=groundOffset(e.x,e.z)
      root.position.set(e.x+wobble*(e.type==='goblin'?.102:.053),ground+bob+.043+(e.altitude||0)+(e.lift||0)+(e.recoil||0)*(e.type==='boss'?.1:.35),e.z)
      const r=spec.feet*(1-.45*bob), batch=footprints.batch
      shade.position.set(e.x,ground+.058,e.z)
      shade.scale.set(r*3.2,r*1.88,1)
      shade.updateMatrix()
      batch.setMatrixAt(batch.count++,shade.matrix)
    }
    root.updateMatrixWorld(true)
    if(e.boss&&!flight&&e.special<1.5){
      warning.visible=true
      warning.position.set(0,-.08,1.1).applyMatrix4(head.matrixWorld)
      warning.scale.setScalar(1.1+.41*sin(time*19)+(1.5-e.special)*.9)
    }
    for(const {m,bin,tint} of parts){
      const batch=bin.batch
      batch.setMatrixAt(batch.count,m.matrixWorld)
      let color=tint
      if(e.flash>0)color=tintColor.copy(tint).multiplyScalar(1+e.flash*5).addScalar(10*e.flash)
      else if(e.slow>0)color=tintColor.copy(tint).lerp(frozen,.51)
      else if(e.elite||e.rage)color=tintColor.copy(tint).lerp(amber,.21)
      else if(e.variant)color=tintColor.copy(tint).lerp(variantTint.set(e.color),.46)
      batch.setColorAt(batch.count++,color)
    }
  }

  const flying=[], pool=[],allRigs=Object.values(rigs),deathPoint=V()
  function kill({type,x,z,phase,flat,giant}){
    // The combat object can be recycled immediately without moving a corpse.
    const e=pool.pop()||{}
    Object.assign(e,{type,x,z,phase,flat,giant,age:.001,spin:pick(sides),drift:rand(-1.56,1.56)})
    flying.push(e)
  }
  function clear(){
    while(flying.length)pool.push(flying.pop())
    warning.visible=false
    for(const bin of batches)if(bin.batch)bin.batch.visible=false
  }
  function update(enemies,dt,time){
    warning.visible=false
    for(const rig of allRigs)rig.copies=0
    for(const e of enemies)rigs[e.type].copies++
    for(const e of flying)rigs[e.type].copies++
    for(const bin of batches){
      let count=0
      if(bin===footprints)count=enemies.length+flying.length
      else for(const kind in bin.counts)count+=bin.counts[kind]*rigs[kind].copies
      reserve(bin,count)
    }
    for(const e of enemies)pose(e,time)
    for(let i=flying.length-1;i>=0;i--){
      const e=flying[i], u=(e.age+=dt)/.76
      if(e.flat)e.flat=Math.max(.3,e.flat-dt)
      else e.x+=e.drift*dt
      if(u<1){pose(e,time,u);continue}
      const s=stats[e.type], boss=e.type==='boss'
      const v=deathPoint.set(e.x,e.flat?.2:.12+(boss?4.2:3.25)*.86+s.lift*s.scale,e.z)
      deathFX(v,boss?55:25,e.type)
      number(v.x,v.y,v.z,gags[e.type]||pick(quips),'#fff2bf',true)
      flying.splice(i,1)
      if(pool.length<32)pool.push(e)
    }
    for(const {batch} of batches){
      batch.visible=batch.count>0
      if(batch.visible)batch.instanceMatrix.needsUpdate=batch.instanceColor.needsUpdate=true
    }
  }
  return {update,kill,clear,get dying(){return flying.length>0}}
}
