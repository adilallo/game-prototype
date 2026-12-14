const $=id=>document.getElementById(id);
const reference=101;
let version=reference, path=[], partial=[], limits=[];
for(const [id,choice] of Object.entries(keyRules)){
  const selected=choice===defaultKeyRule;
  $('keyRule').add(new Option(choice.name+(selected?' · default':''),id,selected,selected));
}
let rule=keyRules[$('keyRule').value];
const examples={
  glitchGhost:[[2],[2,0,2],[3,2,1],[1,1,1,1],[3,1,0],[3,1,1]],
  maskGhost:[[0],[2,1],[1,0],[2],[2,1,1],[0,2,1]],
  ghost:[[0],[3,1],[1,1]],
  convergence:[[0],[1,2]],
  mixed:[[0],[1,2],[3,2],[0,1,2,3],[0,3,1],[0,3,0],[0,3]],
  switch:[[1],[2,3,1],[3,2,1,3],[0,1,3],[2,0,3,3]],
  yourPath:[[0],[3,3],[2,0],[2,1,3],[1,3,3]]
};
function draw(){
  const svg=$('lines');
  if(!svg?.clientWidth)return;
  const frame=$('flow').getBoundingClientRect(),edges=[];
  function connect(from,to,on){
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const x=a.right-frame.left,y=a.top+a.height/2-frame.top;
    const end=b.left-frame.left,dest=b.top+b.height/2-frame.top,mid=(x+end)/2;
    edges.push(`<path class="wire${on?' on':''}" d="M${x} ${y} C${mid} ${y},${mid} ${dest},${end} ${dest}"/>`);
  }
  const steps=[...$('flow').querySelectorAll('.stack')];
  // Only draw the path from the chosen parent once a column is expanded.
  for(let i=0;i<steps.length-1;i++){
    const current=steps[i],next=steps[i+1];
    const picked=current.querySelector('[aria-pressed=true]');
    for(const a of (picked?[picked]:current.children))for(const b of next.children)
      connect(a,b,!!picked || b.getAttribute('aria-pressed')==='true');
  }
  svg.innerHTML=edges.join('');
}
const col=(label,body)=>`<section><div class="label">${label}</div><div class="stack">${body}</div></section>`;
const box=(heading,note)=>`<div class="box"><strong>${heading}</strong><small>${note}</small></div>`;
const names=ids=>ids.map(k=>tracks[k]).join(' → ');
function choices(state,plan,level){
  const prefix=partial.slice(0,level);
  return options(plan,prefix).map(t=>{
    const name=tracks[t],selected=partial[level]===t;
    const pending=[...prefix,t],following=options(plan,pending);
    const from=recall(state,plan,prefix,t);
    const text=from?'Revisit '+name:level===0?name:
      prefix.at(-1)===t?'Stay with '+name:prefix.includes(t)?'Back to '+name:'Choose '+name;
    const right=level===0 && following.length?(state.held.includes(t)?'Boon held':state.counts[t]+' / '+(state.held.length?3:2)):'';
    let extra=from?'Run '+from+' · ':'';
    if(following.length)extra+=following.length===1?'One ending left':following.length+' options next';
    else{
      const {offer}=resolve(state,pending);
      extra+=offer!==null?'+1 · Earn boon':
        state.held.length?'+1 · '+(state.counts[t]+1)+' / 3':'+1';
    }
    return `<button class="reply" data-step="${level}" data-track="${t}" aria-pressed="${selected}"><span>${text}<small>${extra}</small></span>${right?'<small class="total">'+right+'</small>':''}</button>`;
  }).join('');
}
function feedback(state,plan){
  const banner=$('feedback'),last=state.history.at(-1);
  banner.classList.toggle('offer',plan.form==='converge'||(!!last&&last.offer!==null&&!partial.length));
  if(plan.form==='converge'){
    const [a,b]=state.history.map(h=>tracks[h.next]);
    banner.innerHTML='<strong>Choose your first boon.</strong> '+(partial.length?'Return to ':'Start anywhere, then return to ')+a+' from run 2 or '+b+' from run 3. Only the return earns a point.';
  }else if(partial.length===plan.length-1 && partial.length && state.held.length){
    const endings=options(plan,partial);
    banner.innerHTML='<strong>'+names(partial)+'</strong> · '+(endings.length===1
      ? tracks[endings[0]]+' is the only track left to earn.'
      : 'You can end on '+endings.map(t=>tracks[t]).join(' or ')+'. You keep every boon you’ve earned.');
  }else if(partial.length){
    banner.innerHTML='<strong>'+names(partial)+'</strong> · '+(plan.length-partial.length===1?'Your next reply earns the point.':'Only the final reply earns a point.');
  }else if(last){
    const name=tracks[last.next];
    banner.innerHTML='<strong>Run '+last.run+' · '+name+' +1.</strong>'+
      (last.offer!==null?' New '+name+' boon.':'');
    if(last.found.length){
      const n=last.found.length;
      banner.innerHTML+=' <strong>+'+n+' key piece'+(n===1?'':'s')+'</strong> via '+[...new Set(last.found.map(p=>tracks[p.track]))].join(' and ')+'.';
    }
    else if(state.held.length && !last.limit && state.pieces.length<rule.size)banner.innerHTML+=' No old bodies reached.';
    else if(rule.perBoon && state.held.length && !last.found.length && state.pieces.length<rule.size)banner.innerHTML+=' Each held boon has supplied two pieces. Earn another boon to collect more.';
    if(state.pieces.length===rule.size)banner.innerHTML+=' Key full. Pass the last test to escape.';
  }else banner.textContent='Choose a reply. A +1 marks the final choice in a conversation.';
}
const powers=[
  'Doubles printed worth.',
  'Checks cannot land on the part.',
  'Repeats the part’s effect when applicable.',
  'Binds two parts. A part at zero still counts while its partner works.'
];
function keyProgress({held,pieces,history}){
  const last=history.at(-1),limit=Number($('encounters').value);
  $('keyCount').textContent='Key '+pieces.length+' / '+rule.size;
  $('slots').innerHTML=Array.from({length:rule.size},(_,i)=>{
    const p=pieces[i];
    if(!p)return '<i></i>';
    const source=tracks[p.track]+' boon · body from run '+p.body+' · collected on run '+p.run;
    return '<i class="filled'+(p.run===last.run?' new':'')+'" title="'+source+'"></i>';
  }).join('');
  $('pickupLabel').textContent='Compare key rules · '+rule.name+' · '+(limit===0?'No old bodies':limit===1?'1 old body per run':'Up to '+limit+' old bodies per run');
  $('ruleNote').textContent=rule.pairs?'Each boon can take one piece from each body. A new boon can reopen an old body.':
    'One piece per body, even with several boons. '+(rule.perBoon?'Each boon can supply two pieces, so you need at least three boons.':
    'No limit per boon.'+(rule.perRun?' Unused bodies remain available.':''));
  const full=history.find(h=>h.keyAfter===rule.size);
  $('yourKey').textContent='Your path · '+(full?'Key full on run '+full.run+'.':pieces.length+' of '+rule.size+' pieces collected.');
  if(!full && held.length && !rule.perBoon && !rule.pairs && limit===1){
    $('yourKey').textContent+=' At one fresh body per run, the key fills on run '+(last.run+rule.size-pieces.length)+'.';
  }
  const id=$('keyRule').value,m=estimates.mixed[id];
  $('comparison').innerHTML=`
    <p><b>When does the key fill?</b> Median run across 4,096 example paths under each assumption.</p>
    <div class="stats">
      <span>Often reach the last step<strong>Run ${estimates.deep[id].median}</strong></span>
      <span>Mixed depths<strong>Run ${m.median}</strong></span>
      <span>One body per run<strong>Run ${estimates.canvas[id].median}</strong></span>
    </div>
    <p>With runs ending at steps 3–6, <b>${m.beforeFourth}%</b> finished the key before the fourth boon on run 12.</p>
    <p class="hint">These estimates use assumed encounters. Changing pickups above only affects your path. Escape still requires passing the last test.</p>`;
  $('powers').innerHTML=held.length?'<ul>'+held.map(t=>'<li><b>'+tracks[t]+'</b> · '+powers[t]+'</li>').join('')+'</ul>':'';
}
function pickups(h){
  return h.keyAfter+' / '+rule.size+h.found.map(p=>'<small>'+tracks[p.track]+' · body '+p.body+'</small>').join('');
}
$('keyRule').onchange=()=>{rule=keyRules[$('keyRule').value];render()};
$('encounters').onchange=()=>render();
function render(){
  const state=record(path,version,limits,rule),plan=deal(state,version);
  const {history,held}=state,last=history.at(-1),run=history.length+2;
  const complete=plan.form==='complete';
  $('run').textContent='Run '+(complete?last.run:run);
  $('pattern').textContent=complete?'All four boons earned':plan.label+' · '+plan.length+(plan.length===1?' reply':' replies');
  $('held').textContent='Boons held · '+(held.map(t=>tracks[t]).join(', ')||'None');
  const columns=[col('Opening',last?box(tracks[last.next]+' opening','From run '+last.run+'.'):box('First opening','Run 1 has no dialogue.'))];
  for(let i=0;!complete && i<=partial.length;i++){
    const label=plan.form==='converge'&&i===1?'Return to a track':
      i===plan.length-1?'Final reply':i===0?'Choose a reply':'Reply '+(i+1);
    columns.push(col(label,choices(state,plan,i)));
  }
  if(complete){
    columns.length=0;
    columns.push(col('Last reply',box(tracks[last.next],'Fourth boon earned.')),
      col('Dialogue preview complete',box('All four boons held','Change a run below to try another path.')),
      col('Key',box(state.pieces.length+' / '+rule.size,state.pieces.length===rule.size?'Ready for the last test.':'You still need more pieces.')));
  }else if(partial.length<3){
    const lastBoon=held.length===tracks.length-1 && state.counts.find((_,t)=>!held.includes(t))===2;
    columns.push(lastBoon?col('After this reply',box('Fourth boon','The dialogue preview ends here.')):
      col('Run '+(run+1),box('Next opening','Follows your final reply.')));
  }
  $('flow').className=['one','two','three','three'][partial.length];
  $('flow').innerHTML='<svg id="lines" aria-hidden="true"></svg>'+columns.join('');
  feedback(state,plan);
  keyProgress(state);
  $('undo').hidden=!last&&!partial.length;
  $('undo').textContent=partial.length?'Back one choice':'Undo last run';
  $('pathHelp').textContent=last?'Change a run to replace its choices and clear the later runs.':'Your completed choices will appear here.';
  $('log').innerHTML=last?`<table><thead><tr><th>Run</th><th>Opening</th><th>Choices in order</th><th>Point earned</th><th>New boon</th><th>Key</th><th></th></tr></thead>
    <tbody>${history.map((a,i)=>`<tr class="${a.offer===null?'':'highlight'}">
      <td>Run ${a.run}<small>${shapes[a.form].label}</small></td>
      <td data-col="Opening">${a.opening===null?'First opening':tracks[a.opening]}</td>
      <td data-col="Choices in order">${names(a.route)}${a.from?'<small>Revisits run '+a.from+'</small>':''}</td>
      <td data-col="Point earned">${tracks[a.next]} +1</td>
      <td data-col="New boon">${a.offer===null?'—':'<strong>'+tracks[a.offer]+'</strong>'}</td>
      <td data-col="Key">${pickups(a)}</td>
      <td><button data-back="${i}" aria-label="Change run ${a.run} and remove later runs">Change</button></td>
    </tr>`).join('')}</tbody></table>`:'';
  draw();
}
$('flow').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const next=[...partial.slice(0,+b.dataset.step),+b.dataset.track];
  const plan=deal(record(path,version,limits,rule),version);
  if(options(plan,next).length)partial=next;
  else{path.push(next);limits.push(Number($('encounters').value));partial=[]}
  render();
  const active=$('flow').querySelector('[data-step="'+partial.length+'"]');
  if(e.detail===0)(active||$('undo')).focus();
  else if(window.innerWidth<=760){
    const row=partial.length ? active.closest('section') : $('run');
    row.scrollIntoView({block:'nearest'});
  }
};
function change(i){
  if(i<limits.length)$('encounters').value=limits[i];
  partial=[];limits=limits.slice(0,i);path=path.slice(0,i);render();
  if($('run').getBoundingClientRect().top<0)$('run').scrollIntoView({block:'start'});
}
$('log').onclick=e=>{const b=e.target.closest('button');if(b)change(+b.dataset.back)};
$('undo').onclick=()=>{if(partial.length){partial.pop();render()}else if(path.length)change(path.length-1)};
function reset(){change(0);$('encounters').value='1';render()}
$('reset').onclick=reset;
$('shuffle').onclick=()=>{
  const before=deal(fresh(),version).form;
  do {version=crypto.getRandomValues(new Uint32Array(1))[0]} while(deal(fresh(),version).form===before);
  reset();
};
$('example').onchange=e=>{
  const sample=e.target.value;if(!sample)return;
  version=reference;
  path=examples[sample].slice();
  limits=path.map(()=>1);
  $('encounters').value='1';
  partial=sample==='convergence'?[3]:['ghost','maskGhost'].includes(sample)?[2]:[];
  e.target.value='';render();
};
new ResizeObserver(draw).observe($('flow'));
render();
