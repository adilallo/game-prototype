import {forecasts} from './settlement.js';

// Circular coordinates increase clockwise from the left foot. Both channels
// have the same scale, including the last fifth above the gate.
export function crescent(value, target, projection, mirror=0) {
  const angle = n => 216 + Math.max(0,Math.min(1.25,n / target))*230.4;
  const point = (n,r=80) => [100+Math.sin(angle(n)*Math.PI/180)*r,100-Math.cos(angle(n)*Math.PI/180)*r];
  const arc = (a,b,cls) => b>a ? `<path class="${cls}" d="M${point(a)} A80 80 0 ${angle(b)-angle(a)>180?1:0} 1 ${point(b)}"/>` : '';
  const at = (n,svg) => `<g transform="rotate(${angle(n)} 100 100)">${svg}</g>`;
  const max = target*1.25;
  const next = projection?.end ?? projection?.now;
  const parts = [arc(0,max,'brass'),arc(0,target,'groove'),arc(target,max,'surplus'),arc(0,value,'enamel')];
  if (mirror>0) parts.push(arc(Math.max(0,value-mirror),value,'mirror'));
  if (next>value) parts.push(arc(value,next,'future'));
  if (next<value) parts.push(arc(next,value,'loss'));
  if (projection?.end!=null && projection.now!==next)
    parts.push(at(projection.now,'<path class="tick" d="M100 10V30"/>'));
  const teeth = value>=target ? 0 : 5;
  parts.push(at(target,`<path class="teeth" d="M92 2H108L100 ${20-teeth}Z M92 38H108L100 ${20+teeth}Z"/>`));
  if (next!=null) parts.push(at(next,projection.uncertain ?
    '<path class="fork" d="M100 28V18L94 11M100 18L106 11"/>' : '<circle class="end" cx="100" cy="20" r="5"/>'));
  if (value>max || next>max) parts.push(at(max,'<path class="overflow" d="M103 13L110 20L103 27 M113 13L120 20L113 27"/>'));
  return `<svg class="crescent" aria-hidden="true" viewBox="0 0 200 200">${parts.join('')}</svg>`;
}

