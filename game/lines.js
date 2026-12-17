// Provisional copy only. Keys, including the track + leaf, are saved in traces.
// Replace the values freely. An opened menu and transcript retain their text.
(function(root){
  'use strict';
  const lines = {
    sender: 'Unrecognized communication',
    // The System writes career updates on the body's behalf. Saved messages keep their old text.
    'tip.intro': 'Thrilled to announce your new role as CEO of your own body! 🚀 We retain 100% equity.',
    'tip.big': 'You closed at {value}. Screenshot this. In six months, this is your “before” photo. 📈',
    'qualify.4': 'Congratulations on your promotion! Your next body is now eligible to interview for it. #InternalMobility',
    'qualify.5': 'Your next body made the shortlist for a fifth role. We’re big believers in hiring from within.',
    'growth.4': 'You took on a fourth role! In lieu of a raise, our CEO reacted 💡 Insightful.',
    'growth.5': 'Five roles. One body. Zero new hires. Our CFO just endorsed you for teamwork.',
    'tip.harvest': 'Love what you’ve built here. We’d love to pick your brain. And a few other parts. 🤝',
    'fall.initial': 'Your body gave out before your work ethic did. Read that again. #Ownership',
    fall: 'We’ve made the difficult decision to let your body go. We’d be happy to endorse you for resilience. #OpenToWork',
    'help.places': 'Future bodies can open a fourth place by passing test 2 again.',
    'help.fifth': 'Future bodies can open a fifth place by passing test 4 again.',
    'help.test': 'Match or beat the target after the last check.',
    'help.fall': 'Your next body starts with new parts.',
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
