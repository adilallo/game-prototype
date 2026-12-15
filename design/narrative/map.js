const $=id=>document.getElementById(id);
const reference=101;
let version=reference, path=[], partial=[];
const growthPath=[[0],[2,1],[1,0],[2]];
const examples={
  growth:growthPath,
  early:[[0,1,1]],
  connected:[...growthPath,[1,3,LINK]],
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
const together=pair=>pair.map(t=>tracks[t]).join(' + ');
const opening=h=>h.link?together(h.link.pair):tracks[h.next];
function choices(state,plan,level){
  const prefix=partial.slice(0,level);
  return options(plan,prefix).map(t=>{
    const pending=[...prefix,t],following=options(plan,pending);
    const final=!following.length;
    const result=final?resolve(state,pending):null;
    const link=result?.link;
    const from=recall(state,plan,prefix,t);
    const name=tracks[t];
    const text=link?'Connect '+together(link.pair):from?'Revisit '+name:level===0?name:
      prefix.at(-1)===t?'Stay with '+name:prefix.includes(t)?'Back to '+name:'Choose '+name;
    const goal=state.held.length?3:2;
    const right=level===0 && !final?(state.held.includes(t)?'Boon held':state.counts[t]+' / '+goal):'';
    const lines=[];
    if(!final){
      lines.push((from?'Run '+from+' · ':'')+(following.length===1?'One ending left':following.length+' options next'));
    }else{
      if(link)lines.push('Run '+link.from+' · No point');
      else lines.push((from?'Run '+from+' · ':'')+'+1 · '+(result.offer!==null?'Earn boon':result.counts[t]+' / '+goal));
      if(result.growthFrom)lines.push('Grow to '+result.capacity+' parts');
      else if(link)lines.push('Open with both next run');
    }
    const style=link?' connection':result?.growthFrom?' growth':'';
    return `<button class="reply${style}" data-step="${level}" data-track="${t}" aria-pressed="${partial[level]===t}"><span>${text}${lines.map(x=>'<small>'+x+'</small>').join('')}</span>${right?'<small class="total">'+right+'</small>':''}</button>`;
  }).join('');
}
function feedback(state,plan){
  const banner=$('feedback'),last=state.history.at(-1);
  banner.classList.toggle('offer',plan.form==='converge'||(!!last&&last.offer!==null&&!partial.length));
  if(plan.form==='converge'){
    const [a,b]=state.history.map(h=>tracks[h.next]);
    const growth=last.grew&&!partial.length?'Returning to '+tracks[last.next]+' opened the fourth place after test 2. ':'';
    banner.innerHTML=growth+'<strong>Choose your first boon.</strong> '+(partial.length?'Return to ':'Start anywhere, then return to ')+a+' from run 2 or '+b+' from run 3.';
  }else if(partial.length){
    const final=partial.length===plan.length-1;
    const hint=options(plan,partial).includes(LINK)?'Connect two tracks to open with both next run. This earns no boon point.':
      final?'Choose an ending. Only this reply scores.':'Every reply can be revisited later.';
    banner.innerHTML='<strong>'+names(partial)+'</strong> · '+hint;
  }else if(last){
    const result=last.link?'Connected '+opening(last)+'. No boon point.':tracks[last.next]+' +1.'+(last.offer!==null?' New '+tracks[last.offer]+' boon.':'');
    banner.innerHTML='<strong>Run '+last.run+' · '+result+'</strong> '+
      (last.grew?'You returned to '+tracks[last.next]+' from run '+last.growthFrom+'. Your body can now show '+state.capacity+' parts after test '+(state.capacity===4?2:4)+'.':
      last.link?'Both tracks shape this opening.':'');
  }else banner.textContent='Run 1 was silent. Pick your first reply to start the path.';
}
const powers=[
  'Doubles printed worth.',
  'Checks cannot land on the part.',
  'Repeats the part’s effect when applicable.',
  'Binds two parts. A part at zero still counts while its partner works.'
];
function progress(state,plan){
  const {capacity,held}=state;
  $('held').textContent='Boons · '+(held.map(t=>tracks[t]).join(', ')||'None');
  $('capacity').textContent=capacity+' parts max';
  let hint='The fifth place opens after test 4.';
  if(capacity<5){
    const endings=routes(plan,partial).map(route=>resolve(state,route));
    const targets=tracks.filter((_,t)=>endings.some(e=>e.next===t && e.growthFrom));
    const list=new Intl.ListFormat('en',{type:'disjunction'}).format(targets);
    if(targets.length)hint='Return to '+list+' in the final reply to reach '+(capacity+1)+' parts.';
    else if(tracks.some((_,t)=>returnsTo(state,t)))hint='This branch keeps your current capacity. Its replies can be revisited later.';
    else hint='Return to a reply from this conversation in a later run to reach '+(capacity+1)+' parts.';
  }
  $('growthHint').textContent=hint;
  $('powers').innerHTML=held.length?'<ul>'+held.map(t=>'<li><b>'+tracks[t]+'</b> · '+powers[t]+'</li>').join('')+'</ul>':'';
}
function render(){
  const state=record(path,version),plan=deal(state,version);
  const {history}=state,last=history.at(-1),run=history.length+2;
  const complete=plan.form==='complete';
  $('run').textContent='Run '+(complete?last.run:run);
  $('pattern').textContent=complete?'All four boons earned':plan.label+' · '+plan.length+(plan.length===1?' reply':' replies');
  progress(state,plan);
  const columns=[col('Opening',last?box(opening(last),last.link?'Connected in run '+last.run+'.':'From run '+last.run+'.'):box('First opening','Run 1 has no dialogue.'))];
  for(let i=0;!complete && i<=partial.length;i++){
    const label=plan.form==='converge'&&i===1?'Return to a track':
      i===plan.length-1?'Final reply':i===0?'Choose a reply':'Reply '+(i+1);
    columns.push(col(label,choices(state,plan,i)));
  }
  if(complete){
    columns.length=0;
    columns.push(col('Last reply',box(tracks[last.next],'Fourth boon earned.')),
      col('Dialogue preview complete',box('All four boons held','Change a run below to try another path.')),
      col('Body capacity',box(state.capacity+' parts','Escape depends on the Harvest.')));
  }else if(partial.length<3){
    columns.push(col('After this conversation',box('Next opening','Follows your final choice.')));
  }
  $('flow').className=['one','two','three','three'][partial.length];
  $('flow').innerHTML='<svg id="lines" aria-hidden="true"></svg>'+columns.join('');
  feedback(state,plan);
  $('undo').hidden=!last&&!partial.length;
  $('undo').textContent=partial.length?'Back one choice':'Undo last run';
  $('pathHelp').textContent=last?'Change a run to replace its choices and clear the later runs.':'Your completed choices will appear here.';
  $('log').innerHTML=last?`<table><thead><tr><th>Run</th><th>Opening</th><th>Choices in order</th><th>Boon point</th><th>New boon</th><th>Body capacity</th><th></th></tr></thead>
    <tbody>${history.map((a,i)=>`<tr class="${a.offer!==null?'highlight':a.grew?'grew':''}">
      <td>Run ${a.run}<small>${shapes[a.form].label}</small></td>
      <td data-col="Opening">${a.opening.length?together(a.opening):'First opening'}</td>
      <td data-col="Choices in order">${a.link?names(a.route.slice(0,-1))+'<small>Connected '+together(a.link.pair)+' · run '+a.link.from+'</small>':names(a.route)}${a.from?'<small>Revisits run '+a.from+'</small>':''}</td>
      <td data-col="Boon point">${a.link?'—':tracks[a.next]+' +1'}</td>
      <td data-col="New boon">${a.offer===null?'—':'<strong>'+tracks[a.offer]+'</strong>'}</td>
      <td data-col="Body capacity">${a.grew?'<strong>'+(a.capacity-1)+' → '+a.capacity+' parts</strong><small>'+tracks[a.next]+' from run '+a.growthFrom+'</small>':a.capacity+' parts'}</td>
      <td><button data-back="${i}" aria-label="Change run ${a.run} and remove later runs">Change</button></td>
    </tr>`).join('')}</tbody></table>`:'';
  draw();
}
$('flow').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const next=[...partial.slice(0,+b.dataset.step),b.dataset.track===LINK?LINK:+b.dataset.track];
  const plan=deal(record(path,version),version);
  if(options(plan,next).length)partial=next;
  else{path.push(next);partial=[]}
  render();
  const active=$('flow').querySelector('[data-step="'+partial.length+'"]');
  if(e.detail===0)(active||$('undo')).focus();
  else if(window.innerWidth<=760){
    const row=partial.length ? active.closest('section') : $('run');
    row.scrollIntoView({block:'nearest'});
  }
};
function change(i){
  partial=[];path=path.slice(0,i);render();
  if($('run').getBoundingClientRect().top<0)$('run').scrollIntoView({block:'start'});
}
$('log').onclick=e=>{const b=e.target.closest('button');if(b)change(+b.dataset.back)};
$('undo').onclick=()=>{if(partial.length){partial.pop();render()}else if(path.length)change(path.length-1)};
function reset(){change(0)}
$('reset').onclick=reset;
$('shuffle').onclick=()=>{
  const before=deal(fresh(),version).form;
  do {version=crypto.getRandomValues(new Uint32Array(1))[0]} while(deal(fresh(),version).form===before);
  reset();
};
function loadExample(sample){
  version=sample==='early'?0:reference;
  path=examples[sample].slice();
  const starts={growth:[1,3],early:[0,1],convergence:[3],ghost:[2],maskGhost:[2]};
  partial=starts[sample]??[];
  render();
}
$('example').onchange=e=>{
  if(e.target.value)loadExample(e.target.value);
  e.target.value='';
};
new ResizeObserver(draw).observe($('flow'));
const sample=new URLSearchParams(location.search).get('example');
if(Object.hasOwn(examples,sample))loadExample(sample);
else render();
