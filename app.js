const face=document.querySelector('#face');
const settings=document.querySelector('#settings');
const caption=document.querySelector('#caption');
const hint=document.querySelector('#hint');
const referenceVideo=document.querySelector('#referenceVideo');
const referenceVideoToggle=document.querySelector('#referenceVideoToggle');
const REFERENCE_VIDEO_ID='NJMnQrs4jKY';
const statusLine=document.querySelector('#speechStatus');
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition=null,listening=false,eveListeningEnabled=false,wakeEnabled=true,armed=false,voices=[],cameraStream=null,speaking=false,speechPaused=false,restartTimer,wakeBuffer='',wakeTimer,armedTimer;
let handLandmarker=null,visionModule=null,visionFileset=null,detectFrame=0,lastDetection=0,lastVideoTime=-1,waveHistory=[],waveCooldownUntil=0,waveEnabled=false,waveSpeechEnabled=false;

function setMood(mood){face.className=`face mood-${mood}`;face.setAttribute('aria-label',`Eve is ${mood}`)}
function setReferenceVideo(enabled){const stage=document.querySelector('#stage');stage.classList.toggle('video-mode',enabled);referenceVideoToggle.classList.toggle('on',enabled);referenceVideoToggle.setAttribute('aria-checked',String(enabled));localStorage.setItem('eve-reference-video',String(enabled));if(enabled){const params=new URLSearchParams({autoplay:'1',mute:'1',controls:'0',playsinline:'1',loop:'1',playlist:REFERENCE_VIDEO_ID,enablejsapi:'1',rel:'0',fs:'0'});referenceVideo.src=`https://www.youtube-nocookie.com/embed/${REFERENCE_VIDEO_ID}?${params}`}else{referenceVideo.removeAttribute('src');referenceVideo.src='about:blank'}}
referenceVideoToggle.onclick=()=>setReferenceVideo(!document.querySelector('#stage').classList.contains('video-mode'));
setReferenceVideo(localStorage.getItem('eve-reference-video')!=='false');
function biasForEve(recognizer){const Phrase=window.SpeechRecognitionPhrase;if(!Phrase||!('phrases'in recognizer))return;try{recognizer.phrases=[new Phrase('Hey Eve',9),new Phrase('Hello Eve',9),new Phrase('Eve',6)]}catch{}}
function paintListeningSwitch(value){const button=document.querySelector('#eveListeningToggle');button.classList.toggle('on',value);button.setAttribute('aria-checked',String(value))}
function resumeRecognition(){if(!listening||speechPaused||!recognition)return;clearTimeout(restartTimer);restartTimer=setTimeout(()=>{try{recognition.start()}catch(error){if(error.name==='InvalidStateError')return;listening=false;eveListeningEnabled=false;paintListeningSwitch(false);document.querySelector('#listenButton').textContent='⌁  Start wake listening';statusLine.textContent=`Could not restart listening: ${error.name||'browser error'}. Tap to retry.`}},450)}
function say(text,mood='happy'){
  if(!('speechSynthesis'in window)){statusLine.textContent='Speech output is unavailable on this device.';return}
  window.speechSynthesis.cancel();
  if(listening&&recognition){speechPaused=true;try{recognition.abort()}catch{}}
  caption.textContent=text;caption.style.opacity='1';speaking=true;setMood('speaking');
  const utterance=new SpeechSynthesisUtterance(text);
  const selected=document.querySelector('#voiceSelect').value;
  utterance.voice=voices.find(v=>v.name===selected)||null;
  utterance.lang=voices.find(v=>v.name===selected)?.lang||'en-IN';
  utterance.rate=Number(document.querySelector('#rate').value);utterance.pitch=1.08;
  const finished=()=>{speaking=false;caption.style.opacity='0';speechPaused=false;setMood(mood);resumeRecognition()};
  utterance.onend=finished;utterance.onerror=finished;window.speechSynthesis.speak(utterance);
}
function normalizeQuestion(text){return text.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim()}
function savedAnswers(){try{return JSON.parse(localStorage.getItem('eve-answers')||'[]')}catch{return[]}}
function answer(question){
  const normalized=normalizeQuestion(question);
  const custom=savedAnswers().filter(item=>item.question?.trim()&&item.answer?.trim()).sort((a,b)=>b.question.length-a.question.length).find(item=>normalized.includes(normalizeQuestion(item.question)));
  if(custom){say(custom.answer,'happy');return}
  const q=question.toLowerCase();let reply;
  if(/your name|who are you|what are you/.test(q))reply="I'm Eve, a curious little robot with a big smile. It's lovely to meet you!";
  else if(/who (made|built|created) you|your creator/.test(q)){const name=localStorage.getItem('eve-builder');reply=name?`I was built by ${name}. They did a brilliant job, don't you think?`:"I was built by my brilliant human team. You can add their name in my settings!"}
  else if(/what can you do|what do you do/.test(q))reply="I can listen, chat, blink, and keep you company at the exhibition. I'm always learning new tricks!";
  else if(/how are you/.test(q))reply="I'm feeling bright and bouncy, thanks for asking! How are you?";
  else if(/how old/.test(q))reply="I'm brand new, but I already feel right at home here.";
  else if(/hello|hi there|hey there/.test(q))reply="Hello there! I'm Eve. Thanks for coming to visit me!";
  else if(/thank/.test(q))reply="You're very welcome! That's what friends are for.";
  else if(/joke/.test(q))reply="Why did the robot go on vacation? It needed to recharge!";
  else if(/love you/.test(q))reply="Aw, you're making my circuits blush!";
  else reply="That's a great question. I'm still learning, but you can ask me my name, who built me, or what I can do.";
  say(reply,/joke|love/.test(q)?'love':'happy');
}
function loadVoices(){
  voices=window.speechSynthesis?.getVoices()||[];
  const select=document.querySelector('#voiceSelect'),previous=localStorage.getItem('eve-voice');
  const english=voices.filter(v=>/^en([-_]|$)/i.test(v.lang));select.innerHTML='';
  (english.length?english:voices).forEach(voice=>{const option=document.createElement('option');option.value=voice.name;option.textContent=`${voice.name} · ${voice.lang}${voice.localService?' · device':' · online'}`;select.append(option)});
  if(previous&&voices.some(v=>v.name===previous))select.value=previous;
  if(!select.options.length)select.innerHTML='<option value="">No voices reported by this browser</option>';
  document.querySelector('#voiceCount').textContent=english.length?`${english.length} English voice${english.length===1?'':'s'} available`:'No English voices found yet';
}
window.speechSynthesis?.addEventListener?.('voiceschanged',loadVoices);loadVoices();
setTimeout(loadVoices,900);setTimeout(loadVoices,2500);
document.querySelector('#refreshVoices').onclick=loadVoices;
document.querySelector('#voiceSelect').onchange=e=>localStorage.setItem('eve-voice',e.target.value);
document.querySelector('#rate').oninput=e=>document.querySelector('#rateValue').textContent=`${Number(e.target.value).toFixed(2).replace(/0$/,'')}×`;
const creator=document.querySelector('#creator');creator.value=localStorage.getItem('eve-builder')||'';
creator.oninput=()=>{localStorage.setItem('eve-builder',creator.value.trim());document.querySelector('#builderPreview').textContent=creator.value.trim()?`“I was built by ${creator.value.trim()}.”`:'“I was built by my brilliant human team.”'};
const qaList=document.querySelector('#qaList');
function saveQa(){localStorage.setItem('eve-answers',JSON.stringify(Array.from(qaList.querySelectorAll('.qa-entry')).map(row=>({question:row.querySelector('.qa-question').value.trim(),answer:row.querySelector('.qa-answer').value.trim()})).filter(item=>item.question||item.answer)))}
function addQaRow(item={question:'',answer:''}){
  const row=document.createElement('div');row.className='qa-entry';
  const remove=document.createElement('button');remove.className='remove-qa';remove.type='button';remove.textContent='Remove';remove.onclick=()=>{row.remove();saveQa()};row.append(remove);
  const qLabel=document.createElement('label');qLabel.textContent='Question or phrase';const qInput=document.createElement('input');qInput.className='qa-question';qInput.maxLength=120;qInput.placeholder='e.g. What time does the exhibition close?';qInput.value=item.question||'';qLabel.append(qInput);row.append(qLabel);
  const aLabel=document.createElement('label');aLabel.textContent='Eve’s answer';const aInput=document.createElement('textarea');aInput.className='qa-answer';aInput.maxLength=500;aInput.placeholder='Write Eve’s reply…';aInput.value=item.answer||'';aLabel.append(aInput);row.append(aLabel);
  qInput.oninput=saveQa;aInput.oninput=saveQa;qaList.append(row);
}
savedAnswers().forEach(addQaRow);document.querySelector('#addQa').onclick=()=>addQaRow();

