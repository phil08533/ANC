class ANCExperimentProcessor extends AudioWorkletProcessor {
  constructor(options){
    super();
    this.invert=options.processorOptions?.invert!==false;
    this.blocks=0;
    this.port.onmessage=(event)=>{
      if(typeof event.data?.invert==="boolean"){
        this.invert=event.data.invert;
        this.port.postMessage({type:"polarity",inverted:this.invert});
      }
    };
    this.port.postMessage({type:"polarity",inverted:this.invert});
  }
  process(inputs,outputs){
    const input=inputs[0], output=outputs[0];
    if(!output?.[0])return true;
    let sum=0, cross=0, inputPower=0, count=0;
    for(let ch=0;ch<output.length;ch++){
      const src=input[ch]||input[0],dst=output[ch];
      if(!src){dst.fill(0);continue}
      const sign=this.invert?-1:1;
      for(let i=0;i<dst.length;i++){
        const sample=src[i]||0;
        const result=sample*sign;
        dst[i]=result;
        sum+=sample*sample;
        inputPower+=sample*sample;
        cross+=sample*result;
        count++;
      }
    }
    if((this.blocks++%8)===0){
      const correlation=inputPower>1e-12?cross/inputPower:0;
      this.port.postMessage({type:"meter",rms:count?Math.sqrt(sum/count):0,inverted:this.invert,correlation});
    }
    return true;
  }
}
registerProcessor("anc-experiment",ANCExperimentProcessor);
