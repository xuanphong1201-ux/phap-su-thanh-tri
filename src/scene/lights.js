import {T,V} from './common.js'

export function createLights(canvas){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false});
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.13;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(), handsScene=new T.Scene();
  scene.fog=new T.FogExp2(0xd2e2ec,.0118);
  const camera=new T.PerspectiveCamera(50,1,.24,185);
  camera.rotation.order='YXZ';
  const height=5.65;
  camera.position.set(0,height,0);
  camera.rotation.x=-.178;
  const handCamera=new T.PerspectiveCamera(48,1,.075,10);
  handsScene.add(handCamera);
  const sun=new T.DirectionalLight(0xffe6bb,3.95);
  sun.target.position.set(0,1,-14);
  sun.position.copy(sun.target.position).add(V(-19,15,7));
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-15,right:15,top:12,bottom:-12,near:1,far:51});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1536,1536);
  sun.shadow.normalBias=.023;
  sun.shadow.bias=-.00023;
  scene.add(sun,sun.target);
  scene.add(new T.HemisphereLight(0xcfe6ff,0x8f8a52,1.12));
  const handSun=sun.clone();
  handSun.intensity=3.1;
  handSun.castShadow=false;handSun.position.set(-4,4,1.4);
  handsScene.add(handSun,new T.HemisphereLight(0xffefd9,0xb79777,1.08));
  const rim=new T.DirectionalLight(0xffebc2,1.55);
  rim.position.set(2,3,-4);handsScene.add(rim);
  return {sun,renderer,scene,handsScene,camera,handCamera,height}
}
