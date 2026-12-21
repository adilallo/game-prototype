// Optional offline import from a separate worktree. Requires acorn 8.
// Read authored data and expressions only. Never execute the game or load a save.
const fs=require('node:fs'),path=require('node:path'),acorn=require('acorn');
const dir=process.argv[2];
if(!dir)throw Error('Pass the path to game/journey');
const data={};
let source,tree;
function load(name){
  source=fs.readFileSync(path.join(dir,name+'.js'),'utf8');
  tree=acorn.parse(source,{ecmaVersion:'latest',locations:true});
}
const raw=n=>source.slice(n.start,n.end);
function scan(n,match){
  if(!n?.type)return [];
  if(match(n))return [n];
  return Object.values(n).flat().flatMap(v=>scan(v,match));
}
const find=(type,test=()=>true,n=tree)=>scan(n,x=>x.type===type&&test(x));
const variable=name=>find('VariableDeclarator',n=>n.id.name===name)[0].init;
const fn=name=>find('FunctionDeclaration',n=>n.id.name===name)[0];
const pairs=n=>n.properties.map(p=>[p.key.name??p.key.value,p.value]);
const obj=(n,read)=>Object.fromEntries(pairs(n).map(([k,v])=>[k,read(v,k)]));
function read(n){
  switch(n.type){
    case 'Literal':return n.value;
    case 'ObjectExpression':return obj(n,read);
    case 'ArrayExpression':return n.elements.map(read);
    case 'CallExpression':return n.arguments.map(read);
    case 'TemplateLiteral':return texts(n)[0];
    default:throw Error(raw(n));
  }
}
const all=k=>read(variable(k));
const calls=name=>find('CallExpression',x=>x.callee.name===name);
const slot=n=>'{'+raw(n).replaceAll('?.','.').replace(/^s\./,'').replace(/D\.PARTS\[(.+?)\].name/,'part · $1').replace('E.billLimit(s)','bill limit').replace('E.slotsOf(s)','places').replace('E.quote(s)','value').replace('E.targetOf(E.STEPS - 1)','Harvest target').replace(/s.step === 1 .+tests'/,'tests passed')+'}';
function texts(n){
  if(n.type==='Literal')return [String(n.value)];
  if(n.type==='ConditionalExpression')return [...texts(n.consequent),...texts(n.alternate)];
  if(n.type==='LogicalExpression')return texts(n.right);
  if(n.type==='TemplateLiteral')return [n.quasis.map((q,i)=>q.value.cooked+(n.expressions[i]?slot(n.expressions[i]):'')).join('')];
  if(n.type==='BinaryExpression'&&n.operator==='+')return texts(n.left).flatMap(a=>texts(n.right).map(b=>a+b));
  if(n.type==='SpreadElement')return texts(n.argument);
  if(n.type==='ArrayExpression')return n.elements.flatMap(texts);
  return [slot(n)];
}
const returns=name=>find('ReturnStatement',n=>!!n.argument,fn(name)).flatMap(r=>texts(r.argument)).filter(Boolean);
const prose=n=>scan(n,v=>['Literal','TemplateLiteral'].includes(v.type)).flatMap(texts).filter(s=>s.length>19&&s.includes(' ')&&!s.includes('<'));
load('voices');
for(const k of ['assistant','draft','paths','identities','words'])data[k]=all(k);
data.mask=read(find('AssignmentExpression',n=>raw(n.left)==='data.MASKNAME')[0].right);
load('conversation');
data.scenes=all('turns');
for(const k of ['beyond','pattern']){
  const prefix="scene = '"+k+"';";
  data.draft[k]=find('AssignmentExpression',n=>n.left.name==='text'&&n.start>source.indexOf(prefix))[0].right.value;
}
load('challenges');data.challenges=all('readings');
load('assistant');
const warnings=all('warnings');
data.topics=obj(find('ReturnStatement',n=>n.argument?.type==='ObjectExpression',fn('script'))[0].argument,(call,k)=>{
  const [topic,q,a,...rest]=call.arguments;
  const answers=k==='places'?returns('capacity'):k==='loss'?returns('explainLoss'):texts(a);
  if(k==='test')answers.push(...Object.values(warnings));
  return [read(topic),texts(q),answers,rest.flatMap(texts)];
});
data.notices=calls('turn').map(n=>{
  const [a,...options]=n.arguments;
  const keys=options.flatMap(texts);
  const values=texts(a).flatMap(s=>s==='{release}'?[data.assistant.fall,data.assistant['fall.initial'],'We can rest here while I finish your record.']:
    s==='{message}'?Object.entries(data.assistant).filter(([key])=>key.startsWith(({future:'qualify',places:'growth',harvest:'tip.harvest',passed:'tip.big',name:'tip.intro'})[keys[0]])).map(x=>x[1]):s);
  return [values,keys,n.loc.start.line];
});
data.descriptions=all('observations');
data.prospects=all('prospects');
data.rename=prose(fn('renaming'));
data.recap=prose(fn('recap'));
data.collection=returns('collection');
data.thoughts=find('AssignmentExpression',n=>raw(n.left).endsWith('.thought'),fn('answer')).flatMap(n=>texts(n.right));
load('road-talk');
data.road=all('readings');
data.road.families={family:read(find('ArrayExpression',n=>n.elements.length===4,fn('lines'))[0])};
data.part=Object.fromEntries(find('SwitchCase',n=>n.test,fn('question')).map(n=>[read(n.test),read(n.consequent[0].argument)]));
data.after=Object.fromEntries(['name.same','choice.hold','parts.reserve','test.passed'].map((k,i)=>[k,returns('question').filter(x=>x.startsWith('The assistant'))[i]]));
load('journal');
data.findings=calls('finding').map(({arguments:[a,b,c]})=>{
  let value=c;
  if(c.name==='text')value=find('VariableDeclarator',n=>n.id.name==='text'&&n.start<c.start).at(-1).init;
  return [read(a),texts(b)[0],texts(value)[0]];
});
load('reflections');
data.reflections=Object.fromEntries(['themes','assistant','voice','readings','together','joins','tracks'].map(k=>[k,all(k)]));
load('families');
data.clues=all('clues');data.examples=all('examples');
load('encounters');
data.connections=all('connections');
load('guide');
const clean=text=>text.replace(/<[^>]+>/g,' ').replace(/\s+([.,])/g,'$1').replace(/\s+/g,' ').trim();
data.practice=variable('steps').elements.map(n=>{
  let copy=n.elements[2];
  if(copy.type==='ArrowFunctionExpression')copy=copy.body;
  if(copy.type!=='CallExpression')return clean(texts(copy)[0]);
  const [a,b,c]=copy.arguments.map(read);
  if(copy.callee.name==='select')return clean((c||'')+'Select '+a+'. '+b);
  if(copy.callee.name==='gain')return a+' · Roll +'+b+' · Value {before} → {value}';
  return 'At {bill threshold}, '+a+'. At {bill limit}, your run ends.';
});
data.tips=read(find('ObjectExpression',n=>n.properties.some(p=>p.key?.name==='clinic'))[0]);
data.extraTips=calls('tip').map(n=>clean(texts(n.arguments[2])[0])).filter(t=>!t.startsWith('{text['));
// Import the default descriptions from the data-only module. This also
// resolves constants and the default sign swap without loading the engine.
if(process.env.PLEB_RULES)throw Error('Use the default rules for this snapshot');
const D=require(path.resolve(dir,'../data.js'));
const mapTable=(table,f)=>Object.fromEntries(Object.entries(table).map(([k,v])=>[k,f(v)]));
data.parts=mapTable(D.PARTS,({name,family,text})=>({name,family,text}));
data.shapes=mapTable(D.SIGNS,item=>item.shape);
data.guides=Object.fromEntries(['STOPS','CHANGES','DOSES','KNOW','BOONS','TESTS'].map(k=>[k,mapTable(D[k],v=>[v.name||'',v.text||v.cue])]));
data.recap[data.recap.length-1]='You passed {tests passed}.';
// Keep templates readable and stable when individual bodies differ.
const slots={
  'identity.name':'title','D.BIG[t.variant].name':'test','E.def(broken).name':'broken part',
  'D.STOPS.clinic.price':D.STOPS.clinic.price,'D.STOPS.lender.repay':D.STOPS.lender.repay,
  'D.CHANGES.certified.gain':D.CHANGES.certified.gain,'E.BILL_NAMES[bill]':'bill','bills[bill]':'amount',
  'Harvest target':D.RULES.targets.at(-1),'part.cond':'Condition','part.max':'maximum',
  'D.RULES.debtCut':D.RULES.debtCut,'D.STOPS.lender.give':D.STOPS.lender.give,'D.RULES.billActsAt':D.RULES.billActsAt,
  'D.STOPS[s.route].name':'stop','D.DOSES[dose].name':'dose','E.def(healed).name':'part',
  'healed.cond':'Condition','healed.max':'maximum','E.def(recipient).name':'part',
  'part · move.id':'part','part · move.spent':'sacrificed part','E.turnStop(s)':'protection',
  'saved.blocker':'blocker','part · saved.id':'saved part','part · damaged.id':'damaged part',
  'damaged.lost':'loss','t.target - value':'shortfall','t.target':'target','part · incoming':'new part',
  'prospects[incoming]':'expected work','part · lost':'lost part','result.target - result.quote':'shortfall',
  'part · taken.id':'collected part','t.collectionName':'name at Harvest','body.tag.title':'name on tag',
  'part(p.id)':'part','hit.blocker':'blocker','a.cost':'cost','part(actor.id)':'part','hit.lost':'loss',
  'E.BILL_NAMES[key]':'bill','bills[key]':'previous amount','n':'new amount','t.result.quote':'final value',
  'part(reserve.id)':'reserve part','part(lost[0])':'lost part','kind':'family','sample.test.turns':'last turn',
  'sample.test.target':'target','coin(E.rollNow(sample.test))':'roll','sample.test.strength':'strength',
  'R.debtCut':D.RULES.debtCut,'sample.test.result.quote':'final value','signed(E.quote(sample) - before)':'value change',
  'R.loadWear':D.RULES.loadWear,'prior.title':'former name','note.title':'name',
  'place.price':'price','place.give':D.STOPS.lender.give,'bills[id]':'amount','R.billActsAt':D.RULES.billActsAt,
  'bills.debt':'current debt','bills.load':'current load'
};
const template=(key,v)=>typeof v==='string'?v.replace(/\{([^{}]+)\}/g,(match,name)=>
  Object.hasOwn(slots,name)?(typeof slots[name]==='number'?slots[name]:'{'+slots[name]+'}'):match):v;
fs.writeFileSync(path.join(__dirname,'journey-text.js'),'// Generated from the separate 3D journey with import-journey.cjs.\nconst journeyText='+JSON.stringify(data,template,1)+';\nif(typeof module!=="undefined")module.exports=journeyText;\n');
