'use strict';
const $=id=>document.getElementById(id);
const read=(key)=>{try{return localStorage.getItem(key)}catch{return null}};
const store=(key,value)=>{try{localStorage.setItem(key,value)}catch{}};
let hi=(new URLSearchParams(location.search).get('lang')||read('aw.lang'))==='hi';
const t=(en,hn)=>hi?hn:en;
store('aw.lang',hi?'hi':'en');
try{history.replaceState(null,'',location.pathname)}catch{}
let muted=read('aw.mute')==='1',ac;
function sound(freq=523,win=false){
 if(muted||document.hidden)return;
 try{
 ac??=new AudioContext();if(ac.state==='suspended')ac.resume();
 for(const [i,m] of (win?[1,1.25,1.5,2]:[1]).entries()){
 const a=ac.createOscillator(),g=ac.createGain(),time=ac.currentTime+i*.085;
 a.type='sine';a.frequency.value=freq*m;a.connect(g).connect(ac.destination);
 g.gain.setValueAtTime(.001,time);g.gain.linearRampToValueAtTime(.09,time+.01);g.gain.exponentialRampToValueAtTime(.001,time+.17);a.start(time);a.stop(time+.18)
 }
 }catch{}
}
function labels(){
 document.documentElement.lang=hi?'hi':'en';
 $('back').textContent=t('← All games','← सभी गेम');
 $('lang').textContent=t('हिन्दी','English');
 $('sound').textContent=muted?t('Sound off','आवाज़ बंद'):t('Sound on','आवाज़ चालू');
 $('sound').setAttribute('aria-pressed',!muted);
}
$('lang').onclick=()=>{hi=!hi;store('aw.lang',hi?'hi':'en');labels();translate()};
$('sound').onclick=()=>{muted=!muted;store('aw.mute',muted?'1':'0');labels();sound()};
labels();
function pic(body){return '<svg viewBox="0 0 80 80" aria-hidden="true" stroke="#391c32" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" fill="none">'+body+'</svg>'}
const book=pic('<g transform="rotate(-14 40 40)"><rect x="15" y="11" width="50" height="62" rx="6" fill="#fff1bc"/><rect x="15" y="6" width="50" height="59" rx="6" fill="#ff5647"/><path d="M26 7v57"/><rect x="33" y="17" width="24" height="15" rx="2" fill="#fff9cb"/></g>');
function controls(entries){
 const area=$('controls');area.replaceChildren();
 for(const [id,title,fn,disabled] of entries){
  const b=document.createElement('button');b.id=id;b.textContent=title;b.onclick=fn;b.disabled=!!disabled;area.append(b);
 }
 if(area.lastChild)area.lastChild.className='main';
}
