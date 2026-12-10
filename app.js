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
const DEF=()=>({voice:'',gv:'Puck',gvPick:false,rate:1,snd:true,model:'auto',l1:'',att:[],snds:{},wd:{},days:{},use:{},cnt:{},ex:{},mine:[],pos:{},drill:[],drillFor:'',checks:[],chk:null,lvl:'B1',lang:'English',auto:true,daily:{},notes:[],hist:[],phr:{}});
let S=DEF();
try{const j=obj(JSON.parse(localStorage.getItem('al-state')));S={...DEF(),...j,att:arr(j.att),snds:obj(j.snds),wd:obj(j.wd),days:obj(j.days),use:obj(j.use),cnt:obj(j.cnt),ex:obj(j.ex),mine:arr(j.mine).map(String),pos:obj(j.pos),drill:arr(j.drill),drillFor:String(j.drillFor||''),checks:arr(j.checks).filter(r=>r&&r.at).map(r=>({snds:{},tips:[],probs:[],...r})),chk:j.chk&&typeof j.chk==='object'&&Array.isArray(j.chk.res)?j.chk:null,daily:obj(j.daily),notes:arr(j.notes).filter(n=>n&&n.better),hist:arr(j.hist),phr:obj(j.phr),gv:String(j.gv||'Puck')};if(!S.gvPick)S.gv='Puck'/* a natural voice is the default; a voice picked in Setup is kept */}catch(e){}
const save=()=>{try{localStorage.setItem('al-state',JSON.stringify(S))}catch(e){toast('This phone’s storage is full.')}};
let KEY={key:''};try{const k=obj(JSON.parse(localStorage.getItem('al-key')));if(typeof k.key==='string')KEY={key:k.key}}catch(e){}
const hasKey=()=>!!KEY.key;
let CKEY='';try{CKEY=String(obj(JSON.parse(localStorage.getItem('al-ckey'))).key||'')}catch(e){}
const hasCKey=()=>!!CKEY;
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
  const ph=arr(S.phr['t'+shownId]).map(n1).filter(x=>x.t),tp=TOP[shownId];
  if(ph.length&&tp)L.push({id:'phr',g:'y',name:'Topic phrases',tip:`Phrases an American might use for “${tp.t}” Say each one as a single chunk.`,focus:'natural everyday American phrases for talking about this topic: '+tp.t,s:ph});
  const nb=S.notes.slice(0,30).map(n=>({t:n.better,s:n.s||''}));
  if(nb.length)L.push({id:'notebook',g:'y',name:'My corrections',tip:'Your own sentences, the way an American would say them. Saying them out loud helps the fix stick.',focus:'short everyday sentences like the learner’s own corrected sentences',s:nb});
  for(const k of ['review','answer','fresh'])if(extra[k])L.push(extra[k]);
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
let R=null,scoring=false,playing=null,thinking=0;
function lamp(){const s=R&&!R.stopped?'Listening…':scoring||thinking?'Gemini is listening to you…':playing?(playing.loading?'Getting the voice…':'Playing…'):'Ready';$('#status').textContent=s;$('#lamp').classList.toggle('lit',!!(R&&!R.stopped)||!!playing)}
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
  const all=arr(j.models).filter(m=>arr(m.supportedGenerationMethods).includes('generateContent')).map(m=>String(m.name||'').replace(/^models\//,''));
  const tts=rankTts(all);if(tts.length){TTSM=tts;try{localStorage.setItem('al-tts',JSON.stringify(tts))}catch(e){}}
  const L=rank(all);
  MODELS=L;try{localStorage.setItem('al-models',JSON.stringify(L))}catch(e){}return L}
const cool={};
function order(){const base=MODELS.length?MODELS:FALLBACK;const L=S.model&&S.model!=='auto'?[S.model,...base.filter(m=>m!==S.model)]:[...base];const d=ptDay();
  return L.filter(m=>S.ex[m]!==d&&!(cool[m]>Date.now()))}
function thinkCfg(m){if(/^gemini-2\.5-flash/.test(m))return{thinkingBudget:0};if(/^gemini-2\.5-pro/.test(m))return{thinkingBudget:128};if(/^gemini-([3-9]|\d\d)/.test(m)||/latest/.test(m))return{thinkingLevel:'low'};return null}
function count(model,tok){const m=monthKey(),u=S.use[m]||(S.use[m]={req:0,tok:0});u.req=(+u.req||0)+1;u.tok=(+u.tok||0)+(+tok||0);
  const k=Object.keys(S.use).sort();while(k.length>13)delete S.use[k.shift()];
  const d=ptDay();if(S.cnt.day!==d)S.cnt={day:d,n:0,by:{}};S.cnt.n++;S.cnt.by[model]=(S.cnt.by[model]||0)+1;save()}
/* try the best model; on a daily limit move to the next one */
async function generate(body,ms){const tried=[];let lastErr=null;
  for(const m of order()){if(tried.length>=4)break;tried.push(m);
    let tc=thinkCfg(m),schema=true;
    for(let attempt=0;attempt<3;attempt++){
      const b=JSON.parse(JSON.stringify(body));b.generationConfig=b.generationConfig||{};if(tc)b.generationConfig.thinkingConfig=tc;if(!schema)delete b.generationConfig.responseSchema;
      try{const j=await gfetch('models/'+encodeURIComponent(m)+':generateContent',b,ms||90000);count(m,obj(j.usageMetadata).totalTokenCount);return{j,model:m}}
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
const FAVV=['Evan','Nathan','Tom','Aaron','Alex','Ava','Zoe','Allison','Samantha','Susan','Joelle','Noelle','Nicky'];/* men first, then women */
/* iPhone marks its best voices in the voice's ID, e.g. com.apple.voice.premium.en-US.Ava */
const vq=v=>{const t=(v.name||'')+' '+(v.voiceURI||'');return/premium/i.test(t)?'Premium':/enhanced/i.test(t)?'Enhanced':''};
function loadVoices(){if(!SS)return;let all=[];try{all=SS.getVoices()}catch(e){}
  const us=all.filter(v=>/^en[-_]US/i.test(v.lang)&&!NOVELTY.test(v.name));
  /* Chrome's "Google" voices stream from the internet: they can stay silent or cut off after about 15 seconds, so the voices built into the device come first */
  const gnet=v=>!v.localService&&/google/i.test(v.name);
  const rk=v=>(gnet(v)?60:vq(v)==='Premium'?0:vq(v)==='Enhanced'?20:/natural|online|neural/i.test(v.name)?30:40)+(i=>i<0?15:i)(FAVV.findIndex(f=>v.name.startsWith(f)));
  VOICES=us.sort((a,b)=>rk(a)-rk(b)||a.name.localeCompare(b.name));if(curView==='setup')fillVoices()}
let skipNet=false;/* set when an online voice stayed silent: use the device's own voices from then on */
const okV=v=>!(skipNet&&!v.localService);
const voice=()=>VOICES.find(v=>v.voiceURI===S.voice&&okV(v))||VOICES.find(okV)||VOICES[0]||null;
function stopPlay(){const p=playing;playing=null;if(p){if(p.tts){clearTimeout(p.guard);clearTimeout(p.watch);try{SS.cancel()}catch(e){}}else if(p.el){try{p.el.pause()}catch(e){}}else{try{p.src.stop()}catch(e){}}if(p.btn)p.btn.classList.remove('on')}lamp()}
function speak(text,btn,mul,retry,dev){if(!text)return;
  if(btn&&playing&&playing.btn===btn&&!retry){stopPlay();return}
  if(!dev&&!retry&&natOn(talkSay)){sayGem(text,btn,mul,talkSay);return}
  if(!SS){toast('This browser has no built-in voices.');return}
  const had=!!(playing&&playing.tts);stopPlay();audioMode('playback');
  /* clear the speech queue only when something is in it: iPhone Safari drops a sentence that starts right after a clear,
     so after clearing, wait a moment before speaking */
  const stuck=!had&&!retry&&SS.pending;if(stuck){try{SS.cancel()}catch(e){}}
  try{if(SS.paused)SS.resume()}catch(e){}
  const u=new SpeechSynthesisUtterance(text);u.lang='en-US';const v=voice();if(v)u.voice=v;const rate=clamp((+S.rate||1)*(mul||1),.5,1.5);u.rate=rate;
  const me={tts:true,btn,u,started:false};playing=me;if(btn)btn.classList.add('on');lamp();
  const end=()=>{clearTimeout(me.guard);clearTimeout(me.watch);if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};
  /* it didn't start: clear the queue and try once more; an online voice that stayed silent is swapped for one built into the device */
  const again=()=>{if(playing!==me)return;clearTimeout(me.guard);clearTimeout(me.watch);
    const net=v&&!v.localService&&VOICES.some(x=>x.localService);if(net)skipNet=true;
    playing=null;try{SS.cancel()}catch(e){}
    if(net){const lv=voice();toast(`The online voice didn’t play, so I switched to ${lv?lv.name.replace(/ - .*$/,''):'a built-in voice'}. You can change it in Setup.`)}
    setTimeout(()=>speak(text,btn,mul,true),150)};
  u.onstart=()=>{me.started=true};u.onend=end;
  u.onerror=e=>{const er=e&&e.error;if(er==='interrupted'||er==='canceled'){end();return}
    if(er==='not-allowed'){end();toast('Tap Listen again to hear the coach.');return}
    if(!me.started&&!retry){again();return}end()};
  me.watch=setTimeout(()=>{if(me.started)return;if(!retry){again();return}end();toast('No sound? Turn the volume up. On iPhone, also check that the side switch isn’t on silent.')},2500);
  me.guard=setTimeout(end,4000+text.length*110/rate);/* some phones never say "ended" */
  const go=()=>{if(playing!==me)return;try{SS.speak(u)}catch(e){end()}};
  if(had||stuck)setTimeout(go,120);else go()}
/* iPhone only lets a page speak after a tap: say an empty, silent sentence on the first tap so later sentences play */
if(SS){const unlock=()=>{try{ac().resume()}catch(e){}try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;u.lang='en-US';SS.speak(u)}catch(e){}};
  document.addEventListener('touchend',unlock,{once:true,capture:true});document.addEventListener('mousedown',unlock,{once:true,capture:true})}
async function playBuf(buf,btn){stopPlay();const a=ac();audioMode('playback');try{await a.resume()}catch(e){}
  const src=a.createBufferSource();src.buffer=buf;src.connect(a.destination);const me={src,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  src.onended=()=>{if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};src.start()}

/* ---------- a natural American voice: Gemini's speech model ---------- */
const GV=[['Puck','Puck: man, upbeat'],['Achird','Achird: man, friendly'],['Iapetus','Iapetus: man, clear'],['Charon','Charon: man, calm'],['Fenrir','Fenrir: man, lively'],['Kore','Kore: woman, clear'],['Aoede','Aoede: woman, relaxed'],['Leda','Leda: woman, young']];
const TTS_FB=['gemini-2.5-flash-preview-tts','gemini-2.5-flash-tts','gemini-2.5-pro-preview-tts'];
let TTSM=[];try{TTSM=arr(JSON.parse(localStorage.getItem('al-tts'))).map(String)}catch(e){}
function rankTts(L){return[...new Set(L.filter(n=>/^gemini-.*tts/.test(n)))].sort((a,b)=>(/pro/.test(a)-/pro/.test(b))||(ver(b)-ver(a))||(/preview/.test(a)-/preview/.test(b))||a.localeCompare(b)).slice(0,4)}
const gvName=()=>(GV.find(g=>g[0]===S.gv)||GV[0])[0];
const gemOn=()=>hasKey()&&S.gv!=='device'&&S.ttsOut!==ptDay();
const natOn=talk=>S.gv!=='device'&&((hasCKey()&&!cloudBad)||(!talk&&gemOn()));
let talkSay=false;/* set while a Talk reply is read */
const TC=new Map(),ttsCool={};let ttsListed=false,ttsWarned=false;
const ttsKey=t=>'tts3|'+gvName()+'|'+t;
/* clean the reading before it plays: cut the quiet tail and any short noise burst after the last word,
   then fade in and out so it never starts or stops with a click */
function cleanPcm(u8,rate){const n=u8.length>>1,dv=new DataView(u8.buffer,u8.byteOffset,n*2),x=new Float32Array(n);
  for(let i=0;i<n;i++)x[i]=dv.getInt16(i*2,true)/32768;
  const w=Math.max(1,Math.round(rate*.02)),W=Math.ceil(n/w),pk=new Float32Array(W);
  for(let k=0;k<W;k++){let m=0;for(let i=k*w,e=Math.min(n,i+w);i<e;i++){const a=Math.abs(x[i]);if(a>m)m=a}pk[k]=m}
  const loud=k=>pk[k]>.03;let k=W-1,skips=0;
  for(;;){while(k>=0&&!loud(k))k--;if(k<0)break;
    let b=k;while(b>=0&&loud(b))b--;let q=b;while(q>=0&&!loud(q))q--;
    if(skips<2&&q>=0&&(k-b)<=4&&(b-q)>=8){k=b;skips++;continue}/* a blip of 80 ms or less after a pause: not a word */
    break}
  const end=k<0?n:Math.min(n,(k+1)*w+Math.round(rate*.12)),y=x.subarray(0,end);
  const fi=Math.min(y.length,Math.round(rate*.006)),fo=Math.min(y.length,Math.round(rate*.05));
  for(let i=0;i<fi;i++)y[i]*=i/fi;for(let i=0;i<fo;i++)y[y.length-1-i]*=i/fo;return y}
function pcmBuf(u8,rate){const y=cleanPcm(u8,rate),b=ac().createBuffer(1,Math.max(1,y.length),rate);b.getChannelData(0).set(y);return b}
/* newer speech models send a WAV file: a header, the sound, then a block of file information at the end.
   Read as sound, those bytes play as a burst of static, so keep only the sound */
function unwav(u8,rate){const tag=(o)=>String.fromCharCode(u8[o],u8[o+1],u8[o+2],u8[o+3]);
  if(u8.length<12||tag(0)!=='RIFF'||tag(8)!=='WAVE')return{u8,rate};
  const dv=new DataView(u8.buffer,u8.byteOffset,u8.byteLength);let o=12,ch=1,bits=16,out=null;
  while(o+8<=u8.length){const id=tag(o);let sz=dv.getUint32(o+4,true);const st=o+8;
    if(id==='fmt '){ch=dv.getUint16(st+2,true)||1;rate=dv.getUint32(st+4,true)||rate;bits=dv.getUint16(st+14,true)||16}
    else if(id==='data'){if(sz>u8.length-st)sz=u8.length-st;out=u8.subarray(st,st+sz);break}
    o=st+sz+(sz&1)}
  if(!out)return{u8:new Uint8Array(0),rate};
  if(bits!==16)throw{msg:'audio format'};
  if(ch>1){const n=Math.floor(out.length/(2*ch)),m=new Uint8Array(n*2);for(let i=0;i<n;i++){m[2*i]=out[2*i*ch];m[2*i+1]=out[2*i*ch+1]}out=m}
  return{u8:new Uint8Array(out),rate}}
async function ttsFetch(text){/* only the sentence: anything else in the request gets read aloud too */
  let last=null,daily=0,tried=0;
  for(const m of(TTSM.length?TTSM:TTS_FB)){if(ttsCool[m]>Date.now())continue;tried++;
    try{const j=await gfetch('models/'+encodeURIComponent(m)+':generateContent',{contents:[{role:'user',parts:[{text}]}],
        generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:gvName()}}}}},45000);
      const p=arr(obj(obj(arr(j.candidates)[0]).content).parts).find(x=>x&&(x.inlineData||x.inline_data)),d=p&&(p.inlineData||p.inline_data);
      if(!d||!d.data)throw{msg:'no audio'};count(m,obj(j.usageMetadata).totalTokenCount);
      const rate=+((String(d.mimeType||d.mime_type||'').match(/rate=(\d+)/)||[])[1])||24000;
      const bin=atob(d.data),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);return unwav(u8,rate)}
    catch(e){last=e;const txt=(e.msg||'')+' '+(e.raw||'');
      if(e.http===429){if(/PerDay|per day|daily/i.test(txt)){daily++;ttsCool[m]=Date.now()+6*3600e3}else ttsCool[m]=Date.now()+60000;continue}
      if(e.http===404||(e.http===400&&/not found|not supported|unsupported/i.test(txt))){TTSM=TTSM.filter(x=>x!==m);continue}
      if(e.http>=500||e.msg==='no audio'||e.net)continue;
      throw e}}
  if(tried&&daily===tried){S.ttsOut=ptDay();save()}
  throw last||{busy:true}}
