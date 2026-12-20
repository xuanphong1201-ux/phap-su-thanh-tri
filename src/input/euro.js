// Time in ms, cutoff frequencies in Hz. The derivative uses raw samples.
export class OneEuro {
  constructor(min=1.45,beta=28,derivative=3){
    this.min=min;this.beta=beta;this.derivative=derivative
  }
  next(x,time){
    const dt=(time-this.time)*.001
    if(!(dt>0)||dt>.25){
      this.speed=0;this.value=x
    }else{
      const k=2*Math.PI*dt
      this.speed+=((x-this.raw)/dt-this.speed)*k*this.derivative/(1+k*this.derivative)
      // Ramp in the extra responsiveness above the stationary jitter band.
      const speed=Math.abs(this.speed)
      const rate=k*(this.min+this.beta*speed*Math.min(1,speed/.25))
      this.value+=(x-this.value)*rate/(1+rate)
    }
    this.time=time;this.raw=x
    return this.value
  }
}
