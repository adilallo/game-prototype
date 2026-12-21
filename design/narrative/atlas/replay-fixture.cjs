// Frozen graph for the prior timing and saved-route regression tests.
// The Atlas and the narrative canvas do not load this fixture.
module.exports=function(C,F,J,copy,prototype){
  const entries=Object.entries;
  return require('./graph.js')(({group,add,pair,tie,names,ids})=>{
  const first=group('first','The first fall','Conversation',0);
  const talk=group('talk','Talking to the voice','Conversation',0);
  const later=group('later','What the voice remembers','Conversation',6);
  const nav=group('nav','Controls & signs','Reference',8);
  const system=group('system','The body channel','System',8);
  const guide=group('guide','Ask the assistant','System',8);
  const bank=group('body','Your fallen body','Fieldwork',0);
  const switches=add(nav,0,'switch','rule','Change the subject');
  const rest=add(nav,0,'rest','rule','Leave it there');
  const pause=add(nav,0,'pause','rule','Pause');
  const resume=add(nav,1,'resume','rule','Resume conversation');
  tie(pause,resume,'Same question, even in a later body');
  const option=(from,keys)=>tie(from,keys.map(k=>'say.'+k),'Reply without scoring');
  add(first,0,'swimmer','road',copy.swimmer);
  add(first,1,'opening','voice',F.first);
  tie('swimmer','opening','First contact');
  for(const [i,test] of [null,...J.tests].entries()){
    const id=add(bank,0,'body.'+i,'road',copy.fallen(test));
    tie('fall',id,test?'Return after '+test:'When the body falls','field');
    tie(id,['look.reeds','look.arch'],'Choose where to look','field');
  }
  for(const [k,s] of entries(F.sights)){
    const id='look.'+k;
    pair(first,2,id,[s.label,s.change],'road');
    add(first,4,id+'.voice','voice',s.answer);
    tie('opening',id,'Look');
    tie(id+'.a',add(bank,1,'note.'+k,'note','Your fallen body stays still.'),'Appended in field notes','field');
    tie(id+'.a',id+'.voice','After looking');
    option(id+'.voice',['strange','watching','far']);
    tie(id+'.voice',switches,'Other subjects','menu');
  }
  const lanes=[
    ['strange','watching','far'],['no','miss','sound','bend'],['scared','experiment','walk','embarrassed','privacy'],
    ['warning','balance','expect','unsaid','stay','together'],['staying'],['others']
  ];
  const tracks=[
    [['nameUse','like','dislike'],['alone','wave'],['wide','lids']],
    [['here'],['company','red','pale'],['slow','companyOnly'],['tide']],
    [['wrong','funny'],['who'],['still','down','up']],
    [['help','mine'],['kept','left','right']]
  ];
  const region={};
  function place(key,g,col){region[key]=[g,col];}
  lanes.forEach((ks,i)=>ks.forEach(k=>place(k,talk,2*i)));
  const endings={};
  const multi=group('pairs','Compare two discoveries','Fieldwork',6);
  const returns=group('revisit','Test an earlier choice','Fieldwork',6);
  const source=group('source','Locate the voice','Fieldwork',7);
  const escape=group('escape','Beyond the arch','Fieldwork',7);
  const byTrack=names.map((name,t)=>{
    const row=t+2;
    // One lane per subject, read left to right. Inspection is optional.
    const entry=group('entry'+t,name+' · First decision',name,row);
    const find=group('find'+t,name+' · Look closer',name,row);
    const visit=group('visit'+t,name+' · Further replies',name,row);
    const finish=group('finish'+t,name+' · Endings',name,row);
    tracks[t].forEach((ks,i)=>ks.forEach(k=>place(k,visit,1+i*2)));
    return [entry,visit,finish,find];
  });
  for(const [t,key] of C.asides.entries()){
    place(key,byTrack[t][1],7);
    place(C.memories[key][1][0],byTrack[t][1],9);
    tie('return.waiting','say.'+key,'While waiting after '+names[t]+' · point two','later');
    if(t===0)tie(['remember.like','remember.dislike'],'say.'+key,'While waiting after Mask · point two','later');
  }
  for(const [k,[t,b]] of entries(C.endings)){
    place(k,byTrack[t][2],C.continuation[t][b][1].includes(k)?1:3);
    (endings[t+b]??=[]).push('say.'+k+'.a');
  }
  for(const [k,[q,a,opts]] of entries(C.lines)){
    const [g,col]=region[k]??[later,['found','reconsider','late','please','ask','fine','warnMe'].includes(k)?1:3];
    const id=pair(g,col,'say.'+k,[q,a]);
    option(id+'.a',opts);
    tie(id+'.a',[rest,pause,switches],'Optional action','menu');
    tie(resume,id+'.a','Resume only the saved turn','menu');
  }
  function prompt(g,col,id,scene){
    const [text,keys,overrides={}]=scene;
    add(g,col,id,'voice',text);
    for(const key of keys){
      if(!overrides[key])option(id,[key]);
      else{
        const [q,a,opts=C.lines[key][2]]=overrides[key];
        const alt=pair(g,col+1,id+'.'+key,[q,a]);
        tie(id,alt);option(alt+'.a',opts);
        tie(alt+'.a',[rest,pause,switches],'Optional action','menu');
        tie(resume,alt+'.a','Resume this turn','menu');
      }
    }
    tie(id,switches,'Other subjects','menu');
    return id;
  }
  for(const [k,scene] of entries(C.memories)){
    const id=prompt(later,0,'remember.'+k,scene);
    tie('say.'+k+'.a',id,'Later visit · unless you closed the subject or an ending is ready','later');
  }
  const empty={field:{sight:'reeds'},pending:{},conversations:[],talk:{history:[]}};
  const waiting={...empty,talk:{history:[{node:'A',next:0}]}};
  for(const [k,s] of entries({waiting,again:{...empty,conversations:[{rest:true,turns:[]}]},
    other:{...empty,talk:{history:[{offer:1,next:1}]}}})){
    const scene=C.opening(s,{branches:{'':[]}});
    prompt(later,0,'return.'+k,[scene.prompt,scene.options.filter(key=>!C.asides.includes(key))]);
  }
  tie(rest,'return.again','Next visit without a specific memory','later');
  const starts=names.map(()=>[]);
  for(const [k,subjects] of entries(C.entrances))for(const [t,words] of entries(subjects)){
    const id=pair(byTrack[t][0],0,'entry.'+k+'.'+t,words,'voice',names[t]);
    tie('say.'+k+'.a',id,names[t]+' · first point available');
    starts[t].push(id+'.a');
  }
  const trials={};
  function trial(k,mode,trigger){
    (trials[k]??=[]).push([mode,trigger]);
    tie(trigger,'away.'+k,'Try this change in a later body','later');
  }
  for(const [t,p] of F.paths.entries()){
    const [entry,visit,finish,find]=byTrack[t],prefix='track.'+t+'.';
    const root=starts[t];
    const direct=pair(entry,0,prefix+'Start',p.Start,'voice',names[t]);
    tie(switches,direct,'No point yet · '+names[t],'menu');
    root.push(direct+'.a');
    const ask=prompt(visit,0,prefix+'next',C.continuation[t].Start);
    tie(root,ask,'Next visit','later');
    const see=pair(find,0,'find.'+t,[p.inspect,p.find],'road');
    tie(root,see,'Inspect once','field');
    const file=pair(find,2,'ask.'+t,[p.ask,p.system],'system');
    tie(see+'.a',file,'Ask the assistant','field');
    tie(see+'.a',pair(find,2,'press.'+t,[p.press,p.voice]),'Ask the voice first','field');
    tie(file+'.a',pair(find,4,'challenge.'+t,F.challenges[t]),'Ask the voice after the assistant','field');
    const test=pair(find,2,'trial.'+t,p.trial,'road');
    tie(see+'.a',test,'Try before another change here','field');
    const summary=add(find,6,'rule.'+t,'road',p.rule);
    tie([file+'.a','press.'+t+'.a','challenge.'+t+'.a',test+'.a'],summary,
      'Finish the available actions, then select '+p.object+' again with two locations open','field');
    tie(test+'.a',add(find,4,test+'.change','road',p.trial[2]),'Change on the bank','field');
    tie(test+'.a',add(find,4,test+'.report','system',p.trial[3]),'Entry in the system file','field');
    trial(t,'trial',test+'.change');
    const power=add(finish,9,'boon.'+t,'boon',copy.powers[t],names[t]);
    tie(power,'return.other','If another subject is open','later');
    for(const b of ['A','B']){
      const id=prefix+b;
      const condition=b==='A'?'No prior comparison':'First comparison before point two';
      const col=1+tracks[t].length*2;
      // B requires a comparison. Its actual question always comes from
      // the pair or the immediately preceding turn, even on the branch map.
      if(b==='A'){
        pair(visit,col,id,p[b],'voice',names[t]+' '+b);
        tie(switches,id,'Second point · '+condition,'menu');
      }else add(visit,col+1,id+'.a','voice',p[b][1],names[t]+' '+b);
      for(const [k,[u,a,z]] of entries(C.middles))if(u===t){
        const q=add(visit,col,id+'.'+k,'you',b==='A'?a:z,names[t]+' '+b);
        tie('say.'+k+'.a',q,condition);
        tie(q,id+'.a','Same decision · '+b);
      }
      for(const [u,text] of entries(b==='B'?F.bridges[t]:{})){
        const q=add(visit,col,id+'.bridge.'+u,'you',text,names[+u]+' + '+names[t]);
        tie('pair.'+F.key([t,+u])+'.change',q,'Compared with '+names[+u]+' before point two','field');
        tie(switches,q,'With '+names[+u]+' · if no contextual wording','menu');
        tie(q,id+'.a','Same decision · B');
      }
      const next=prompt(finish,0,id+'.next',C.continuation[t][b]);
      const short=prompt(finish,0,id+'.short',[C.short[t][b],C.continuation[t][b][1]]);
      const specific=[];
      for(const [k,[track,,a,z]] of entries(C.details)){
        if(t!==track)continue;
        const custom=prompt(finish,0,id+'.remember.'+k,[b==='A'?a:z,C.continuation[t][b][1]]);
        tie(id+'.'+k,custom,'When this detail was chosen · on return','later');
        tie(id+'.a',custom,'After '+k+' · at the next decision','later');
        specific.push(custom);
      }
      tie(root,short,'First boon on point two · body 7+ · '+condition,'later');
      tie(id+'.a',next,'Third point available · next visit','later');
      tie(id+'.a','return.waiting','Waiting until body 5','later');
      for(const leaf of [id,id+'1',id+'2']){
        const key=leaf.slice(prefix.length),words=p[key],ending=leaf!==id;
        const g=ending?finish:visit,x=ending?7:col+2;
        if(ending){
          pair(g,5,leaf,words,'voice',names[t]+' '+key);
          tie([next,short,...endings[t+b],...specific],leaf,'Choose ending '+key);
          tie(switches,leaf,'If this ending is available','menu');
          tie(leaf+'.a',power,'Boon earned','rule');
          const carry=add(finish,10,'carry.'+t+'.'+key,'road',copy.carried[t][key],names[t]+' · '+key);
          tie(power,carry,'After '+key+' · assign a sign and wake in another body','later');
          tie(leaf+'.change',carry,'Try the assigned sign in a later body','later');
        }
        tie(leaf+'.a',add(g,x,leaf+'.change','road',words[2],key),'What changed','field');
        tie(leaf+'.a',add(g,x,leaf+'.report','system',words[3]),'Entry in the system file','field');
        trial(t,key,leaf+'.change');
      }
    }
  }
  for(const [k,words] of entries(F.pairs)){
    const id=pair(multi,0,'pair.'+k,words,'road');
    for(const t of k)tie('find.'+t+'.a',id,'Inspect both · '+[...k].map(i=>names[i]).join(' + '),'field');
    tie(id+'.a',add(multi,2,id+'.change','road',words[2]),'What changed','field');
    tie(id+'.a',add(multi,2,id+'.report','system',words[3]),'System file','field');
    trial(k,'pair',id+'.change');
  }
  // Use the same option builder as the preview, including alternate
  // directions after the swimmer has left and both remembered sights.
  const field={...F.fresh(),fall:{},sight:'reeds',body:2,testBody:1};
  const action=(id,state)=>F.actions({...field,...state}).find(x=>x.id==='field:'+id);
  const read=(g,col,id,item)=>pair(g,col,id,[item.q,item.a],item.by==='Voice'?'voice':'road');
  const cover=read(returns,2,'cover',action('cover',{proof:1,source:'0'}));
  const ready=[cover+'.a'];
  for(const [k,options] of entries(trials)){
    const col=k.length===1?Number(k)*4:16;
    const id=pair(returns,col,'away.'+k,F.tests[k],'road');
    tie(id+'.a',cover,'Wait quietly');
    for(const [mode,cause] of options){
      for(const sight of mode==='B1'&&k==='0'?['reeds','arch']:['reeds']){
        const again=pair(returns,col+2,'repeat.'+k+'.'+mode+'.'+sight,F.experiment({sight},k,mode),'road');
        const label=mode+(k==='0'&&mode==='B1'?' · '+sight:'');
        tie(id+'.a',again,label+' · repeat that change');
        tie(cause,again,label+' · test another choice after the swimmer leaves','field');
        ready.push(again+'.a');
      }
    }
  }
  for(const key of [...Object.keys(trials),'still']){
    const state={proof:1,tested:key,source:key};
    const id=read(source,1,'listen.'+key,action('listen',state));
    if(key==='still')tie(ready,id,'Next body · walk away','later');
    tie(id,id+'.a',key==='still'?'After waiting quietly':'After testing '+[...key].map(t=>names[t]).join(' + '),'field');
    tie(id+'.a','why','Ask about the source');

  }
  for(const key of ['where','call']){
    tie(ready,read(source,1,key,action(key,{proof:1,tested:'still'})),'Next body · test location','later');
    tie(key+'.a','why','Ask about the source');
  }
  read(escape,0,'why',action('why',{proof:2}));
  for(const [id,sight] of [['thread','reeds'],['thread','arch'],['water','reeds'],['decline','reeds']]){
    const key=read(escape,2,id+'.'+sight,action(id,{proof:3,sight}));
    tie('why.a',key,id==='thread'?'First look · '+sight:'Reply');
    const end=add(escape,4,key+'.end','road',F.departure({signal:id,sight}));
    tie(key+'.a',end,'If you pass Harvest','later');
    tie('harvest',end,'With this farewell','field');
  }
  tie('harvest',add(escape,4,'leave','road',F.departure(field)),'Cross without a signal','later');
  const outside=group('outside','Gas station · Optional draft','Fieldwork',7);
  const depth={enter:0};
  for(const [key,words] of entries(F.outside)){
    const id=pair(outside,depth[key],'outside.'+key,words,'road');
    for(const next of words[2]){
      depth[next]=Math.max(depth[next]??0,depth[key]+2);
      tie(id+'.a','outside.'+next,'At the till');
    }
  }
  tie(['harvest','leave','no.fall','thread.reeds.end','thread.arch.end','water.reeds.end','decline.reeds.end'],
    'outside.enter','Optional scene after escape','later');
  // Enumerate the finite notice variants from the design model only.
  // No playable state, seed, or simulated player is used.
  const passed=n=>Array(n).fill('pass');
  const previous=[[],['fall','wake'],[...passed(2),'fall','wake'],[...passed(4),'fall','wake']];
  const tips={};
  for(const [k,text] of entries(copy.tips))tips[k]=add(guide,0,'tip.'+k,'system',text,'Guidance');
  for(const [i,base] of previous.entries()){
    let prev;
    for(let j=0;j<=6;j++){
      const path=base.concat(passed(j));
      const s=J.replay(path,101,0,0,true);
      const r=s.log.at(-1);
      const id=add(system,j,j===6?'harvest':'system.'+i+'.'+j,'system',r.assistant,r.event);
      if(prev)tie(prev,id,'Pass '+J.tests[j-1]);
      prev=id;
      if(r.guide)tie(id,tips[r.guide],'First time','field');
      if(j===6)continue;
      const f=J.replay([...path,'fall'],101,0,0,true);
      const fall=add(system,3,'fall','system',f.assistant,'Fall');
      tie(id,fall,'Fall at '+J.tests[j],'field');
      const limit=f.unlocked;
      tie(fall,'system.'+(limit-2)+'.0','Wake · limit '+limit,'later');
      tie(fall,'swimmer','First message when available','later');
      for(const state of [s,f])copy.guideQuestions(state,(q,a)=>{
        const key='guide.'+i+'.'+j+'.'+state.status+'.'+q;
        const question=pair(guide,1,key,[q,a],'system');
        tie(state===s?id:fall,question,'Help · '+state.places+' open, limit '+state.eligible+', next '+state.unlocked,'menu');
        return '';
      });
    }
  }
  tie('harvest',add(bank,1,'no.fall','road','You passed the Harvest without falling.'),'Pass without a fall','field');
  for(const sign of J.signs){
    const key=add(nav,2,'sign.canvas.'+sign,'you',sign);
    tie(names.map((_,i)=>'boon.'+i),key,'Choose an unused sign','menu');
  }
  const trigger=add(nav,2,'visit','rule','Next conversation →');
  for(const id of ['fall','system.2.2','system.3.4','system.1.1','system.1.3','system.1.5'])
    tie(id,trigger,'When a new message is due','later');
  tie(trigger,['return.waiting','return.again','return.other',...names.map((_,t)=>'track.'+t+'.next')],'Depends on previous choices and eligibility','later');
  },prototype);
};