/* Slowly and the speed setting play the same recording slower, keeping the pitch: an audio element does that */
const AEL=new Audio();try{AEL.preservesPitch=true;AEL.webkitPreservesPitch=true;AEL.mozPreservesPitch=true}catch(e){}
let SILENT='',elURL='';
function playEl(c,r,btn){stopPlay();audioMode('playback');if(elURL)URL.revokeObjectURL(elURL);
  const y=cleanPcm(new Uint8Array(c.pcm),c.rate),i16=new Int16Array(y.length);for(let i=0;i<y.length;i++)i16[i]=clamp(Math.round(y[i]*32767),-32768,32767);
  elURL=URL.createObjectURL(new Blob([wav16(i16,c.rate)],{type:'audio/wav'}));
  const me={el:AEL,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  const done=()=>{if(playing===me){playing=null;if(btn)btn.classList.remove('on');lamp()}};
  AEL.onended=done;AEL.onerror=done;AEL.src=elURL;AEL.defaultPlaybackRate=r;AEL.playbackRate=r;
  AEL.play().then(()=>{AEL.playbackRate=r}).catch(()=>{done();playBuf(pcmBuf(new Uint8Array(c.pcm),c.rate),btn)})}

/* ---------- Google Cloud Text-to-Speech: the same natural voices, about 1 million free characters a month ---------- */
let cloudBad='';/* why the voice key failed, so it isn't tried on every tap */
async function cloudFetch(text,key){const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),30000);
  try{const r=await fetch('https://texttospeech.googleapis.com/v1/text:synthesize',{method:'POST',
      headers:{'Content-Type':'application/json','X-Goog-Api-Key':key||CKEY},
      body:JSON.stringify({input:{text},voice:{languageCode:'en-US',name:'en-US-Chirp3-HD-'+gvName()},audioConfig:{audioEncoding:'LINEAR16',sampleRateHertz:24000}}),
      signal:ctl.signal,cache:'no-store',referrerPolicy:'strict-origin'/* lets a key locked to this website work */});
    let j=null,raw='';try{raw=await r.text();j=JSON.parse(raw)}catch(e){}
    if(!r.ok){const e=obj(obj(j).error);throw{http:r.status,msg:String(e.message||''),raw:raw.slice(0,3000)}}
    const d=String(obj(j).audioContent||'');if(!d)throw{msg:'no audio'};
    const bin=atob(d),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);return unwav(u8,24000)}
  catch(e){if(e&&(e.http||e.msg==='no audio'))throw e;throw{net:true,abort:!!(e&&e.name==='AbortError'),msg:String(e&&e.message||e)}}
  finally{clearTimeout(t)}}
function cloudWhy(e){const t=((e&&e.msg)||'')+' '+((e&&e.raw)||''),h=e&&e.http;
  if(/API_KEY_INVALID|API key not valid/i.test(t))return'That key isn’t valid. Copy it again from Google Cloud.';
  if(/REFERRER|REFERER|referer|referrer/i.test(t))return`This key is locked to other websites. In Google Cloud, add ${location.origin}/* to the key’s website list.`;
  if(/billing/i.test(t))return'Turn on billing for this Google Cloud project: Billing → Link a billing account.';
  if(/SERVICE_DISABLED|has not been used|is disabled|not been enabled/i.test(t))return'Turn on the Cloud Text-to-Speech API for this project (APIs & Services → Library), wait a minute, then try again.';
  if(/API_KEY_SERVICE_BLOCKED|are blocked/i.test(t))return'This key isn’t allowed to use Text-to-Speech. In the key’s API restrictions, add Cloud Text-to-Speech API.';
  if(h===429)return'Google Cloud is busy or over its limit right now. Try again in a minute.';
  if(e&&e.net)return'Couldn’t reach Google Cloud. Check your internet.';
  return'Google Cloud said: '+((e&&e.msg)||('error '+h))}
