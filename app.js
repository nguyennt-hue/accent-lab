'use strict';
/* Accent Lab: Gemini listens to your recording and coaches each word and sound;
   the coach voice is the iPhone's own American voice. The Gemini key stays in this
   browser and goes only to Google. */
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=v=>Array.isArray(v)?v:[],obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pad=n=>String(n).padStart(2,'0');
const num=v=>v===null||v===undefined||v===''||!Number.isFinite(+v)?null:+v;
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`,monthKey=()=>dayKey().slice(0,7);
/* Google's free daily limits reset at midnight Pacific time */
const ptDay=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'America/Los_Angeles'})}catch(e){return dayKey()}};
const SPK='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';

/* ---------- saved data (this phone only) ---------- */
const DEF=()=>({voice:'',rate:1,snd:true,model:'auto',l1:'',att:[],snds:{},wd:{},days:{},use:{},cnt:{},ex:{},mine:[],pos:{},drill:[],drillFor:'',checks:[],chk:null});
let S=DEF();
try{const j=obj(JSON.parse(localStorage.getItem('al-state')));S={...DEF(),...j,att:arr(j.att),snds:obj(j.snds),wd:obj(j.wd),days:obj(j.days),use:obj(j.use),cnt:obj(j.cnt),ex:obj(j.ex),mine:arr(j.mine).map(String),pos:obj(j.pos),drill:arr(j.drill),drillFor:String(j.drillFor||''),checks:arr(j.checks).filter(r=>r&&r.at).map(r=>({snds:{},tips:[],probs:[],...r})),chk:j.chk&&typeof j.chk==='object'&&Array.isArray(j.chk.res)?j.chk:null}}catch(e){}
const save=()=>{try{localStorage.setItem('al-state',JSON.stringify(S))}catch(e){toast('This phone’s storage is full.')}};
let KEY={key:''};try{const k=obj(JSON.parse(localStorage.getItem('al-key')));if(typeof k.key==='string')KEY={key:k.key}}catch(e){}
const hasKey=()=>!!KEY.key;
/* ---------- lessons (shared with the Speaking Coach) ---------- */
const n1=x=>Array.isArray(x)?{t:String(x[0]||''),s:String(x[1]||'')}:typeof x==='string'?{t:x,s:''}:{t:String(obj(x).t||''),s:String(obj(x).s||'')};
const LESSONS=arr(window.LESSONS).map(l=>({...l,s:arr(l.s).map(n1)}));
const GROUPS=arr(window.GROUPS).length?window.GROUPS:[['y','Your sentences']];
const WARM=['flapt','final','rhythm','r','linking','sends','tune','reduce','vowels','stress','clusters','small','th','groups','contr','quiett','rl','phrase','ed','vw','work'];
const dnum=d=>Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5);
const warmFor=(d=new Date())=>WARM[(dnum(d)+3)%WARM.length];
function allSets(){const L=[...LESSONS];
  L.push({id:'mine',g:'y',name:'My sentences',tip:'Your own sentences: things you say at work, your self-introduction, anything you want to say well.',s:S.mine.map(t=>({t,s:''}))});
  const tw=Object.entries(S.wd).filter(([,v])=>arr(v)[1]>=1&&v[0]/v[1]<75).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).slice(0,12).map(([w])=>({t:w,s:''}));
  if(tw.length)L.push({id:'tricky',g:'y',name:'My tricky words',tip:'The single words that scored lowest for you. Say each one slowly first, then at normal speed.',s:tw});
  const dr=S.drill.map(n1).filter(x=>x.t);
  if(dr.length)L.push({id:'drill',g:'y',name:'My hardest sounds',tip:`Sentences Gemini wrote for the sounds you miss most${S.drillFor?`: ${S.drillFor}`:''}. Make a new set any time in Progress.`,s:dr});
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
const PH_LESSON={'θ':'th','ð':'th','ɹ':'r','r':'r','ɝ':'r','ɚ':'r','l':'rl','v':'vw','w':'vw','æ':'vowels','ɛ':'vowels','ɪ':'vowels','i':'vowels','ʊ':'vowels','u':'vowels','ɑ':'vowels','ʌ':'vowels','t':'flapt','ɾ':'flapt','ʔ':'quiett','d':'ed','k':'final','s':'sends','z':'sends'};
const phName=p=>PH[p]?PH[p][0]:'';


/* ---------- status, toast ---------- */
let R=null,scoring=false,playing=null;
function lamp(){const s=R&&!R.stopped?'Listening…':scoring?'Gemini is listening to you…':playing?'Playing…':'Ready';$('#status').textContent=s;$('#lamp').classList.toggle('lit',!!(R&&!R.stopped)||!!playing)}
let toastT;function toast(m){const el=$('#toast');el.textContent=m;el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),4500)}
function needSetup(){toast('First add your free Gemini key in Setup.');show('setup')}

/* ---------- Gemini ---------- */
const API='https://generativelanguage.googleapis.com/v1beta/';
async function gfetch(path,body,ms){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),ms||60000);
  try{const h={'x-goog-api-key':KEY.key};if(body)h['Content-Type']='application/json';
    const r=await fetch(API+path,{method:body?'POST':'GET',headers:h,body:body?JSON.stringify(body):undefined,signal:ctl.signal,cache:'no-store',referrerPolicy:'no-referrer'});
    let j=null,raw='';try{raw=await r.text();j=JSON.parse(raw)}catch(e){}
    if(!r.ok){const e=obj(obj(j).error);throw{http:r.status,status:String(e.status||''),msg:String(e.message||''),raw:raw.slice(0,3000)}}
    return obj(j)}
  catch(e){if(e&&e.http)throw e;throw{net:true,abort:!!(e&&e.name==='AbortError'),msg:String(e&&e.message||e)}}
  finally{clearTimeout(t)}}
function gErr(e){const m=String(e&&e.msg||''),h=e&&e.http;
  if(e&&e.abort)return'Gemini took too long to answer. Try again.';
  if(e&&e.net)return'Can’t reach Google. Check your internet connection and try again.';
  if(e&&e.allOut)return'You’ve used all of today’s free Gemini checks. They come back tomorrow.';
  if(e&&e.busy)return'Gemini is busy or you tried many times in a row. Wait a minute and try again.';
  if(/location is not supported|not available in your (country|region)|unsupported (country|location)/i.test(m))return'Google says the free Gemini API isn’t available where you are.';
  if(/API key not valid|API_KEY_INVALID|API key expired|invalid api key/i.test(m)||h===401)return'Google didn’t accept your key. Check it in Setup.';
  if(h===403)return'Google refused the request. Check your key in Setup'+(m?` (${m.slice(0,120)})`:'')+'.';
  if(h===429)return'Gemini’s free limit is reached for now. Wait a minute, or try again tomorrow.';
  if(h>=500)return'Gemini is busy right now. Try again in a moment.';
  return'Gemini had a problem'+(m?': '+m.slice(0,160):'.')}

/* models: use whatever Gemini Flash models this key can use, newest stable first */
let MODELS=[];try{MODELS=arr(JSON.parse(localStorage.getItem('al-models'))).map(String)}catch(e){}
const FALLBACK=['gemini-flash-latest','gemini-2.5-flash','gemini-flash-lite-latest','gemini-2.5-flash-lite'];
const usable=n=>/^gemini-/.test(n)&&/flash/.test(n)&&!/tts|image|live|audio|embed|robot|computer|thinking|exp|learnlm|nano|8b/.test(n)&&!/-\d{3}$/.test(n)&&!/preview-\d\d-\d{4}/.test(n);
const ver=n=>{const m=n.match(/^gemini-(\d+(?:\.\d+)?)/);return m?+m[1]:0};
function rank(list){const u=[...new Set(list.filter(usable))];const named=u.filter(n=>!/latest/.test(n));const L=named.length?named:u;
  return L.sort((a,b)=>(/preview/.test(a)-/preview/.test(b))||(ver(b)-ver(a))||(/lite/.test(a)-/lite/.test(b))||a.localeCompare(b)).slice(0,6)}
async function listModels(){const j=await gfetch('models?pageSize=1000',null,20000);
  const L=rank(arr(j.models).filter(m=>arr(m.supportedGenerationMethods).includes('generateContent')).map(m=>String(m.name||'').replace(/^models\//,'')));
  MODELS=L;try{localStorage.setItem('al-models',JSON.stringify(L))}catch(e){}return L}
const cool={};
function order(){const base=MODELS.length?MODELS:FALLBACK;const L=S.model&&S.model!=='auto'?[S.model,...base.filter(m=>m!==S.model)]:[...base];const d=ptDay();
  return L.filter(m=>S.ex[m]!==d&&!(cool[m]>Date.now()))}
function thinkCfg(m){if(/^gemini-2\.5-flash/.test(m))return{thinkingBudget:0};if(/^gemini-2\.5-pro/.test(m))return{thinkingBudget:128};if(/^gemini-([3-9]|\d\d)/.test(m)||/latest/.test(m))return{thinkingLevel:'low'};return null}
function count(model,tok){const m=monthKey(),u=S.use[m]||(S.use[m]={req:0,tok:0});u.req=(+u.req||0)+1;u.tok=(+u.tok||0)+(+tok||0);
  const k=Object.keys(S.use).sort();while(k.length>13)delete S.use[k.shift()];
  const d=ptDay();if(S.cnt.day!==d)S.cnt={day:d,n:0,by:{}};S.cnt.n++;S.cnt.by[model]=(S.cnt.by[model]||0)+1;save()}
/* try the best model; on a daily limit move to the next one */
async function generate(body){const tried=[];let lastErr=null;
  for(const m of order()){if(tried.length>=4)break;tried.push(m);
    let tc=thinkCfg(m),schema=true;
    for(let attempt=0;attempt<3;attempt++){
      const b=JSON.parse(JSON.stringify(body));b.generationConfig=b.generationConfig||{};if(tc)b.generationConfig.thinkingConfig=tc;if(!schema)delete b.generationConfig.responseSchema;
      try{const j=await gfetch('models/'+encodeURIComponent(m)+':generateContent',b,90000);count(m,obj(j.usageMetadata).totalTokenCount);return{j,model:m}}
      catch(e){lastErr=e;const txt=(e.msg||'')+' '+(e.raw||'');
        if(e.http===400&&tc&&/thinking/i.test(txt)){tc=null;continue}
        if(e.http===400&&schema&&/schema|propertyOrdering|response_schema|responseSchema/i.test(txt)){schema=false;continue}
        if(e.http===429){if(/PerDay|per day|daily/i.test(txt)){S.ex[m]=ptDay();save()}else cool[m]=Date.now()+60000;break}
        if(e.http===404||(e.http===400&&/not found|is not supported for generateContent|unsupported model/i.test(txt))){MODELS=MODELS.filter(x=>x!==m);break}
        if(e.http>=500){break}
        throw e}}}
  const base=MODELS.length?MODELS:FALLBACK,dd=ptDay(),allDay=base.every(m=>S.ex[m]===dd);
  if(allDay)throw{allOut:true};
  if(lastErr&&lastErr.http===429)throw{busy:true};
  if(lastErr&&lastErr.http>=500)throw{busy:true};
  if(lastErr&&lastErr.http===404)throw{msg:'no Gemini model is available for your key'};
  if(!tried.length)throw{busy:true};
  throw lastErr||{msg:'no answer'}}
const answerText=j=>{const c=arr(j.candidates)[0];const t=arr(obj(obj(c).content).parts).filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('');
  if(!t)throw{msg:'Gemini gave no answer ('+String(obj(c).finishReason||obj(j.promptFeedback).blockReason||'empty')+'). Try again.'};return t};

/* what we ask Gemini */
const IPA_LIST=Object.keys(PH).filter(p=>!['r','g'].includes(p)).join(' ');
const SYS=`You are an expert American English pronunciation coach and phonetician. You listen to a learner's recording and give honest, specific, useful feedback in simple English.
Rules:
1. First write in "heard" exactly what you hear, word by word. If there is no clear speech, set "speech" to "none". If they clearly read a different sentence, set "speech" to "different". Otherwise set it to "ok".
2. Report only mistakes you can actually hear. Never invent errors. If a word sounds fine, mark it good.
3. Natural American connected speech is CORRECT, not a mistake: flap t (water = WAH-der), linking, weak forms (to = tuh, and = 'n, of = uh, can = kən), contractions, a dropped h in unstressed him/her.
4. "words": one entry for every word of the target sentence, in order. If they added a word, insert an entry with status "extra" where it happened. status: good = sounds native; close = clear but with a light accent; wrong = a clearly wrong sound or wrong stress; skipped = not said.
5. For each word that is not good, list in "sounds" each specific sound that was off: "target" = the General American sound in IPA, "said" = the IPA sound you heard instead ("" if it was dropped), "score" 0-100, "tip" = one short, practical instruction (at most 14 words). Use only these IPA symbols: ${IPA_LIST}. Listen especially for dropped or weak final consonants (-t, -d, -s, -z, -ed, -k), th, r and l, v and w, and vowel length. For good words "sounds" is [].
6. "sounded_like": for words that are not good, how the word sounded in plain English letters (for example "lice" for rice). Empty for good words.
7. "pause_before": true only if there was an unnatural pause or hesitation right before this word, inside a phrase.
8. Scores are 0-100: 90-100 = sounds native; 75-89 = clear with a light accent; 60-74 = understandable with a clear accent; below 60 = hard to understand. "sounds" = accuracy of the individual sounds; "flow" = smooth pace with no broken pauses; "melody" = word stress, sentence stress, rhythm and intonation; "complete" = how much of the sentence was said; "overall" = your overall impression of how native it sounded.
9. "flat" = true if the voice was monotone (very little pitch movement).
10. "stress", "intonation", "linking": one short sentence each about THIS recording: what was good or what to change.
11. "top_tips": the 1 to 3 changes that would help most, most important first, each under 20 words.`;
const STR={type:'STRING'},INT={type:'INTEGER'},BOOL={type:'BOOLEAN'};
const SCHEMA={type:'OBJECT',properties:{
  speech:{type:'STRING',enum:['ok','none','different']},heard:STR,
  words:{type:'ARRAY',items:{type:'OBJECT',properties:{word:STR,status:{type:'STRING',enum:['good','close','wrong','skipped','extra']},score:INT,sounded_like:STR,pause_before:BOOL,
    sounds:{type:'ARRAY',items:{type:'OBJECT',properties:{target:STR,said:STR,score:INT,tip:STR},required:['target','said','score','tip'],propertyOrdering:['target','said','score','tip']}}},
    required:['word','status','score','sounded_like','pause_before','sounds'],propertyOrdering:['word','status','score','sounded_like','pause_before','sounds']}},
  sounds:INT,flow:INT,melody:INT,complete:INT,overall:INT,flat:BOOL,stress:STR,intonation:STR,linking:STR,top_tips:{type:'ARRAY',items:STR}},
  required:['speech','heard','words','sounds','flow','melody','complete','overall','flat','stress','intonation','linking','top_tips'],
  propertyOrdering:['speech','heard','words','sounds','flow','melody','complete','overall','flat','stress','intonation','linking','top_tips']};
function userText(x){const l1=String(S.l1||'').replace(/[^\p{L} ,()-]/gu,'').trim().slice(0,40);
  return`The recording is a learner reading this sentence aloud${l1?` (their first language is ${l1})`:''}:
"${x.t}"
${x.s?`A native General American speaker would say it like this (CAPITALS = stressed syllable, ‿ = words linked together, | = short pause, ↗ or ↘ = voice goes up or down at the end): ${x.s}
`:''}Listen carefully and judge how close the recording is to a native General American speaker saying this sentence naturally. Answer in JSON.`}
/* gc: extra generation settings, e.g. temperature 0 so the check-up is scored as consistently as possible */
async function assess(x,b64,gc){const{j,model}=await generate({systemInstruction:{parts:[{text:SYS}]},
  contents:[{role:'user',parts:[{text:userText(x)},{inline_data:{mime_type:'audio/wav',data:b64}}]}],
  generationConfig:{responseMimeType:'application/json',responseSchema:SCHEMA,...(gc||{})}});
  return{o:readObj(answerText(j)),model}}
function readObj(t){let o=null;try{o=JSON.parse(t)}catch(e){const m=t.match(/\{[\s\S]*\}/);try{o=m?JSON.parse(m[0]):null}catch(x){}}
  if(!o)throw{msg:'Gemini’s answer couldn’t be read. Try again.'};return o}
/* the check-up's one-minute talk: free speech, no target sentence */
const SYS_TALK=`You are an expert American English pronunciation coach and phonetician. You listen to a learner speaking freely for about a minute and judge how close they sound to a native General American speaker. Be honest, consistent and specific, in simple English.
Rules:
1. Write in "heard" exactly what you hear. If there is no clear speech, set "speech" to "none"; otherwise "ok".
2. Natural American connected speech is CORRECT, not a mistake: flap t, linking, weak forms, contractions, and reductions like gonna and wanna.
3. Scores are 0-100: 90-100 = sounds native; 75-89 = clear with a light accent; 60-74 = understandable with a clear accent; below 60 = hard to understand. "sounds" = accuracy of the individual sounds; "flow" = smooth pace with no broken pauses or restarts; "melody" = word stress, sentence stress, rhythm and intonation; "natural" = word choice and phrasing like everyday American English; "overall" = how native it sounds overall, pronunciation first.
4. "problems": the sound mistakes you actually heard, most frequent first, at most 8. "target" = the General American sound in IPA (use only these symbols: ${IPA_LIST}); "said" = the IPA sound you heard instead ("" if it was dropped); "word" = one word where it happened; "times" = how many times you heard this mistake; "tip" = one practical instruction under 14 words. Never invent mistakes.
5. "top_tips": the 1 to 3 changes that would help most, most important first, each under 20 words.`;
const TALK_SCHEMA={type:'OBJECT',properties:{speech:{type:'STRING',enum:['ok','none']},heard:STR,sounds:INT,flow:INT,melody:INT,natural:INT,overall:INT,
  problems:{type:'ARRAY',items:{type:'OBJECT',properties:{target:STR,said:STR,word:STR,times:INT,tip:STR},required:['target','said','word','times','tip'],propertyOrdering:['target','said','word','times','tip']}},top_tips:{type:'ARRAY',items:STR}},
  required:['speech','heard','sounds','flow','melody','natural','overall','problems','top_tips'],propertyOrdering:['speech','heard','sounds','flow','melody','natural','overall','problems','top_tips']};
async function assessTalk(b64,question){const l1=String(S.l1||'').replace(/[^\p{L} ,()-]/gu,'').trim().slice(0,40);
  const{j,model}=await generate({systemInstruction:{parts:[{text:SYS_TALK}]},
    contents:[{role:'user',parts:[{text:`The learner${l1?` (their first language is ${l1})`:''} was asked: "${question}" This recording is their answer. Listen to all of it and answer in JSON.`},{inline_data:{mime_type:'audio/wav',data:b64}}]}],
    generationConfig:{responseMimeType:'application/json',responseSchema:TALK_SCHEMA,temperature:0}});
  return{o:readObj(answerText(j)),model}}

/* ---------- audio out: the iPhone's own American voices ---------- */
let AC=null;
const ac=()=>{if(!AC){const C=window.AudioContext||window.webkitAudioContext;AC=new C()}return AC};
const audioMode=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch(e){}};
const SS=window.speechSynthesis||null;
let VOICES=[];
const NOVELTY=/^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Junior|Ralph|Fred|Kathy|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley)\b/i;
const FAVV=['Ava','Zoe','Samantha','Allison','Evan','Nathan','Tom','Susan','Joelle','Noelle','Nicky','Aaron'];
function loadVoices(){if(!SS)return;let all=[];try{all=SS.getVoices()}catch(e){}
  const us=all.filter(v=>/^en[-_]US/i.test(v.lang)&&!NOVELTY.test(v.name));
  const rk=v=>(/premium/i.test(v.name)?0:/enhanced/i.test(v.name)?20:/google|natural|online|neural/i.test(v.name)?30:40)+(i=>i<0?15:i)(FAVV.findIndex(f=>v.name.startsWith(f)));
  VOICES=us.sort((a,b)=>rk(a)-rk(b)||a.name.localeCompare(b.name));if(curView==='setup')fillVoices()}
const voice=()=>VOICES.find(v=>v.voiceURI===S.voice)||VOICES[0]||null;
function stopPlay(){const p=playing;playing=null;if(p){if(p.tts){clearTimeout(p.guard);try{SS.cancel()}catch(e){}}else{try{p.src.stop()}catch(e){}}if(p.btn)p.btn.classList.remove('on')}lamp()}
function speak(text,btn,mul){if(!text)return;if(!SS){toast('This browser has no built-in voices.');return}
  if(btn&&playing&&playing.btn===btn){stopPlay();return}
  stopPlay();audioMode('playback');
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';const v=voice();if(v)u.voice=v;const rate=clamp((+S.rate||1)*(mul||1),.5,1.5);u.rate=rate;
  const me={tts:true,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  const end=()=>{clearTimeout(me.guard);if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};u.onend=end;u.onerror=end;
  me.guard=setTimeout(end,2500+text.length*110/rate);/* some phones never say "ended" */
  try{SS.speak(u)}catch(e){end()}}
async function playBuf(buf,btn){stopPlay();const a=ac();audioMode('playback');try{await a.resume()}catch(e){}
  const src=a.createBufferSource();src.buffer=buf;src.connect(a.destination);const me={src,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  src.onended=()=>{if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};src.start()}

/* ---------- listening: record on the phone, then send the clip to Gemini ---------- */
function resample16(x,from){const step=from/16000,a=Math.min(1,1-Math.exp(-2*Math.PI*7000/from)),f=new Float32Array(x.length);let lp=0;
  for(let i=0;i<x.length;i++){lp+=a*(x[i]-lp);f[i]=lp}
  const n=Math.floor((f.length-1)/step),o=new Int16Array(n);for(let k=0;k<n;k++){const p=k*step,i=Math.floor(p),t=p-i,v=f[i]+(f[i+1]-f[i])*t;o[k]=clamp(Math.round(v*32767),-32768,32767)}return o}
function wav16(pcm){const b=new ArrayBuffer(44+pcm.length*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length*2,true);
  new Int16Array(b,44).set(pcm);return new Uint8Array(b)}
function b64(u8){let s='';for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)}
/* cut the silence before and after you speak (keeps a little margin) */
function trim(x,sr){const fr=Math.round(sr*.02),n=Math.floor(x.length/fr);if(n<5)return x;const db=new Float32Array(n);let pk=-120;
  for(let i=0;i<n;i++){let s=0;for(let k=i*fr;k<(i+1)*fr;k++)s+=x[k]*x[k];db[i]=10*Math.log10(s/fr+1e-12);if(db[i]>pk)pk=db[i]}
  const sorted=[...db].sort((a,b)=>a-b),floor=sorted[Math.floor(n*.1)],th=Math.max(floor+12,pk-35);let a=0,b=n-1;while(a<n&&db[a]<th)a++;if(a>=n)return x;while(b>a&&db[b]<th)b--;
  const m=Math.round(.3/.02);return x.subarray(Math.max(0,a-m)*fr,Math.min(n,b+1+m)*fr)}
function meter(db,sel){const m=$(sel||'#meter');if(!m)return;const lv=clamp((db+60)/45,0,1);[...m.children].forEach((b,i)=>{const k=1-Math.abs(i-3)/4;b.style.height=(4+22*lv*k*(.7+.3*Math.random())).toFixed(0)+'px'})}
function setMic(state){const b=$('#mic'),t=$('#micTxt');b.classList.toggle('on',state==='rec');b.disabled=state==='scoring'||!cur();$('#meter').hidden=state!=='rec';
  t.textContent=state==='rec'?'Listening… it stops when you finish':state==='scoring'?'Gemini is listening to you…':'Tap, then say it';
  b.setAttribute('aria-label',state==='rec'?'Stop listening':'Tap, then say the sentence');$$('[data-act="mic2"]').forEach(x=>x.disabled=state!=='idle');lamp()}
async function micClick(){
  if(R&&!R.stopped){stopRec('tap');return}
  if(scoring)return;
  if(!hasKey()){needSetup();return}
  const x=cur();if(!x){toast('Add a sentence first.');return}
  if(await startRec({x})){$('#result').innerHTML='';setMic('rec')}}
/* open the microphone and record until you stop talking (o.quiet ms of silence), tap again, or o.max ms pass.
   o.done(me,why) takes over when the recording ends; without it the practice card scores it. */
async function startRec(o){
  stopPlay();const a=ac();a.resume().catch(()=>{});audioMode('play-and-record');
  let stream;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}})}
  catch(e){audioMode('playback');toast(e&&e.name==='NotAllowedError'?'The microphone is blocked. In Safari, tap “aA” in the address bar → Website Settings → Microphone → Allow.':'Couldn’t open the microphone.');return false}
  try{await a.resume()}catch(e){}
  const src=a.createMediaStreamSource(stream),sp=a.createScriptProcessor(4096,1,1),mute=a.createGain();mute.gain.value=0;src.connect(sp);sp.connect(mute);mute.connect(a.destination);
  const me=R={x:o.x,o,stream,src,sp,mute,chunks:[],sr:a.sampleRate,t0:Date.now(),speech:false,quiet:0,floor:null,stopped:false,
    quietMs:o.quiet||1400,maxMs:o.max||25000,waitMs:o.wait||9000,meter:o.meter||'#meter'};
  sp.onaudioprocess=e=>{if(me.stopped)return;const d=new Float32Array(e.inputBuffer.getChannelData(0));me.chunks.push(d);vad(me,d)};
  lamp();return true}
/* stop by itself a moment after you finish speaking */
function vad(me,d){let s=0;for(let i=0;i<d.length;i++)s+=d[i]*d[i];const db=10*Math.log10(s/d.length+1e-12),ms=d.length/me.sr*1000;meter(db,me.meter);
  me.floor=me.floor===null?db:Math.min(me.floor+.05,db);
  if(db>Math.max(me.floor+15,-55)){me.speech=true;me.quiet=0}else if(me.speech){me.quiet+=ms;if(me.quiet>=me.quietMs)stopRec('quiet')}
  const el=Date.now()-me.t0;if(el>me.maxMs)stopRec('max');else if(!me.speech&&el>me.waitMs)stopRec('none')}
function stopRec(why){const me=R;if(!me||me.stopped)return;me.stopped=true;R=null;
  try{me.sp.disconnect();me.src.disconnect();me.mute.disconnect()}catch(e){}
  me.stream.getTracks().forEach(t=>t.stop());audioMode('playback');
  if(me.o&&me.o.done){lamp();me.o.done(me,why);return}
  if(why==='hidden'){setMic('idle');return}
  if(!me.speech){setMic('idle');$('#result').innerHTML='<p class="err">I didn’t hear you. Tap the red button, then speak clearly, close to the phone.</p>';return}
  keep(me);scoreIt(me)}
async function scoreIt(me){scoring=true;setMic('scoring');const out=$('#result');
  out.innerHTML='<p class="mute" style="margin-top:16px">Gemini is listening to your recording. This takes a few seconds…</p>';
  try{const data=b64(wav16(resample16(trim(last.x,last.sr),last.sr)));
    const{o,model}=await assess(me.x,data);const A=gNorm(o);A.model=model;
    if(A.speech==='none'||!A.words.length)out.innerHTML='<p class="err">Gemini couldn’t hear clear speech. Speak a little louder, close to the phone, and try again.</p>';
    else if(A.speech==='different')out.innerHTML=`<p class="err">That sounded like a different sentence${A.heard?`: “${esc(A.heard)}”`:''}. Try the sentence on the card.</p><div class="row"><button class="btn red" data-act="mine">${SPK}My recording</button></div>`;
    else{record(A,me.x.t);renderResult(A,me)}}
  catch(e){out.innerHTML=`<p class="err">${esc(gErr(e))}</p>`;if(e&&e.http&&(e.http===400||e.http===403)&&/key/i.test(e.msg||''))renderNeed()}
  finally{scoring=false;setMic('idle')}}

/* the last recording, for playback and the pitch line */
let last=null;
function keep(me){let n=0;for(const c of me.chunks)n+=c.length;const x=new Float32Array(n);n=0;for(const c of me.chunks){x.set(c,n);n+=c.length}last={x,sr:me.sr,buf:null}}
function playMine(btn){if(!last)return;if(!last.buf){const b=ac().createBuffer(1,last.x.length,last.sr);b.getChannelData(0).set(last.x);last.buf=b}
  if(playing&&playing.btn===btn){stopPlay();return}playBuf(last.buf,btn)}

/* ---------- reading Gemini's answer ---------- */
function nIPA(x){let s=String(x||'').replace(/[\/\[\]ˈˌːˑ.͜͡\s]/g,'');
  const M={r:'ɹ',g:'ɡ','ɜ':'ɝ','ɜɹ':'ɝ','ɜr':'ɝ','əɹ':'ɚ','ər':'ɚ','ɒ':'ɑ','əʊ':'oʊ',o:'oʊ',e:'eɪ','ɐ':'ʌ','ɫ':'l','ʧ':'tʃ','ʤ':'dʒ',a:'ɑ','ɑː':'ɑ','iː':'i','uː':'u'};return M[s]||s}
const STATUS={skipped:'Omission',extra:'Insertion',wrong:'Mispronunciation'};
function gNorm(o){o=obj(o);const sc={pron:num(o.overall),acc:num(o.sounds),flu:num(o.flow),pro:num(o.melody),com:num(o.complete)};
  for(const k in sc)if(sc[k]!==null)sc[k]=clamp(Math.round(sc[k]),0,100);
  const words=arr(o.words).map(w=>{w=obj(w);const st=['good','close','wrong','skipped','extra'].includes(w.status)?w.status:'good',err=STATUS[st]||'None';
    return{w:String(w.word||'').trim(),st,err,acc:err==='Insertion'?null:num(w.score)===null?null:clamp(Math.round(num(w.score)),0,100),like:st==='good'?'':String(w.sounded_like||'').trim(),unexp:!!w.pause_before&&err!=='Insertion',
      ph:st==='good'?[]:arr(w.sounds).map(q=>({p:nIPA(obj(q).target),said:nIPA(obj(q).said),acc:num(obj(q).score)===null?null:clamp(Math.round(num(obj(q).score)),0,100),tip:String(obj(q).tip||'').trim()})).filter(q=>q.p)}}).filter(w=>w.w);
  if(sc.pron===null){const v=[sc.acc,sc.flu,sc.pro,sc.com].filter(x=>x!==null);sc.pron=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null}
  const notes=[['Stress',o.stress],['Melody',o.intonation],['Linking',o.linking]].map(([k,v])=>[k,String(v||'').trim()]).filter(x=>x[1]);
  return{sc,words,heard:String(o.heard||''),mono:!!o.flat,notes,tips:arr(o.top_tips).map(t=>String(t).trim()).filter(Boolean).slice(0,3),speech:['ok','none','different'].includes(o.speech)?o.speech:'ok'}}
const main=sc=>sc.pron??sc.acc??0;
function record(A,t){const s=Math.round(main(A.sc));
  S.att.unshift({t:t.slice(0,200),at:Date.now(),s,sc:A.sc});if(S.att.length>300)S.att.length=300;
  const d=S.days[dayKey()]||(S.days[dayKey()]={n:0,sum:0});d.n++;d.sum+=s;const dk=Object.keys(S.days).sort();while(dk.length>400)delete S.days[dk.shift()];
  for(const w of A.words){if(w.err==='Insertion'||w.err==='Omission'||w.acc===null)continue;const key=w.w.toLowerCase().replace(/[^a-z'’-]/g,'');
    if(key){const v=S.wd[key]||(S.wd[key]=[0,0]);v[0]+=w.acc;v[1]++}
    const seen=new Set();for(const q of w.ph){if(seen.has(q.p))continue;seen.add(q.p);const v=S.snds[q.p]||(S.snds[q.p]=[0,0]);v[0]++;v[1]+=q.acc??50}}
  const wk=Object.keys(S.wd);if(wk.length>500){wk.sort((a,b)=>S.wd[b][1]-S.wd[a][1]);for(const w of wk.slice(500))delete S.wd[w]}
  save();renderHead()}

/* ---------- showing the result ---------- */
let lastA=null,lastMe=null;
const wcls=w=>w.err==='Omission'?'omit':w.err==='Insertion'?'ins':w.st==='wrong'?'bad':w.st==='close'?'ok':'good';
function renderResult(A,me){lastA=A;lastMe=me;const s=A.sc,m=Math.round(main(s));
  const verdict=m>=90?'Sounds native. Great job!':m>=75?'Very good. Polish the underlined words.':m>=60?'Getting there. Tap the red words to see which sounds to fix.':'Keep going: listen slowly, copy the rhythm, then try again.';
  const bars=[['Sounds','acc','each sound'],['Smooth flow','flu','pauses'],['Rhythm and melody','pro','stress, intonation'],['Every word','com','nothing skipped']];
  const unexp=A.words.filter(w=>w.unexp).map(w=>w.w),om=A.words.filter(w=>w.err==='Omission').map(w=>w.w),ins=A.words.filter(w=>w.err==='Insertion').map(w=>w.w);
  const notes=[];
  if(A.mono)notes.push('Your voice stayed flat (monotone). Make the stressed words higher and longer, and let the end go clearly up or down.');
  if(unexp.length)notes.push(`You paused in the middle of a phrase, before: <b>${unexp.map(esc).join(', ')}</b>. Keep those words flowing.`);
  if(om.length)notes.push(`You skipped: <b>${om.map(esc).join(', ')}</b>.`);
  if(ins.length)notes.push(`Extra words Gemini heard: <b>${ins.map(esc).join(', ')}</b>.`);
  const coach=[...A.tips.map((t,i)=>`<li><b>${i?'Next':'Fix first'}:</b> ${esc(t)}</li>`),...A.notes.map(([k,v])=>`<li><b>${esc(k)}:</b> ${esc(v)}</li>`)].join('');
  const ws=A.words.map((w,i)=>`${w.unexp?'<span class="brk" title="pause here">⏸</span>':''}<button class="wd ${wcls(w)}" data-wi="${i}" aria-label="${esc(w.w)}, ${w.err==='Omission'?'skipped':w.err==='Insertion'?'extra word':esc(w.st)}">${esc(w.w)}</button>`).join('');
  let graph='';try{const P=pattern(me.x.s),G=analyze(last.x,last.sr);if(G&&!G.few)graph=`<h3>Your melody</h3><p class="mute" style="font-size:14px">The line is your pitch, the red dots your beats${P?'; below are the target beats from the sounds-like spelling':''}.</p>${vcSVG(G,P)}`}catch(e){}
  $('#result').innerHTML=`<div class="res">
    <div class="rhead"><div class="ovr"><b>${m}</b><span>overall</span></div><p>${verdict}</p></div>
    <div class="scores">${bars.map(([l,k,h])=>{const v=s[k];return`<div class="bar"><span>${l}<small>${h}</small></span><div class="track"><i style="width:${v===null?0:clamp(v,0,100)}%"></i></div><b>${v===null?'–':Math.round(v)}</b></div>`}).join('')}</div>
    ${notes.map(n=>`<p class="banner">${n}</p>`).join('')}
    ${coach?`<h3>Coach’s notes</h3><ul class="notes">${coach}</ul>`:''}
    <h3>Tap a word to see what to fix</h3>
    <div class="wds">${ws}</div>
    <div class="key"><span style="--sw:var(--line)">good</span><span style="--sw:#e0a020">almost</span><span style="--sw:var(--red)">work on it</span>${unexp.length?'<span style="--sw:transparent">⏸ extra pause</span>':''}</div>
    <div id="wdet"></div>
    <p class="mute" style="font-size:14px;margin-top:10px">Gemini heard: “${esc(A.heard)}”</p>
    <div class="row"><button class="btn red" data-act="mine">${SPK}My recording</button><button class="btn" data-act="play2">${SPK}Coach</button><button class="btn ink" data-act="mic2">Try again</button></div>
    ${graph}
    <p class="mute" style="font-size:12px;margin-top:12px">Checked by ${esc(A.model||'Gemini')}. AI feedback can be wrong sometimes: trust what you hear when you compare your recording with the coach.</p></div>`;
  let worst=-1,wv=101;A.words.forEach((w,i)=>{if(w.err!=='Insertion'&&w.err!=='Omission'&&w.st!=='good'){const v=w.acc??50;if(v<wv){wv=v;worst=i}}});
  if(worst>=0)wordDetail(worst);
  requestAnimationFrame(()=>$('#result').scrollIntoView({behavior:'smooth',block:'start'}))}
function wordDetail(i){const A=lastA;if(!A)return;const w=A.words[i];if(!w)return;$$('.wd').forEach(b=>b.classList.toggle('sel',+b.dataset.wi===i));
  const box=$('#wdet');const head=`<h4>${esc(w.w)} ${w.acc!==null&&w.err!=='Omission'?`<span class="tag">${w.acc}</span>`:''}<button class="spk" data-say="${esc(w.w)}" data-rate=".75" aria-label="Hear it slowly">${SPK}</button></h4>`;
  if(w.err==='Omission'){box.innerHTML=`<div class="wdet">${head}<p>You didn’t say this word. Listen slowly and say every word.</p></div>`;return}
  if(w.err==='Insertion'){box.innerHTML=`<div class="wdet">${head}<p>This word isn’t in the sentence.</p></div>`;return}
  if(w.st==='good'){box.innerHTML=`<div class="wdet">${head}<p>This word sounded good.</p></div>`;return}
  const like=w.like&&w.like.toLowerCase()!==w.w.toLowerCase()?`<p class="like">It sounded like “<b>${esc(w.like)}</b>”.</p>`:'';
  const chips=w.ph.map(q=>`<span class="ph ${q.acc!==null&&q.acc>=60?'ok':'bad'}" title="${esc(phName(q.p))}"><b>/${esc(q.p)}/</b><small>${q.said&&q.said!==q.p?`said /${esc(q.said)}/`:q.said===''?'dropped':''}${q.acc!==null?` · ${q.acc}`:''}</small></span>`).join('');
  const tips=w.ph.slice(0,3).map(q=>{const P=PH[q.p];const how=P&&P[1]!==q.tip?P[1]:'';
    return`<li><b class="ipa">/${esc(q.p)}/</b>${P?` as in <b>${esc(P[0].replace(/^[^ ]+ in /,''))}</b>`:''}: ${esc(q.tip||(P?P[1]:'Listen slowly and copy this sound.'))}${how&&q.tip?`<br><span class="mute">How to make it: ${esc(how)}</span>`:''}${q.said&&q.said!==q.p?`<br><span class="mute">You said /<span class="ipa">${esc(q.said)}</span>/${PH[q.said]?`, like the ${esc(PH[q.said][0])}`:''}.</span>`:''}</li>`}).join('');
  box.innerHTML=`<div class="wdet">${head}${like}${chips?`<p class="lbl" style="margin:8px 0 0">The sounds to fix</p><div class="phs">${chips}</div>`:''}
    ${tips?`<ul class="tips">${tips}</ul>`:'<p style="margin-top:10px;font-size:15px">Close. The stress or timing may be a little off: listen slowly and copy the rhythm.</p>'}</div>`}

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
  const H=hardList();$('#drillBtn').hidden=!H.length;
  $('#hard').innerHTML=H.length?H.map(([p,n])=>`<button class="chip" data-ph="${esc(p)}"><span class="ipa">/${esc(p)}/</span> <small>${PH[p]?'as in '+esc(PH[p][0].replace(/^[^ ]+ in /,''))+' · ':''}${n}×</small></button>`).join(''):'<p class="mute" style="font-size:15px">Practice a few sentences and the sounds you miss most will show up here.</p>';
  $('#hardTip').innerHTML='';
  $('#recent').innerHTML=S.att.length?S.att.slice(0,15).map(a=>`<li><b style="font-weight:600">${esc(a.t)}</b><span>${a.s} · ${new Date(a.at).toLocaleDateString('en',{month:'short',day:'numeric'})}</span></li>`).join(''):'<li class="mute">No tries yet.</li>';
  const c=S.cnt.day===ptDay()?S.cnt:{n:0,by:{}},u=S.use[monthKey()]||{req:0},d=ptDay();
  const ex=Object.entries(S.ex).filter(([,v])=>v===d).map(([m])=>m);
  $('#usage').innerHTML=`<div class="stats" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div class="stat"><b>${c.n}</b><span>checks today</span></div><div class="stat"><b>${+u.req||0}</b><span>this month</span></div></div>`+
    (Object.keys(c.by||{}).length?`<p class="mute" style="font-size:14px">Today by model: ${Object.entries(c.by).map(([m,n])=>`${esc(m)} ${n}${ex.includes(m)?' (limit reached)':''}`).join(' · ')}</p>`:'')}
function phTip(p){const P=PH[p],ls=PH_LESSON[p],L=ls&&LESSONS.find(l=>l.id===ls);$$('#hard .chip').forEach(b=>b.classList.toggle('sel',b.dataset.ph===p));
  $('#hardTip').innerHTML=`<ul class="tips"><li><b class="ipa">/${esc(p)}/</b>${P?` as in <b>${esc(P[0].replace(/^[^ ]+ in /,''))}</b>: ${esc(P[1])}`:': listen slowly and copy this sound.'}${L?`<div class="row" style="margin-top:8px"><button class="btn red" data-go="${esc(L.id)}">Practice: ${esc(L.name)}</button></div>`:''}</li></ul>`}

/* the sounds Gemini flagged most: [sound, times flagged, average score] */
const hardList=()=>Object.entries(S.snds).filter(([,v])=>arr(v)[0]>=2).map(([p,v])=>[p,v[0],Math.round(v[1]/v[0])]).sort((a,b)=>b[1]-a[1]||a[2]-b[2]).slice(0,10);
/* Gemini writes 8 sentences packed with your 3 hardest sounds */
async function makeDrill(btn){if(!hasKey()){needSetup();return}
  const top=hardList().slice(0,3);if(!top.length){toast('Practice a few sentences first, so the lab knows your hard sounds.');return}
  const list=top.map(([p])=>`/${p}/${PH[p]?` (${PH[p][0]})`:''}`).join(', '),l1=String(S.l1||'').replace(/[^\p{L} ,()-]/gu,'').trim().slice(0,40);
  btn.disabled=true;btn.textContent='Gemini is writing…';
  try{const{j}=await generate({contents:[{role:'user',parts:[{text:`Write 8 different natural sentences for an English learner${l1?` whose first language is ${l1}`:''} to say out loud with an American accent. Pack them with these sounds the learner finds hard: ${list}. Each sentence 4 to 12 words, everyday spoken American English, numbers written as words, no names.
For each sentence, "s" is the sounds-like spelling of how a relaxed American says it: the stressed syllables of the important words in CAPITALS (only the stressed syllable, e.g. buh-NAN-uh), everything else lowercase; ‿ between words that run together; weak words respelled (tuh for "to", fer for "for", 'n for "and", uh for "of"); the flap T written as D (WAH-der); | between thought groups; end with ↗ if the voice goes up or ↘ if it goes down. Example: "Can I get a bottle of water?" → "kuh-nai GED‿uh BAH-dl‿uh WAH-der ↗".`}]}],
      generationConfig:{responseMimeType:'application/json',responseSchema:{type:'ARRAY',items:{type:'OBJECT',properties:{t:STR,s:STR},required:['t','s'],propertyOrdering:['t','s']}}}});
    const t=answerText(j);let L=null;try{L=JSON.parse(t)}catch(e){const m=t.match(/\[[\s\S]*\]/);try{L=m?JSON.parse(m[0]):null}catch(x){}}
    L=arr(L).map(n1).map(x=>({t:x.t.trim(),s:x.s.trim()})).filter(x=>x.t.split(/\s+/).length>=3).slice(0,10);
    if(!L.length)throw{msg:'Gemini’s answer couldn’t be read. Try again.'};
    S.drill=L;S.drillFor=top.map(([p])=>PH[p]?PH[p][0]:'/'+p+'/').join(', ');setId='drill';idx=0;save();show('practice');renderCard()}
  catch(e){toast(gErr(e))}
  finally{btn.disabled=false;btn.textContent='New sentences for these sounds'}}

