'use strict';
(() => {
const $ = id => document.getElementById(id);
const main=document.querySelector('main'), sdk=window.ytgame, web=window.webGame;
const onYT=!!sdk?.IN_PLAYABLES_ENV, api=sdk?.game, system=sdk?.system;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>';
const set=(id,v)=>{ const el=$(id); if(el.textContent!==String(v))el.textContent=v; };
const label=(el,name)=>{el.setAttribute('aria-label',name);el.title=name;};
let hi=false, muted=false;
const t=(en,hn)=>hi?hn:en;
const names={add:['Addition','जोड़'],sub:['Subtraction','घटाव'],mul:['Multiplication','गुणा'],div:['Division','भाग'],mix:['Mixed Pro','मिक्स प्रो']};
const examples={add:[7,3],sub:[8,5],mul:[4,3],div:[12,6]};
const progress=Object.fromEntries(Puzzle.tracks.map(key=>[key,{best:0,marks:[]}]));
let track='add',profile=progress.add,saving=false,dirty=false,writable=false;
const overallBest=()=>Math.max(...Object.values(progress).map(p=>p.best));
function choose(key){
  track=key;profile=progress[key];
}
function trackControls(){
  label($('operations'),t('Choose your maths challenge','गणित का खेल चुनो'));
  for(const button of $('operations').children){
    const key=button.dataset.track;
    label(button,t(...names[key]));
    button.setAttribute('aria-pressed',key===track);
    if(key==='mix')button.firstElementChild.textContent=t('MIX','मिक्स');
  }
  const hint=track==='mix'?t('Hard mode','कठिन स्तर'):
    track==='add'?t('Make 10','10 बनाओ'):track==='sub'?'8 − 5 = 3':
    track==='mul'?'4 × 3 = 12':'12 ÷ 6 = 2';
  set('tag',t(...names[track])+'  ·  '+hint);
}
let reportedBest=0;
let page='loading', modal='', frozen=false, ready=false, returnFocus, chapter=0;
let run,game, selected=-1, history=[], anim=0,last=0,wait=0;
let audio,master,soundOK=!onYT || system.isAudioEnabled();
let rhythm;
let keyboard=false, controlFocus=null;
const chapters=[
 ['First Light','पहली किरण'],['Moonrise','चाँदनी'],
 ['Starlight','तारों की रोशनी'],['Twin Stars','जुड़वाँ तारे']
];
const sumStars=()=>profile.marks.reduce((s,n)=>s+n,0);
const badges=n=>'<div class="stars">'+[0,1,2].map(i=>'<svg aria-hidden="true" class="'+(i<n?'':'empty')+'"><use href="#star"/></svg>').join('')+'</div>';
function decode(str) {
  if(!str)return;
  const saved=JSON.parse(str);
  if(!saved || ![1,2,3].includes(saved.version))throw new Error('Unsupported save');
  for(const key of Puzzle.tracks){
    const data=saved.version===3?saved.progress?.[key]:key==='add'?saved:null;
    if(!data)continue;
    if(Number.isSafeInteger(data.best)&&data.best>=0)progress[key].best=data.best;
    if(Array.isArray(data.marks))for(const count of data.marks.slice(0,Puzzle.targets.length)){
      if(!Number.isInteger(count)||count<0||count>3)break;
      progress[key].marks.push(count);
    }
  }
  choose(Puzzle.tracks.includes(saved.track)?saved.track:'add');
  if(typeof saved.hi==='boolean')hi=saved.hi;
  if(web)muted=!!saved.muted;
}
async function save() {
  dirty=true;
  if(!writable||saving||frozen)return;
  saving=true;
  try {
    while(dirty&&!frozen){
      dirty=false;
      const str=JSON.stringify({version:3,progress,track,hi,best:overallBest(),muted:web?muted:undefined});
      if(web){if(!web.save(str))writable=false;}
      else {
        const value=overallBest();
        await api.saveData(str);
        // Only a saved Rush record is a platform score. Trail stars stay separate.
        if(!frozen && value>reportedBest && sdk.engagement?.sendScore){
          try{await sdk.engagement.sendScore({value});reportedBest=value;}catch{}
        }
      }
    }
  } catch {dirty=true;} finally {saving=false;}
}
function updateBest() {
  if(run?.mode==='rush' && run.score>profile.best){ profile.best=run.score;save(); }
}
// All tones are synthesized on a user gesture. The platform mute always wins.
function activateSound() {
  if(!soundOK||muted||frozen||!window.AudioContext)return;
  if(!audio)try{
    audio=new AudioContext();
    master=audio.createGain();master.gain.value=1;master.connect(audio.destination);
    rhythm=audio.createGain();rhythm.connect(master);
  }catch{return;}
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}
function syncSound() {
  if(!audio)return;
  const quiet=muted||!soundOK||frozen;
  master.gain.value=quiet?0:1;
  if(frozen)audio.suspend().catch(()=>{});
  else if(!quiet)activateSound();
}
function play(notes,length=.17,volume=.14,wave='sine') {
  if(!audio||muted||!soundOK||frozen)return;
  notes.forEach((hz,i)=>{
    const now=audio.currentTime+.069*i,o=audio.createOscillator(),g=audio.createGain();
    o.type=wave;o.frequency.value=hz;
    g.gain.setValueAtTime(.001,now);g.gain.exponentialRampToValueAtTime(volume,now+.009);
    g.gain.exponentialRampToValueAtTime(.0001,now+length);
    o.connect(g);g.connect(master);o.start(now);o.stop(now+length+.02);
  });
}
// A quiet, original eight-beat loop. Sync to game time, never queue sound in a paused tab.
function pluck(hz,end,duration,level,type='sine',bus=master){
  if(!audio||muted||!soundOK||frozen||!bus)return;
  const time=audio.currentTime, o=audio.createOscillator(), env=audio.createGain();
  o.type=type;o.frequency.setValueAtTime(hz,time);
  o.frequency.exponentialRampToValueAtTime(end,time+duration*.55);
  env.gain.setValueAtTime(.0001,time);
  env.gain.exponentialRampToValueAtTime(level,time+.006);
  env.gain.exponentialRampToValueAtTime(.0001,time+duration);
  o.connect(env);env.connect(bus);o.start(time);o.stop(time+duration+.01);
}
function groove(delta){
  run.beatIn-=delta;
  if(run.beatIn>0)return;
  const b=run.beat++%8,hot=run.left<=10000;
  run.beatIn=hot?200:run.left<=25000?250:320;
  const bass=[131,0,196,0,110,0,165,0][b];
  if(bass){
    pluck(bass*1.02,bass,.34,.077,'sine',rhythm);
    if(hot||b%4===0)pluck(168,50,.155,.092,'sine',rhythm);
  }else{
    pluck(2600,1710,.035,.018,'triangle',rhythm);
    if(run.streak>=3)pluck([0,659,0,784,0,880,0,587][b],392,.14,.034,'sine',rhythm);
  }
}
function accent(el,frames,ms=290){
  if(!reduced.matches)el.animate(frames,{duration:ms,easing:'ease-out'});
}
function focus(el,force=false) {
  if(el&&!el.disabled&&(force||keyboard))el.focus({preventScroll:true});
}
function sky(){
  const rng=Puzzle.seeded(713);
  for(let i=0;i<47;i++){
    const star=document.createElement('i');
    star.style.cssText='left:'+rng()*99+'%;top:'+rng()*79+'%;width:'+(.39+rng()*.94)+'vmin;animation-delay:-'+rng()*4+'s';
    $('dust').append(star);
  }
}
function translate() {
  document.documentElement.lang=hi?'hi':'en';
  set('language',t('हिन्दी','English'));
  label($('language'),t('हिन्दी','English'));
  label($('audio'),muted?t('Sound on','आवाज़ चालू करो'):t('Mute','आवाज़ बंद करो'));
  $('audio').innerHTML=icon(muted?'silent':'speaker');
  for(const id of ['help','rules']) label($(id),t('How to play','कैसे खेलें'));
  label($('backHome'),t('Main menu','मुख्य मेन्यू'));
  label($('pause'),t('Pause','रोको'));
  label($('prev'),t('Previous chapter','पिछला अध्याय'));
  label($('fwd'),t('Next chapter','अगला अध्याय'));
  set('mapTitle',t('Star Trail','स्टार ट्रेल'));
  trackControls();
  $('play').lastElementChild.textContent=t('60s Rush','60 सेकंड');
  $('trail').lastElementChild.textContent=t('Star Trail','स्टार ट्रेल');
  $('undo').lastElementChild.textContent=t('Undo','वापस');
  set('prompt',t('Target sum','लक्ष्य'));
  set('scoreLabel',t('Score','स्कोर'));
  $('audio').hidden=!web;
  showRecords();
}
function showRecords(){
  set('record',profile.best);set('total',sumStars()+'/72');
  label($('records'),t('Best score ','बेस्ट स्कोर ')+profile.best+t(' • Stars ',' • तारे ')+sumStars()+'/72');
}
function tickStop(){cancelAnimationFrame(anim);anim=0;}
function closePanel() {
  $('rain')?.remove();$('panel').classList.remove('missed');modal='';$('overlay').hidden=true;main.inert=false;
}
function enter(name){
  tickStop();closePanel();page=name;
  for(const section of ['menu','round','map'])$(section).hidden=section!==name;
  $('tools').hidden=name==='round';$('backHome').hidden=name!=='map';
  showRecords();
}
function home(){
  translate();enter('menu');run=null;game=null;focus($('play'));
}
function map(n=Math.floor(Math.min(23,profile.marks.length)/6)){
  enter('map');chapter=Math.min(3,Math.max(0,n));run=null;game=null;
  set('chapter',t(...names[track])+' • '+(chapter+1)+' / 4');
  set('place',t(...chapters[chapter]));
  $('prev').disabled=chapter===0;$('fwd').disabled=chapter===3;
  $('levels').replaceChildren();
  for(let i=chapter*6;i<(chapter+1)*6;i++){
    const b=document.createElement('button'),lock=i>profile.marks.length;
    b.className='stage'+(lock?' locked':i===profile.marks.length?' next':'');
    b.innerHTML='<b>'+(i+1)+'</b>'+(lock?icon('lock'):badges(profile.marks[i]||0));
    b.disabled=lock;
    label(b,t('Level ','लेवल ')+(i+1)+(lock?t(', locked',', बंद'):t(', stars ', ', तारे ')+(profile.marks[i]||0)+'/3'));
    b.onclick=()=>start('trail',i+1);
    $('levels').append(b);
  }
  focus(document.querySelector('.stage.next')||document.querySelector('.stage:not(:disabled)')||$('prev'));
}
function start(mode,level=1,rival=null) {
  if(frozen)return;
  enter('round');
  activateSound();play([440,660,880],.21,.11);
  const seed=rival?.seed??Math.floor(Math.random()*4294967296);
  run={mode,level,seed,rival,score:0,startBest:profile.best,streak:0,stars:0,pairs:0,boards:0,left:60000,
    beat:0,beatIn:0,combo:0,longest:0,misses:0,goal:rival?rival.score+10:profile.best?profile.best+10:500};
  if(rhythm)rhythm.gain.value=1;
  $('round').className=mode;
  $('chain').hidden=mode!=='rush';
  set('prompt',t('Target sum','लक्ष्य'));
  $('rushStats').hidden=mode!=='rush';
  $('trailStats').hidden=mode!=='trail';
  $('rushStats').classList.remove('urgent');
  deal();resumeLoop();
}
function position(node,x,y) {
  node.style.left=((x+.5)*25)+'%';node.style.top=((y+.5)*25)+'%';
}
function deal(){
  wait=0;history=[];selected=-1;resetResult();
  const {mode,level}=run;
  game={...Puzzle.create(mode,level,Puzzle.seeded(run.seed+Math.imul(level,2654435761)),track,run.seed),gone:0,won:0};
  const opName=t(...names[game.op]);
  set('operator',Puzzle.symbols[game.op]);
  $('operator').dataset.op=game.op;
  label($('operator'),opName);
  set('prompt',opName);
  if(track==='mix'){
    accent($('operator'),[{scale:'.68'},{scale:'1.28'},{scale:'1'}],420);
    play([[392,523,659,784][Puzzle.tracks.indexOf(game.op)]],.28,.12);
  }
  if(mode==='rush'){
    set('prompt',t('Board ','बोर्ड ')+level+'  •  '+opName);
    accent($('target'),[{scale:'.65',rotate:'-20deg'},{scale:'1.14'},{scale:'1',rotate:'0deg'}],380);
  }
  $('grid').setAttribute('aria-label',opName+' '+game.target);
  set('label',(mode==='trail'?t('Level ','लेवल '):t('Wall ','दीवार '))+level);
  set('target',game.target);set('first','?');set('second','?');
  $('first').className='';$('second').className='';
  const slots=game.values.map((n,i)=>{
    const slot=document.createElement('div'), b=document.createElement('button');
    slot.className='slot';b.className='brick';b.dataset.tone=(n+level-1)%4;
    b.innerHTML='<span>'+n+'</span>';
    b.setAttribute('aria-pressed','false');
    b.setAttribute('aria-label',n+t(', row ', ', पंक्ति ')+(Puzzle.y(i)+1)+t(', column ', ', कॉलम ')+(Puzzle.x(i)+1));
    b.style.setProperty('--delay',(Puzzle.x(i)+Puzzle.y(i))*.019+'s');
    b.onclick=()=>tap(i);
    slot.append(b);return slot;
  });
  $('grid').replaceChildren(...slots);
  $('constellation').replaceChildren(...game.stars.map(([x,y])=>{
    const s=document.createElement('div');s.className='spark';s.innerHTML=icon('star');position(s,x,y);return s;
  }));
  $('fx').replaceChildren();
  const startHint=game.op==='sub'||game.op==='div'?t('Tap in either order','किसी भी क्रम में चुनो'):
    t('Make ','लक्ष्य ')+game.target;
  message(mode==='rush'?startHint+t(' • Miss = −2s',' • गलती पर −2 सेकंड'):
    level===1||track==='mix'?startHint:trailTip());
  refresh();focus(brick(0));
}
function trailTip(){
  if(run.level>=19)return t('Catch two stars with one pair','एक जोड़ी से दो तारे पाओ');
  if(run.level>=13)return t('Match across distant bricks','दूर की ईंटें भी जोड़ सकते हो');
  if(run.level>=7)return t('Try diagonal pairs','तिरछी जोड़ियाँ बनाओ');
  return t('Match across a star to catch it','तारे के दोनों ओर की ईंटें जोड़ो');
}
function brick(i){return $('grid').children[i].firstElementChild;}
function message(str,miss=false){
  set('feedback',str);$('feedback').classList.toggle('miss',miss);
}
function refresh(){
  if(run.mode==='rush'){
    set('score',run.score);
    const ahead=run.score>=run.goal;
    const aim=run.rival?t('P2 • Beat ','P2 • लक्ष्य ')+(hi?run.goal:run.rival.score):
      run.startBest?t('Beat ','रिकॉर्ड ')+run.startBest:t('Goal 500','लक्ष्य 500');
    set('label',ahead?(run.rival?t('P2 leads by ','P2 आगे +')+(run.score-run.rival.score):
      run.startBest?t('New record!','नया रिकॉर्ड!'):t('500 reached!','500 पूरे!')):aim);
    $('label').classList.toggle('ahead',ahead);
    set('chainText',run.streak?t('Combo ','कॉम्बो ')+run.streak:t('Combo','कॉम्बो'));
    set('mult','×'+Math.min(5,run.streak||1));
    $('chain').classList.toggle('live',run.streak>0);
    $('chain').classList.toggle('max',run.streak>=5);
    clock();
  } else {
    $('collected').innerHTML=badges(run.stars);
    label($('collected'),t('Stars ','तारे ')+run.stars+'/3');
    $('undo').disabled=!history.length&&selected<0;
  }
}
function windowMs(){return track==='mix'?Math.max(2000,3000-500*(run.level-1)):Math.max(2500,4000-500*(run.level-1));}
function clock() {
  const sec=Math.ceil(run.left/1000);
  set('time',sec===60?'1:00':'0:'+String(sec).padStart(2,'0'));
  $('meter').firstElementChild.style.transform='scaleX('+run.left/60000+')';
  $('rushStats').classList.toggle('urgent',sec<=10);
  $('round').classList.toggle('danger',sec<=10);
  $('round').classList.toggle('hurry',sec<=25);
  $('fuse').firstElementChild.style.transform='scaleX('+Math.min(1,run.combo/windowMs())+')';
}
function resetResult(){
  $('equation').classList.remove('solved');
  set('second','?');$('second').className='';
  if(selected<0){set('first','?');$('first').className='';}
}
$('equation').onanimationend=resetResult;
function highlight(i){
  resetResult();
  if(selected>=0){
    brick(selected).classList.remove('chosen');brick(selected).setAttribute('aria-pressed','false');
  }
  selected=i;
  if(i>=0){
    brick(i).classList.remove('bad');
    accent(brick(i),[{scale:'.91'},{scale:'1.055'},{scale:'1'}],180);
    brick(i).classList.add('chosen');brick(i).setAttribute('aria-pressed','true');
  }
  // Noncommutative boards have one unique partner value per number.
  // Place a smaller first tap on the right of the equation immediately.
  const n=game.values[i],right=i>=0&&(game.op==='sub'||game.op==='div')&&
    game.values.some(v=>v>n&&Puzzle.evaluate(game.op,v,n)===game.target);
  set('first',i<0||right?'?':n);set('second',right?n:'?');
  $('first').classList.toggle('filled',i>=0&&!right);
  $('second').classList.toggle('filled',right);
  if(run.mode==='trail')$('undo').disabled=!history.length&&i<0;
}
function effect(className,x,y) {
  const el=document.createElement('div');el.className=className;position(el,x,y);
  el.onanimationend=()=>el.remove();
  $('fx').append(el);return el;
}
function burst(a,b,text){
  if(reduced.matches)return;
  const x=Puzzle.x(a),y=Puzzle.y(a),dx=Puzzle.x(b)-x,dy=Puzzle.y(b)-y;
  const ray=effect('beam',x,y);
  ray.style.width=Math.hypot(dx,dy)*25+'%';
  ray.style.transform='rotate('+Math.atan2(dy,dx)+'rad)';
  if(text)effect('float',x+dx/2,y+dy/2).textContent=text;
  for(const i of [a,b])for(let j=0;j<10;j++){
    const c=effect('crumb',Puzzle.x(i),Puzzle.y(i)),theta=j*.628+Math.random()*.3,d=1.25+Math.random()*1.6;
    c.style.setProperty('--dx',d*Math.cos(theta)+'em');c.style.setProperty('--dy',d*Math.sin(theta)+'em');
    c.style.setProperty('--hue',['#ffec75','#ffc03e','#fff8ed','#fc9884','#87fffa'][j%5]);
  }
}
function tap(i){
  if(frozen||modal||page!=='round'||wait||game.gone&(1<<i))return;
  if(run.mode==='rush' && !advance(performance.now()))return;
  const a=selected,b=i, v=game.values;
  if(a<0||a===i){
    highlight(a<0?i:-1);pluck(a<0?570:370,a<0?760:270,.105,.15);
    message(a<0?t('Which number fits?','कौन सी संख्या चाहिए?'):t('Pick any pair','कोई भी जोड़ी चुनो'));
    return;
  }
  highlight(-1);
  const [left,right]=Puzzle.operands(game.op,v[a],v[b]);
  const result=Puzzle.evaluate(game.op,left,right);
  const equation=left+' '+Puzzle.symbols[game.op]+' '+right;
  const answer=Number.isInteger(result)?equation+' = '+result:equation+' ≠ '+game.target;
  if(result!==game.target) {
    for(const j of [a,b]){
      const el=brick(j);el.classList.remove('bad');void el.offsetWidth;el.classList.add('bad');
    }
    accent($('equation'),[{translate:'0'},{translate:'-5px',color:'#ff8c99'},{translate:'5px'},{translate:'-3px'},{translate:'0'}],330);
    run.streak=0;run.combo=0;
    pluck(316,82,.28,.19,'triangle');
    const wrong=answer;
    if(run.mode==='rush'){
      run.misses++;run.left=Math.max(0,run.left-2000);
      message(wrong+t('  •  −2s','  •  −2 सेकंड'),true);
      accent($('counter'),[{transform:'translateX(-6%)',color:'#ff594e'},{transform:'translateX(4%)'},{transform:'none'}]);
      accent($('tray'),[{borderColor:'#ff454c'},{borderColor:'#ff8278'},{borderColor:'var(--rim)'}],460);
      if(!reduced.matches)effect('float loss',Puzzle.x(i),Puzzle.y(i)).textContent=t('−2s','−2 सेकंड');
      if(!run.left){refresh();finishRush();return;}
    }else message(wrong+t('  ·  Try again','  ·  फिर कोशिश करो'),true);
    refresh();return;
  }
  if(!reduced.matches){
    set('first',left);set('second',right);
    $('first').className=$('second').className='filled';
    void $('equation').offsetWidth;$('equation').classList.add('solved');
  }
  const before=game.won;
  let earned=0;
  game.stars.forEach((s,k)=>{
    if(!(game.won&(1<<k)) && Puzzle.hits(a,b,s)){
      game.won|=1<<k;earned++;$('constellation').children[k].classList.add('won');
    }
  });
  if(run.mode==='trail')history.push({a,b,before,earned});
  game.gone|=(1<<a)|(1<<b);
  run.stars+=earned;run.streak++;run.pairs++;
  const bonus=10*Math.min(5,run.streak)+earned*50;
  for(const j of [a,b]){
    const el=brick(j);el.classList.remove('bad');el.disabled=true;el.classList.add('cleared');
  }
  if(run.mode==='rush'){
    run.score+=bonus;run.combo=windowMs();run.longest=Math.max(run.longest,run.streak);
    accent($('score'),[{scale:'1.22',color:'#75ffda'},{scale:'1'}]);
    accent($('mult'),[{scale:'1.32'},{scale:'1'}]);
    pluck(190+run.streak%5*20,92,.16,.13);
    if(run.streak===5)play([784,988,1175,1568],.26,.08);
  }
  const note=[523,587,659,784,880][Math.min(4,run.streak-1)];
  play(earned?[659,988,1319]:[note,note*1.5],.28,.11);
  burst(a,b,run.mode==='rush'?'+'+bonus:earned?'+'+earned+' ★':'');
  const praise=earned?(earned===2?t('Double star!','दो तारे!'):t('Star caught!','तारा मिला!')):answer;
  if(run.mode==='rush'){
    const hit=run.score>=run.goal&&run.score-bonus<run.goal;
    const shout=hit?t('You did it!','लक्ष्य पूरा!'):run.streak===5?t('Max combo!','फुल कॉम्बो!'):earned?praise:run.streak>1?t('Keep it going!','ऐसे ही खेलो!'):t('Match!','सही जोड़ी!');
    message(shout+'  +'+bonus);
    if(hit){play([659,784,988,1319],.33,.12);accent($('label'),[{scale:'.85'},{scale:'1.18'},{scale:'1'}],450);}
  }else message(praise);
  refresh();
  if(game.gone===65535){
    run.boards++;
    if(run.mode==='rush'){
      message(t('Board clear!','बोर्ड साफ़!'));updateBest();
    } else {
      const idx=run.level-1;
      profile.marks[idx]=Math.max(profile.marks[idx]??-1,run.stars);
      save();message(t('Level clear!','लेवल पूरा!'));
    }
    wait=run.mode==='rush'?360:reduced.matches?60:480;
    resumeLoop();
  } else if(keyboard)moveFocus(i,1);
}
function undo(){
  if(frozen||modal||page!=='round'||run.mode!=='trail'||wait)return;
  if(selected>=0){highlight(-1);message(trailTip());return;}
  if(!history.length)return;
  resetResult();
  const {a,b,before,earned}=history.pop();
  game.gone&=~((1<<a)|(1<<b));game.won=before;run.stars-=earned;run.pairs--;
  for(const i of [a,b]){
    const el=brick(i);el.classList.remove('cleared');el.disabled=false;el.style.setProperty('--delay','0s');
  }
  [...$('constellation').children].forEach((s,k)=>s.classList.toggle('won',!!(game.won&(1<<k))));
  $('fx').replaceChildren();play([440,330],.18);refresh();message(trailTip());focus(brick(a));
}
// Time is spent only while the board is active. A system pause never consumes
// a manual pause or a help dialog. Trail boards sleep between interactions.
function advance(now){
  const elapsed=Math.max(0,now-last);
  last=Math.max(now,last);
  if(run.mode==='rush'){
    const was=Math.ceil(run.left/1000);
    run.left=Math.max(0,run.left-elapsed);clock();
    if(!run.left){finishRush();return false;}
    if(run.combo>0&&!wait){
      run.combo=Math.max(0,run.combo-elapsed);
      if(!run.combo){
        run.streak=0;refresh();
        message(t('Combo reset. Keep going!','कॉम्बो टूटा। फिर जोड़ो!'));
        pluck(392,247,.17,.07);
      }
    }
    groove(elapsed);
    const sec=Math.ceil(run.left/1000);
    if(sec<=10 && sec<was){
      pluck(sec<=3?1175:880,sec<=3?988:660,.115,.125,'triangle');
      accent($('counter'),[{scale:'1.12'},{scale:'1'}],320);
    }
  }
  if(wait){
    wait=Math.max(0,wait-elapsed);
    if(!wait){
      if(run.mode==='trail'){finishTrail();return false;}
      run.level++;if(run.streak)run.combo=windowMs();deal();
    }
  }
  return true;
}
function frame(now){
  anim=0;if(frozen||modal||page!=='round')return;
  if(advance(now)&&(wait||run.mode==='rush'))anim=requestAnimationFrame(frame);
}
function resumeLoop(){
  tickStop();
  if(frozen||modal||page!=='round')return;
  last=performance.now();
  if(wait||run.mode==='rush')anim=requestAnimationFrame(frame);
}
function panel(which,medal,kicker,title,summary,actions) {
  tickStop();
  if(!modal)returnFocus=document.activeElement;
  if(rhythm)rhythm.gain.value=0;
  modal=which;$('overlay').dataset.kind=which;main.inert=true;
  $('medal').innerHTML=medal;set('eyebrow',kicker);set('headline',title);
  $('summary').innerHTML=summary;
  $('actions').replaceChildren(...actions.map(([name,fn,kind],i)=>{
    const b=document.createElement('button');b.className=kind||(i?'purple':'primary');
    b.textContent=name;
    b.onclick=()=>{if(!frozen)fn();};
    return b;
  }));
  $('overlay').hidden=false;$('panel').scrollTop=0;focus($('actions').firstElementChild,true);
}
function resume(){
  closePanel();if(rhythm)rhythm.gain.value=1;resumeLoop();focus(returnFocus);
}
function stat(label,value){
  return '<div class="stat"><span>'+label+'</span><b>'+value+'</b></div>';
}
function storageNote(){
  return writable?'':'<p>'+t('Save unavailable. Progress lasts until you close the game.','सेव उपलब्ध नहीं है। गेम बंद होने तक ही प्रगति रहेगी।')+'</p>';
}
function passDevice(){
  const challenger={seed:run.seed,score:run.score};
  panel('pass',icon('cup'),t('Same boards • 60s','वही बोर्ड • 60 सेकंड'),
    t('Player 2 ready?','खिलाड़ी 2 तैयार?'),
    t('Pass the device. Beat ','अब दूसरे खिलाड़ी की बारी। ')+challenger.score+t(' points to win.',' से ज़्यादा अंक बनाओ।'),
    [[t('Start turn','बारी शुरू करो'),()=>start('rush',1,challenger)],[t('Main menu','मुख्य मेन्यू'),home]]);
}
function fanfare(big){
  play(big?[523,659,784,1047,988,1175,1319,1568]:[523,659,784,1047,1319],.44,.116);
  play([262,392,523],.54,.083,'triangle');
  if(reduced.matches)return;
  const rain=document.createElement('div');rain.id='rain';rain.setAttribute('aria-hidden','true');
  for(let i=0;i<(big?45:26);i++){
    const bit=document.createElement('span');
    bit.style.cssText='left:'+Math.random()*99+'%;animation-delay:'+Math.random()*.48+'s;--drift:'+(Math.random()-.5)*20+'vw';
    if(i%4===0)bit.innerHTML=icon('star');
    rain.append(bit);
  }
  rain.onanimationend=e=>{if(e.target===rain)rain.remove()};
  $('overlay').append(rain);
}
function finishRush(){
  updateBest();
  const rival=run.rival;
  const win=rival?run.score>rival.score:run.score>=run.goal;
  const result=rival?(win?t('Player 2 wins!','खिलाड़ी 2 जीता!'):run.score===rival.score?t('Draw!','बराबरी!'):t('Player 1 wins!','खिलाड़ी 1 जीता!')):
    win?(run.startBest?t('New record!','नया रिकॉर्ड!'):t('Goal reached!','लक्ष्य पूरा!')):t('Time’s up!','समय पूरा!');
  const victory=rival?run.score!==rival.score:win;
  const recap=rival?stat(t('Player 1','खिलाड़ी 1'),rival.score)+stat(t('Player 2','खिलाड़ी 2'),run.score):
    stat(t('Longest combo','सबसे लंबा कॉम्बो'),run.longest)+stat(t('Misses','गलत जोड़ियाँ'),run.misses);
  const gap=!rival&&!win?'<p>'+t((run.goal-run.score)+' points short of '+run.goal,run.goal+' के लिए '+(run.goal-run.score)+' अंक और चाहिए थे')+'</p>':'';
  const actions=[[rival?t('New round','नया राउंड'):t('Play again','फिर खेलो'),()=>start('rush')]];
  if(!rival)actions.push([t('Challenge a friend','दोस्त को चुनौती दो'),passDevice]);
  actions.push([t('Menu','मेन्यू'),home]);
  panel('end',icon(victory?'cup':'clock'),result,(rival?'P2 • ':t('Score ','स्कोर '))+run.score,
    recap+stat(t('Pairs • Stars','जोड़ियाँ • तारे'),run.pairs+' • '+run.stars)+stat(t('Best score','बेस्ट स्कोर'),profile.best)+gap+storageNote(),actions);
  if(victory)fanfare(true);
  else if(rival)play([523,659,523],.28,.095);
  else{play([523,392,330],.34,.112);$('panel').classList.add('missed')}
}
function finishTrail(){
  const lastLevel=run.level===24;
  fanfare(lastLevel||run.stars===3);
  const next=lastLevel?()=>map(3):()=>start('trail',run.level+1);
  panel('clear',badges(run.stars),t('Level ','लेवल ')+run.level+'  ·  '+run.stars+'/3',
    lastLevel?t('Trail complete!','सफ़र पूरा!'):run.stars===3?t('Perfect!','शानदार!'):t('Level clear!','लेवल पूरा!'),
    (run.stars===3?t('You caught all three stars.','तुमने तीनों तारे पा लिए।'):t('Try a new route for more stars.','और तारों के लिए जोड़ियाँ बदलकर देखो।'))+
    '<p>'+t('Total stars ','कुल तारे ')+sumStars()+' / 72</p>'+storageNote(),
    [[lastLevel?t('All levels','सभी लेवल'):t('Next level','अगला लेवल'),next],
    [t('Replay','फिर खेलो'),()=>start('trail',run.level)],
    lastLevel?[t('Main menu','मुख्य मेन्यू'),home]:[t('Levels','लेवल'),()=>map(Math.floor((run.level-1)/6))]]);
}
function pauseGame(){
  if(frozen||page!=='round'||modal||wait)return;
  if(!advance(performance.now()))return;
  updateBest();
  const rush=run.mode==='rush';
  const actions=[[t('Resume','जारी रखो'),resume],[t('Restart','फिर से'),()=>start(run.mode,rush?1:run.level)],
    rush?[t('Main menu','मुख्य मेन्यू'),home]:[t('Levels','लेवल'),()=>map(Math.floor((run.level-1)/6))]];
  if(rush&&run.rival)actions.splice(1,1);
  if(web)actions.push([muted?t('Turn sound on','आवाज़ चालू करो'):t('Turn sound off','आवाज़ बंद करो'),()=>{
    toggleMute();closePanel();last=performance.now();pauseGame();
  },'plain']);
  panel('pause',icon('pause-icon'),rush?t('60s Rush','60 सेकंड'):t('Level ','लेवल ')+run.level,
    t('Paused','खेल रुका है'),t(...names[game.op])+' • ? '+Puzzle.symbols[game.op]+' ? = '+game.target,actions);
}
function help(){
  if(frozen||modal||wait&&page==='round')return;
  if(page==='round'){
    if(!advance(performance.now()))return;
    updateBest();
  }
  const op=game?.op||(track==='mix'?'mul':track);
  const [a,b]=examples[op];
  const example='<div id="example"><b>'+a+'</b>'+Puzzle.symbols[op]+'<b>'+b+'</b> = '+Puzzle.evaluate(op,a,b)+'</div>';
  const lines=[
    track==='mix'?t('New sign each board. Tap in either order.','हर बोर्ड पर चिह्न बदलेगा। किसी भी क्रम में चुनो।'):
      op==='sub'||op==='div'?t('Tap in either order. The bigger number goes first.','किसी भी क्रम में चुनो। बड़ी संख्या पहले आएगी।'):
      t('Tap two bricks to make the target.','लक्ष्य बनाने के लिए दो ईंटें चुनो।'),
    t('Collect stars on the line between them.','दोनों ईंटों के बीच सीधी लाइन पर आने वाले तारे तुम्हारे हैं।'),
    t('<b>Rush</b> · Beat the combo bar for up to 5× points. Each star adds 50. A miss costs 2s and resets the combo. A friend can replay your boards.','<b>60 सेकंड</b> · पट्टी खाली होने से पहले जोड़ो और 5 गुना तक अंक पाओ। हर तारा +50। गलती पर कॉम्बो टूटेगा और 2 सेकंड कटेंगे। फिर खिलाड़ी 2 वही बोर्ड खेल सकता है।'),
    t('<b>Star Trail</b> · Clear each board. Use Undo to try for all three stars.','<b>स्टार ट्रेल</b> · सभी जोड़ियाँ बनाओ। तीनों तारों के लिए चाल वापस ले सकते हो।')
  ];
  if(page==='round')lines.splice(run.mode==='rush'?3:2,1);
  panel('help','',t('Sum Bricks','सम ब्रिक्स'),t('How to play','कैसे खेलें'),example+lines.map(s=>'<p>'+s+'</p>').join(''),
    [[t('Got it','समझ गया'),resume]]);
}
function moveFocus(index,dir){
  for(let j=1;j<=16;j++){
    const i=(index+dir*j+64)%16;
    if(!brick(i).disabled){focus(brick(i),true);return;}
  }
  if(Math.abs(dir)===4)moveFocus(index,dir>0?1:-1);
}
function toggleMute(){
  muted=!muted;syncSound();translate();save();
  if(!muted){activateSound();play([523,784],.15);}
}
for(const [idx,button] of [...$('operations').children].entries()){
  button.onclick=()=>{
    if(frozen||modal||page!=='menu')return;
    choose(button.dataset.track);trackControls();showRecords();save();
    activateSound();play([[523,587,659,784,988][idx]],.23,.13);
    accent(button,[{scale:'.9'},{scale:'1.09'},{scale:'1'}],210);
  };
}
$('play').onclick=()=>start('rush');
$('trail').onclick=()=>map();
$('backHome').onclick=home;
$('prev').onclick=()=>map(chapter-1);
$('fwd').onclick=()=>map(chapter+1);
$('language').onclick=()=>{hi=!hi;translate();save();if(page==='map')map(chapter);};
$('pause').onclick=pauseGame;
$('help').onclick=$('rules').onclick=help;
$('undo').onclick=undo;
$('audio').onclick=toggleMute;
document.addEventListener('pointerdown',()=>{keyboard=false;activateSound();});
document.addEventListener('keydown',e=>{
  if(frozen)return;
  keyboard=true;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'&&!e.repeat){
    if(modal==='pause'||modal==='help')resume();
    else if(modal==='end'||modal==='pass')home();
    else if(modal==='clear')map(Math.floor((run.level-1)/6));
    else if(page==='round')pauseGame();
    else if(page==='map')home();
    return;
  }
  if(modal){
    if(e.key==='Tab'){
      const buttons=[...$('actions').children];
      const k=buttons.indexOf(document.activeElement);
      e.preventDefault();focus(buttons[(k+(e.shiftKey?-1:1)+buttons.length)%buttons.length],true);
    }
    return;
  }
  if(page!=='round')return;
  const dir={ArrowLeft:-1,ArrowRight:1,ArrowDown:4,ArrowUp:-4}[e.key];
  if(dir){
    e.preventDefault();const i=[...$('grid').querySelectorAll('button')].indexOf(document.activeElement);
    moveFocus(i<0?-dir:i,dir);
  }else if(e.key==='z'&&!e.repeat)undo();
});
function freeze(){
  if(frozen)return;
  if(page==='round'&&!modal)advance(performance.now());
  updateBest();frozen=true;tickStop();syncSound();
  controlFocus=document.activeElement;document.body.inert=true;document.body.classList.add('frozen');
}
function thaw(){
  if(!frozen)return;
  frozen=false;document.body.classList.remove('frozen');document.body.inert=false;
  syncSound();if(dirty)save();show();focus(controlFocus);
  if(web&&page==='round'&&!modal&&!wait){last=performance.now();pauseGame();}
  else resumeLoop();
}
function show(){
  if(frozen||!ready||page!=='loading')return;
  sky();translate();$('loading').hidden=true;main.hidden=false;home();
  api?.gameReady();
}
async function init(){
  api?.firstFrameReady();
  if(system){
    system.onAudioEnabledChange(value=>{soundOK=value;syncSound();});
    system.onPause(freeze);system.onResume(thaw);
  }
  if(web)web.watch(freeze,thaw);
  try {
    if(web){decode(web.load());writable=true;}
    else if(onYT){
      const [locale,storage]=await Promise.allSettled([system.getLanguage(),api.loadData()]);
      hi=/^hi(?:-|$)/i.test(locale.value||'');
      if(storage.status==='fulfilled'){decode(storage.value);reportedBest=overallBest();writable=true;}
    }
  }catch{writable=false;}
  await Promise.allSettled([document.fonts.load('800 24px Baloo'),$('art').querySelector('img').decode()]);
  ready=true;show();
}
init();
})();
