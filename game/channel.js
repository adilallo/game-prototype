// Persistent Two voices clock. Only the engine supplies settled events.
// A message owns its plan, source and menus, even across a change of body.
(function(root){
  'use strict';
  const D=typeof module==='undefined'?root.PLEB_DIALOGUE:require('./dialogue.js');
  const line=typeof module==='undefined'?root.PLEB_LINE:require('./lines.js');
  const data=typeof module==='undefined'?root.PLEB_DATA:require('./data.js');
  const tracks=Object.keys(data.TRACKS);
  const topic=t=>line(tracks[t]+'.topic').text;
  const body=c=>'Body '+c.body+(c.attempt>1?' · attempt '+c.attempt:'');
  const available=c=>!c.pending && c.sent<2 && c.talk.held.length<tracks.length;
  function notice(c,id,values){
    c.notice=line(id,values);
    c.assistant.push({...c.notice,position:c.transcript.length});
  }
  function guidance(c,key){
    if(c.tips[key])return;
    c.tips[key]=true;
    c.assistant.push({...line('tip.'+key),position:c.transcript.length});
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
  function wake(s,layout,{legacy=false,resuming=false}={}){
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
    const retry=c.body===s.run;
    if(!retry){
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
    if(!s.over && !s.step && !s.test)guidance(c,'intro');
  }
  const qualification=passed=>passed>=4?5:passed>=2?4:3;
  function migrate(s){
    const saved=s.way.channel;
    if(saved){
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
    c.pending={kind,test,layout:c.layout,reference,source:line('source.'+kind,context),
      prompt:line('prompt.'+prompt,context),sent:body(c),intro:opening.map(topic).join(' + '),
      read:false,open:false,fresh:true,plan:D.deal(c.talk,c.layout),steps:[],replies:[],replyBodies:[]};
    if(!c.warned){
      c.warned=true;
      c.assistant.push({...line('interrupted'),position:c.transcript.length});
      c.pending.warning=true;
    }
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
      notice(c,c.unlocked===3?'fall.initial':'fall',{limit:c.unlocked});
      return contact(c,test,'fall');
    }
    // A voluntary departure leaves a record, never a fall or a new
    // question. Leave any pending exchange available on the result screen.
    if(kind==='win' || kind==='left')return;
    if(kind==='retry')return notice(c,'retry');
    if(test===2 || test===4){
      const places=test===2?4:5;
      if(c.eligible>=places){
        notice(c,'growth.'+places);
        if(c.largestUsed<places){
          c.largestUsed=places;
          contact(c,test,'growth',{places});
        }
      }else{
        c.unlocked=Math.max(c.unlocked,places);
        notice(c,'qualify.'+places);
      }
    }else if(test===1)guidance(c,'big');
    else if(test===3 && c.eligible===3)notice(c,'advice.second');
    else if(test===5){
      guidance(c,'harvest');
      notice(c,'advice.harvest');
    }
    between(c,test);
  }

  // Freeze siblings as shown. IDs in replies include link and end2:t,
  // whereas the route in the scoring history contains normalized track IDs.
  function menu(c){
    const {plan,replies}=c.pending;
    return D.options(plan,replies).map(id=>{
      const route=[...replies,id];
      const from=D.recall(c.talk,plan,replies,id);
      if(D.options(plan,route).length){
        const memory=c.talk.history.find(h=>h.offer===id);
        if(memory)return {id,from,callback:memory.run,memory:memory.node,
          line:line(tracks[id]+'.callback.'+memory.node)};
        if(c.talk.held.includes(id))return {id,from,line:line('reply.legacy',{topic:topic(id)})};
        return {id,from,line:line(tracks[id]+'.via')};
      }
      const {link,next,node}=D.resolve(c.talk,route);
      if(link)return {id,link,line:line('reply.link',{a:topic(link.pair[0]),b:topic(link.pair[1])})};
      return {id,from,line:line(tracks[next]+'.'+node)};
    });
  }
  function actions(c){
    const p=c.pending;
    if(!p)return [];
    const token=[c.talk.history.length,p.replies.length].join(':');
    const action=(type,label,id='')=>({type,label,id,at:'channel',key:[type,token,id].join(':')});
    const out=p.open?p.menu.map(m=>action('reply',m.line.text,m.id)):
      [action('read',p.read?'Resume reply':'Read message')];
    if(p.open || p.fresh)out.push(action('later',p.open?'Reply later':'Later'));
    return out;
  }
  function apply(w,a){
    const c=w.channel,p=c.pending,who=body(c);
    p.fresh=false;
    if(a.type==='later'){p.open=false;return;}
    if(a.type==='read'){
      if(!p.read){
        p.opened=who;
        c.transcript.push({body:who,sent:p.sent,intro:p.intro,line:p.prompt});
      }
      p.read=p.open=true;
      p.menu??=menu(c);
      return;
    }
    const selected=p.menu.find(m=>m.id===a.id).line;
    p.steps.push({body:who,choices:p.menu,choice:a.id,selected});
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
  const api={wake,migrate,importAwards,event,guidance,actions,apply,line};
  if(typeof module!=='undefined')module.exports=api;
  else root.PLEB_CHANNEL=api;
})(globalThis);
