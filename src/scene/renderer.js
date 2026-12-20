import {horizon} from '../spells/horizon.js'
import {qualityScaler,displaySettings} from './quality.js'
import {terrain} from './terrain.js'
import {mapOf} from '../state/maps.js'
import {createSiege} from './batches.js'
import {T,V,clamp,sin,cos} from './common.js'
import {createLights} from './lights.js'
import {createPipeline} from './pipeline.js'
import {createValley} from './valley.js'
import {createActors} from '../enemies/models.js'
import {gate,spawn,bend,widthAt} from '../enemies/road.js'
import {createHands} from '../player/hands.js'
import {createVFX} from '../spells/vfx.js'
import {createRunes} from '../spells/runes.js'
import {duskGrade} from '../spells/rune-stack.js'
import {spells} from '../spells/magic.js'

export function createRenderer(canvas,g,number){
  const {sun,renderer,scene,camera,handsScene,handCamera,height}=createLights(canvas)
  const pipeline=createPipeline(renderer,scene,camera,handsScene,handCamera)
  const {land,sky,skyNoise,sway,crater}=createValley(renderer,scene,handsScene,height)
  const changeMap=terrain(scene,land)
  const runes=createRunes(scene,crater)
  const hands=createHands({camera,handCamera,skyNoise,seals:runes.seals})
  const effects=createVFX(scene,camera,crater)
  const dusk=duskGrade()
  const siege=createSiege(scene)
  const actors=createActors(scene,effects.deathFX,number,crater.groundOffset)
  const quality=qualityScaler(),drawHole=horizon(scene,camera)
  let w,h,step=0,baseFov=50

  renderer.shadowMap.autoUpdate=false
  let shadowFrame=0
  const bodies=[],tint=new T.Color()
  function resize(){
    g.detail=[1,.75,.54,.4,.28][step]
    renderer.shadowMap.enabled=step===0
    sun.castShadow=step===0
    renderer.shadowMap.needsUpdate=step===0
    w=Math.max(1,innerWidth);h=Math.max(1,innerHeight)
    const aspect=w/h
    const {ratio,aa}=displaySettings(g.resolution,g.aa,step,devicePixelRatio)
    g.showAA(aa)
    pipeline.quality(step,aa)
    const limit=renderer.capabilities.maxTextureSize
    renderer.setDrawingBufferSize(w,h,Math.min(ratio,limit/w,limit/h))
    camera.aspect=handCamera.aspect=aspect
    camera.fov=baseFov=50+clamp((1.37-aspect)*27,0,24)
    camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()
    pipeline.resize()
  }
  window.addEventListener('resize',resize)
  resize()
  const point=V(),ray=new T.Raycaster(),ndc=new T.Vector2()
  function project(x,y,z){
    const p=point.set(x,y,z).project(camera)
    return [(p.x+1)*w*.5,(1-p.y)*h*.5,p.z]
  }
  function ground(x,y,mode){
    ray.setFromCamera(ndc.set(2*x/w-1,1-2*y/h),camera)
    const {origin,direction}=ray.ray
    if(mode){
      const d=clamp(origin.y*direction.z/Math.min(direction.y,-.001),gate,spawn)
      const u=origin.x-d*direction.x/direction.z
      return {x:clamp(u,bend(d)-widthAt(d)-6,bend(d)+widthAt(d)+6),z:-d}
    }
    // Check the closest actor before the dirt, so aiming at a face works too.
    let closest=Infinity,result
    for(const e of g.enemies){
      if(e.captured)continue
      const t=(e.z-origin.z)/direction.z
      if(t<=0||t>=closest)continue
      ray.ray.at(t,point)
      if(Math.abs(point.x-e.x)<e.size*.79&&point.y>=0&&point.y<=2.21*e.size+(e.altitude||0)){
        closest=t;result={x:e.x,z:e.z}
      }
    }
    if(result)return result
    const d=clamp(origin.y*direction.z/Math.min(direction.y,-.001),gate,spawn)
    const u=origin.x-d*direction.x/direction.z
    return {x:clamp(u,bend(d)-widthAt(d),bend(d)+widthAt(d)),z:-d}
  }
  const weather={
    blood:[0xb12c48,.85,0x391727,.026],
    rain:[0xffdf95,4.8,0xffdfa1,.016],
    fog:[0xceddec,2,0xd5e4ee,.034],
    giant:[0xffae75,3,0xecc6a6,.017],
    storm:[0x6985ad,1.3,0x647991,.022]
  }
  let previous
  function prepare(dt,time,sign){
    const m=mapOf(g.map)
    const climate=g.map+':'+(g.sand>0)+':'+g.event+':'+g.day+':'+g.rain
    if(previous!==climate){
      previous=climate
      changeMap(g.map)
      const [color,power,mist,density]=weather[g.event]||[m.light,m.power,m.mist,m.density]
      sky.material.uniforms.tint.value.setHex(color)
      sun.color.setHex(g.event||g.map?color:0xffe6bb)
      sun.intensity=power
      scene.fog.color.setHex(mist)
      scene.fog.density=density+(g.sand>0?.027:0)+(g.rain?.005:0)
      tint.setHex([0xffe4cc,0xffffff,0xff9963,0x596da2][g.day??1])
      sky.material.uniforms.tint.value.multiply(tint)
      scene.fog.color.multiply(tint)
      sun.color.multiply(tint)
      sun.intensity*=(g.rain?.68:1)*(g.day===3?.38:1)
      scene.children.find(m=>m.isHemisphereLight).intensity=g.day===3?.45:1.12
    }
    if(!document.hidden&&time>=2&&(g.mode==='play'||g.mode==='menu')){
      const next=quality(g.frameMs)
      if(next!==step){step=next;resize()}
    }
    if(step===0&&shadowFrame++%3===0)renderer.shadowMap.needsUpdate=true
    const k=g.kick,t=g.shakeTime
    const x=.7*sin(41*t)+.3*cos(67*t),y=.74*cos(37*t)+.26*sin(59*t)
    camera.rotation.set(-.178+.009*k*y,.006*k*x,.003*k*sin(t*28),'YXZ')
    camera.position.set(.046*k*x,height+.068*k*y,0)
    const fov=baseFov-(g.zoom||0)*13-Math.min(2,g.punch||0)*g.shakeLevel*.52
    if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld(true)
    sky.material.uniforms.wind.value=time*.00052
    sway.value=time
    const i=g.active
    const progress=g.mode==='play'?1-g.cool[i]/(spells[i].cd*(1-.08*g.p.haste)):.5
    const focus=g.mode==='place'?g.placeFill:g.loot?.reduce((v,p)=>Math.max(v,p.hold/.22),0)
    hands.update(dt,time,sign,i,progress,g.channel,g.fury>0,focus,g.detail)
  }
  function launch(i,sign){
    const v=hands.muzzle(i,sign)
    runes.launch(i,v,sign?.charge)
    hands.cast(i,sign)
    effects.launch(i,v)
    return v
  }
  function draw(enemies,dt,time){
    siege(g,time)
    bodies.length=0
    for(const e of enemies)if(!e.machine&&!e.captured&&!e.dummy)bodies.push(e)
    if(g.climber)bodies.push(g.climber)
    actors.update(bodies,dt,time)
    effects.update(g,dt,time)
    runes.update(g,time,dt,hands.muzzle)
    drawHole(g,time)
    pipeline.render(hands.vortex,g.map===1?time:-1,g.shots,time,dusk(g.day),g.resolution==='low'?null:g.hole)
  }
  return {
    resize,
    dispose(){
      window.removeEventListener('resize',resize)
      const owned=new Set()
      for(const root of [scene,handsScene])root.traverse(o=>{
        if(o.isInstancedMesh)o.dispose()
        if(o.geometry)owned.add(o.geometry)
        if(o.material)for(const m of [].concat(o.material)){
          owned.add(m)
          for(const v of Object.values(m))if(v?.isTexture)owned.add(v)
          for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)owned.add(u.value)
        }
      })
      for(const resource of owned)resource.dispose()
      crater.dispose();runes.dispose();sun.shadow.dispose();pipeline.dispose();renderer.dispose()
    },
    snapshot(ctx){ctx.drawImage(canvas,0,0,320,180)},cue:i=>hands.cast(i),webgl:true,prepare,draw,project,ground,launch,shove(){hands.cast(25)},
    scorch:effects.scorch,arc:effects.arc,impact(e){runes.flash(e);return effects.impact(e)},kill(e){if(e.dummy)return effects.impact({i:5,x:e.x,y:1,z:e.z});if(e.machine)effects.impact({i:6,x:e.x,y:1,z:e.z,radius:4});else actors.kill(e)},
    clear(){effects.clear();actors.clear();hands.clear();runes.clear()}
  }
}
