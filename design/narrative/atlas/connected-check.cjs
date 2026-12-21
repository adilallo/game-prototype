// Follow dialogue edges only. No game, seeds, scoring or browser storage.
const assert=require('node:assert/strict');
const {blueprint}=require('../framework.js');
const {connectedBlueprint,connectedReplies,connectedRun,connectedPreview,connectedTranscriptSteps}=require('../connected.js');
const build=require('./graph.js');
const individual=build(blueprint),g=build(connectedBlueprint);
assert.equal(g.groups.length,13);
assert.equal(g.nodes.length,g.ids.size);
assert.deepEqual([...new Set(g.groups.map(group=>group.part))],['Round 1','Round 2','Round 3','Round 4','Round 5','Round 6']);
for(const n of g.nodes){
  if(n.shared)assert.equal(n.text,individual.ids.get(n.id).text);
  if(n.recall)assert.ok(g.ids.has(n.recall));
  const steps=connectedPreview(g,n.id);
  assert.ok(steps,'Missing preview for '+n.id);
  const {path}=connectedRun(g,steps);
  assert.ok(path.includes(n.id),n.id);
  assert.equal(g.ids.get(path.at(-1)).section,n.section);
}
const visited=new Set(),links=new Set();
const sections=new Map(g.groups.map(s=>[s.id,s.row]));
function follow(n,path){
  assert.ok(!path.includes(n.id));
  visited.add(n.id);
  const here=[...path,n.id];
  const choices=connectedReplies(n,here);
  const offered=id=>choices.some(c=>c.id===id);
  // A detour leaves a question open only if the player actually heard it.
  if(n.id==='c.past'||n.id==='c.experiment')assert.equal(offered('g.visit'),here.includes('c.tellMe'));
  if(n.id==='g.ask'){
    assert.equal(offered('g.place'),here.includes('worth'));
    assert.equal(offered('g.worth'),here.includes('purpose'));
  }
  if(n.id==='m.ask'){
    assert.equal(offered('m.visit'),here.includes('again.test'));
    assert.equal(offered('m.test'),here.includes('again.visitor'));
  }
  if(n.id==='m.report'||n.id==='m.guest'){
    assert.equal(here.includes('again.test'),n.id==='m.report');
    assert.equal(here.includes('again.visitor'),n.id==='m.guest');
    assert.ok(here.includes('again.now'));
  }
  if(n.id==='mask.who'){
    assert.equal(offered('mask.again'),here.includes('again.visitor'));
    assert.equal(offered('mask.tester'),here.includes('again.test'));
  }
  if(n.id==='mask.again'||n.id==='mask.tester'){
    assert.equal(offered('mask.order'),here.includes('again.now'));
  }
  if(n.id==='ghost.quiet')assert.ok(here.includes('c.stillHere')&&here.includes('c.firstThought'));
  if(n.id==='glitch.once'){
    assert.equal(choices.length,2);
    assert.ok(offered('glitch.turn'));
    for(const answer of ['worth','purpose','private'])assert.equal(offered('glitch.'+answer),here.includes(answer));
  }
  if(n.id==='occult.unscripted'){
    assert.equal(offered('occult.singular'),here.includes('c.speak'));
    assert.equal(offered('occult.invitation'),here.includes('c.release'));
  }
  if(n.id==='g.listen'){
    assert.equal(offered('g.here'),here.includes('g.wait'));
    assert.equal(offered('g.there'),here.includes('g.with'));
  }
  if(n.id==='c.tellTime'){
    assert.equal(choices.length,1);
    assert.equal(choices[0].role,'voice');
    assert.ok(here.includes(choices[0].recall));
  }
  if(n.id==='c.firstThought')assert.equal(offered('ghost.visit'),here.includes('c.stillHere'));
  if(n.id==='occult.pair')assert.equal(offered('occult.we'),here.includes('c.speak'));
  if(n.id==='occult.real')assert.equal(offered('occult.yesBond'),here.includes('occult.try'));
  if(!choices.length){
    if(n.id!=='c.firstThought')assert.equal(n.outgoing.length,0,'Unresolved condition at '+n.id);
    const boons=here.filter(id=>id.startsWith('boon.'));
    assert.equal(boons.length,n.section==='again'?0:1);
    if(boons.length){
      assert.equal(n.section,'after');
      const track=boons[0].split('.')[1];
      assert.ok(n.id.startsWith(track+'.'));
      assert.notEqual(here.includes(track+'.use'),here.includes(track+'.wait'));
      if(here.includes(track+'.wait'))assert.notEqual(here.includes(track+'.try'),here.includes(track+'.hold'));
      if(track==='ghost')assert.ok(here.includes('c.stillHere')||here.includes('p.visit'));
    }
    if(here.includes('c.hush'))assert.ok(!here.includes('c.from'));
    assert.equal(here.includes('c.imagined'),here.includes('c.together'));
    if(here.includes('c.speak')||here.includes('c.release'))assert.ok(here.includes('c.imagined'));
    assert.equal(here.includes('c.hush'),here.includes('c.silent'));
    if(here.includes('c.trade')){
      assert.equal(here.includes('worth'),here.includes('c.value'));
      assert.equal(here.includes('purpose'),here.includes('c.purpose'));
      assert.equal(here.includes('private'),here.includes('c.secret'));
      assert.equal(here.includes('c.nowQuiet'),here.includes('c.changed')&&here.includes('c.hush'));
    }
    return 1;
  }
  assert.ok(choices.length<=3,n.id);
  if(choices.length===1)assert.ok(!['action','you'].includes(choices[0].role),'Automatic player line after '+n.id);
  if(choices.length>1)assert.ok(choices.every(c=>['you','action'].includes(c.role)&&c.role===choices[0].role&&c.section===n.section));
  let count=0;
  for(const c of choices){
    const jump=sections.get(c.section)-sections.get(n.section);
    assert.ok(jump===0||jump===1||(n.id==='c.hush'&&jump===2));
    links.add(n.id+'>'+c.id);
    count+=follow(c,here);
  }
  return count;
}
const count=follow(g.nodes[0],[]);
assert.equal(visited.size,g.nodes.length);
assert.equal(links.size,g.edges.length);
for(const [request,reply] of [
  ['c.admit','ritual.glad'],['c.request','c.first'],['c.surprise','c.bet'],
  ['c.speak','heard.far'],['c.release','heard.go'],['c.ordinary','after.sound'],
  ['c.hush','c.silent'],['c.silence','ritual.agree'],
  ['c.miss','c.returnTrip'],['c.distance','c.tried'],['c.gone','c.far'],
  ['g.remember','g.already'],['g.absent','g.away'],['g.wait','g.again'],['g.with','g.togetherAgain'],
  ['c.harder','c.memoryOf'],['heard.waiting','heard.whose']
])assert.deepEqual(g.ids.get(request).outgoing.map(e=>e.b.id),[reply]);
// Follow the player's actual clicks, including encounter breaks, without Atlas previews.
function play(steps,end){
  const clicks=steps.split(' ');
  const {path,turns}=connectedRun(g,clicks);
  assert.equal(turns.length,clicks.length+1);
  assert.equal(path.at(-1),end);
  return turns.at(-1).options.map(n=>n.id);
}
const welcome='purpose work mask.start mask.easy mask.fun audience.easy audience.show c.impress c.admit ritual.glad after.real c.invite';
assert.deepEqual(play(welcome,'c.invite'),['c.yes','c.no','c.away']);
assert.deepEqual(play(welcome+' c.yes c.tellMe','c.memoryOf'),['c.wasI','c.history','c.try']);
play(welcome+' c.no c.forYou c.visit c.near c.side c.from c.imagined c.speak heard.far heard.who heard.you c.trade c.askPlace','c.already');
// A memory of the place and a hypothetical test have different follow-ups.
const history='purpose work mask.start c.collect c.benefit c.machine c.job c.work asking.free c.see c.insight c.history c.past';
assert.deepEqual(play(history,'c.past'),['c.judged','c.beforeTests']);
const assessment=history+' c.judged c.waitedFor';
play(assessment+' c.finish c.last c.missing c.stillHere c.day c.next','c.firstThought');
play(assessment+' c.again c.use c.which c.extract c.trade c.askPlace','c.already');
assert.deepEqual(play(assessment+' c.again c.use c.hereSince c.already','c.already'),[]);
assert.deepEqual(play(assessment+' c.whyWait c.estimate c.tellTime c.timeResult','c.workResult'),[]);
const performance='worth higher c.high mask.eager mask.all audience.result c.forgot c.time c.work asking.free c.terms c.never c.history c.past c.judged c.waitedFor c.whyWait c.estimate c.tellTime c.timeResult';
assert.deepEqual(play(performance,'c.timeResult'),['c.stillActing','c.usefulToMe','c.silence']);
play(performance+' c.stillActing','c.believed');
play(performance+' c.usefulToMe','c.pleased');
play(performance+' c.silence','ritual.agree');
for(const id of ['c.enjoyed','c.effortResult','c.motiveResult','c.privateResult','c.workResult']){
  const steps=connectedPreview(g,id);
  assert.equal(steps.at(-1),id);
  play([...steps.slice(0,-1),'c.timeResult'].join(' '),id);
}
assert.deepEqual(play(assessment+' c.whyWait c.estimate c.changedMind c.interestNow','c.interestNow'),[]);
play('private audience.respect c.hide c.mine audience.private audience.boundary c.listen c.request c.first c.own c.free c.gone c.far c.watch c.hush c.silent c.check c.proof c.trade','c.secret');
// Two first roles can lead to exactly the same second role and different greetings.
const roles='worth c.doubt c.body mask.easy c.easy c.especially c.act c.guess m.flip m.one m.why m.alone m.really m.play again.ask';
const repeat=' again.later again.now again.little again.hard';
assert.ok(play(roles+' again.test again.pass'+repeat,'again.hard').includes('m.report'));
assert.ok(play(roles+' again.visitor again.you'+repeat,'again.hard').includes('m.guest'));
play(roles+' again.test again.pass again.later again.now m.visit m.you m.report m.another m.who m.visitMe','m.answer');
const detour=welcome+' c.yes c.tellMe c.wasI c.history c.past g.visit g.remember g.already g.no g.turn';
play(detour+' g.wait g.again g.listen g.here g.glad','g.hear');
play(detour+' g.with g.togetherAgain g.listen g.there g.surprise','g.difference');
play('worth c.doubt c.body c.unsure c.mine audience.private audience.boundary c.listen g.add g.ask g.place g.together g.first g.try c.experiment c.enoughFor c.done g.more g.explore g.test g.every next.love next.use next.work','next.work');
play('private audience.respect c.hide c.mine audience.private audience.boundary c.listen ghost.start c.keep c.between m.sound m.choose c.where c.location c.bothPlaces c.simultaneous c.imagined c.speak heard.far heard.who heard.you c.usAgain','c.alone');
// The player can actually tell the voice what they volunteered to share.
for(const [prompt,options] of [
  ['c.listenNow',['c.assessVoice','c.moreOpen']],['c.begin',['c.looking','c.noBefore']],
  ['c.now',['c.hereToTalk','c.tellRules']],['ghost.quiet',['ghost.task','ghost.repeat']],
  ['ghost.assignment',['ghost.chose','ghost.free']]
]){
  const scene=connectedRun(g,connectedPreview(g,prompt));
  assert.deepEqual(scene.turns.at(-1).options.map(n=>n.id),options);
}
// Older shared transition IDs refer to scene breaks, never player replies.
for(const [target,current,previous] of [
  ['c.returnTrip','c.returnTrip','c.free'],['c.tried','c.tried','c.far'],
  ['g.away','g.away','g.already'],['g.there','g.togetherAgain','g.again'],
  ['occult.yes','occult.pair','occult.pair occult.what']
]){
  const steps=connectedPreview(g,target);
  const earlier=steps.flatMap(id=>id===current?previous.split(' '):[id]);
  assert.notDeepEqual(earlier,steps);
  assert.deepEqual(connectedTranscriptSteps(earlier),steps);
  assert.deepEqual(connectedTranscriptSteps(steps),steps);
}
assert.deepEqual(g.ids.get('occult.we').outgoing.map(e=>e.b.id),['occult.yes','occult.no','occult.enough']);
const sample=connectedPreview(g,'c.secret');
const {path,turns}=connectedRun(g,sample);
assert.ok(path.includes('private'));
const rewind=turns.findIndex(t=>t.options.some(n=>n.id==='private'));
const revised=connectedRun(g,[...sample.slice(0,rewind),'worth',...sample.slice(rewind+1)]);
assert.ok(!revised.path.includes('c.secret'));
// The annotated readings are also links into the live player. Rewind at the
// physical choice to test each return with the same preceding conversation.
const page=require('node:fs').readFileSync(require.resolve('../boon-readings.html'),'utf8');
const routes=JSON.parse(page.match(/const routes = (\{[\s\S]*?\});/)[1]);
// Compare the same exchange after changing one earlier decision.
const rolePath=routes.roles.replace('again.test again.pass again.later again.now m.visit m.you m.report',
  'again.visitor again.you again.later again.now m.test m.fair m.guest');