/* ---------- check-up: the same test every two weeks, so the scores are fair to compare ---------- */
/* never change these: every check-up must use exactly the same test */
const CHECK=[
["I think the weather will be better this weekend.","I THINK the WEH-ther‿ul be BED-er | this WEEK-end ↘"],
["She works at a small coffee shop downtown.","she WERKS‿at‿uh SMALL KAH-fee SHAHP | down-TOWN ↘"],
["My brother really likes rice and fried chicken.","my BRUH-ther REE-lee LIKES RICE | 'n FRIED CHIK-in ↘"],
["We visited six cities in three months.","we VIZ-i-did SIKS SI-deez | in THREE MUNTHS ↘"],
["Could you text me the address after the meeting?","kud-juh TEKST me thee AD-dres | af-ter the MEE-ding ↗"],
["I'm going to call you later, okay?","I'm GON-na CALL‿ya LAY-der | oh-KAY ↗"],
["The first step is the hardest part.","the FERST STEP | iz the HAR-dist PART ↘"],
["He asked if we could sit in the front seat.","he ASKT‿if we-kud SIT‿in the FRUNT SEAT ↘"],
["Do you want tea, coffee, or a glass of water?","dyuh-want TEA ↗ | KAH-fee ↗ | er‿uh GLASS‿uh WAH-der ↘"],
["Honestly, I didn't expect it to be so good.","AH-nist-lee | I DID-'nt ik-SPEK-tit tuh-bee SO GOOD ↘"]];
const TALK='Introduce yourself. Say who you are, what you do every day, and what you enjoy doing. Try to keep talking for about one minute.';
const CK_DAYS=14,DAY=864e5;
const MICSVG='<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
const lastCk=()=>S.checks[S.checks.length-1]||null;
const ckDueAt=()=>{const l=lastCk();return l?l.at+CK_DAYS*DAY:0};
const ckDue=()=>Date.now()>=ckDueAt();
const fmtD=t=>new Date(t).toLocaleDateString('en',{month:'short',day:'numeric'});
const avg=a=>{const v=a.filter(x=>x!==null&&x!==undefined&&Number.isFinite(+x)).map(Number);return v.length?Math.round(v.reduce((p,q)=>p+q,0)/v.length):null};
const sname=p=>PH[p]?PH[p][0].replace(/^[^ ]+ in /,''):'';
/* the one-minute talks are kept on this phone (IndexedDB) so you can hear yourself improve */
const IDB=(()=>{let p=null;const open=()=>p||(p=new Promise((res,rej)=>{const r=indexedDB.open('accent-lab',1);r.onupgradeneeded=()=>r.result.createObjectStore('rec');r.onsuccess=()=>res(r.result);r.onerror=()=>{p=null;rej(r.error)}}));
  const tx=(m,f)=>open().then(db=>new Promise((res,rej)=>{const t=db.transaction('rec',m),q=f(t.objectStore('rec'));t.oncomplete=()=>res(q&&q.result);t.onerror=t.onabort=()=>rej(t.error)}));
  return{put:(k,v)=>tx('readwrite',s=>s.put(v,k)),get:k=>tx('readonly',s=>s.get(k)),clear:()=>tx('readwrite',s=>s.clear())}})();
