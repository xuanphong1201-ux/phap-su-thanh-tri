// Time in ms, cutoff frequencies in Hz. The derivative uses raw samples.
export class OneEuro {
  constructor(min=1.45,beta=18,derivative=3){
    this.min=min;this.beta=beta;this.derivative=derivative
  }
  next(x,time){
    const dt=(time-this.time)*.001
    if(!(dt>0)||dt>.25){
      this.speed=0;this.value=x
    }else{
      const k=2*Math.PI*dt
      this.speed+=((x-this.raw)/dt-this.speed)*k*this.derivative/(1+k*this.derivative)
      const rate=k*(this.min+this.beta*Math.abs(this.speed))
      this.value+=(x-this.value)*rate/(1+rate)
    }
    this.time=time;this.raw=x
    return this.value
  }
}
