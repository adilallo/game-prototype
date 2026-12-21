const {powers,tips,guideQuestions}=channelCopy;
const $=id=>document.getElementById(id);
const J=journey;
const storage='narrative-canvas.two-voices.v2';
const params=new URLSearchParams(location.search),request=params.get('example');
let paced=true,archiveLength=0;
let version=101,actions=[],cursor=0,originalLength=0,legacyLength=0,session;
function loadExample(id){
  paced=id!=='quick';
  version=101;
  originalLength=legacyLength=archiveLength=0;
  actions=J.examples[id].slice();
  cursor=actions.length;
}
const lineId=params.get('line');
const destination=lineId&&narrativeGraph(conversation,F,J,channelCopy).ids.get(lineId)?.text;
const path=destination&&playRoutes(conversation,F,J,channelCopy).get(destination);
// A shared line can be reached many ways. Preserve this route's choices
// when opening an intermediate step instead of taking its default shortcut.
const step=path&&params.has('step')&&traceRoute(destination,path,J,F,channelCopy)[Number(params.get('step'))];
const targetPath=step?path.slice(0,step.at):path;
const targetLine=step?step.text:destination;
if(targetPath){
  actions=targetPath;
  cursor=actions.length;
  history.replaceState(null,'',location.pathname);
}else if(Object.hasOwn(J.examples,request)){
  loadExample(request);
  history.replaceState(null,'',location.pathname+location.hash);
}else{
  try{
    // Copy current paths forward. Leave older layouts intact in their own slot.
    const save=JSON.parse(sessionStorage.getItem(storage)??sessionStorage.getItem('narrative-canvas.two-voices.v1'));
    if(save?.direct===true && Array.isArray(save.actions) && Number.isInteger(save.version) &&
      Number.isInteger(save.cursor) && save.cursor>=0 && save.cursor<=save.actions.length){
      // The old tab draft may include replies to falls that now happen earlier.
      // Replay the original events unchanged until the player makes a new choice.
      const old=save.originalLength??save.actions.length;
      const prior=save.legacyLength??save.actions.length;
      // Only pre-pacing drafts may contain early investigations. Preserve
      // their existing actions, including redo, until the user branches.
      const archive=save.opacityVersion===1?save.archiveLength:save.actions.length;
      // Earlier drafts already earned their endings under fast timing.
      const savedPace=save.paced===true;
      J.replay(save.actions,save.version,old,prior,true,archive,savedPace);
      paced=savedPace;
      archiveLength=archive;
      legacyLength=prior;
      originalLength=old;
      ({actions,cursor,version}=save);
    }
  }catch{ /* An unavailable or outdated draft starts a fresh preview. */ }
}
const act=(id,label,css='')=>`<button data-action="${id}" class="${css}">${label}</button>`;
const question=(title,text)=>`<details><summary>${copyLine(title)}</summary><p>${copyLine(text)}</p></details>`;
const small=x=>`<small>${x}</small>`;
const note=(title,text)=>`<div class="note"><div class="eyebrow">${title}</div><p>${text}</p></div>`;
const heading=(title,icon)=>`<div class="title"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7">${icon}</svg><h2>${title}</h2></div>`;
const joined=pair=>pair.map(t=>tracks[t]).join(' + ');
const source=p=>p.body+' · '+p.source;
function road(s){
  const active=s.status==='playing',won=s.status==='escaped';
  const label=active?J.tests[s.test-1]:won?'Escaped':'Fell at '+J.tests[s.test-1];
  const buttons=active?act('pass',s.test===6?'Pass Harvest':'Pass test','primary')+act('fall','Fall')+
    (s.test===1?act('restart','Restart attempt','quiet'):''):won?act('reset','Start over','primary'):act('wake','Wake in next body','primary');
  const steps=J.tests;
  $('road').innerHTML=`<div class="row"><div><strong>${J.bodyName(s)}</strong> <span class="status"> · ${label}</span></div>
    <div class="actions">${buttons}</div></div>
    <ol class="roadmap">${steps.map((name,i)=>{
      const state=won||i+1<s.test?'passed':i+1>s.test?'':active?'current':'failed';
      return `<li class="${state}" ${state==='current'?'aria-current="step"':''}><b>${({current:'●',passed:'✓',failed:'×'})[state]||'○'}</b>${name}</li>`;
    }).join('')}</ol>`+guidance(s);
}

