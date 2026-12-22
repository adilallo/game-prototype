// The visitor reads public evidence. A copy has no live action, target or RNG.
(() => {
  const E = window.PLEB_ENGINE, D = window.PLEB_DATA, C = window.PLEB_CLARITY;
  const lines = window.PLEB_ATLAS, reader = window.PLEB_CONNECTED;
  const families = window.PLEB_FAMILIES;
  const stamped = s => s.stamp || s.test?.review?.some(Boolean) || s.pastTests?.length;
  const sources = s => s.parts.filter(p => E.isShown(p) && (s.name.own ? p.boon==='mask' :
    [s.name.head,s.name.lead].includes(E.def(p).family)));
  function oldTitle(s) {
    const from = s.renaming?.from;
    return from && !s.name.own && E.nameOf(from.head,from.lead);
  }
  function stamp(s,esc) {
    if (!stamped(s) || s.intro || s.practice || s.over?.win) return '';
    const title = E.nameTag(s).title, before = oldTitle(s);
    if (!title) return '';
    const parts = sources(s);
    return `<button class="filed-name" data-reading data-sources="${parts.map(p=>p.uid).join(' ')}"
      aria-label="${s.name.own ? 'Chosen name' : 'Name filed'} · ${esc(title)}">${esc(title)}
      <template>${before ? esc(before)+' → ' : ''}${esc(title)}<br>${esc(parts.map(p=>E.def(p).name).join(' + '))}
      <br>${s.name.own ? 'Your chosen part supplies this name.' : 'The System names you for the work it expects.'}</template></button>`;
  }
  function observation(s,k,topic) {
    const c=s.way.channel, story=c.connected;
    if (s.practice || s.intro || s.over || c.pending) return;
    // A real unfinished decision always comes first. An inspected sign
    // can share a quiet visit with the optional waking recollection.
    const echo=story?.due?.startsWith('echo.');
    if (story && !echo && reader.actions(c).some(dialogue)) return;
    const title = E.nameTag(s).title, before = oldTitle(s);
    const pair = s.parts.findLast(p => (!families.known(k,topic) || E.def(p).family===topic) && s.parts.some(q=>q.id!==p.id && E.def(q).family===E.def(p).family));
    const family = pair && E.def(pair).family;
    const marked = family && families.known(k,family);
    if (story && (!marked || (echo && topic!==family))) return;
    const clue = family==='Exit' && ['payroll','valve'].every(id=>s.parts.some(p=>p.id===id)) ?
      'The Spool pays. The Valve can refuse the payment.' : families.clues[family];
    let id;
    const recent = (s.test || s.stop)?.recent;
    const fact = {heal:'repair',borrow:'credit',dose:'load',route:'offload',change:'certified'}[recent?.type];
    if (topic==='parts' && stamped(s)) id='parts';
    else if (marked && (topic===family || story)) id='pair';
    else if (before && stamped(s)) id='rename';
    else if (pair && (marked || s.run===1)) id=marked?'pair':'similar';
    else if (fact && (fact!=='certified' || E.byUid(s,recent.uid) && E.has(E.byUid(s,recent.uid),'certified'))) id=fact;
    else if (s.test?.result?.pass) id='passed';
    else if (s.stop?.thing?.id==='heap' && stamped(s)) id='heap';
    else if (recent?.type==='get' && !E.byUid(s,recent.uid)?.shown) id='reserve';
    else if (stamped(s) && title) {
      const both = ['payroll','governor'].every(id=>sources(s).some(p=>p.id===id));
      id = s.name.own ? 'mask' : s.stamp?.guard ? 'guard' : both && s.stamp?.paid ? 'paid' : 'title';
      if (k.observations?.at(-1)?.id===id && s.stamp?.hold) id='hold';
    } else if (s.bodies?.some(b=>b.tag?.title)) id='old';
    if (!id) return;
    const fill = name => reader.display(lines[name+'.'+id]).replace(/\{(title|before|clue|family)\}/g,
      (_,key)=>({title,before,clue,family})[key]);
    return {id,reply:fill('ask'),text:fill('fact'),where:'Body '+s.run+' · Step '+(s.step+1)};
  }

  function instrument(t,esc) {
    const {part,second,track,resolved:done,gain,value,base} = t;
    const name = D.PARTS[part].name, label = t.example ? 'Example' : 'Copy';
    const pair = second ? ' + '+D.PARTS[second].name : '';
    const piece = id => '<span class="replica">'+window.PLEB_ICON(id)+'</span>';
    const units = (n,full) => `<span class="recess${full?' full':''}">${C.mark('value').repeat(n)}</span>`;
    let input='',output='',detail='',speech='';
    if (track==='glitch') {
      const cost = t.cost || D.PARTS[part].work.cost;
      const key = Object.keys(cost).find(k=>cost[k]), amount = cost[key], price = amount+' '+C.names[key];
      input = `<span class="payment" data-price="${key}">${key==='debt'?'+':''}${C.mark(key).repeat(amount)}<small>${C.names[key]}</small></span>`;
      output = units(gain,done)+units(gain,done);
      const spent = key==='debt' ? 'Added '+price : 'Paid '+price;
      detail = done ? '+'+gain+' twice = +'+gain*t.effects+' work this test. '+spent+' once.' :
        (key==='debt'?'Add ':'Pay ')+price+' to Work.';
      speech = spent+' once. '+gain+' Value gained twice, '+gain*t.effects+' total.';
    } else if (track==='mask') {
      output = (done ? '<strong>'+esc(t.name)+'</strong>' : '')+units(base,true)+units(base,done);
      detail = done ? t.name+' · '+base+' → '+value+' printed value.' : base+' printed value.';
    } else {
      input = '<span class="face stone flat"><span>1</span></span>';
      if (second) {
        input += '<span class="wear">'+t.condition+C.mark('cond')+'</span>';
        output = units(D.PARTS[part].value,true)+'<b>'+(t.bound?'⛓':'·')+'</b>'+units(D.PARTS[second].value,true);
        detail = name+' at '+t.condition+' Condition. Both count for '+value+' Value.';
      } else {
        output = units(value,true)+'<span class="seal">'+(t.certifiable?'✓':'⊘')+' Certify</span>';
        detail = (done ? 'Check skipped. Cannot certify. ' : 'Check pending. ')+value+' Value.';
      }
    }
    if (done || track!=='glitch') output+='<small class="output-name">Value</small>';
    const rule = lines['boon.'+track+'.v1'].text;
    const reading = detail+(done?' '+rule:'');
    const announce = name+pair+' '+label.toLowerCase()+'. '+(speech||detail)+' Your body is unchanged.';
    return `<div class="instrument-copy ${track}${done?' done':''}" data-specimen="${part}" data-second="${second||''}"
      data-effect="${done?track:''}" data-broken="${t.condition===0}" data-announce="${esc(announce)}">
      <div class="copy-label">${esc(name+pair)} <small>· ${label}</small></div>
      <div class="machine" aria-hidden="true">${input}${piece(part)}${second?piece(second):''}</div>
      <details><summary role="button" aria-label="${esc(detail)} Inspect output"><span class="output" aria-hidden="true">${output}</span></summary>
      <p>${esc(reading)}</p></details></div>`;
  }
  function play(chat) {
    const copy=chat?.querySelector('.instrument-copy.done');
    if (!copy) return;
    copy.classList.remove('playing');
    void copy.offsetWidth;
    copy.classList.add('playing');
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      copy.started=performance.now();
      copy.dispatchEvent(new CustomEvent('play-copy',{bubbles:true}));
    }
    return copy.dataset.announce;
  }
  const dialogue = a => a.at==='channel' && (a.type==='read' || a.type==='ask-assistant' ||
    (a.type==='reply' && !['restart','discover'].includes(a.id)));
  function render(s,speaker,conversation,ctx,frame) {
    const {known,actions,awards,esc,glyph,assignment,topic} = ctx;
    const story=s.way.channel.connected, last=story?.log.at(-1);
    const lore=observation(s,known,topic);
    const available = actions.some(dialogue) || lore || (reader.discovering(story) && story.intro.learned);
    const calling = reader.calling(s);
    const road = !speaker && !s.over?.win && available ? `<button class="presence voice${calling?' calling':''}"
      data-ui="voice" aria-label="Talk to the Voice" aria-haspopup="dialog"><span class="strands"></span></button>` : '';
    if (!speaker) return road;
    const button = a => `<button data-key="${esc(a.key)}" data-atlas-choice="${esc(a.id)}">${esc(a.label)}</button>`;
    const boons = speaker==='boons';
    let title=boons ? 'Boons' : 'The Voice', body='';
    if (assignment) {
      title='Permanent assignment';
      const [question,...lines]=assignment.lines;
      body='<h2>'+esc(question)+'</h2>'+lines.map(line=>'<p>'+esc(line)+'</p>').join('')+
        '<button data-ui="confirm-assign">Assign permanently</button><button data-ui="cancel-assign">Cancel</button>';
    } else if (boons) body=awards();
    else if (conversation?.fact || conversation?.observation) {
      if (conversation?.observation) body='<h2>'+esc(conversation.observation.text)+'</h2>';
      else {
        body='<button data-ui="observe">'+esc(conversation.fact.reply)+'</button>';
        const resume=actions.find(a=>(a.id==='restart' && reader.discovering(story)) ||
          a.id==='v.switch' || a.id?.startsWith('echo.'));
        if (resume) body+=button(resume);
        if (!s.way.channel.quietVoice && !story?.intro?.silent) body+='<button data-ui="quiet-voice">Don’t call me again</button>';
      }
    } else if (story.due==='record') {
      body=button({...actions.find(a=>a.type==='read'),label:lines.record.text});
    } else if (last?.role==='boon' && !story.accept) {
      title=last.recognised?'Already learned':'Ability';
      const track=lines[last.id].boon;
      body='<h2>'+esc(track)+' learned</h2>'+awards(track.toLowerCase());
      if (!reader.discovering(story)) body+=actions.filter(a=>a.type==='reply' && a.id!=='restart').map(button).join('');
    } else {
      const copy=reader.discovering(story) && !story.bridge && (story.pendingSample || reader.specimen(story));
      if (copy) {
        if (!copy.resolved || last.id.startsWith('return.')) body='<h2>'+esc(reader.display(last))+'</h2>';
        body+=instrument(copy,esc);
      } else if (last?.id==='v.remember') {
        body='<h2>Remembered</h2>';
      } else {
        if (last?.role==='system') title='System record';
        body=frame(story,esc,glyph);
      }
      const replies=actions.filter(a=>dialogue(a) && a.type!=='read' && a.id!=='restart');
      const primary=replies.filter(a=>!['v.switch','v.another'].includes(a.id));
      const back=replies.filter(a=>!primary.includes(a));
      body+=primary.map(button).join('');
      if (copy?.resolved) body+='<div class="copy-nav"><button data-ui="replay-copy">↻ Replay</button>'+back.map(button).join('')+'</div>';
      else body+=back.map(button).join('');
      const silence=actions.find(a=>a.id==='v.silence');
      if (silence && !s.way.channel.quietVoice) body+=button(silence);
    }
    return `<dialog class="encounter ${boons?'boons':'voice'} visitor" id="channel" aria-labelledby="speaker">
      <section><header><b id="speaker">${title}</b><button data-ui="chat" aria-label="Close" autofocus>×</button></header>
      ${body}<span class="copy-status" role="status" aria-atomic="true"></span></section></dialog>`;
  }
  window.PLEB_DISCOVERY={stamp,observation,render,dialogue,play};
})();