const cloudFatal=e=>{const h=e&&e.http;return h===401||h===403||/API_KEY_INVALID|API key not valid/i.test(((e&&e.msg)||'')+((e&&e.raw)||''))};
async function saveCKey(){const key=$('#ckeyIn').value.trim().replace(/\s+/g,''),msg=$('#ckeyMsg');
  if(!key){msg.textContent='Paste your voice key first.';return}
  msg.textContent='Testing…';stopPlay();try{ac().resume()}catch(e){}
  try{const f=await cloudFetch('Hi! This is your new coach voice. Ready to practice?',key);
    CKEY=key;cloudBad='';try{localStorage.setItem('al-ckey',JSON.stringify({key}))}catch(e){}
    if(S.gv==='device'){S.gv='Puck';save()}fillSetup();
    $('#ckeyMsg').textContent='Connected. Your voice key is saved on this phone.';playBuf(pcmBuf(f.u8,f.rate),null)}
  catch(e){msg.textContent=cloudWhy(e)}}
function delCKey(){CKEY='';cloudBad='';try{localStorage.removeItem('al-ckey')}catch(e){}fillSetup();toast('Voice key removed.')}
async function sayGem(text,btn,mul,talk){stopPlay();const a=ac();audioMode('playback');try{a.resume()}catch(e){}/* wake the player inside the tap, or iPhone stays silent */
  const r=clamp((mul||1)*(+S.rate||1),.5,1.5),slowly=Math.abs(r-1)>.01,kc='ct1|'+gvName()+'|'+text,kg=ttsKey(text);
  if(slowly){try{if(!SILENT)SILENT=URL.createObjectURL(new Blob([wav16(new Int16Array(800))],{type:'audio/wav'}));AEL.onended=AEL.onerror=null;AEL.src=SILENT;AEL.play().catch(()=>{})}catch(e){}}
  const me={gem:true,loading:true,btn};playing=me;if(btn)btn.classList.add('on');lamp();
  try{let c=TC.get(kc);
    if(!c){c=await IDB.get(kc).catch(()=>null);if(!c||!c.pcm)c=await IDB.get(kg).catch(()=>null);
      if(!c||!c.pcm){let f=null,k=kc,err=null;
        if(hasCKey()&&!cloudBad){try{f=await cloudFetch(text)}catch(e){err=e;if(cloudFatal(e)){cloudBad=cloudWhy(e);toast('Google Cloud voice: '+cloudBad);ttsWarned=true}}}
        if(!f&&!talk&&gemOn()){if(!TTSM.length&&!ttsListed){ttsListed=true;try{await listModels()}catch(e){}}f=await ttsFetch(text);k=kg}
        if(!f)throw err||{msg:'no voice'};
        c={rate:f.rate,pcm:f.u8.buffer.slice(f.u8.byteOffset,f.u8.byteOffset+f.u8.byteLength)};IDB.put(k,c).catch(()=>{})}
      TC.set(kc,c);if(TC.size>80)TC.delete(TC.keys().next().value)}
    if(playing!==me)return;playing=null;
    if(slowly)playEl(c,r,btn);else playBuf(pcmBuf(new Uint8Array(c.pcm),c.rate),btn)}
  catch(e){if(playing!==me)return;playing=null;if(btn)btn.classList.remove('on');lamp();
    if(!ttsWarned){ttsWarned=true;toast(hasCKey()?'Couldn’t reach the Google Cloud voice, so the phone’s voice is reading for now.':S.ttsOut===ptDay()?'Gemini’s voice used up today’s free limit, so the phone’s voice reads until tomorrow.':'Couldn’t reach Gemini’s voice, so the phone’s voice is reading for now.')}
    speak(text,btn,mul,false,true)}}

/* ---------- listening: record on the phone, then send the clip to Gemini ---------- */
function resample16(x,from){const step=from/16000,a=Math.min(1,1-Math.exp(-2*Math.PI*7000/from)),f=new Float32Array(x.length);let lp=0;
  for(let i=0;i<x.length;i++){lp+=a*(x[i]-lp);f[i]=lp}
  const n=Math.floor((f.length-1)/step),o=new Int16Array(n);for(let k=0;k<n;k++){const p=k*step,i=Math.floor(p),t=p-i,v=f[i]+(f[i+1]-f[i])*t;o[k]=clamp(Math.round(v*32767),-32768,32767)}return o}
function wav16(pcm,sr){sr=sr||16000;const b=new ArrayBuffer(44+pcm.length*2),v=new DataView(b),w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+pcm.length*2,true);w(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,pcm.length*2,true);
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
    else{record(A,me.x.t);renderResult(A,me);afterTry(A,me.x)}}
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
  const sx=x?x.s||String(obj(MK[x.t]).s||''):'',showS=!!(sx&&S.snd);$('#snd').innerHTML=showS?snd(sx):'';$('#snd').hidden=!showS;$('#legend').hidden=!showS;
  const said=x&&x.said?String(x.said):'';$('#said').hidden=!said;$('#said').textContent=said?`You said: “${said}” Now say it the way an American would. Tap the blurred line to peek.`:'';
  const h=$('#hideTxt').checked||!!said;$('#target').classList.toggle('hid',h&&!!x);$('#snd').classList.toggle('hid',h);paintMk();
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
  renderNotes();renderCkEntry();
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

/* ---------- Today, Talk and the notebook (from the Speaking Coach, with Gemini listening to your voice) ---------- */
const BANK=arr(window.BANK),KN=obj(window.KN),HINT=obj(window.HINT),PHR=obj(window.PHR),OPEN=obj(window.OPEN),SCEN=arr(window.SCEN),LANGS=arr(window.LANGS);
const TOP=[];BANK.forEach(([,L],c)=>L.forEach(x=>TOP.push({c,k:x[0],t:x.slice(2)})));
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* the same fixed calendar of all 128 topics as the Speaking Coach, so both apps show the same topic each day */
const ORDER=(()=>{const R0=rng(4417),shuf=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R0()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const left=shuf(TOP.map((x,i)=>i)),used=BANK.map(()=>0),out=[];let p=null;
  const fresh=i=>!p||(TOP[i].c!==p.c&&TOP[i].k!==p.k);
  while(left.length){const lo=Math.min(...left.map(i=>used[TOP[i].c]));
    let at=left.findIndex(i=>used[TOP[i].c]===lo&&fresh(i));if(at<0)at=left.findIndex(fresh);if(at<0)at=left.findIndex(i=>!p||TOP[i].c!==p.c);if(at<0)at=0;
    const id=left.splice(at,1)[0];out.push(id);used[TOP[id].c]++;p=TOP[id]}
  return out})();
