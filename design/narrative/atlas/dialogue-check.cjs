// The current Atlas and reader consume only the spoken exchanges.
const assert=require('node:assert/strict');
const {blueprint,framework,recollections,returnLine,recalledLine,availableReply,continuations,speakerNames}=require('../framework.js');
const graph=require('./graph.js');
const g=graph(blueprint);
const lines=framework.flatMap(scene=>scene.lines);
const ids=new Set(lines.map(([id])=>id));
assert.equal(ids.size,lines.length);
assert.deepEqual(new Set(g.ids.keys()),ids);
assert.deepEqual(new Set(g.nodes.map(n=>n.text)),new Set(lines.map(row=>row[2])));
assert.deepEqual([...new Set(g.groups.filter(s=>s.part==='Opacity').map(s=>s.title.split(' · ')[0]))],['Mask','Ghost','Glitch','Occult']);
const link=(a,b)=>assert.ok(g.ids.get(a).outgoing.some(e=>e.b===g.ids.get(b)),a+' → '+b);
for(const scene of framework){
  const entries=continuations(scene);
  for(const [from,to] of entries)link(from,to);
  if(scene.follows){
    const prior=framework.find(s=>s.id===scene.follows);
    const nonterminal=new Set(prior.lines.flatMap(row=>row[3]));
    assert.deepEqual(entries.map(([id])=>id),prior.lines.map(row=>row[0]).filter(id=>!nonterminal.has(id)));
  }
  const visited=new Set();
  for(const [key,role,text,parent] of scene.lines){
    assert.ok(speakerNames[role]);
    assert.equal(g.ids.get(key).text,text);
    if(parent){
      for(const from of [parent].flat()){
        assert.ok(visited.has(from),key+' has no earlier parent in this exchange');
        link(from,key);
      }
    }else if(visited.size||entries.length)assert.ok(entries.some(([,to])=>to===key),key+' has no entry');
    visited.add(key);
    if(role==='system')assert.doesNotMatch(text,/\b(voice|player|environment|previous|last time|source)\b/i);
  }
}
for(const [from,to] of [['less','useful'],['all','result'],['why','private'],['fun','easy']]){
  link('mask.'+from,'audience.'+to);
  assert.equal(g.ids.get('audience.'+to).incoming.length,1);
}
for(const answer of ['pass','fail','hard','you','place'])link('again.'+answer,'again.later');
link('again.now','again.ask');
assert.equal(g.ids.get('again.keep').outgoing.length,0);
for(const [answer,follow] of [['right','guess'],['half','question'],['credit','show'],['practice','learn']]){
  const from='ghost.'+answer,to='between.'+follow;
  assert.deepEqual(g.ids.get(from).outgoing.map(e=>e.b.id),[to]);
  assert.deepEqual(g.ids.get(to).incoming.map(e=>e.a.id),[from]);
}
// Even a player who keeps both reasons private gets to choose the next subject.
for(const end of ['proud','worth','talk','now','leave','private'])link('reward.'+end,'own.ask');
assert.deepEqual(g.ids.get('own.again').outgoing.map(e=>e.b.id),['own.ask']);
assert.equal(g.ids.get('own.know').outgoing.length,0);
link('own.ask','own.retreat');
link('own.miss','own.matter');
for(const end of ['decide','wrong'])link('own.matter','own.'+end);
link('own.share','own.askBack');
for(const scene of framework.filter(s=>s.id.startsWith('ghost')||s.id.startsWith('occult'))){
  for(const [key,role] of scene.lines){
    assert.notEqual(role,'system');
    const replies=g.ids.get(key).outgoing;
    if(replies.length>1)assert.ok(replies.every(e=>e.b.role==='you'));
  }
}
const other=framework.find(s=>s.id==='glitch-other');
const options=g.ids.get('other.which').outgoing.map(e=>e.b.id);
assert.equal(options.length,3);
for(const [answer,excluded] of [['before','value'],['keep','exit'],['unsure','wait']]){
  const shown=new Set(['glitch.'+answer]);
  const choices=options.filter(id=>availableReply(other,id,shown));
  assert.deepEqual(choices,options.filter(id=>id!=='other.'+excluded));
  assert.equal(choices.length,2);
}
for(const answer of ['beat','find','where','back','waitFor','leave']){
  const recalled='surprise.'+answer;
  assert.deepEqual(g.ids.get(recalled).incoming.map(e=>e.a.id),['other.'+answer]);
  link(recalled,'surprise.player');
}
for(const end of ['pleasure','more'])link('surprise.'+end,'next.try');
assert.deepEqual(framework.filter(s=>s.id.startsWith('glitch')).flatMap(s=>
  s.lines.filter(row=>row[1]==='system').map(row=>row[0])),['glitch.end']);
// The voice speaks only the requested greeting. Every response can end the fiction.
for(const request of ['found','far','go']){
  assert.deepEqual(g.ids.get('words.'+request).outgoing.map(e=>e.b.id),['heard.'+request]);
}
link('heard.yours','heard.prompt');
for(const end of ['both','view','we','you','mine','prompt','company'])link('heard.'+end,'ritual.ask');
link('ritual.ask','ritual.stop');
link('ritual.stop','ritual.agree');
for(const [choice,follow] of [['agree','stopped'],['cant','choose'],['free','play'],['hope','glad'],['assess','question']]){
  assert.deepEqual(g.ids.get('after.'+follow).incoming.map(e=>e.a.id),['ritual.'+choice]);
}
link('after.stopped','after.attention');
link('after.attention','after.keep');
link('after.off','after.sound');
link('after.sound','after.places');
const first=framework[0].lines;
const leaves=first.filter(([id])=>!first.some(row=>row[3]===id));
assert.deepEqual(new Set(leaves.map(row=>row[0])),new Set(Object.keys(recollections)));
for(const [from,to] of Object.entries(recollections)){
  link(from,'record');
  link(from,to);
  link('remember',to);
  link(to,'benefit.ask');
  assert.equal(g.ids.get(to).role,'voice');
}
for(const [answer,follow,expected] of [
  [undefined,undefined,'unsaid'], ['private',undefined,'unsaid'],
  ['worth',undefined,'unsaid'],['worth','yes','yes.again'],
  ['worth','higher','higher.again'], ['purpose',undefined,'work.again'],
  ['private','yes','unsaid'], ['purpose','higher','work.again']
]){
  const picked=new Map([['opening',answer],['believe',follow]]);
  assert.equal(returnLine(picked),expected);
  assert.equal(recalledLine('remember',picked),expected);
  const response=recalledLine('asking.interest',picked);
  assert.equal(response,answer==='purpose'?'asking.job':'asking.view');
  link('asking.interest',response);
}
link('work','asking.job');
link('benefit.outside','benefit.talk');
link('benefit.talk','asking.you');
assert.doesNotMatch(g.ids.get(recollections.private).text,/want|meant|trying|purpose|intended/i);
const comparison=graph(blueprint,require('./three.js'));
assert.equal(g.ids.has('3d.prompt.fall.0'),false);
assert.ok(comparison.ids.has('3d.prompt.fall.0'));
for(const [id,card] of g.ids)assert.equal(comparison.ids.get(id).text,card.text);
console.log('Current dialogue passed. '+g.nodes.length+' lines in '+framework.length+' exchanges. All choices, returns and shared text checked.');
