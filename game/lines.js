// Provisional copy only. Keys, including the track + leaf, are saved in traces.
// Replace the values freely. An opened menu and transcript retain their text.
(function(root){
  'use strict';
  const lines = {
    sender: 'Unrecognized communication',
    // The System treats a body as an investment. Instructions live on
    // the road and in What you know. Saved messages keep their old text.
    'tip.intro': 'Thrilled to have you on board. Your body is our most promising investment.',
    'tip.big': 'You closed at {value}. Take a moment to celebrate. We’ve already raised the target.',
    'qualify.4': 'Congratulations on your promotion! The benefits will go to your successor.',
    'qualify.5': 'You’ve raised the ceiling for everyone who comes after you. Especially you.',
    'growth.4': 'Your role just expanded. We love seeing people make room for more work.',
    'growth.5': 'Five roles. One body. Imagine what this does for our overhead.',
    'tip.harvest': 'You’ve built something valuable. We’re excited to collect the returns.',
    'fall.initial': 'You gave it everything you had. That’s the kind of commitment we look for.',
    fall: 'We’ve retained your potential and released the rest of you.',
    'help.places': 'Future bodies can open a fourth place by passing test 2 again.',
    'help.fifth': 'Future bodies can open a fifth place by passing test 4 again.',
    'help.test': 'Match or beat the target after the last check. Use Hold to save a part for later.',
    'help.fall': 'You keep your boons. Your next body gets new parts and can reopen the places you unlocked.',
    'help.harvest': 'Protect your most valuable part. The target can change after the market roll.',
    'source.fall': 'Fell at test {test}',
    'source.growth': 'First use of place {places}',
    'source.return': 'Passed the test that ended {prior}',
    'source.pause': 'Between tests',
    'source.follow': 'Follow-up · {topic} · {body}',
    'prompt.fall.0': 'Choose a track.',
    'prompt.fall.1': 'Choose a track.',
    'prompt.fall.2': 'Choose a track.',
    'prompt.fall.limit': 'Choose a track.',
    'prompt.fall.harvest': 'Choose a track.',
    'prompt.growth': 'Choose a track.',
    'prompt.return': 'Choose a track.',
    'prompt.pause': 'Choose a track.',
    'prompt.follow': 'Choose a track.',
    'reply.link': 'Connect {a} + {b}',
    'reply.legacy': 'Recall {topic}'
  };
  // Structural labels only, using the same keys as saved drafts. Each
  // callback has its own ID even when it shares a track with other memories.
  for(const name of ['Mask','Ghost','Glitch','Occult']){
    const track=name.toLowerCase();
    lines[track+'.topic']=lines[track+'.via']=name;
    for(const node of ['Start','A','B','A1','A2','B1','B2']){
      lines[track+'.'+node]=name+' · '+node;
      if(node.length===2)lines[track+'.callback.'+node]='Recall '+name+' · '+node;
    }
  }
  function line(id,values={}){
    const text=lines[id].replace(/\{(\w+)\}/g,(_,key)=>values[key]);
    return {id,text};
  }
  if(typeof module!=='undefined')module.exports=line;
  else root.PLEB_LINE=line;
})(globalThis);