const tipsKey='narrative-canvas.guidance.v1';
let seen=new Set(),visibleTip=null;
try{seen=new Set(JSON.parse(localStorage.getItem(tipsKey)))}catch{ /* In-memory tips */ }
function saveTips(){
  try{localStorage.setItem(tipsKey,JSON.stringify([...seen]))}catch{ /* In-memory tips */ }
}
function guidance(s){
  const {guide,index}=s.log.at(-1);
  if(visibleTip?.index!==index || visibleTip?.guide!==guide)visibleTip=null;
  if(!guide)return '';
  if(targetLine===tips[guide]&&cursor===targetPath?.length)visibleTip={index,guide};
  if(!seen.has(guide)){
    visibleTip={index,guide};
    seen.add(guide);
    saveTips();
  }
  return visibleTip?`<div class="tip"><div><b>System assistant · First time</b> ${copyLine(tips[guide])}</div>
    <button class="quiet" id="dismiss" aria-label="Dismiss guidance">×</button></div>`:'';
}
function bodyRecord(s){
  function meter(title,n,base=n){
    const bars=Array.from({length:5},(_,i)=>`<i class="${i<base?'filled':i<n?'future':''}"></i>`);
    return `<div><span>${title}</span><b>${n}</b><div class="slots" aria-hidden="true">${bars.join('')}</div></div>`;
  }
  const won=s.status==='escaped',t=s.talk,due=J.owed(s);
  const current=s.log.filter(r=>r.body===J.bodyName(s));
  const log=current.map(r=>`<li>${r.event}</li>`).join('');
  let progress='';
  if(t.history.length || s.pending?.read){
    const sent=s.pending?.sentBody??s.body;
    const goal=directPlan(t,s.field.pairs,s.paced?sent:undefined).goal;
    const pacing=s.paced&&!t.held.length?(goal===0?'Your first boon needs a question sent in Body 5 or later. You can earn up to two points per subject before then.':goal===2?'Two decisions on one subject can now earn your first boon.':'Three decisions on one subject earn your first boon. For questions sent from Body 7 onward, two are enough.'):'';
    const meters=tracks.map((name,i)=>{
      const earned=t.held.includes(i);
      return `<div class="${earned?'earned':''}"><b>${name}</b>${small(earned?copyLine(s.signs[i])||'Boon earned':t.counts[i]+' / '+(goal||3))}</div>`;
    }).join('');
    progress=`<div class="progress"><div class="row"><b>Across bodies</b>${small(t.history.length+' completed · '+t.held.length+' boon'+(t.held.length===1?'':'s'))}</div><div class="tracks">${meters}</div>${pacing?small(pacing):''}</div>`;
  }
  if(progress)progress='<details class="score"><summary>Track progress</summary>'+progress+'</details>';
  // A private comparison between bodies. The assistant's log stays local.
  for(const h of t.history){
    if(h.offer==null || h.answeredBody>=s.body)continue;
    const step=s.steps[h.run-1].at(-1);
    const reply=step.choices.find(c=>c.id===step.choice).words[0];
    const sign=s.signs[h.offer];
    const glimpse=sign&&channelCopy.carried[h.offer][h.node];
    const fresh=glimpse&&h.answeredBody===s.body-1&&s.test===1;
    progress+='<details class="score carried"'+(fresh?' open':'')+'><summary>'+tracks[h.offer]+' · Carried from '+h.answered+'</summary>'+
      '<p>You said “'+copyLine(reply)+'”</p><p>'+(sign?copyLine(sign)+' · ':'')+copyLine(powers[h.offer])+'</p>'+
      (glimpse?'<p><b>Preview · Using this sign</b><br>'+copyLine(glimpse)+'</p>':'')+'</details>';
  }
  if(!won && due!==undefined){
    progress+=`<details class="choices"><summary>${tracks[due]} boon · Choose a sign</summary><p class="hint">${copyLine(powers[due])} Choose which sign gets this boon, or decide later. The canvas records the choice and lets you set test results yourself.</p>
      <div class="actions">${J.signs.filter(x=>!Object.values(s.signs).includes(x)).map(x=>act('sign:'+x,copyLine(x))).join('')}</div></details>`;
  }
  $('record').innerHTML='<div class="row">'+heading('Body record','<path d="M5 25V14h5v11zm9 0V4h5v21zm9 0V9h5v16z"/>')+'<a href="#map">Branch map ↓</a></div>'+
    `<div class="meters">${meter('Places open',s.places)}${meter('This body’s limit',s.eligible)}${meter('Next body’s limit',won?'—':s.unlocked,won?0:s.eligible)}</div>
     <div class="eyebrow">${J.bodyName(s)} · Test log</div><ol class="results">${log}</ol>`+progress;
}

function ending(talk,t){
  return talk.history.find(h=>h.offer===t)?.node;
}
function replyButtons(s){
  const p=s.pending,offered=J.replyStep(s).choices;
  const {turns,subjects}=J.menu(s,offered);
  const replies=turns.map(c=>act(c.id,copyLine(c.q)));
  const main=replies.slice(0,3),other=replies.slice(3),ready=[];
  for(const c of offered.filter(c=>typeof c.id==='number')){
    const t=c.id,second=offered.find(x=>x.id==='end2:'+t);
    const buttons=act(t,copyLine(c.words[0]))+(second?act(second.id,copyLine(second.words[0])):'');
    if(subjects.includes(t)&&main.length+(second?2:1)<=3){
      main.push(buttons);
    }else if(second){
      const recap=s.talk.counts[t]===1?conversation.short[t][c.node[0]]:F.paths[t][c.node[0]][2];
      ready.push(`<details class="finish"><summary>${F.paths[t].title}</summary><p class="recap">${copyLine(recap)}</p>${buttons}</details>`);
    }else other.push(buttons);
  }
  other.unshift(...ready);
  const more=other.length?`<details class="elsewhere"><summary>${copyLine('Change the subject')}</summary><div class="replies">${other.join('')}</div></details>`:'';
  return `<div class="choices">${main.length?'<b>Your reply</b>':''}
    <div class="replies">${main.join('')}${more}</div>
    <div class="actions">${act('later',p.turns.length?copyLine('Pause'):'Reply later','quiet')}${p.turns.length?act('rest',copyLine('Leave it there'),'quiet'):''}</div></div>`;
}

