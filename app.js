/* ═══════════════════════════════════════════════════════
   DFAMin — Application Logic (light mode rebuild)
   ═══════════════════════════════════════════════════════ */

// ─── PALETTE (light mode) ───────────────────────────────
const PAL = {
  stroke: ['#5b52e8','#0a8c6e','#b8620a','#c43b3b','#2a7a40','#7c74f5','#0a6e8c','#8c0a6e'],
  fill:   ['rgba(91,82,232,0.1)','rgba(10,140,110,0.09)','rgba(184,98,10,0.09)','rgba(196,59,59,0.1)','rgba(42,122,64,0.09)','rgba(124,116,245,0.09)','rgba(10,110,140,0.08)','rgba(140,10,110,0.08)'],
  text:   ['#4038c2','#076b54','#8c4a06','#9e2e2e','#1f5d2e','#5651b8','#085c7a','#5c0645'],
};

// ─── EXAMPLES ──────────────────────────────────────────
const EXAMPLES = [
  { states:'q0,q1,q2,q3,q4', alpha:'a,b', start:'q0', finals:'q3,q4',
    trans:`q0,a,q1\nq0,b,q2\nq1,a,q3\nq1,b,q2\nq2,a,q1\nq2,b,q4\nq3,a,q3\nq3,b,q2\nq4,a,q1\nq4,b,q4` },
  { states:'q0,q1,q2,q3', alpha:'0,1', start:'q0', finals:'q1,q3',
    trans:`q0,0,q1\nq0,1,q2\nq1,0,q1\nq1,1,q3\nq2,0,q1\nq2,1,q3\nq3,0,q1\nq3,1,q3` },
  { states:'q0,q1,q2', alpha:'a,b', start:'q0', finals:'q2',
    trans:`q0,a,q1\nq0,b,q0\nq1,a,q2\nq1,b,q0\nq2,a,q2\nq2,b,q2` },
  { states:'a,b,c,d,e,f', alpha:'0,1', start:'a', finals:'c,d,e',
    trans:`a,0,b\na,1,c\nb,0,a\nb,1,d\nc,0,e\nc,1,f\nd,0,e\nd,1,f\ne,0,e\ne,1,f\nf,0,f\nf,1,f` },
  { states:'q0,q1', alpha:'a,b', start:'q0', finals:'q0',
    trans:`q0,a,q1\nq0,b,q1\nq1,a,q0\nq1,b,q0` }
];

// ─── APP STATE ─────────────────────────────────────────
let APP = { dfa:null, steps:[], currentStep:0, playTimer:null, playSpeed:1800, minDFA:null };

// ─── HELPERS ───────────────────────────────────────────
const $ = id => document.getElementById(id);
function show(id) { $(id).style.display='block'; }
function hide(id) { $(id).style.display='none'; }
function debounce(fn,ms){ let t; return function(...a){clearTimeout(t);t=setTimeout(()=>fn(...a),ms);} }

// ─── TAB SWITCHING ─────────────────────────────────────
function switchTab(name, btn) {
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
  if (btn) btn.classList.add('active');
  else document.querySelector(`[data-tab="${name}"]`)?.classList.add('active');
  const panel = $(`tab-${name}`);
  if (panel) panel.classList.add('active');
  if (name === 'visualizer' && APP.steps.length) setTimeout(renderCurrentStep, 30);
}

// ─── EXAMPLES ──────────────────────────────────────────
function loadExample(i) {
  const e = EXAMPLES[i];
  $('inp-states').value = e.states;
  $('inp-alpha').value  = e.alpha;
  $('inp-start').value  = e.start;
  $('inp-finals').value = e.finals;
  $('inp-trans').value  = e.trans;
  hide('input-error');
  setTimeout(previewDFA, 50);
}