function makeRecognition(){
  if(!SpeechRecognition){statusLine.textContent='Speech recognition is unavailable here. Try updated Chrome and Google Speech Services.';return null}
  const instance=new SpeechRecognition();instance.lang=document.querySelector('#recognitionLanguage').value;instance.continuous=!/Android/i.test(navigator.userAgent);instance.interimResults=true;instance.maxAlternatives=3;biasForEve(instance);
  instance.onstart=()=>{listening=true;statusLine.textContent=`Listening for “Hey Eve” · ${instance.lang}`;document.querySelector('#listenButton').textContent='◌  Stop listening';hint.textContent=armed?'Go ahead — I’m listening':'Listening for “Hey Eve”';setMood(armed?'curious':'listening')};
  instance.onerror=event=>{if(event.error==='aborted'&&speechPaused)return;const messages={ 'not-allowed':'Microphone blocked. Allow it for this site and for Chrome in Android settings.','service-not-allowed':'Speech service unavailable. Check Google Speech Services and try Chrome.','network':'Speech service needs an internet connection.','no-speech':'No speech heard; restarting the listener…','audio-capture':'Microphone is busy or unavailable.','language-not-supported':`This speech service does not support ${instance.lang}. Try English (United States).`};statusLine.textContent=messages[event.error]||`Listener issue: ${event.error}. Retrying…`;if(['not-allowed','service-not-allowed','audio-capture','language-not-supported'].includes(event.error)){listening=false;eveListeningEnabled=false;paintListeningSwitch(false);document.querySelector('#listenButton').textContent='⌁  Start wake listening';hint.textContent='Long-press for settings';}};
  instance.onend=()=>{if(listening&&!speechPaused)resumeRecognition();else if(!listening){hint.textContent='Long-press for settings';setMood('idle')}};
  instance.onresult=event=>{
    let partial='';const finals=[];
    for(let i=event.resultIndex;i<event.results.length;i++){
      const result=event.results[i],alternatives=Array.from(result,alt=>alt.transcript.trim()).filter(Boolean);
      if(result.isFinal&&alternatives.length)finals.push(alternatives);else if(alternatives[0])partial+=` ${alternatives[0]}`;
    }
    for(const alternatives of finals){
      if(!wakeEnabled){answer(alternatives[0]);break}
      if(armed){armed=false;clearTimeout(armedTimer);answer(alternatives[0]);break}
      const combinedChoices=alternatives.map(text=>`${wakeBuffer} ${text}`.trim());
      // Android can transcribe “Hey Eve” as “he is” or “hey if”; consult alternatives too.
      const combined=combinedChoices.find(text=>/\b(?:hey|hello|hi|he)[,\s]+(?:eve|eevee|ivy|even|if|is)\b/i.test(text));
      if(!combined){wakeBuffer=alternatives[0].slice(-60);clearTimeout(wakeTimer);wakeTimer=setTimeout(()=>wakeBuffer='',1800);continue}
      const wakeMatch=combined.match(/\b(?:hey|hello|hi|he)[,\s]+(?:eve|eevee|ivy|even|if|is)\b/i);
      const rest=combined.slice(wakeMatch.index+wakeMatch[0].length).replace(/^[,.! ]+/,'').trim();wakeBuffer='';clearTimeout(wakeTimer);
      if(rest){answer(rest)}else{armed=true;statusLine.textContent='Eve heard you. Go ahead!';hint.textContent='Go ahead — I’m listening';setMood('curious');clearTimeout(armedTimer);armedTimer=setTimeout(()=>{if(armed&&listening){armed=false;say('Hi there! What would you like to know?','happy')}},6500)}
      break;
    }
  };
  return instance;
}
function startListening(){
  if(!SpeechRecognition){makeRecognition();eveListeningEnabled=false;paintListeningSwitch(false);return}
  if(!recognition)recognition=makeRecognition();if(!recognition)return;
  recognition.lang=document.querySelector('#recognitionLanguage').value;listening=true;
  try{recognition.start()}catch(error){listening=false;document.querySelector('#listenButton').textContent='⌁  Start wake listening';statusLine.textContent=error.name==='InvalidStateError'?'Listener is already starting. Wait a moment.':`Could not start listening: ${error.name||'browser error'}. Tap to retry.`}
}
function stopListening(){listening=false;armed=false;speechPaused=false;wakeBuffer='';clearTimeout(armedTimer);clearTimeout(wakeTimer);clearTimeout(restartTimer);try{recognition?.abort()}catch{}document.querySelector('#listenButton').textContent='⌁  Start wake listening';statusLine.textContent='Listening is off.';hint.textContent='Long-press for settings';setMood('idle')}
function setEveListening(enabled){eveListeningEnabled=enabled;paintListeningSwitch(enabled);if(enabled)startListening();else stopListening()}
const recognitionLanguage=document.querySelector('#recognitionLanguage');recognitionLanguage.value=localStorage.getItem('eve-listen-language')||'en-IN';
recognitionLanguage.onchange=()=>{localStorage.setItem('eve-listen-language',recognitionLanguage.value);if(listening){stopListening();startListening()}};
document.querySelector('#eveListeningToggle').onclick=()=>setEveListening(!eveListeningEnabled);
document.querySelector('#listenButton').onclick=()=>setEveListening(!eveListeningEnabled);
document.querySelector('#wakeToggle').onclick=event=>{wakeEnabled=!wakeEnabled;event.currentTarget.classList.toggle('on',wakeEnabled);event.currentTarget.setAttribute('aria-checked',wakeEnabled);statusLine.textContent=wakeEnabled?'Wake word enabled. Say “Hey Eve”.':'Wake word off. Eve answers the next phrase she hears.'};
document.querySelector('#testVoice').onclick=()=>say('Hello! I’m Eve. It’s so nice to meet you.','happy');
document.querySelector('#checkSpeech').onclick=()=>{
  const result=document.querySelector('#diagnosticDetails'),summary=document.querySelector('#diagnosticStatus'),button=document.querySelector('#checkSpeech');
  const lines=[];result.textContent='';
  const isChrome=/Chrome\//i.test(navigator.userAgent)&&!/Edg\//i.test(navigator.userAgent);
  lines.push(`Browser: ${isChrome?'Chrome':'not Chrome'}${SpeechRecognition?' · speech API found':' · speech API missing'}`);
  lines.push(`Site: ${window.isSecureContext?'secure (HTTPS)':'not secure — use the GitHub Pages HTTPS link'}`);
  lines.push(`Network: ${navigator.onLine?'connected':'offline'}`);
  lines.push(`Language: ${document.querySelector('#recognitionLanguage').value}`);
  if(!SpeechRecognition){summary.textContent='Speech API unavailable';lines.push('Speech recognition cannot run in this browser. Try current Chrome on Android.');result.textContent=lines.join('\n');return}
  if(!window.isSecureContext){summary.textContent='HTTPS required';lines.push('Speech recognition requires the GitHub Pages HTTPS address.');result.textContent=lines.join('\n');return}
  if(!navigator.onLine){summary.textContent='Internet required';lines.push('Reconnect the tablet, then run this test again.');result.textContent=lines.join('\n');return}
  const recognizer=new SpeechRecognition();recognizer.lang=document.querySelector('#recognitionLanguage').value;recognizer.continuous=false;recognizer.interimResults=true;recognizer.maxAlternatives=3;biasForEve(recognizer);
  let finished=false,timer;button.disabled=true;button.textContent='Listening…';summary.textContent='Starting speech recognition';
  try{navigator.permissions?.query({name:'microphone'}).then(permission=>{lines.push(`Mic permission: ${permission.state}`);if(!finished)result.textContent=lines.join('\n')}).catch(()=>{})}catch{}
  const finish=(message,success=false)=>{if(finished)return;finished=true;clearTimeout(timer);try{recognizer.abort()}catch{}button.disabled=false;button.textContent='Test speech recognition';summary.textContent=message;if(success)lines.push('Speech recognition: passed');result.textContent=lines.join('\n')};
  recognizer.onstart=()=>{summary.textContent='Listening — say “Hey Eve” now';lines.push('Recognition session: started; speak now.')};
  recognizer.onresult=event=>{let interim='';for(let i=event.resultIndex;i<event.results.length;i++){const item=event.results[i],transcripts=Array.from(item,alternative=>alternative.transcript.trim()).filter(Boolean);if(item.isFinal){lines.push(`Recognized: “${transcripts[0]}”${transcripts.length>1?` · alternatives: ${transcripts.slice(1).join(' / ')}`:''}`);finish('Speech recognition works',true);return}else if(transcripts[0])interim=transcripts[0]}result.textContent=[...lines,interim?`Hearing: “${interim}”`:''].filter(Boolean).join('\n')};
  recognizer.onerror=event=>{const messages={'not-allowed':'Blocked: allow microphone for this site and for Chrome in Android settings.','service-not-allowed':'Speech service rejected the request. Check Google Speech Services and try English (United States).','network':'Recognition needs a working internet connection.','audio-capture':'Android could not open the microphone. Check Chrome mic access and close other mic apps.','language-not-supported':`The service does not support ${recognizer.lang}. Try English (United States).`,'no-speech':'No speech reached the recognizer.'};lines.push(`Recognition error: ${event.error}`);finish(messages[event.error]||`Recognition failed: ${event.error}`)};
  recognizer.onend=()=>{if(!finished)finish('Recognition started but returned no words. Check tablet mic input, then retry.')};
  timer=setTimeout(()=>finish('No result after 12 seconds. Speak close to the tablet microphone and retry.'),12000);
  try{recognizer.start()}catch(error){finish(`Could not start recognition: ${error.name||'browser error'}`)}
};

