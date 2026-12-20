import {
  T, roundedBox, V, PI, TAU, sin, cos, pow, clamp, mix, rand, setSeed, pick, sides,
  surface, group, mesh, ball, stone, textureCanvas, indexed, poseDummy, pebble, limitHighlights
} from './common.js'
import {bend,widthAt,laneX,roadDistance} from '../enemies/road.js'
import {createCrater} from './crater.js'

export function createValley(renderer,scene,handsScene,height) {
  setSeed(4917)
  // Sky radiance is also the reflection source. Clouds use tileable value noise,
  // sampled at different scales to break up the light along the valley.
  const noiseTable=Float32Array.from({length:65536},()=>rand());
  function field(x,y,n=256){
    const ix=Math.floor(x),iy=Math.floor(y);
    let u=x-ix,v=y-iy;u*=u*(3-2*u);v*=v*(3-2*v);
    const x0=ix&(n-1),x1=(ix+1)&(n-1),y0=(iy&(n-1))*256,y1=((iy+1)&(n-1))*256;
    return mix(mix(noiseTable[x0+y0],noiseTable[x1+y0],u),mix(noiseTable[x0+y1],noiseTable[x1+y1],u),v);
  }
  const skyNoise=textureCanvas(256,256,(ctx,w,h)=>{
    const im=ctx.createImageData(w,h);
    for(let i=0;i<w*h;i++){im.data[i*4]=255*noiseTable[i];im.data[i*4+3]=255}
    ctx.putImageData(im,0,0);
  },false);
  const skyWorld=new T.Scene();
  const sky=mesh(skyWorld,new T.SphereGeometry(132,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{cloudMap:{value:skyNoise},wind:{value:0},tint:{value:new T.Color(0xffffff)}},
    vertexShader:`varying vec3 dir;
      void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 dir;
      uniform sampler2D cloudMap;
      uniform float wind;
      uniform vec3 tint;
      float fbm(vec2 p){
        float v=0.,amp=.54;
        for(int i=0;i<5;i++){
          v+=amp*texture2D(cloudMap,p).r;
          p=mat2(1.7,1.13,-1.13,1.7)*p+.23; amp*=.49;
        }
        return v;
      }
      void main(){
        vec3 d=normalize(dir);
        float h=max(d.y,.0);
        float glow=pow(max(dot(d,normalize(vec3(-.64,.19,-.88))),0.),5.);
        vec3 fog=vec3(1.07,.90,.65);
        vec3 sky=mix(fog,vec3(.108,.273,.445),smoothstep(.005,.235,h));
        sky=mix(sky,vec3(.057,.17,.35),smoothstep(.3,1.,h));
        vec2 p=d.xz/(h+.07)*vec2(.026,.039)+vec2(wind,.42);
        float m=fbm(p);
        float cover=smoothstep(.503,.734,m)*smoothstep(.02,.16,h);
        sky=mix(sky,mix(vec3(1.36,1.23,1.02),vec3(.63,.687,.735),smoothstep(.5,.8,m)),cover*.86);
        sky+=vec3(.43,.305,.15)*glow;
        sky=mix(vec3(.14,.109,.073),sky,smoothstep(-.25,.0,d.y));
        gl_FragColor=vec4(sky*tint,1.);
      }`
  }));
  const pmrem=new T.PMREMGenerator(renderer);
  const surroundings=pmrem.fromScene(skyWorld,.035,.1,170);
  scene.environment=handsScene.environment=surroundings.texture;
  pmrem.dispose();
  scene.add(sky);sky.renderOrder=15;
  sky.position.y=height;
  const land=group(scene);
  // Facets of overlapping mountain ridges progressively dissolve in the haze.
  for(let layer=0;layer<4;layer++){
    const p=[],col=[],idx=[],N=275;
    const distance=108-layer*14,base=new T.Color([0x88a6bc,0x708e9d,0x4e707b,0x304b55][layer]);
    for(let j=0;j<13;j++)for(let i=0;i<=N;i++){
      const s=i/N,t=j/12,x=(s-.5)*distance*3.2;
      const peak=3.5+(3-layer)*3.17+Math.abs(s-.5)*15+
        field(i*.048,layer*17.2+3.3)*4.3+field(i*.16,layer*10.3)*1.65+field(i*.41,layer*7.1)*1.04;
      const y=mix(-2,peak,t)+rand(-.35,.35);
      p.push(x,y,-distance+(1-t)*11+field(i*.09,j*.19)*2.7);
      const c=base.clone().lerp(new T.Color(0xe5d8bd),(.39+.115*(3-layer))*(1-t*.74));
      c.multiplyScalar(.86+.14*field(i*.56,j*1.1));
      col.push(c.r,c.g,c.b);
      const k=p.length/3-1;if(i&&j)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
    }
    mesh(land,indexed(p,idx,null,col),new T.MeshStandardMaterial({vertexColors:true,roughness:1,envMapIntensity:.55,fog:false,side:T.DoubleSide,emissive:[0x968f82,0x837e73,0x5e635b,0x3f4c4d][layer],emissiveIntensity:.83}));
  }


  // Closed, periodic height fields. Derive tangent normals, a roughness map and
  // albedo from the same pores so chipped stone and furrowed bark catch the light.
  function relief(kind,N=512){
    const wood=kind==='wood',soil=kind==='soil';
    const samples=new Float32Array(N*N);
    for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
      const u=x/N,v=y/N;
      let f=0,scale=4,amp=.39;
      for(;scale<=256;scale*=2,amp*=.75)f+=amp*(field(u*scale,v*scale,scale)-.5);
      const grit=rand(-.1,.1);
      if(wood){
        const grain=field((u+f*.095)*64,v*4,64);
        f=f*.48+.34*(grain-.5)-.32*pow(Math.abs(sin(PI*32*(u+f*.045))),12);
      }
      samples[k]=f+grit-(rand()<.045?.24:0);
    }
    function raster(mode){
      return textureCanvas(N,N,(ctx,w,h)=>{
        const img=ctx.createImageData(w,h),out=img.data;
        for(let y=0,k=0;y<N;y++)for(let x=0;x<N;x++,k++){
          const i=k*4,f=samples[k];
          if(mode===1){
            const power=wood?1.84:soil?1.16:1.52;
            const dx=(samples[y*N+(x+1)%N]-samples[y*N+(x+N-1)%N])*power;
            const dy=(samples[((y+1)%N)*N+x]-samples[((y+N-1)%N)*N+x])*power;
            const len=127/Math.sqrt(1+dx*dx+dy*dy);
            out[i]=128-dx*len;out[i+1]=128+dy*len;out[i+2]=128+len;
          }else{
            const a=mode===2?221-f*109:200+f*(wood?151:120);
            out[i]=a;out[i+1]=a;out[i+2]=a;
          }
          out[i+3]=255;
        }
        ctx.putImageData(img,0,0);
      },mode===0);
    }
    return {map:raster(0),normalMap:raster(1),roughnessMap:raster(2)};
  }
  const granite=relief('stone'),woodgrain=relief('wood',256),earth=relief('soil');
  const stoneMat=new T.MeshStandardMaterial({...granite,roughness:.98});
  const bark=new T.MeshStandardMaterial({...woodgrain,roughness:1});
  for(const map of Object.values(earth))map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  const groundMat=new T.MeshStandardMaterial({...earth,roughness:1,vertexColors:true});
  let terrain
  const groundCover=[]
  const meadow=new T.Color(0x81934c),sod=new T.Color(0x485d38),clay=new T.Color(0xceaa7d),loam=new T.Color(0x947251);
  // One continuous surface. Soft dirt shoulders, a raised verge and a pair of wheel ruts.
  {
    const pos=[],uv=[],col=[],indices=[];
    const N=158;
    for(let j=0;j<=237;j++)for(let i=0;i<=N;i++){
      const d=j*.235,x=(i-N*.5)*.17*pow(1+Math.max(0,Math.abs(i-N*.5)-48)*.028,2);
      const noise=field(x*.65,d*.65),speck=field(x*4,d*4);
      const offset=roadDistance(x,d)
      const edge=offset-2.2+(noise-.5)*1.05+(speck-.5)*.53;
      const turf=clamp(.58+edge*1.32);
      const rise=turf*turf*clamp(edge*.23)*(.26+1.55*field(x*.26,d*.16));
      pos.push(x,mix(.035+rise,-.68,clamp((2.45-Math.abs(d-28))*2.5)),-d);uv.push(x/4.8,d/4.8);
      const track=clamp(1-Math.abs(offset-.9+noise*.14)*2.28);
      const c=clay.clone().lerp(loam,.12+.5*noise+.29*track);
      c.lerp(meadow.clone().lerp(sod,clamp(noise*.48+field(d*.42,x*.39)*.64)),turf);
      c.multiplyScalar(.81+.27*speck+.22*field(x*.33,d*.3)-.13*track);
      col.push(c.r,c.g,c.b);
      const k=j*(N+1)+i;if(i&&j)indices.push(k-N-2,k-N-1,k,k-N-2,k,k-1);
    }
    terrain=mesh(land,indexed(pos,indices,uv,col),groundMat)
    terrain.receiveShadow=true;
  }
  const sway={value:0};
  const staticBatches=new Map();
  function place(geo,mat,c,x,y,z,a,b=a,d=a,rx=0,ry=0,rz=0,cast=false){
    const key=geo.id+'|'+mat.id+'|'+cast;
    let bin=staticBatches.get(key);
    if(!bin)staticBatches.set(key,bin={geo,mat,cast,items:[]});
    poseDummy.position.set(x,y,z);
    poseDummy.rotation.set(rx,ry,rz,'YXZ');poseDummy.scale.set(a,b,d);poseDummy.updateMatrix();
    bin.items.push([poseDummy.matrix.clone(),new T.Color(c)]);
  }
  function finishLand(){
    for(const {geo,mat,items,cast} of staticBatches.values()){
      const obj=new T.InstancedMesh(geo,mat,items.length);
      items.forEach(([m,c],i)=>{obj.setMatrixAt(i,m);obj.setColorAt(i,c)});
      obj.castShadow=cast;
      obj.receiveShadow=true;
      land.add(obj);
      if(geo===pebble||geo===blade||geo===tall||geo===stemGeo||geo===flowerGeo||geo===rockGeo)groundCover.push(obj)
    }
    staticBatches.clear();
    land.updateMatrixWorld(true);
    land.traverse(node=>{node.matrixAutoUpdate=false});
  }
  const rockGeo=new T.IcosahedronGeometry(1,1);
  const bare=surface(0xffffff);
  for(const g of [pebble,rockGeo]){
    const p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      const r=.95+.135*sin(6.1*x+2.2*y-3.5*z);
      p.setXYZ(i,x*r,y*r,z*r);
    }
    g.computeVertexNormals();
  }
  for(let i=0;i<2100;i++){
    const d=rand(4,27),x=bend(d)+pick(sides)*widthAt(d)*pow(rand(),.71);
    const r=.022+pow(rand(),5)*.08;
    place(pebble,bare,pick([0x7d684f,0x93775d,0xad9476,0x756658,0xbba589]),x,.034,-d,r*1.32,r*.52,r,rand(-.2,.2),rand(0,PI));
  }
  // Tufts have bent tips and darker roots. A single blade cluster is shared
  // across both shoulders of the road.
  const blade=(()=>{
    const p=[],c=[],indices=[];
    for(let k=0;k<6;k++){
      const a=k*2.4,x=.13*sin(a),z=.13*cos(a),r=rand(.012,.035),h=rand(.16,.43);
      const w=r*cos(a),d=r*sin(a),i=p.length/3;
      if(k%2){
        p.push(x-w,0,z+d,x+w,0,z-d,x*1.76,h,z*1.76);
        indices.push(i,i+1,i+2);
        c.push(.26,.29,.22,.26,.29,.22,1.02,1.1,.82);
        continue;
      }
      p.push(x-w,0,z+d,x+w,0,z-d,x*1.35-w*.68,h*.6,z*1.35+d*.68,x*1.35+w*.68,h*.6,z*1.35-d*.68,x*2.23,h,z*2.23);
      indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
      c.push(.25,.29,.22,.25,.29,.22,.78,.81,.69,.78,.81,.69,1.16,1.09,.79);
    }
    return indexed(p,indices,null,c);
  })();
  // Grass sways in the wind: the vertex shader bends each blade by its height,
  // with a gust wave rolling across the meadow from the instance position.
  const greens=new T.MeshStandardMaterial({roughness:.92,side:T.DoubleSide,vertexColors:true});
  greens.onBeforeCompile=shader=>{
    shader.uniforms.uSway=sway
    shader.vertexShader='uniform float uSway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 ip=instanceMatrix[3].xz;
      #else
        vec2 ip=vec2(0.);
      #endif
      float gust=.55+.45*sin(uSway*.7+ip.x*.11-ip.y*.07);
      float bend=(sin(uSway*1.9+ip.x*.8+ip.y*.5)+.45*sin(uSway*3.3+ip.x*1.7))*gust;
      float h2=position.y*position.y;
      transformed.x+=bend*h2*1.25;
      transformed.z+=bend*h2*.55;`)
  }
  greens.customProgramCacheKey=()=>'sway'
  for(let i=0;i<6350;i++){
    const d=rand(5,46),edge=pow(rand(),1.45)*5-1.14,x=bend(d)+pick(sides)*(widthAt(d)+edge);
    const size=rand(.48,1.4)*clamp(1+edge,.25,1.28);
    const y=.025+clamp((edge+.62)*.23)*(.21+1.51*field(x*.26,d*.16));
    place(blade,greens,pick([0x6f9a34,0x86b23c,0x75a03a,0x5c8a2c,0x9cc049,0xb4c35a]),x,y,-d,size,size*rand(.72,1.38),size,.06,rand(0,TAU));
  }
  // A lush layer of tall grass on the shoulders, thick enough to hide boots.
  const tall=(()=>{
    const p=[],c=[],indices=[];
    for(let k=0;k<9;k++){
      const a=k*2.4+rand(-.3,.3),x=.16*sin(a),z=.16*cos(a),r=rand(.018,.04),h=rand(.42,.85),lean=rand(1.6,2.6);
      const w=r*cos(a),d=r*sin(a),i=p.length/3;
      p.push(x-w,0,z+d,x+w,0,z-d,x*1.4-w*.6,h*.55,z*1.4+d*.6,x*1.4+w*.6,h*.55,z*1.4-d*.6,x*lean,h,z*lean);
      indices.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4);
      c.push(.22,.3,.16,.22,.3,.16,.72,.86,.55,.72,.86,.55,1.18,1.16,.78);
    }
    return indexed(p,indices,null,c);
  })();
  for(let i=0;i<4200;i++){
    const d=rand(4.5,46),edge=rand(.1,7.5)*pow(rand(),.6),x=bend(d)+pick(sides)*(widthAt(d)+edge);
    const size=rand(.7,1.35)*clamp(.55+edge*.25,.55,1.3);
    const y=.02+clamp((edge+.62)*.23)*(.21+1.51*field(x*.26,d*.16));
    place(tall,greens,pick([0x6aa236,0x7fb83e,0x5e962f,0x93c447,0x4f8628]),x,y,-d,size,size*rand(.8,1.3),size,.05,rand(0,TAU));
  }


  // A fir bough is a curved fan of progressively finer twigs. Painted needles
  // and torn edges are alpha tested, letting light and the sky show through.
  // Keep the sunlit break in the trees independent of grass density.
  const treeSeed=3746131275;
  setSeed(treeSeed);
  const needles=textureCanvas(384,256,(g,w,h)=>{
    g.lineCap='round';
    function line(x,y,X,Y,width,c){
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=width;g.stroke();
    }
    line(192,251,189,10,6,'#65513b');
    for(let i=0;i<62;i++){
      const t=i/62,x=192+sin(i*.25)*5,y=246-t*232;
      const s=i%2?-1:1,l=(1-t)**.64*rand(98,176),X=x+l*s,Y=y-rand(24,102)*(1-.51*t);
      const shade=rand(39,69);
      line(x,y,X,Y,2,'#756343');
      for(let j=0;j<20;j++){
        const u=j/20,xx=mix(x,X,u),yy=mix(y,Y,u),length=(1-u)*24+7;
        const dx=rand(-5,10)+length*.65*s,dy=rand(-1,.6)*length;
        const c='hsl('+rand(70,115)+',17%,'+(shade+u*18)+'%)';
        line(xx,yy,xx+dx,yy+dy,rand(3,10),c);
        for(let q=0;q<5;q++){
          const f=q/5;
          line(xx+dx*f,yy+dy*f,xx+dx*f+s*rand(-4,16),yy+dy*f-rand(6,14),1.8,c);
        }
      }
    }
  });
  const foliage=new T.MeshStandardMaterial({map:needles,alphaTest:.43,side:T.DoubleSide,roughness:.94,shadowSide:T.DoubleSide});
  const bough=indexed([-.13,0,0,.13,0,0,-.51,-.155,.56,0,-.096,.56,.51,-.155,.56,-.24,-.08,1,.24,-.08,1],
    [0,3,1,0,2,3,1,3,4,2,5,3,3,5,6,3,6,4],[.37,0,.63,0,0,.5,.5,.5,1,.5,.19,1,.81,1]);
  const trunkGeo=new T.CylinderGeometry(.24,1,1,9,3),logGeo=new T.CylinderGeometry(.91,1,1,10,2);
  const firPalette=[0x526c4a,0x3e634b,0x7a854d,0x5d7445];
  function fir(x,d,h){
    const tint=new T.Color(pick(firPalette)),near=d<24&&Math.abs(x)<11;
    const R=h*rand(.021,.038),root=rand(-.4,.12),depth=near?12:9;
    place(trunkGeo,bark,0x866445,x,h*.48+root,-d,R,h,R,0,rand(0,TAU),rand(-.038,.038),near);
    for(let i=0;i<depth;i++){
      const t=i/depth,L=h*(.046+.202*(1-t)**.76);
      const n=near?8:6;
      for(let j=0;j<n;j++){
        const a=i*1.91+TAU*j/n+rand(-.23,.23),r=L*rand(.77,1.21);
        const c=tint.clone().multiplyScalar(rand(.78,1.23)+t*.54);
        place(bough,foliage,c,x,root+h*(.24+.76*t)+rand(-.12,.12),-d,r*.94,r*.87,r,rand(-.12,.26)-.94*t*t,a,rand(-.69,.69),near);
      }
    }
    for(let j=0;j<3;j++)place(bough,foliage,tint,x,root+h*.88,-d,h*.09,h*.1,h*.167,-1.24,j*2.1,.08,near);
  }
  // Backlit, fine-needled pine silhouettes beyond the two detailed stands.
  const pineAtlas=textureCanvas(256,512,(ctx,w,h)=>{
    ctx.lineCap='round';
    function twig(x,y,u,v,r,shade){
      ctx.strokeStyle='rgb('+shade+','+(shade+9)+','+shade+')';
      ctx.lineWidth=r;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    twig(128,7,128,512,7,77);
    for(let i=0;i<141;i++){
      const t=i/141,s=i%2?1:-1,x=127+rand(-2,2),y=11+t*425;
      const r=(4+116*t**.78)*rand(.5,1),u=x+s*r;
      const v=y+rand(-.16,.33)*r-8;
      twig(x,y,u,v,rand(2,6),90);
      for(let j=0;j<34;j++){
        const a=j/35,px=mix(x,u,a),py=mix(y,v,a)+sin(a*PI)*r*.13;
        const len=(5+rand(.15,.37)*r)*(1-.33*a),dx=s*len*.49,dy=rand(-1,.88)*len;
        const tone=Math.floor(80+a*59+rand(0,52));
        twig(px,py,px+dx,py+dy,rand(2,9),tone);
        for(let k=0;k<6;k++){
          const l=k/6,ex=px+l*dx,ey=py+l*dy;
          twig(ex,ey,ex+rand(1,9)*s,ey+rand(-11,6),rand(1,3),tone+16);
        }
      }
    }
  });
  const farBark=new T.MeshStandardMaterial({map:pineAtlas,alphaTest:.36,roughness:1});
  const distantFir=new T.PlaneGeometry(1,1);
  for(let i=0;i<300;i++){
    const d=rand(21,55),x=rand(-36,36);
    if(d<49&&Math.abs(x)<widthAt(d)+2)continue;
    const h=rand(3.4,7.25)+clamp((d-40)*.25,0,3.5);
    place(distantFir,farBark,pick(firPalette),x,h*.5-.4,-d,h*rand(.36,.59),h,1,0,-Math.atan2(x,d),rand(-.08,.08));
  }
  setSeed(treeSeed+92);
  const flowerGeo=new T.OctahedronGeometry(1,0),stemGeo=new T.CylinderGeometry(.65,1,1,3,1,true);
  for(const s of sides){
    for(let i=0;i<26;i++){
      const d=6.3+i*1.41+rand(-.5,.6);
      const x=i%3===0?rand(8.18,9.6):rand(10,17.5);
      if((d<25&&i>0)||x>10)fir(s*Math.max(x,widthAt(d)+2.4),d,rand(5.4,9.3));
    }
    for(let i=0;i<90;i++){
      const d=rand(6,31),x=bend(d)+s*(widthAt(d)+rand(.52,4.9)),size=rand(.15,.83);
      place(rockGeo,stoneMat,pick([0x908b72,0x837e64,0x988d83,0x716c60]),x,.08,-d,size*1.43,size*rand(.72,1.7),size,rand(-.65,.65),rand(0,PI),.1,true);
      for(let j=0;j<6;j++){
        const r=rand(.45,1.42)*size;
        place(bough,foliage,pick([0x98a245,0x758638,0x698043]),x+.57,.25,-d+.5,r*.53,r,r,-rand(.34,1.24),j*1.05);
      }
    }
    for(let i=0;i<58;i++){
      const d=rand(6,24),x=bend(d)+s*(widthAt(d)+rand(-.65,.97));
      const c=pick([0xc6a751,0xeee0c8,0xdab652,0xe4dcc1,0xb8a5a2]);
      for(let j=0;j<rand(3,9);j++){
        const xx=x+rand(-.35,.35),z=-d+rand(-.29,.29),height=rand(.16,.48);
        place(stemGeo,bare,0x62763c,xx,height*.5,z,.009,height,.009);
        place(flowerGeo,bare,c,xx,height,z,.052,.034,.057,rand(-.2,.5),1,.32);
      }
      if(i%5===0){
        place(logGeo,bare,0xc8b596,x,.13,-d,.065,.27,.069);
        place(rockGeo,bare,0x975139,x,.286,-d,.17,.086,.165);
      }
    }
    for(let n=0;n<2;n++){
      const start=7.68+n*10+(s===1?1.05:0);
      for(let i=0;i<5;i++){
        const d=start+i*1.79,x=laneX(s,d)+s*2.7;
        place(logGeo,bark,0x886546,x,.51,-d,.107,rand(1.05,1.34),.117,.035,i,rand(-.13,.13),true);
        if(i!==4)for(const y of [.41,.82]){
          place(logGeo,bark,0x9c7353,x-.041*s,y,-d-.895,.074,1.9,.084,PI*.5+rand(-.045,.045),s*.045,0,true);
        }
      }
    }
  }


  // Mortar courses wrap around the round towers. The near parapet uses separate
  // dressed stones, a recessed mortar bed, lichen and irregular capstones.
  const masonryMap=textureCanvas(768,768,(g,w,h)=>{
    g.fillStyle='#706859';g.fillRect(0,0,w,h);
    for(let row=0;row<18;row++)for(let i=-1;i<=9;i++){
      const x=(i+.5*(row%2))*w/9,y=row*h/18;
      g.fillStyle='hsl('+rand(27,50)+',8%,'+rand(56,77)+'%)';
      g.beginPath();g.roundRect(x+1.6,y+1.4,w/9-3,h/18-2.8,rand(2,5));g.fill();
      g.fillStyle='#fffce743';g.fillRect(x+6,y+2,w/9-13,1.8);
    }
    for(let i=0;i<62000;i++){g.fillStyle=pick(['#2f211525','#ffefcf26']);g.fillRect(rand()*w,rand()*h,rand(1,4),rand(1,4))}
  });
  const towerMat=new T.MeshStandardMaterial({map:masonryMap,bumpMap:masonryMap,bumpScale:.17,roughness:.94});
  const slate=new T.MeshStandardMaterial({color:0x273544,roughness:.69,metalness:.18});
  const flagFabric=textureCanvas(128,192,(g,w,h)=>{
    g.fillStyle='#a21e15';g.fillRect(0,0,w,h);
    g.strokeStyle='#e6c37f';g.lineWidth=4;g.strokeRect(7,7,w-14,h-14);
    g.fillStyle='#edcf8e';
    for(let i=0;i<8;i++){
      g.save();g.translate(64,88);g.rotate(i*PI/4);g.beginPath();g.moveTo(-7,-10);g.lineTo(0,i%2?-30:-43);g.lineTo(7,-10);g.fill();g.restore();
    }
    g.beginPath();g.arc(64,88,9,0,TAU);g.fill();
  });
  const banner=new T.MeshStandardMaterial({map:flagFabric,roughness:.96,side:T.DoubleSide});
  const citadel=group(land);
  function tower(x,d,H,r){
    const p=group(citadel,x,0,-d);
    const drum=mesh(p,new T.CylinderGeometry(r*.93,r*1.06,H,32),towerMat,0,H*.5,0);
    drum.receiveShadow=true;
    for(const y of [H-.15,H-.52,H-2.53]){
      mesh(p,new T.CylinderGeometry(r*1.09,r*1.03,.18,32),0x948670,0,y,0);
    }
    for(let k=0;k<6;k++){
      const a=(k-2.5)*.531;
      const light=group(p,r*.958*sin(a),H-1.46,r*.958*cos(a));light.rotation.y=a;
      stone(light,0x302c25,0,0,0,.32,.84,.11,.055);
      ball(light,0x302c25,0,.42,0,.16,.21,.057);
      stone(light,0xb5a689,0,-.47,0,.46,.103,.23,.025);
    }
    const roofH=r*2.25;
    for(let i=0;i<6;i++){
      const a=i/6,b=(i+1)/6;
      mesh(p,new T.CylinderGeometry(r*(1-b)*1.13,r*(1-a)*1.26,roofH/6+.03,32),slate,0,H+roofH*(a+1/12),0);
    }
    const tip=H+roofH;
    mesh(p,new T.CylinderGeometry(.036,.068,1.92,8),0x6e532d,0,tip+.73,0);
    ball(p,0xd6af6c,0,tip+1.72,0,.094);
    const f=new T.PlaneGeometry(1,1,16,2),v=f.attributes.position;
    for(let i=0;i<v.count;i++){
      const t=v.getX(i)+.5,y=v.getY(i);
      v.setXYZ(i,1.94*t,y*(1-.33*t)+.18*sin(t*5.6)-.18*t,.19*sin(9*t));
    }
    f.computeVertexNormals();
    mesh(p,f,banner,0,tip+1.17,0);
    mesh(p,new T.PlaneGeometry(.85,2.17),banner,0,H-3.67,r*.994);
  }
  tower(-20,46,8,2);tower(-23,48,6,1.6);tower(20,46,7,1.8)
  for(const s of sides)stone(citadel,towerMat,s*25,2.6,-47,10.2,5.8,1.6,.1)
  // Bake the immobile towers by material, preserving normals and masonry UVs.
  {
    const batches=new Map();
    citadel.updateMatrixWorld(true);
    citadel.traverse(m=>{
      if(!m.isMesh)return;
      const g=m.geometry,n=g.getAttribute('normal'),p=g.getAttribute('position'),uv=g.getAttribute('uv');
      const normalMatrix=new T.Matrix3().getNormalMatrix(m.matrixWorld),v=V();
      if(!batches.has(m.material))batches.set(m.material,{p:[],n:[],uv:[],indices:[]});
      const b=batches.get(m.material),first=b.p.length/3;
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);b.p.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);b.n.push(v.x,v.y,v.z);
        b.uv.push(uv.getX(i),uv.getY(i));
      }
      for(let i=0;i<(g.index?.count??p.count);i++)b.indices.push(first+(g.index?g.index.getX(i):i));
    });
    citadel.clear();
    for(const [material,b] of batches){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setIndex(b.indices);
      mesh(citadel,g,material).receiveShadow=true;
    }
  }
  const block=roundedBox(1,1,1,.067);
  const cap=roundedBox(1,1,1,.047);
  const wallColors=[0x969387,0xa29b8a,0x9a9382,0x8b8b84,0x878983];
  const wall=group(land);
  stone(wall,0x46453c,0,3.56,-1.73,11,1.02,1.01,.04).receiveShadow=true;
  for(let i=-7;i<=7;i++){
    const x=i*.79;
    for(let j=0;j<3;j++){
      const y=[3.41,3.794,4.113][j],hh=[.4,.34,.281][j];
      place(j===2?cap:block,stoneMat,pick(wallColors),x+(j===1?.397:0),y+rand(-.009,.009),-1.768,.776,hh,j===2?1.27:1.11,0,rand(-.015,.015),0,true);
    }
    if(i%2!==0){
      const cx=i*1.213;
      place(block,stoneMat,pick(wallColors),cx,4.425,-1.948,.625,.46,.768,0,.01*i,0,true);
      place(cap,stoneMat,0xb5ad9a,cx,4.725,-1.949,.695,.169,.841,0,.012*i,0,true);
      for(let j=0;j<20;j++){
        const x0=cx+rand(-.301,.301),z=-1.95+rand(-.38,.38);
        place(pebble,bare,pick([0x646348,0x757147,0x847d61,0x726e5f]),x0,4.809,z,rand(.005,.026),.002,rand(.004,.025));
      }
    }
  }
  // A shallow ford and three timber decks follow the lane centre lines.
  const water=new T.MeshStandardMaterial({color:0x398999,roughness:.21,metalness:.26,normalMap:earth.normalMap})
  place(block,water,0xffffff,0,-.26,-28,62,.25,4.65)
  for(let j=0;j<120;j++){
    const x=rand(-23,23),d=rand(26,30)
    if(roadDistance(x,d)>2.55)place(cap,bare,0x9ddad6,x,-.12,-d,rand(.16,1.15),.012,.045)
  }
  for(const lane of [-1,0,1]){
    for(let j=0;j<21;j++){
      const d=25+j*.3
      place(block,bark,j%2?0xae8057:0x976c4a,laneX(lane,d),-.045,-d,4.85,.22,.294)
      if(j%5===0)for(const side of sides){
        const x=laneX(lane,d)+side*2.32
        place(logGeo,bark,0x745034,x,.12,-d,.135,1.32,.135)
        place(cap,stoneMat,0xeec17b,x,.79,-d,.31,.11,.31)
      }
    }
  }
  for(const side of sides){
    for(let j=0;j<6;j++){
      const d=32+j*1.6,x=laneX(side*.5,d)
      for(let k=0;k<(j%3===0?5:j%3);k++)
        place(block,stoneMat,k%2?0xb7ab8d:0x938977,x,.27+k*.55,-d,1.24,.54,1.29,0,.08*k,.035,true)
      place(rockGeo,stoneMat,0x958e78,x+side,.26,-d,.66,.48,.56)
    }
  }
  finishLand();
  land.traverse(o=>{if(o.isMesh)o.material.onBeforeCompile=limitHighlights});
  return {land,sky,skyNoise,sway,crater:createCrater(terrain,groundCover)}
}
