// Starting points for "Play from here". Only build from ordinary canvas actions.
// Match the actual wording offered at that moment, including contextual variants.
function playRoutes(C,F,J,copy){
  const routes=new Map(),visit=['wake','fall','open'],start=[...J.examples.tag,'field:turn'];
  const read=path=>J.replay(path,101,0,0,true);
  const add=(text,path)=>{
    if(text&&(!routes.has(text)||path.length<routes.get(text).length))routes.set(text,path.slice());
  };
  const pass=n=>Array(n).fill('pass');
  for(const base of [[],['fall','wake'],[...pass(2),'fall','wake'],[...pass(4),'fall','wake']]){
    for(let i=0;i<=6;i++){
      const path=[...base,...pass(i)];
      for(const steps of i===6?[path]:[path,[...path,'fall']]){
        const s=read(steps);
        add(s.assistant,steps);
        add(copy.tips[s.log.at(-1).guide],steps);
        if(i<6)copy.guideQuestions(s,(q,a)=>{add(q,steps);add(a,steps);return ''});
      }
    }
  }
  add('You passed the Harvest without falling.',pass(6));
  add(F.departure({sight:'reeds'}),[...start,0,'wake',...pass(6)]);
  add(copy.swimmer,J.examples.tag);add(F.first,J.examples.tag);
  add(copy.fallen(null),J.examples.tag);
  J.tests.forEach((test,i)=>add(copy.fallen(test),[...pass(i),'fall','wake']));
  for(const [k,s] of Object.entries(F.sights)){
    add(s.label,J.examples.tag);
    const look=[...J.examples.tag,k==='reeds'?'field:turn':'field:arch'];
    add(s.change,look);add(s.answer,look);
  }
  add('Your fallen body stays still.',start);
  add('Change the subject',start);
  add('Pause',J.examples.crossing);add('Leave it there',J.examples.crossing);
  add('Resume conversation',[...J.examples.crossing,'later']);
  add('Next conversation →',[...start,0]);

  const memories=new Map();
  function conversationAt(path){
    const s=read(path),p=s.pending,options=J.replyStep(s).choices;
    if(!p.turns.length)add(p.prompt,path);
    for(const c of options){
      const [q,a,change,report]=c.words,after=[...path,c.id];
      add(q,path);add(a,after);add(change,after);add(report,after);
      if(c.offer!=null){
        add(copy.powers[c.offer],after);
        for(const sign of J.signs)add(sign,after);
      }
    }
    for(const turn of J.menu(s,options).turns){
      const after=[...path,turn.id];
      add(turn.q,path);add(turn.a,after);
      conversationAt(after);
      if(C.memories[turn.key]&&after.length<(memories.get(turn.key)??Infinity)){
        memories.set(turn.key,after.length);
        conversationAt([...after,'rest',...visit]);
      }
    }
  }
  function fieldAt(path,id){
    const item=F.actions(read(path).field).find(x=>x.id==='field:'+id);
    if(!item)throw Error('Missing field preview '+id);
    const after=[...path,item.id];
    add(item.q,path);add(item.a,after);
    const view=read(after).field.visits.at(-1);
    // Immediately after a trial the observation shows the response.
    // Wake once to see the resulting change in the same place.
    add(view.text,view.report&&view.cause===item.q?[...after,'wake']:after);
    add(view.report,after);
    return after;
  }
  function revisit(path){
    const away=fieldAt([...path,'wake'],'away');
    const repeat=fieldAt(away,'repeat');
    const later=[...repeat,'fall','wake'];
    fieldAt(later,'listen');
  }
  conversationAt(start);
  const first=t=>[...start,t,'field:find'+t];
  const pair=(u,t)=>[...first(u),...visit,t,'field:find'+t];
  for(const t of F.paths.keys()){
    conversationAt([...start,t,...visit]);
    const find=fieldAt([...start,t],'find'+t);
    fieldAt(find,'press'+t);
    const asked=fieldAt(fieldAt(find,'ask'+t),'press'+t);
    revisit(fieldAt(find,'try'+t));
    // A location summary is visible only when returning via a place
    // button. Finish its tasks and unlock a second place to show the buttons.
    add(F.paths[t].rule,[...asked,'field:try'+t,...visit,(t+1)%4]);
    for(const u of F.paths.keys()){
      if(t===u)continue;
      const compared=fieldAt(pair(u,t),'pair'+F.key([u,t]));
      revisit(compared);
      conversationAt([...compared,...visit]);
    }
    for(const b of ['A','B']){
      const u=(t+1)%4;
      const middle=b==='A'?[...start,t]:[...pair(u,t),'field:pair'+F.key([u,t])];
      revisit([...middle,...visit,t]);
      const detours=Object.values(C.details).filter(([track])=>track===t);
      for(const [i,[,turns]] of detours.entries()){
        const path=J.decisionVisit(t,turns,b==='B'?middle:undefined);
        conversationAt(path);
        const last=read(path);
        const ending=J.menu(last).turns.find(c=>C.endings[c.key]?.[1]===b);
        if(ending)path.push(ending.id);
        const sign=['Yield','Mutual','Habitat','Mutual'][t];
        add(copy.carried[t][b+(i+1)],[...path,i?'end2:'+t:t,'sign:'+sign,'wake']);
      }
      // Wait for the usual fifth-body and seventh-body decisions.
      let path=[...middle,...visit,t,...visit];
      while(read(path).body<5){
        conversationAt(path);
        path.push(J.menu(read(path)).turns[0].id,'rest',...visit);
      }
      conversationAt(path);
      for(const id of [t,'end2:'+t]){
        const after=[...path,id];
        revisit(after);
        if(t===0&&b==='B'&&id===t)revisit(after.map(x=>x==='field:turn'?'field:arch':x));
        if(t===0&&b==='A'&&id===t)conversationAt([...after,...visit]);
      }
      path=[...middle,...visit];
      while(read(path).body<7)path.push(J.menu(read(path)).turns[0].id,'rest',...visit);
      conversationAt(path);
    }
  }
  for(const sight of ['field:turn','field:arch']){
    const away=fieldAt([...J.examples.tag,sight,0,'field:find0','field:try0','wake'],'away');
    const later=[...fieldAt(away,'cover'),'fall','wake'];
    fieldAt(later,'listen');fieldAt(later,'call');
    const why=fieldAt(fieldAt(later,'where'),'why');
    for(const id of ['thread','decline','water']){
      const after=fieldAt(why,id);
      add(F.departure(read(after).field),[...after,...pass(6)]);
    }
  }
  function atTill(path){
    for(const key of F.outsideOptions(read(path))){
      const [q,a]=F.outside[key],after=[...path,'outside:'+key];
      add(q,path);add(a,after);
      atTill(after);
    }
  }
  atTill(pass(6));
  return routes;
}
if(typeof module!=='undefined')module.exports=playRoutes;
