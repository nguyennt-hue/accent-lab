'use strict';
/* Accent Lab: Azure Speech listens to every sound; the coach voice is an American Azure voice.
   The Azure key stays in this browser and goes only to Microsoft. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pad=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(+v)?null:+v;
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,monthKey=()=>dayKey().slice(0,7);
const SDK=window.SpeechSDK||null;
const SPK='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const FREE={stt:5*3600,tts:500000};

/* ---------- saved data (this phone only) ---------- */
const DEF=()=>({voice:'en-US-AvaNeural',rate:1,snd:true,att:[],ph:{},wd:{},days:{},use:{},mine:[],pos:{}});
let S=DEF();
try{const j=obj(JSON.parse(localStorage.getItem('al-state')));S={...DEF(),...j,att:arr(j.att),ph:obj(j.ph),wd:obj(j.wd),days:obj(j.days),use:obj(j.use),mine:arr(j.mine).map(String),pos:obj(j.pos)}}catch(e){}
const save=()=>{try{localStorage.setItem('al-state',JSON.stringify(S))}catch(e){toast('This phone’s storage is full.')}};
let KEY={key:'',region:''};try{KEY={...KEY,...obj(JSON.parse(localStorage.getItem('al-key')))}}catch(e){}
const hasKey=()=>!!(SDK&&KEY.key&&KEY.region);
function use(kind,amt){const m=monthKey(),u=S.use[m]||(S.use[m]={stt:0,tts:0});u[kind]=(+u[kind]||0)+amt;const k=Object.keys(S.use).sort();while(k.length>13)delete S.use[k.shift()];save()}

const REGIONS=[['eastus','East US'],['eastus2','East US 2'],['westus','West US'],['westus2','West US 2'],['westus3','West US 3'],['centralus','Central US'],['northcentralus','North Central US'],['southcentralus','South Central US'],['canadacentral','Canada Central'],['brazilsouth','Brazil South'],['northeurope','North Europe'],['westeurope','West Europe'],['uksouth','UK South'],['francecentral','France Central'],['germanywestcentral','Germany West Central'],['switzerlandnorth','Switzerland North'],['swedencentral','Sweden Central'],['southeastasia','Southeast Asia'],['eastasia','East Asia'],['japaneast','Japan East'],['japanwest','Japan West'],['koreacentral','Korea Central'],['centralindia','Central India'],['australiaeast','Australia East'],['uaenorth','UAE North'],['southafricanorth','South Africa North']];

/* ---------- lessons (shared with the Speaking Coach) ---------- */
const n1=x=>Array.isArray(x)?{t:String(x[0]||''),s:String(x[1]||'')}:typeof x==='string'?{t:x,s:''}:{t:String(obj(x).t||''),s:String(obj(x).s||'')};
const LESSONS=arr(window.LESSONS).map(l=>({...l,s:arr(l.s).map(n1)}));
const GROUPS=arr(window.GROUPS).length?window.GROUPS:[['y','Your sentences']];
const WARM=['flapt','rhythm','r','linking','tune','reduce','vowels','stress','small','th','groups','contr','quiett','rl','phrase','ed','vw','work'];
const dnum=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const warmFor=(d=new Date())=>WARM[(dnum(d)+3)%WARM.length];
function allSets(){const L=[...LESSONS];
  L.push({id:'mine',g:'y',name:'My sentences',tip:'Your own sentences: things you say at work, your self-introduction, anything you want to say well.',s:S.mine.map(t=>({t,s:''}))});
  const tw=Object.entries(S.wd).filter(([,v])=>arr(v)[1]>=1&&v[0]/v[1]<75).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).slice(0,12).map(([w])=>({t:w,s:''}));
  if(tw.length)L.push({id:'tricky',g:'y',name:'My tricky words',tip:'The single words that scored lowest for you. Say each one slowly first, then at normal speed.',s:tw});
  return L}
