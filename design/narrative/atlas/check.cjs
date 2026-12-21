// Coverage checks against the authoring tables, independent of any example run.
const assert=require('node:assert/strict');
const C=require('../conversation.js'),F=require('../discoveries.js');
const J=require('../journey.js'),copy=require('../channel-copy.js');
const graph=require('./replay-fixture.cjs');
const current=graph(C,F,J,copy);
const G=graph(C,F,J,copy,require('./three.js'));
// The comparison adds the prototype only. Neither map should ever mix in
// the retired deal, its callbacks, or its different fall and boon rules.
for(const board of [current,G]){
  assert.ok(!board.groups.some(g=>['old','earlier'].includes(g.id)));
  assert.ok(![...board.ids.keys()].some(id=>/^(deal$|via\.|echo\.|recall\.|earlier\.|linked\.|old\.)/.test(id)));
  assert.ok(!board.edges.some(e=>e.conditions.some(c=>/earlier layout|dealt options/i.test(c))));
}
assert.ok(!current.groups.some(g=>g.part==='3D prototype'));
assert.ok(!current.ids.has('3d.prompt.fall.0'));
assert.ok(G.ids.has('3d.prompt.fall.0'));
const connected=new Set([current.ids.get('opening')]);
for(const n of connected)for(const e of [...n.incoming,...n.outgoing]){
  connected.add(e.a);connected.add(e.b);
}
assert.equal(connected.size,current.nodes.length);
for(const id of ['route','boon','callback','last','silent','overcome','follow','pause','six','connection']){
  assert.ok(!Object.hasOwn(J.examples,id));
}
console.log('Saved-route fixture passed. '+current.nodes.length+' cards, '+current.edges.length+' links, '+current.groups.length+' sections.');
const data=require('./journey-text.js');
const unique=new Set(G.nodes.map(n=>n.text));
assert.equal(unique.size,G.nodes.length);
assert.equal(new Set(G.groups.map(g=>g.id)).size,G.groups.length);
assert.equal(G.groups.flatMap(g=>g.nodes).length,G.nodes.length);
const node=id=>{assert.ok(G.ids.has(id),id);return G.ids.get(id)};
const connects=(a,b)=>assert.ok(node(a).outgoing.some(e=>e.b===node(b)),a+' → '+b);
const has=text=>assert.ok(unique.has(text),text);
for(const n of G.nodes){
  assert.ok(n.text.trim());
  assert.doesNotMatch(n.text,/\b(?:undefined|NaN)\b/);
  assert.equal(n.outgoing.length,new Set(n.outgoing.map(e=>e.b)).size);
  for(const e of n.outgoing){
    assert.ok(e.b.incoming.includes(e));assert.ok(e.conditions.length);
  }
}
const reached=new Set([node('opening')]);
for(const n of reached)for(const e of [...n.incoming,...n.outgoing]){reached.add(e.a);reached.add(e.b)}
assert.equal(reached.size,G.nodes.length);
for(const [k,[q,a,follow]] of Object.entries(C.lines)){
  has(q);has(a);connects('say.'+k,'say.'+k+'.a');
  for(const next of follow)connects('say.'+k+'.a','say.'+next);
  for(const [t,words] of Object.entries(C.entrances[k]??{})){
    const id='entry.'+k+'.'+t;
    words.forEach(has);connects('say.'+k+'.a',id);
  }
}
for(const [k,[t,a,b]] of Object.entries(C.middles)){
  has(a);has(b);
  for(const stage of ['A','B']){
    const id='track.'+t+'.'+stage;
    connects('say.'+k+'.a',id+'.'+k);
    connects(id+'.'+k,id+'.a');
  }
}
for(const [k,[text]] of Object.entries(C.memories)){
  has(text);connects('say.'+k+'.a','remember.'+k);
}
for(const [t,p] of F.paths.entries()){
  for(const stage of ['Start','A','B','A1','A2','B1','B2']){
    const id='track.'+t+'.'+stage;
    if(stage==='B'){
      assert.ok(!current.ids.has(id));
      p.B.slice(1).forEach(has);
      for(const u of Object.keys(F.bridges[t]))connects(id+'.bridge.'+u,id+'.a');
      const used=[...Object.values(F.bridges[t]),...Object.values(C.middles).filter(a=>a[0]===t).map(a=>a[2])];
      assert.equal(current.nodes.some(n=>n.text===p.B[0]),used.includes(p.B[0]));
    }else{
      p[stage].forEach(has);
      connects(id,id+'.a');
    }
    if(stage.length===2)connects(id+'.a','boon.'+t);
  }
  for(const s of [p.inspect,p.find,p.ask,p.system,p.press,p.voice,p.rule,...p.trial,...F.challenges[t]])has(s);
  for(const s of Object.values(C.short[t]))has(s);
  for(const s of Object.values(F.bridges[t]))has(s);
}
for(const [pair,words] of Object.entries(F.pairs)){
  words.forEach(has);
  for(const k of pair)connects('find.'+k+'.a','pair.'+pair);
}
for(const [key,scene] of Object.entries(data.scenes)){
  has(scene.ask||data.draft[key]);
  for(const [track,words] of Object.entries(scene)){
    if(track==='ask')continue;
    const id='3d.'+key+'.'+track;
    connects('3d.'+key,id);connects(id,id+'.a');
    if(words[2])connects(id+'.a','3d.'+words[2]);
    if(words[3])connects(id+'.alt',id+'.alt.a');
  }
}
for(const [,questions,answers] of Object.values(data.topics))[...questions,...answers].forEach(has);
for(const variants of Object.values(data.road))Object.values(variants).flat().forEach(has);
for(const point of Object.values(data.challenges))
  for(const list of Object.values(point))for(const [,a,b] of list){has(a);has(b)}
