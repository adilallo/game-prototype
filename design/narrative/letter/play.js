// The whole reading lives in this tab. A checkpoint is a copy of a conversation,
// never a game save. Opening the transcript and notes does not mark anything read.
const $ = id => document.getElementById(id);
const labels = {assistant:'System assistant',voice:'Nell',you:'You',stage:'',paper:''};
const blank = () => ({page:'hub', id:null, threads:{}, joined:[], log:[], opening:true});
let state = blank();
const undo = [];
function element(tag, text, cls) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function lines(target,items) {
  for(const [speaker,text] of items) {
    const row=element('div','', 'line '+speaker);
    if(labels[speaker] && !target.lastElementChild?.classList.contains(speaker)) row.append(element('div',labels[speaker],'who'));
    row.append(element('p',text));
    target.append(row);
  }
}
function letter() {
  return Object.entries(state.threads).flatMap(([id,t])=>t.pick == null ? [] : [decision(id,t)[2]]);
}
function decision(id,t) {
  const s=stories[id];
  return t.pick === 2 ? s.extra : s.choices[t.pick];
}
function go(page,answer,question) {
  state.page=page;
  state.opening=false;
  const current=question ? [['you',question],...answer] : answer;
  state.scene=current;
  state.log.push(...current);
}
function option(text,run,kind='',hint='') {
  const list=$('choices');
  const button=element('button','', 'option '+kind);
  const number=list.childElementCount+1;
  const part=element('span',text);
  if(hint) part.append(element('small',hint));
  const key=element('em',String(number));
  key.setAttribute('aria-hidden','true');
  button.append(key,part);
  button.onclick=()=>{
    undo.push(structuredClone(state));
    run();
    render(true);
  };
  list.append(button);
}
function home() {
  go('hub',[['stage','The letter is still open. You can ask about something else or help Nell answer it.']]);
}
function write() {
  const text=letter();
  go('write',[
    ['voice','I’ll write it down. What do I tell her about coming back?'],
    ['paper',text.length ? 'Dear Nell,\n'+text.join('\n') : 'Dear Nell,']
  ]);
}
function hub() {
  for(const [id,s] of Object.entries(stories)) {
    const t=state.threads[id];
    if(t?.pick != null) continue;
    option(t ? t.clue || s.ask : s.ask,()=>{
      state.id=id;
      if(!t) {
        state.threads[id]={heard:[],details:[]};
        go('topic',[['voice',s.start]],s.ask);
      } else {
        state.page='topic'; state.scene=t.last || [['voice',s.start]];
      }
    },'',t?'Continue this conversation':'');
  }
  if(state.wish==null)option('What do you want, Nell?',()=>go('wish',[
    ['voice','I keep writing yes, then crossing it out. You just lost a body. If you made it through the Harvest, would you risk coming back for me?']
  ],'What do you want, Nell?'));
  const pending=links.filter(([a,b])=>state.threads[a]?.pick!=null && state.threads[b]?.pick!=null && !state.joined.includes(a+b));
  if(pending.length) option('There’s something I want to put together.',()=>go('links',[['stage','Something you heard earlier sounds different now.']]));
  option('Help Nell write back →',write,'next',state.opening?'Ask as much or as little as you like.':'Review the letter before sending.');
  if(letter().length) option('Read what we’ve decided.',()=>go('review',[
    ['paper',letter().join('\n\n')]
  ]),'quiet');
}
function topic() {
  const id=state.id, t=state.threads[id], s=stories[id];
  const say=(speaker,text,q)=>{
    go('topic',[[speaker,text]],q);
    t.last=state.scene;
  };
  s.leads.forEach((lead,i)=>{
    const speaker=i?'assistant':'voice';
    if(!t.heard.includes(i)) option(lead.ask,()=>{
      t.heard.push(i);
      t.clue=s.press;
      say(speaker,lead.say,lead.ask);
    },'',i?'Ask the assistant':'Ask Nell');
    else if(!t.details.includes(i)) option(i ? lead.more : moments[id].ask,()=>{
      if(!i) {
        go('moment',[['voice',moments[id].line]],moments[id].ask);
        return;
      }
      t.details.push(i);
      say(speaker,lead.detail,lead.more);
    },'',i?'Ask the assistant':'Ask Nell');
  });
  if(t.heard.length===2 && !t.deeper) option(s.compare,()=>{
    t.deeper=true;
    say('voice',s.discovery,s.compare);
  },'next','Follow up on both answers');
  if(t.heard.length) option(t.pressed?'Choose a line for the letter.':s.press,()=>{
    if (t.pressed) { state.page='choose';state.scene=[['voice',s.reveal]];return; }
    t.pressed=true;
    go('choose',[['voice',s.reveal]],s.press);
  },'','Decide what to say about this');
  option('Let’s come back to this.',home,'quiet');
}
function choose() {
  const id=state.id, t=state.threads[id], s=stories[id];
  const options=t.deeper ? [...s.choices,s.extra] : s.choices;
  options.forEach(([ask,response,entry],i)=>option(ask,()=>{
    t.pick=i;
    go('settled',[['voice',response],['paper',entry]],ask);
  }));
  if(!t.deeper || t.details.length<2) option('Wait. I have another question.',()=>{state.page='topic';state.scene=t.last;},'quiet');
  option('Leave this out of the letter for now.',home,'quiet');
}
function render(scroll=false) {
  $('back').disabled=!undo.length;
  const scene=$('scene'), choices=$('choices');
  const drafting=['hub','topic','moment','links','choose','reflection','review'].includes(state.page);
  $('quick').hidden=!drafting;
  scene.replaceChildren();
  choices.replaceChildren();
  lines(scene,state.scene);
  const name={moment:'Your turn',done:'End of the dialogue study',wish:'Your reply',hub:'What do you ask?',topic:'Your questions',choose:'Suggest a line for the letter',settled:'Added to the letter',links:'Ask Nell',write:'How should it end?',preview:'Read it over',sent:'Letter sent',review:'Your letter so far',reflection:'Back to the letter'};
  scene.append(element('div',name[state.page],'divider'));
  switch(state.page) {
    case 'hub': hub(); break;
    case 'topic': topic();break;
    case 'moment':
      moments[state.id].replies.forEach(([q,r,bye])=>option(q,()=>{
        const t=state.threads[state.id];
        t.details.push(0);
        state.bye=bye;
        go('topic',[['voice',r]],q);
        t.last=state.scene;
      }));
      option('Maybe later.',()=>{state.page='topic';state.scene=state.threads[state.id].last;},'quiet');
      break;
    case 'choose': choose();break;
    case 'wish':
      wishes.forEach(([q,r],i)=>option(q,()=>{
        state.wish=i;
        go('reflection',[['voice',r]],q);
      }));
      option('I don’t know yet.',home,'quiet');
      break;
    case 'links':
      for(const [a,b,q,r] of links) {
        if(state.threads[a]?.pick==null || state.threads[b]?.pick==null || state.joined.includes(a+b)) continue;
        option(q,()=>{
          state.joined.push(a+b);
          go('reflection',[['voice',r]],q);
        });
      }
      option('Go back.',home,'quiet');
      break;
    case 'settled':case 'reflection':case 'review':
      option('Return to the conversation.',home);
      option('Help Nell write back →',write,'next');break;
    case 'write':
      endings.forEach(([q,r],i)=>option(q,()=>{
        state.end=i;
        const contents=['Dear Nell,',...letter(),q,r,'Love, Nell'];
        go('preview',[['paper',contents.join('\n\n')]]);
      }));
      option('I’d like to ask more first.',home,'quiet');break;
    case 'preview':
      option('Send the letter →',()=>{
        const extra=Object.entries(state.threads).filter(([,t])=>t.pick!=null).map(([id,t])=>answers[id][t.pick]);
        const reply=['Dear Nell,',...extra,['I’m coming. Wait for me.','I’ll stay here. I’ll write every week.','I’m here. Can you hear me?'][state.end],'Love, Nell'];
        const after=state.wish!=null ? [['voice',wishes[state.wish][2]]] : [];
        go('sent',[['stage',endings[state.end][2]],['paper',reply.join('\n\n')],...after,
          ['assistant','I’ve left a space on your tag. Would you like to write your own name?']]);
      },'next');
      option('Change the ending.',write);
      option('Go back to our conversation.',home,'quiet');break;
    case 'sent':
      const goodbye=state.bye ? [['voice',state.bye]] : [];
      option('I’ll write it myself.',()=>go('done',[['stage','The assistant lends you its pen. Nell waits while you write.'],...goodbye],'I’ll write it myself.'));
      option('You can put it on.',()=>go('done',[['assistant','I’ll leave a space beside it, in case someone writes to you.'],...goodbye],'You can put it on.'));
      break;
    case 'done':
      option('Try another route',reset,'next');
      break;
  }
  if(scroll){
    scene.focus({preventScroll:true});
    window.scrollTo(0,0);
  }
}
function reset(){state=blank();state.log=[...intro];state.scene=intro;undo.length=0;render();}
function drawer(title) {
  const panel=$('content');
  panel.replaceChildren(element('h2',title));
  $('drawer').showModal();
  $('drawer').scrollTop=0;
  return panel;
}
$('quick').onclick=()=>{
  undo.push(structuredClone(state));
  write();
  render(true);
};
$('back').onclick=()=>{if(undo.length){state=undo.pop();render(true);}};
$('restart').onclick=()=>{
  if(!undo.length)return;
  const panel=drawer('Start over?');
  panel.append(element('p','This clears this reading and its transcript. The game is separate.'));
  const button=element('button','Start a new reading','option next');
  button.onclick=()=>{$('drawer').close();reset();window.scrollTo(0,0);};
  panel.append(button);
};
$('history').onclick=()=>{const panel=drawer('Transcript');lines(panel,state.log);$('drawer').scrollTop=$('drawer').scrollHeight;};
$('notes').onclick=()=>{
  const panel=drawer('Design notes');
  const add=(tag,text)=>panel.append(element(tag,text));
  add('p','This is a fictional test scene. It runs in memory. Refreshing starts over. No game, save or reward is connected.');
  add('h3','The question at the table');
  add('p','Should Nell ask someone she loves to risk the six tests again? Answer at once or pursue any question that might change your mind. Number keys select replies. Undo lets you compare routes.');
  add('h3','What the player learns');
  add('p','The assistant can read the paperwork in front of it. Nell remembers what it felt like. Either account lets you act. Hearing both lets you question a detail neither volunteered. Each pair of finished subjects creates a new question.');
  for(const [id,s] of Object.entries(stories)){
    const t=state.threads[id];
    add('h3',s.title);
    add('p',s.ask+' '+s.effect);
    for(const i of t?.heard || []) add('p',s.leads[i].note);
    if(t?.deeper)add('p','Discovered here — '+s.secret);
    if(t?.pick!=null)add('p',decision(id,t)[3]);
  }
  add('h3','If this moved onto the road');
  add('p','Offer the letter after a fall. Let a player leave and return at any line. Restore the exact question and their draft when they return. Keep the short route and every ending open. Test whether people choose to dig deeper before tying any of this to rewards.');
};
document.addEventListener('keydown',e=>{
  if(e.repeat || e.metaKey || e.ctrlKey || e.altKey || $('drawer').open)return;
  if(/^[1-9]$/.test(e.key)) $('choices').children[Number(e.key)-1]?.click();
});
reset();