// ─── PARSE DFA ─────────────────────────────────────────
function parseDFA() {
  const states = $('inp-states').value.split(',').map(s=>s.trim()).filter(Boolean);
  const alpha  = $('inp-alpha').value.split(',').map(s=>s.trim()).filter(Boolean);
  const start  = $('inp-start').value.trim();
  const finals = $('inp-finals').value.split(',').map(s=>s.trim()).filter(Boolean);
  const lines  = $('inp-trans').value.trim().split('\n').filter(Boolean);

  if (!states.length) return {err:'States list is empty.'};
  if (!alpha.length)  return {err:'Alphabet is empty.'};
  if (!start)         return {err:'Start state is required.'};
  if (!states.includes(start)) return {err:`Start state "${start}" not in states.`};
  for (const f of finals) if (!states.includes(f)) return {err:`Final state "${f}" not in states.`};

  const trans = {};
  for (const s of states) { trans[s]={}; for (const a of alpha) trans[s][a]=null; }
  for (const line of lines) {
    const p = line.split(',').map(s=>s.trim());
    if (p.length!==3) return {err:`Bad transition: "${line}". Format: from,symbol,to`};
    const [fr,sym,to]=p;
    if (!states.includes(fr)) return {err:`Unknown state "${fr}".`};
    if (!alpha.includes(sym)) return {err:`Unknown symbol "${sym}".`};
    if (!states.includes(to)) return {err:`Unknown state "${to}".`};
    trans[fr][sym]=to;
  }
  return {states,alpha,start,finals,trans};
}

// ─── REACHABILITY ──────────────────────────────────────
function getReachable(dfa) {
  const vis=new Set([dfa.start]), q=[dfa.start];
  while(q.length){const s=q.shift();for(const a of dfa.alpha){const t=dfa.trans[s][a];if(t&&!vis.has(t)){vis.add(t);q.push(t);}}}
  return dfa.states.filter(s=>vis.has(s));
}

// ─── BUILD STEPS ───────────────────────────────────────
function buildSteps(dfa, reachable) {
  const steps=[], finals=new Set(dfa.finals), rs=new Set(reachable);
  const unreachable=dfa.states.filter(s=>!rs.has(s));

  steps.push({
    type:'start', partition:null,
    title:'DFA loaded',
    what:`${dfa.states.length} total states. ${reachable.length} reachable from "${dfa.start}".${unreachable.length?` Unreachable: [${unreachable.join(', ')}] discarded.`:' All states reachable.'}`,
    why: 'Unreachable states never affect the language — eliminated first.',
    how: `Reachable: {${reachable.join(', ')}}\nUnreachable: {${unreachable.join(', ')||'∅'}}`,
    split:null,
  });

  let P=[reachable.filter(s=>finals.has(s)),reachable.filter(s=>!finals.has(s))].filter(g=>g.length>0);
  steps.push({
    type:'initial', partition:P.map(g=>[...g]),
    title:'Initial partition: accept vs reject',
    what:`G0={${P[0]?.join(', ')||'∅'}} (accept)\nG1={${P[1]?.join(', ')||'∅'}} (reject)`,
    why: 'Accept and reject states are trivially distinguishable by the empty string ε.',
    how: `Final → G0 | Non-final → G1 | ${P.length} groups`,
    split:null,
  });

  let changed=true, iter=0;
  while(changed){
    changed=false; iter++;
    const newP=[]; let splitInfo=null;
    for(const group of P){
      if(group.length<=1){newP.push(group);continue;}
      let done=false;
      for(const sym of dfa.alpha){
        const sig={};
        for(const s of group){const t=dfa.trans[s][sym];const gi=t?P.findIndex(g=>g.includes(t)):-1;const k=gi<0?'dead':gi;if(!sig[k])sig[k]=[];sig[k].push(s);}
        const subs=Object.values(sig);
        if(subs.length>1){subs.forEach(sg=>newP.push(sg));done=true;changed=true;splitInfo={group:[...group],sym,subgroups:subs.map(sg=>[...sg])};break;}
      }
      if(!done) newP.push(group);
    }
    P=newP;
    steps.push({
      type:splitInfo?'split':'stable',
      partition:P.map(g=>[...g]),
      title:splitInfo?`Iter ${iter}: {${splitInfo.group.join(',')}} split on '${splitInfo.sym}'`:`Iter ${iter}: stable — no splits`,
      what:splitInfo?`{${splitInfo.group.join(', ')}} → ${splitInfo.subgroups.length} subgroups on '${splitInfo.sym}':\n${splitInfo.subgroups.map((sg,i)=>`  Sub${i}: {${sg.join(', ')}}`).join('\n')}`:`No splits. All groups internally consistent.`,
      why:splitInfo?`States {${splitInfo.group.join(',')}} go to different groups on '${splitInfo.sym}' → distinguishable.`:`Fixed point reached. All pairs in same group are indistinguishable.`,
      how:splitInfo?`'${splitInfo.sym}': ${splitInfo.subgroups.map((sg,i)=>`{${sg.join(',')}}→G${P.findIndex(g=>g.some(s=>sg.includes(s)))}`).join(' | ')}`:`${P.length} groups:\n${P.map((g,i)=>`G${i}:{${g.join(',')}}`).join(' | ')}`,
      split:splitInfo,
    });
    if(!changed) break;
  }

  const minDFA=buildMinDFA(dfa,P,finals);
  steps.push({
    type:'result', partition:P.map(g=>[...g]),
    title:`Done — ${P.length} state${P.length!==1?'s':''}`,
    what:`${P.length} groups → ${P.length} states.\n${P.map((g,i)=>`M${i}←{${g.join(',')}}${g.some(s=>finals.has(s))?'★':''}`).join(' | ')}`,
    why:`Fixed point guarantee: no smaller DFA accepts the same language (Myhill-Nerode).`,
    how:`${reachable.length} → ${P.length} states (${Math.round((1-P.length/reachable.length)*100)}% reduction)`,
    split:null, minDFA,
  });
  return {steps,minDFA};
}