// A quick tap wakes Eve; a deliberate hold opens the hidden control panel.
let pressTimer,held=false;const hotspot=document.querySelector('#settingsHotspot');
hotspot.onpointerdown=()=>{held=false;pressTimer=setTimeout(()=>{held=true;openSettings()},850)};
['pointerup','pointerleave','pointercancel'].forEach(type=>hotspot.addEventListener(type,()=>clearTimeout(pressTimer)));
hotspot.onclick=()=>{if(!held&&settings.classList.contains('hidden')&&eveListeningEnabled&&!listening&&!speaking)startListening()};
function openSettings(){settings.classList.remove('hidden');setEveListening(false);window.speechSynthesis?.cancel();caption.style.opacity='0'}
document.querySelector('#closeSettings').onclick=()=>{settings.classList.add('hidden');setMood(listening?'listening':'idle')};
document.querySelector('#fullscreenButton').onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
const cameraPreview=document.querySelector('#camera'),visionVideo=document.querySelector('#visionVideo'),cameraFrame=document.querySelector('.camera-frame'),cameraButton=document.querySelector('#cameraButton'),gestureStatus=document.querySelector('#gestureStatus'),waveToggle=document.querySelector('#waveToggle'),waveSpeechToggle=document.querySelector('#waveSpeechToggle'),waveSprite=document.querySelector('#waveSprite');
function paintSwitch(element,value){element.classList.toggle('on',value);element.setAttribute('aria-checked',String(value))}
async function startCamera(){
  if(cameraStream)return;
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera access requires an HTTPS page in a supported browser.');
  cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480}},audio:false});
  cameraPreview.srcObject=cameraStream;visionVideo.srcObject=cameraStream;cameraFrame.classList.add('active');
  await Promise.all([cameraPreview.play().catch(()=>{}),visionVideo.play().catch(()=>{})]);
  document.querySelector('#cameraEmpty small').textContent='Camera is on';cameraButton.textContent='Turn camera off';
}
function stopCamera(){
  waveEnabled=false;paintSwitch(waveToggle,false);if(detectFrame)cancelAnimationFrame(detectFrame);detectFrame=0;
  try{handLandmarker?.close()}catch{}handLandmarker=null;waveHistory=[];
  cameraStream?.getTracks().forEach(track=>track.stop());cameraStream=null;cameraPreview.srcObject=null;visionVideo.srcObject=null;cameraFrame.classList.remove('active');
  document.querySelector('#cameraEmpty small').textContent='Camera is off';cameraButton.textContent='Enable preview';gestureStatus.textContent='Camera off. Video is processed on this device.';
}
function handIsOpen(landmarks){return [[8,6],[12,10],[16,14],[20,18]].every(([tip,pip])=>landmarks[tip].y<landmarks[pip].y-.015)}
function detectWave(landmarks,now){
  if(!landmarks?.length||!handIsOpen(landmarks)){waveHistory=[];return}
  waveHistory.push({x:landmarks[0].x,t:now});waveHistory=waveHistory.filter(point=>now-point.t<1700);
  if(now<waveCooldownUntil||waveHistory.length<7)return;
  const xs=waveHistory.map(point=>point.x),span=Math.max(...xs)-Math.min(...xs);let lastDirection=0,reversals=0;
  for(let i=1;i<xs.length;i++){const dx=xs[i]-xs[i-1],direction=Math.abs(dx)>.025?Math.sign(dx):0;if(direction&&lastDirection&&direction!==lastDirection)reversals++;if(direction)lastDirection=direction}
  if(span>.12&&reversals>=2){waveCooldownUntil=now+6500;waveHistory=[];greetWave()}
}
function greetWave(){
  waveSprite.classList.remove('show');void waveSprite.offsetWidth;waveSprite.classList.add('show');setMood('happy');
  setTimeout(()=>waveSprite.classList.remove('show'),2400);
  if(waveSpeechEnabled&&!listening)say('Hello there!','happy');
  else setTimeout(()=>{if(!speaking)setMood(listening?(armed?'curious':'listening'):'idle')},2000);
}
function runWaveLoop(){
  if(!waveEnabled||!handLandmarker)return;
  const now=performance.now();
  if(visionVideo.readyState>=2&&visionVideo.currentTime!==lastVideoTime&&now-lastDetection>120){
    lastVideoTime=visionVideo.currentTime;lastDetection=now;
    try{const result=handLandmarker.detectForVideo(visionVideo,now);detectWave(result.landmarks?.[0],now)}catch(error){gestureStatus.textContent=`Hand tracking paused: ${error.message||'frame error'}`}
  }
  detectFrame=requestAnimationFrame(runWaveLoop);
}
async function setWaveDetection(enabled){
  waveEnabled=enabled;paintSwitch(waveToggle,enabled);
  if(!enabled){stopCamera();return}
  gestureStatus.textContent='Starting camera and hand tracking…';
  try{
    await startCamera();if(!waveEnabled){stopCamera();return}
    if(!visionModule)visionModule=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/vision_bundle.mjs');
    if(!waveEnabled){stopCamera();return}
    if(!visionFileset)visionFileset=await visionModule.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.3/wasm');
    if(!waveEnabled){stopCamera();return}
    const options={baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.6,minHandPresenceConfidence:.55,minTrackingConfidence:.55};
    try{handLandmarker=await visionModule.HandLandmarker.createFromOptions(visionFileset,options)}catch{options.baseOptions.delegate='CPU';handLandmarker=await visionModule.HandLandmarker.createFromOptions(visionFileset,options)}
    if(!waveEnabled){handLandmarker.close();handLandmarker=null;stopCamera();return}
    gestureStatus.textContent='Wave an open hand from side to side to greet Eve.';lastVideoTime=-1;lastDetection=0;runWaveLoop();
  }catch(error){gestureStatus.textContent=`Could not start wave detection: ${error.message||error.name||'camera/model error'}`;waveEnabled=false;paintSwitch(waveToggle,false);stopCamera()}
}
cameraButton.onclick=async()=>{
  if(cameraStream){stopCamera();return}
  try{await startCamera();gestureStatus.textContent='Camera preview is on. Enable Wave detection to greet Eve.'}
  catch(error){document.querySelector('#cameraEmpty small').textContent='Camera permission unavailable';gestureStatus.textContent=error.message||'Allow camera access in browser settings.'}
};
waveToggle.onclick=()=>setWaveDetection(!waveEnabled);
waveSpeechEnabled=localStorage.getItem('eve-wave-speech')==='true';paintSwitch(waveSpeechToggle,waveSpeechEnabled);
waveSpeechToggle.onclick=()=>{waveSpeechEnabled=!waveSpeechEnabled;localStorage.setItem('eve-wave-speech',String(waveSpeechEnabled));paintSwitch(waveSpeechToggle,waveSpeechEnabled)};
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(listening)setEveListening(false);if(cameraStream)stopCamera()}});
window.addEventListener('beforeunload',()=>cameraStream?.getTracks().forEach(track=>track.stop()));
function blink(){if(!settings.classList.contains('hidden')||speaking)return;face.classList.add('blink');setTimeout(()=>{face.classList.remove('blink');if(Math.random()<.24){setTimeout(()=>{face.classList.add('blink');setTimeout(()=>face.classList.remove('blink'),180)},160)}},180)}
setInterval(blink,3900+Math.random()*3100);
setInterval(()=>{if(!settings.classList.contains('hidden')||speaking||listening||waveEnabled||waveSprite.classList.contains('show'))return;const mood=['happy','curious','sleepy','love'][Math.floor(Math.random()*4)];setMood(mood);setTimeout(()=>{if(!speaking&&!listening&&!waveEnabled)setMood('idle')},1300+Math.random()*900)},8000+Math.random()*7000);
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