let ckBusy=false,ckMsg=null,ckTick=null,ckLast=null;
function renderCheck(){const B=$('#ckBody'),c=S.chk;clearInterval(ckTick);
  if(ckLast)B.innerHTML=ckReport(ckLast);
  else if(!c){const l=lastCk(),due=ckDue();
    B.innerHTML=`<h3 style="margin-top:4px">Your check-up</h3>
    <p style="font-size:16px">Every two weeks, take the same short test: 10 sentences and a one-minute talk. The test never changes, so your scores are fair to compare, and you can hear how your voice has changed.</p>
    <p class="banner">${!l?'Take your first check-up now. It sets your starting point.':due?`It’s been ${Math.floor((Date.now()-l.at)/DAY)} days since your last check-up. Time for the next one!`:`Your next check-up is on <b>${fmtD(ckDueAt())}</b>. Until then, practice a little every day.`}</p>
    <div class="row"><button class="btn ${due?'red':''}" data-act="ckStart">${due?'Start the check-up':'Take it early anyway'}</button></div>
    <p class="mute" style="font-size:14px;margin-top:10px">About 5 minutes, in a quiet place. Read each sentence once at your normal speed, without listening to the coach first: this measures how you speak on your own.</p>`}
  else{const talk=c.i>=CHECK.length;
    B.innerHTML=`<div class="shadow"><div class="ckhead"><p class="lbl" style="margin:0">${talk?'Part 2 of 2 · One-minute talk':`Part 1 of 2 · Sentence ${c.i+1} of ${CHECK.length}`}</p><button class="link" data-act="ckLater">Finish later</button></div>
      ${talk?'':`<div class="dots" aria-hidden="true">${CHECK.map((_,k)=>`<i class="${k<c.i?'on':k===c.i?'cur':''}"></i>`).join('')}</div>`}
      <p class="cktarget${talk?' q':''}">${esc(talk?TALK:CHECK[c.i][0])}</p>${talk?'<p class="clock" id="ckClock" hidden>0:00</p>':''}
      <div class="speak"><button class="micbig" id="ckMic" data-act="ckMic" aria-label="Record"${ckBusy?' disabled':''}>${MICSVG}</button><div class="meter" id="ckMeter" aria-hidden="true" hidden>${'<i></i>'.repeat(7)}</div>
      <p class="miclbl" id="ckTxt">${ckBusy?'Gemini is listening to you…':talk?'Tap and start talking. Tap again when you finish (it stops by itself after 75 seconds).':'Tap, then read it once at your normal speed'}</p></div></div>
      ${ckMsg?`<p class="${ckMsg.err?'err':'mute'}" style="margin-top:12px">${esc(ckMsg.t)}</p>`:''}`}
  renderCkHist()}