function buildMinDFA(dfa,partition,finals){
  const names=partition.map((_,i)=>`M${i}`);
  const findG=s=>partition.findIndex(g=>g.includes(s));
  const start=names[findG(dfa.start)];
  const minFinals=[...new Set(partition.flatMap((g,i)=>g.some(s=>finals.has(s))?[names[i]]:[]))];
  const trans={};
  for(let i=0;i<partition.length;i++){
    const rep=partition[i][0]; trans[names[i]]={};
    for(const a of dfa.alpha){const t=dfa.trans[rep][a];const gi=findG(t);trans[names[i]][a]=gi>=0?names[gi]:null;}
  }
  return {states:names,alpha:dfa.alpha,start,finals:minFinals,trans,groups:partition,
    map:Object.fromEntries(partition.flatMap((g,i)=>g.map(s=>[s,names[i]])))};
}

// ─── RUN ───────────────────────────────────────────────
function runMinimization(){
  const r=parseDFA();
  if(r.err){const el=$('input-error');el.textContent=r.err;el.style.display='block';return;}
  $('input-error').style.display='none';
  APP.dfa=r; APP.dfa.reachable=getReachable(APP.dfa);
  const built=buildSteps(APP.dfa,APP.dfa.reachable);
  APP.steps=built.steps; APP.minDFA=built.minDFA; APP.currentStep=0;
  previewDFA();
  renderTableFill();
  renderResultBox();
  hide('viz-empty'); $('viz-loaded').style.display='flex';
  hide('tf-empty');  $('tf-loaded').style.display='block';
  switchTab('visualizer', document.querySelector('[data-tab="visualizer"]'));
  resetViz();
}

// ─── PREVIEW ───────────────────────────────────────────
function previewDFA(){
  const r=parseDFA(); if(r.err) return;
  const c=$('preview-canvas');
  hide('preview-overlay');
  const reachable=getReachable(r);
  const P=[reachable.filter(s=>new Set(r.finals).has(s)),reachable.filter(s=>!new Set(r.finals).has(s))].filter(g=>g.length>0);
  c.width=c.parentElement.offsetWidth||360; c.height=c.width*0.93;
  drawGraph(c,reachable,r.alpha,r.trans,r.start,r.finals,P,null);
}
['inp-states','inp-alpha','inp-start','inp-finals','inp-trans'].forEach(id=>{
  $(id)?.addEventListener('input',debounce(previewDFA,400));
});

// ─── VIZ CONTROLS ──────────────────────────────────────
function resetViz(){ APP.currentStep=0; stopPlay(); renderCurrentStep(); }
function stepForward(){ if(APP.currentStep<APP.steps.length-1){APP.currentStep++;renderCurrentStep();} }
function stepBack(){ if(APP.currentStep>0){APP.currentStep--;renderCurrentStep();} }
function stopPlay(){ if(APP.playTimer){clearInterval(APP.playTimer);APP.playTimer=null;} $('pb-play').textContent='▶ Play'; }
function togglePlay(){
  if(APP.playTimer){stopPlay();return;}
  $('pb-play').textContent='⏸ Pause';
  APP.playTimer=setInterval(()=>{
    if(APP.currentStep>=APP.steps.length-1){stopPlay();return;}
    APP.currentStep++; renderCurrentStep();
  },APP.playSpeed);
}
function updateSpeed(v){ APP.playSpeed=3500-Number(v); }

