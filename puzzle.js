'use strict';

// Coordinates use brick centers as integer grid points. Stars sit on half-steps.
const Puzzle = (() => {
  const targets = [
    10, 9, 11, 12, 13, 14,
    12, 15, 16, 17, 18, 20,
    19, 21, 22, 23, 24, 25,
    26, 28, 30, 32, 40, 50
  ];
  const x = i => i % 4;
  const y = i => Math.floor(i / 4);
  const cells = Array.from({length:16}, (_,i) => i);
  const point = (a,b,t=.5) => [x(a)+(x(b)-x(a))*t,y(a)+(y(b)-y(a))*t];
  function hits(a,b,[sx,sy]) {
    const dx=x(b)-x(a), dy=y(b)-y(a), u=sx-x(a), v=sy-y(a);
    const dot=dx*u+dy*v;
    return dx*v===dy*u && dot>0 && dot<dx*dx+dy*dy;
  }
  function seeded(n) {
    return () => {
      n = (Math.imul(n,1664525)+1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function shuffle(items,rng) {
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(rng()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const edges={near:[],slant:[],far:[],long:[]};
  for(const i of cells) for(let j=i+1;j<16;j++){
    const dx=Math.abs(x(i)-x(j)),dy=Math.abs(y(i)-y(j));
    if(dx+dy===1) edges.near.push([i,j]);
    if(dx===1&&dy===1) edges.slant.push([i,j]);
    if(Math.max(dx,dy)===3 && (dx===dy || dx*dy===0)) edges.long.push([i,j]);
    if(dx+dy>2 && (dx%2 || dy%2)) edges.far.push([i,j]);
  }
  // Pick disjoint edges first. Even if a player chooses different complements,
  // all unremoved numbers still have partners. A perfect route always exists.
  function layout(chapter,rng) {
    const patterns=[
      ['near','near','near'],['slant','slant','near'],
      ['far','long','slant'],['double','far']
    ];
    const pairs=[], stars=[];
    for(const kind of patterns[chapter]){
      const options=shuffle(edges[kind==='double'?'long':kind],rng);
      for(const [a,b] of options){
        if(pairs.some(p=>p.includes(a)||p.includes(b))) continue;
        const st=kind==='double'?[point(a,b,1/6),point(a,b,5/6)]:[point(a,b)];
        if(st.some(([u,v])=>stars.some(([s,t])=>Math.hypot(u-s,v-t)<.95)))continue;
        pairs.push([a,b]); stars.push(...st); break;
      }
    }
    if(stars.length!==3)return null;
    const rest=shuffle(cells.filter(i=>!pairs.some(p=>p.includes(i))),rng);
    while(rest.length)pairs.push([rest.pop(),rest.pop()]);
    return {pairs,stars};
  }
  const symbols={add:'+',sub:'−',mul:'×',div:'÷'};
  const tracks=[...Object.keys(symbols),'mix'];
  const courses={
    sub:[3,4,2,5,6,7,8,9,11,13,12,15,16,19,17,21,25,27,31,34,38,43,47,53],
    mul:[12,18,16,20,24,30,28,32,36,40,42,48,45,54,50,56,60,64,63,70,72,84,90,96],
    div:[2,3,4,2,5,3,6,4,7,5,8,6,9,7,10,8,11,9,12,11,13,14,15,16]
  };
  function operands(op,a,b){
    return (op==='sub'||op==='div')&&a<b?[b,a]:[a,b];
  }
  function evaluate(op,a,b){
    switch(op){
      case 'add':return a+b;
      case 'sub':return Math.abs(a-b);
      case 'mul':return a*b;
      case 'div':return Math.max(a,b)/Math.min(a,b);
    }
  }
  function optionsFor(op,target,stage,rng){
    const list=[];
    if(op==='mul'){
      for(let n=1;n*n<=target;n++)if(target%n===0)list.push([n,target/n]);
      return list;
    }
    // For differences and ratios, e.g. 2,4,8,16, matching the middle two
    // can strand the ends. Exclude all cross-pair matches by construction.
    const size=Math.min(99,12+stage*4);
    const max=op==='sub'?Math.min(99-target,size):Math.min(Math.floor(99/target),6+stage);
    const lows=shuffle(Array.from({length:max},(_,i)=>i+1),rng);
    for(const a of lows){
      const b=op==='sub'?a+target:a*target;
      if(list.some(pair=>pair.some(v=>v===a||v===b||evaluate(op,v,a)===target||evaluate(op,v,b)===target)))continue;
      list.push([a,b]);
      if(list.length===8)break;
    }
    return list;
  }
  function create(mode,level,rng=Math.random,track='add',seed=0) {
    const trail=mode==='trail';
    const mixed=track==='mix';
    const order=trail?['mul','sub','div','add']:shuffle(Object.keys(symbols),seeded(seed));
    const op=mixed?order[(level-1)%4]:track;
    const stage=mixed?Math.min(24,12+Math.ceil(level/2)):Math.min(24,level);
    if(trail)rng=seeded(7981+level*761+tracks.indexOf(track)*15619);
    const target=op!=='add'?courses[op][stage-1]:mixed?24+2*level%63:
      trail?targets[level-1]:[10,12,15,18,20][level-1]||Math.min(99,level+15);
    const chapter=trail?Math.floor((level-1)/6):Math.min(3,level-1);
    let plan;
    for(let i=0;i<16&&!plan;i++) plan=layout(chapter,rng);
    // The fallback protects the board even if a test supplies a constant RNG.
    let {pairs,stars}=plan||layout(0,seeded(42));
    if(trail&&level===1&&track==='add'){
      pairs=[[0,1],[6,10],[13,14],[2,8],[3,12],[4,15],[5,9],[7,11]];
      stars=pairs.slice(0,3).map(([a,b])=>point(a,b));
    }
    const values=[], options=op==='add'
      ?Array.from({length:Math.floor(target/2)},(_,i)=>[i+1,target-i-1])
      :optionsFor(op,target,stage,rng);
    const used=[];
    let pool=shuffle(options,rng);
    // In later chapters a starred number has a second possible partner.
    // A player must think about the geometry to collect all three stars.
    for(const [k,[a,b]] of pairs.entries()){
      if(!pool.length)pool=shuffle(options,rng);
      const decoy=chapter===3?2:3;
      const copy=trail&&level>3&&k>=decoy&&k<decoy*2;
      const [u,v]=copy?used[k-decoy]:pool.pop();
      const pair=copy&&op==='add'?[values[pairs[k-decoy][0]],target-values[pairs[k-decoy][0]]]:[u,v];
      used.push(pair);
      [values[a],values[b]]=rng()<.5?pair:[pair[1],pair[0]];
    }
    if(trail && level===1 && track==='add')values.splice(0,16,7,3,1,6,8,5,4,2,9,5,6,8,4,9,1,2);
    return {target,values,stars,op};
  }
  return {create,targets,hits,x,y,seeded,tracks,symbols,evaluate,operands};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=Puzzle;