async function ckMic(){
  if(R&&!R.stopped){stopRec('tap');return}
  if(ckBusy||!S.chk)return;if(!hasKey()){needSetup();return}
  const c=S.chk,talk=c.i>=CHECK.length,x=talk?{t:'',s:''}:{t:CHECK[c.i][0],s:CHECK[c.i][1]};
  if(!await startRec({x,meter:'#ckMeter',quiet:talk?6000:1400,max:talk?75000:25000,wait:talk?15000:9000,done:ckDone}))return;
  $('#ckMic').classList.add('on');$('#ckMeter').hidden=false;$('#ckTxt').textContent=talk?'Listening… tap again when you finish':'Listening… it stops when you finish';
  if(talk){const t0=Date.now(),cl=$('#ckClock');cl.hidden=false;ckTick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);cl.textContent=Math.floor(s/60)+':'+pad(s%60)},250)}}
async function ckDone(me,why){clearInterval(ckTick);
  if(why==='hidden'||!S.chk){renderCheck();return}
  if(!me.speech){ckMsg={t:'I didn’t hear you. Tap the red button, then speak clearly, close to the phone.',err:1};renderCheck();return}
  keep(me);const talk=S.chk.i>=CHECK.length;ckBusy=true;ckMsg=null;renderCheck();
  try{const pcm=resample16(trim(last.x,last.sr),last.sr);
    if(!talk){const{o,model}=await assess(me.x,b64(wav16(pcm)),{temperature:0}),A=gNorm(o);
      if(A.speech==='none'||!A.words.length){ckMsg={t:'Gemini couldn’t hear clear speech. Read this sentence again, a little louder.',err:1};return}
      if(A.speech==='different'){ckMsg={t:`That sounded like a different sentence${A.heard?`: “${A.heard}”`:''}. Read the sentence on the card.`,err:1};return}
      const c=S.chk;c.res.push({s:Math.round(main(A.sc)),acc:A.sc.acc,flu:A.sc.flu,pro:A.sc.pro,ph:A.words.flatMap(w=>w.ph.map(q=>q.p)),model});c.i++;save();
      ckMsg={t:`Sentence ${c.i}: ${c.res[c.res.length-1].s}. ${c.i<CHECK.length?'Next one.':'Last part: the one-minute talk.'}`}}
    else{const{o,model}=await assessTalk(b64(wav16(pcm)),TALK);
      if(o.speech==='none'){ckMsg={t:'Gemini couldn’t hear clear speech. Try the talk again, close to the phone.',err:1};return}
      await finishCheck(o,model,pcm)}}
  catch(e){ckMsg={t:gErr(e),err:1}}
  finally{ckBusy=false;renderCheck();if(curView==='check')window.scrollTo({top:0})}}
