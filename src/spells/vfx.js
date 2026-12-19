import {T, V, PI, TAU, Y, sin, cos, pow, clamp, mix, rand, pick, add, group, mesh, ball, flat} from '../scene/common.js'
import {spells as book} from './magic.js'
import {createDynamicFX} from './dynamic-vfx.js'

export function createVFX(scene,camera,crater) {
  const particles=[],free=[],bursts=[]
  let time=0
  // One permanent light and bounded particle batches, even during overlapping impacts.
  const light = add(scene,new T.PointLight(0xff8639,0,12,2));
  function illuminate(pos,color,power,range=10) {
    if(power<=light.intensity)return;
    light.position.copy(pos);light.position.y+=.36;
    light.color.setHex(color);light.intensity=power;light.distance=range;
  }

  // A tileable field for turbulent smoke, scorched earth and basalt.
  const lattice=Float32Array.from({length:4096},()=>rand());
  function noise(x,y) {
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    const u=a*a*(3-2*a),v=b*b*(3-2*b),row=(j&63)*64,next=((j+1)&63)*64;
    return mix(mix(lattice[row+(i&63)],lattice[row+((i+1)&63)],u),
               mix(lattice[next+(i&63)],lattice[next+((i+1)&63)],u),v);
  }
  function field(x,y) {
    return .52*noise(x,y)+.27*noise(2*x+17,2*y)+.14*noise(4*x,4*y+8)+.07*noise(8*x,8*y);
  }
  function paint(w,h,fn) {
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
      const rgba=fn((x+.5)/w,(y+.5)/h);
      img.data.set(rgba,(y*w+x)*4);
    }
    ctx.putImageData(img,0,0);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    return map;
  }
  const vapor=paint(128,128,(u,v)=>{
    const d=Math.hypot(u-.5,v-.5)*2,f=field(8*u,8*v);
    const a=clamp((1-d+.6*(f-.55))*1.3)*clamp((1-d)*5);
    return [255,255,255,255*a*clamp(2*f-.23)];
  });
  const aura=paint(96,96,(u,v)=>{
    const d=Math.hypot(u-.5,v-.5)*2;
    return [255,255,255,255*pow(clamp(1-d),3)];
  });
  const waveMap=paint(256,256,(u,v)=>{
    const x=u*2-1,y=v*2-1,f=field(x*11,y*11),r=Math.hypot(x,y)+.046*(f-.5);
    const a=clamp(1-Math.abs(r-.82)*40)+.24*clamp(1-Math.abs(r-.775)*6);
    return [255,255,255,255*a*f];
  });

  // The meteor samples a 3D cellular field on a sphere. The same seams
  // cut into the geometry and reveal the incandescent mantle.
  const cells=Array.from({length:32},(_,i)=>{
    const y=1-(i+.5)/16,r=Math.sqrt(1-y*y);
    return V(r*cos(i*2.4),y,r*sin(i*2.4));
  });
  function basalt(x,y,z) {
    const a=x+.068*sin(8*y+5*z)+.024*cos(23*z+15*y);
    const b=y+.05*cos(7*z-7*x)+.025*sin(29*x-9*z);
    const c=z+.08*sin(5*x+8*y)+.021*cos(31*y-6*x);
    let first=-2,second=-2;
    for(const p of cells) {
      const d=p.x*a+p.y*b+p.z*c;
      if(d>first){second=first;first=d}else if(d>second)second=d;
    }
    return first-second;
  }
  const fissures=paint(384,192,(u,v)=>{
    const x=-cos(TAU*u)*sin(PI*v),y=cos(PI*v),z=sin(TAU*u)*sin(PI*v);
    const grain=field(12*x+9*z,15*y+6*z),gap=basalt(x,y,z);
    const f=clamp(1-gap/(.009+.016*grain));
    const hot=clamp(1-gap/.065)*(.4+grain);
    return [255*f+118*hot,195*f*f+34*hot,72*pow(f,5),255];
  });
  fissures.wrapS=T.RepeatWrapping;
  const rockGeo=new T.SphereGeometry(1,48,28),rockPos=rockGeo.attributes.position;
  for(let i=0;i<rockPos.count;i++) {
    const x=rockPos.getX(i),y=rockPos.getY(i),z=rockPos.getZ(i);
    const r=1.13+.185*clamp(basalt(x,y,z)*16)+.26*(field(4*x+5*z,7*y+2*z)-.5);
    rockPos.setXYZ(i,r*x,r*y,r*z);
  }
  rockGeo.computeVertexNormals();
  const rockMat=new T.MeshStandardMaterial({color:0x2c2422,roughness:.96,emissive:0xffffff,
    emissiveMap:fissures,emissiveIntensity:7.5,bumpMap:fissures,bumpScale:-.085});

  // Reuse the impact scar when a second meteor hits the same lane.
  const scarMap=paint(256,256,(u,v)=>{
    const x=u*2-1,y=v*2-1,f=field(8*x,8*y),s=noise(56*x,56*y);
    const r=Math.hypot(x,y)+.29*(f-.5)+.045*s;
    const value=17+f*34+s*23+60*clamp(1-Math.abs(r-.66)*8);
    return [value,value*.79,value*.62,255*clamp((.90-r)*4.3)];
  });
  const scarGeo=new T.PlaneGeometry(6.3,6.3,42,42),scarPos=scarGeo.attributes.position;
  for(let i=0;i<scarPos.count;i++) {
    const x=scarPos.getX(i),y=scarPos.getY(i),r=Math.hypot(x,y);
    const ridge=clamp(1-Math.abs(r-1.96+.5*(field(x*4,-y*4)-.5))/.59);
    scarPos.setZ(i,ridge*ridge*rand(.1,.36));
  }
  scarGeo.computeVertexNormals();
  const scar=mesh(scene,scarGeo,new T.MeshStandardMaterial({map:scarMap,bumpMap:scarMap,bumpScale:.12,
    roughness:1,emissive:0xff5721,emissiveMap:fissures,transparent:true,depthWrite:false}));
  scar.rotation.x=-PI/2;scar.renderOrder=1;scar.visible=false;
  let scarAge=10;

  const shard=new T.LatheGeometry([[0,-.78],[.16,-.46],[.19,-.19],[.145,.34],[0,1]]
    .map(([r,y])=>new T.Vector2(r,y)),6).toNonIndexed();
  shard.computeVertexNormals();
  const ice=new T.MeshPhysicalMaterial({color:0xb5f5ff,transmission:.84,ior:1.31,thickness:.52,
    attenuationColor:0x46c7fd,attenuationDistance:.64,roughness:.075,clearcoat:.6,
    clearcoatRoughness:.1,emissive:0x218fb7,emissiveIntensity:.86});
  const vane=(()=>{
    const geom=new T.BufferGeometry(),points=[],indices=[],colors=[];
    for(let i=0;i<=10;i++) {
      const t=i/10,r=pow(Math.max(0,sin(PI*t)),.68)*(.25+.1*t);
      for(let j=-1;j<=1;j++) {
        const a=j===0?1:i%3===1?.72:.92;
        points.push(j*r+.25*t*t,2*t-1,.46*t*t-.085*Math.abs(j));
        colors.push(a,a*.97,a*.88);
      }
      if(i<10)for(let j=0;j<2;j++) {
        const k=i*3+j;indices.push(k,k+1,k+3,k+3,k+1,k+4);
      }
    }
    geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geom.setIndex(indices);geom.computeVertexNormals();return geom;
  })();

  const layers=[],dummy=new T.Object3D(),tint=new T.Color(),axis=V(),tip=V();
  function layer(geo,mat,max,order=0) {
    const m=add(scene,new T.InstancedMesh(geo,mat,max));
    m.frustumCulled=false;m.count=0;m.visible=false;m.renderOrder=order;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.setColorAt(0,tint);m.instanceColor.setUsage(T.DynamicDrawUsage);
    layers.push(m);return m;
  }
  function stamp(batch,c,strength=1) {
    if(batch.count>=batch.instanceMatrix.count)return;
    dummy.updateMatrix();batch.setMatrixAt(batch.count,dummy.matrix);
    batch.setColorAt(batch.count++,tint.set(c).multiplyScalar(strength));
  }
  const smokeMat=new T.MeshStandardMaterial({map:vapor,transparent:true,depthWrite:false,roughness:1});
  smokeMat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float density; varying float vDensity;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvDensity=density;');
    shader.fragmentShader='varying float vDensity;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.a*=vDensity;');
  };
  function incandescent(map=null) {
    // These sprites emit their own light. Do not illuminate them again on impact.
    return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  }
  const haze=layer(new T.PlaneGeometry(),smokeMat,260,2);
  const density=new T.InstancedBufferAttribute(new Float32Array(260),1).setUsage(T.DynamicDrawUsage);
  haze.geometry.setAttribute('density',density);
  const flames=layer(new T.PlaneGeometry(),incandescent(vapor),240,3);
  const glows=layer(new T.PlaneGeometry(),incandescent(aura),96,4);
  const waves=layer(new T.PlaneGeometry(),incandescent(waveMap),24,3);
  const streaks=layer(new T.CylinderGeometry(.76,1,1,5,1,true),incandescent(),1100,5);
  const rubble=layer(new T.DodecahedronGeometry(),new T.MeshStandardMaterial({roughness:.94}),180);
  // Uneven faceted blocks, with strata that catch light as they tumble.
  const block=new T.IcosahedronGeometry(1,1),corners=block.attributes.position
  const strata=[]
  for(let n=0;n<corners.count;n++){
    const x=corners.getX(n),y=corners.getY(n),z=corners.getZ(n)
    const r=1+.21*sin(5*x+7*y+2*z)
    corners.setXYZ(n,r*x,r*y,r*z)
    const c=.73+.17*cos(11*y)+.15*y
    strata.push(c,c*.94,c*.88)
  }
  block.setAttribute('color',new T.Float32BufferAttribute(strata,3))
  block.computeVertexNormals()
  const boulders=layer(block,new T.MeshStandardMaterial({roughness:1,vertexColors:true}),32)
  boulders.castShadow=boulders.receiveShadow=true
  const chips=layer(shard,ice,64);
  const down=layer(vane,new T.MeshStandardMaterial({roughness:.85,side:T.DoubleSide,vertexColors:true}),96);
  function billboard(batch,pos,size,c,brightness=1,angle=0,stretch=1) {
    dummy.position.copy(pos);dummy.quaternion.copy(camera.quaternion);dummy.rotateZ(angle);
    dummy.scale.set(size,size*stretch,1);stamp(batch,c,brightness);
  }
  function streak(a,b,r,c,strength) {
    axis.subVectors(b,a);const len=axis.length();
    if(len<.0001)return;
    dummy.position.lerpVectors(a,b,.5);dummy.quaternion.setFromUnitVectors(Y,axis.divideScalar(len));
    dummy.scale.set(r,len+1.35*r,r);stamp(streaks,c,strength);
  }
  function ring(pos,radius,color,power,face=false){
    dummy.position.copy(pos)
    if(face)dummy.quaternion.copy(camera.quaternion)
    else dummy.rotation.set(-PI/2,0,0)
    dummy.scale.set(radius*2.44,radius*2.44,1)
    stamp(waves,color,power)
  }

  function emit(kind,pos,v,c,size,life,gravity=0) {
    if(particles.length>=560)return
    const p=free.pop()||{pos:V()}
    p.pos.copy(pos)
    p.kind=kind;p.v=v;p.c=c;p.size=size;p.age=0;p.life=life;p.gravity=gravity;p.phase=rand(0,TAU)
    particles.push(p)
  }
  function retire(i){
    free.push(particles[i])
    const tail=particles.pop()
    if(i<particles.length)particles[i]=tail
  }
  function radialVelocity(speed,rise) {
    const a=rand(0,TAU);
    return V(cos(a)*speed,rise,sin(a)*speed);
  }
  function deathFX(pos,count,kind) {
    for(let i=0;i<count;i++) {
      const v=radialVelocity(rand(1.2,4.4),rand(-1,4));
      if(kind==='boss'&&i%3!==0)
        emit('feather',pos,v,pick([0xeedfc1,0x46312b,0xae572b,0xfff9e5]),rand(.17,.36),rand(1.24,2.42),3.8);
      else if(i%2)emit('haze',pos,v,0xb8a081,rand(.9,1.82),rand(.38,.93),1.7);
      else emit('spark',pos,v.multiplyScalar(1.9),0xffbd5c,rand(.008,.024),rand(.32,.83),12);
    }
  }
  function burst(pos,c,r,ground=true) {
    if(bursts.length>=40)bursts.shift()
    bursts.push({pos:pos.clone(),c,r,age:0,life:ground?.65:.34,ground});
    for(let j=0;j<(ground?42:12);j++)
      emit('spark',pos,radialVelocity(rand(1.8,ground?13:6),rand(-1,ground?9:5)),
           j%3?c:0xffeed2,rand(.008,.026),rand(.17,.63),9);
  }
  function updateEffects(dt) {
    if(scar.visible) {
      scarAge+=dt;scar.material.emissiveIntensity=3.2*Math.exp(-1.75*scarAge);
      scar.material.opacity=.98*clamp((7.5-scarAge)*.56);scar.visible=scarAge<7.5;
    }
    for(let i=particles.length-1;i>=0;i--) {
      const p=particles[i],u=(p.age+=dt)/p.life,pos=p.pos;
      if(u>=1){retire(i);continue}
      const cloud=p.kind==='haze',feather=p.kind==='feather',heavy=p.kind==='boulder';
      if(cloud||feather)p.v.multiplyScalar(Math.exp(-dt*(cloud?2.4:.97)));
      if(feather)p.v.x+=dt*6*sin(p.phase+7*p.age);
      p.v.y-=p.gravity*dt;pos.addScaledVector(p.v,dt);
      const floor=heavy?crater.groundOffset(pos.x,pos.z)+.49*p.size:.06
      if(pos.y<floor&&p.v.y<0) {
        if(p.kind==='stone'||heavy){
          if(heavy&&p.v.y<-5)emit('haze',pos,radialVelocity(1.3,1.4),0xb49e88,2.3,.9)
          pos.y=floor;p.v.y*=-.34;p.v.x*=.6;p.v.z*=.6
        }
        else {retire(i);continue}
      }
      const s=p.size*clamp((1-u)*4);
      if(cloud) {
        if(haze.count<density.count)density.setX(haze.count,.47*pow(1-u,1.45));
        billboard(haze,pos,p.size*(.43+u),p.c,1,p.phase+p.age*.72);
      } else if(p.kind==='fire') {
        billboard(flames,pos,p.size*(1-.46*u),u<.22?0xffc553:u<.56?0xff731c:0xe72c09,
          2.3*pow(1-u,1.5)*(.86+.14*cos(38*p.age+p.phase)),p.phase+.9*p.age,1.27);
      } else if(p.kind==='spark') {
        tip.copy(pos).addScaledVector(p.v,-.026);
        streak(pos,tip,s,p.c,5.6*(1-u*u));
      } else {
        dummy.position.copy(pos);dummy.rotation.set(p.phase+.3*p.age*17,p.age*8,p.phase+p.age*4);
        if(feather){dummy.scale.setScalar(s);stamp(down,p.c)}
        else if(p.kind==='chip'){dummy.scale.setScalar(s);stamp(chips,p.c)}
        else if(heavy){dummy.scale.set(s,.76*s,1.2*s);stamp(boulders,p.c)}
        else {dummy.scale.set(s,.65*s,1.25*s);stamp(rubble,p.c)}
      }
    }
    for(let i=bursts.length-1;i>=0;i--) {
      const b=bursts[i],u=(b.age+=dt)/b.life;
      if(u>=1){bursts.splice(i,1);continue}
      if(!b.ground){
        sample.set(b.pos.x,.13,b.pos.z)
        ring(sample,b.r*(.5+u),b.c,3*(1-u))
      }
      if(b.ground) {
        const d=b.r*2.4*(1-pow(1-u,3));
        dummy.position.copy(b.pos);dummy.rotation.set(-PI/2,0,0);dummy.scale.set(d,d,1);
        stamp(waves,b.c,4.3*(1-u));
      }
      billboard(glows,b.pos,b.r*(2.6+u),b.c,4*pow(1-u,3));
      illuminate(b.pos,b.c,b.r*24*pow(1-u,3),b.ground?15:8);
    }
    for(const m of layers) {
      m.visible=m.count>0;
      if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
    }
    if(haze.count)density.needsUpdate=true;
  }

  // Break a channel recursively. Secondary forks taper away from the
  // main discharge, and the channel restrikes along a new path.
  const lightning=[];
  function path(a,b,levels,bend) {
    let points=[a,b];
    for(let n=0;n<levels;n++) {
      const next=[a];
      for(let i=1;i<points.length;i++) {
        const p=points[i-1],q=points[i];
        const jitter=Math.min(.54,p.distanceTo(q)*bend);
        const mid=p.clone().lerp(q,rand(.38,.62));
        mid.add(V(rand(-1,1),rand(-1,1),rand(-.74,.74)).multiplyScalar(jitter));
        next.push(mid,q);
      }
      points=next;
    }
    return points;
  }
  function branch(from,to) {
    const trunk=path(from,to,5,.23),arcs=[trunk];
    for(let i=0;i<5;i++) {
      const start=trunk[5+i*5+Math.floor(rand(0,4))];
      const end=start.clone().lerp(to,.13).add(radialVelocity(rand(.5,1.65),rand(-1.5,1.2)));
      const fork=path(start,end,3,.26);arcs.push(fork);
      if(i%2===0)arcs.push(path(fork[3],fork[3].clone().add(radialVelocity(.65,rand(-.84,.46))),2,.3));
    }
    return arcs;
  }
  function arc(a,b,delay,weight=1){
    lightning.push({from:V().copy(a),to:V().copy(b),age:-delay,step:-1,weight})
  }
  function flash(l) {
    const step=Math.floor(l.age/.074);
    if(step!==l.step) {
      if(l.step===-1) {
        burst(l.to,0x81b3ff,1.65,false);
      }
      l.step=step;l.arcs=branch(l.from,l.to);
    }
    const flicker=(.74+.26*cos(l.age*133))*(1-l.age/.395);
    for(let j=0;j<l.arcs.length;j++) {
      const points=l.arcs[j];
      for(let i=1;i<points.length;i++) {
        const a=points[i-1],b=points[i];
        const r=Math.max(.003,b.distanceTo(camera.position)*.00156)*(j?.58-.43*i/points.length:1)*l.weight;
        streak(a,b,r*2.9,0x5a7eff,flicker*.98);
        streak(a,b,r,0xbadcff,flicker*(j?3.5:9));
      }
    }
    illuminate(l.to,0x83b4ff,85*flicker,11);
    billboard(glows,l.to,3.3,0x699aff,2.3*flicker);
  }

  const pulseGeo=new T.TorusGeometry(.42,.011,6,48);

  // The pulse originates at the knuckles, then spreads across the parapet.
  const shield=group(scene)
  const membrane=new T.MeshBasicMaterial({color:0xd899ff,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  for(const s of [-1,1])mesh(shield,pulseGeo,membrane).rotation.x=s*.43
  const fist=V()
  function scorch(site,size=1){
    scar.position.set(site.x,.049,site.z)
    scar.scale.set(size,size,1)
    scarAge=0;scar.visible=true
  }
  const dynamic=createDynamicFX({scene,crater,burst,streak,ring,arc,emit,illuminate,scorch,
    glow:(p,r,c,s)=>billboard(glows,p,r,c,s)})
  function launch(type,origin){
    if(type>=5)return dynamic.launch(type,origin)
    if(type===3)fist.copy(origin)
    if(type===4){
      burst(origin,0xff7934,.25,false)
      for(let i=0;i<19;i++)emit('spark',origin,V(rand(-1.8,1.8),rand(3,11),rand(-8,-2)),0xffbe39,.009,.54)
    }
  }
  function makeShot(type) {
    const obj=group(scene)
    if(type===0) {
      ball(obj,flat(0xff902b),0,0,0,.19,.26,.185);
    } else if(type===1) {
      mesh(obj,shard,ice);
      mesh(obj,shard,flat(0xb5fbff)).scale.set(.26,.88,.28);
      for(const s of [-1,1]) {
        const m=mesh(obj,shard,ice,s*.16,-.25,.06);
        m.scale.set(.34,.56,.39);m.rotation.z=s*.27;
      }
    } else mesh(obj,rockGeo,rockMat)
    return obj
  }
  function trail(p,old,dt) {
    const type=p.type,pos=p.obj.position,c=book[type],rock=type===4,hot=rock||type===0;
    const flicker=.88+.12*cos(58*time);
    illuminate(pos,c.light,rock?132*flicker:hot?13*flicker:7,rock?17:9);
    billboard(glows,pos,rock?8:type===1?1.65:2.98,c.light,rock?.76:hot?1.62:1.08);
    // Emit along the swept path so slower devices don't leave gaps.
    const steps=Math.ceil(Math.max(pos.distanceTo(old)/(rock?.21:.16),dt*(rock?108:46)));
    for(let i=0;i<steps;i++) {
      const q=sample.copy(old).lerp(pos,i/steps),k=p.emitted++;
      if(hot) {
        const s=rock?1:.22;
        q.add(radialVelocity(rand(.09,.97)*s,rand(-.6,.94)*s));
        emit('fire',q,radialVelocity(s*1.2,rand(1,3.8)*s),0xff8023,rand(1.35,2.5)*s,rock?.49:.23);
        if(k%2===0)emit('haze',q,V(.4,rand(.7,1.84),0),0x574840,s*rand(2.67,4.3),rock?.91:.56);
        if(k%3===0)emit('spark',q,radialVelocity(rand(.5,2),rand(.6,4)),0xffb747,rock?.022:.009,.39,3);
      } else {
        emit('haze',q,radialVelocity(.35,.26),type===1?0xbeefff:0x934ed2,rand(.37,.89),.34);
        if(k%3===0)emit('spark',q,radialVelocity(1.78,rand(-1.7,2.2)),c.light,.009,.25);
      }
    }
  }

  function impact(event){
    const {i:type,x,y,z}=event
    if(type>=5)return dynamic.impact(event)
    const site=V(x,y,z)
    if(type===4) {
      site.y=.19
      burst(site,book[type].light,event.radius||10,true)
      for(let i=0;i<67;i++) {
        const v=radialVelocity(rand(2,11),rand(1,8.7));
        const q=site.clone().addScaledVector(v,.11);
        if(i%2)emit('stone',q,v,pick([0x352921,0x735243,0x514034]),rand(.045,.29),rand(.61,1.4),16);
        else emit('haze',q,v.multiplyScalar(1.64),0xb69974,rand(1.2,3.78),rand(.69,1.63),2.8);
        if(i%3===0)emit('fire',q,radialVelocity(3,rand(1,7)),0xff650d,rand(1.8,3.35),.55);
      }
      scorch(site,1.42)
    } else {
      burst(site,book[type].light,1.7,false);
      for(let j=0;j<12;j++) {
        const v=radialVelocity(rand(1,4.3),rand(-1,4));
        emit('haze',site,v,type===0?0x796051:0xc1eaff,rand(.84,1.92),rand(.41,.96));
        if(type===1)emit('chip',site,v.clone().multiplyScalar(1.4),0xe1fbff,rand(.14,.33),rand(.31,.65),11);
        else emit('fire',site,v.clone(),0xff7f31,rand(.8,1.63),rand(.19,.48));
      }
    }
  }
  const pool=book.map(()=>[])
  const used=new Uint16Array(book.length)
  const sample=V(),old=V(),dir=V()
  function drawShot(p,dt){
    const type=p.i
    const items=pool[type]
    const index=used[type]++
    let slot=items[index]
    if(!slot)slot=items[index]={type,obj:makeShot(type)}
    const obj=slot.obj
    if(slot.shot!==p){
      slot.shot=p;slot.emitted=0;obj.position.copy(p.start)
    }
    obj.visible=true
    old.copy(obj.position)
    obj.position.copy(p)
    if(type===4){
      obj.rotation.set(p.age*5,p.age*3,p.age*7)
      obj.scale.setScalar(.05+.95*clamp(p.age*3))
    }else{
      dir.subVectors(obj.position,old)
      if(dir.lengthSq()>0)obj.quaternion.setFromUnitVectors(Y,dir.normalize())
      if(type===1){obj.rotateY(time*8);obj.rotateZ(.52);obj.scale.y=1.28}
    }
    trail(slot,old,dt)
  }

  function update(g,dt,clock){
    time=clock
    light.intensity=0;
    for(const m of layers)m.count=0;
    for(let i=lightning.length-1;i>=0;i--) {
      const l=lightning[i];l.age+=dt;
      if(l.age<0)continue;
      if(l.age>.38){lightning.splice(i,1);continue}
      flash(l);
    }
    used.fill(0)
    for(const p of g.shots)if(p.i<5)drawShot(p,dt)
    for(const f of g.fires||[]){
      const center=sample.set(f.x,.15,f.z)
      ring(center,4,0xff5810,.75+.2*sin(time*9))
      if(dt>0&&Math.random()<dt*18){
        center.x+=rand(-2.6,2.6);center.z+=rand(-2.6,2.6)
        emit('fire',center,V(0,rand(1,3),0),0xff680d,rand(.6,1.4),.38)
      }
    }
    dynamic.update(g,dt,time)
    for(let type=0;type<pool.length;type++){
      const items=pool[type]
      for(let i=used[type];i<items.length;i++)items[i].obj.visible=false
    }
    for(const a of g.arrows){
      const pos=sample.copy(a)
      const tail=tip.copy(pos).addScaledVector(dir.set(a.vx,a.vy,a.vz).normalize(),-1.16)
      streak(pos,tail,a.heavy?.15:.035,a.heavy?0xff4d12:0xfed498,2.7)
      billboard(glows,pos,a.heavy?2.65:.62,0xff6827,2.7)
      if(a.heavy)emit('fire',pos,radialVelocity(.44,.48),0xff622c,1.3,.19)
    }
    shield.visible=g.shield>0
    if(shield.visible){
      const t=clamp(((g.perks?.guard?3:2)-g.shield)/.32)
      shield.position.set(0,4.78,-3.7).lerp(fist,1-t)
      ring(shield.position,.6+1.76*t,0xe7acff,1.3+.5*sin(time*8),true)
      shield.rotation.z=time*1.47
      shield.scale.setScalar(.32+4.66*t)
      membrane.opacity=(.8-.49*t)*clamp(g.shield*5)
      illuminate(shield.position,book[3].light,11)
      if(t<1)billboard(glows,shield.position,1.35,book[3].light,.44*(1-t))
    }
    updateEffects(dt)
  }
  function clear(){
    dynamic.clear()
    while(particles.length)retire(particles.length-1)
    bursts.length=lightning.length=0
    scar.visible=shield.visible=false
    for(const items of pool)for(const slot of items)slot.obj.visible=false
    for(const m of layers)m.visible=false
    light.intensity=0
  }
  return {launch,arc,impact,deathFX,update,clear,groundOffset:crater.groundOffset}
}