function replyDetail(c){
  if(c.next)return (c.from?'From #'+c.from+' · ':'')+c.next+(c.next===1?' reply':' replies');
  if(c.link || c.revisit)return 'No point';
  return c.offer!==null?'+1 · Earn boon':c.node==='Start'?'+1 · Begin track':'+1 · Middle';
}
function exchangeMap(s,selected){
  const history=s.talk.history;
  const started=s.pending?.read;
  const count=history.length+Number(!!started);
  if(!count)return '<p class="hint">Open a message to compare decisions. Visits without a decision stay in the voice history.</p>';
  const index=selected??count-1,h=history[index];
  const live=!h && s.pending.open && s.status!=='escaped';
  const steps=[...(s.steps[index]||[])];
  if(live)steps.push(J.replyStep(s));
  const picked=step=>step.choices.find(c=>c.id===step.choice);
  const menu=Array.from({length:count},(_,i)=>{
    const route=s.steps[i]?.map(step=>picked(step).label).join(' → ');
    return `<option value="${i}"${i===index?' selected':''}>#${i+1} · ${route||'First reply'}${i===history.length?' (unfinished)':''}</option>`;
  }).join('');
  const select=`<div class="browse">
    <button aria-label="Previous exchange" data-view="${index-1}" ${index?'':'disabled'}>‹</button>
    <select aria-label="View exchange" id="exchange">${menu}</select>
    <button aria-label="Next exchange" data-view="${index+1}" ${index===count-1?'disabled':''}>›</button></div>`;
  const outcome=h?(h.link||h.revisit?'No point':tracks[h.next]+' +1 · '+h.node+(h.offer!==null?' · Boon earned':'')):
    live?'Awaiting reply':s.status==='escaped'?'Unfinished at escape':'Paused';
  const cols=steps.map((step,i)=>{
    const prev=steps[i-1],active=step.choice===undefined;
    const nodes=step.choices.map(c=>{
      const alternative=!active && c.id!==step.choice;
      const detail=alternative && c.node?'Would earn +1':replyDetail(c);
      const content=`<b>${c.label}</b>${small(detail)}`;
      if(active)return act(c.id,content,'fork live');
      return `<span class="fork ${step.choice===c.id?'chosen':''}">${content}</span>`;
    }).join('');
    // Each column is a stack of equal-height slots. The previous selection
    // fans out to every option here, including the untaken ones.
    let fan='';
    if(prev){
      const y=prev.choices.indexOf(picked(prev))*56+24;
      const edges=step.choices.map((c,j)=>{
        const end=j*56+24;
        return `<path class="${c.id===step.choice?'chosen':active?'live':''}" d="M0 ${y} C24 ${y} 24 ${end} 48 ${end}"/>`;
      });
      fan=`<svg aria-hidden="true" viewBox="0 0 48 56" preserveAspectRatio="none">${edges.join('')}</svg>`;
    }
    return `<div class="fork-step"><div class="eyebrow">Reply ${i+1} · ${step.body.replace(' · attempt ',' / ')}</div>
      <div class="fork-options">${fan}${nodes}</div>
      ${active?'':`<button class="revise" data-back="${step.index}" aria-label="Change reply ${i+1} in exchange ${index+1}">Change reply ${i+1}</button>`}</div>`;
  });
  const lead=(h??s.pending).turns??[];
  const prompt=(h??s.pending).prompt;
  const leadIn=lead.length?`<details class="reading"><summary>Conversation so far · No points</summary>
    ${lead.map(turn=>`<p><b>${copyLine(turn.q)}</b><br>${copyLine(turn.a)}</p><button data-back="${turn.index}">Change reply</button>`).join('')}</details>`:'';
  return `<div class="row"><h3>Dialogue choices</h3>${select}</div>
    <div class="row origin">${small((h?.sent??s.pending.body)+' · '+(h?.source??s.pending.source))}<strong>${outcome}</strong></div>
    ${prompt?'<p class="hint">'+copyLine(prompt)+'</p>':''}
    ${leadIn}
    ${steps.length?`<div class="flow" style="--steps:${steps.length}">${cols.join('')}</div>`:''}
    <details class="reading"><summary>Compare the available decisions</summary>${steps.map(step=>step.choices.map(c=>`<p><b>${c.label}${step.choice===c.id?' ✓':''}</b> · ${copyLine(c.words[0])}${step.choice===c.id?'<br>'+copyLine(c.words[1]):''}</p>`).join('')).join('<hr>')}</details>
    <p class="hint">Purple shows your choices. White shows the other replies you were offered.${live&&steps.length?' Choose a green reply to continue.':''}</p>`;
}