// ─── RENDER CURRENT STEP ───────────────────────────────
function renderCurrentStep(){
  if(!APP.steps.length) return;
  const s=APP.steps[APP.currentStep], total=APP.steps.length;
  $('step-info').textContent=`Step ${APP.currentStep+1} / ${total}`;
  $('progress-fill').style.width=((APP.currentStep+1)/total*100)+'%';
  $('pb-prev').disabled=APP.currentStep===0;
  $('pb-next').disabled=APP.currentStep===total-1;

  $('exp-what').textContent=s.what;
  $('exp-why').textContent=s.why;
  $('exp-how').textContent=s.how;

  // Partition pills
  const pills=s.partition||[];
  $('partition-pills').innerHTML=pills.map((g,i)=>{
    const isSplit=s.split&&s.split.group&&s.split.group.join(',')===g.join(',');
    return `<span class="part-pill pp${i%6}">{${g.join(',')}}${isSplit?'<span class="split-marker">split</span>':''}</span>`;
  }).join('');

  // Draw graphs
  const co=$('canvas-orig'), cm=$('canvas-min');
  const bw=co.parentElement.clientWidth||280, bh=co.parentElement.clientHeight-28||220;
  co.width=bw; co.height=bh;
  cm.width=bw; cm.height=bh;
  if(s.partition) drawGraph(co,APP.dfa.reachable,APP.dfa.alpha,APP.dfa.trans,APP.dfa.start,APP.dfa.finals,s.partition,s.split);
  else drawGraph(co,APP.dfa.reachable,APP.dfa.alpha,APP.dfa.trans,APP.dfa.start,APP.dfa.finals,null,null);

  const md=s.minDFA||APP.minDFA;
  if(md){
    $('min-lbl').textContent=s.type==='result'?'Minimal DFA ✓':'Minimized DFA';
    const pMin=md.states.map(s=>[s]);
    drawGraph(cm,md.states,md.alpha,md.trans,md.start,md.finals,pMin,null);
  }

  // Transition table for current step
  renderTransTable(s);
}

// ─── TRANSITION TABLE ──────────────────────────────────
function renderTransTable(step){
  const dfa=APP.dfa; if(!dfa) return;
  const states=dfa.reachable, alpha=dfa.alpha;
  const partition=step.partition||null;
  const findG=s=>partition?partition.findIndex(g=>g.includes(s)):-1;
  const splitStates=new Set(step.split?.group||[]);

  let h=`<table class="ttbl"><thead><tr><th>State</th>`;
  alpha.forEach(a=>{h+=`<th>'${a}'</th>`;});
  h+=`</tr></thead><tbody>`;
  for(const s of states){
    const gi=findG(s);
    const rowClass=splitStates.has(s)?'row-highlight':'';
    h+=`<tr class="${rowClass}"><td>`;
    if(s===dfa.start) h+=`<span class="t-start-badge">→</span> `;
    if(dfa.finals.includes(s)) h+=`<span class="t-accept-badge">★</span> `;
    h+=`<span style="font-family:'Space Mono',monospace;font-size:15px">${s}</span>`;
    if(gi>=0) h+=` <span style="font-size:13px;color:var(--text3);font-family:'Space Mono',monospace">(G${gi})</span>`;
    h+=`</td>`;
    for(const a of alpha){
      const t=dfa.trans[s][a];
      const tgi=t?findG(t):-1;
      const isCrit=splitStates.has(s)&&step.split?.sym===a;
      h+=`<td class="${isCrit?'cell-highlight':''}">${t||'—'}${tgi>=0?`<span style="font-size:12px;color:var(--text3);font-family:'Space Mono',monospace"> G${tgi}</span>`:''}`;
      h+=`</td>`;
    }
    h+=`</tr>`;
  }
  h+=`</tbody></table>`;
  $('trans-table-wrap').innerHTML=h;
  $('trans-badge').textContent=`Step ${APP.currentStep+1}`;
}

