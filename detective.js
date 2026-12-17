'use strict';
const items=[
 ['Notebook','कॉपी',book],
 ['Pencil','पेंसिल',pic('<g transform="rotate(35 40 40)"><path d="M29 9h22v46L40 77 29 55Z" fill="#ffc314"/><path d="M29 55h22L40 77Z" fill="#ffd6a1"/><rect x="29" y="3" width="22" height="16" rx="5" fill="#ff8fa9"/><path d="M40 25v22m-3 21h6"/></g>')],
 ['Clock','घड़ी',pic('<path d="m24 62-7 10m39-10 7 10" stroke-width="6"/><path d="M9 33Q-1-2 32 10M47 10q35-11 24 23" fill="#fa4b3d"/><circle cx="40" cy="42" r="29" fill="#fc5744"/><circle cx="40" cy="42" r="22" fill="#fff6c8"/><path d="M40 26v16l10 5"/>')],
 ['Leaf','पत्ता',pic('<path d="M17 64Q-9 15 68 8q6 70-51 56" fill="#65ca74"/><path d="M10 73 55 24M31 50V32m11 7h14"/>')],
 ['Mug','कप',pic('<path d="M49 27Q90 17 63 50L47 53Z" fill="#fff3b0"/><path d="M9 19h48l-3 42q-16 12-41 0Z" fill="#6cdbf1"/><ellipse cx="33" cy="19" rx="24" ry="7" fill="#a45733"/><path d="M20 38h22" stroke="white" stroke-width="6"/>')],
 ['Apple','सेब',pic('<path d="M40 25Q15 10 9 35T31 71l9-3 9 3q26-5 22-36T40 25" fill="#f7434b"/><path d="M40 25 33 7M41 20Q39 3 62 6 56 21 41 20" fill="#9dd035"/><path d="M20 43q0-8 6-9" stroke="#ffe7a7" stroke-width="6"/>')],
 ['Key','चाबी',pic('<path d="M40 46a21 21 0 1 1 9-10L76 63 65 74l-9-9-8 3-3-8 5-5Z" fill="#ffca24"/><circle cx="25" cy="24" r="7" fill="#efb37c"/>')],
 ['Glasses','चश्मा',pic('<path d="M7 32 17 13l7 4m49 15L63 13l-7 4M33 38q6-7 14 0"/><circle cx="20" cy="42" r="16" fill="#a7d1ff"/><circle cx="60" cy="42" r="16" fill="#a7d1ff"/><path d="m13 42 6-7m34 7 6-7" stroke="white"/>')],
 ['Envelope','लिफ़ाफ़ा',pic('<g transform="rotate(12 40 40)"><rect x="7" y="17" width="66" height="46" rx="5" fill="#fffbed"/><path d="m10 22 30 22 30-22M10 60l20-21m40 21L50 39"/><circle cx="40" cy="42" r="8" fill="#f23c48"/></g>')],
 ['Ball','गेंद',pic('<circle cx="40" cy="40" r="32" fill="#ff8530"/><path d="M9 32q26 1 30-24M41 72q1-26 30-24M17 17l46 46M17 63l46-46"/>')],
 ['Eraser','रबर',pic('<g transform="rotate(35 40 40)"><rect x="19" y="8" width="42" height="64" rx="7" fill="#ff91ba"/><path d="M19 29h42v31H19Z" fill="#785fda"/><path d="M31 45h18" stroke="white" stroke-width="6"/></g>')],
 ['Star','तारा',pic('<path d="m40 5 11 23 25 4-18 18 4 25-22-12-22 12 4-25L4 32l25-4Z" fill="#ffdf22"/><path d="M32 39v3m16-3v3m-12 7q4 4 8 0"/>')]
];
const clues=[
 ['The compass went to a club meeting.','परकार किसी क्लब की बैठक में गई है।'],
 ['The borrower was drawing circles.','जिसने उधार ली, वह गोले बना रहा था।'],
 ['The meeting was after lunch.','बैठक लंच के बाद हुई।'],
 ['The borrower took a blue folder.','उसके पास नीली फ़ाइल थी।'],
 ['The club was making a map.','क्लब नक्शा बना रहा था।']
];
const desk=$('desk'),meter=$('meter');
let misses=0,stage=0,mode='ready',layout=[],changed=[],found=[],clock=0,prev=0,frame=0,errors=0,unlimited=false,wrong=-1,mask=false;
const shuffle=list=>{const a=list.slice();for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let revealDelay=0;
function begin(){
 clearParty();cancelAnimationFrame(frame);mode='look';misses=0;changed=[];found=[];wrong=-1;mask=false;
 layout=shuffle(items.map((_,i)=>i)).slice(0,stage<2?8:12);
 clock=5000;prev=performance.now();translate();
 if(!unlimited){warn(5);frame=requestAnimationFrame(tick)}
 else notes([392],[587,.08])
}
function tick(now){
 if(paused)return;
 const elapsed=Math.max(0,now-prev);prev=Math.max(now,prev);
 if(mask){
  revealDelay-=elapsed;
  if(revealDelay<=0){mask=false;translate();return}
 }else if(mode==='look'&&!unlimited){
  const was=Math.ceil(clock/1000);clock=Math.max(0,clock-elapsed);
  if(clock<=0){swap();return}
  const sec=Math.ceil(clock/1000);
  if(sec!==was){warn(sec);$('counter').classList.toggle('urgent',sec<=2);$('counter').textContent=t('Time · ','समय · ')+sec+'s'}
  meter.style.transform='scaleX('+clock/5000+')'
 }else return;
 frame=requestAnimationFrame(tick)
}
onSleep=()=>cancelAnimationFrame(frame);
onWake=()=>{if(mask||(mode==='look'&&!unlimited)){prev=performance.now();frame=requestAnimationFrame(tick)}};
function swap(){
 if(paused||mode!=='look')return;
 cancelAnimationFrame(frame);
 const n=[2,2,2,3,4][stage];changed=shuffle(layout.map((_,i)=>i)).slice(0,n);
 const before=layout.slice();changed.forEach((i,k)=>layout[i]=before[changed[(k+1)%n]]);
 mode='find';mask=true;translate();notes([700,0,.13,.08,245,'triangle'],[330,.11,.16,.09,660]);
 revealDelay=380;prev=performance.now();frame=requestAnimationFrame(tick)
}
function choose(i){
 if(paused||mode!=='find'||mask||found.includes(i))return;
 clearParty();const correct=changed.includes(i);
 if(correct){
  found.push(i);wrong=-1;
  if(found.length===changed.length)mode='clue';else sound(570+found.length*75)
 }else{
  errors++;wrong=i;
  if(++misses>=3)mode='retry'
 }
 const focused=document.activeElement===desk.children[i];translate();
 if(!correct)fail(desk.children[i],mode==='retry');
 else if(mode==='clue'){celebrate();store('aw.desk.progress',JSON.stringify({stage:stage+1,unlimited,errors}))}
 else pulse(desk.children[i].firstElementChild,'pulse');
 if(focused&&mode==='find')desk.children[i].focus({preventScroll:true})
}
function accuse(i){
 if(i!==1){wrong=i;errors++;translate();fail(desk.querySelector('.miss'));return}
 mode='won';store('aw.desk.progress','');
 if(!unlimited)store('aw.desk.best',Math.min(999,Number(read('aw.desk.best')??999),errors));
 translate();celebrate(true)
}
function reset(){clearParty();cancelAnimationFrame(frame);mask=false;found=[];store('aw.desk.progress','');stage=0;errors=0;mode='ready';wrong=-1;translate()}
function translate(){
 const n=[2,2,2,3,4][stage],best=read('aw.desk.best');
 $('level').textContent=mode==='final'||mode==='won'?t('Verdict','फ़ैसला'):t('Clue ','सुराग ')+(stage+1)+'/5';
 $('best').textContent=t('Mistakes · ','गलतियाँ · ')+errors;
 $('counter').textContent=mode==='look'&&!unlimited?t('Time · ','समय · ')+Math.ceil(clock/1000)+'s':unlimited?t('Practice','अभ्यास'):t('Best · ','रिकॉर्ड · ')+(best===null?'—':best+t(' mistakes',' गलतियाँ'));
 const ready=mode==='ready',look=mode==='look',find=mode==='find',final=mode==='final',won=mode==='won',retry=mode==='retry';
 $('prompt').textContent=ready?t('Who borrowed Riya’s compass? Remember the desk, then spot the objects that moved to earn five clues.','रिया की परकार किसने ली? मेज़ याद रखो और बदली हुई चीज़ें पहचानकर पाँच सुराग पाओ।'):
 look?t('Remember where everything is.','याद रखो, कौन सी चीज़ कहाँ है।'):
 find?t('Tap the '+n+' objects that moved.','उन '+n+' चीज़ों को चुनो जिनकी जगह बदली है।'):
 retry?t('Three misses. Study this desk again.','तीन गलतियाँ। मेज़ फिर से देखो।'):
 final?t('Who borrowed the compass? Match all five clues.','परकार किसने ली? पाँचों सुराग मिलाओ।'):
 won?t('Case closed! Meera borrowed it to draw a map.','राज़ खुल गया! मीरा ने नक्शा बनाने के लिए परकार ली थी।'):t('Clue found!','सुराग मिला!');
 $('counter').classList.toggle('urgent',look&&!unlimited&&clock<=2000);
 meter.hidden=!look||unlimited;
 meter.style.transform='scaleX('+clock/5000+')';
 desk.replaceChildren();
 if(won){
  const seal=document.createElement('div');seal.className='seal';
  seal.innerHTML=items[11][2]+'<strong>'+t('CASE <em>CLOSED</em>','राज़ <em>खुल गया!</em>')+'</strong><span>'+t('5 of 5 clues','5 में से 5 सुराग')+' · '+(errors===0?t('Perfect!','शानदार!'):t('Mistakes · ','गलतियाँ · ')+errors)+'</span>';
  desk.append(seal)
 }else if(final){
  const list=document.createElement('p');list.className='riddle';list.textContent=clues.map(c=>t(...c)).join(' ');desk.append(list);
  if(final)[['Kabir · Maps, morning, blue folder','कबीर · नक्शा, सुबह, नीली फ़ाइल'],['Meera · Maps, afternoon, blue folder','मीरा · नक्शा, दोपहर, नीली फ़ाइल'],['Dev · Art, afternoon, red folder','देव · कला, दोपहर, लाल फ़ाइल']].forEach((c,i)=>{
   const b=document.createElement('button');b.className='choice'+(wrong===i?' miss':'');b.textContent=t(...c);b.onclick=()=>accuse(i);desk.append(b)
  })
 }else{
  (ready?[0,4,9,2,3,6,7,5,8,10,1,11]:layout).forEach((id,i)=>{
   const b=document.createElement('button');b.dataset.item=id;
   b.innerHTML=mask?'?':items[id][2];b.setAttribute('aria-label',mask?'?':t(...items[id])+' '+(i+1));
   if(found.includes(i))b.className='found';else if(wrong===i)b.className='miss';
   b.disabled=!find||mask||found.includes(i);b.style.opacity=1;b.onclick=()=>choose(i);desk.append(b)
  })
 }
 $('status').textContent=ready?t('Five seconds per desk, or practise without a timer.','हर मेज़ के लिए पाँच सेकंड या बिना टाइमर अभ्यास।'):
 look?t('Ready? Reveal the change.','तैयार? बदलाव देखो।'):
 find?(wrong>=0?t('That stayed put. ','वह वहीं था। '):'')+found.length+' / '+n+t(' found',' मिले'):
 retry?t('Retry without losing earlier clues.','पहले मिले सुराग बने रहेंगे।'):
 final?(wrong>=0?t('Check the time and folder colour.','समय और फ़ाइल का रंग देखो।'):t('Compare their club notes.','उनके क्लब के नोट्स देखो।')):
 won?t('Mystery solved!','पहेली हल हो गई!'):t(...clues[stage]);
 if(ready)controls([['practice',t('Untimed','बिना टाइमर'),()=>{unlimited=true;begin()}],['start',t('Start case','शुरू करो'),()=>{unlimited=false;begin()}]]);
 else if(look)controls([['reveal',t('Show changes','बदलाव दिखाओ'),swap]]);
 else if(retry)controls([['practice',t('Untimed','बिना टाइमर'),()=>{unlimited=true;begin()}],['again',t('Retry','फिर देखो'),begin]]);
 else if(won)controls([['again',t('Play again','फिर खेलो'),reset]]);
 else if(mode==='clue')controls([['next',stage===4?t('Solve case','राज़ खोलो'):t('Next desk →','अगली मेज़ →'),()=>{if(stage===4){clearParty();mode='final';translate()}else{stage++;begin()}}]]);
 else controls([['reset',t('Restart case','दोबारा शुरू करो'),reset]])
}
boot(()=>{
 try{
  const saved=JSON.parse(read('aw.desk.progress'));
  if(saved&&Number.isInteger(saved.stage)&&saved.stage>=1&&saved.stage<=5){
   stage=saved.stage-1;unlimited=!!saved.unlimited;errors=Math.max(0,parseInt(saved.errors)||0);
   mode='clue';layout=items.map((_,i)=>i)
  }
 }catch{}
 translate()
});