export function turnDisplay(app,hud,slots,anchor) {
  const {turn,turns,test,phase} = hud.current;
  const gauge = app.querySelector(':scope > .gauge'), box = app.querySelector(':scope > .turnbox');
  const vital = gauge?.querySelector('.vital');
  // Keep the inscription centred as the player steers the vessel.
  const stamp = app.querySelector('.filed-name:has(.inscribed-rim)');
  if (gauge && stamp) {
    gauge.append(stamp);
    window.PLEB_DISCOVERY.engrave(stamp);
  }
  const parts = slots.filter(x=>x.place==='active');
  const C = window.PLEB_CLARITY;
  let last,resting,tip,pairShown=false;
  // All active parts share a scale, including the projected change. A full
  // rail is not a cap: expand the whole row together for high-value parts.
  const meters=parts.map(({element,hit})=>({
    uid:element.dataset.part, amount:Number(element.dataset.contribution),
    el:hit.querySelector('.part-meter'), hit, reading:hit.getAttribute('aria-description')
  })).filter(m=>m.el);
  function drawParts(plan) {
    const max=Math.max(10,...meters.map(m=>m.amount),...Object.values(plan?.parts||{}));
    for (const {uid,amount,el,hit,reading} of meters) {
      const next=plan?.parts?.[uid] ?? amount;
      el.style.setProperty('--scale',max);
      el.style.setProperty('--worth',amount);
      el.style.setProperty('--start',Math.min(amount,next));
      el.style.setProperty('--change',Math.abs(amount-next));
      el.style.setProperty('--next',next);
      el.classList.toggle('changing',next!==amount);
      el.classList.toggle('decline',next<amount);
      hit.setAttribute('aria-description',reading+(next===amount?'':' · Projected Value '+next));
    }
  }
  drawParts();
  const faceSet = [];
  const hidden = box?.hasAttribute('data-veiled');
  const landed = box?.hasAttribute('data-landed');
  const history = box?.querySelector('.prices')?.textContent || '';
  const labels = () => hud.tips?.labels || {};
  const fresh = key => hud.tips?.enabled && !labels()[key] && !hud.tips?.topics?.[key];
  const clearTip = () => {
    for (const el of app.querySelectorAll('[data-tip]')) {
      if (el.classList.contains('book-control')) el.removeAttribute('aria-description');
      delete el.dataset.tip;
    }
    tip = null;
  };
  function visible(el) {
    if (!el?.isConnected || document.hidden || !el.getClientRects().length || getComputedStyle(el).visibility!=='visible') return false;
    const r=el.getBoundingClientRect();
    return r.top>=0 && r.bottom<=innerHeight && r.left>=0 && r.right<=innerWidth;
  }
  function showTip(key,el,text) {
    if (tip || !fresh(key) || !visible(el) || document.body.classList.contains('sailing') ||
        app.querySelector('dialog[open],.pickbar,.insight:not([hidden]) .routes:not([hidden]),.run-menu[open],.settled,.family-discovery,.exact-reading,.service.aiming') ||
        box?.hasAttribute('aria-busy')) return;
    el.dataset.tip=text;
    tip=key;
    hud.rememberTip?.(key);
    return true;
  }
  function priceTip(node) {
    if (hud.names || node.querySelector('.btn.fatal:not(:disabled)')) return;
    const price = [...node.querySelectorAll('.cost .quantity')].find(el=>
      ['credit','debt','offload','load'].includes(el.dataset.unit) && fresh(el.dataset.unit) && visible(el));
    if (price && showTip(price.dataset.unit,price,C.names[price.dataset.unit])) {
      const trade=price.closest('.trade');
      if (trade && fresh('exchange')) {
        trade.dataset.tip='Cost → effect · One per symbol';
        hud.rememberTip?.('exchange');
      }
    }
  }
  function selected(slot) {
    if (slot || !['roll','hold','goal','book','reserve','arrange'].includes(tip)) clearTip();
    const credit=app.querySelector('.credit[data-reading]');
    if (credit) credit.dataset.reading=credit.getAttribute('aria-label');
    if (slot) {
      priceTip(slot.info);
      if (!test && phase==='act' && slot.info.querySelector('[data-key^="work:"],[data-key^="act:"],[data-key^="rest:"]'))
        showTip('partAction',vital,'Using a part spends an action.');
      const cost=slot.info.querySelector('.cost [data-unit=credit]');
      if (credit && cost && visible(cost)) {
        const action=cost.closest('button')?.querySelector('.verb');
        if (action) credit.dataset.reading=credit.querySelector('.v').textContent+' Credit available. '+
          action.textContent.trim()+' costs '+Math.abs(Number(cost.dataset.change))+'.';
      }
    }
  }
  // Anchor each label to its own public face. Split overlapping labels at
  // the midpoint even when the disc and the stone share the first socket.
  function fitLabels() {
    const pair=faceSet.filter(el=>el.dataset.tip && !el.hidden);
    if (pair.length!==2) return;
    const centers=pair.map(el=>{const r=el.getBoundingClientRect();return r.left+r.width/2;});
    const width=Math.min(innerWidth<940?74:94,innerWidth/2-6);
    const middle=Math.max(width+5,Math.min(innerWidth-width-5,(centers[0]+centers[1])/2));
    pair.forEach((el,i)=>{
      const left=centers[i]<centers[1-i];
      const x=left ? Math.max(3,Math.min(middle-width-2,centers[i]-width/2)) :
        Math.min(innerWidth-width-3,Math.max(middle+2,centers[i]-width/2));
      el.style.setProperty('--caption-width',width+'px');
      el.style.setProperty('--caption-x',x-centers[i]+'px');
    });
  }
  let requested=false;
  function idleTips() {
    if (requested || !hud.tips?.enabled) return;
    requested=true;
    requestAnimationFrame(()=>{
      requested=false;
      if (!gauge?.isConnected || hud.selectionId?.() || tip || hud.current?.replaying ||
          app.querySelector('.status .danger') && phase!=='act') return;
      if (phase==='setup' && !test && !hud.current.ending &&
          showTip('goal',vital,`Fill the arc with Value. Reach the arrows by turn ${turns}.`)) return;
      if (phase==='setup' && !hud.current.ending && turns>3 && turns===hud.current.capacity &&
          showTip('places'+turns,vital,`${turns} open places give you ${turns} turns.`)) return;
      if (['stop','setup','body'].includes(phase) && !hud.current.ending) {
        const voice=app.querySelector('.presence.voice.calling');
        const book=app.querySelector('.book-control');
        if (!voice && hud.bookTip && showTip('book',book,hud.bookTip)) {
          book.setAttribute('aria-description',hud.bookTip);
          setTimeout(()=>{ if (book.isConnected && tip==='book') clearTip(); },6500);
          return;
        }
        const reserve=slots.find(slot=>slot.place==='reserve');
        if (reserve && !hud.tips?.topics?.carry && showTip('reserve',reserve.hit,'Reserve · No value here.')) return;
        if (showTip('arrange',app.querySelector('.arrange'),'Arrange')) return;
        if (phase==='stop') priceTip(app.querySelector('.service') || app);
      }
      if (!box || !faceSet.length || hidden || landed || test || hud.current.ending) return;
      if (turn===turns && showTip('finalTurn',vital,'Last turn. Finish at or past the arrows.')) return;
      if (turn>1 && showTip('turns',vital,`Turn ${turn} of ${turns}. The white bar marks this turn.`)) return;
      const roll=faceSet.find(n=>!n.hidden && n.classList.contains('disc'));
      const check=faceSet.find(n=>!n.hidden && n.classList.contains('stone'));
      const change=roll?.dataset.label;
      const each=(node)=>node.querySelectorAll('.pieces i').length>1?' each':'';
      const rollTip=change==='0' ? 'Value unchanged' : (change?.startsWith('+')?'Gain':'Lose')+' one Value'+(roll?each(roll):'');
      if (roll && check && visible(check) && showTip('roll',roll,rollTip)) {
        pairShown=true;
        check.dataset.tip='Lose one Condition'+each(check);
        fitLabels();
      } else if (!pairShown && !fresh('roll')) showTip('hold',box.querySelector('[data-key=hold]'),'Skip this action');
    });
  }
  hud.idleTips=idleTips;
  hud.clearTip=clearTip;
  app.classList.toggle('named-units',!!hud.names);
  const hold = box?.querySelector('[data-key=hold]');
  hold?.addEventListener('pointerdown',()=>hud.preview(hold));
  function drawHeart(plan) {
    if (!vital) return;
    const q=Number(gauge.dataset.q), target=Number(gauge.dataset.target);
    const reading=[`Value ${q} · Target ${target}`];
    const mirror=Number(gauge.dataset.mirror||0);
    if (mirror) reading.push('Includes '+mirror+' from Mask');
    if (turn && turns) reading.push(`Turn ${turn} of ${turns}`);
    if (turns && !hud.current.ending) reading.push('Reach the gold arrows after the last check on turn '+turns);
    if (plan?.parts) reading.push('Stripes preview changes to Value');
    if (plan?.now!=null && plan.now!==plan.end && plan.now!==q) reading.push('After action '+plan.now);
    if (plan?.end!=null) reading.push('After check '+plan.end);
    if (plan?.reroll) reading.push('New roll unknown');
    if (plan?.uncertain) reading.push('Target may shift');
    if (!plan && resting?.end!=null) reading.push((landed?'End turn':'Hold')+' · '+resting.check+' · End Value '+resting.end);
    if (!plan && resting?.uncertain) reading.push('Target may shift');
    vital.setAttribute('aria-label',vital.dataset.reading=reading.join(' · '));
    const signature=JSON.stringify([q,target,plan?.now,plan?.end,plan?.uncertain]);
    if (signature===last) return;
    last=signature;
    vital.innerHTML=crescent(q,target,plan,mirror)+C.mark('value');
  }
  drawHeart();
  function drawCounters(plan,wear) {
    if (!box) return;
    const busy=box.hasAttribute('aria-busy');
    const board=parts.map(x=>x.element);
    const faces=forecasts(board,false);
    const rolls=faces.filter(x=>!x.check);
    if (plan?.redline) for (const face of rolls) {
      const n=plan.redline[face.uid];
      if (n!=null) face.label=C.signed(n);
    }
    let checks=faces.filter(x=>x.check);
    if (hidden) {
      rolls.push({label:box.dataset.standing||'?',veiled:true});
      checks=[{label:box.dataset.strength?'−'+box.dataset.strength:'?',check:true,veiled:true}];
    } else {
      if (!rolls.length && test!=='open' && !landed) {
        const token=box.querySelector('.prices .rolltoken:last-of-type');
        if (token) rolls.push({label:token.textContent});
      }
      if (plan?.reroll) for (const face of rolls) { if (face.uid!==plan.locked) face.label='?'; }
      else if (plan?.marketShield) for (const face of rolls) {
        if (/^[−-]/.test(face.label)) face.blocked=true;
      }
      if (plan?.hits) {
        const original=checks[0]?.label.replace(/^2×/,'') || (test==='harvest'?'harvest':'−1');
        checks=plan.hits.map(hit=>({uid:String(hit.uid),label:original,check:true,blocked:hit.blocked}));
      }
    }
    for (const slot of parts) {
      const uid=slot.element.dataset.part;
      const hits=(plan?.hits||[]).filter(hit=>String(hit.uid)===uid);
      const risk=hits.reduce((sum,h)=>sum+h.lost,wear[uid]||0);
      const sockets=[...slot.hit.querySelectorAll('.heart.on')].reverse();
      sockets.forEach((socket,i)=>socket.classList.toggle('crack',i<risk));
      slot.element.classList.toggle('targeted',!hidden && !busy && checks.some(c=>c.uid===uid && !c.blocked));
    }
    // One real face per threat. Two hits on one socket share a double point.
    for (let i=checks.length-1;i>0;i--) {
      if (checks[i].uid!==checks[0].uid || checks[i].blocked!==checks[0].blocked) continue;
      checks[0].label='2×'+checks[0].label;
      checks.splice(i,1);
    }
    const counters=busy?[]:[...rolls,...checks];
    faceSet.forEach(el=>el.hidden=true);
    counters.forEach((obj,i)=>{
      let el=faceSet[i];
      if (!el) {
        el=document.createElement('button');
        faceSet.push(el);
      }
      el.hidden=false;
      const {uid,label,check,blocked,veiled}=obj;
      const slot=parts.find(x=>x.element.dataset.part===uid);
      const owner=slot?.element || gauge;
      if (el.parentNode!==owner) owner.append(el);
      el.toggleAttribute('data-neutral',!slot);
      el.className='face '+(check?'stone':'disc')+(blocked?' blocked':'')+
        (veiled?' veiled':'')+(landed&&!check?' parked':'')+(label==='harvest'?' blade':'');
      if (check && checks.some(other=>other!==obj && other.uid===uid) && obj!==checks[0]) el.classList.add('second');
      const who=slot?' · '+window.PLEB_DATA.PARTS[slot.id].name:'';
      const info=veiled && !test ? 'Offload hides this turn.' : veiled?(check?'Aim hidden':'Roll hidden')+(label!=='?'?(check?' · Strength ':' · Standing ')+label:'') :
        (check?(label==='harvest'?'Harvest · Collection':'Check · '+label+' Condition')+(blocked?' · Blocked':''):
          blocked?'Roll '+label+' · Blocked':label==='?' ? 'New roll unknown' : 'Roll '+label+' · '+(landed?'Landed':Number(label)===0?'No change':'Changes Value')+(test==='falling'||test==='unfavourable'?' · '+history:''))+who;
      el.setAttribute('aria-label',el.dataset.reading=info);
      if (el.dataset.label!==label || el.dataset.kind!==(check?'check':'roll')) {
        el.dataset.label=label;
        el.dataset.kind=check?'check':'roll';
        el.innerHTML=C.faceInk(label,check);
      }
      obj.element=el;
    });
    hud.faces=counters;
    idleTips();
    anchor();
    fitLabels();
  }
  hud.drawForecast=(plan,rest,changes,wear)=>{
    resting=rest;
    drawHeart(plan);
    drawParts(plan);
    if (plan?.parts && hud.selectionId?.() && meters.some(m=>m.el.classList.contains('changing')))
      showTip('forecast',vital,'Stripes show how Value would change.');
    for (const bill of app.querySelectorAll('.status .bill')) {
      const amount=changes[bill.dataset.b]||0;
      const slots=[...bill.querySelectorAll('.unit')];
      const n=slots.filter(el=>el.classList.contains('full')).length;
      slots.forEach((el,i)=>{
        el.classList.toggle('pending',i>=n && i<n+amount);
        el.classList.toggle('removing',i<n && i>=n+amount);
      });
    }
    drawCounters(plan || rest,wear);
  };
  idleTips();
  return {selected,clearTip,fitLabels};
}
