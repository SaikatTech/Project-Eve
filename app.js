const face=document.querySelector('#face');
const settings=document.querySelector('#settings');
const caption=document.querySelector('#caption');
const hint=document.querySelector('#hint');
const statusLine=document.querySelector('#speechStatus');
const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
let recognition=null,listening=false,wakeEnabled=true,armed=false,voices=[],cameraStream=null,speaking=false,speechPaused=false,restartTimer,wakeBuffer='',wakeTimer;

function setMood(mood){face.className=`face mood-${mood}`;face.setAttribute('aria-label',`Eve is ${mood}`)}
function resumeRecognition(){if(!listening||speechPaused||!recognition)return;clearTimeout(restartTimer);restartTimer=setTimeout(()=>{try{recognition.start()}catch(error){if(error.name==='InvalidStateError')return;listening=false;document.querySelector('#listenButton').textContent='⌁  Start listening';statusLine.textContent=`Could not restart listening: ${error.name||'browser error'}. Tap to retry.`}},450)}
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
function answer(question){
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

function makeRecognition(){
  if(!SpeechRecognition){statusLine.textContent='Speech recognition is unavailable here. Try updated Chrome and Google Speech Services.';return null}
  const instance=new SpeechRecognition();instance.lang=document.querySelector('#recognitionLanguage').value;instance.continuous=!/Android/i.test(navigator.userAgent);instance.interimResults=true;instance.maxAlternatives=3;
  instance.onstart=()=>{listening=true;statusLine.textContent=`Listening for “Hey Eve” · ${instance.lang}`;document.querySelector('#listenButton').textContent='◌  Stop listening';hint.textContent='Listening for “Hey Eve”';setMood('listening')};
  instance.onerror=event=>{if(event.error==='aborted'&&speechPaused)return;const messages={ 'not-allowed':'Microphone blocked. Allow it for this site and for Chrome in Android settings.','service-not-allowed':'Speech service unavailable. Check Google Speech Services and try Chrome.','network':'Speech service needs an internet connection.','no-speech':'No speech heard; restarting the listener…','audio-capture':'Microphone is busy or unavailable.','language-not-supported':`This speech service does not support ${instance.lang}. Try English (United States).`};statusLine.textContent=messages[event.error]||`Listener issue: ${event.error}. Retrying…`;if(['not-allowed','service-not-allowed','audio-capture','language-not-supported'].includes(event.error)){listening=false;document.querySelector('#listenButton').textContent='⌁  Start listening';hint.textContent='Tap once to retry';}};
  instance.onend=()=>{if(listening&&!speechPaused)resumeRecognition();else if(!listening){hint.textContent='Tap once to wake Eve';setMood('idle')}};
  instance.onresult=event=>{
    let finalText='',partial='';for(let i=event.resultIndex;i<event.results.length;i++){const text=event.results[i][0].transcript;if(event.results[i].isFinal)finalText+=text;else partial+=text}
    if(partial&&/hey eve|hello eve/i.test(partial))setMood('curious');if(!finalText)return;
    const text=finalText.trim();
    if(!wakeEnabled){answer(text);return}
    if(!armed){
      const combined=`${wakeBuffer} ${text}`.trim();
      const wakeMatch=combined.match(/\b(?:hey|hello)[, ]+eve\b/i);
      if(!wakeMatch){wakeBuffer=text.slice(-60);clearTimeout(wakeTimer);wakeTimer=setTimeout(()=>wakeBuffer='',1800);return}
      const rest=combined.slice(wakeMatch.index+wakeMatch[0].length).replace(/^[,.! ]+/,'').trim();wakeBuffer='';clearTimeout(wakeTimer);
      if(rest){armed=false;answer(rest)}else{armed=true;statusLine.textContent='Eve heard you. Go ahead!';hint.textContent='I’m listening…';say('Hi! What would you like to know?','curious')}
    }else if(armed){armed=false;answer(text)}
  };
  return instance;
}
function startListening(){
  if(!SpeechRecognition){makeRecognition();return}
  if(!recognition)recognition=makeRecognition();if(!recognition)return;
  recognition.lang=document.querySelector('#recognitionLanguage').value;listening=true;
  try{recognition.start()}catch(error){listening=false;document.querySelector('#listenButton').textContent='⌁  Start listening';statusLine.textContent=error.name==='InvalidStateError'?'Listener is already starting. Wait a moment.':`Could not start listening: ${error.name||'browser error'}. Tap to retry.`}
}
function stopListening(){listening=false;armed=false;speechPaused=false;wakeBuffer='';clearTimeout(wakeTimer);clearTimeout(restartTimer);try{recognition?.abort()}catch{}document.querySelector('#listenButton').textContent='⌁  Start listening';statusLine.textContent='Listening is off.';hint.textContent='Tap once to wake Eve';setMood('idle')}
document.querySelector('#recognitionLanguage').onchange=()=>{if(listening){stopListening();startListening()}};
document.querySelector('#listenButton').onclick=()=>listening?stopListening():startListening();
document.querySelector('#wakeToggle').onclick=event=>{wakeEnabled=!wakeEnabled;event.currentTarget.classList.toggle('on',wakeEnabled);event.currentTarget.setAttribute('aria-checked',wakeEnabled);statusLine.textContent=wakeEnabled?'Wake word enabled. Say “Hey Eve”.':'Wake word off. Eve answers the next phrase she hears.'};
document.querySelector('#testVoice').onclick=()=>say('Hello! I’m Eve. It’s so nice to meet you.','happy');
document.querySelector('#checkSpeech').onclick=async()=>{
  const result=document.querySelector('#diagnosticDetails'),summary=document.querySelector('#diagnosticStatus');
  summary.textContent='Checking…';result.textContent='';const lines=[];
  const isChrome=/Chrome\//i.test(navigator.userAgent)&&!/Edg\//i.test(navigator.userAgent);
  lines.push(`Browser: ${isChrome?'Chrome':'not Chrome'}${SpeechRecognition?' · speech API found':' · speech API missing'}`);
  lines.push(`Site: ${window.isSecureContext?'secure (HTTPS)':'not secure — use the GitHub Pages HTTPS link'}`);
  lines.push(`Network: ${navigator.onLine?'connected':'offline'}`);
  lines.push(`Language: ${document.querySelector('#recognitionLanguage').value}`);
  try{const permission=await navigator.permissions?.query({name:'microphone'});if(permission)lines.push(`Mic permission: ${permission.state}`)}catch{}
  try{if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Secure microphone access is unavailable. Open the HTTPS site in Chrome.');const stream=await navigator.mediaDevices.getUserMedia({audio:true});stream.getTracks().forEach(track=>track.stop());lines.push('Mic test: passed');summary.textContent='Microphone ready'}catch(error){lines.push(`Mic test: ${error.name==='NotAllowedError'?'blocked — allow microphone for this site and Chrome in Android settings':error.message||error.name}`);summary.textContent='Microphone needs attention'}
  if(!SpeechRecognition){lines.push('Speech recognition: unsupported in this browser.');summary.textContent='Use Chrome on Android'}
  else if(!navigator.onLine)lines.push('Speech recognition needs internet on this browser.');
  result.textContent=lines.join('\n');
};

// A quick tap wakes Eve; a deliberate hold opens the hidden control panel.
let pressTimer,held=false;const hotspot=document.querySelector('#settingsHotspot');
hotspot.onpointerdown=()=>{held=false;pressTimer=setTimeout(()=>{held=true;openSettings()},850)};
['pointerup','pointerleave','pointercancel'].forEach(type=>hotspot.addEventListener(type,()=>clearTimeout(pressTimer)));
hotspot.onclick=()=>{if(!held&&settings.classList.contains('hidden')&&!speaking){if(!listening&&SpeechRecognition){startListening();say('Hi! I’m Eve. I’m listening now. Just say “Hey Eve” when you’d like to chat.','happy')}else say('Hi! I’m Eve. Say “Hey Eve” if you’d like to chat.','happy')}};
function openSettings(){settings.classList.remove('hidden');stopListening();window.speechSynthesis?.cancel();caption.style.opacity='0'}
document.querySelector('#closeSettings').onclick=()=>{settings.classList.add('hidden');setMood('idle')};
document.querySelector('#fullscreenButton').onclick=()=>document.documentElement.requestFullscreen?.().catch(()=>{});
document.querySelector('#cameraButton').onclick=async event=>{
  if(cameraStream){cameraStream.getTracks().forEach(track=>track.stop());cameraStream=null;document.querySelector('#camera').srcObject=null;document.querySelector('.camera-frame').classList.remove('active');document.querySelector('#cameraEmpty small').textContent='Camera is off';event.currentTarget.textContent='Enable camera';return}
  try{cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});document.querySelector('#camera').srcObject=cameraStream;document.querySelector('.camera-frame').classList.add('active');event.currentTarget.textContent='Turn camera off'}catch{document.querySelector('#cameraEmpty small').textContent='Camera permission unavailable';statusLine.textContent='Allow camera access to preview it here.'}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&listening)stopListening()});
window.addEventListener('beforeunload',()=>cameraStream?.getTracks().forEach(track=>track.stop()));
function blink(){if(!settings.classList.contains('hidden')||speaking||listening)return;face.classList.add('blink');setTimeout(()=>{face.classList.remove('blink');if(Math.random()<.24){setTimeout(()=>{face.classList.add('blink');setTimeout(()=>face.classList.remove('blink'),180)},160)}},180)}
setInterval(blink,3900+Math.random()*3100);
if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