let allExchanges=true;
function wholeTree(s){
  const rows=dialogueTree.rows(s);
  if(!rows.length)return '<p class="hint">Your first decision starts the tree. You can read earlier conversations in the body channel.</p>';
  const bands=rows.map((row,i)=>{
    const {steps,h}=row;
    const notes=dialogueTree.reasons(s,i,row).map(n=>{
      const refs=n.refs.map(ref=>`<button data-source="reply-${ref.run}-${ref.step}" title="Show the reply in exchange ${ref.run}">#${ref.run}</button>`).join(' ');
      return `<div>${n.text} ${refs}</div>`;
    }).join('');
    const levels=steps.map((step,j)=>{
      const live=step.choice===undefined;
      const chips=step.choices.map((c,k)=>{
        const taken=c.id===step.choice;
        const descriptor=c.node?(c.offer!=null?'+1 · Boon':'+1'):c.link||c.revisit?'No point':'';
        const label=c.label+(descriptor && (taken||live)?small(descriptor):'');
        if(live)return act(c.id,label,'bud available');
        if(taken)return `<span class="bud taken" tabindex="-1" id="reply-${i+1}-${j}">${label}</span>`;
        return `<button class="bud other" data-try="${i}/${j}/${k}" aria-label="Preview ${c.label} at exchange ${i+1}, reply ${j+1}">${label}</button>`;
      }).join('');
      return `<div class="level" role="group" aria-label="Reply ${j+1}, ${step.body}">${chips}</div>`;
    }).join('');
    const body=h.sent??h.body;
    const status=h.run?(h.offer!=null?'Boon earned':h.node?tracks[h.next]+' +1':'No point'):s.status==='escaped'?'Unfinished':h.open?'Your turn':'Paused';
    return `<article class="band" id="band-${i}" aria-label="Exchange ${i+1}">
      <div class="stamp"><button data-view="${i}" title="Inspect exchange ${i+1}">#${i+1} ↗</button>
      ${small(body)}${h.answered && h.answered!==body?small('→ '+h.answered):''}${small(status)}${h.turns?.length?small(h.turns.length+' unscored'):''}</div>
      <div class="levels">${levels}</div><div class="causes">${notes}</div></article>`;
  }).join('');
  return `<div class="tree-help">Follow purple down through each exchange. Select a white option to preview another path. Numbered links trace earlier replies.</div>
    <div class="whole"><svg aria-hidden="true"></svg>${bands}</div>`;
}
function drawTree(){
  const graph=document.querySelector('#exchangeMap .whole');
  if(!graph)return;
  const origin=graph.getBoundingClientRect();
  let prev=null,edges='',path='';
  for(const level of graph.querySelectorAll('.level')){
    const current=level.querySelector('.taken');
    if(prev){
      const a=prev.getBoundingClientRect(),x=a.left+a.width/2-origin.left,y=a.bottom-origin.top;
      for(const node of level.children){
        const b=node.getBoundingClientRect(),u=b.left+b.width/2-origin.left,v=b.top-origin.top;
        const mid=(y+v)/2;
        const edge=`<path d="M${x} ${y} C${x} ${mid} ${u} ${mid} ${u} ${v}"/>`;
        if(node===current)path+=edge;
        else edges+=edge;
      }
    }
    prev=current;
  }
  graph.querySelector('svg').innerHTML=edges+'<g>'+path+'</g>';
}
const treeObserver=new ResizeObserver(drawTree);
function showMap(selected){
  treeObserver.disconnect();
  if(session.pending?.open&&!session.field.sight&&session.status!=='escaped'){
    $('exchangeMap').innerHTML='<p class="hint">Choose where to look in the body channel to begin.</p>';
    return;
  }
  const count=session.talk.history.length+Number(!!session.pending?.read);
  const toggle=count?`<div class="switch">
    <button data-mode="all" aria-pressed="${allExchanges}">All exchanges</button>
    <button data-mode="one" aria-pressed="${!allExchanges}">One exchange</button>
    ${allExchanges && count>1?'<button data-source="band-'+(count-1)+'">Latest ↓</button>':''}</div>`:'';
  $('exchangeMap').innerHTML=toggle+(allExchanges?wholeTree(session):exchangeMap(session,selected));
  const graph=document.querySelector('#exchangeMap .whole');
  if(graph){treeObserver.observe(graph);drawTree()}
}
function viewExchange(index){
  allExchanges=false;
  showMap(index);
}
let alternate;
function showPreview(i,route){
  alternate={i,route};
  const p=dialogueTree.preview(session,i,route);
  const h=p.ending,change=p.change;
  const actual=session.steps[i].map(step=>dialogueTree.picked(step).label).join(' → ');
  let result;
  if(p.options){
    result=`<p>Choose the next reply to finish this preview.</p><div class="actions">${p.options.map((c,k)=>`<button data-preview="${k}">${copyLine(c.words[0])}${small(c.label)}</button>`).join('')}</div>`;
  }else{
    const outcome=h.link?'Connect '+joined(h.link.pair):h.revisit?'No point':tracks[h.next]+' +1 · '+h.node+(h.offer!==null?' · Boon earned':'');
    result=`<p><b>${outcome}</b></p>`;
    if(change){
      const list=(items,other)=>items.map(x=>other.includes(x)?x:'<b>'+x+'</b>').join(' / ');
      result+=`<h3>First change · Exchange #${change.index+1}, reply ${change.step+1}</h3>
        ${change.via.length?small('After '+change.via.join(' → ')):''}
        <p>Original options<br>${list(change.before,change.after)}</p>
        <p>Preview options<br>${list(change.after,change.before)}</p>`;
    }else if(p.silent)result+='<p>All four tracks would close here. No more track decisions would be offered.</p>';
    else result+=`<p>${i+1<dialogueTree.rows(session).length?'The later choices you saw would still be available.':'There are no later exchanges to compare yet.'}</p>`;
  }
  $('preview').innerHTML=`<div class="row"><h2>What if? · #${i+1}</h2><button id="dismissPreview">Close</button></div>
    <p class="hint">This preview keeps the same exchange order and tries your later replies until the options change. Your path stays saved.</p>
    <p class="reading">${p.words.map(([q,a])=>'<b>'+copyLine(q)+'</b><br>'+copyLine(a)).join('</p><p>')}</p>
    <p>Original · ${actual}</p><p class="variant">Preview · ${p.labels.join(' → ')}</p>${result}`;
  $('dismissPreview').onclick=()=>$('preview').close();
  if(!$('preview').open)$('preview').showModal();
}
$('preview').onclick=e=>{
  const b=e.target.closest('[data-preview]');
  if(!b)return;
  const {i,route}=alternate;
  const next=dialogueTree.preview(session,i,route).options[Number(b.dataset.preview)];
  showPreview(i,[...route,next.id]);
  ($('preview').querySelector('[data-preview]')||$('dismissPreview')).focus();
};
// Draw the same branch and ending IDs used by the actual reply buttons.
// The map never generates an alternative dialogue plan or scores a preview.
function branchMap(s){
  const t=s.talk, history=t.history, p=s.pending, won=s.status==='escaped';
  const available=new Map();
  if(p?.open && !won&&s.field.sight){
    const plan=J.currentPlan(s);
    for(const choice of options(plan,p.replies)){
      const route=[...p.replies,choice];
      if(choice===LINK || options(plan,route).length)continue;
      const {next,node}=resolve(t,route,plan);
      available.set(next+node,choice);
    }
  }
  const cards=tracks.map((name,i)=>{
    const h=history.findLast(x=>x.next===i && x.node);
    const leaf=ending(t,i), branch=h && h.node!=='Start'?h.node[0]:null;
    const seen=history.some(x=>x.route.includes(i)) || p?.replies.includes(i);
    const status=leaf?'Resolved · '+leaf:branch?'Middle · '+branch:h?'Started':seen?'Mentioned':'Unexplored';
    function state(key){
      if(h && (key==='Start'||key===branch||key===leaf))return 'taken';
      if(available.has(i+key))return 'play';
      if(leaf || won || (branch && key[0]!==branch))return 'closed';
      return 'open';
    }
    function node(key){
      const type=state(key);
      return type==='play'?`<button class="twig play" data-action="${available.get(i+key)}" aria-label="Reply ${name} ${key}">${key}</button>`:
        `<span class="twig ${type}">${key}</span>`;
    }
    function lines(keys){
      const paths=keys.map((key,j)=>{
        const x=keys.length===2?100:(j<2?50:150),y=(j+.5)*200/keys.length;
        return `<path class="${state(key)}" d="M${x} 0 V5 Q${x} 11 ${x+(y>x?6:-6)} 11 H${y+(y>x?-6:6)} Q${y} 11 ${y} 17 V22"/>`;
      });
      return `<svg aria-hidden="true" viewBox="0 0 200 22" preserveAspectRatio="none">${paths.join('')}</svg>`;
    }
    const mid=['A','B'],ends=['A1','A2','B1','B2'];
    const undo=h?`<button class="back" aria-label="Change ${name} at exchange ${h.run}" data-back="${s.decisions[h.run-1]}">Change #${h.run}</button>`:'';
    return `<article class="tree${leaf?' resolved':''}"><h3>${name}</h3><small>${status}</small>
      <div class="twigs">${node('Start')}${lines(mid)}<div>${mid.map(node).join('')}</div>
        ${lines(ends)}<div>${ends.map(node).join('')}</div></div>
      ${undo}</article>`;
  });
  const title=J.complete(s)?'All four tracks resolved.':
    won?'Escaped with '+t.held.length+' of 4 tracks resolved.':t.held.length+' of 4 resolved';
  $('map').innerHTML=`<div class="row"><h2>Branch map</h2><span class="hint">${title}</span><a href="#channel">Body channel ↑</a></div>
    <div id="exchangeMap"></div>
    <h3 id="progress">Track progress</h3>
    <p class="hint">This map shows decisions that award points. Inspect an exchange to read its unscored replies. Combining two discoveries before the second point opens B. Open Track progress in the body record to check when you can earn a boon. Either ending earns the same boon.</p>
    <div class="legend"><span class="taken">Taken</span><span class="open">Open</span><span class="closed">Closed</span>${available.size?'<span class="play">Reply here or in the channel</span>':''}</div>
    <div class="grove">${cards.join('')}</div>`;
  showMap();
}
function channelHistory(s){
  const notices=[],conversations=[];
  for(const r of s.log){
    for(const {speaker,text,sent,response} of r.channel){
      const system=speaker==='System assistant'||speaker==='You to assistant';
      if(system && r.body!==J.bodyName(s))continue;
      const origin=sent && sent!==r.body?'Sent in '+sent+' · Heard in '+r.body:r.body;
      const list=system?notices:conversations;
      list.push(`<li class="${system?'system':'signal'}"><b>${speaker}</b> · ${origin}<p>${copyLine(text)}</p>${response?'<b>Voice</b><p>'+copyLine(response)+'</p>':''}</li>`);
    }
  }
  const history=(label,items)=>items.length?`<details><summary>${label}</summary><ol>${items.join('')}</ol></details>`:'';
  return '<div id="transcript">'+history('Assistant · This body',notices)+history('Voice · Across bodies',conversations)+'</div>';
}
function channel(s){
  const p=s.pending,last=s.talk.history.at(-1),r=s.log.at(-1),won=s.status==='escaped';
  const listening=!won && p && (p.open || (r.incoming && !p.deferred));
  const icon='<path d="M1 16h6l3-8 3 13 3-17m2 24 3-18 3 13 3-7h5"/>';
  const label=r.mode==='advice'?'System assistant · Suggestion':'System assistant · '+r.event;
  const assistant=r.mode==='record'?`<p class="receipt">${r.event} · ${copyLine(r.assistant)}</p>`:note(label,copyLine(r.assistant));
  let incoming='';
  const f=s.field;
  const exchange=f.answer?`<p class="your-line">“${copyLine(f.answer[0])}”</p><p>${copyLine(f.answer[1])}</p>`:'';
  const look=!f.sight&&f.fall?sightControls():'';
  const subject=J.sender(s);
  const visit=s.conversations.at(-1);
  const rest=visit?.rest&&visit.index===cursor-1;
  const spoken=turn=>`<p class="your-line">“${copyLine(turn.q)}”</p><p>${copyLine(turn.a)}</p>`;
  if(won){
    incoming=`<p class="receipt">${p?'You escaped with an '+(p.read?'unfinished':'unread')+' message from '+p.body+'.':
      last?'You escaped after '+last.run+' exchange'+(last.run===1?'':'s')+'.':'You escaped without replying.'}</p>`;
  }else if(listening){
    const arrival=!last&&p.open&&!p.replies.length&&!f.sight?'<small>'+copyLine(channelCopy.swimmer)+'</small>':'';
    const turn=p.turns?.at(-1);
    const prompt=p.open?(turn?spoken(turn):p.replies.length?exchange:arrival+'<p>'+copyLine(p.prompt)+'</p>'):'';
    incoming=`<div class="signal">
      <div class="note"><h3>${subject}</h3>${small(source(p))}${prompt}</div>
      ${p.open?(look?look+act('later','Later','quiet'):look+replyButtons(s)):`<div class="actions">${act('open','Listen','primary')}${act('later','Later','quiet')}</div>`}</div>`;
  }else if(p){
    incoming=`<div class="signal waiting"><div><b>${J.sender(s)}</b>${small(source(p))}
      ${p.replies.length?small('Last reply · '+J.routeName(p.replies)):''}</div>
      ${act('open',p.read?copyLine('Resume conversation'):'Listen')}</div>`;
  }else if(rest){
    incoming=`<div class="signal">${note(subject,spoken(visit.turns.at(-1)))}</div>`;
  }else if(last && r.entity.some(item=>item.startsWith('#'))&&visit?.index===cursor-1){
    const result=last.link?joined(last.link.pair)+' will open the next exchange.':last.revisit?'Revisited '+tracks[last.next]:
      last.offer!=null?tracks[last.next]+' · Boon earned. '+copyLine(powers[last.offer]) : '';
    incoming=`<div class="signal">${note(subject,exchange)}${result?small(result):''}</div>`;
  }
  if(!won&&f.notes.at(-1)?.index===cursor-1&&!firstLook(f.notes.at(-1).id)&&!p){
    const n=f.notes.at(-1);
    if(n.by!=='On the road'){
      incoming=`<div class="${n.by==='Voice'?'signal':'system'}"><div class="note"><div class="eyebrow">${n.by}</div><p class="your-line">${copyLine(n.q)}</p><p>${copyLine(n.a)}</p></div></div>`;
    }
  }
  if(won&&f.sight)incoming+='<div class="personal">'+note('Beyond the arch',copyLine(F.departure(f)))+'</div>';
  if(won){
    const options=F.outsideOptions(s).map(key=>act('outside:'+key,copyLine(F.outside[key][0])));
    incoming+='<div class="personal"><div class="eyebrow">Optional draft · Gas station</div>'+
      (s.outside?'<p>'+copyLine(F.outside[s.outside][1])+'</p>':'')+
      '<div class="actions">'+options.join('')+'</div></div>';
  }
  if(!won&&f.sight&&f.seen.length){
    const more=F.actions(f);
    const inspect=more.find(a=>a.id==='field:find'+f.focus);
    if(inspect&&!p&&f.proof!==3&&!F.listening(f)){
      incoming+=`<div class="field-lead">${act(inspect.id,copyLine(inspect.q)+small('Inspect on the road'))}</div>`;
    }
    if(more.length||f.visits.length>1){
      const link=F.listening(f)?'Where do you listen?':f.proof===3?'Decide how to leave':
        more.some(x=>x.trace)?'Test an earlier choice':more.some(x=>typeof x.subject==='string')?'Use both discoveries':
        f.proof===1||f.proof===2?'Follow the voice':f.visits.length>1?'Look at the bank':'Explore the passage';
      incoming+=`<a class="bank-link" href="#field">${link} ↓</a>`;
    }
  }
  if(!won&&!p&&!J.complete(s)&&(last||visit)){
    const next=J.ahead(s);
    incoming+=`<div class="advance">${act('next',copyLine('Next conversation →'),'primary')}${small('Skip ahead · '+next.description)}</div>`;
  }
  if(!won&&J.complete(s))incoming+='<p class="hint">You’ve earned all four boons. You can still explore the bank or pass the remaining tests to leave.</p>';
  if(!won&&f.signal)incoming+=`<div class="advance">${act('leave','Pass through Harvest →')}${small('Preview escape by passing the remaining tests.')}</div>`;
  $('channel').innerHTML=heading('Body channel',icon)+assistant+incoming+
    (won?'':`<div class="guide"><div class="eyebrow">Ask the assistant</div>${guideQuestions(s,question)}</div>`)+channelHistory(s);
}
function timeline(s){
  const history=s.talk.history;
  $('totals').textContent=s.body+' '+(s.body===1?'body':'bodies')+' · '+history.length+' '+(history.length===1?'exchange':'exchanges');
  let n=0;
  const rows=s.log.map((r,i)=>{
    const items=r.entity.map(item=>{
      const sign=J.signs.find(x=>item.endsWith(' assigned to '+x));
      if(sign)return item.slice(0,-sign.length)+copyLine(sign);
      if(!item.startsWith('#'))return copyLine(item);
      const h=history[n++];
      const route=h.link?[...h.route.slice(0,-1).map(t=>tracks[t]),'Connect '+joined(h.link.pair)].join(' → '):J.routeName(h.route);
      return '<strong>'+item+'</strong>'+small(route)+'<button data-view="'+(h.run-1)+'">View choices</button>'+small('Sent in '+h.sent+' · '+h.source);
    });
    if(i===s.log.length-1 && s.pending)items.push(s.pending.replies.length?'In progress · '+J.routeName(s.pending.replies):s.pending.turns?.length?'Conversation in progress':s.pending.read?'Read · No reply yet':'Unread');
    return `<tr><td><button data-back="${r.index}" title="Return to this event">${r.event}</button>${small(r.body)}</td>
      <td data-label="Assistant">${copyLine(r.assistant)}</td><td data-label="Messages & replies">${items.join('<br>')||'—'}</td>
      <td data-label="Places">${r.places} of ${r.eligible}${small(r.event==='Harvest passed'?'Escaped':'Next body · '+r.unlocked)}</td></tr>`;
  });
  $('history').innerHTML=`<table><thead><tr><th>Event</th><th>Assistant</th><th>Messages &amp; replies</th><th>Places</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
}
function render(){
  session=J.replay(actions.slice(0,cursor),version,originalLength,legacyLength,true,archiveLength,paced);
  try{sessionStorage.setItem(storage,JSON.stringify({opacityVersion:1,version,paced,actions,cursor,originalLength,legacyLength,direct:true,archiveLength}))}catch{ /* Memory-only preview */ }
  document.body.classList.toggle('first-view',!!(session.pending?.open&&!session.field.seen.length&&session.status!=='escaped'));
  $('layout').textContent=paced?'Conversation':'Fast review';
  $('undo').disabled=!cursor;
  $('redo').disabled=cursor===actions.length;
  road(session);channel(session);field(session);bodyRecord(session);branchMap(session);timeline(session);
  if($('dismiss'))$('dismiss').onclick=()=>{visibleTip=null;$('dismiss').closest('.tip').remove()};
  $('announcement').textContent=J.bodyName(session)+'. '+drafts.display(session.assistant)+' '+($('channel').querySelector('.signal, .system')?.innerText ?? '');
}
$('replayTips').onclick=()=>{
  seen.clear();saveTips();visibleTip=null;render();
  if(!visibleTip)$('road').insertAdjacentHTML('beforeend','<p class="receipt">Guidance will appear at the next new feature. Choose Start over to see the introduction.</p>');
  $('road').scrollIntoView({block:'start'});
};
function reset(){lookingAt=null;visibleTip=null;actions=[];cursor=0;originalLength=legacyLength=archiveLength=0;render()}
$('undo').onclick=()=>{if(cursor){cursor--;render()}};
$('redo').onclick=()=>{if(cursor<actions.length){cursor++;render()}};
$('reset').onclick=reset;
$('shuffle').onclick=()=>{
  version=crypto.getRandomValues(new Uint32Array(1))[0];
  reset();window.scrollTo(0,0);
};
$('example').onchange=e=>{
  visibleTip=null;
  if(e.target.value){allExchanges=true;loadExample(e.target.value)}
  e.target.value='';render();
};
$('map').onchange=e=>{
  if(e.target.id==='exchange'){
    viewExchange(Number(e.target.value));
    $('exchange').focus({preventScroll:true});
  }
};
$('history').onclick=$('map').onclick=e=>{
  const mode=e.target.closest('[data-mode]');
  if(mode){
    allExchanges=mode.dataset.mode==='all';
    showMap();
    return;
  }
  const source=e.target.closest('[data-source]');
  if(source){
    const target=$(source.dataset.source);
    target.scrollIntoView({block:'center'});
    target.animate([{outline:'4px solid #c28018'},{outline:'4px solid transparent'}],{duration:1800});
    return;
  }
  const other=e.target.closest('[data-try]');
  if(other){
    const [i,j,k]=other.dataset.try.split('/').map(Number);
    const steps=session.steps[i];
    showPreview(i,[...steps.slice(0,j).map(x=>x.choice),steps[j].choices[k].id]);
    return;
  }
  const view=e.target.closest('[data-view]');
  if(view){
    const fromTree=view.closest('.whole');
    viewExchange(Number(view.dataset.view));
    $('exchange').focus({preventScroll:true});
    if(fromTree || view.closest('#history'))$('map').scrollIntoView({block:'start'});
    return;
  }
  const button=e.target.closest('[data-back]');
  if(button){
    const inFlow=button.closest('#exchangeMap');
    cursor=Number(button.dataset.back);render();
    $(inFlow?'map':'road').scrollIntoView({block:'start'});
  }
};
document.querySelector('main').addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');
  if(!button)return;
  const area=button.closest('section').id;
  const raw=button.dataset.action;
  if(raw==='reset')return reset();
  archiveLength=Math.min(archiveLength,cursor);
  legacyLength=Math.min(legacyLength,cursor);
  originalLength=Math.min(originalLength,cursor);
  actions=actions.slice(0,cursor);
  if(raw==='leave'){
    if(session.status==='fallen')actions.push('wake');
    actions.push(...Array(session.status==='fallen'?6:7-session.test).fill('pass'));
  }else if(raw==='next'){
    actions.push(...J.ahead(session).steps);
  }else{
    actions.push(/^[0-3]$/.test(raw)?Number(raw):raw);
  }
  cursor=actions.length;
  lookingAt=null;
  render();
  if(innerWidth<=740&&document.body.classList.contains('first-view')&&(raw==='open'||firstLook(raw))){
    $('field').scrollIntoView({block:'start'});
  }else if(raw==='leave'||firstLook(raw)){
    $('channel').scrollIntoView({block:'start'});
  }else if(raw.startsWith('field:')){
    const el=$('field');
    if(el.getBoundingClientRect().top<0||el.getBoundingClientRect().top>innerHeight*.25)el.scrollIntoView({block:'start'});
  }else if(raw==='next'||area==='channel' || (area==='road'&&session.pending)){
    if($('channel').getBoundingClientRect().top<0||innerWidth<=740)$('channel').scrollIntoView({block:'start'});
  }
  if(button.classList.contains('bud'))document.querySelector('.band:last-child').scrollIntoView({block:'nearest'});
  if(button.classList.contains('fork'))$('map').scrollIntoView({block:'start'});
  if(e.detail===0){
    const target=$(firstLook(raw)?'channel':raw.startsWith('field:')?'field':area).querySelector('.replies button, [data-action]')||$('road').querySelector('button');
    target.focus({preventScroll:true});
  }
});
render();
if(targetPath){
  const place=F.paths.findIndex(p=>p.rule===targetLine);
  if(place>=0)$('field').querySelector('[data-place="'+place+'"]')?.click();
  const line=[...document.querySelectorAll('[data-line]')].find(el=>el.dataset.line===targetLine);
  if(line){
    for(let el=line.parentElement;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true;
    line.scrollIntoView({block:'center'});
    line.animate([{background:'#ffde92'},{background:'transparent'}],{duration:2400});
  }
}

function editStatus(){
  const n=drafts.edits.size;
  $('editStatus').textContent=drafts.error || (n?n+' local edit'+(n===1?'':'s')+' · ':'')+'Text map ↗';
}
editStatus();
drafts.watch(()=>{
  // Preserve open notes, scroll position, previews, and the current choice.
  for(const line of document.querySelectorAll('[data-line]')){
    const text=drafts.display(line.dataset.line);
    if(line.textContent!==text)line.textContent=text;
  }
  editStatus();
});