assert.equal(node('say.company').incoming.length,4);
connects('say.company.a','say.slow');connects('say.company.a','say.companyOnly');
connects('say.company.a','track.1.A.company');connects('say.company.a','track.1.B.company');
console.log('3D comparison passed. '+G.nodes.length+' unique cards, '+G.edges.length+' connections, '+G.groups.length+' sections.');

// Edits are shared by original wording. A rewritten line never becomes a
// second lookup, even when the replacement is another card's exact text.
{
  const copyDrafts=require('../drafts.js');
  const storage=new Map([['unrelated','keep']]);
  const store=()=>({
    get length(){return storage.size},key:i=>[...storage.keys()][i],
    getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)
  });
  const draft=copyDrafts(store),stale=copyDrafts(store);
  const q=node('say.company').text,a=node('say.company.a').text;
  const line='He said "<b>hello</b>" & left.\nAnother line.';
  draft.save(q,q,a);draft.save(a,a,line);
  const refreshed=copyDrafts(store);
  assert.equal(refreshed.display(q),a);
  assert.equal(refreshed.display(a),line);
  assert.match(refreshed.html(a),/&lt;b&gt;hello&lt;\/b&gt;&quot; &amp;/);
  assert.throws(()=>stale.save(q,q,'Other edit'),/another tab/);
  assert.throws(()=>draft.save(q,a,'   '),/Enter some text/);
  const template='You said, “{previous reply}”';
  assert.throws(()=>draft.save(template,template,'Missing'),/placeholder/);
  draft.save(template,template,'Earlier you asked “{previous reply}”');
  assert.equal(draft.display('You said, “'+q+'”'),'Earlier you asked “'+a+'”');
  draft.save(q,a,q);
  assert.equal(copyDrafts(store).get(q),q);
  assert.equal(storage.get('unrelated'),'keep');
  assert.ok(copyDrafts(()=>{throw Error()}).error);
}
{
  const routes=require('../routes.js')(C,F,J,copy);
  const replay=path=>J.replay(path,101,0,0,true);
  const active=new Set(current.nodes.map(n=>n.text));
  const trace=require('./trace.js');
  assert.deepEqual(new Set(routes.keys()),active,'Every current card needs a playable route');
  for(const [text,path] of routes){
    replay(path);
    const steps=trace(text,path,J,F,copy);
    assert.equal(steps.at(-1).text,text);
    for(const [i,step] of steps.entries()){
      assert.ok(active.has(step.text),step.text);
      assert.ok(step.at<=(path.length)&&step.at>=(steps[i-1]?.at??0));
    }
  }
  for(const id of ['subject.0','subject.1','subject.2','subject.3','listen.next'])assert.ok(!current.ids.has(id));
  const route=id=>routes.get(node(id).text);
  assert.equal(replay(route('opening')).pending.prompt,F.first);
  assert.equal(replay(route('fall')).assistant,node('fall').text);
  assert.equal(replay(route('say.company.a')).pending.turns.at(-1).a,node('say.company.a').text);
  for(const key of Object.keys(C.lines))assert.ok(route('say.'+key+'.a'),key);
  for(const t of F.paths.keys()){
    const {field}=replay(route('rule.'+t));
    assert.ok(field.seen.includes(t)&&field.seen.length>1&&field.read['find'+t]);
    assert.ok(!F.actions(field).some(item=>item.subject===t));
    for(const ending of ['A1','A2','B1','B2']){
      const state=replay(route('track.'+t+'.'+ending+'.a'));
      assert.equal(state.talk.history.at(-1).node,ending);
      assert.equal(state.talk.history.at(-1).offer,t);
      const id='carry.'+t+'.'+ending;
      const path=route(id),next=replay(path),answer=next.talk.history.at(-1);
      const key=next.talk.history.findLast(h=>h.node===ending[0]).turns.at(-1).key;
      assert.equal(answer.node,ending);
      assert.equal(answer.prompt,C.details[key][ending[0]==='A'?2:3]);
      assert.equal(answer.answeredBody,5);
      assert.equal(next.body,6);
      assert.ok(next.signs[t]);
      assert.equal(next.talk.counts[t],3);
      assert.equal(next.field.tested,String(t));
      assert.equal(next.field.pairs.length,ending[0]==='B'?1:0);
      const steps=trace(node(id).text,path,J,F,copy);
      assert.ok(steps.some(s=>s.text===C.lines[C.asides[t]][1]));
      assert.ok(steps.some(s=>s.text===copy.powers[t]));
      assert.equal(steps.at(-1).body,6);
      connects('boon.'+t,id);
    }
  }
  const escaped=Array(6).fill('pass');
  assert.throws(()=>replay(['outside:enter']));
  assert.throws(()=>replay([...escaped,'outside:touch']));
  for(const choice of [['pay'],['play','stop','take'],['play','wait','take']]){
    for(const last of ['go','touch']){
      const path=[...escaped,...['enter',...choice,last].map(k=>'outside:'+k)];
      const s=replay(path);
      assert.equal(s.outside,last);
      assert.deepEqual(F.outsideOptions(s),[]);
      delete s.outside;
      assert.deepEqual(s,replay(escaped),'The optional scene must leave the completed run intact');
    }
  }
  console.log('Text edits and '+routes.size+' playthrough starting points passed.');
}