// ─── RESULT BOX ────────────────────────────────────────
function renderResultBox(){
  const md=APP.minDFA; if(!md) return;
  const orig=APP.dfa.reachable.length, min=md.states.length;
  const red=orig>0?Math.round((1-min/orig)*100):0;

  let h=`<div class="res-stat-row">
    <div class="res-stat"><div class="res-stat-val">${orig}</div><div class="res-stat-lbl">Original</div></div>
    <div class="res-stat"><div class="res-stat-val" style="color:var(--teal)">${min}</div><div class="res-stat-lbl">Minimal</div></div>
    <div class="res-stat"><div class="res-stat-val" style="color:var(--amber)">${red}%</div><div class="res-stat-lbl">Reduction</div></div>
  </div>`;

  h+=`<div class="res-formal">
    <span class="rk">Q</span>=<span class="rv">{${md.states.join(',')}}</span><br>
    <span class="rk">q₀</span>=<span class="rv">${md.start}</span><br>
    <span class="rk">F</span>=<span class="rv">{${md.finals.join(',')}}</span>
  </div>`;

  const lastStep=APP.steps[APP.steps.length-1];
  const merged=lastStep.partition.filter(g=>g.length>1);
  if(merged.length>0){
    h+=`<div class="merge-list">`;
    merged.forEach((g,_)=>{
      const idx=lastStep.partition.indexOf(g);
      h+=`<div class="merge-row"><span class="merge-from">{${g.join('≡')}}</span><span class="merge-arrow">→</span><span class="merge-to">M${idx}</span><span class="merge-badge">${g.length} merged</span></div>`;
    });
    h+=`</div>`;
  } else {
    h+=`<div style="font-size:11px;color:var(--teal);margin-top:8px">Already minimal — no merges needed.</div>`;
  }
  $('result-box').innerHTML=h;
}

// ─── TABLE-FILLING ─────────────────────────────────────
function renderTableFill(){
  const dfa=APP.dfa; if(!dfa) return;
  const states=dfa.reachable, finals=new Set(dfa.finals), n=states.length;
  const key=(i,j)=>i<j?`${i}-${j}`:`${j}-${i}`;
  const marked=new Set(), reasons={}, tfSteps=[];

  const initPairs=[];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++)
    if(finals.has(states[i])!==finals.has(states[j])){marked.add(key(i,j));reasons[key(i,j)]=`One accept, one reject — distinguished by ε`;initPairs.push(`(${states[i]},${states[j]})`);}
  if(initPairs.length) tfSteps.push({title:'Step 1: Mark accept vs reject pairs',body:`${initPairs.join(', ')}`});

  let changed=true,prop=0;
  while(changed){
    changed=false; prop++;
    const newPairs=[];
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){
      if(marked.has(key(i,j))) continue;
      for(const sym of dfa.alpha){
        const ti=dfa.trans[states[i]][sym],tj=dfa.trans[states[j]][sym];
        if(!ti||!tj) continue;
        const ii=states.indexOf(ti),jj=states.indexOf(tj);
        if(ii!==jj&&ii>=0&&jj>=0&&marked.has(key(ii,jj))){
          marked.add(key(i,j));reasons[key(i,j)]=`δ(${states[i]},'${sym}')=${ti}, δ(${states[j]},'${sym}')=${tj} — pair (${ti},${tj}) marked`;
          newPairs.push(`(${states[i]},${states[j]})`); changed=true; break;
        }
      }
    }
    if(newPairs.length) tfSteps.push({title:`Propagation ${prop}`,body:newPairs.join(', ')});
  }

  const equivPairs=[];
  for(let i=0;i<n;i++) for(let j=i+1;j<n;j++) if(!marked.has(key(i,j))) equivPairs.push({p:states[i],q:states[j]});

  // Render table
  let th=`<table class="tf-tbl"><thead><tr><th></th>`;
  states.forEach(s=>{th+=`<th>${s}</th>`;});
  th+=`</tr></thead><tbody>`;
  for(let i=0;i<n;i++){
    th+=`<tr><th>${states[i]}</th>`;
    for(let j=0;j<n;j++){
      if(i===j){th+=`<td class="tfd-self">—</td>`;}
      else if(marked.has(key(i,j))){th+=`<td class="tfd-dist">✗</td>`;}
      else{th+=`<td class="tfd-equiv">≡</td>`;}
    }
    th+=`</tr>`;
  }
  th+=`</tbody></table>`;
  $('tf-table-wrap').innerHTML=th;

  // Steps
  $('tf-steps').innerHTML=tfSteps.map(s=>`<div class="tf-step-card"><div class="tf-step-title">${s.title}</div><div class="tf-step-body">${s.body}</div></div>`).join('');

  // Equiv pairs
  if(equivPairs.length){
    $('tf-equiv-pairs').innerHTML=`<div class="equiv-pair-list">`+equivPairs.map(e=>`<span class="equiv-pair">(${e.p},${e.q})</span>`).join('')+`</div>`;
  } else {
    $('tf-equiv-pairs').innerHTML=`<div style="font-size:12px;color:var(--teal);margin-top:8px">No equivalent pairs — already minimal!</div>`;
  }
}

