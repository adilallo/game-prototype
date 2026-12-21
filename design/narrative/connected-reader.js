(()=>{
  const $=key=>document.getElementById(key);
  const graph=narrativeGraph(connectedBlueprint);
  const sections=new Map(graph.groups.map(g=>[g.id,g]));
  const scene=$('scene'),historyDialog=$('history');
  let steps=[],preview=false;
  const map=id=>'atlas/?view=connected#'+encodeURIComponent(id);
  function line(n){
    return '<a class="line '+n.role+'" href="'+map(n.id)+'" data-line-id="'+n.id+'" target="_blank" rel="noopener" title="Edit in the Atlas"><small>'+(n.boon?'Boon · '+n.boon:graph.roles[n.role])+'</small>'+copyLine(n.text)+'</a>';
  }
  function render(){
    const {path,turns}=connectedRun(graph,steps);
    steps.length=turns.length-1;
    const nodes=path.map(id=>graph.ids.get(id));
    const last=nodes.at(-1),group=sections.get(last.section),options=turns.at(-1).options;
    const index=group.row,part=group.part;
    $('example').hidden=!preview;
    $('atlas').href=map(last.section);
    $('undo').disabled=!steps.length;
    $('reset').disabled=!steps.length&&!preview;
    const continuing=graph.groups[index-1]?.part===part;
    const boon=nodes.find(n=>n.boon)?.boon;
    let title=index===0?'The first assessment':continuing?'Continuing the conversation':'In another body';
    if(last.section==='discovery')title='Before the next round';
    else if(boon)title=boon+' · '+group.title;
    const firstBoon=sections.get('discovery').row;
    const visible=index<firstBoon&&options[0]?.section!=='discovery'?graph.groups.slice(0,firstBoon):graph.groups;
    let html='<div class="where"><b>'+part+'</b><span>'+title+'</span></div>'+
      '<div class="progress" aria-label="Encounter '+(index+1)+' of '+visible.length+'">'+
      visible.map(g=>'<i class="'+(g.row<=index?'reached':'')+'"></i>').join('')+'</div>';
    const start=nodes.findIndex(n=>n.section===last.section);
    // Keep the question visible across a page break. The transcript contains it once.
    if(continuing)html+='<div class="previous">'+line(nodes[start-1])+'</div>';
    html+=nodes.slice(start).map(line).join('');
    if(options.length>1){
      html+='<div class="choices'+(options[0].role==='action'?' actions':'')+'">'+options.map(n=>'<button data-step="'+n.id+'">'+copyLine(n.text)+'</button>').join('')+'</div>';
    }else if(options.length===1){
      const next=sections.get(options[0].section);
      html+='<button class="continue" data-step="'+options[0].id+'">'+(next.part===part?'Continue':'Next round')+' →</button>';
    }else{
      html+='<footer>End of conversation <button data-finish>Read your transcript</button><button data-reset>Play again</button></footer>';
    }
    scene.innerHTML=html;
    $('guide').hidden=!!index||steps.length>0;
    const changes=new Map(turns.flatMap((t,i)=>i<steps.length&&t.options.length>1?[[t.at,i]]:[]));
    $('log').innerHTML=nodes.map((n,i)=>{
      const g=sections.get(n.section);
      return (nodes[i-1]?.section!==n.section?'<h3>'+g.part+' · '+g.title+'</h3>':'')+
        line(n)+(changes.has(i)?'<button class="change" data-rewind="'+changes.get(i)+'">Change '+(n.role==='action'?'action':'reply')+'</button>':'');
    }).join('');
  }
  function update(){
    render();
    const hash=(preview?'sample/':'')+steps.join(',');
    window.history.replaceState(null,'',location.pathname+(hash?'#'+hash:''));
    scene.focus({preventScroll:true});
    window.scrollTo(0,0);
    if(scene.scrollHeight>innerHeight-100)scene.lastElementChild.scrollIntoView({block:'nearest'});
  }
  function load(){
    const hash=location.hash.slice(1);
    const sample={mask:'m.answer',ghost:'ghost.visit',glitch:'g.hear',occult:'c.nowBoth'};
    const track=hash.match(/^try\/(mask|ghost|glitch|occult)$/)?.[1];
    preview=!!track||hash.startsWith('preview/')||hash.startsWith('sample/');
    steps=hash.startsWith('preview/')?connectedPreview(graph,hash.slice(8))||[]:connectedTranscriptSteps(hash.replace(/^sample\//,'').split(',').filter(Boolean));
    if(track){
      steps=connectedPreview(graph,sample[track]);
      // Start on the final exchange before the player sees what they can do.
      if(track==='ghost')steps.pop();
      update();
      return;
    }
    render();
  }
  function reset(){steps=[];preview=false;update()}
  function review(){historyDialog.showModal();historyDialog.scrollTop=0}
  $('review').onclick=review;
  $('reset').onclick=reset;
  $('undo').onclick=()=>{steps.pop();update()};
  scene.onclick=e=>{
    const b=e.target.closest('button');
    if(!b)return;
    if(b.hasAttribute('data-finish'))return review();
    if(b.hasAttribute('data-reset'))return reset();
    steps.push(b.dataset.step);update();
  };
  $('log').onclick=e=>{
    const b=e.target.closest('[data-rewind]');
    if(!b)return;
    historyDialog.close();steps.length=Number(b.dataset.rewind);update();
  };
  window.addEventListener('hashchange',load);
  drafts.watch(render);
  load();
})();
