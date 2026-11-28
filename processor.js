class ANCExperimentProcessor extends AudioWorkletProcessor {
  constructor(options){
    super();
    this.invert=options.processorOptions?.invert!==false;
    this.blocks=0;
    this.port.onmessage=(event)=>{if(typeof event.data?.invert==="boolean")this.invert=event.data.invert};
  }
  process(inputs,outputs){
    const input=inputs[0], output=outputs[0];
    if(!output?.[0])return true;
    let sum=0,count=0;
    for(let ch=0;ch<output.length;ch++){
      const src=input[ch]||input[0],dst=output[ch];
      if(!src){dst.fill(0);continue}
      const sign=this.invert?-1:1;
      for(let i=0;i<dst.length;i++){const sample=src[i]||0;dst[i]=sample*sign;sum+=sample*sample;count++}
    }
    if((this.blocks++%8)===0)this.port.postMessage({rms:count?Math.sqrt(sum/count):0});
    return true;
  }
}
registerProcessor("anc-experiment",ANCExperimentProcessor);