// Persistent Two voices clock. Only the engine supplies settled events.
// A message owns its plan, source and menus, even across a change of body.
(function(root){
  'use strict';
  const D=typeof module==='undefined'?root.PLEB_DIALOGUE:require('./dialogue.js');
  const line=typeof module==='undefined'?root.PLEB_LINE:require('./lines.js');
  const data=typeof module==='undefined'?root.PLEB_DATA:require('./data.js');
  const connected=root.PLEB_CONNECTED;
  const journey=!!root.PLEB_JOURNEY;
  const tracks=Object.keys(data.TRACKS);
  const topic=t=>line(tracks[t]+'.topic').text;
  const body=c=>'Body '+c.body+(c.attempt>1?' · attempt '+c.attempt:'');
  const available=c=>!c.pending && c.sent<2 && c.talk.held.length<tracks.length;
  function notice(c,id,values){
    c.notice=line(id,values);
    c.assistant.push({...c.notice,position:c.transcript.length});
  }
  function celebrate(c,key,values){
    if(c.tips[key])return;
    c.tips[key]=true;
    c.assistant.push({...line('tip.'+key,values),position:c.transcript.length});
  }

  // Old offers were irrevocable. Preserve them without inventing a route,
  // branch or callback source. A turning already on screen still owns its yes.
  function importAwards(s){
    const w=s.way, c=w.channel;
    if(!c)return;
    if(s.sign?.track)w.held[s.sign.track]=true;
    if(s.turning?.stage==='yes' && s.over)w.ready[s.turning.way]=true;
    for(const [i,t] of tracks.entries()){
      // A legacy reply may still select an already offered track.
      if(w.ready[t] && !(s.turning && !s.over)){
        w.held[t]=true;
        w.ready[t]=false;
      }
      if(Object.values(w.boons).includes(t))w.held[t]=true;
      if(w.held[t] && !c.talk.held.includes(i))c.talk.held.push(i);
    }
  }
  const oldLimit=run=>run>=5?5:run>=3?4:3;
  const late=Object.keys(data.PARTS).filter(id=>data.PARTS[id].late);
  // A previous save had either all six or none. Earlier versions without
  // that flag opened the entire pool on Body 3. Preserve both arrangements.
  function restoreParts(c,oldAccess){
    if(typeof c.laterParts==='object' && c.laterParts)return;
    const all=c.laterParts ?? oldAccess;
    c.laterParts=Object.fromEntries((all?late:[]).map(id=>[id,{}]));
  }

  // The journey rewards actual use, including automatic effects. Recover
  // older progress without replaying milestones or changing a settled deal.
  const originals=Object.fromEntries(late.map(id=>[id,Object.keys(data.PARTS).filter(other=>
    !data.PARTS[other].late && data.PARTS[other].family===data.PARTS[id].family)]));
  function earnParts(s,live=false){
    if(!journey || s.practice)return;
    const w=s.way,pool=w.channel.laterParts;
    for(const id of late){
      if(pool[id])continue;
      if(data.RULES.thirdPartsFromBody && !originals[id].every(part=>w.count[part]?.used>0))continue;
      pool[id]={body:s.run};
      if(live && s.test)(s.test.earnedParts??=[]).push(id);
    }
  }

  // Only the original 2D page schedules pairs by body and conversation.
  function pairBaseline(w,families){
    const uses={};
    for(const [id,count] of Object.entries(w.count))if(count.used)uses[id]=count.used;
    return {families:[...families],uses,exchanges:w.channel.talk.history.length};
  }
  function familyProgress(w,families,start){
    // Discover a family, or try two distinct parts of a known family.
    // Merely receiving, equipping or repeatedly using one part won't do it.
    if(families.some(f=>!start.families.includes(f)))return true;
    const used=new Set();
    for(const [id,part] of Object.entries(data.PARTS)){
      if(!families.includes(part.family))continue;
      if((w.count[id]?.used || 0)<=(start.uses[id] || 0))continue;
      if(used.has(part.family))return true;
      used.add(part.family);
    }
    return false;
  }
  function pairDue(s,families){
    const w=s.way,c=w.channel;
    const bodies=Object.values(c.laterParts).map(part=>part.body);
    if(!bodies.length)return s.run>=data.RULES.thirdPartsFromBody+(5-c.unlocked);
    const last=Math.max(...bodies);
    const gap=s.run-last;
    if(gap>=3)return true;
    // Older saves with a partial pool retain their elapsed time.
    const start=c.pairStart ??= pairBaseline(w,families);
    // Leave one body to try the parts after back-to-back arrivals.
    if(gap===1 && bodies.includes(last-1))return false;
    const track=c.talk.history.length>start.exchanges;
    const family=familyProgress(w,families,start);
    return gap===1 ? track && family : track || family;
  }

  // Check again on each new body, before either the deal or the first heap.
  // Choose only this pair, without consuming any game randomness.
  function addPair(s,families){
    const w=s.way,c=w.channel;
    const remaining=late.filter(id=>!c.laterParts[id]);
    if(!remaining.length)return;
    if(!data.RULES.thirdPartsFromBody){
      for(const id of remaining)c.laterParts[id]={};
      return;
    }
    if(!pairDue(s,families))return;
    if(remaining.length>2)c.pairStart=pairBaseline(w,families);
    else delete c.pairStart;
    const familyOf=id=>data.PARTS[id].family;
    const byFamily=f=>remaining.find(id=>familyOf(id)===f);
    let room=Math.min(2,remaining.length);
    function take(id,track){
      if(!id)return;
      c.laterParts[id]=track?{body:s.run,track}:{body:s.run};
      remaining.splice(remaining.indexOf(id),1);
      room--;
    }
    // Prefer the most recently learned family. Merely seeing a sign or
    // holding a matching part hasn't taught the player its name.
    const discovered=[...families].reverse();
    const familyPick=()=>discovered.map(byFamily).find(Boolean);
    take(familyPick());

    // Follow actual completed conversations, including both sides of a
    // connection. Pending replies keep their original deal and score.
    const recent=new Set();
    for(const h of c.talk.history.slice().reverse())
      for(const t of h.link?.pair ?? [h.next])recent.add(tracks[t]);
    const signs={...w.boons,...c.assignments};
    for(const track of recent){
      if(!room)break;
      const id=remaining.find(id=>signs[familyOf(id)]===track) ??
        data.TRACKS[track]?.parts.find(id=>remaining.includes(id));
      take(id,track);
    }
    if(!room)return;
    // A player can skip every conversation. Use their work on the road,
    // with catalogue order breaking ties, to keep the same pace.
    const uses={};
    for(const [id,part] of Object.entries(data.PARTS))
      uses[part.family]=(uses[part.family]||0)+(w.count[id]?.used||0);
    remaining.sort((a,b)=>uses[familyOf(b)]-uses[familyOf(a)]);
    while(room)take(familyPick() ?? remaining[0]);
  }
  function wake(s,layout,{legacy=false,resuming=false,families=[]}={}){
    const w=s.way;
    const c=w.channel??={layout:layout>>>0,unlocked:legacy?oldLimit(s.run):3,
      largestUsed:3,talk:D.dialogue(),recalled:[],tips:{},pending:null,assignments:{},transcript:[]};
    // A retained tag at step 3 or 5 proves the preceding big test passed.
    // The step where a body fell never counts as a pass by itself.
    if(legacy)for(const b of s.bodies||[]){
      if(!Number.isInteger(b?.run) || b.run<1 || b.run>=s.run ||
         !Number.isInteger(b.step) || b.step<0 || b.step>5)continue;
      const limit=qualification(b.step);
      c.unlocked=Math.max(c.unlocked,limit);
      c.largestUsed=Math.max(c.largestUsed,Math.min(limit,oldLimit(b.run)));
      if(!b.left && b.run===s.run-1)c.fall={body:'Body '+b.run,test:b.step+1};
    }
    connected?.restore(c,s);
    const previousBody=c.body ?? (resuming ? s.run : s.run-1);
    restoreParts(c,(legacy || c.body!==undefined) && previousBody>=3);
    if(journey)earnParts(s);
    const retry=c.body===s.run;
    if(!retry){
      if(!journey && !resuming)addPair(s,families);
      c.previousFall=c.fall??null;
      c.fall=null;
      c.regular=false;
      c.sent=0;
      c.lastContact=-1;
    }
    c.body=s.run;
    c.attempt=retry?c.attempt+1:1;
    // A resumed body keeps its old limit and road bookings. New deals
    // may use the additional qualifications proved by those old tags.
    c.eligible=resuming ? oldLimit(s.run) : c.unlocked;
    c.assistant=[];
    delete c.tip; // A carried legacy banner belongs to the previous attempt.
    c.notice=c.receipt=null;
    if(c.pending)c.pending.fresh=false;
    importAwards(s);
    if(w.mail.includes('harvest') && !s.turning){
      w.inbox.push({run:s.run,text:data.TALK.news.harvest,you:false});
      w.mail=w.mail.filter(x=>x!=='harvest');
    }
    if(!s.over && !s.step && !s.test)celebrate(c,'intro');
  }
  const qualification=passed=>passed>=4?5:passed>=2?4:3;
  function migrate(s){
    const saved=s.way.channel;
    if(saved){
      connected?.restore(saved,s);
      restoreParts(saved,s.run>=3);
      if(journey)earnParts(s);
      // Older saves kept one active tip outside the thread. Preserve its
      // actual wording, without replaying previously dismissed tips.
      if(saved.tip){
        saved.assistant.push({...saved.tip,position:saved.transcript.length});
        delete saved.tip;
      }
      return;
    }
    wake(s,s.seed,{legacy:true,resuming:true});
    const c=s.way.channel;
    // Reaching a later step or a settled pass is evidence. A drawn test isn't.
    const passed=s.step+Number(Boolean(s.test?.result?.pass));
    const qualified=qualification(passed);
    c.largestUsed=Math.max(c.largestUsed,Math.min(qualified,c.eligible));
    c.unlocked=Math.max(c.unlocked,qualified,oldLimit(s.run+Number(Boolean(s.over && !s.over.nobody))));
    if(s.over?.kind==='fall' && !s.over.nobody)c.fall={body:body(c),test:s.step+1};
  }
  function draw(c,offset){
    let n=(c.layout+Math.imul(c.body,0x9e3779b9)+offset)>>>0;
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  function contact(c,test,kind,values={},reference=null){
    if(!available(c) || (kind!=='growth' && c.regular))return;
    if(kind!=='growth')c.regular=true;
    c.sent++;
    // Test index at the next pause. A fall never advances the test.
    c.lastContact=kind==='fall'?test-1:test;
    const history=c.talk.history,last=history.at(-1);
    const opening=!reference && last && !c.talk.held.includes(last.next)?last.link?.pair??[last.next]:[];
    const prompt=kind==='fall'?'fall.'+(test===6?'harvest':c.eligible<c.unlocked?'limit':history.length%3):kind;
    const context={test,...values};
    // The offer belongs to the question. Waiting to answer it, including
    // across a new body, cannot turn a middle reply into a different ending.
    let goal=3;
    if(!c.talk.held.length){
      if(c.body<data.RULES.firstBoonFromBody)goal=0;
      else if(c.body>=data.RULES.firstBoonEaseBody)goal=2;
    }
    c.pending={kind,test,layout:c.layout,reference,source:line('source.'+kind,context),
      prompt:line('prompt.'+prompt,context),sent:body(c),intro:opening.map(topic).join(' + '),
      read:false,open:false,fresh:true,plan:D.deal(c.talk,c.layout,goal),steps:[],replies:[],replyBodies:[]};
  }
  function between(c,test){
    const prior=c.previousFall;
    if(!prior || !available(c) || c.regular || c.largestUsed<c.eligible || test<=c.lastContact+1)return;
    const roll=draw(c,0);
    if(roll>=0.65 && test===prior.test)return contact(c,test,'return',{prior:prior.body});
    if(test===prior.test || test!==[1,3,5][Math.floor(draw(c,1)*3)])return;
    if(roll<0.25){
      const open=t=>!c.talk.held.includes(t);
      const past=c.talk.history.slice(0,-1).filter(h=>!c.recalled.includes(h.run) && h.route.some(open));
      if(!past.length)return;
      const h=past[Math.floor(draw(c,2)*past.length)];
      const track=h.route.find(t=>open(t) && t!==h.next)??h.next;
      const exchange=h.run;
      contact(c,test,'follow',{topic:topic(track),exchange,body:h.replyBodies[h.route.indexOf(track)]},{exchange,track});
      c.recalled.push(exchange);
    }else if(roll<0.40)contact(c,test,'pause');
  }
  function event(s,kind){
    if(s.practice)return;
    const c=s.way.channel,test=s.step+1;
    c.notice=c.receipt=null;
    if(c.pending)c.pending.fresh=false;
    if(kind==='fall'){
      c.fall={body:body(c),test};
      notice(c,c.unlocked===3?'fall.initial':'fall');
      return connected ? connected.introduce(c,s) : contact(c,test,'fall');
    }
    // A voluntary departure leaves a record, never a fall or a new
    // question. Leave any pending exchange available on the result screen.
    if(kind==='win' || kind==='left' || kind==='retry')return;
    if(test===2 || test===4){
      const places=test===2?4:5;
      if(c.eligible>=places){
        notice(c,'growth.'+places);
        if(c.largestUsed<places){
          c.largestUsed=places;
          if(!connected)contact(c,test,'growth',{places});
        }
      }else{
        c.unlocked=Math.max(c.unlocked,places);
        notice(c,'qualify.'+places);
      }
    }else if(test===1)celebrate(c,'big',{value:s.test.result.quote});
    else if(test===5)celebrate(c,'harvest');
    if(!connected)between(c,test);
  }

  // Freeze siblings as shown. IDs in replies include link and end2:t,
  // whereas the route in the scoring history contains normalized track IDs.
  function menu(c){
    const {plan,replies}=c.pending;
    const options=D.options(plan,replies).map(id=>{
      const route=[...replies,id];
      const from=D.recall(c.talk,plan,replies,id);
      if(D.options(plan,route).length){
        const memory=c.talk.history.find(h=>h.offer===id);
        if(memory)return {id,from,callback:memory.run,memory:memory.node,
          line:line(tracks[id]+'.callback.'+memory.node,{reply:memory.steps?.at(-1)?.selected.text})};
        if(c.talk.held.includes(id))return {id,from,line:line('reply.legacy',{topic:topic(id)})};
        return {id,from,line:line(tracks[id]+'.via')};
      }
      const {link,next,node}=D.resolve(c.talk,route,plan);
      if(link)return {id,link,line:line('reply.link',{a:topic(link.pair[0]),b:topic(link.pair[1])})};
      return {id,from,line:line(tracks[next]+'.'+node)};
    });
    return presented(c.pending,options);
  }
  // A presentation can update the wording of an unchosen option. Record
  // exactly what was offered without overwriting the original saved menu.
  function presented(p,options){
    if(!line.reply)return options;
    return options.map(m=>({...m,line:line.reply(p,m)}));
  }
  function actions(c){
    if(connected && c.connected)return connected.actions(c);
    const p=c.pending;
    if(!p)return [];
    const token=[c.talk.history.length,p.replies.length].join(':');
    const action=(type,label,id='')=>({type,label,id,at:'channel',key:[type,token,id].join(':')});
    const out=p.open?presented(p,p.menu).map(m=>action('reply',m.line.text,m.id)):
      [action('read',p.read?'Resume reply':'Read message')];
    if(p.open || p.fresh)out.push(action('later',p.open?'Reply later':'Later'));
    return out;
  }
  function apply(w,a,s){
    if(connected && w.channel.connected)return connected.apply(s,a);
    const c=w.channel,p=c.pending,who=body(c);
    p.fresh=false;
    if(a.type==='later'){p.open=false;return;}
    if(a.type==='read'){
      if(!p.read){
        p.opened=who;
        // A presentation may phrase the opening from earlier spoken replies.
        // Freeze it on first contact along with the deal's existing menu.
        if(line.opening)p.prompt=line.opening(p.prompt,c.talk.history,who,p.test);
        c.transcript.push({body:who,sent:p.sent,intro:p.intro,line:p.prompt});
      }
      p.read=p.open=true;
      p.menu??=menu(c);
      return;
    }
    const choices=presented(p,p.menu);
    const selected=choices.find(m=>m.id===a.id).line;
    p.steps.push({body:who,choices,choice:a.id,selected});
    c.transcript.push({body:who,you:true,line:selected});
    p.replies.push(a.id);
    p.replyBodies.push(who);
    if(D.options(p.plan,p.replies).length){p.menu=menu(c);return;}
    c.talk=D.advance(c.talk,p.plan,p.replies);
    const h=c.talk.history.at(-1);
    for(const key of ['layout','kind','test','reference','source','prompt','intro','sent','opened','steps','replyBodies'])h[key]=p[key];
    h.answered=who;
    c.receipt=selected;
    if(h.offer!==null)w.held[tracks[h.offer]]=true;
    c.pending=null;
  }
  const api={scored:connected?.scored,wake,migrate,importAwards,originals,earnParts,event,actions,apply,line};
  if(typeof module!=='undefined')module.exports=api;
  else root.PLEB_CHANNEL=api;
})(globalThis);
