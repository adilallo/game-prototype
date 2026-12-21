// Reconstruct a single legal route using the same actions as Play from here.
// Edits affect card text only. Every reference here uses original wording.
function traceRoute(target,path,J,F,copy){
  const steps=[];
  let cursor=0,state=J.replay([],101,0,0,true);
  const step=(text,via='',at=cursor)=>steps.push({text,body:state.body,via,at});
  const systemOnly=!path.includes('open');
  if(systemOnly)step(state.assistant,'Wake');
  for(const [i,action] of path.entries()){
    const before=state;
    cursor=i+1;
    state=J.replay(path.slice(0,cursor),101,0,0,true);
    if(action==='open'){
      if(!state.field.sight)step(copy.swimmer,'Listen');
      step(state.pending.prompt,state.field.sight?'Listen':'');
    }else if(action==='rest'||action==='later'){
      step(action==='rest'?'Leave it there':'Pause','',i);
    }else if(String(action).startsWith('say:')){
      const turn=state.pending.turns.at(-1);
      step(turn.q,'',i);step(turn.a);
    }else if(String(action).startsWith('field:')){
      const note=state.field.notes.at(-1);
      step(note.q,'',i);
      if(action==='field:turn'||action==='field:arch'){
        step(F.sights[state.field.sight].change);
        step(state.pending.prompt);
      }else{
        step(note.a);
        const observation=state.field.visits.at(-1);
        if(observation?.report&&observation.cause===note.q)step(observation.report,'System file');
      }
    }else if(typeof action==='number'||String(action).startsWith('end2:')){
      const [q,a]=state.field.answer;
      const track=state.talk.history.at(-1).next;
      step(q,J.menu(before).subjects.includes(track)?'':'Change the subject',i);
      step(a);
      if(state.field.answer[2])step(state.field.answer[2],'What changed');
      if(state.field.answer[3])step(state.field.answer[3],'System file');
    }else if(String(action).startsWith('sign:')){
      step(copy.powers[J.owed(before)],'Boon earned',i);
      step(action.slice(5),'Choose a sign',i);
    }else if(String(action).startsWith('outside:')){
      const [q,a]=F.outside[state.outside];
      step(q,'Optional draft · Gas station',i);
      step(a);
    }else if(systemOnly||state.status==='escaped'||action==='fall'&&state.body===1){
      step(state.assistant,state.log.at(-1).event);
    }
  }
  // Some targets are available choices, passive observations, or questions
  // opened in a separate view. Stop before choosing an offered reply.
  const reached=steps.findIndex(step=>step.text===target);
  if(reached>=0)return steps.slice(0,reached+1);
  let via='';
  const place=F.paths.find(p=>p.rule===target);
  if(place)via='Return to '+place.object;
  else if(target==='Your fallen body stays still.')via='Private field notes';
  else if(copy.carried.some(set=>Object.values(set).includes(target)))via='Body record · Carried forward';
  else if(J.signs.includes(target))via='Choose a sign';
  else if(Object.values(copy.tips).includes(target))via='First-time guidance';
  else if(state.status!=='escaped'){
    copy.guideQuestions(state,(q,a)=>{
      if(target===q||target===a)via='Ask the assistant';
      if(target===a)step(q,via);
      return '';
    });
    if(state.pending?.open&&state.field.sight){
      const c=J.replyStep(state).choices.find(c=>c.words[0]===target);
      if(c&&!J.menu(state).subjects.includes(Number(String(c.id).split(':').at(-1))))via='Change the subject';
    }
  }
  step(target,via);
  return steps;
}
if(typeof module!=='undefined')module.exports=traceRoute;