const topicFor=(d=new Date())=>{const N=ORDER.length;return ORDER[((dnum(d)-20429)%N+N)%N]};
const LV={A2:'beginner (CEFR A2): use simple, common words and short sentences',B1:'intermediate (CEFR B1 to B2)',C1:'advanced (CEFR C1): natural, idiomatic English is fine'};
const FMT='Write the sounds-like spelling the way a relaxed American actually says it: the stressed syllables of the important words in CAPITALS (only the stressed syllable, e.g. buh-NAN-uh), everything else lowercase; ‿ between words that run together; respell reductions and weak words (GON-na, WAN-na, kuh-nai for "can I", tuh for "to", fer for "for", uh for "of", \'n for "and"); write the flap T as D (WAH-der, LID-dl); put | between thought groups; end with ↗ if the voice goes up or ↘ if it goes down. Example: "Can I get a bottle of water?" → "kuh-nai GED‿uh BAH-dl‿uh WAH-der ↗".';
const countWords=s=>(String(s).match(/[A-Za-z0-9'’]+/g)||[]).length;
const rid=()=>Math.random().toString(36).slice(2,10);
const lvl=()=>LV[S.lvl]||LV.B1,lang=()=>S.lang||'English';
const l1txt=()=>{const l=String(S.l1||'').replace(/[^\p{L} ,()-]/gu,'').trim().slice(0,40);return l?` Their first language is ${l}.`:''};
const DEL='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
const lessonById=id=>LESSONS.find(l=>l.id===id);
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9' ]+/g,' ').replace(/\s+/g,' ').trim();
/* ask Gemini for JSON; o.audio adds a recording */
function readJSON(t){try{return JSON.parse(t)}catch(e){}const m=t.match(/[\[{][\s\S]*[\]}]/);if(m){try{return JSON.parse(m[0])}catch(e){}}throw{msg:'Gemini’s answer couldn’t be read. Try again.'}}
async function gjson(prompt,schema,o={}){thinking++;lamp();
  try{const parts=[{text:prompt}];if(o.audio)parts.push({inline_data:{mime_type:'audio/wav',data:o.audio}});
    const body={contents:[{role:'user',parts}],generationConfig:{responseMimeType:'application/json',...(schema?{responseSchema:schema}:{}),...(o.gc||{})}};
    const{j}=await generate(body,o.ms);return readJSON(answerText(j))}
  finally{thinking--;lamp()}}
const pcmOf=me=>{let n=0;for(const c of me.chunks)n+=c.length;const x=new Float32Array(n);n=0;for(const c of me.chunks){x.set(c,n);n+=c.length}return x};
const wavOf=me=>{const x=trim(pcmOf(me),me.sr);return{data:b64(wav16(resample16(x,me.sr))),secs:x.length/me.sr}};

/* saved fixes: each one comes back after 1, 3, 7, 14, 30 and 60 days; a miss brings it back tomorrow */
const GAPS=[1,3,7,14,30,60];
const todayN=()=>dnum(new Date());
function addNote(said,better,why,sound){better=String(better||'').trim();if(!better)return;said=String(said||'').trim();
  if(S.notes.some(n=>n.better===better&&n.said===said))return;
  S.notes.unshift({id:rid(),said:said.slice(0,400),better:better.slice(0,400),why:String(why||'').slice(0,300),s:String(sound||'').slice(0,500),at:Date.now(),lv:0,due:todayN()+1});if(S.notes.length>200)S.notes.length=200}
const dueNotes=()=>S.notes.filter(n=>(+n.due||0)<=todayN()&&n.seen!==todayN()).sort((a,b)=>(+a.due||0)-(+b.due||0)||(+a.lv||0)-(+b.lv||0));
function reviewNote(id,ok){const n=S.notes.find(x=>x.id===id),t=todayN();if(!n||n.seen===t)return null;
  n.lv=ok?Math.min((+n.lv||0)+1,GAPS.length):0;const g=ok?GAPS[n.lv-1]:0;n.due=t+(g||1);n.seen=t;
  const d=dayRec();d.r=(+d.r||0)+1;save();return g}
let extra={};
function startSet(id){setId=id;idx=0;show('practice');renderSets();renderCard();const x=cur();if(x&&!x.said)speak(x.t,$('#play'))}
function startReview(){const L=dueNotes().slice(0,5);if(!L.length){toast('Nothing to review right now.');return}
  extra.review={id:'review',g:'y',name:'Say it again',tip:'Sentences you once said differently. Read what you said, then say it the way an American would, from memory. Tap the blurred line to peek. Clear ones (75 or more) come back in a few days; missed ones come back tomorrow.',focus:'short everyday sentences like the learner’s own corrected sentences',s:L.map(n=>({t:n.better,s:n.s||'',said:n.said||'',id:n.id}))};startSet('review')}
function dayRec(){const k=dayKey();const d=S.daily[k]=Object.assign({i:topicFor(),done:0,w:0,p:0,r:0},obj(S.daily[k]));const dk=Object.keys(S.daily).sort();while(dk.length>400)delete S.daily[dk.shift()];return d}
function markDone(){if(obj(S.daily[dayKey()]).done)return;const d=dayRec();d.i=topicFor();d.done=1;save();renderDay();toast("Today's topic: done. Nice work!")}
/* after each scored try on the practice card: count today's steps and move saved fixes along */
function afterTry(A,x){const st=curSet(),m=Math.round(main(A.sc));
  const f=st.id===warmFor()?'w':st.id==='phr'&&shownId===topicFor()?'p':'';
  if(f){const d=dayRec(),was=+d[f]||0;d[f]=was+1;save();if(was<3&&d[f]>=3)toast(f==='w'?'Warm-up done. Next: native phrases, on the Today tab.':'Phrases done. Now speak about the topic, on the Today tab.')}
  if(st.id==='review'&&x&&x.id){const g=reviewNote(x.id,m>=75);if(g!==null)toast(g?`Clear! This one comes back in ${g} day${g>1?'s':''}.`:'Not clear yet. This one comes back tomorrow.')}}

/* ---------- Today ---------- */
let shownId=topicFor(),shownLabel='';
function renderDay(){const tid=topicFor(),tp=TOP[shownId],isToday=shownId===tid;if(!tp)return;
  $('#dMeta').textContent=[isToday?new Date().toLocaleDateString('en',{weekday:'long',day:'numeric',month:'long'}):shownLabel||'Extra topic',BANK[tp.c][0],KN[tp.k]].join(' · ');
  $('#dTitle').textContent=tp.t;$('#dDone').hidden=!(isToday&&obj(S.daily[dayKey()]).done);$('#dBack').hidden=isToday;
  $('#dHints').innerHTML=arr(HINT[tp.k]).map(x=>`<li>${esc(x)}</li>`).join('');
  $('#dPhr').innerHTML=arr(PHR[tp.k]).map(x=>`<button class="chip" data-say="${esc(x.replace(/…/g,' ').replace(/\s+([,?.])/g,'$1').trim())}">${esc(x)}</button>`).join('');
  const d=obj(S.daily[dayKey()]),w=+d.w||0,p=+d.p||0,wl=lessonById(warmFor()),ph=arr(S.phr['t'+shownId]);
  $('#warmTxt').innerHTML=wl?`<b>${esc(wl.name)}</b> · <span class="snd">${snd(wl.ex)}</span><br>${w>=3?'Done. Nice!':w?`${w} of 3 sentences done.`:'Say 3 sentences out loud. About two minutes.'}`:'';
  $('#warmBtn').textContent=w>=3?'More':w?'Continue':'Start';
  $('#phrTxt').textContent=!ph.length?'Five things an American would really say about this topic.':isToday?(p>=3?'Done. Nice!':`Say 3 of them out loud${p?` (${p} done so far)`:''}.`):'Say a few of them out loud.';
  $('#phrBtn').textContent=phrBusy?'Finding…':!ph.length?'Show':isToday&&p>=3?'More':p?'Continue':'Practice';
  const due=dueNotes().length,rv=+d.r||0,hasN=S.notes.length>0,revDone=!due||rv>=5,off=hasN?1:0,left=Math.min(due,5-rv);
  $('#st0').hidden=!hasN;
  $('#revTxt').textContent=!due&&!rv?'Nothing to review today. Your newest fixes come back tomorrow.':revDone?`Done. Nice!${due?` ${due} more ${due===1?'is':'are'} waiting if you want extra practice.`:''}`:`${left===1?'1 saved fix is':left+' saved fixes are'} ready${rv?` (${rv} done today)`:''}. Say ${left===1?'it':'each one'} the way an American would.`;
  $('#revBtn').textContent=!due?(rv?'Done':'Later'):revDone?'More':rv?'Continue':'Start';
  stepMark('#st0',1,revDone);stepMark('#st1',1+off,w>=3);stepMark('#st2',2+off,isToday&&p>=3);stepMark('#st3',3+off,isToday&&!!d.done);renderPhr();
  planMark([['#st0',revDone,hasN],['#st1',w>=3,true],['#st2',isToday&&p>=3,true],['#st3',isToday&&!!d.done,true]]);
  const rows=[];for(let i=0;i<7;i++){const dd=new Date();dd.setDate(dd.getDate()-i);const id=topicFor(dd),done=obj(S.daily[dayKey(dd)]).done;
    const lab=i===0?'Today':i===1?'Yesterday':dd.toLocaleDateString('en',{weekday:'long'});
    rows.push(`<li style="padding:0;display:block"><button class="wk" data-topic="${id}" data-lab="${esc(i===0?'':'From '+lab)}"><b>${esc(TOP[id].t)}</b><span>${esc(lab)} · ${esc(BANK[TOP[id].c][0])}${done?' · <span class="ok">done</span>':''}</span></button></li>`)}
  $('#week').innerHTML=rows.join('')}
function stepMark(sel,n,on){const li=$(sel);li.classList.toggle('done',on);li.querySelector('.num').textContent=on?'✓':n}
/* the checklist: how many steps are done, and which one is next */
function planMark(L){L=L.filter(x=>x[2]);const nd=L.filter(x=>x[1]).length;
  $('#dCount').textContent=nd===L.length?'All done. Nice work!':`${nd} of ${L.length} done`;$('#dProg').style.width=(L.length?nd/L.length*100:0)+'%';
  $$('.plan>li').forEach(li=>li.classList.remove('next'));const nx=L.find(x=>!x[1]);if(nx)$(nx[0]).classList.add('next')}
let phrBusy=false;
function renderPhr(){const ph=arr(S.phr['t'+shownId]).map(obj).filter(x=>x.t),B=$('#phrBox');
  if(phrBusy||!ph.length){B.innerHTML='';return}
  B.innerHTML=`<ul class="plist">${ph.map(x=>`<li><p><b>${esc(x.t)}</b> <button class="spk sm" data-say="${esc(x.t)}" aria-label="Play this phrase">${SPK}</button></p>${x.s?`<p class="snd">${snd(x.s)}</p>`:''}${x.use?`<small>${esc(x.use)}</small>`:''}</li>`).join('')}</ul>`}
const TS_SCHEMA={type:'ARRAY',items:{type:'OBJECT',properties:{t:STR,s:STR},required:['t','s'],propertyOrdering:['t','s']}};
async function getPhr(){if(!hasKey()){needSetup();return}if(phrBusy)return;const id=shownId,tp=TOP[id];phrBusy=true;renderPhr();
  try{const r=await gjson(`A learner of English (level: ${lvl()}) who wants to sound like an American is about to talk about this topic: "${tp.t}" (${KN[tp.k]}).
Give 5 short phrases a relaxed American would really say when talking about this, that the learner can reuse: for example a natural way to start, an everyday expression or idiom that fits the topic, a way to give a reason or an example, and a natural way to wrap up. Each 3 to 12 words, everyday spoken American English (not formal, and no slang that would sound odd from a learner), numbers written as words.
For each, "s": ${FMT}
"use": when to use it, under 12 words, written in ${lang()}.`,{type:'ARRAY',items:{type:'OBJECT',properties:{t:STR,s:STR,use:STR},required:['t','s','use'],propertyOrdering:['t','s','use']}});
    const L=arr(r).map(obj).map(x=>({t:String(x.t||'').trim(),s:String(x.s||'').trim(),use:String(x.use||'').trim()})).filter(x=>countWords(x.t)>=2).slice(0,6);
    if(!L.length)throw{msg:'Gemini’s answer couldn’t be read. Try again.'};
    S.phr['t'+id]=L;const k=Object.keys(S.phr);while(k.length>30)delete S.phr[k.shift()];save()}
  catch(e){toast(gErr(e))}
  finally{phrBusy=false;if(shownId===id)renderDay()}}
const opener=id=>`Today's topic: ${TOP[id].t} ${OPEN[TOP[id].k]||''}`.trim();
function showTopic(id,label){shownId=id;shownLabel=id===topicFor()?'':(label||'Extra topic');resetSolo();renderDay();window.scrollTo({top:0})}

/* ---------- Talk: you answer out loud, Gemini hears you, replies and corrects ---------- */
let T={sc:'daily',custom:'',di:null,turns:[]};
try{const j=obj(JSON.parse(localStorage.getItem('al-talk')));if(Array.isArray(j.turns))T={sc:j.sc||'daily',custom:String(j.custom||''),di:Number.isInteger(j.di)?j.di:null,turns:j.turns.filter(t=>t&&t.text&&!t.pending)}}catch(e){}
const saveTalk=()=>{try{localStorage.setItem('al-talk',JSON.stringify({...T,turns:T.turns.filter(t=>!t.pending)}))}catch(e){}};
let tBusy=false,talkAudio=null,talkSeq=0;
function scen(){const s=SCEN.find(x=>x.id===T.sc)||SCEN[0];
  if(s.id==='daily'){const id=Number.isInteger(T.di)&&TOP[T.di]?T.di:topicFor(),tp=TOP[id];
    return{...s,desc:tp.t,open:opener(id),role:tp.k==='x'?`the other person in this situation, acting it out with the learner (if nobody else would be there, a friendly listener who reacts): "${tp.t}"`:`a friendly conversation partner exploring this topic with the learner: "${tp.t}" (${KN[tp.k]}). Ask one open question at a time to help them say more, react naturally, sometimes share a short opinion of your own, and gradually go deeper`}}
  return s.id==='custom'?{...s,role:T.custom||'a friendly conversation partner'}:s}
function renderChips(){$('#scen').innerHTML=SCEN.map(s=>`<button class="chip${s.id===T.sc?' sel':''}" data-sc="${s.id}" aria-pressed="${s.id===T.sc}">${esc(s.name)}</button>`).join('');$('#customBox').hidden=T.sc!=='custom';$('#customIn').value=T.custom;$('#autoT').checked=!!S.auto}
const pBubble=x=>`<div class="msg p"><p>${esc(x)}</p><button class="spk" data-say="${esc(x)}" aria-label="Play this line">${SPK}</button></div>`;
const sndLine=(s,say)=>s?`<p class="snd">${snd(s)} <button class="spk sm" data-say="${esc(say)}" data-rate=".8" aria-label="Play slowly">${SPK}</button></p>`:'';
const pronHTML=p=>p&&p.length?`<p class="mis">Sounds to fix: ${p.map(x=>`<b>${esc(x.word)}</b> (${esc(x.tip)})`).join('; ')}</p>`:'';
function lBubble(t,last){const b=t.fb;let f='';
  if(b&&b.err)f=`<div class="fb bad"><p>${esc(b.err)}</p>${talkAudio&&last?'<button class="link" data-act="retry">Try again</button>':''}</div>`;
  else if(b&&b.ok)f=`<div class="fb ok"><p>Sounds natural.${b.sound?' Now give it the American rhythm:':''}</p>${sndLine(b.sound,t.text)}${pronHTML(b.pron)}</div>`;
  else if(b)f=`<div class="fb"><p class="lbl">Say it like a native</p><p class="better">${esc(b.better)} <button class="spk sm" data-say="${esc(b.better)}" aria-label="Play the better version">${SPK}</button></p>${sndLine(b.sound,b.better)}${b.tips&&b.tips.length?`<ul>${b.tips.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${pronHTML(b.pron)}</div>`;
  return`<div class="msg l"><p>${t.pending?'<i>Your recording…</i>':esc(t.text)}</p></div>${f}`}
function renderLog(){const sc=scen(),L=$('#log');
  if(!T.turns.length){L.innerHTML=tBusy?'<div class="msg p typing" aria-label="Thinking"><i></i><i></i><i></i></div>':`<div class="empty"><p class="lbl" style="margin:0">${esc(sc.name)}</p><h2>${esc(sc.desc)}</h2><p class="mute" style="font-size:15px">The coach speaks first. Tap the red button and answer out loud: Gemini hears you, replies, and shows how an American would say it.</p><button class="btn red" data-act="start">Start talking</button></div>`;return}
  L.innerHTML=T.turns.map((t,i)=>t.r==='p'?pBubble(t.text):lBubble(t,i===T.turns.length-1)).join('')+(tBusy?'<div class="msg p typing" aria-label="Thinking"><i></i><i></i><i></i></div>':'')}
const scrollEnd=()=>{if(curView==='talk')requestAnimationFrame(()=>window.scrollTo({top:document.body.scrollHeight}))};
function speakLast(){if(!S.auto)return;const b=$$('#log .msg.p .spk').pop();if(b){talkSay=true;try{speak(b.dataset.say,b)}finally{talkSay=false}}}
function setTalkMic(st){const b=$('#talkMic');b.classList.toggle('on',st==='rec');b.disabled=st==='busy';$('#talkMeter').hidden=st!=='rec';
  $('#talkTxt').textContent=st==='rec'?'Listening… it sends when you pause':st==='busy'?'Gemini is listening to you…':T.turns.length?'Tap and answer out loud':'Tap to start the conversation';
  b.setAttribute('aria-label',st==='rec'?'Stop and send':'Answer out loud');lamp()}
async function startTalk(){
  if(!hasKey()){needSetup();return}
  if(T.sc==='daily'&&!Number.isInteger(T.di))T.di=topicFor();
  const sc=scen();
  if(sc.id==='custom'&&!T.custom.trim()){$('#customIn').focus();toast('Describe the situation first.');return}
  if(sc.open){T.turns=[{r:'p',text:sc.open}];saveTalk();renderLog();setTalkMic('idle');speakLast();return}
  tBusy=true;renderLog();setTalkMic('busy');const my=++talkSeq;
  try{const r=obj(await gjson(`You are starting a spoken English role-play with a learner (level: ${lvl()}). Your role: ${T.custom}. Write your opening line: 1 or 2 short spoken sentences that set the scene and end with a question.`,{type:'OBJECT',properties:{reply:STR},required:['reply']}));
    if(my!==talkSeq)return;T.turns=[{r:'p',text:String(r.reply||'').trim()||'Okay, let’s begin. How would you like to start?'}];tBusy=false;saveTalk();renderLog();setTalkMic('idle');speakLast()}
  catch(e){if(my!==talkSeq)return;tBusy=false;renderLog();setTalkMic('idle');toast(gErr(e))}}
async function talkMic(){
  if(R&&!R.stopped){if(R.o&&R.o.talk)stopRec('tap');return}
  if(tBusy)return;if(!hasKey()){needSetup();return}
  if(!T.turns.length){await startTalk();return}
  const last=T.turns[T.turns.length-1];if(last&&last.r==='l'&&last.fb&&last.fb.err){T.turns.pop();saveTalk();renderLog()}
  if(await startRec({x:null,talk:true,quiet:2200,max:90000,wait:12000,meter:'#talkMeter',done:talkDone}))setTalkMic('rec')}
function talkDone(me,why){setTalkMic('idle');if(why==='hidden')return;
  if(!me.speech){toast('I didn’t hear you. Tap the red button and speak close to the phone.');return}
  talkAudio=wavOf(me).data;T.turns.push({r:'l',text:'',pending:true});tBusy=true;renderLog();scrollEnd();turn()}
const CHAT_SCHEMA={type:'OBJECT',properties:{speech:{type:'STRING',enum:['ok','none']},heard:STR,reply:STR,ok:BOOL,better:STR,sound:STR,tips:{type:'ARRAY',items:STR},
  pron:{type:'ARRAY',items:{type:'OBJECT',properties:{word:STR,tip:STR},required:['word','tip'],propertyOrdering:['word','tip']}}},
  required:['speech','heard','reply','ok','better','sound','tips','pron'],propertyOrdering:['speech','heard','reply','ok','better','sound','tips','pron']};
function talkPrompt(){const sc=scen();const hist=T.turns.filter(t=>!t.pending&&t.text).slice(-20).map(t=>(t.r==='p'?'Partner: ':'Learner: ')+t.text).join('\n');
return`You are a relaxed, friendly American having a spoken conversation with an English learner who wants to sound like a native speaker with an American accent. Learner level: ${lvl()}.${l1txt()}
Your role: ${sc.role}. Stay in this role and keep the conversation going naturally.

Conversation so far:
${hist}

The recording is the learner's next reply, spoken out loud. Answer in JSON:
"speech": "none" if there is no clear speech in the recording, otherwise "ok".
"heard": exactly what the learner said, word by word.
"reply": your next line: 1 to 3 short, spoken-style sentences (under 45 words) suited to their level, the way Americans really talk (contractions, everyday expressions), usually ending with a question that invites a longer answer. Never teach or correct inside "reply".
"ok": true only when what they said is correct AND already sounds like something an American would naturally say. Then "better" is "", "tips" is [] and "sound" is the sounds-like spelling of their own words.
Otherwise "better" is what they said, the way an American would naturally say it, same meaning: fix the grammar and swap textbook or unnatural wording for everyday American phrasing, at their level. "tips": at most 2 notes on the most useful changes, each under 20 words, written in ${lang()}.
"sound": ${FMT}
"pron": at most 2 words you clearly heard mispronounced (a wrong or dropped sound, or wrong stress), each with a practical tip under 14 words in simple English. Natural American connected speech (flap t, linking, weak forms, gonna) is correct. Never invent mistakes; [] if none.`}
async function turn(){const last=T.turns[T.turns.length-1];if(!last||last.r!=='l'||!talkAudio){tBusy=false;renderLog();return}
  const my=++talkSeq;setTalkMic('busy');
  try{const r=obj(await gjson(talkPrompt(),CHAT_SCHEMA,{audio:talkAudio}));if(my!==talkSeq)return;
    const heard=String(r.heard||'').trim();
    if(r.speech==='none'||countWords(heard)<1){T.turns.pop();tBusy=false;renderLog();setTalkMic('idle');toast('Gemini couldn’t hear clear speech. Speak a little louder, close to the phone.');return}
    const reply=String(r.reply||'').trim(),better=String(r.better||'').trim();
    const ok=!!r.ok||!better||norm(better)===norm(heard);
    const pron=arr(r.pron).map(obj).filter(x=>x.word).slice(0,2).map(x=>({word:String(x.word),tip:String(x.tip||'')}));
    last.text=heard;delete last.pending;
    last.fb={ok,better:ok?'':better,sound:String(r.sound||'').trim().slice(0,500),tips:ok?[]:arr(r.tips).map(String).slice(0,3),pron};
    if(!ok){addNote(heard,better,last.fb.tips.join(' '),last.fb.sound);save()}
    if(reply)T.turns.push({r:'p',text:reply});
    talkAudio=null;tBusy=false;saveTalk();renderLog();setTalkMic('idle');scrollEnd();
    if(T.sc==='daily'&&T.di===topicFor()&&T.turns.filter(t=>t.r==='l'&&!t.pending).length>=3)markDone();
    if(reply)speakLast()}
  catch(e){if(my!==talkSeq)return;tBusy=false;last.text=last.text||'(your recording)';delete last.pending;last.fb={err:gErr(e)};renderLog();setTalkMic('idle')}}
function retryTurn(){const last=T.turns[T.turns.length-1];if(!last||last.r!=='l'||tBusy||!talkAudio)return;last.pending=true;last.text='';delete last.fb;tBusy=true;renderLog();turn()}
function restartTalk(){talkSeq++;if(R&&!R.stopped&&R.o&&R.o.talk)stopRec('hidden');tBusy=false;talkAudio=null;T.turns=[];if(T.sc==='daily')T.di=topicFor();saveTalk();renderLog();setTalkMic('idle')}

/* ---------- Today: speak on my own ---------- */
let soloDur=120,soloTick=null,soloT0=0,fbBusy=false,lastModel='',lastLines=[];
const fmtT=s=>{s=Math.max(0,Math.round(s));return Math.floor(s/60)+':'+pad(s%60)};
function renderClock(){const el=soloT0?(Date.now()-soloT0)/1000:0,left=soloDur-el;$('#soloClock').textContent=left>=0?fmtT(left):'+'+fmtT(-left);$('#soloClock').classList.toggle('over',left<0);
  $$('#durSeg button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.dur===soloDur)));
  /* time is up: stop at the next short pause */
  if(left<0&&R&&!R.stopped&&R.o&&R.o.solo)R.quietMs=1800}
function setSoloMic(st){const b=$('#soloMic');b.classList.toggle('on',st==='rec');b.disabled=st==='busy';$('#soloMeter').hidden=st!=='rec';
  $('#soloTxt').textContent=st==='rec'?'Recording… keep talking. Tap to finish. When the time is up, it stops at your next pause.':st==='busy'?'Gemini is listening to your answer… this can take up to a minute.':'Tap and start talking. Keep going until the time is up, and don’t stop to fix mistakes.';
  b.setAttribute('aria-label',st==='rec'?'Finish and get feedback':'Record your answer');lamp()}
function resetSolo(){if(R&&!R.stopped&&R.o&&R.o.solo)stopRec('hidden');clearInterval(soloTick);soloT0=0;$('#report').innerHTML='';renderClock();if(!fbBusy)setSoloMic('idle')}
async function soloMic(){
  if(R&&!R.stopped){if(R.o&&R.o.solo)stopRec('tap');return}
  if(fbBusy)return;if(!hasKey()){needSetup();return}
  $('#report').innerHTML='';
  if(await startRec({x:null,solo:true,quiet:7000,max:(soloDur+90)*1000,wait:15000,meter:'#soloMeter',done:soloDone})){soloT0=Date.now();clearInterval(soloTick);soloTick=setInterval(renderClock,250);renderClock();setSoloMic('rec')}}
const SOLO_SCHEMA={type:'OBJECT',properties:{speech:{type:'STRING',enum:['ok','none']},heard:STR,level:STR,
  scores:{type:'OBJECT',properties:{pronunciation:INT,fluency:INT,natural:INT,grammar:INT},required:['pronunciation','fluency','natural','grammar'],propertyOrdering:['pronunciation','fluency','natural','grammar']},
  summary:STR,fixes:{type:'ARRAY',items:{type:'OBJECT',properties:{said:STR,better:STR,why:STR},required:['said','better','why'],propertyOrdering:['said','better','why']}},
  upgrades:{type:'ARRAY',items:{type:'OBJECT',properties:{plain:STR,better:STR},required:['plain','better'],propertyOrdering:['plain','better']}},
  pron:{type:'ARRAY',items:{type:'OBJECT',properties:{word:STR,tip:STR},required:['word','tip'],propertyOrdering:['word','tip']}},
  model:STR,lines:TS_SCHEMA},
  required:['speech','heard','level','scores','summary','fixes','upgrades','pron','model','lines'],propertyOrdering:['speech','heard','level','scores','summary','fixes','upgrades','pron','model','lines']};
async function soloDone(me,why){clearInterval(soloTick);soloT0=0;renderClock();
  if(why==='hidden'){setSoloMic('idle');return}
  if(!me.speech){setSoloMic('idle');$('#report').innerHTML='<p class="err">I didn’t hear you. Tap the red button and speak close to the phone.</p>';return}
  const{data,secs}=wavOf(me);if(secs<8){setSoloMic('idle');$('#report').innerHTML='<p class="err">That was very short. Try to talk for at least half a minute.</p>';return}
  const topic=TOP[shownId],wasToday=shownId===topicFor();fbBusy=true;setSoloMic('busy');
  $('#report').innerHTML='<div class="rep"><p class="mute">Gemini is listening to your answer… this can take up to a minute.</p></div>';
  try{const r=obj(await gjson(`You are an expert American English speaking and accent coach. A learner (level: ${lvl()}) who wants to sound like a native speaker with an American accent spoke for ${Math.round(secs)} seconds on this topic: "${topic.t}" (task type: ${KN[topic.k]}).${l1txt()}
The recording is their answer. Listen to all of it and give honest, specific, encouraging feedback, in JSON:
"speech": "none" if there is no clear speech, otherwise "ok". "heard": what they said, word by word.
"level": estimated CEFR level, e.g. B1. "scores" from 0 to 10: "pronunciation" = how clear and American their sounds, stress and melody are; "fluency" = flow and pace, few broken pauses; "natural" = how much it sounds like everyday American English (contractions, natural phrases, word choice) rather than textbook English; "grammar" = accuracy.
"summary": 2 sentences: what went well, and the one thing to work on next.
"fixes": up to 6, most important first: the exact phrase they said, the corrected phrase, and a short reason. "upgrades": up to 5 textbook or unnatural phrases they used, with what an American would more likely say. "pron": up to 4 words you clearly heard mispronounced, each with a practical tip under 14 words in simple English; natural connected speech is correct, never invent mistakes.
"model": 120 to 180 words, keeping their ideas, one level above theirs, the way a relaxed American would say it out loud. "lines": the 3 most useful sentences from "model", copied exactly, each with "s": ${FMT}
Write "summary" and each "why" in ${lang()}.`,SOLO_SCHEMA,{audio:data,ms:180000}));
    if(r.speech==='none'||countWords(r.heard)<3){$('#report').innerHTML='<p class="err">Gemini couldn’t hear clear speech. Speak a little louder, close to the phone, and try again.</p>';return}
    const wpm=Math.round(countWords(r.heard)/(secs/60));renderReport(r,wpm);
    arr(r.fixes).map(obj).filter(f=>f.better).slice(0,8).forEach(f=>addNote(f.said,f.better,f.why));
    const sc=obj(r.scores),v=['pronunciation','fluency','natural','grammar'].map(k=>clamp(+sc[k]||0,0,10));
    S.hist.unshift({at:Date.now(),topic:topic.t.slice(0,140),level:String(r.level||'').slice(0,6),avg:Math.round(v.reduce((a,b)=>a+b,0)/4*10)/10,wpm});
    if(S.hist.length>60)S.hist.length=60;save();if(wasToday)markDone()}
  catch(e){$('#report').innerHTML=`<p class="err">${esc(gErr(e))}</p>`}
  finally{fbBusy=false;setSoloMic('idle')}}
function renderReport(r,wpm){
  const K=[['Pronunciation','pronunciation'],['Fluency','fluency'],['Natural','natural'],['Grammar','grammar']],sc=obj(r.scores);
  const fixes=arr(r.fixes).map(obj).filter(f=>f.better).slice(0,8),ups=arr(r.upgrades).map(obj).filter(u=>u.better).slice(0,6),pron=arr(r.pron).map(obj).filter(x=>x.word).slice(0,4);
  lastModel=String(r.model||'').trim();lastLines=arr(r.lines).map(n1).filter(x=>x.t).slice(0,4);
  $('#report').innerHTML=`<div class="rep">
  <div class="rephead"><div class="lev"><p class="lbl">Level</p><b>${esc(String(r.level||'?').slice(0,6))}</b></div><p>${esc(r.summary||'')}</p></div>
  <div class="scores">${K.map(([l,k])=>{const v=clamp(Math.round(+sc[k]||0),0,10);return`<div class="bar"><span>${l}</span><div class="track"><i style="width:${v*10}%"></i></div><b>${v}</b></div>`}).join('')}</div>
  ${wpm?`<p class="mute" style="font-size:15px;margin-top:10px">Your pace: about ${wpm} words per minute. Relaxed American conversation is often around 130 to 160.</p>`:''}
  ${pron.length?`<h3>Sounds to fix</h3><ul class="tips">${pron.map(x=>`<li><b>${esc(x.word)}</b> <button class="spk sm" data-say="${esc(x.word)}" data-rate=".75" aria-label="Play slowly">${SPK}</button><br>${esc(x.tip)}</li>`).join('')}</ul>`:''}
  ${fixes.length?`<h3>Fix these</h3><ul class="fixes">${fixes.map(f=>`<li><s>${esc(f.said)}</s><span class="better">${esc(f.better)} <button class="spk sm" data-say="${esc(f.better)}" aria-label="Play">${SPK}</button></span>${f.why?`<small>${esc(f.why)}</small>`:''}</li>`).join('')}</ul>`:''}
  ${ups.length?`<h3>Say it like an American</h3><ul class="ups">${ups.map(u=>`<li>${esc(u.plain)} → <b>${esc(u.better)}</b></li>`).join('')}</ul>`:''}
  ${lastModel?`<h3>How an American might say it</h3><p class="model">${esc(lastModel)}</p><div class="row"><button class="btn red" data-say="${esc(lastModel)}">${SPK}Listen</button><button class="btn" data-act="shadowModel">Practice it out loud</button></div>`:''}
  ${lastLines.length?`<h3>Say these like a native</h3><ul class="fixes">${lastLines.map(x=>`<li><span class="better">${esc(x.t)} <button class="spk sm" data-say="${esc(x.t)}" aria-label="Play">${SPK}</button></span>${x.s?`<p class="snd">${snd(x.s)}</p>`:''}</li>`).join('')}</ul>`:''}
  <p class="mute" style="font-size:14px;margin-top:14px">Corrections are saved to your notebook in Progress.</p></div>`;
  requestAnimationFrame(()=>$('#report').scrollIntoView({behavior:'smooth',block:'start'}))}
/* the American version of the answer, sentence by sentence */
function shadowModel(){const key=t=>norm(t),mp=new Map(lastLines.filter(x=>x.s).map(x=>[key(x.t),x.s]));
  const L=(lastModel.match(/[^.!?]+[.!?]*/g)||[]).map(x=>x.trim()).filter(x=>countWords(x)>=3).map(t=>({t,s:mp.get(key(t))||''}));
  const have=new Set(L.map(x=>key(x.t))),add=lastLines.filter(x=>!have.has(key(x.t))),all=[...add,...L];if(!all.length)return;
  extra.answer={id:'answer',g:'y',name:'My answer',tip:'Your answer, the way an American might say it. Copy the rhythm, then check how close you sound.',focus:'sentences like a short spoken answer on everyday topics',s:all};startSet('answer')}

/* ---------- practice card extras: new sentences, and what happens in a sentence ---------- */
let MK={};try{MK=obj(JSON.parse(localStorage.getItem('al-mk')))}catch(e){}
const saveMk=()=>{const k=Object.keys(MK);while(k.length>200)delete MK[k.shift()];try{localStorage.setItem('al-mk',JSON.stringify(MK))}catch(e){}};
function paintMk(){const x=cur(),m=x?obj(MK[x.t]):{},notes=arr(m.notes),b=$('#mkBtn');
  b.hidden=!x||!!notes.length||!hasKey();b.disabled=false;b.textContent=x&&x.s?'Explain what happens in this sentence':'Show how an American says it';
  $('#mkOut').innerHTML=notes.length?`<ul class="tips">${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
async function mk(){const x=cur();if(!x)return;const b=$('#mkBtn');b.disabled=true;$('#mkOut').innerHTML='<p class="mute" style="margin-top:8px">Thinking…</p>';
  try{const r=obj(await gjson(`A learner wants to say this sentence like a relaxed native speaker with an American accent:
"${x.t}"
${x.s?`Its sounds-like spelling is: "${x.s}" (CAPITALS = stressed, ‿ = linked, | = short pause, ↗ ↘ = pitch goes up or down). Copy it into "s".`:`For "s": ${FMT}`}
"notes": 2 to 4 short notes on what happens when an American says it: which words are stressed, what links together, flap or quiet T, reduced words, where the voice goes up or down. Each under 22 words, written in ${lang()}.`,{type:'OBJECT',properties:{s:STR,notes:{type:'ARRAY',items:STR}},required:['s','notes'],propertyOrdering:['s','notes']}));
    const notes=arr(r.notes).map(String).filter(Boolean).slice(0,4);if(!notes.length)throw{msg:'Gemini’s answer couldn’t be read. Try again.'};
    MK[x.t]={s:x.s||String(r.s||'').trim(),notes};saveMk();if(cur()&&cur().t===x.t)renderCard()}
  catch(e){if(cur()&&cur().t===x.t){$('#mkOut').innerHTML=`<p class="err">${esc(gErr(e))}</p>`;b.disabled=false}}}
async function gen(btn){if(!hasKey()){needSetup();return}const s=curSet();btn.disabled=true;btn.textContent='Writing…';
  try{const r=await gjson(`Write 8 different natural sentences for a learner to listen to and say out loud with an American accent (shadowing practice). Level: ${lvl()}.${l1txt()} Focus: ${s.focus||s.name}. 4 to 14 words each, everyday spoken American English, numbers written as words, no hard-to-spell names.
For each "s": ${FMT}`,TS_SCHEMA);
    const L=arr(r).map(n1).map(x=>({t:x.t.trim(),s:x.s.trim()})).filter(x=>countWords(x.t)>=3).slice(0,10);if(!L.length)throw{msg:'Gemini’s answer couldn’t be read. Try again.'};
    extra.fresh={id:'fresh',g:'y',name:'New: '+s.name.replace(/^New: /,''),tip:s.tip,focus:s.focus||s.name,s:L};setId='fresh';idx=0;renderSets();renderCard()}
  catch(e){toast(gErr(e))}
  finally{btn.disabled=false;btn.textContent='New sentences'}}
function renderNotes(){
  $('#notes').innerHTML=S.notes.length?`<ul class="fixes">${S.notes.slice(0,60).map(n=>`<li>${n.said?`<s>${esc(n.said)}</s>`:''}<span class="better">${esc(n.better)}</span>${n.s?`<p class="snd">${snd(n.s)}</p>`:''}${n.why?`<small>${esc(n.why)}</small>`:''}<div class="nact"><button class="spk sm" style="margin:0" data-say="${esc(n.better)}" aria-label="Play">${SPK}</button><button class="icon" data-ndel="${esc(n.id)}" aria-label="Delete this correction">${DEL}</button></div></li>`).join('')}</ul>`
    :'<p class="mute" style="font-size:15px">Nothing yet. Talk with the coach or speak on your own, and your corrections will collect here.</p>';
  $('#noteMore').textContent=S.notes.length>60?`Showing the newest 60 of ${S.notes.length}.`:'';
  $('#shist').innerHTML=S.hist.length?S.hist.slice(0,15).map(h=>`<li><b style="font-weight:600">${esc(h.topic)}</b><span>${esc(h.level||'')}${h.avg?` · ${esc(h.avg)}/10`:''} · ${new Date(h.at).toLocaleDateString('en',{month:'short',day:'numeric'})}</span></li>`).join(''):'<li class="mute">When you speak on your own about a topic, your scores are listed here.</li>'}

function renderCkEntry(){const l=lastCk(),due=ckDue(),E=$('#ckEntry');
  const [txt,btn,red]=S.chk?['<b>Check-up:</b> you started one. Finish it when you have three minutes.','Finish it',1]
    :!l?['<b>Check-up:</b> take your first one to set your starting point. About 5 minutes.','Start',1]
    :due?['<b>Check-up time!</b> It’s been two weeks. See how much you’ve improved.','Start',1]
    :[`<b>Check-up:</b> your last score was <b>${l.total??'–'}</b> on ${fmtD(l.at)}. The next one is on ${fmtD(ckDueAt())}.`,'See results',0];
  E.innerHTML=`<div class="ckentry${red?' due':''}"><p>${txt}</p><button class="btn${red?' red':''}" data-act="goCheck">${btn}</button></div>`}
/* ---------- setup ---------- */
const rateTxt=r=>(+r).toFixed(2).replace(/0$/,'')+'×';
function fillSetup(){$('#lvlIn').value=S.lvl;$('#langIn').value=S.lang;$('#autoIn').checked=!!S.auto;$('#keyIn').value=KEY.key;$('#l1In').value=S.l1||'';$('#rateIn').value=S.rate;$('#rateOut').textContent=rateTxt(S.rate);$('#sndIn').checked=!!S.snd;
  $('#keyMsg').textContent=hasKey()?'Connected. Your key is saved on this phone.':'';fillModels();fillVoices();
  $('#gvIn').innerHTML='<optgroup label="Natural voices">'+GV.map(g=>`<option value="${g[0]}">${esc(g[1])}</option>`).join('')+'</optgroup>'
    +'<optgroup label="This phone"><option value="device">Phone’s own voice (basic, works offline)</option></optgroup>';
  $('#ckeyIn').value=CKEY;$('#ckeyMsg').textContent=hasCKey()?(cloudBad||'Connected. Your voice key is saved on this phone.'):'';$('#delCKeyBtn').hidden=!hasCKey();
  $('#ckOrigin').textContent=location.origin+'/*';$('#ckeyHow').open=!hasCKey();$('#gvIn').value=S.gv==='device'?'device':gvName()}
function fillModels(){const L=MODELS.length?MODELS:[];$('#modelIn').innerHTML='<option value="auto">Automatic (recommended)</option>'+L.map(m=>`<option value="${esc(m)}">${esc(m)}</option>`).join('');
  $('#modelIn').value=L.includes(S.model)?S.model:'auto'}
function fillVoices(){const el=$('#voiceIn'),note=$('#devNote');
  const good=VOICES.some(v=>vq(v)),apple=/iPhone|iPad|Macintosh/.test(navigator.userAgent)&&VOICES.some(v=>/com\.apple/i.test(v.voiceURI||''));
  if(note){note.hidden=good||!apple||S.gv!=='device';}
  if(!VOICES.length){el.innerHTML='<option value="">Default American voice</option>';return}
  el.innerHTML=VOICES.map(v=>{const q=vq(v),nm=v.name.replace(/ - English \(United States\)$/,'');return`<option value="${esc(v.voiceURI)}">${esc(nm+(q&&!nm.includes(q)?` (${q})`:''))}</option>`}).join('');
  const v=voice();el.value=v?v.voiceURI:''}
async function saveKey(){const key=$('#keyIn').value.trim().replace(/\s+/g,''),msg=$('#keyMsg');S.l1=$('#l1In').value.trim().slice(0,40);save();
  if(!key){msg.textContent='Paste your key first.';return}
  const old=KEY;KEY={key};msg.textContent='Testing…';
  try{const L=await listModels();if(!L.length)throw{msg:'your key works, but no Gemini Flash model is available for it'};
    const{j}=await generate({contents:[{role:'user',parts:[{text:'Reply with the single word OK.'}]}]});answerText(j);
    try{localStorage.setItem('al-key',JSON.stringify(KEY))}catch(e){}
    msg.textContent='Connected. Your key is saved on this phone.';fillModels();renderNeed()}
  catch(e){KEY=old;msg.textContent=gErr(e);renderNeed()}}
const renderNeed=()=>{$$('.needKey').forEach(e=>e.hidden=hasKey());
  const show=hasKey()&&(!!S.chk||ckDue());$('#ckNote').hidden=!show;
  if(show)$('#ckNoteTxt').innerHTML=S.chk?'<b>Check-up:</b> you started one. Finish it when you have three minutes.':!lastCk()?'<b>Check-up:</b> take your first one to set your starting point. About 5 minutes.':'<b>Check-up time!</b> It’s been two weeks. See how much you’ve improved.'};

/* ---------- routing ---------- */
const VIEWS=['today','talk','practice','check','progress','setup'];let curView='';
const vname=v=>VIEWS.includes(v)?v:'today';
function go(v){v=vname(v);if(R&&!R.stopped)stopRec('hidden');curView=v;stopPlay();$$('.view').forEach(s=>s.hidden=s.id!=='v-'+v);const tv=v==='check'?'progress':v;$$('.tab').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tv)));
  if(v==='progress')renderProgress();if(v==='check')renderCheck();if(v==='setup')fillSetup();if(v==='practice'){renderSets();renderCard();renderNeed()}if(v==='today'){renderDay();renderNeed()}
  if(v==='talk'){renderChips();renderLog();setTalkMic(tBusy?'busy':'idle');renderNeed();if(T.turns.length>2){scrollEnd();return}}window.scrollTo({top:0})}
function show(v){go(v);if(location.hash!=='#'+curView)location.hash=curView}
window.addEventListener('hashchange',()=>{if(vname(location.hash.slice(1))!==curView)go(location.hash.slice(1))});

/* ---------- events ---------- */
$('#meter').innerHTML='<i></i>'.repeat(7);
['#talkMeter','#soloMeter'].forEach(m=>$(m).innerHTML='<i></i>'.repeat(7));
const ACT={mic:micClick,mic2:()=>{micClick()},play:()=>{const x=cur();if(x)speak(x.t,$('#play'))},slow:()=>{const x=cur();if(x)speak(x.t,$('#slow'),.75)},
  play2:()=>{const x=cur();if(x)speak(x.t,document.querySelector('[data-act="play2"]'))},mine:()=>playMine(document.querySelector('[data-act="mine"]')),
  prev:()=>step(-1),next:()=>step(1),goSetup:()=>show('setup'),saveKey,drill:()=>makeDrill($('#drillBtn')),
  goCheck:()=>show('check'),ckMic,ckStart:()=>{if(!hasKey()){needSetup();return}S.chk={at:Date.now(),i:0,res:[]};ckMsg=null;ckLast=null;save();renderCheck();window.scrollTo({top:0})},
  ckLater:()=>{if(R&&!R.stopped)stopRec('hidden');toast('Saved. Come back to finish it any time.');show('today')},ckClose:()=>{ckLast=null;renderCheck();window.scrollTo({top:0})},
  start:startTalk,talkMic,retry:retryTurn,restart:restartTalk,soloMic,shadowModel,phr:getPhr,phrGo:()=>startSet('phr'),phrRow:()=>{if(arr(S.phr['t'+shownId]).length)startSet('phr');else getPhr()},review:startReview,warm:()=>startSet(warmFor()),mk,
  dTalk:()=>{if(!hasKey()){needSetup();return}restartTalk();T.sc='daily';T.di=shownId;T.turns=[{r:'p',text:opener(shownId)}];saveTalk();show('talk');speakLast()},
  dSolo:()=>{const p=$('#solo');p.hidden=false;p.scrollIntoView({behavior:'smooth',block:'start'})},
  dOther:()=>{let id;do{id=Math.floor(Math.random()*TOP.length)}while(id===shownId||id===topicFor());showTopic(id,'Extra topic')},
  dBack:()=>showTopic(topicFor()),
  nbPractice:()=>{if(!S.notes.length){toast('No corrections saved yet.');return}startSet('notebook')},
  saveCKey,delCKey,
  showKey:()=>{const k=$('#keyIn'),on=k.type==='password';k.type=on?'text':'password';$('#showKeyBtn').textContent=on?'Hide key':'Show key'},
  tryVoice:()=>speak('Hi! Can I get a bottle of water? I’m gonna practice my American accent today.',null),
  addMine:()=>{const v=$('#mineIn').value.trim().replace(/\s+/g,' ');if(!v)return;if(v.length>200){toast('Keep it under 200 characters.');return}
    S.mine.push(v);save();$('#mineIn').value='';setId='mine';idx=S.mine.length-1;renderSets();renderCard()}};
document.addEventListener('click',e=>{if(AC&&AC.state!=='running')AC.resume().catch(()=>{});
  const t=e.target.closest('button,[data-say]');if(!t||t.disabled)return;
  if(t.dataset.tab){show(t.dataset.tab);return}
  if(t.dataset.say!==undefined){talkSay=!!t.closest('#log');try{speak(t.dataset.say,t,+t.dataset.rate||1)}finally{talkSay=false}return}
  if(t.dataset.wi!==undefined){wordDetail(+t.dataset.wi);return}
  if(t.dataset.ph){phTip(t.dataset.ph);return}
  if(t.dataset.ckplay){ckPlay(+t.dataset.ckplay);return}
  if(t.dataset.topic){showTopic(+t.dataset.topic,t.dataset.lab);return}
  if(t.dataset.sc){if(t.dataset.sc!==T.sc){restartTalk();T.sc=t.dataset.sc;if(T.sc==='daily')T.di=topicFor();saveTalk();renderChips();renderLog();if(T.sc==='custom')$('#customIn').focus()}return}
  if(t.dataset.dur){if(!(R&&!R.stopped&&R.o&&R.o.solo)){soloDur=+t.dataset.dur;renderClock()}return}
  if(t.dataset.ndel){S.notes=S.notes.filter(n=>n.id!==t.dataset.ndel);save();renderProgress();return}
  if(t.dataset.go){setId=t.dataset.go;idx=0;show('practice');renderCard();return}
  if(t.dataset.del!==undefined){S.mine.splice(+t.dataset.del,1);save();idx=Math.min(idx,Math.max(0,S.mine.length-1));renderSets();renderCard();return}
  const a=t.dataset.act;if(a==='gen'){gen(t);return}if(ACT[a])ACT[a]()});
$('#lesson').addEventListener('change',e=>{setId=e.target.value;idx=0;stopPlay();renderSets();renderCard()});
$('#hideTxt').addEventListener('change',()=>renderCard());
for(const id of ['#target','#snd'])$(id).addEventListener('click',()=>{$('#target').classList.remove('hid');$('#snd').classList.remove('hid')});
$('#mineIn').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();ACT.addMine()}});
$('#voiceIn').addEventListener('change',e=>{S.voice=e.target.value;save();speak('Hi! This is how I sound.',null,1,false,true)});
$('#gvIn').addEventListener('change',e=>{S.gv=e.target.value;S.gvPick=true;save();if(S.gv!=='device'&&!hasKey()&&!hasCKey())toast('Add a Google Cloud voice key below, or your Gemini key above, to hear this voice.');speak('Hi! I’m gonna help you sound more natural. Ready to practice?',null)});
$('#modelIn').addEventListener('change',e=>{S.model=e.target.value;save()});
$('#langIn').innerHTML=LANGS.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');
$('#lvlIn').addEventListener('change',e=>{S.lvl=e.target.value;save()});
$('#langIn').addEventListener('change',e=>{S.lang=e.target.value;save()});
for(const id of ['#autoIn','#autoT'])$(id).addEventListener('change',e=>{S.auto=e.target.checked;save();$('#autoIn').checked=$('#autoT').checked=S.auto;if(!S.auto)stopPlay()});
$('#customIn').addEventListener('change',e=>{T.custom=e.target.value.trim().slice(0,300);T.turns=[];saveTalk();renderLog()});
$('#l1In').addEventListener('change',e=>{S.l1=e.target.value.trim().slice(0,40);save()});
$('#rateIn').addEventListener('input',e=>{S.rate=+e.target.value;$('#rateOut').textContent=rateTxt(S.rate)});
$('#rateIn').addEventListener('change',()=>{save();speak('This is my speaking speed.',null)});
$('#sndIn').addEventListener('change',e=>{S.snd=e.target.checked;save();renderCard()});
let eraseArm=0;
$('#erase').addEventListener('click',()=>{const b=$('#erase');if(Date.now()-eraseArm>4000){eraseArm=Date.now();b.textContent='Tap again to erase everything, including your key';setTimeout(()=>{b.textContent='Erase all my data'},4000);return}
  try{['al-state','al-key','al-models','al-voices','al-talk','al-mk','al-tts','al-ckey'].forEach(k=>localStorage.removeItem(k))}catch(e){}S=DEF();T={sc:'daily',custom:'',di:null,turns:[]};talkAudio=null;extra={};MK={};lastModel='';lastLines=[];KEY={key:''};CKEY='';cloudBad='';MODELS=[];TTSM=[];TC.clear();ckLast=null;ckMsg=null;IDB.clear().catch(()=>{});b.textContent='Erase all my data';fillSetup();renderHead();renderNeed();renderDay();renderChips();renderLog();toast('All your data and your key were erased.')});
let lastDay=dayKey();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){if(R&&!R.stopped)stopRec('hidden');stopPlay();return}
  if(dayKey()!==lastDay){lastDay=dayKey();if(!shownLabel)shownId=topicFor();renderHead();renderDay()}});
if(SS){loadVoices();try{SS.addEventListener('voiceschanged',loadVoices)}catch(e){SS.onvoiceschanged=loadVoices}}

/* ---------- start ---------- */
renderHead();renderSets();renderCard();go(location.hash.slice(1));
if(hasKey()&&!MODELS.length)listModels().then(()=>{if(curView==='setup')fillModels()}).catch(()=>{});
window.__al={gNorm,nIPA,rank,S:()=>S};
})();