// ─── GRAPH DRAWING ─────────────────────────────────────
function drawGraph(canvas, states, alpha, trans, start, finals, partition, splitInfo){
  const ctx=canvas.getContext('2d');
  const W=canvas.width, H=canvas.height;
  ctx.clearRect(0,0,W,H);
  if(!states||!states.length){
    ctx.fillStyle='#bbb'; ctx.font='12px DM Sans,sans-serif'; ctx.textAlign='center';
    ctx.fillText('No states',W/2,H/2); return;
  }
  const n=states.length, cx=W/2, cy=H/2;
  const R=Math.min(W,H)*0.34;
  const NR=Math.max(13,Math.min(20,160/n));
  const pos={};
  if(n===1) pos[states[0]]={x:cx,y:cy};
  else states.forEach((s,i)=>{const a=(i/n)*2*Math.PI-Math.PI/2;pos[s]={x:cx+R*Math.cos(a),y:cy+R*Math.sin(a)};});

  const fG=s=>partition?partition.findIndex(g=>g.includes(s)):0;
  const drawn=new Map();

  // Collect all symbols per directed pair
  const pairSymbols={};
  for(const s of states) for(const a of alpha){
    const t=trans[s][a]; if(!t||!pos[t]) continue;
    const ek=`${s}__${t}`;
    if(!pairSymbols[ek]) pairSymbols[ek]=[];
    pairSymbols[ek].push(a);
  }

  // Store label positions for drawing after edges+nodes
  const labelsToDraw=[];

  // Draw edges — one arc per directed pair
  for(const ek of Object.keys(pairSymbols)){
    const parts=ek.split('__'), s=parts[0], t=parts[1];
    if(!pos[s]||!pos[t]) continue;
    const label=pairSymbols[ek].join(',');
    const rk=`${t}__${s}`;
    const isBidi=!!pairSymbols[rk];
    const side=drawn.has(rk)?-1:1;

    ctx.save(); ctx.strokeStyle='rgba(0,0,0,0.16)'; ctx.lineWidth=1.4;

    if(s===t){
      const lx=pos[s].x, ly=pos[s].y-NR-4;
      ctx.beginPath(); ctx.arc(lx,ly-12,13,0,2*Math.PI); ctx.stroke();
      drawHead(ctx,lx+6,ly-1,pos[s].x+NR*0.55,pos[s].y-NR*0.72,'rgba(0,0,0,0.28)');
      labelsToDraw.push({x:lx, y:ly-30, text:label});
    } else {
      const sp=pos[s], tp=pos[t];
      const dx=tp.x-sp.x, dy=tp.y-sp.y;
      const dist=Math.sqrt(dx*dx+dy*dy);
      const ux=dx/dist, uy=dy/dist;
      const nx=-uy, ny=ux;

      if(isBidi){
        const sideOff=NR*0.55;
        const CURV=dist*0.26;

        const x1=sp.x+ux*NR + nx*sideOff*side;
        const y1=sp.y+uy*NR + ny*sideOff*side;
        const x2=tp.x-ux*NR - nx*sideOff*side;
        const y2=tp.y-uy*NR - ny*sideOff*side;

        const mx=(x1+x2)/2, my=(y1+y2)/2;
        const cpx=mx + nx*CURV*side;
        const cpy=my + ny*CURV*side;

        ctx.beginPath(); ctx.moveTo(x1,y1);
        ctx.quadraticCurveTo(cpx,cpy,x2,y2);
        ctx.stroke();

        const tParam=0.88;
        const tax=(1-tParam)*cpx+tParam*x2 - ((1-tParam)*x1+tParam*cpx);
        const tay=(1-tParam)*cpy+tParam*y2 - ((1-tParam)*y1+tParam*cpy);
        const tlen=Math.sqrt(tax*tax+tay*tay)||1;
        drawHead(ctx, x2-tax/tlen*6, y2-tay/tlen*6, x2, y2, 'rgba(0,0,0,0.28)');

        // Label at 40% along curve, pushed outward
        const tp2=0.4;
        const lbx=(1-tp2)*(1-tp2)*x1+2*(1-tp2)*tp2*cpx+tp2*tp2*x2;
        const lby=(1-tp2)*(1-tp2)*y1+2*(1-tp2)*tp2*cpy+tp2*tp2*y2;
        labelsToDraw.push({x: lbx + nx*16*side, y: lby + ny*16*side, text: label});
      } else {
        const x1=sp.x+ux*NR, y1=sp.y+uy*NR;
        const x2=tp.x-ux*(NR+5), y2=tp.y-uy*(NR+5);
        ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
        drawHead(ctx, x2-ux*5, y2-uy*5, x2, y2, 'rgba(0,0,0,0.28)');
        const mx=(x1+x2)/2, my=(y1+y2)/2;
        // Perpendicular offset — always push label to the left of travel direction
        labelsToDraw.push({x: mx+nx*16, y: my+ny*16, text: label});
      }
    }
    ctx.restore();
    drawn.set(ek,true);
  }

  // Start arrow
  const sp=pos[start];
  if(sp){
    ctx.save(); ctx.strokeStyle='#0a8c6e'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(sp.x-NR-16,sp.y); ctx.lineTo(sp.x-NR-2,sp.y); ctx.stroke();
    drawHead(ctx,sp.x-NR-4,sp.y,sp.x-NR,sp.y,'#0a8c6e'); ctx.restore();
  }

  // Nodes
  for(const s of states){
    const{x,y}=pos[s];
    const gi=fG(s);
    const col=PAL.stroke[gi%PAL.stroke.length];
    const fillC=PAL.fill[gi%PAL.fill.length];
    const textC=PAL.text[gi%PAL.text.length];
    const isFinal=finals.includes(s);
    const isSplit=splitInfo&&splitInfo.group&&splitInfo.group.includes(s);
    ctx.save();
    if(isSplit){ctx.shadowColor='#c43b3b';ctx.shadowBlur=10;}
    ctx.beginPath(); ctx.arc(x,y,NR,0,2*Math.PI);
    ctx.fillStyle=fillC; ctx.fill();
    ctx.strokeStyle=col; ctx.lineWidth=isSplit?2.5:1.8; ctx.stroke();
    ctx.shadowBlur=0;
    if(isFinal){ctx.beginPath();ctx.arc(x,y,NR-4,0,2*Math.PI);ctx.strokeStyle=col;ctx.lineWidth=1;ctx.stroke();}
    ctx.fillStyle=textC; ctx.font=`600 ${Math.max(9,NR*0.58)}px DM Sans,sans-serif`;
    ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.fillText(s,x,y); ctx.restore();
  }

  // Draw all edge labels last — always on top, with white pill background
  const fontSize=Math.max(10,NR*0.58);
  ctx.font=`bold ${fontSize}px Space Mono,monospace`;
  ctx.textAlign='center'; ctx.textBaseline='middle';
  for(const lb of labelsToDraw){
    const tw=ctx.measureText(lb.text).width;
    const pad=4, rh=fontSize+5;
    ctx.fillStyle='rgba(255,255,255,0.9)';
    ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(lb.x-tw/2-pad, lb.y-rh/2, tw+pad*2, rh, 4);
    else ctx.rect(lb.x-tw/2-pad, lb.y-rh/2, tw+pad*2, rh);
    ctx.fill();
    ctx.fillStyle='#1a1a2e';
    ctx.fillText(lb.text, lb.x, lb.y);
  }
}
function drawHead(ctx,x1,y1,x2,y2,color){
  const a=Math.atan2(y2-y1,x2-x1),l=7,sp=0.38;
  ctx.save(); ctx.fillStyle=color;
  ctx.beginPath(); ctx.moveTo(x2,y2);
  ctx.lineTo(x2-l*Math.cos(a-sp),y2-l*Math.sin(a-sp));
  ctx.lineTo(x2-l*Math.cos(a+sp),y2-l*Math.sin(a+sp));
  ctx.closePath(); ctx.fill(); ctx.restore();
}

// ─── RESIZE ────────────────────────────────────────────
window.addEventListener('resize',debounce(()=>{if(APP.steps.length)renderCurrentStep();},200));

// ─── INIT ──────────────────────────────────────────────
window.addEventListener('DOMContentLoaded',()=>{ loadExample(0); previewDFA(); });
