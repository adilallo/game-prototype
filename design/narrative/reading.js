// A script reader. Follow the current choices, including linked exchanges.
(()=>{
  const $=id=>document.getElementById(id);
  const script=$('script'),picked=new Map();
  const parents=new Map(),next=new Map(),repeating=new Set();
  for(const scene of framework){
    const links=continuations(scene);
    for(const [from] of links)next.set(from,scene);
    for(const [key,,,from] of scene.lines){
      const incoming=links.filter(([,to])=>to===key).map(([id])=>id);
      parents.set(key,from||(incoming.length>1?incoming:incoming[0]));
    }
  }
  function resetFrom(key){
    const reset=new Set([key]);
    for(const [id,parent] of parents)if([parent].flat().some(p=>reset.has(p)))reset.add(id);
    for(const id of reset){
      picked.delete(id);
      repeating.delete(id);
    }
    // A revised first answer can change which follow-up is available.
    if(key==='opening')picked.delete('asking.job');
  }
  let trying=new URLSearchParams(location.search).get('mode')==='try';
  document.querySelector('nav').innerHTML=framework.map(s=>'<a href="#'+s.id+'">'+s.title+'</a>').join('');
  function line([id,role,text]){
    return '<a class="line '+role+'" id="'+id+'" href="atlas/#'+id+'" title="Edit this line in the Atlas">'+
      '<small>'+speakerNames[role]+'</small><span>'+copyLine(text)+'</span></a>';
  }
  function sceneText(scene,shown){
    if(scene.after&&!shown.has(scene.after)){
      return '<button data-start="'+scene.after+'">Start here from Who benefits? →</button>';
    }
    const entry=continuations(scene).find(([from])=>shown.has(from));
    if(trying&&scene.follows&&!entry){
      const prior=framework.find(s=>s.id===scene.follows);
      return '<a class="continue" href="#'+prior.id+'">Choose a reply in '+prior.title+' ↑</a>';
    }
    const children=new Map(),joins=[];
    for(const row of scene.lines){
      const parent=row[3];
      if(Array.isArray(parent)){joins.push(row);continue}
      if(trying&&scene.recalls&&!parent&&row[0]!==entry[1])continue;
      if(trying&&!availableReply(scene,row[0],shown))continue;
      if(!children.has(parent))children.set(parent,[]);
      children.get(parent).push(row);
    }
    function show(row,level){
      shown.add(row[0]);
      return line(row)+read(row[0],level);
    }
    function read(parent,level=0){
      const rows=children.get(parent);
      if(!rows){
        const continuation=next.get(parent);
        return continuation&&!continuation.follows?'<a class="continue" href="#'+continuation.id+'">Continue to '+continuation.title+' ↓</a>':'';
      }
      const branch=row=>show(row,level+(rows.length>1?1:0));
      // A change of listener can apply to the whole set of replies.
      const shared=parent&&rows[0][4]&&rows.every(row=>row[4]===rows[0][4])?rows[0][4]:'';
      const cue=shared?'<div class="cue">'+shared+'</div>':'';
      if(rows.length===1)return cue+branch(rows[0]);
      if(trying){
        const recalled=recalledLine(parent,picked);
        if(recalled)return branch(rows.find(r=>r[0]===recalled));
        const selected=rows.find(r=>r[0]===picked.get(parent));
        if(selected)return cue+'<button class="change" data-change="'+parent+'">Change reply</button>'+branch(selected);
        return cue+'<div class="choices">'+rows.map(([id,,text])=>'<button data-parent="'+parent+'" data-id="'+id+'">'+copyLine(text)+'</button>').join('')+'</div>';
      }
      return cue+'<div class="fork" style="--count:'+rows.length+'">'+rows.map((row,i)=>
        '<div><div class="cue">'+((!shared&&row[4])||(level?'Reply '+(i+1):'Option '+String.fromCharCode(65+i)))+'</div>'+branch(row)+'</div>').join('')+'</div>';
    }
    let html=scene.cue?'<div class="cue">'+scene.cue+'</div>':'';
    if(trying&&scene.repeat&&repeating.has(scene.repeat.to)){
      html+=line(scene.lines.find(r=>r[0]===scene.repeat.from))+show(scene.lines.find(r=>r[0]===scene.repeat.to),0);
    }else html+=read();
    for(const row of joins)if(row[3].some(id=>shown.has(id))){
      html+=(trying?'':'<div class="cue">After any of these lines</div>')+show(row,0);
    }
    const later=scene.lines.map(([id])=>shown.has(id)&&next.get(id)).find(s=>s?.follows);
    if(later)html+='<a class="continue" href="#'+later.id+'">Continue to '+later.title+' ↓</a>';
    return html;
  }
  function render(){
    $('all').setAttribute('aria-pressed',!trying);
    $('tryIt').setAttribute('aria-pressed',trying);
    $('hint').textContent=trying?'Choose a reply. The voice can return to your earlier answers. Use Change reply to try a different path.':
      'Alternatives appear together. Select a line to edit it in the Atlas.';
    const shown=new Set();
    script.innerHTML=framework.map(scene=>'<section id="'+scene.id+'"><h2>'+scene.title+'</h2>'+sceneText(scene,shown)+'</section>').join('');
  }
  function setMode(mode){
    trying=mode;
    render();
    // A link into a later exchange should survive the shorter reply view.
    const target=$(location.hash.slice(1));
    if(target)target.scrollIntoView({block:'start'});
  }
  $('all').onclick=()=>setMode(false);
  $('tryIt').onclick=()=>setMode(true);
  script.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    const {parent,id,change,start}=b.dataset;
    const repeat=framework.find(s=>s.id===b.closest('section').id).repeat;
    if(repeat&&id===repeat.from){
      resetFrom(repeat.to);
      repeating.add(repeat.to);
      render();
      $(id).scrollIntoView({block:'center'});
      script.querySelector('[data-parent="'+repeat.to+'"]').focus({preventScroll:true});
      return;
    }
    if(start){
      // The shortcut selects the same path as choosing the preceding replies.
      const path=[];
      for(let key=start;parents.get(key);key=parents.get(key))path.push([parents.get(key),key]);
      resetFrom(path.at(-1)[0]);
      for(const [from,to] of path)picked.set(from,to);
      render();
      $(next.get(start).id).scrollIntoView();
      return;
    }
    const anchor=parent||change;
    const before=$(anchor).getBoundingClientRect().top;
    if(change)resetFrom(change);
    else picked.set(parent,id);
    render();
    window.scrollBy(0,$(anchor).getBoundingClientRect().top-before);
    (id?$(id):script.querySelector('[data-parent="'+anchor+'"]'))?.focus({preventScroll:true});
  };
  render();
  drafts.watch(render);
  const target=location.hash.slice(1);
  if(target)$(target)?.scrollIntoView({block:'center'});
})();