let setId=S.pos.set||warmFor(),idx=+S.pos.i||0;
const curSet=()=>{const L=allSets();return L.find(x=>x.id===setId)||L.find(x=>x.id===warmFor())||L[0]};
const cur=()=>{const st=curSet();return st.s[clamp(idx,0,Math.max(0,st.s.length-1))]||null};
function snd(s){return String(s||'').split(/([A-Z][A-Z'’]*[A-Z]|[‿|↗↘])/).map((p,i)=>{if(i%2===0)return esc(p);if(p==='‿')return'<span class="lk">‿</span>';if(p==='|')return'<span class="tg">|</span>';if(p==='↗'||p==='↘')return`<span class="ar">${p}</span>`;return`<b class="st">${esc(p)}</b>`}).join('')}

/* ---------- sounds: what each one is and how to make it ---------- */
const PH={'θ':['th in think','Put the tip of your tongue between your teeth and blow. No voice.'],'ð':['th in this','Tongue tip between your teeth, then buzz.'],
'ɹ':['r in red','Pull your tongue back and up without touching the roof of your mouth. Round your lips a little.'],'r':['r in red','Pull your tongue back and up without touching the roof of your mouth. Round your lips a little.'],
'l':['l in light','Touch the tip of your tongue behind your top teeth. At the end of a word, lift the back of your tongue too.'],'v':['v in very','Top teeth on your bottom lip, and buzz.'],'w':['w in we','Round your lips like a kiss. Your teeth don’t touch anything.'],
'f':['f in fish','Top teeth on your bottom lip, and blow. No voice.'],'z':['z in zoo','Buzz like a bee. Don’t let it turn into s.'],'s':['s in see','A clean hiss with your tongue behind your top teeth.'],
'ʃ':['sh in she','Push your lips forward and blow.'],'ʒ':['s in measure','Like sh, but with your voice on.'],'tʃ':['ch in chair','A quick t and sh together.'],'dʒ':['j in job','A quick d and zh together, with voice.'],
'ɾ':['t in water','The quick American t between vowels: tap your tongue tip once behind your top teeth, like a soft d. Water → WAH-der.'],'ʔ':['t in button','Stop the air in your throat instead of a full t: button → BUH-n.'],'ŋ':['ng in sing','Lift the back of your tongue. Don’t add a hard g at the end.'],'n':['n in no','Tongue tip behind your top teeth; the air goes through your nose.'],'m':['m in me','Close your lips and hum.'],
'h':['h in hat','A soft breath of air before the vowel.'],'j':['y in yes','A quick “ee” glide into the vowel.'],'p':['p in pen','Close your lips, then pop them open with a puff of air.'],'b':['b in bed','Close your lips, then open them with voice.'],
't':['t in top','Tongue tip behind your top teeth, then release. Between vowels Americans tap it softly, like a quick d (water → WAH-der).'],'d':['d in dog','Tongue tip behind your top teeth, with voice. Say it clearly at the end of a word.'],
'k':['k in cat','Lift the back of your tongue, then release with a puff of air.'],'ɡ':['g in go','Lift the back of your tongue, with voice.'],'g':['g in go','Lift the back of your tongue, with voice.'],
'i':['ee in see','Smile a little and make it long.'],'ɪ':['i in sit','Short and relaxed. Don’t smile like “ee”.'],'eɪ':['ay in day','Start at “e” and glide to “ee”.'],'ɛ':['e in bed','Mouth half open, short.'],
'æ':['a in cat','Drop your jaw and spread your lips: wider than the e in bed.'],'ɑ':['o in hot','Open your mouth wide and relax: “aah”.'],'ɔ':['aw in law','Open your mouth and round your lips a little.'],
'oʊ':['o in go','Start at “o”, then round your lips toward “oo”.'],'ʊ':['oo in book','Short, with relaxed lips.'],'u':['oo in food','Round your lips and make it long.'],'ʌ':['u in cup','Short and relaxed, mouth a little open.'],
'ə':['a in about','Very short and weak: “uh”. Most unstressed syllables use this sound.'],'ɝ':['er in her','Pull your tongue back and round your lips a little. One sound, no vowel before it.'],'ɚ':['er in water','A short, weak “er” with your tongue pulled back.'],
'aɪ':['i in time','Start at “ah” and glide to “ee”.'],'aʊ':['ow in now','Start at “ah” and glide to “oo”.'],'ɔɪ':['oy in boy','Start at “aw” and glide to “ee”.']};
const PH_LESSON={'θ':'th','ð':'th','ɹ':'r','r':'r','ɝ':'r','ɚ':'r','l':'rl','v':'vw','w':'vw','æ':'vowels','ɛ':'vowels','ɪ':'vowels','i':'vowels','ʊ':'vowels','u':'vowels','ɑ':'vowels','ʌ':'vowels','t':'flapt','ɾ':'flapt','ʔ':'quiett','d':'ed'};
const phName=p=>PH[p]?PH[p][0]:'';

/* ---------- status, toast ---------- */
let R=null,scoring=false,loading=0,playing=null;
function lamp(){const s=R&&!R.stopped?'Listening…':scoring?'Scoring your sounds…':loading?'Loading the voice…':playing?'Playing…':'Ready';$('#status').textContent=s;$('#lamp').classList.toggle('lit',!!(R&&!R.stopped)||!!playing)}
let toastT;function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),4200)}
function needSetup(){toast('First connect your Azure Speech key in Setup.');show('setup')}

/* ---------- Azure ---------- */
const cfg=()=>SDK.SpeechConfig.fromSubscription(KEY.key,KEY.region);
function cancelInfo(r){try{const d=SDK.CancellationDetails.fromResult(r);return{code:d.ErrorCode,msg:d.errorDetails||''}}catch(e){return{code:-1,msg:''}}}
function errText(e){const c=e&&e.code,m=String(e&&e.msg||'');const E=SDK?SDK.CancellationErrorCode:{};
  if(c===E.AuthenticationFailure||c===E.Forbidden||/401|403|auth/i.test(m))return'Azure didn’t accept your key or region. Check them in Setup.';
  if(c===E.TooManyRequests||/429|quota/i.test(m))return'Azure says “too many requests”. On the free tier this means this month’s free hours are used up, or two tries overlapped. Wait a moment and try again.';
  if(c===E.ConnectionFailure||c===E.ServiceTimeout||/network|connect|websocket/i.test(m))return'Can’t reach Azure. Check your internet connection and try again.';
  return'Azure had a problem'+(m?': '+m.slice(0,140):'.')}

/* ---------- audio out ---------- */
let AC=null;
const ac=()=>{if(!AC){const C=window.AudioContext||window.webkitAudioContext;AC=new C()}return AC};
const audioMode=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
function stopPlay(){const p=playing;playing=null;if(p){try{p.src.stop()}catch(e){}if(p.btn)p.btn.classList.remove('on')}lamp()}
async function playBuf(buf,btn){stopPlay();const a=ac();audioMode('playback');try{await a.resume()}catch(e){}
  const src=a.createBufferSource();src.buffer=buf;src.connect(a.destination);const me={src,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  src.onended=()=>{if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};src.start()}
const xmlEsc=s=>String(s).replace(/[<>&'"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;',"'":'&apos;','"':'&quot;'}[c]));
const ttsCache=new Map();
function synth(text,rate){const k=S.voice+'|'+rate+'|'+text;if(ttsCache.has(k))return ttsCache.get(k);
  const pr=Math.round((rate-1)*100);
  const ssml=`<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="${xmlEsc(S.voice)}"><prosody rate="${pr>=0?'+':''}${pr}%">${xmlEsc(text)}</prosody></voice></speak>`;
  const p=new Promise((ok,bad)=>{const c=cfg();c.speechSynthesisOutputFormat=SDK.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;const sy=new SDK.SpeechSynthesizer(c,null);
    sy.speakSsmlAsync(ssml,r=>{try{sy.close()}catch(e){}
      if(r.reason===SDK.ResultReason.SynthesizingAudioCompleted){use('tts',text.length);ac().decodeAudioData(r.audioData.slice(0)).then(ok,()=>bad({msg:'could not play the audio'}))}else bad(cancelInfo(r))},
      e=>{try{sy.close()}catch(x){}bad({msg:String(e)})})});
  ttsCache.set(k,p);p.catch(()=>ttsCache.delete(k));return p}
let speakTok=0;
async function speak(text,btn,rate){if(!text)return;if(!hasKey()){needSetup();return}
  if(btn&&playing&&playing.btn===btn){stopPlay();return}
  stopPlay();const tok=++speakTok;loading++;lamp();
  try{const buf=await synth(text,rate||+S.rate||1);if(tok===speakTok&&!R)await playBuf(buf,btn)}catch(e){toast(errText(e))}finally{loading--;lamp()}}

/* ---------- listening: microphone → Azure pronunciation assessment ---------- */
function resampler(from){let pos=0,last=0,lp=0;const step=from/16000,a=Math.min(1,1-Math.exp(-2*Math.PI*7000/from));
  return x=>{const f=new Float32Array(x.length);for(let i=0;i<x.length;i++){lp+=a*(x[i]-lp);f[i]=lp}
    const out=[];while(pos<f.length-1){const i=Math.floor(pos),t=pos-i,u=i<0?last:f[i],v=f[i+1];out.push(u+(v-u)*t);pos+=step}
    pos-=f.length;last=f[f.length-1];const o=new Int16Array(out.length);for(let i=0;i<out.length;i++)o[i]=clamp(Math.round(out[i]*32767),-32768,32767);return o}}
function meter(db){const m=$('#meter');const lv=clamp((db+60)/45,0,1);[...m.children].forEach((b,i)=>{const k=1-Math.abs(i-3)/4;b.style.height=(4+22*lv*k*(.7+.3*Math.random())).toFixed(0)+'px'})}
function setMic(state){const b=$('#mic'),t=$('#micTxt');b.classList.toggle('on',state==='rec');b.disabled=state==='scoring';$('#meter').hidden=state!=='rec';
  t.textContent=state==='rec'?'Listening… it stops when you finish':state==='scoring'?'Scoring your sounds…':'Tap, then say it';
  b.setAttribute('aria-label',state==='rec'?'Stop listening':'Tap, then say the sentence');lamp()}
async function micClick(){
  if(R&&!R.stopped){stopRec('tap');return}
  if(scoring)return;
  if(!hasKey()){needSetup();return}
  const x=cur();if(!x){toast('Add a sentence first.');return}
  stopPlay();const a=ac();a.resume().catch(()=>{});audioMode('play-and-record');
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}
  catch(e){audioMode('playback');toast(e&&e.name==='NotAllowedError'?'The microphone is blocked. In Safari, tap “aA” in the address bar → Website Settings → Microphone → Allow.':'Couldn’t open the microphone.');return}
  try{await a.resume()}catch(e){}
  const src=a.createMediaStreamSource(stream),sp=a.createScriptProcessor(4096,1,1),mute=a.createGain();mute.gain.value=0;src.connect(sp);sp.connect(mute);mute.connect(a.destination);
  const push=SDK.AudioInputStream.createPushStream(SDK.AudioStreamFormat.getWaveFormatPCM(16000,16,1));
  const c=cfg();c.speechRecognitionLanguage='en-US';c.outputFormat=SDK.OutputFormat.Detailed;
  c.setProperty(SDK.PropertyId.Speech_SegmentationSilenceTimeoutMs,'1500');c.setProperty(SDK.PropertyId.SpeechServiceConnection_InitialSilenceTimeoutMs,'10000');
  const reco=new SDK.SpeechRecognizer(c,SDK.AudioConfig.fromStreamInput(push));
  const pa=new SDK.PronunciationAssessmentConfig(x.t,SDK.PronunciationAssessmentGradingSystem.HundredMark,SDK.PronunciationAssessmentGranularity.Phoneme,true);
  pa.phonemeAlphabet='IPA';pa.nbestPhonemeCount=5;pa.enableProsodyAssessment=true;pa.applyTo(reco);
  const rs=resampler(a.sampleRate);
  const me=R={x,stream,src,sp,mute,push,reco,chunks:[],sr:a.sampleRate,t0:Date.now(),speech:false,quiet:0,floor:null,sent:0,stopped:false,done:false};
  sp.onaudioprocess=e=>{if(me.stopped)return;const d=new Float32Array(e.inputBuffer.getChannelData(0));me.chunks.push(d);const pcm=rs(d);me.sent+=pcm.length;try{push.write(pcm.buffer)}catch(err){}vad(me,d)};
  reco.recognizeOnceAsync(r=>gotResult(me,r),err=>gotResult(me,null,err));
  $('#result').innerHTML='';setMic('rec')}