async function finishCheck(o,model,pcm){const c=S.chk,res=arr(c.res),n=x=>num(x)===null?null:clamp(Math.round(+x),0,100);
  const t={sounds:n(o.sounds),flow:n(o.flow),melody:n(o.melody),natural:n(o.natural),overall:n(o.overall)};
  const dur=pcm.length/16000,words=(String(o.heard||'').match(/[A-Za-z0-9'’]+/g)||[]).length,sen=avg(res.map(r=>r.s));
  const snds={};for(const r of res)for(const p of arr(r.ph))snds[p]=(snds[p]||0)+1;
  const probs=arr(o.problems).map(obj).map(q=>({p:nIPA(q.target),said:nIPA(q.said),w:String(q.word||'').trim(),n:clamp(Math.round(+q.times||1),1,20),tip:String(q.tip||'').trim()})).filter(q=>q.p);
  for(const q of probs)snds[q.p]=(snds[q.p]||0)+q.n;
  const at=Date.now(),rec={at,total:avg([sen,t.overall]),sen,talk:t.overall,acc:avg([avg(res.map(r=>r.acc)),t.sounds]),flu:avg([avg(res.map(r=>r.flu)),t.flow]),pro:avg([avg(res.map(r=>r.pro)),t.melody]),nat:t.natural,
    wpm:dur>8&&words?Math.round(words/(dur/60)):null,dur:Math.round(dur),snds,tips:arr(o.top_tips).map(x=>String(x).trim()).filter(Boolean).slice(0,3),probs:probs.slice(0,6),heard:String(o.heard||'').slice(0,1500),model,audio:false};
  try{await IDB.put(at,new Blob([wav16(pcm)],{type:'audio/wav'}));rec.audio=true;if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
  S.checks.push(rec);if(S.checks.length>60)S.checks.shift();S.chk=null;ckLast=rec;ckMsg=null;save();renderNeed()}
function ckReport(r){const L=S.checks,prev=L[L.indexOf(r)-1]||null;
  const band=v=>v>=90?'Sounds native.':v>=75?'Clear, with a light accent.':v>=60?'Easy to understand, with a clear accent.':'Still hard to understand in places.';
  const dl=(a,b)=>a==null||b==null?'':a>b?`<span class="delta">+${a-b}</span>`:a<b?`<span class="delta down">${a-b}</span>`:'<span class="mute">no change</span>';
  const bars=[['Sounds','acc'],['Smooth flow','flu'],['Rhythm and melody','pro'],['Natural phrasing','nat']];
  return`<div class="res" style="border-top:0;margin-top:0;padding-top:4px"><p class="lbl">Check-up · ${fmtD(r.at)}</p>
  <div class="rhead"><div class="ovr"><b>${r.total??'–'}</b><span>check-up</span></div><p><b>${band(r.total||0)}</b> ${prev?`${dl(r.total,prev.total)} since your last check-up on ${fmtD(prev.at)}.`:'This is your starting point. Take the next one in two weeks and compare.'}</p></div>
  <div class="scores">${bars.map(([l,k])=>{const v=r[k];return`<div class="bar"><span>${l}${prev&&prev[k]!=null&&v!=null?`<small>${dl(v,prev[k])||'&nbsp;'}</small>`:''}</span><div class="track"><i style="width:${v??0}%"></i></div><b>${v??'–'}</b></div>`}).join('')}</div>
  <p class="mute" style="font-size:15px;margin-top:10px">Sentences ${r.sen??'–'} · One-minute talk ${r.talk??'–'}${r.wpm?` · ${r.wpm} words per minute (relaxed Americans: about 130 to 160)`:''}</p>
  ${r.tips.length?`<h3>Work on these next</h3><ul class="notes">${r.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  ${r.probs.length?`<h3>Sounds to fix in your talk</h3><ul class="tips">${r.probs.map(q=>`<li><b class="ipa">/${esc(q.p)}/</b>${sname(q.p)?` as in <b>${esc(sname(q.p))}</b>`:''}${q.w?` · heard in “${esc(q.w)}”`:''}${q.tip?`<br>${esc(q.tip)}`:''}</li>`).join('')}</ul>`:''}
  <div class="row"><button class="btn ink" data-act="ckClose">Done</button></div></div>`}
function renderCkHist(){const H=$('#ckHist'),L=S.checks;if(!L.length){H.innerHTML='';return}
  const tot={};for(const r of L)for(const [p,k] of Object.entries(obj(r.snds)))tot[p]=(tot[p]||0)+(+k||0);
  const top=Object.entries(tot).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([p])=>p),R6=L.slice(-6);
  H.innerHTML=`<h3>Your check-ups</h3>${L.length>=2?ckGraph(L):'<p class="mute" style="font-size:15px">After your next check-up, a line here will show your change.</p>'}
  ${top.length?`<h3>Your hard sounds, check-up by check-up</h3><p class="mute" style="font-size:14px;margin-bottom:8px">How many times each sound was off${R6.length>1?`, from ${fmtD(R6[0].at)} to ${fmtD(R6[R6.length-1].at)}`:''}. Going down means it’s getting better.</p>
  <ul class="trend">${top.map(p=>`<li><span><b class="ipa">/${esc(p)}/</b>${sname(p)?` <span class="mute">as in ${esc(sname(p))}</span>`:''}</span><b>${R6.map(r=>+obj(r.snds)[p]||0).join(' → ')}</b></li>`).join('')}</ul>`:''}
  <h3>All results</h3>${L.filter(r=>r.audio).length>=2?'<p class="mute" style="font-size:14px">Play your first talk, then your latest one: it’s the clearest way to hear your progress.</p>':''}
  ${L.slice().reverse().map(r=>`<div class="ckrow"><div class="ckline"><span><b>${fmtD(r.at)}</b> · ${r.total??'–'}</span><span class="mute" style="font-size:14px">sentences ${r.sen??'–'} · talk ${r.talk??'–'}${r.wpm?` · ${r.wpm} wpm`:''}</span></div>${r.audio?`<button class="link" data-ckplay="${r.at}">Listen to your talk</button><div id="cka${r.at}"></div>`:''}</div>`).join('')}`}
function ckGraph(L){L=L.slice(-12);const W=320,H=170,pl=12,pr=12,pt=18,pb=22,vals=L.map(r=>r.total??0),lo=Math.max(0,Math.min(50,Math.min(...vals)-10)),hi=100;
  const X=i=>pl+(L.length===1?(W-pl-pr)/2:i*(W-pl-pr)/(L.length-1)),Y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb);let g='';
  for(const [v,l] of [[90,'90 native'],[75,'75 light accent'],[60,'60 clear accent']])if(v>lo)g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${W-pr}" y="${(Y(v)-3).toFixed(1)}" text-anchor="end">${l}</text>`;
  g+=`<path d="${L.map((r,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(r.total??0).toFixed(1)).join(' ')}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  L.forEach((r,i)=>{const x=X(i).toFixed(1),y=Y(r.total??0);g+=`<circle cx="${x}" cy="${y.toFixed(1)}" r="4" fill="var(--red)"/><text class="pv" x="${x}" y="${(y-8).toFixed(1)}" text-anchor="middle">${r.total??''}</text>`;
    if(L.length<=6||i%2===0||i===L.length-1)g+=`<text x="${x}" y="${H-6}" text-anchor="${i===0?'start':i===L.length-1?'end':'middle'}">${fmtD(r.at)}</text>`});
  return`<svg class="cgraph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Check-up scores: ${L.map(r=>fmtD(r.at)+' '+(r.total??'none')).join(', ')}">${g}</svg>`}
async function ckPlay(at){const box=$('#cka'+at);if(!box)return;if(box.innerHTML){box.innerHTML='';return}
  try{const b=await IDB.get(at);if(!b)throw 0;stopPlay();box.innerHTML=`<audio controls preload="metadata" src="${URL.createObjectURL(b)}"></audio>`}
  catch(e){box.innerHTML='<p class="mute" style="font-size:14px">This recording isn’t on this phone anymore.</p>'}}

/* ---------- setup ---------- */
const rateTxt=r=>(+r).toFixed(2).replace(/0$/,'')+'×';
function fillSetup(){$('#keyIn').value=KEY.key;$('#l1In').value=S.l1||'';$('#rateIn').value=S.rate;$('#rateOut').textContent=rateTxt(S.rate);$('#sndIn').checked=!!S.snd;
  $('#keyMsg').textContent=hasKey()?'Connected. Your key is saved on this phone.':'';fillModels();fillVoices()}
function fillModels(){const L=MODELS.length?MODELS:[];$('#modelIn').innerHTML='<option value="auto">Automatic (recommended)</option>'+L.map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('');
  $('#modelIn').value=L.includes(S.model)?S.model:'auto'}
function fillVoices(){const el=$('#voiceIn');if(!VOICES.length){el.innerHTML='<option value="">Default American voice</option>';return}
  el.innerHTML=VOICES.map(v=>`<option value="${esc(v.voiceURI)}">${esc(v.name)}</option>`).join('');const v=voice();el.value=v?v.voiceURI:''}
async function saveKey(){const key=$('#keyIn').value.trim().replace(/\s+/g,''),msg=$('#keyMsg');S.l1=$('#l1In').value.trim().slice(0,40);save();
  if(!key){msg.textContent='Paste your key first.';return}
  const old=KEY;KEY={key};msg.textContent='Testing…';
  try{const L=await listModels();if(!L.length)throw{msg:'your key works, but no Gemini Flash model is available for it'};
    const{j}=await generate({contents:[{role:'user',parts:[{text:'Reply with the single word OK.'}]}]});answerText(j);
    try{localStorage.setItem('al-key',JSON.stringify(KEY))}catch(e){}
    msg.textContent='Connected. Your key is saved on this phone.';fillModels();renderNeed()}
  catch(e){KEY=old;msg.textContent=gErr(e);renderNeed()}}
const renderNeed=()=>{$('#needKey').hidden=hasKey();
  const show=hasKey()&&(!!S.chk||ckDue());$('#ckNote').hidden=!show;
  if(show)$('#ckNoteTxt').innerHTML=S.chk?'<b>Check-up:</b> you started one. Finish it when you have three minutes.':!lastCk()?'<b>Check-up:</b> take your first one to set your starting point. About 5 minutes.':'<b>Check-up time!</b> It’s been two weeks. See how much you’ve improved.'};

/* ---------- routing ---------- */
const VIEWS=['practice','check','progress','setup'];let curView='';
const vname=v=>VIEWS.includes(v)?v:'practice';
function go(v){v=vname(v);if(R&&!R.stopped)stopRec('hidden');curView=v;stopPlay();$$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);$$('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===v)));
  if(v==='progress')renderProgress();if(v==='check')renderCheck();if(v==='setup')fillSetup();if(v==='practice'){renderSets();renderNeed()}window.scrollTo({top:0})}
function show(v){go(v);if(location.hash!=='#'+curView)location.hash=curView}
window.addEventListener('hashchange',()=>{if(vname(location.hash.slice(1))!==curView)go(location.hash.slice(1))});

/* ---------- events ---------- */
$('#meter').innerHTML='<i></i>'.repeat(7);
const ACT={mic:micClick,mic2:()=>{micClick()},play:()=>{const x=cur();if(x)speak(x.t,$('#play'))},slow:()=>{const x=cur();if(x)speak(x.t,$('#slow'),.75)},
  play2:()=>{const x=cur();if(x)speak(x.t,document.querySelector('[data-act="play2"]'))},mine:()=>playMine(document.querySelector('[data-act="mine"]')),
  prev:()=>step(-1),next:()=>step(1),goSetup:()=>show('setup'),saveKey,drill:()=>makeDrill($('#drillBtn')),
  goCheck:()=>show('check'),ckMic,ckStart:()=>{if(!hasKey()){needSetup();return}S.chk={at:Date.now(),i:0,res:[]};ckMsg=null;ckLast=null;save();renderCheck();window.scrollTo({top:0})},
  ckLater:()=>{if(R&&!R.stopped)stopRec('hidden');toast('Saved. Come back to finish it any time.');show('practice')},ckClose:()=>{ckLast=null;renderCheck();window.scrollTo({top:0})},
  showKey:()=>{const k=$('#keyIn'),on=k.type==='password';k.type=on?'text':'password';$('#showKeyBtn').textContent=on?'Hide key':'Show key'},
  tryVoice:()=>speak('Hi! Can I get a bottle of water? I’m gonna practice my American accent today.',null),
  addMine:()=>{const v=$('#mineIn').value.trim().replace(/\s+/g,' ');if(!v)return;if(v.length>200){toast('Keep it under 200 characters.');return}
    S.mine.push(v);save();$('#mineIn').value='';setId='mine';idx=S.mine.length-1;renderSets();renderCard()}};
document.addEventListener('click',e=>{if(AC&&AC.state!=='running')AC.resume().catch(()=>{});
  const t=e.target.closest('button,[data-say]');if(!t||t.disabled)return;
  if(t.dataset.tab){show(t.dataset.tab);return}
  if(t.dataset.say!==undefined){speak(t.dataset.say,t,+t.dataset.rate||1);return}
  if(t.dataset.wi!==undefined){wordDetail(+t.dataset.wi);return}
  if(t.dataset.ph){phTip(t.dataset.ph);return}
  if(t.dataset.ckplay){ckPlay(+t.dataset.ckplay);return}
  if(t.dataset.go){setId=t.dataset.go;idx=0;show('practice');renderCard();return}
  if(t.dataset.del!==undefined){S.mine.splice(+t.dataset.del,1);save();idx=Math.min(idx,Math.max(0,S.mine.length-1));renderSets();renderCard();return}
  const a=t.dataset.act;if(ACT[a])ACT[a]()});
$('#lesson').addEventListener('change',e=>{setId=e.target.value;idx=0;stopPlay();renderSets();renderCard()});
$('#hideTxt').addEventListener('change',()=>renderCard());
for(const id of ['#target','#snd'])$(id).addEventListener('click',()=>{$('#target').classList.remove('hid');$('#snd').classList.remove('hid')});
$('#mineIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ACT.addMine()}});
$('#voiceIn').addEventListener('change',e=>{S.voice=e.target.value;save();speak('Hi! This is how I sound.',null)});
$('#modelIn').addEventListener('change',e=>{S.model=e.target.value;save()});
$('#l1In').addEventListener('change',e=>{S.l1=e.target.value.trim().slice(0,40);save()});
$('#rateIn').addEventListener('input',e=>{S.rate=+e.target.value;$('#rateOut').textContent=rateTxt(S.rate)});
$('#rateIn').addEventListener('change',()=>{save();speak('This is my speaking speed.',null)});
$('#sndIn').addEventListener('change',e=>{S.snd=e.target.checked;save();renderCard()});
let eraseArm=0;
$('#erase').addEventListener('click',()=>{const b=$('#erase');if(Date.now()-eraseArm>4000){eraseArm=Date.now();b.textContent='Tap again to erase everything, including your key';setTimeout(()=>{b.textContent='Erase all my data'},4000);return}
  try{['al-state','al-key','al-models','al-voices'].forEach(k=>localStorage.removeItem(k))}catch(e){}S=DEF();KEY={key:''};MODELS=[];ckLast=null;ckMsg=null;IDB.clear().catch(()=>{});b.textContent='Erase all my data';fillSetup();renderHead();renderNeed();toast('All your data and your key were erased.')});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(R&&!R.stopped)stopRec('hidden');stopPlay()}});
if(SS){loadVoices();try{SS.addEventListener('voiceschanged',loadVoices)}catch(e){SS.onvoiceschanged=loadVoices}}

/* ---------- start ---------- */
renderHead();renderSets();renderCard();go(location.hash.slice(1));
if(hasKey()&&!MODELS.length)listModels().then(()=>{if(curView==='setup')fillModels()}).catch(()=>{});
window.__al={gNorm,nIPA,rank,S:()=>S};
})();
