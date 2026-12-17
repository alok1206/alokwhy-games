'use strict';
const $=id=>document.getElementById(id);
let hi=false, muted=false, paused=false, ac, output, onSleep=()=>{}, onWake=()=>{};
const t=(en,hn)=>hi?hn:en;
function suspendGame(){
 if(paused)return;
 paused=true; document.body.inert=true; document.body.classList.add('frozen');
 onSleep(); silence(); ac?.suspend().catch(()=>{});
}
function resumeGame(){
 if(!paused)return;
 paused=false; document.body.inert=false; document.body.classList.remove('frozen');
 if(ac&&!muted)unlock();
 onWake();
}
// Web adapter
const read=key=>{try{return localStorage.getItem(key)}catch{return null}};
const store=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
function boot(init){
 hi=(new URLSearchParams(location.search).get('lang')||read('aw.lang'))==='hi';
 store('aw.lang',hi?'hi':'en');
 try{history.replaceState(null,'',location.pathname)}catch{}
 muted=read('aw.mute')==='1';
 $('sound').onclick=()=>{muted=!muted;store('aw.mute',muted?'1':'0');labels();if(muted)silence();else sound(660)};
 document.addEventListener('visibilitychange',()=>document.hidden?suspendGame():resumeGame());
 labels();init();if(document.hidden)suspendGame();
}
// Shared sound and animation
function silence(){
 if(output){output.gain.value=0;output.disconnect();output=null}
}
function unlock(){
 if(paused||muted||!window.AudioContext)return;
 try{
  ac??=new AudioContext();
  if(ac.state==='suspended')ac.resume().catch(()=>{});
  if(!output){output=ac.createGain();output.connect(ac.destination)}
 }catch{}
}
document.addEventListener('pointerdown',unlock,true);
document.addEventListener('keydown',unlock,true);
// Each note has pitch, delay, decay, volume, final pitch and waveform.
function notes(...score){
 if(paused||muted||!output)return;
 const now=ac.currentTime;
 for(const [hz,at=0,len=.16,vol=.09,end=hz,wave='sine'] of score){
  const o=ac.createOscillator(),g=ac.createGain(),s=now+at;
  o.type=wave;o.frequency.setValueAtTime(hz,s);o.frequency.exponentialRampToValueAtTime(end,s+len*.7);
  g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(vol,s+.006);
  g.gain.exponentialRampToValueAtTime(.0001,s+len);
  o.connect(g).connect(output);o.start(s);o.stop(s+len+.01)
 }
}
function sound(freq=523){unlock();notes([freq])}
function pulse(el,cls){
 if(!el)return;
 el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)
}
function warn(n){
 const f=n===1?1175:n===2?988:n===3?784:587;
 notes([f,0,.11,.095,f*.82,'triangle'],[f*2,0,.045,.028]);
 pulse($('counter'),'pulse')
}
function fail(el,hard=false){
 notes([260,0,.21,.13,105,'triangle'],...(hard?[[165,.13,.37,.12,65,'triangle']]:[]));
 pulse(el,'shake');pulse($('status'),'oops');
 if(hard)pulse(document.querySelector('.board'),'retry')
}
function clearParty(){document.querySelector('.board').classList.remove('retry');document.querySelector('.party')?.remove();$('status').classList.remove('cheer','oops')}
function celebrate(final=false){
 clearParty();pulse($('status'),'cheer');
 const tune=final?[523,659,784,1047,988,1175,1568]:[523,659,784,1047];
 notes(...tune.map((f,i)=>[f,i*.087,.38,.12]),[262,0,.42,.1,392,'triangle'],[523,(tune.length-1)*.087,.64,.1]);
 const party=document.createElement('div');party.className='party';party.setAttribute('aria-hidden','true');
 const board=document.querySelector('.board'),rect=board.getBoundingClientRect();
 party.style.top=(rect.top+rect.height*.5)+'px';
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
  for(let i=0;i<(final?46:23);i++){
   const piece=document.createElement('i');
   piece.style.cssText='--x:'+(Math.random()-.5)*95+'vw;--y:-'+(10+Math.random()*31)+'vh;--delay:'+Math.random()*.2+'s';
   party.append(piece);
  }
  party.onanimationend=e=>{if(e.target===party)party.remove()};document.body.append(party);
 }
}
function labels(){
 document.documentElement.lang=hi?'hi':'en';
 if($('back'))$('back').textContent=t('← All games','← सभी गेम');
 $('lang').textContent=t('हिन्दी','English');
 if($('sound')){
  $('sound').textContent=muted?t('Sound off','आवाज़ बंद'):t('Sound on','आवाज़ चालू');
  $('sound').setAttribute('aria-pressed',!muted);
 }
}
$('lang').onclick=()=>{hi=!hi;store('aw.lang',hi?'hi':'en');labels();translate()};
function pic(body){return '<svg viewBox="0 0 80 80" aria-hidden="true" stroke="#391c32" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">'+body+'</svg>'}
const book=pic('<g transform="rotate(-14 40 40)"><rect x="15" y="11" width="50" height="62" rx="6" fill="#fff1bc"/><rect x="15" y="6" width="50" height="59" rx="6" fill="#ff5647"/><path d="M26 7v57"/><rect x="33" y="17" width="24" height="15" rx="2" fill="#fff9cb"/></g>');
function controls(entries){
 const area=$('controls');area.replaceChildren();
 for(const [id,title,fn,disabled] of entries){
  const b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=fn;b.disabled=!!disabled;area.append(b);
 }
 if(area.lastChild)area.lastChild.className='main';
}