/* stop by itself about 1.4 s after you finish speaking */
function vad(me,d){let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];const db=10*Math.log10(s/d.length+1e-12),ms=d.length/me.sr*1000;meter(db);
  me.floor=me.floor===null?db:Math.min(me.floor+.05,db);
  if(db>Math.max(me.floor+15,-55)){me.speech=true;me.quiet=0}else if(me.speech){me.quiet+=ms;if(me.quiet>=1400)stopRec('quiet')}
  const el=Date.now()-me.t0;if(el>25000)stopRec('max');else if(!me.speech&&el>9000)stopRec('none')}
function stopRec(why){const me=R;if(!me||me.stopped)return;me.stopped=true;me.why=why;
  try{me.sp.disconnect();me.src.disconnect();me.mute.disconnect()}catch(e){}
  me.stream.getTracks().forEach(t=>t.stop());audioMode('playback');
  try{me.push.close()}catch(e){}
  use('stt',me.sent/16000);scoring=true;setMic('scoring')}
function gotResult(me,r,err){if(me.done)return;me.done=true;if(!me.stopped)stopRec('result');try{me.reco.close()}catch(e){}
  if(R===me)R=null;scoring=false;setMic('idle');
  const out=$('#result');
  if(err||!r){out.innerHTML=`<p class="err">${esc(errText({msg:String(err||'')}))}</p>`;return}
  if(r.reason===SDK.ResultReason.RecognizedSpeech){let j=null;try{j=JSON.parse(r.properties.getProperty(SDK.PropertyId.SpeechServiceResponse_JsonResult))}catch(e){}
    if(!j){out.innerHTML='<p class="err">Azure’s answer couldn’t be read. Try again.</p>';return}
    const A=norm(j,me.x.t);if(!A.words.length){out.innerHTML='<p class="err">Azure didn’t score any words. Try again a little louder.</p>';return}
    keep(me);record(A,me.x.t);renderResult(A,me);return}
  if(r.reason===SDK.ResultReason.NoMatch){out.innerHTML='<p class="err">I didn’t hear the sentence. Tap the red button, then speak clearly, close to the phone.</p>';return}
  out.innerHTML=`<p class="err">${esc(errText(cancelInfo(r)))}</p>`}

/* the last recording, for playback and the pitch line */
let last=null;
function keep(me){let n=0;for(const c of me.chunks)n+=c.length;const x=new Float32Array(n);n=0;for(const c of me.chunks){x.set(c,n);n+=c.length}last={x,sr:me.sr,buf:null}}
function playMine(btn){if(!last)return;if(!last.buf){const b=ac().createBuffer(1,last.x.length,last.sr);b.getChannelData(0).set(last.x);last.buf=b}
  if(playing&&playing.btn===btn){stopPlay();return}playBuf(last.buf,btn)}

