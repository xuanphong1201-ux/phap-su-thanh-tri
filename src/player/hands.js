import {bloomCore,T,V,PI,sin,cos,clamp,mix,approach,group,mesh,add,halo,ball,pebble,poseDummy} from '../scene/common.js'
import {spells} from '../spells/book.js'
import {makeHand} from './rig.js'
import {poseGesture} from './pose.js'
import {createSigils} from './sigils.js'

const openFan=[.215,.06,-.116,-.34], iceFan=[.247,-.235,-.06,-.15], closedFan=[.035,.01,-.02,-.07];

export function createHands({camera,handCamera,skyNoise,seals}){
  const left=makeHand(handCamera,-1),right=makeHand(handCamera,1);
  const flames=[left,right].map(r=>halo(r.focus,0xff5919,.42))
  const sigils=createSigils(handCamera,seals);
  const orb=group(handCamera);
  const spellLight=new T.PointLight(spells[0].light,.006,.45,2);
  handCamera.add(spellLight);

  const lightMat=new T.MeshStandardMaterial({color:0,emissive:spells[0].light,emissiveIntensity:4.35});
  const coreMat=new T.MeshStandardMaterial({color:0,emissive:spells[0].core,emissiveIntensity:6.8});
  const glow=halo(orb,spells[0].light,7.7,0,0,.4);
  const plasma=new T.MeshPhysicalMaterial({color:0x100601,roughness:.27,clearcoat:.72,emissive:spells[0].light,emissiveIntensity:3.4});
  const flow={value:0};
  plasma.onBeforeCompile=shader=>{
    shader.uniforms.flow=flow;
    shader.uniforms.cloudMap={value:skyNoise};
    shader.vertexShader='varying vec3 vLocal;uniform float flow;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vLocal=position;
      vec3 transformed=position*(1.+.086*sin(6.*position.y+flow)*sin(7.*position.x+flow*.83));
      transformed.y+=pow(max(.0,position.y),3.)*(.28+.18*cos(flow*1.2));`);
    shader.fragmentShader='varying vec3 vLocal; uniform float flow; uniform sampler2D cloudMap;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec2 u=vLocal.xy*.026-.004*vec2(sin(flow*.13),flow);
      float n=texture2D(cloudMap,u).r+.52*texture2D(cloudMap,u*2.2+vec2(.018*flow,0.)).r;
      float intensity=clamp(n*.63+.92*vLocal.z-.37*vLocal.y,0.,1.55);
      totalEmissiveRadiance*=intensity*intensity;
      totalEmissiveRadiance+=vec3(.96,.77,.51)*smoothstep(.7,1.45,intensity)*2.4;`);
  };
  for(const m of [lightMat,coreMat,plasma])bloomCore(m)
  const ember=ball(orb,plasma,0,0,0,.74,.81,.74);
  const filaments=[];
  for(let i=0;i<3;i++){
    const points=[];
    for(let j=0;j<26;j++){
      const a=j*.182+i,r=1.04+.24*sin(j*.11+i);
      points.push(V(r*cos(a),r*sin(a),.38*sin(a*1.8+i)));
    }
    const filament=mesh(orb,new T.TubeGeometry(new T.CatmullRomCurve3(points),36,.012,5),i?lightMat:coreMat);
    filaments.push(filament);
  }
  const sparks=add(orb,new T.InstancedMesh(pebble,lightMat,34));
  sparks.frustumCulled=false;
  sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const rigs=[left,right], down=V(0,-1,0), shoulder=V(), target=V(), other=V();
  let seal=0,charge=0,recoil=0,castingSide=1,first=true;
  let action=null;

  function pose(rig,sample,keyboard,active,time,dt,motion){
    const {root,wrist,forearm,fingers,thumb,thumbTip,focus,s}=rig;
    const {aspect,fov}=handCamera;
    const height=2*Math.tan(fov*PI/360)*1.08, width=aspect*height;
    const size=clamp(aspect/1.64,.456,.855);
    const key=sample&&motion?.stage?null:poseGesture(motion,s);
    if(key)sample=null;
    const helper=!keyboard || active<0 || active===2 || active>=5 || (s<0 && active!==4);
    const kick=castingSide===s||!castingSide ? recoil : 0;
    const bob=sin(time*2.87+s*.78)*.006;
    let scale=size;
    let rx=mix(helper ? .115 : active===3 ? .36 : .143,-.03,seal);
    let ry=s*mix(helper ? .30 : active===3 ? .62 : .27,1.06,seal);
    let rz=s*mix(helper ? .38 : active===3 ? .42 : .43,.32,seal)+.018*sin(time*2+s);

    if(sample){
      // Match the palm centre and apparent size in the hand camera's own lens.
      target.set((sample.x-.5)*width,(.5-sample.y)*height,-1.08);
      scale=clamp(sample.span*height/.19,size*.53,size*1.17);
      rx=sample.pitch;ry=s*sample.yaw;rz=sample.roll;
    }else if(key){
      target.set((key.x-.5)*width,(.5-key.y)*height+bob,-1.08);
      rx=key.pitch;ry=key.yaw;rz=key.roll;
      if(motion.i===10)target.x+=.004*sin(76*time)*motion.charge||0;
    }else if(!keyboard){
      target.set(s*width*.332,-height*.448+bob,-1.08);
      scale*=.86;
    }else{
      target.set(s*mix(width*(.318+.004*sin(1.5*time+s)),.171*size,seal),
        mix(-.199+(helper ? -.009 : 0)+bob+kick*.072,-.244+.008*sin(time*1.95),seal),
        -1.08+kick*.055+.007*sin(time*2.44+s));
    }
    // Catch up during a sweep without amplifying small resting movements.
    const speed=sample?24+48*clamp(root.position.distanceTo(target)/height*7):key?39:24;
    root.position.lerp(target,1-Math.exp(-speed*dt));
    root.scale.setScalar(approach(root.scale.x,scale,14,dt));
    root.rotation.order='ZXY';
    root.rotation.x=approach(root.rotation.x,rx-kick*(keyboard&&!key ? .38 : .1),key?30:16,dt);
    root.rotation.y=approach(root.rotation.y,ry,key?30:16,dt);
    root.rotation.z=approach(root.rotation.z,rz,key?30:16,dt);

    const curls=key?.curls||sample?.curls;
    const open=curls?curls[2]<.1&&curls[4]<.1:helper||active===4;
    const spread=open ? openFan : active===1 ? iceFan : closedFan;
    const pinch=sample?.pinched?1:key?.pinch?key.finger:0;
    const rate=key?(motion.i===5?60:31):16;
    fingers.forEach(({base,tip},i)=>{
      const extended=open || active===0&&i===0 || active===1&&i>0;
      const relaxed=.079+.043*i+.042*sin(time*2.1+i);
      const curl=curls ? curls[i+1] : helper ? relaxed : extended ? .015 : 1;
      const fan=sample ? mix(s*sample.fan[i],0,clamp(curl*1.7)) : key&&motion.i===14?[ -.19,.19,0,0 ][i]:key&&motion.i===7?0:spread[i];
      // Rotate the flexion plane toward the thumb so the pads actually meet.
      const touch=pinch===i+1;
      base.rotation.order='ZXY';
      base.rotation.x=approach(base.rotation.x,touch?(i?-1:-.76):-.045-.99*curl,rate,dt);
      base.rotation.y=approach(base.rotation.y,touch?(i?.74:.52):0,rate,dt);
      base.rotation.z=approach(base.rotation.z,touch?(i?.05:.1):fan,rate,dt);
      tip.rotation.x=approach(tip.rotation.x,touch?(i?-1.82:-1.96):-.061-1.78*curl,rate,dt);
    });
    const fold=curls ? curls[0] : open ? 0 : active===3 ? 1 : .53;
    thumb.rotation.order='ZXY';
    thumbTip.rotation.order='ZXY';
    thumb.rotation.z=approach(thumb.rotation.z,pinch?(pinch===2?.3:.55):mix(1.08,.64,fold),rate,dt);
    thumb.rotation.x=approach(thumb.rotation.x,pinch?-.48:mix(-.52,-.92,fold),rate,dt);
    thumbTip.rotation.x=approach(thumbTip.rotation.x,pinch?-.4:mix(-.26,-.89,fold),rate,dt);
    thumbTip.rotation.z=approach(thumbTip.rotation.z,pinch?-.55:mix(-.39,-.72,fold),rate,dt);
    focus.position.set(0,.025,.085);
    if(!sample&&(pinch||key?.pointing)&&motion.cursor){
      // Align the moving contact with the stroke instead of covering the cursor
      // with the palm. Account for the finger's depth in the hand lens.
      const p=fingers[pinch?pinch-1:0].end.getWorldPosition(other);
      const follow=1-Math.exp(-72*dt);
      root.position.x+=follow*((motion.cursor.x/innerWidth-.5)*width*(-p.z/1.08)-p.x);
      root.position.y+=follow*((.5-motion.cursor.y/innerHeight)*height*(-p.z/1.08)-p.y);
    }
    // Point the loose sleeve towards its shoulder even when hands cross.
    shoulder.set(s*.32*width,-.89*height,-.66);
    wrist.worldToLocal(shoulder).sub(forearm.position).normalize();
    forearm.quaternion.setFromUnitVectors(down,shoulder);
  }

  function source(i,sign,point){
    const hand=sign?.side===-1?left:right;
    if(i===14&&!sign?.side){
      return left.fingers[0].end.getWorldPosition(point).lerp(right.fingers[0].end.getWorldPosition(other),.5)
    }
    if(i===0||i===1||i===5||i===11||i===14){
      hand.fingers[i===5&&sign?.finger===2?1:0].end.getWorldPosition(point);
      if(i===1||i===14)point.lerp(hand.fingers[1].end.getWorldPosition(other),.5);
    }else if(i===4||i===8){
      left.focus.getWorldPosition(point).lerp(right.focus.getWorldPosition(other),.5);
    }else hand.focus.getWorldPosition(point);
    return point;
  }

  // Keep the projectile on precisely the same pixel in the two camera lenses.
  const muzzlePoint=V()
  function muzzle(i,sign){
    const p=source(i,sign,muzzlePoint).project(handCamera);
    p.z=.5;
    return p.unproject(camera).sub(camera.position).normalize().multiplyScalar(1.72).add(camera.position);
  }

  function cast(i,sign){
    castingSide=i===2||i===4||i===8||i>=15&&i<=20?0:sign?.side||1;
    action=i===2||i>=5?{i,age:0,side:castingSide,finger:sign?.finger}:null;
    recoil=i===5?.13:1;
    charge=0;
  }

  function update(dt,time,sign,active=0,progress=0,channel=null,fury=false,focus=0,detail=1){
    for(const flame of flames){flame.visible=fury;flame.scale.setScalar(.42+.07*sin(time*12))}
    if(first){dt=1;first=false}
    if(channel)action=null;
    const motion=channel||action;
    seal=approach(seal,!sign&&!motion&&active===4?1:0,8.7,dt);
    recoil=approach(recoil,0,6.4,dt);
    for(const rig of rigs){
      pose(rig,sign?.hands.find(h=>h.side===rig.s),!sign,active,time,dt,motion);
    }
    handCamera.updateMatrixWorld(true);
    if(action&&(action.age+=dt)>.85)action=null;
    const hand=(motion?.side??sign?.side)===-1?left:right;
    sigils.update(channel,hand,time,detail,hand===left?right:left);
    const i=motion?.i??sign?.combo?.i??sign?.id??active;
    if(focus>0&&!motion){
      orb.visible=false
      spellLight.color.setHex(0x5cffcf)
      hand.fingers[0].end.getWorldPosition(spellLight.position)
      spellLight.intensity=.02+.14*focus
      return
    }
    orb.visible=i>=0&&i!==2&&(i<5||i===14&&!!channel);
    if(!orb.visible){
      charge=0;
      spellLight.intensity=0;
      if(i>=21){
        spellLight.color.setHex([0x6bffec,0xff5722,0xffdf66,0x66ffcf][i-21])
        hand.focus.getWorldPosition(spellLight.position)
        spellLight.intensity=.12*Math.sin(Math.PI*Math.min(1,motion.age/.55))
        return
      }
      if(motion||sign?.combo?.i){
        spellLight.color.setHex(spells[i].light);
        hand.focus.getWorldPosition(spellLight.position);
        const charging=channel&&(channel.i===10||spells[channel.i].charge)
        spellLight.intensity=charging ? .046+.053*channel.charge : channel?.i>=11 ? .036 : .075*(sign?.combo?.progress||recoil);
      }
      return;
    }
    const {light,core}=spells[i];
    lightMat.emissive.setHex(light);coreMat.emissive.setHex(core);
    plasma.emissive.copy(lightMat.emissive);
    glow.material.emissive.setHex(light);
    source(i,motion||sign,orb.position);
    const fill=channel?.i===4?channel.charge:channel?.i===14?.35+.65*channel.charge:sign?.progress??progress;
    charge=approach(charge,mix(sign ? .16 : .46,1,fill)*(1-recoil),18,dt);
    animateOrb(((motion||sign)?.side===-1?left:right).root.scale.x*(i===14?.55+.9*(channel?.charge||0):1),time);
  }

  function animateOrb(size,time){
    orb.scale.setScalar(size*(.019+.034*charge+seal*.029)*(1+sin(time*6)*.065));
    glow.material.opacity=.48+.39*charge+.1*sin(time*6);
    spellLight.color.copy(lightMat.emissive);
    spellLight.position.copy(orb.position);
    spellLight.intensity=.023*charge*size*size*(1+seal);
    filaments.forEach((r,i)=>{r.rotation.order='ZXY';r.rotation.z=time*(i?1.45:-1.23);r.rotation.x=1.12+.13*sin(time*4.2+i)});
    flow.value=time*6.7;
    ember.rotation.z=.14*sin(time*6);
    for(let i=0;i<sparks.count;i++){
      const t=(time*(.65+.3*sin(i))+i*.273)%1,a=i*7.52+time*1.42;
      // Motes spiral into the core during a hold and scatter on release.
      const radius=mix(2.55,.7,t)+recoil*3.4*t
      const angle=a+t*(1+charge*2)
      poseDummy.position.set(cos(angle)*radius,sin(angle)*radius*.82,sin(a)*.94);
      const size=(i%3===0?.06:.034)*sin(PI*t);
      poseDummy.scale.set(size,size*(1.2+2*t),size);poseDummy.rotation.set(.4*sin(a),a,.36*cos(a));
      poseDummy.updateMatrix();sparks.setMatrixAt(i,poseDummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  }
  function clear(){
    seal=charge=recoil=spellLight.intensity=0;
    action=null;
    sigils.hide();
    first=true;
  }
  return {update,muzzle,cast,clear,get vortex(){return sigils.vortex}};
}
