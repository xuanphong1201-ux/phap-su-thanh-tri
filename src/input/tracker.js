// This worker owns the model and every synchronous detectForVideo call.
const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const model='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

async function start(){
  const {FilesetResolver,HandLandmarker}=await import(base+'/vision_bundle.mjs')
  const files=await FilesetResolver.forVisionTasks(base+'/wasm')
  // GPU inference is several times faster; fall back to CPU where WebGL in a
  // worker is unavailable. Looser thresholds keep tracking hands in dim rooms.
  const options=delegate=>({baseOptions:{modelAssetPath:model,delegate},runningMode:'VIDEO',numHands:2,
    minHandDetectionConfidence:.35,minHandPresenceConfidence:.35,minTrackingConfidence:.35})
  let tracker
  // The first GPU frame compiles shaders (several seconds). Do it now, while
  // the menu shows the loading message, never during play.
  try{
    tracker=await HandLandmarker.createFromOptions(files,options('GPU'))
    const blank=new OffscreenCanvas(640,480)
    blank.getContext('2d').fillRect(0,0,640,480)
    tracker.detectForVideo(blank,1)
  }catch{
    tracker?.close()
    tracker=await HandLandmarker.createFromOptions(files,options('CPU'))
  }
  self.onmessage=({data:{bitmap,time}})=>{
    try{
      const start=performance.now()
      const {landmarks,worldLandmarks,handedness,handednesses}=tracker.detectForVideo(bitmap,time)
      self.postMessage({landmarks,worldLandmarks,handedness:handedness||handednesses,
        time,inference:performance.now()-start,aspect:bitmap.width/bitmap.height})
    }catch{
      self.postMessage({error:true})
    }finally{bitmap.close()}
  }
  self.postMessage({connections:HandLandmarker.HAND_CONNECTIONS})
}
start().catch(()=>self.postMessage({error:true}))