/* ---------- reading Azure's answer (the SDK and REST layouts differ a little) ---------- */
function norm(j,ref){const nb=arr(j.NBest)[0]||{},pa=obj(nb.PronunciationAssessment||nb);
  const sc={pron:num(pa.PronScore),acc:num(pa.AccuracyScore),flu:num(pa.FluencyScore),pro:num(pa.ProsodyScore),com:num(pa.CompletenessScore)};
  const toks=String(ref).split(/\s+/).filter(Boolean);let k=0;
  const words=arr(nb.Words).map(w=>{const p=obj(w.PronunciationAssessment||w),pr=obj(obj(p.Feedback||w.Feedback).Prosody),br=obj(pr.Break),it=obj(pr.Intonation);
    const o={w:String(w.Word||''),acc:num(p.AccuracyScore),err:String(p.ErrorType||'None'),mono:arr(it.ErrorTypes).includes('Monotone'),
      ph:arr(w.Phonemes).map(q=>{const qp=obj(q.PronunciationAssessment||q),nbp=arr(qp.NBestPhonemes);return{p:String(q.Phoneme||''),acc:num(qp.AccuracyScore),said:nbp[0]?String(nbp[0].Phoneme||''):''}})};
    if(o.err!=='Insertion'){const prev=k>0?toks[k-1]||'':'',punct=/[,;:.!?—–-]$/.test(prev);
      /* Azure's break feedback: confidence above 0.75 counts; a missing pause only matters after punctuation */
      o.unexp=!punct&&(num(obj(br.UnexpectedBreak).Confidence)>.75||arr(br.ErrorTypes).includes('UnexpectedBreak')||o.err==='UnexpectedBreak');
      o.miss=punct&&(num(obj(br.MissingBreak).Confidence)>.75||arr(br.ErrorTypes).includes('MissingBreak')||o.err==='MissingBreak');k++}
    if(o.err==='Monotone')o.mono=true;
    return o});
  return{sc,words,heard:String(j.DisplayText||nb.Display||''),mono:words.some(w=>w.mono)}}