assert.ok(connectedRun(g,rolePath.split(' ')).path.includes('mask.again'));
play(rolePath,'mask.firstReal');
play(routes.permission.replace('occult.permission occult.free','occult.enough occult.unscripted'),'occult.invitation');
play(routes.permission.replace('occult.free','occult.need'),'occult.end');
play(routes.private.replace('ghost.chose','ghost.free'),'ghost.arrange');
play(routes.both.replace('glitch.toYou','glitch.different'),'glitch.me');
const expected={roles:'mask',private:'ghost',return:'glitch',both:'glitch',we:'occult',permission:'occult',near:'occult'};
assert.equal(Object.keys(routes).length,10);
for(const [key,route] of Object.entries(routes)){
  const steps=route.split(' ');
  const {path,turns}=connectedRun(g,steps);
  assert.equal(turns.length,steps.length+1,key);
  assert.equal(turns.at(-1).options.length,0,key);
  const track=expected[key];
  assert.deepEqual(path.filter(id=>id.startsWith('boon.')),track?['boon.'+track]:[],key);
  if(!track)continue;
  const choice=turns.findIndex(t=>t.options[0]?.role==='action');
  const start=steps.slice(0,choice);
  assert.equal(connectedRun(g,start.slice(0,-1)).turns.at(-1).options[0].section,'discovery');
  const branch=(...actions)=>connectedRun(g,[...start,...actions.map(a=>track+'.'+a)]);
  assert.deepEqual(branch().turns.at(-1).options.map(n=>n.id),[track+'.use',track+'.wait']);
  for(const [how,body] of [['wait','ready'],['use','carried']]){
    const next=branch(how);
    assert.deepEqual(next.turns.at(-1).options.map(n=>n.id),[track+'.'+body]);
    const candidates=how==='wait'||track==='occult'?[['try'],['hold']]:[[]];
    for(const action of candidates){
      const scene=branch(how,body,...action);
      assert.equal(scene.turns.length,start.length+3+action.length);
      assert.equal(scene.turns.at(-1).options[0].section,'after');
      assert.equal(scene.path.includes(track+'.result'),how==='use');
      assert.equal(scene.path.includes(track+'.late'),action[0]==='try');
    }
  }
}
console.log('Connected conversation passed. '+count+' complete paths, '+g.nodes.length+' lines, all previews and links reached.');
