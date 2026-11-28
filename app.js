const $ = (id) => document.getElementById(id);
const micSelect = $("micSelect"), toggleBtn = $("toggleBtn"), toggleLabel = $("toggleLabel");
let stream = null, context = null, source = null, node = null, gainNode = null, meterFrame = 0, latencyTimer = 0, running = false, installPrompt = null;
const say = (message) => $("message").textContent = message;
const ms = (seconds) => Number.isFinite(seconds) && seconds >= 0 ? (seconds * 1000).toFixed(1) + " ms" : "Unavailable";
function setRunning(value){
  running = value;
  $("statusDot").classList.toggle("on", value);
  $("statusText").textContent = value ? "ENGINE RUNNING" : "ENGINE STOPPED";
  toggleLabel.textContent = value ? "STOP EXPERIMENT" : "START EXPERIMENT";
  toggleBtn.classList.toggle("running", value);
}
async function refreshDevices(){
  try{
    const devices = await navigator.mediaDevices.enumerateDevices();
    const current = micSelect.value;
    micSelect.replaceChildren(new Option("Default microphone", ""));
    devices.filter(d=>d.kind==="audioinput").forEach((d,i)=>micSelect.add(new Option(d.label || `Microphone ${i+1}`,d.deviceId)));
    if([...micSelect.options].some(o=>o.value===current)) micSelect.value=current;
  }catch(e){say("Could not list microphones: "+e.message)}
}
function updateLatency(){
  if(!context || !stream) return;
  const track=stream.getAudioTracks()[0];
  const settings=track?.getSettings?.() || {};
  const capture=Number.isFinite(settings.latency) ? settings.latency : null;
  const base=Number.isFinite(context.baseLatency) ? context.baseLatency : null;
  const output=Number.isFinite(context.outputLatency) ? context.outputLatency : null;
  const renderQuantum=128/context.sampleRate;
  $("captureLatency").textContent=capture===null?"Not reported":ms(capture);
  $("baseLatency").textContent=ms(base);
  $("outputLatency").textContent=ms(output);
  $("quantumLatency").textContent=ms(renderQuantum);
  const knownOutput=(base||0)+(output||0);
  if(capture!==null && base!==null && output!==null){
    $("totalLatency").textContent=ms(capture+base+output);
    $("latencyQuality").textContent="BROWSER ESTIMATE · INPUT + OUTPUT";
  }else{
    $("totalLatency").textContent=ms(knownOutput);
    $("latencyQuality").textContent="PARTIAL ESTIMATE · OUTPUT SIDE ONLY";
  }
  $("latencyDetails").textContent =
    `Route: ${context.sampleRate} Hz · ${context.state} · ${track?.label || "microphone"}`;
}
async function start(){
  if(!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode){say("This browser does not support the required audio features. Try current Chrome over HTTPS.");return}
  try{
    say("Requesting microphone permission…");
    const raw = $("raw").checked;
    const audio = {deviceId: micSelect.value ? {exact:micSelect.value}:undefined,echoCancellation:!raw,noiseSuppression:!raw,autoGainControl:!raw,channelCount:1};
    stream = await navigator.mediaDevices.getUserMedia({audio});
    await refreshDevices();
    context = new AudioContext({latencyHint:"interactive"});
    await context.audioWorklet.addModule("./processor.js");
    source = context.createMediaStreamSource(stream);
    node = new AudioWorkletNode(context,"anc-experiment",{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1],processorOptions:{invert:$("invert").checked}});
    gainNode = context.createGain();
    gainNode.gain.value = Number($("gain").value)/100;
    source.connect(node).connect(gainNode).connect(context.destination);
    node.port.onmessage = (event)=>{
      if(event.data?.type==="polarity"){
        $("polarityStatus").textContent=event.data.inverted?"INVERTED · -1 POLARITY":"NORMAL · +1 POLARITY";
        $("polarityStatus").dataset.inverted=String(event.data.inverted);
      }
      if(event.data?.type==="meter"){
        const level=Math.min(100,Math.round(event.data.rms*260));
        $("meterBar").style.width=level+"%";$("meterValue").textContent=level+"%";
        const expected=event.data.inverted?-1:1;
        const verified=Math.abs(event.data.correlation-expected)<0.001;
        $("polarityStatus").textContent=(event.data.inverted?"INVERTED":"NORMAL")+" · "+(verified?"SIGNAL VERIFIED":"CHECK SIGNAL");
      }
    };
    await context.resume();
    updateLatency();
    latencyTimer=window.setInterval(updateLatency,1000);
    setRunning(true);
    say("Live mic monitor active. Latency figures are browser-reported estimates, not an acoustic measurement.");
  }catch(error){
    await stop();
    say(error.name==="NotAllowedError"?"Microphone permission was denied. Allow it in browser site settings.":error.message||"Could not start audio.");
  }
}
async function stop(){
  if(context){try{await context.close()}catch{}}
  if(stream)stream.getTracks().forEach(t=>t.stop());
  cancelAnimationFrame(meterFrame);window.clearInterval(latencyTimer);latencyTimer=0;
  stream=null;context=null;source=null;node=null;gainNode=null;
  $("meterBar").style.width="0%";$("meterValue").textContent="0%";
  ["captureLatency","baseLatency","outputLatency","quantumLatency","totalLatency"].forEach(id=>$(id).textContent="—");
  $("latencyQuality").textContent="START THE ENGINE TO CHECK";
  $("latencyDetails").textContent="Browser APIs do not expose a true microphone-to-ear measurement.";
  setRunning(false);
}
toggleBtn.addEventListener("click",()=>running?stop():start());
$("gain").addEventListener("input",e=>{$("gainValue").textContent=e.target.value+"%";if(gainNode)gainNode.gain.setTargetAtTime(Number(e.target.value)/100,context.currentTime,.015)});
$("invert").addEventListener("change",e=>{if(node)node.port.postMessage({invert:e.target.checked})});
$("raw").addEventListener("change",()=>{if(running)say("Input processing setting applies next time you start. Stop and restart to apply it.")});
$("refreshBtn").addEventListener("click",refreshDevices);
micSelect.addEventListener("change",()=>{if(running)say("Microphone selection applies next time you start. Stop and restart to switch inputs.")});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("installBtn").hidden=false});
$("installBtn").addEventListener("click",async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;$("installBtn").hidden=true});
if("serviceWorker" in navigator) window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
if(!window.isSecureContext)say("Microphone access requires HTTPS (or localhost).");
refreshDevices();