const main=sc=>sc.pron??sc.acc??0;
function record(A,t){const s=Math.round(main(A.sc));
  S.att.unshift({t:t.slice(0,200),at:Date.now(),s,sc:A.sc});if(S.att.length>300)S.att.length=300;
  const d=S.days[dayKey()]||(S.days[dayKey()]={n:0,sum:0});d.n++;d.sum+=s;const dk=Object.keys(S.days).sort();while(dk.length>400)delete S.days[dk.shift()];
  for(const w of A.words){if(w.err==='Insertion'||w.acc===null)continue;const key=w.w.toLowerCase().replace(/[^a-z'’-]/g,'');
    if(key){const v=S.wd[key]||(S.wd[key]=[0,0]);v[0]+=w.acc;v[1]++}
    if(w.err!=='Omission')for(const q of w.ph){if(!q.p||q.acc===null)continue;const v=S.ph[q.p]||(S.ph[q.p]=[0,0]);v[0]+=q.acc;v[1]++}}
  const wk=Object.keys(S.wd);if(wk.length>500){wk.sort((a,b)=>S.wd[b][0]/S.wd[b][1]-S.wd[a][0]/S.wd[a][1]);for(const w of wk.slice(0,wk.length-500))delete S.wd[w]}
  save();renderHead()}

/* ---------- showing the result ---------- */
let lastA=null,lastMe=null;
const band=v=>v===null?'':v>=85?'good':v>=60?'ok':'bad';
function renderResult(A,me){lastA=A;lastMe=me;const s=A.sc,m=Math.round(main(s));
  const verdict=m>=90?'Sounds native. Great job!':m>=75?'Very good. Polish the underlined words.':m>=60?'Getting there. Tap the red words to see which sounds to fix.':'Keep going: listen slowly, copy the rhythm, then try again.';
  const bars=[['Sounds','acc','each sound'],['Smooth flow','flu','pauses'],['Rhythm and melody','pro','stress, intonation'],['Every word','com','nothing skipped']];
  const unexp=A.words.filter(w=>w.unexp).map(w=>w.w),miss=A.words.filter(w=>w.miss).map(w=>w.w),om=A.words.filter(w=>w.err==='Omission').map(w=>w.w),ins=A.words.filter(w=>w.err==='Insertion').map(w=>w.w);
  const notes=[];
  if(A.mono)notes.push('Your voice stayed flat (monotone). Make the stressed words higher and longer, and let the end go clearly up or down.');
  if(unexp.length)notes.push(`You paused in the middle of a chunk, before: <b>${unexp.map(esc).join(', ')}</b>. Keep those words flowing.`);
  if(miss.length)notes.push(`Take a short pause at the comma or period, before: <b>${miss.map(esc).join(', ')}</b>.`);
  if(om.length)notes.push(`You skipped: <b>${om.map(esc).join(', ')}</b>.`);
  if(ins.length)notes.push(`Extra words Azure heard: <b>${ins.map(esc).join(', ')}</b>.`);
  const ws=A.words.map((w,i)=>{const cls=w.err==='Omission'?'omit':w.err==='Insertion'?'ins':band(w.acc)||'good';
    return`${w.unexp?'<span class="brk" title="pause here">⏸</span>':''}<button class="wd ${cls}" data-wi="${i}" aria-label="${esc(w.w)}, ${w.err==='Omission'?'skipped':w.acc===null?'':Math.round(w.acc)+' points'}">${esc(w.w)}</button>`}).join('');
  let graph='';try{const P=pattern(me.x.s),G=analyze(last.x,last.sr);if(G&&!G.few)graph=`<h3>Your melody</h3><p class="mute" style="font-size:14px">The line is your pitch, the red dots your beats${P?'; below are the target beats from the sounds-like spelling':''}.</p>${vcSVG(G,P)}`}catch(e){}
  $('#result').innerHTML=`<div class="res">
    <div class="rhead"><div class="ovr"><b>${m}</b><span>overall</span></div><p>${verdict}</p></div>
    <div class="scores">${bars.map(([l,k,h])=>{const v=s[k];return`<div class="bar"><span>${l}<small>${h}</small></span><div class="track"><i style="width:${v===null?0:clamp(v,0,100)}%"></i></div><b>${v===null?'–':Math.round(v)}</b></div>`}).join('')}</div>
    ${notes.map(n=>`<p class="banner">${n}</p>`).join('')}
    <h3>Tap a word to see each sound</h3>
    <div class="wds">${ws}</div>
    <div class="key"><span style="--sw:transparent">good</span><span style="--sw:#e0a020">almost</span><span style="--sw:var(--red)">work on it</span>${unexp.length?'<span style="--sw:transparent">⏸ extra pause</span>':''}</div>
    <div id="wdet"></div>
    <p class="mute" style="font-size:14px;margin-top:10px">Azure heard: “${esc(A.heard)}”</p>
    <div class="row"><button class="btn red" data-act="mine">${SPK}My recording</button><button class="btn" data-act="play2">${SPK}Coach</button><button class="btn ink" data-act="mic2">Try again</button></div>
    ${graph}</div>`;
  let worst=-1,wv=101;A.words.forEach((w,i)=>{if(w.err!=='Insertion'&&w.err!=='Omission'&&w.acc!==null&&w.acc<wv){wv=w.acc;worst=i}});
  if(worst>=0&&wv<85)wordDetail(worst);
  requestAnimationFrame(()=>$('#result').scrollIntoView({behavior:'smooth',block:'start'}))}
function wordDetail(i){const A=lastA;if(!A)return;const w=A.words[i];if(!w)return;$$('.wd').forEach(b=>b.classList.toggle('sel',+b.dataset.wi===i));
  const box=$('#wdet');const head=`<h4>${esc(w.w)} ${w.acc!==null&&w.err!=='Omission'?`<span class="tag">${Math.round(w.acc)}</span>`:''}<button class="spk" data-say="${esc(w.w)}" data-rate=".75" aria-label="Hear it slowly">${SPK}</button></h4>`;
  if(w.err==='Omission'){box.innerHTML=`<div class="wdet">${head}<p>You didn’t say this word. Listen slowly and say every word.</p></div>`;return}
  if(w.err==='Insertion'){box.innerHTML=`<div class="wdet">${head}<p>This word isn’t in the sentence, so it isn’t scored.</p></div>`;return}
  const chips=w.ph.map(q=>{const b=band(q.acc),diff=q.said&&q.said!==q.p&&q.acc!==null&&q.acc<70;
    return`<span class="ph ${b==='good'?'':b}" title="${esc(phName(q.p))}"><b>${esc(q.p)}</b><small>${q.acc===null?'':Math.round(q.acc)}${diff?` · said ${esc(q.said)}`:''}</small></span>`}).join('');
  const weak=w.ph.filter(q=>q.acc!==null&&q.acc<70).sort((a,b)=>a.acc-b.acc).slice(0,3);
  const tips=weak.map(q=>{const P=PH[q.p],said=q.said&&q.said!==q.p?q.said:'';
    return`<li><b class="ipa">/${esc(q.p)}/</b>${P?` as in <b>${esc(P[0].replace(/^[^ ]+ in /,''))}</b> (${esc(P[0].split(' in ')[0])})`:''}: ${esc(P?P[1]:'Listen slowly and copy this sound.')}${said?`<br><span class="mute">You said /<span class="ipa">${esc(said)}</span>/${PH[said]?`, like the ${esc(PH[said][0])}`:''}.</span>`:''}</li>`}).join('');
  box.innerHTML=`<div class="wdet">${head}<p class="lbl" style="margin:8px 0 0">Each sound (out of 100)</p><div class="phs">${chips||'<span class="mute">No sound details for this word.</span>'}</div>
    ${tips?`<ul class="tips">${tips}</ul>`:w.acc!==null&&w.acc<85?'<p style="margin-top:10px;font-size:15px">Each sound is close. The stress or timing may be off: listen slowly and copy the rhythm.</p>':''}</div>`}

/* ---------- pitch line and beats (same as the Speaking Coach's voice check) ---------- */
const pct=(a,q)=>a[Math.min(a.length-1,Math.max(0,Math.floor(a.length*q)))];
const medOf=a=>{const s=[...a].sort((p,q)=>p-q);return s[s.length>>1]};
function analyze(x,sr){
  const lim=Math.min(x.length,Math.round(sr*25)),f=Math.max(1,Math.round(sr/11025)),n=Math.floor(lim/f),y=new Float32Array(n);
  for(let i=0;i<n;i++){let s=0;for(let k=0;k<f;k++)s+=x[i*f+k];y[i]=s/f}
  const r=sr/f,hop=Math.max(1,Math.round(r*.01)),win=Math.round(r*.04),minL=Math.max(2,Math.floor(r/420)),maxL=Math.ceil(r/65),F=[];
  for(let s0=0;s0+win+maxL+1<n;s0+=hop){let e=0;for(let i=0;i<win;i++)e+=y[s0+i]*y[s0+i];F.push({t:(s0+win/2)/r,db:10*Math.log10(e/win+1e-10),hz:0,s0})}
  if(F.length<30)return null;
  const dbs=F.map(q=>q.db).sort((a,b)=>a-b),floor=pct(dbs,.08),peak=pct(dbs,.99);
  if(peak-floor<12)return null;
  const thr=Math.max(floor+.3*(peak-floor),peak-40),sp=F.map(q=>q.db>=thr);
  /* pitch: YIN on the loud frames */
  const d=new Float32Array(maxL+2);
  for(let k=0;k<F.length;k++){if(!sp[k])continue;const s0=F[k].s0;let run=0;d[0]=1;
    for(let tau=1;tau<=maxL+1;tau++){let s=0;for(let i=0;i<win;i++){const v=y[s0+i]-y[s0+i+tau];s+=v*v}run+=s;d[tau]=run>0?s*tau/run:1}
    let tau=-1;for(let j=minL;j<=maxL;j++)if(d[j]<.2){while(j<maxL&&d[j+1]<d[j])j++;tau=j;break}
    if(tau>0){const a=d[tau-1],b=d[tau],c=d[tau+1],den=a-2*b+c,sh=den?(a-c)/(2*den):0;F[k].hz=r/(tau+(Math.abs(sh)<1?sh:0))}}
  /* speech stretches: join tiny gaps, drop blips */
  let runs=[];for(let i=0;i<F.length;){if(!sp[i]){i++;continue}let j=i;while(j<F.length&&sp[j])j++;runs.push([i,j-1]);i=j}
  const mg=[];for(const R of runs){const L=mg[mg.length-1];if(L&&R[0]-L[1]<=7)L[1]=R[1];else mg.push([...R])}
  runs=mg.filter(R=>R[1]-R[0]>=5);if(!runs.length)return null;
  const a=runs[0][0],b=runs[runs.length-1][1],pauses=[];
  for(let k=1;k<runs.length;k++){const t1=F[runs[k-1][1]].t,t2=F[runs[k][0]].t;if(t2-t1>=.22)pauses.push([t1,t2])}
  const speak=Math.max(.3,F[b].t-F[a].t-pauses.reduce((s,p)=>s+p[1]-p[0],0));
  /* clean the pitch line and turn it into semitones around the speaker's own middle */
  const V=[];for(let i=a;i<=b;i++)if(F[i].hz&&sp[i])V.push(i);
  if(V.length<15)return{few:true};
  const med=medOf(V.map(i=>F[i].hz));for(const i of V)if(F[i].hz>med*1.9||F[i].hz<med*.52)F[i].hz=0;
  for(let i=a;i<=b;i++){if(!F[i].hz)continue;const nb=[];for(let j=i-2;j<=i+2;j++)if(F[j]&&F[j].hz)nb.push(F[j].hz);F[i].p=12*Math.log2(medOf(nb)/med)}
  const P=[];for(let i=a;i<=b;i++)if(F[i].p!==undefined)P.push(i);
  if(P.length<15)return{few:true};
  const ps=P.map(i=>F[i].p).sort((p,q)=>p-q),range=pct(ps,.9)-pct(ps,.1);
  /* the end of the sentence: the last 0.6 s of voice */
  const lt=F[P[P.length-1]].t,W=P.filter(i=>F[i].t>=lt-.6).map(i=>F[i].p);let dir='flat',rise=0,fall=0;
  if(W.length>=6){const e=medOf(W.slice(-4)),ws=[...W].sort((p,q)=>p-q);rise=e-pct(ws,.15);fall=pct(ws,.85)-e;dir=rise>=2.5&&rise>fall?'up':fall>=2.5?'down':'flat'}
  /* beats: peaks of loudness on voiced sound */
  const env=[];for(let i=a;i<=b;i++){let s=0,c=0;for(let j=i-3;j<=i+3;j++)if(j>=a&&j<=b){s+=F[j].db;c++}env[i]=s/c}
  const peaks=[];for(let i=a;i<=b;i++){const e=env[i];if(e<thr+2)continue;let mx=true,lo1=e,lo2=e;
    for(let j=i-6;j<=i+6;j++)if(j!==i&&j>=a&&j<=b&&env[j]>e+(j<i?0:-1e-9)){mx=false;break}if(!mx)continue;
    for(let j=Math.max(a,i-14);j<i;j++)lo1=Math.min(lo1,env[j]);for(let j=i+1;j<=Math.min(b,i+14);j++)lo2=Math.min(lo2,env[j]);
    if(e-lo1<2&&i-14>a||e-lo2<2&&i+14<b)continue;
    let pv=null;for(let j=i-3;j<=i+3;j++)if(F[j]&&F[j].p!==undefined){pv=F[j].p;break}if(pv===null)continue;
    if(peaks.length&&F[i].t-peaks[peaks.length-1].t<.09)continue;
    peaks.push({t:F[i].t,s:e+.6*pv})}
  return{t0:F[a].t,t1:F[b].t,line:P.map(i=>[F[i].t,F[i].p]),pauses,peaks,range,dir,rise,fall,speak}}
/* the target pattern from the sounds-like spelling */
function pattern(s){s=String(s||'').trim();if(!s)return null;const end=/↗\s*$/.test(s)?'up':/↘\s*$/.test(s)?'down':'';
  const chunks=s.replace(/[↗↘]/g,'').split('|').map(c=>c.split(/[\s‿-]+/).map(p=>p.replace(/[^A-Za-z']/g,'')).filter(p=>/[A-Za-z]/.test(p)).map(p=>/[A-Z]{2}/.test(p)&&p===p.toUpperCase()?2:1)).filter(c=>c.length);
  const all=chunks.flat();return{end,chunks,syl:all.length,strong:all.filter(v=>v===2).length,pauses:chunks.length-1}}

function vcSVG(A,P){const W=320,H=P?150:108,t0=A.t0,dur=Math.max(.3,A.t1-t0),X=t=>(14+(t-t0)/dur*(W-28)).toFixed(1),Y=p=>(50-clamp(p,-10,10)*3.6).toFixed(1);let g='';
  for(const [p1,p2] of A.pauses)g+=`<rect x="${X(p1)}" y="12" width="${(X(p2)-X(p1)).toFixed(1)}" height="82" fill="var(--panel)"/>`;
  g+=`<line x1="14" x2="${W-14}" y1="50" y2="50" stroke="var(--line)" stroke-dasharray="3 3"/><text x="0" y="9" class="vl">You: pitch line and beats</text>`;
  let path='',prev=-1;for(const [t,p] of A.line){path+=(prev<0||t-prev>.05?'M':'L')+X(t)+' '+Y(p)+' ';prev=t}
  g+=`<path d="${path}" fill="none" stroke="var(--ink)" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`;
  const ss=A.peaks.map(q=>q.s),lo=Math.min(...ss),hi=Math.max(...ss);
  for(const q of A.peaks)g+=`<circle cx="${X(q.t)}" cy="102" r="${(2+5*(hi>lo?(q.s-lo)/(hi-lo):.5)).toFixed(1)}" fill="var(--red)"/>`;
  if(P){g+=`<text x="0" y="124" class="vl">Target beats</text>`;const units=P.syl+P.pauses*1.5,step=(W-52)/Math.max(1,units-1);let u=0;
    P.chunks.forEach((c,ci)=>{if(ci)u+=1.5;for(const v of c){g+=`<circle cx="${(14+u*step).toFixed(1)}" cy="140" r="${v===2?7:2.5}" fill="${v===2?'var(--ink)':'var(--mute)'}"/>`;u++}});
    if(P.end)g+=`<text x="${W-8}" y="146" class="va" text-anchor="end">${P.end==='up'?'↗':'↘'}</text>`}
  return`<svg class="vgraph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your pitch line and beats${P?', with the target beats below':''}">${g}</svg>`}


/* ---------- practice card ---------- */
function renderSets(){const L=allSets(),c=curSet(),wid=warmFor();
  $('#lesson').innerHTML=GROUPS.map(([g,lab])=>{const xs=L.filter(x=>x.g===g);return xs.length?`<optgroup label="${esc(lab)}">${xs.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}${x.id===wid?' (today)':''}</option>`).join('')}</optgroup>`:''}).join('');
  $('#lesson').value=c.id}
function renderCard(){const st=curSet(),n=st.s.length;idx=clamp(idx,0,Math.max(0,n-1));const x=cur();S.pos={set:st.id,i:idx};save();
  $('#lsName').innerHTML=esc(st.name)+(st.id===warmFor()?'<span class="tag">Today’s warm-up</span>':'');$('#lsTip').textContent=st.tip||'';
  $('#mineBox').hidden=st.id!=='mine';if(st.id==='mine')renderMine();
  $('#pos').textContent=n?`Sentence ${idx+1} of ${n}`:'No sentences yet';
  $('#target').textContent=x?x.t:'Add a sentence above to start.';
  const showS=!!(x&&x.s&&S.snd);$('#snd').innerHTML=showS?snd(x.s):'';$('#snd').hidden=!showS;$('#legend').hidden=!showS;
  const h=$('#hideTxt').checked;$('#target').classList.toggle('hid',h&&!!x);$('#snd').classList.toggle('hid',h);
  $('#mic').disabled=!x||scoring;$('#play').disabled=$('#slow').disabled=!x;
  $('#result').innerHTML='';lastA=null}
function renderMine(){$('#mineList').innerHTML=S.mine.map((t,i)=>`<li><span>${esc(t)}</span><button class="link" data-del="${i}">Delete</button></li>`).join('')}
function step(d){if(R&&!R.stopped)return;const n=curSet().s.length;if(!n)return;idx=(idx+d+n)%n;stopPlay();renderCard()}

/* ---------- header and progress ---------- */
const RC=2*Math.PI*34;
function renderHead(){const d=S.days[dayKey()],avg=d&&d.n?Math.round(d.sum/d.n):null;
  $('#avgToday').textContent=avg===null?'–':avg;const f=$('#ringFg');f.style.strokeDasharray=RC;f.style.strokeDashoffset=RC*(1-(avg||0)/100);
  $('#todayRing').setAttribute('aria-label',avg===null?'No tries today yet':`Today's average score ${avg}`);
  const st=streak();$('#todayTxt').textContent=d&&d.n?`${d.n} ${d.n===1?'try':'tries'} today${st>1?` · ${st}-day streak`:''}`:st?`${st}-day streak · practice today to keep it`:'Say a few sentences every day'}
function streak(){let n=0;const d=new Date();if(!(S.days[dayKey(d)]||{}).n)d.setDate(d.getDate()-1);while((S.days[dayKey(d)]||{}).n){n++;d.setDate(d.getDate()-1)}return n}
function renderProgress(){const t=S.days[dayKey()]||{n:0,sum:0};let n7=0,s7=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);const v=S.days[dayKey(d)];if(v){n7+=v.n;s7+=v.sum}}
  $('#stats').innerHTML=[[t.n,'tries today'],[t.n?Math.round(t.sum/t.n):'–','today’s average'],[n7?Math.round(s7/n7):'–','7-day average'],[streak(),'day streak']].map(([v,l])=>`<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
  const H=Object.entries(S.ph).filter(([,v])=>v[1]>=3).map(([p,v])=>[p,Math.round(v[0]/v[1]),v[1]]).sort((a,b)=>a[1]-b[1]).slice(0,10);
  $('#hard').innerHTML=H.length?H.map(([p,a])=>`<button class="chip" data-ph="${esc(p)}"><span class="ipa">/${esc(p)}/</span> <small>${esc(phName(p).split(' in ')[0]?'as in '+phName(p).replace(/^[^ ]+ in /,''):'')} · ${a}</small></button>`).join(''):'<p class="mute" style="font-size:15px">Practice a few sentences and your weakest sounds will show up here.</p>';
  $('#hardTip').innerHTML='';
  $('#recent').innerHTML=S.att.length?S.att.slice(0,15).map(a=>`<li><b style="font-weight:600">${esc(a.t)}</b><span>${a.s} · ${new Date(a.at).toLocaleDateString('en',{month:'short',day:'numeric'})}</span></li>`).join(''):'<li class="mute">No tries yet.</li>';
  const u=S.use[monthKey()]||{stt:0,tts:0},um=(+u.stt||0)/60<10?((+u.stt||0)/60).toFixed(1):Math.round((+u.stt||0)/60),tc=Math.round(+u.tts||0);
  $('#usage').innerHTML=`<div><b>Listening:</b> ${um} of 300 minutes<div class="track"><i style="width:${clamp(u.stt/FREE.stt*100,0,100).toFixed(1)}%"></i></div></div><div><b>Coach voice:</b> ${tc.toLocaleString()} of 500,000 characters<div class="track"><i style="width:${clamp(u.tts/FREE.tts*100,0,100).toFixed(1)}%"></i></div></div>`}
function phTip(p){const P=PH[p],ls=PH_LESSON[p],L=ls&&LESSONS.find(l=>l.id===ls);$$('#hard .chip').forEach(b=>b.classList.toggle('sel',b.dataset.ph===p));
  $('#hardTip').innerHTML=`<ul class="tips"><li><b class="ipa">/${esc(p)}/</b>${P?` as in <b>${esc(P[0].replace(/^[^ ]+ in /,''))}</b>: ${esc(P[1])}`:': listen slowly and copy this sound.'}${L?`<div class="row" style="margin-top:8px"><button class="btn red" data-go="${esc(L.id)}">Practice: ${esc(L.name)}</button></div>`:''}</li></ul>`}

/* ---------- setup ---------- */
function fillSetup(){$('#regionIn').innerHTML='<option value="">Choose your region</option>'+REGIONS.map(([v,l])=>`<option value="${v}">${l} (${v})</option>`).join('');
  $('#keyIn').value=KEY.key;$('#regionIn').value=KEY.region;$('#rateIn').value=S.rate;$('#rateOut').textContent=(+S.rate).toFixed(2).replace(/0$/,'')+'×';$('#sndIn').checked=!!S.snd;
  $('#keyMsg').textContent=hasKey()?'Connected. Your key is saved on this phone.':SDK?'':'The Microsoft speech toolkit didn’t load. Check your connection and reload the page.';
  fillVoices()}
let VOICES=[];try{VOICES=arr(JSON.parse(localStorage.getItem('al-voices')))}catch(e){}
const FAV=['Ava','Andrew','Emma','Brian','Jenny','Guy','Aria','Davis','Jane','Jason','Sara','Tony','Nancy','Michelle'];
function fillVoices(){const L=VOICES.length?VOICES:[{n:'en-US-AvaNeural',l:'Ava',g:'Female'},{n:'en-US-AndrewNeural',l:'Andrew',g:'Male'},{n:'en-US-EmmaNeural',l:'Emma',g:'Female'},{n:'en-US-BrianNeural',l:'Brian',g:'Male'},{n:'en-US-JennyNeural',l:'Jenny',g:'Female'},{n:'en-US-GuyNeural',l:'Guy',g:'Male'}];
  $('#voiceIn').innerHTML=L.map(v=>`<option value="${esc(v.n)}">${esc(v.l)}${v.g?` (${esc(v.g.toLowerCase())})`:''}</option>`).join('');
  if(!L.some(v=>v.n===S.voice)){S.voice=L[0].n;save()}$('#voiceIn').value=S.voice}
async function loadVoices(){if(!hasKey())return;try{const sy=new SDK.SpeechSynthesizer(cfg(),null);const r=await sy.getVoicesAsync('en-US');try{sy.close()}catch(e){}
  const G=SDK.SynthesisVoiceGender||{};
  const L=arr(r&&r.voices).filter(v=>v.locale==='en-US'&&/Neural$/.test(v.shortName||'')&&!/HD|:/.test(v.shortName)).map(v=>({n:v.shortName,l:v.localName||v.shortName,g:G[v.gender]||''}))
    .sort((a,b)=>{const ia=FAV.findIndex(f=>a.n==='en-US-'+f+'Neural'),ib=FAV.findIndex(f=>b.n==='en-US-'+f+'Neural');return(ia<0?99:ia)-(ib<0?99:ib)||a.l.localeCompare(b.l)});
  if(L.length){VOICES=L;try{localStorage.setItem('al-voices',JSON.stringify(L))}catch(e){}fillVoices()}}catch(e){}}
async function saveKey(){const key=$('#keyIn').value.trim(),region=$('#regionIn').value;const msg=$('#keyMsg');
  if(!SDK){msg.textContent='The Microsoft speech toolkit didn’t load. Reload the page.';return}
  if(!key||!region){msg.textContent='Paste your key and choose your region.';return}
  ac().resume().catch(()=>{});KEY={key,region};msg.textContent='Testing…';ttsCache.clear();
  try{const buf=await synth('Great. Your accent lab is ready.',+S.rate||1);
    try{localStorage.setItem('al-key',JSON.stringify(KEY))}catch(e){}msg.textContent='Connected. Your key is saved on this phone.';playBuf(buf,null);loadVoices();renderNeed()}
  catch(e){KEY={key:'',region:''};try{const old=obj(JSON.parse(localStorage.getItem('al-key')));if(old.key)KEY={key:old.key,region:old.region}}catch(x){}msg.textContent=errText(e);renderNeed()}}
const renderNeed=()=>{$('#needKey').hidden=hasKey()};

/* ---------- routing ---------- */
const VIEWS=['practice','progress','setup'];let curView='';
const vname=v=>VIEWS.includes(v)?v:'practice';
function go(v){v=vname(v);curView=v;stopPlay();$$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);$$('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===v)));
  if(v==='progress')renderProgress();if(v==='setup')fillSetup();if(v==='practice'){renderSets();renderNeed()}window.scrollTo({top:0})}
function show(v){go(v);if(location.hash!=='#'+curView)location.hash=curView}
window.addEventListener('hashchange',()=>{if(vname(location.hash.slice(1))!==curView)go(location.hash.slice(1))});

/* ---------- events ---------- */
$('#meter').innerHTML='<i></i>'.repeat(7);
const ACT={mic:micClick,mic2:()=>{micClick()},play:()=>{const x=cur();if(x)speak(x.t,$('#play'))},slow:()=>{const x=cur();if(x)speak(x.t,$('#slow'),.75)},
  play2:()=>{const x=cur();if(x)speak(x.t,document.querySelector('[data-act="play2"]'))},mine:()=>playMine(document.querySelector('[data-act="mine"]')),
  prev:()=>step(-1),next:()=>step(1),goSetup:()=>show('setup'),saveKey,
  showKey:()=>{const k=$('#keyIn'),on=k.type==='password';k.type=on?'text':'password';$('#showKeyBtn').textContent=on?'Hide key':'Show key'},
  tryVoice:()=>speak('Hi! Can I get a bottle of water? I’m gonna practice my American accent today.',null),
  addMine:()=>{const v=$('#mineIn').value.trim().replace(/\s+/g,' ');if(!v)return;if(v.length>200){toast('Keep it under 200 characters (Azure scores up to 30 seconds).');return}
    S.mine.push(v);save();$('#mineIn').value='';setId='mine';idx=S.mine.length-1;renderSets();renderCard()}};
document.addEventListener('click',e=>{if(AC&&AC.state!=='running')AC.resume().catch(()=>{});
  const t=e.target.closest('button,[data-say]');if(!t)return;
  if(t.dataset.tab){show(t.dataset.tab);return}
  if(t.dataset.say!==undefined){speak(t.dataset.say,t,+t.dataset.rate||0);return}
  if(t.dataset.wi!==undefined){wordDetail(+t.dataset.wi);return}
  if(t.dataset.ph){phTip(t.dataset.ph);return}
  if(t.dataset.go){setId=t.dataset.go;idx=0;show('practice');renderCard();return}
  if(t.dataset.del!==undefined){S.mine.splice(+t.dataset.del,1);save();idx=Math.min(idx,Math.max(0,S.mine.length-1));renderSets();renderCard();return}
  const a=t.dataset.act;if(ACT[a])ACT[a]()});
$('#lesson').addEventListener('change',e=>{setId=e.target.value;idx=0;stopPlay();renderSets();renderCard()});
$('#hideTxt').addEventListener('change',()=>renderCard());
for(const id of ['#target','#snd'])$(id).addEventListener('click',()=>{$('#target').classList.remove('hid');$('#snd').classList.remove('hid')});
$('#mineIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ACT.addMine()}});
$('#voiceIn').addEventListener('change',e=>{S.voice=e.target.value;save();speak('Hi! This is how I sound.',null)});
$('#rateIn').addEventListener('input',e=>{S.rate=+e.target.value;$('#rateOut').textContent=(+S.rate).toFixed(2).replace(/0$/,'')+'×'});
$('#rateIn').addEventListener('change',()=>{save();speak('This is my speaking speed.',null)});
$('#sndIn').addEventListener('change',e=>{S.snd=e.target.checked;save();renderCard()});
let eraseArm=0;
$('#erase').addEventListener('click',()=>{const b=$('#erase');if(Date.now()-eraseArm>4000){eraseArm=Date.now();b.textContent='Tap again to erase everything, including your key';setTimeout(()=>{b.textContent='Erase all my data'},4000);return}
  try{localStorage.removeItem('al-state');localStorage.removeItem('al-key');localStorage.removeItem('al-voices')}catch(e){}S=DEF();KEY={key:'',region:''};VOICES=[];ttsCache.clear();b.textContent='Erase all my data';fillSetup();renderHead();renderNeed();toast('All your data and your key were erased.')});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(R&&!R.stopped)stopRec('hidden');stopPlay()}});

/* ---------- start ---------- */
renderHead();renderSets();renderCard();go(location.hash.slice(1));
if(hasKey()&&!VOICES.length)loadVoices();
window.__al={norm,S:()=>S};
})();
