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
import {spells} from '../spells/magic.js'

export function createRenderer(canvas,g,number){
  const {sun,renderer,scene,camera,handsScene,handCamera,height}=createLights(canvas)
  const pipeline=createPipeline(renderer,scene,camera,handsScene,handCamera)
  const {land,sky,skyNoise,sway,crater}=createValley(renderer,scene,handsScene,height)
  const changeMap=terrain(scene,land)
  const hands=createHands({camera,handCamera,skyNoise})
  const effects=createVFX(scene,camera,crater)
  const runes=createRunes(scene,crater)
  const siege=createSiege(scene)
  const actors=createActors(scene,effects.deathFX,number,crater.groundOffset)
  let w,h,step=0,elapsed=0,frames=0,stable=0,baseFov=50

  function resize(){
    w=innerWidth;h=innerHeight
    const aspect=w/h
    const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(2073600/(w*h)))
    renderer.setPixelRatio(ratio*[1,.91,.82,.74,.64][step])
    renderer.setSize(w,h,false)
    camera.aspect=handCamera.aspect=aspect
    camera.fov=baseFov=50+clamp((1.37-aspect)*27,0,24)
    camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()
    pipeline.resize()
  }
  // Keep text at native resolution, adapting only the render targets.
  function measure(dt,time){
    if(document.hidden||time<2||dt<=0||dt>.25)return
    elapsed+=dt;frames++
    if(elapsed<2.5)return
    const fps=frames/elapsed
    stable=fps>59?stable+1:0
    if(fps<53&&step<4){step++;resize()}
    else if(stable>=5&&step>0){step--;stable=0;resize()}
    elapsed=frames=0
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
      const tint=new T.Color([0xffe4cc,0xffffff,0xff9963,0x596da2][g.day??1])
      sky.material.uniforms.tint.value.multiply(tint)
      scene.fog.color.multiply(tint)
      sun.color.multiply(tint)
      sun.intensity*=(g.rain?.68:1)*(g.day===3?.38:1)
      scene.children.find(m=>m.isHemisphereLight).intensity=g.day===3?.45:1.12
    }
    measure(dt,time)
    const shake=g.shake*.012
    // Fast jitter plus a slow heavy sway, and a forward FOV kick on impacts.
    const heavy=Math.min(1,g.shake/30)
    camera.rotation.set(-.178+shake*.11*sin(time*91)+heavy*.03*sin(time*23),shake*.06*cos(time*103),.045*shake*sin(time*87),'YXZ')
    camera.position.set(shake*.5*sin(time*79),height+shake*.65*cos(time*85)-heavy*.15,0)
    const fov=baseFov-(g.zoom||0)*13-(g.punch||0)*3.2
    if(Math.abs(camera.fov-fov)>.01){camera.fov=fov;camera.updateProjectionMatrix()}
    camera.updateMatrixWorld(true)
    sky.material.uniforms.wind.value=time*.00052
    sway.value=time
    const i=g.active
    const progress=g.mode==='play'?1-g.cool[i]/(spells[i].cd*(1-.08*g.p.haste)):.5
    const focus=g.mode==='place'?g.placeFill:g.loot?.reduce((v,p)=>Math.max(v,p.hold/.22),0)
    hands.update(dt,time,sign,i,progress,g.channel,g.fury>0,focus)
  }
  function launch(i,sign){
    const v=hands.muzzle(i,sign)
    hands.cast(i,sign)
    effects.launch(i,v)
    return v
  }
  function draw(enemies,dt,time){
    siege(g,time)
    const bodies=enemies.filter(e=>!e.machine)
    if(g.climber)bodies.push(g.climber)
    actors.update(bodies,dt,time)
    effects.update(g,dt,time)
    runes.update(g,time,dt)
    pipeline.render(hands.vortex,g.map===1?time:-1)
  }
  return {
    snapshot(ctx){ctx.drawImage(canvas,0,0,320,180)},cue:i=>hands.cast(i),webgl:true,prepare,draw,project,ground,launch,shove(){hands.cast(21)},
    arc:effects.arc,impact(e){runes.flash(e);return effects.impact(e)},kill(e){if(e.machine)effects.impact({i:6,x:e.x,y:1,z:e.z,radius:4});else actors.kill(e)},
    clear(){effects.clear();actors.clear();hands.clear();runes.clear()}
  }
}
