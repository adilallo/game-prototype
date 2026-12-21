// A view of the stretch where the player's most recent body fell.
let lookingAt=null;
const F=discoveries;
const firstLook=id=>id==='field:turn'||id==='field:arch';
const sightControls=()=>'<div class="actions look">'+act('field:turn',copyLine(F.sights.reeds.label))+act('field:arch',copyLine(F.sights.arch.label))+'</div>';
function drawing(s,view){
  const f=s.field;
  const snap=f.visits[view]??{marks:{},links:[]};
  const sight=f.sight, reeds=sight==='reeds',arch=sight==='arch';
  const outside=view===f.visits.length-1&&s.status==='escaped';
  const visitor=!outside&&(!snap.proof||snap.call);
  const repeat=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  const ribs=repeat(8,i=>{
    const span=1-Math.pow((i-3.5)/5,2),h=39*span;
    const end=i===3||i===4?h*.6:h;
    return `<g transform="translate(${117+15*i} 0)">
      <path d="M0 9Q-8 ${-h-8} 12 ${-h}" fill="none" stroke="#af935f" stroke-width="3"/>
      <path d="M0 10Q-4 ${-end} 16 ${-end}" fill="none" stroke="url(#bone)" stroke-width="4.5"/>
      <circle cx="16" cy="${-end}" r="2.6" fill="#ffdb8b"/></g>`;
  });
  const grass=repeat(14,i=>{
    const h=30+(23*i)%65;
    return `<g transform="translate(${-4+i*6} ${130+6*Math.cos(i)}) rotate(${(reeds?5:0)+16*Math.cos(i*4)})">
      <path d="M0 0Q-10 -20 2 ${-h}Q-3 -12 4 0" fill="${i%3?'#236966':'#449888'}"/>
      <path d="M0 0Q-9 -20 2 ${-h}" stroke="${reeds?'#a8c5a9':'#6fac9b'}" fill="none"/>
      <ellipse cy="${-h}" cx="2" rx="1.8" ry="4" fill="${reeds?'#d6cb9a':'#d9b575'}"/></g>`;
  });
  // Static landmarks for the selected observation.
  const first=arch?'<path d="M288 112Q307 103 340 111L326 127H286Z" fill="#9cebd4" opacity=".25"/>':'';
  const links=snap.links;
  const mode=t=>snap.marks[t]??(links.some(k=>k.includes(String(t)))?'linked':'');
  const mask=mode(0),ghost=mode(1),glitch=mode(2),bond=mode(3);
  const stone=(x,y,size=1)=>`<g transform="translate(${x} ${y}) scale(${size})">
    <path d="M-15 1L-13 -4 -6 -8 8 -8 15 -2 14 3 5 6 -10 5Z" fill="#214049" stroke="#53888e"/>
    <path d="M-14 -2L-7 -8 6 -9 14 -4 3 -1 -9 0Z" fill="#679d9d"/>
    <path d="M-13 -3L-6 -8 6 -8" fill="none" stroke="#bce3d3"/>
  </g>`;
  const inlet=ghost?`<g transform="translate(89 177)">
    <ellipse rx="27" ry="13" fill="#061e28" stroke="#74b3ab"/>
    ${repeat(7,i=>`<path d="M${i*7-19} -11l-4 22" stroke="#619a9e" stroke-width="2"/>`)}
    <ellipse cx="-7" cy="5" rx="8" ry="4" fill="#ce6356" stroke="#fac0a5"/>
    <ellipse cx="10" cy="-5" rx="7" ry="3.5" fill="#f3e1b4"/>
    </g>`:'';
  const flower=(x,y)=>`<g transform="translate(${x} ${y})">
    <path d="M-5 26Q-10 18 0 0" stroke="#aed796" stroke-width="2" fill="none"/>
    ${repeat(5,i=>`<ellipse transform="rotate(${72*i})" cy="5" rx="3" ry="6" fill="#e5bcff"/>`)}
    <circle r="3" fill="#ebc576"/></g>`;
  const join=glitch?`<path d="M282 117v55" stroke="#98d9e1" stroke-width="2"/>${flower(265,129)}${flower(300,143)}`:'';
  const contact=bond?`${stone(162,157,1.5)}<path d="M149 147l24 14" stroke="#d9eddb" stroke-width="2"/>`:'';
  const screen=mask?`<g transform="translate(110 59)">
    <circle r="28" fill="#142e39" stroke="#e2bd84" stroke-width="2"/>
    <path d="M-23 0Q0 -24 23 0Q0 24 -23 0" fill="#f2e3cb"/>
    <circle r="10" fill="#2a8186"/><circle r="6" fill="#0a2030"/><circle cx="-3" cy="-3" r="2" fill="white"/>
    </g>`:'';
  const points=['110 59','89 177','282 145','162 157'];
  const response=snap.source?`<g class="pulse" fill="none" stroke="#ffefce" opacity=".72">
    ${[...snap.source].map(t=>`<g transform="translate(${points[t]})">
    ${repeat(snap.tested?3:1,i=>`<ellipse rx="${15+i*7}" ry="${7+i*3}"/>`)}</g>`).join('')}
    ${snap.proof>=2?'<path d="M0 150Q76 173 141 170T260 151T390 164" stroke-width="2"/>':''}</g>`:'';
  const swimmer=`<g transform="translate(${snap.call?242:arch?270:206} ${snap.call?81:52}) rotate(${arch?18:-15})">
    <circle r="42" fill="url(#violet)"/>
    ${repeat(8,i=>`<path d="M${-15+i*4} 2q${12-i*3} 13 2 ${18+i}t${i*2-9} ${6+10*Math.sin(i)}" stroke="${i%2?'#e2c8ff':'#a083df'}" fill="none" stroke-width="1.3"/>`)}
    <path d="M-19 3C-14 -29 14 -29 19 3Q0 10 -19 3" fill="url(#bell)" stroke="#ece0ff" stroke-width="1.4"/>
    <ellipse cy="-4" rx="6" ry="8" fill="#fffcda" stroke="#cb9c69" stroke-width="2"/>
    <ellipse cy="-4" cx="${arch?2:reeds?-2:0}" rx="2.8" ry="5" fill="#162538"/>
    </g>`;
  const description=outside?'The bank from the far side of the arch.':'Your fallen body rests in the water between the reeds and the arch.';
  return `<svg class="specimen" data-visit="${view+1}" role="img" aria-label="${description}" ${s.status!=='escaped'||view<s.field.visits.length-1?'aria-describedby="observation"':''} viewBox="0 0 384 215">
    <defs>
      <linearGradient id="pool" x2="0" y2="1"><stop stop-color="#0a2030"/><stop offset=".49" stop-color="#287473"/><stop offset="1" stop-color="#081c2c"/></linearGradient>
      <linearGradient id="bone" x2="0" y2="1"><stop stop-color="#f9eace"/><stop offset=".63" stop-color="#c09863"/><stop offset="1" stop-color="#785b40"/></linearGradient>
      <linearGradient id="bell" x2="0" y2="1"><stop stop-color="#e5bcff"/><stop offset="1" stop-color="#634bc4"/></linearGradient>
        <radialGradient id="violet"><stop stop-color="#dcb0ff"/><stop offset="1" stop-color="#b08dff" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="384" height="215" fill="url(#pool)"/>
    <path d="M56 0L0 135L126 0M153 0L83 140L188 0M220 0L121 172L257 0" fill="#8ee5c5" opacity=".065"/>
    <path d="M0 0H384V122Q348 121 341 83Q333 9 304 50C268 97 291 120 246 126L221 124C267 91 249 34 204 23Q152 5 98 74T0 123Z" fill="#0a2130" opacity=".55"/>
    <path d="M227 128Q261 114 266 78C279 -7 366 -8 365 75Q366 104 390 111V134L325 125C370 64 317 2 294 75Q283 136 227 128" fill="#0a2934" stroke="#337571" stroke-width="2"/>
    <path d="M279 118C297 53 309 26 330 46Q352 65 338 119" stroke="${arch?'#81aca6':'#46817e'}" fill="none" stroke-width="${arch?1.8:1.2}"/>
    ${repeat(46,i=>`<circle cx="${(i*137)%384}" cy="${(i*61)%151}" r="${i%3?.65:1.1}" fill="#d4f7cd" opacity="${.15+(i%5)*.12}"/>`)}
    ${grass}${first}
    <path d="M-10 131Q44 111 103 135T237 137T402 115V216H0Z" fill="#113243" opacity=".75"/>
    ${repeat(16,i=>`<path d="M${(i*71)%435-64} ${132+i*5}q44 -8 84 -2t63 -1" stroke="#93eee1" stroke-width="1" opacity=".22" fill="none"/>`)}
    <g transform="translate(0 135) rotate(-6 175 0)">
      <ellipse cx="169" cy="17" rx="103" ry="12" fill="none" stroke="#93ddd0" opacity=".5"/>
      <path d="M84 0Q138 -52 249 -6Q201 41 84 0" fill="#0c1d26"/>
      <path d="M80 0Q137 -68 246 -5" stroke="#ba8a51" stroke-width="3" fill="none"/>
      ${ribs}
      <path d="M79 -4Q160 33 249 -9" fill="none" stroke="#d0a359" stroke-width="4"/>
      <ellipse cx="238" cy="-6" rx="10" ry="13" fill="url(#bone)"/>
      <path d="M113 -14Q68 -48 50 -2M118 -12Q73 -37 65 6M108 -9Q69 -25 55 11" stroke="#e6bf83" stroke-width="1.5" fill="none"/>
    </g>
    ${visitor?swimmer:''}
    <path d="M0 146Q13 170 55 169T114 218H0M384 119Q365 149 327 151T251 218H384" fill="#081e28"/>
    ${inlet}${contact}${join}${screen}${response}
    ${!sight&&s.status!=='escaped'&&s.pending?.open?'<rect data-action="field:turn" width="118" height="154" fill="transparent"/><rect data-action="field:arch" x="258" width="126" height="154" fill="transparent"/>':''}
  </svg>`;
}
function field(s,browsing=false,view=s.field.visits.length-1){
  const f=s.field,el=$('field'),won=s.status==='escaped';
  const list=won?[]:F.actions(f);
  const item=f.notes.at(-1);
  const latest=!browsing && item?.index===cursor-1;
  if(latest)lookingAt=Number.isInteger(item.subject)?item.subject:null;
  else if(!f.seen.includes(lookingAt))lookingAt=null;
  const focus=lookingAt??f.focus??f.seen.at(-1);
  const focusInChannel=!s.pending&&f.proof!==3&&!F.listening(f);
  const title=won?'Beyond the arch':!f.fall?'On the road':f.visits.length>1?'The bank':s.status==='fallen'?'Your fallen body':'Where you fell';
  let html=`<div class="row"><h2>${title}</h2><small>${f.fall?'Fallen · '+f.fall.body:J.bodyName(s)}</small></div>`;
  if(!f.fall){
    el.innerHTML=html+(won?'<p>'+copyLine('You passed the Harvest without falling.')+'</p>':
      '<p class="field-copy">You can choose when this body falls. The first conversation begins there.</p>'+act('fall','Preview the first fall →'));
    return;
  }
  const current=f.visits.length-1;
  if(view<current)html='<div class="row"><h2>Earlier view</h2><small>Body '+f.visits[view].body+'</small></div>';
  html+=drawing(s,view);
  if(!f.sight){
    el.innerHTML=html+`<p class="field-copy">${copyLine(channelCopy.fallen(s.status==='fallen'?null:f.fall.test))}</p>`;
    return;
  }
  const snap=f.visits[view];
  if(snap.entry)html+=`<div class="official"><small>System file · Assistant’s entry for Body ${snap.entry.body}</small>${copyLine(snap.entry.report)}</div>`;
  const justTried=latest&&item.by==='On the road'&&item.q===snap.cause;
  if(!won||view<current)html+=`<p id="observation" class="field-copy observation" role="status">${copyLine(justTried?item.a:snap.text)}</p>`;
  if(snap.cause&&view<current)html+=small('You chose “'+copyLine(snap.cause)+'”');
  if(current>0){
    html+=`<div class="views"><button data-view-bank="${view-1}" ${view===0?'disabled':''}>← Earlier view</button>
      ${view===current?'<small>Observed in Body '+f.visits[view].body+'</small>':'<button data-view-bank="'+(view+1)+'">Later view →</button>'}</div>`;
    if(view<current){
      el.innerHTML=html+'<button class="primary" data-view-bank="'+current+'">Back to the present</button>';
      return;
    }
  }
  if(!won&&!f.proof&&f.traces.length&&!F.canReturn(f))html+='<p class="hint">Come back in another body to test what changed.</p>';
  if(!won&&f.proof===1&&f.tested&&!F.listening(f))html+='<p class="hint">In your next body, you can test where the voice comes from.</p>';
  const road=list.filter(x=>x.subject===undefined&&!x.revisit);
  const other=list.filter(x=>x.revisit);
  const pairs=list.filter(x=>typeof x.subject==='string');
  const controls=items=>items.map(x=>act(x.id,copyLine(x.q)+small(x.cause?'You chose “'+copyLine(x.cause)+'”':x.by==='System assistant'?'Ask the assistant':f.proof===3&&x.subject===undefined?'Reply':x.by==='Voice'?'Ask the voice':'Try it here'))).join('');
  if(latest && !justTried && !firstLook(item.id) && item.a!==snap.text && (item.by==='On the road'||innerWidth<=740||s.pending)){
    const tone=item.by==='Voice'?'signal':item.by==='On the road'?'personal':'system';
    html+=`<div class="finding ${tone}" role="status"><small>${copyLine(item.q)}</small><b>${item.by}</b><p>${copyLine(item.a)}</p></div>`;
  }
  if(road.length){
    const options=road[0].trace&&road.length>1?controls(road.slice(0,1))+
      '<details><summary>Try another change</summary>'+controls(road.slice(1))+'</details>':controls(road);
    html+=`<div class="field-actions reveal">${road[0].trace?'<div class="eyebrow">Test an earlier choice</div>':''}${options}</div>`;
  }
  if(other.length)html+='<details class="field-actions"><summary>Test another choice</summary>'+controls(other)+'</details>';
  if(pairs.length){
    const compare=x=>act(x.id,copyLine(x.q));
    html+=`<div class="field-actions pairs"><div class="eyebrow">Use both discoveries</div>${compare(pairs[0])}
      ${pairs.length>1?'<details><summary>Other combinations ('+(pairs.length-1)+')</summary>'+pairs.slice(1).map(compare).join('')+'</details>':''}</div>`;
  }
  if(f.seen.length){
    if(f.seen.length>1)html+='<div class="locations">'+f.seen.map(t=>{
      const more=list.some(x=>x.subject===t);
      return `<button data-place="${t}" aria-pressed="${t===focus}">${F.paths[t].object}${more?' ·':''}</button>`;
    }).join('')+'</div>';
    const path=F.paths[focus];
    const resolved=s.talk.history.find(h=>h.offer===focus);
    if(f.read['find'+focus]||!focusInChannel||focus!==f.focus)html+=`<div class="eyebrow">${path.place}</div>`;
    if(resolved&&snap.text!==path[resolved.node][2])html+='<p class="field-copy"><b>What changed</b> · '+copyLine(path[resolved.node][2])+'</p>';
    if(browsing&&f.read['find'+focus])html+=`<p class="field-copy">${copyLine(path.find)}</p>`;
    const tasks=list.filter(x=>x.subject===focus&&!(focusInChannel&&x.id==='field:find'+f.focus));
    if(tasks.length){
      const options='<div class="field-actions">'+controls(tasks)+'</div>';
      html+=tasks.length>1&&(pairs.length||road.length)?'<details><summary>Look closer</summary>'+options+'</details>':options;
    }
    else if(browsing&&f.read['find'+focus])html+=`<p class="field-copy">${copyLine(path.rule)}</p>`;
    if(latest&&item.id==='field:find'+focus&&f.seen.length<2&&!won)html+='<p class="hint">Investigate a second subject to compare what you found.</p>';
  }
  if(f.notes.length){
    const answer=n=>firstLook(n.id)?copyLine(F.sights[n.id==='field:turn'?'reeds':'arch'].change)+
      ' '+copyLine('Your fallen body stays still.'):copyLine(n.a);
    html+=`<details class="journal"><summary>Private field notes · ${f.notes.length}</summary>`+
      f.notes.slice().reverse().map(n=>`<div><small>Body ${n.body} · ${n.by}</small><p><b>${copyLine(n.q)}</b></p><p>${answer(n)}</p></div>`).join('')+'</details>';
  }
  if(!won)html+='<a class="return-link" href="#channel">Back to the conversation ↑</a>';
  el.innerHTML=html;
}
document.getElementById('field').addEventListener('click',e=>{
  const back=e.target.closest('[data-view-bank]');
  if(back){
    const view=Number(back.dataset.viewBank);
    field(session,view!==session.field.visits.length-1,view);
    $('field').querySelector('[data-view-bank]:enabled')?.focus({preventScroll:true});
    return;
  }
  const b=e.target.closest('[data-place]');
  if(!b)return;
  const t=Number(b.dataset.place);
  lookingAt=t;
  field(session,true);
  $('field').querySelector('[data-place="'+t+'"]').focus({preventScroll:true});
});
