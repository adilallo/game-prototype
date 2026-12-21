// Separate source regions keep the prototype's deal distinct from the new
// conversation rules. A matching literal in either source is one vertex.
function mapJourney({group,add,pair,tie,names}){
  const d=typeof module==='undefined'?journeyText:require('./journey-text.js');
  const items=Object.entries,R=d.reflections;
  const section=(id,name,row)=>group('3d.'+id,name,'3D prototype',row+10);
  const tracks=names.map(n=>n.toLowerCase());
  const notices=section('notice','Assistant · Milestones',0);
  const themes=section('themes','Questions in the notebook',0);
  const claims=section('claims','Challenging an answer',0);
  const past=section('past','Earlier recorded answers',0);
  const start=add(notices,0,'3d.system','rule','System assistant');
  const voice=add(notices,3,'3d.voice','rule','Unrecognized voice');
  tie(add(notices,2,'3d.sender','rule','Unrecognized communication'),voice,'Incoming message','field');
  const questions={},answers={},heard={};
  const invite=(from,key,label)=>tie(from,questions[key],label,'menu');
  const variants=(g,col,k,role,lines,tag)=>lines.map((s,i)=>add(g,col,k+'.'+i,role,s,tag));
  for(const [id,[name,,text]] of items(R.themes)){
    const q=add(themes,Math.floor(Object.keys(R.themes).indexOf(id)/6),'theme.'+id,'note',text,name);
    if(R.together[id])tie(q,add(themes,3,'both.'+id,'note',R.together[id],name),'After hearing both accounts','field');
  }
  for(const [id,text] of items(d.assistant)){
    heard[id]=add(notices,1,'notice.'+id,'system',text,id);
    tie(start,heard[id],id);
  }
  const labels=['First impressions','Room and value','Stops and services','Recognition and loss','Harvest'];
  const topics=labels.map((title,i)=>section('assistant'+i,'Assistant · '+title,1));
  const when=['Recent actions','Checks and results','Greetings'].map((title,i)=>section('greet'+i,title,2));
  const gates={
    name:['Own name','Assigned name'],different:['Own name','Assigned name'],
    care:['Harvest','Before Harvest'],stay:['After falling','Still in the test'],
    replace:['After falling','Harvest','Ordinary test'],enough:['Harvest','From step 3','First two steps'],
    places:['All five places','Already qualified','Qualified for a future body','Before qualifying'],
    test:['Ordinary test',...Object.values(d.guides.TESTS).slice(0,6).map(row=>row[0])],
    warn:['Offload hides the check','Visible check'],hurt:['Broken part','No broken part'],
    mine:['Harvest','Before Harvest'],
    loss:['Bill limit','Harvest collection','Broken part','Final check','Earlier score was enough','Final score too low']
  };
  for(const [index,[key,[topic,qs,as]]] of items(d.topics).entries()){
    const g=topics[Math.floor(index/13)],col=Math.floor((index%13)/4)*2;
    questions[key]=variants(g,col,'assistant.'+key+'.q','you',qs,topic);
    answers[key]=heard[key]=variants(g,col+1,'assistant.'+key+'.a','system',as,topic);
    for(const [i,answer] of answers[key].entries()){
      const q=key==='test'?[questions.test[i?0:1]]:key==='job'?[questions.job[1]]:questions[key];
      tie(q,answer,gates[key]?.[i]??'Answer');
    }
    const thought=R.assistant[key];
    if(thought){
      const note=add(g,col+1,'thought.'+key,'note',thought[1],topic);
      tie(answers[key],note,'What you know','field');
      tie(note,'theme.'+thought[0],'Pinned question','field');
    }
  }
  for(const [key,[,,,next]] of items(d.topics)){
    if(key==='name'){
      for(const to of ['fits','different'])invite(answers.name[0],to,'Own name');
      for(const to of ['job','refuse','fits'])invite(answers.name[1],to,'Assigned name');
    }else for(const to of next)invite(answers[key],to,'Follow-up if available');
  }
  for(const [key,next] of items({promise:['hand'],personal:['hand'],trade:['belong'],job:['same','rest'],fits:['same'],refuse:['same'],name:['refuse'],count:['learn'],goal:['learn'],passed:['learn'],rest:['hold'],future:['measure'],again:['measure'],care:['enough'],stay:['promise']}))
    for(const to of next)invite(answers[key],to,'Invitation in a later context');
  for(const [lines,next,line] of d.notices){
    const block=line<360?0:line<390?1:2;
    const ids=variants(when[block],Math.floor((line-[307,360,390][block])/9),'greeting.'+line,'system',lines,'Assistant');
    tie(start,ids,'When the body or stop changes','menu');
    for(const key of next)invite(ids,key,'Available question');
  }
  const rename=section('rename','Changes of name',2);
  heard.designation=add(rename,3,'designation','system','I call you {title}.');
  tie(start,heard.designation,'Designation');
  tie(start,'reason','At the time of renaming','menu');
  const renameLines=variants(rename,2,'rename','system',d.rename.slice(1,-1),'New name');
  const reason=add(rename,3,'reason','system',d.rename.at(-1));
  tie(start,renameLines,'Possible new assessment','menu');
  tie(renameLines.slice(0,-1),reason,'Reason for the change','field');
  tie(renameLines.at(-1),questions.job,'After collection','field');
  tie(reason,heard.designation,'New title','field');
  invite(reason,'job','Ask about a new name');
  heard.designation=[heard.designation,reason];
  const recap=variants(notices,2,'recap','system',d.recap,'Recap');
  tie([heard.fall,heard['fall.initial']],recap,'Fall recap','field');
  heard.collection=variants(notices,2,'collection','system',d.collection,'Harvest');
  tie(heard['tip.harvest'],heard.collection,'If a part was taken','field');
  tie(heard['tip.harvest'],add(notices,3,'win','system','I’ve counted twice. There’s still enough of you left. I have to let you go.'),'Escape');
  for(const [key,s] of items(d.descriptions)){
    const note=add(rename,1,'observed.'+key,'system',s,key);
    tie(note,reason,'If the part changes your name','field');
    const text=d.rename[1].replace('{expected work}',d.prospects[key]).replace('{choice}','made room for').replace('{new part}',d.parts[key].name);
    tie(add(rename,0,'potential.'+key,'system',text,key),reason,'On a swap','field');
  }
  for(const [head,byLead] of items(d.identities)){
    const g=section('title.'+head,head+' · Public names',3);
    for(const [lead,[title,reading]] of items(byLead)){
      const key='name.'+head+'.'+lead;
      const label=head+' + '+lead;
      tie(questions.job,add(g,0,key,'system','The '+title,label),label,'field');
      tie(key,add(g,1,key+'.reading','system',reading,label),'Reading for this name');
      tie(key+'.reading','thought.job','What you know','field');
      heard.job.push(key+'.reading');
    }
  }
  const masks=section('private','Mask · Private names',3);
  let last=questions.different;
  for(const [i,row] of d.mask.entries()){
    const words=variants(masks,i,'mask.'+i,'you',row,'Slot '+(i+1));
    tie(last,words,i?'Next word':'Choose a private name','field');last=words;
  }
  tie(last,answers.different[0],'Your own name');
  const prompts={},replies={};
  const titles=['First fall','Silence','Pattern','Beyond','New body','Last thought','New place','Harvest','Growth','Return','Pause','Follow-up','Name','Recognition','Record','Count','What to keep','Script','Witness','Outside','Free choice','Trust','Price','Why','Trading places'];
  for(const [i,[key,scene]] of items(d.scenes).entries()){
    const g=section('scene.'+key,'Voice · '+titles[i],4+Math.floor(i/5));
    const prompt=prompts[key]=add(g,0,'3d.'+key,'voice',scene.ask||d.draft[key],key);
    if(!scene.ask)tie(voice,prompt,'Opening · '+titles[i],'later');
    const reflection=R.voice[key];
    if(reflection){
      const note=add(g,3,'reflection.'+key,'note',reflection[1]);
      tie(prompt,note,'On reflection','field');
      tie(note,'theme.'+reflection[0],'Notebook','field');
    }
    for(const [track,words] of items(scene)){
      if(track==='ask')continue;
      const [q,a,next,q2,a2]=words;
      const id='3d.'+key+'.'+track;
      const label=track==='link'?'Link':names[tracks.indexOf(track)];
      pair(g,1,id,[q,a],'voice',label);
      tie(prompt,id,track==='link'?'If a link is dealt':label+' · if dealt');
      if(next)tie(id+'.a','3d.'+next,'If the exchange continues','line');
      const thought=R.readings[key]?.[tracks.indexOf(track)];
      if(thought)tie(id+'.a',add(g,3,id+'.note','note',thought,label),'What you know','field');
      if(q2){
        tie(prompt,pair(g,1,id+'.alt',[q2,a2],'voice',label+' · 2'),label+' · second ending');
        (replies[track]??=[]).push(id+'.a',id+'.alt.a');
      }
      for(const [j,[earlier,reply,thought]] of (d.challenges[key]?.[track]??[]).entries()){
        const n=add(claims,Math.floor(i/6)*2,id+'.challenge.'+j,'voice',reply,label);
        tie(id,n,'Alternative if heard · '+earlier,'field');
        for(const k of earlier.split(' '))tie(heard[k],n,'Prerequisite · '+titles[i]+' / '+label,'field');
        tie(n,add(claims,Math.floor(i/6)*2+1,n+'.note','note',thought),'Notebook');
        if(next)tie(n,'3d.'+next,'If the exchange continues');
      }
    }
  }
  for(const [k,[theme,thought]] of items(R.tracks)){
    const n=add(themes,4,'trackNote.'+k,'note',thought,k);
    tie(replies[k],n,'Track reflection','field');tie(n,'theme.'+theme,'Notebook','field');
  }
  for(const [key,words] of items(d.paths))for(const [stage,lines] of items(words)){
    const p=pair(past,2*tracks.indexOf(key),'saved.'+key+'.'+stage,lines,'voice',key+' '+stage);
    tie(voice,p,'Earlier recording · '+stage,'menu');
  }
  for(const [k,text] of items(d.connections)){
    const a=add(past,8,'joined.'+k,'voice',text,k);
    tie(voice,a,'Earlier pairing · '+k,'menu');
    tie(a,add(past,9,'join.'+k,'note',R.joins[k]),'Notebook');
  }
  const family=section('family','Recognising a family',9);
  for(const [k,clue] of items(d.clues)){
    const end=' Look for the '+d.shapes[k]+'. That’s the sign of '+k+'.';
    const id=pair(family,0,'family.'+k,['Do my {part} and {other part} have something in common?',clue+end],'voice',k);
    tie(voice,id,'After using both parts · '+k,'field');
    invite(id+'.a','mark','Ask about the sign');
    for(const [p,s] of items(d.examples))if(d.parts[p].family===k){
      const q=pair(family,2,'example.'+p,['What does the assistant see in my '+d.parts[p].name+'?',s+end],'voice',k);
      tie(voice,q,'After repeated use','field');
      invite(q+'.a','mark','Ask about the sign');
    }
  }
  for(const [i,[theme,variants]] of items(d.road).entries()){
    const g=section('road.'+theme,'Road · '+R.themes[theme][0],9+Math.floor((i+1)/5));
    for(const [kind,[direct,general,system,reply]] of items(variants)){
      const k=theme+'.'+kind,id='road.'+k;
      const match=d.findings.find(([key,t])=>key===theme&&(t===kind||t.startsWith('{')||t.startsWith(kind+'{')));
      const fact=match?add(g,0,id+'.fact','note',match[2],kind):'theme.'+theme;
      if(match)tie('theme.'+theme,fact,'Pinned observation','field');
      const same=add(g,1,id,'you',direct,kind),later=add(g,1,id+'.later','you',general,kind);
      const a=add(g,2,id+'.system','system',system,kind),v=add(g,2,id+'.voice','voice',reply,kind);
      tie(fact,same,'Ask about this observation');
      tie(fact,later,'Ask another assistant','later');
      tie(same,a,'Current body');tie(later,a,'Later body');tie(same,v,'Ask the voice');
      if(d.part[k]){
        const specific=add(g,1,id+'.part','you',d.part[k]);
        tie(fact,specific,'Known part or title');tie(specific,[a,v],'Specific question');
      }
      if(d.after[k]){
        const after=add(g,3,id+'.after','you',d.after[k]);
        tie(a,after,'After the assistant');tie(after,v,'Ask the voice');
      }
    }
  }
  const practice=section('guide','First meeting & practice',-1);
  let prev=add(practice,0,'wake','road','You have a body.');
  for(const [i,[role,s]] of [
    ['system','I’m your assistant. I’ll look after every part of you.'],
    ['system','I’ll light up when I have something to tell you. You can talk to me anytime.'],
    ['you','Where are we?'],
    ['system','At the start of the road. I have 6 tests to see you through. Let’s count your parts before we set out.'],
    ['you','Can I see my body?'],
    ...d.practice.map(s=>['system',s]),
    ['system','Insulation stopped the check. You’re ready. Let’s see what you can do with your own parts.']
  ].entries()){
    const node=add(practice,Math.floor(i/5),'practice.'+i,role,s);
    tie(prev,node,'Guided practice');prev=node;
  }
  tie('practice.1','practice.4','Inspect right away');
  tie('practice.5',add(practice,1,'practice.pick','system','Select Testament Gland to replace it.'),'Picking a part');
  tie('practice.pick','practice.6','After the swap');
  tie('practice.'+(4+d.practice.length),add(practice,6,'practice.end','system','Insulation stopped the check. Let’s go back to where you left off.'),'On replay');
  tie(prev,start,'Start a body');tie('wake',start,'Skip guidance','menu');
  tie(start,'theme.guide','Guidance','field');
  tie(voice,'theme.heard','Unanswered opening','field');

  for(const [key,from] of items({'prompt.fall.0':['fall.initial'],'prompt.fall.1':['fall'],'prompt.fall.2':['fall'],
    'prompt.fall.limit':['qualify.4','qualify.5'],'prompt.fall.harvest':['tip.harvest'],'prompt.growth':['growth.4','growth.5']})){
    tie(from.map(k=>heard[k]),prompts[key],'Shared event · separate channels','field');
  }
  tie('opening','3d.prompt.fall.0','Compare first contact in the 3D script','menu');
  tie('system.0.0','wake','Compare the two introductions','menu');
  const memory=add(notices,4,'3d.memory','voice','Last time you told me, “{last selected reply}”');
  tie(voice,memory,'Remember the previous body','later');
  for(const [key,scene] of items(d.scenes))if(!scene.ask&&key!=='prompt.follow')
    tie(memory,prompts[key],'New body · opening','later');
  tie(voice,add(notices,4,'3d.remember','voice','I remember that answer. Would you say it again?'),'Reopen an earlier reply','later');
  for(const [key,text] of items(d.thoughts)){
    const k=['job','job','warn','care','replace'][key];
    tie(answers[k],add(themes,5,'thought.extra.'+key,'note',text),'Contextual reflection','field');
  }
  const parts=section('parts','Parts & signs',-1);
  const arrival=variants(parts,0,'arrivals','system',['I’ve added a new part.','I’ve added two new parts.'],'New parts');
  tie(start,arrival,'Part arrivals','later');
  for(const [i,word] of ['it','them'].entries()){
    const a=add(parts,0,'arrivals.find.'+i,'system','Look for '+word+' in your starting body and at scrap heaps.');
    tie(arrival[i],a,'Find the new parts');
  }
  for(const [i,[k,p]] of items(d.parts).entries()){
    const col=1+Math.floor(i/6)*3;
    const id=add(parts,col,'part.'+k,'road',p.name,p.family);
    tie(start,id,'Part in view','field');
    const desc=add(parts,col+1,id+'.text','road',p.text,p.name);
    tie(id,desc,'Inspect the part');
    const word=add(parts,col+2,id+'.word','system',d.words[k],p.family);
    tie(id,word,'Work named by the assistant','field');
    tie(id,['observed.'+k,'potential.'+k],'Use or swap the part','field');
    tie(id,'example.'+k,'Family clue after repeated use','field');
    tie(id,'family.'+p.family,'With another part of this family','field');
    tie('family.'+p.family+'.a','theme.families','Family knowledge','field');
  }
  const help=section('help','Stops, rules & awards',-1);
  const sign=add(help,0,'3d.award','voice','Choose a sign to carry it.');
  const signed=add(help,2,'3d.signed','voice','It goes with that sign now, in every body.');
  for(const [i,[table,rows]] of items(d.guides).entries()){
    for(const [k,[name,text]] of items(rows)){
      const col=i*2,id='guide3d.'+table+'.'+k;
      const card=add(help,col+1,id,name?'note':'boon',text,name||k);
      if(!name){
        tie(replies[k],card,'Only if this answer earns the '+k+' boon','field');
        tie(card,sign,'Unassigned boon');
        continue;
      }
      const heading=add(help,col,id+'.name','note',name);
      tie(start,heading,'When encountered · '+table,'menu');tie(heading,card,'What you know');
      if(d.tips[k]){
        tie(heading,add(help,col+1,id+'.tip','system',d.tips[k]),'First visit');
        invite(id+'.tip',({clinic:'hurt',desk:'route',lender:'debt',dispensary:'dose',certifier:'certify',heap:'heap'})[k],'Ask at this stop');
      }
      if(table==='TESTS')invite(card,k==='harvest'?'harvest':'test','Ask about the test');
    }
  }
  tie(start,variants(help,0,'tip3d','system',d.extraTips,'Guidance'),'First use','field');
  for(const k of Object.keys(d.clues)){
    const choice=add(help,1,'sign.'+k,'you',k);
    tie(sign,choice,'If unassigned');tie(choice,signed,'Assign');
  }
}
if(typeof module!=='undefined')module.exports=mapJourney;
