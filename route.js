'use strict';
// S = student, B = book, X = bus, # = hedge, ~ = alternating sprinkler.
const maps=[
 ['S..B..','##..#.','...##.','.#....','..###.','....#X'],
 ['..#..X','..#.#.','B...#.','.#.#..','.#...#','S..#..'],
 ['.#..B.','...##.','##....','S..#.#','.#.#..','...#.X'],
 ['S..~.B','##.##.','...#..','.#...#','..##..','X....#'],
 ['..B#..','.#.~.#','...#..','##..#.','..~.#X','S#....'],
 ['...#.X','.#.~..','.#.#.#','.B.#..','##~##.','S.....'],
 ['B.~..#','.#.#..','##.#~.','...#.#','.###..','S.~..X'],
 ['..#..B','.#..#.','...#~.','##.~.#','X.#.#.','..~..S'],
 ['X..#..','##~.#.','...#B.','.#~##.','.S..#.','##.~..'],
 ['S#..~B','.~.##.','##.#..','...#~#','.#~#..','X#....']
].map(a=>a.join(''));
const adjacent=(a,b)=>Math.abs(a%6-b%6)+Math.abs(Math.floor(a/6)-Math.floor(b/6))===1;
function solve(map){
 const start=map.indexOf('S'),queue=[[start]],seen=new Set();
 for(const path of queue){
  const a=path.at(-1),has=path.includes(map.indexOf('B')),key=[a,has,path.length%2].join();
  if(seen.has(key))continue;seen.add(key);
  if(has&&map[a]==='X')return path;
  for(const b of [a-1,a+1,a-6,a+6,a]){
   if(!map[b]||map[b]==='#'||(b!==a&&!adjacent(a,b))||(!has&&map[b]==='X')||(map[b]==='~'&&path.length%2))continue;
   queue.push([...path,b]);
  }
 }
 throw Error('No solution');
}
const student=pic('<path d="M13 71Q13 46 40 46T67 71Z" fill="#ff4835"/><ellipse cx="40" cy="34" rx="25" ry="24" fill="#ffbf85"/><path d="M15 40Q2 25 17 15L10 9l15 1Q46-4 58 12l9-2-5 8q14 12 3 22L50 22Q37 34 19 29Z" fill="#613035"/><path d="M29 36v4m21-4v4m-14 6q4 5 9 0"/>');
const bus=pic('<rect x="12" y="42" width="13" height="31" rx="5" fill="#382842"/><rect x="55" y="42" width="13" height="31" rx="5" fill="#382842"/><rect x="8" y="8" width="64" height="55" rx="11" fill="#ffbc16"/><rect x="14" y="18" width="52" height="23" rx="4" fill="#66bdec"/><path d="M40 18v23m-9 11h18"/><circle cx="19" cy="52" r="5" fill="white"/><circle cx="61" cy="52" r="5" fill="white"/>');
const tree=pic('<ellipse cx="40" cy="62" rx="34" ry="10" fill="#76b45c" stroke="none"/><path d="M34 67V36h12v31Z" fill="#a46136"/><path d="M13 29Q5 9 26 12 41-3 53 12 77 9 67 31 82 57 52 53 40 65 26 53 0 59 13 29Z" stroke="#24664f" fill="#42a75b"/><path d="M23 26q1-7 9-6m9 17q6-8 12-5" stroke="#a7dc53" stroke-width="6"/>');
const spray=on=>pic('<rect x="21" y="58" width="38" height="10" rx="4" fill="#786794"/><path d="M32 58V39h16v19Z" fill="#fff9de"/>'+(on?'<path d="M40 35Q23 2 8 30m32 5Q57 2 72 30M40 24V5M9 42v5m62-5v5" stroke="#1662b6" stroke-width="6"/>':'<path d="M26 20h28" stroke="#528683" stroke-width="7"/>'));
const park=$('park'),cells=[];
let level=Math.max(0,Math.min(9,parseInt(read('aw.bus.level'))||0)),map,path,limit,perfect,won,msg,drag=null;
const done=()=>Number(read('aw.bus.done'))||0;
function start(){
 clearParty();drag=null;map=maps[level];path=[map.indexOf('S')];perfect=solve(map).length-1;
 limit=perfect+[5,4,4,4,3,3,2,2,1,0][level];won=false;msg=null;
 store('aw.bus.level',level);translate()
}
const hasBook=()=>path.includes(map.indexOf('B'));
function move(i){
 if(won||paused)return;
 $('status').classList.remove('oops');
 const a=path.at(-1);
 if(!map[i]||(i!==a&&!adjacent(a,i)))msg=['Move one square at a time.','एक बार में एक खाना चलो।'];
 else if(map[i]==='#')msg=['Go around the trees.','पेड़ के बगल से जाओ।'];
 else if(map[i]==='~'&&path.length%2)msg=['Sprinkler on! Wait one turn.','पानी चल रहा है! एक चाल रुको।'];
 else if(map[i]==='X'&&!hasBook())msg=['Pick up the red notebook first.','पहले लाल कॉपी उठाओ।'];
 else if(path.length-1>=limit)msg=['Out of ink. Undo or restart.','स्याही ख़त्म। पीछे जाओ या फिर खेलो।'];
 else{
  const got=map[i]==='B'&&!hasBook();
  path.push(i);won=map[i]==='X';msg=got?['Got it! Now reach the bus.','कॉपी मिल गई! अब बस तक जाओ।']:null;
  translate();
  const left=limit-path.length+1;
  if(won){
   store('aw.bus.done',Math.max(done(),level+1));
   celebrate(level===9);pulse(cells[i].firstElementChild,'pulse')
  }else if(!left)fail(cells[i],true);
  else{
   if(got){notes([659],[988,.075,.31]);pulse($('best'),'pulse')}
   else if(a===i)notes([440,0,.13,.08,330],[330,.08,.12,.08,247]);
   else notes([305+path.length*7,0,.11,.08,205,'triangle']);
   if(left<=3)warn(left)
  }
  return;
 }
 translate();fail(cells[i]||cells[a],path.length-1>=limit)

}
for(let i=0;i<36;i++){
 const b=document.createElement('button');b.dataset.cell=i;
 b.onclick=e=>{if(e.detail===0&&i!==path.at(-1))move(i)};
 park.append(b);cells.push(b);
}
const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
line.setAttribute('viewBox','0 0 600 600');line.classList.add('route-line');line.setAttribute('aria-hidden','true');park.append(line);
park.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0||won||paused)return;
 const i=Number(e.target.closest('button')?.dataset.cell);if(!Number.isInteger(i))return;
 drag=i;park.setPointerCapture(e.pointerId);if(i!==path.at(-1))move(i);
});
park.onpointermove=e=>{
 if(drag===null||!e.isPrimary||won||paused)return;
 const i=Number(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]')?.dataset.cell);
 if(Number.isInteger(i)&&i!==drag){drag=i;if(i!==path.at(-1))move(i)}
};
park.onlostpointercapture=()=>drag=null;
function undo(){if(!won&&path.length>1){clearParty();path.pop();msg=null;sound(260);translate()}}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||won||paused)return;
 const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-6,ArrowDown:6}[e.key];
 if(step){e.preventDefault();move(path.at(-1)+step)}
 if(e.key==='z')undo();
 if(e.key==='w'&&map.includes('~'))move(path.at(-1));
});
function translate(){
 const water=map.includes('~'),wet=path.length%2===1,left=limit-path.length+1;
 $('counter').classList.toggle('urgent',left<=3&&!won);
 $('level').textContent=t('Route ','रास्ता ')+(level+1)+'/10';
 $('counter').textContent=t('Ink left · ','स्याही · ')+left+' / '+limit;
 $('best').textContent=hasBook()?t('✓ Notebook','✓ कॉपी'):t('Find the notebook','कॉपी ढूँढो');
 $('prompt').textContent=water?t('Blue means water on your next move. Wait or take a detour.','नीले खाने में अगली चाल पर पानी आएगा। रुको या दूसरा रास्ता लो।'):t('Tap or drag one square at a time. Get the red notebook, then reach the bus.','एक-एक खाना चुनो या उँगली से रास्ता बनाओ। लाल कॉपी उठाकर बस तक जाओ।');
 cells.forEach((b,i)=>{
  const kind=map[i],here=i===path.at(-1),soaked=kind==='~'&&wet;
  b.className=(path.includes(i)?'route ':'')+(here?'tip ':'')+(soaked?'wet':'');
  const [image,label]=here&&won?[bus,t('On the bus','बस मिल गई')]:here?[student,t('You','तुम')]:kind==='#'?[tree,t('Tree','पेड़')]:kind==='B'&&!hasBook()?[book,t('Notebook','कॉपी')]:kind==='X'?[bus,t('Bus','बस')]:kind==='~'?[spray(wet),wet?t('Water on','पानी चालू'):t('Water off','पानी बंद')]:['',t('Grass','घास')];
  b.innerHTML=image;b.setAttribute('aria-label',label+' '+(Math.floor(i/6)+1)+', '+(1+i%6));
 });
 line.innerHTML='<polyline points="'+path.map(i=>(i%6*100+50)+','+(Math.floor(i/6)*100+50)).join(' ')+'" stroke="#bc4930" stroke-dasharray="11 18" stroke-width="13" stroke-linecap="round" fill="none"/>';
 $('status').textContent=won?(level===9?t('All ten routes solved!','सारे रास्ते हल हो गए!'):t('On the bus!','बस मिल गई!'))+' '+(path.length-1===perfect?t('Perfect route!','सबसे छोटा रास्ता!'):t('Shortest route · ','सबसे छोटा रास्ता · ')+perfect):!left?t('Out of ink. Undo or restart.','स्याही ख़त्म। पीछे जाओ या फिर खेलो।'):msg?t(...msg):water?(wet?t('Sprinklers on next turn','अगली चाल पर पानी चालू'):t('Clear to cross next turn','अगली चाल पर रास्ता साफ़')):t('Each move costs one drop of ink.','हर चाल में एक बूँद स्याही लगती है।');
 const restart=['reset',t('Restart','फिर खेलो'),start];
 if(won)controls([restart,['next',level===9?t('Play again','शुरू से'):t('Next route →','आगे →'),()=>{level=(level+1)%10;start()}]]);
 else controls([...(level?[['previous','←',()=>{level--;start()}]]:[]),restart,...(water?[['wait',t('Wait','रुको'),()=>move(path.at(-1)),!left]]:[]),['undo',t('Undo','पीछे'),undo,path.length===1],...(level<9&&done()>level?[['skip','→',()=>{level++;start()}]]:[])]);
}
onSleep=()=>{drag=null};
boot(start);
