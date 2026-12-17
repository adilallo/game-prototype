// Provisional copy only. Keys, including the track + leaf, are saved in traces.
// Replace the values freely. An opened menu and transcript retain their text.
(function(root){
  'use strict';
  const lines = {
    sender: 'Unrecognized communication',
    interrupted: 'Message from an unknown sender.',
    'qualify.4': 'Pass test 2 in your next body to open a fourth place.',
    'qualify.5': 'Pass test 4 in your next body to open a fifth place.',
    'growth.4': 'Fourth place open. Take a free part at the next stop.',
    'growth.5': 'Fifth place open. Take a free part at the next stop.',
    'fall.initial': 'Start a new run with a fresh body.',
    fall: 'Your next body starts with 3 places and can reach {limit}.',
    retry: 'Try again. You left no body on the road.',
    'advice.second': 'Protect your most valuable parts in test 4.',
    'advice.harvest': 'Protect your most valuable parts. Finish turn 4 of Harvest with 25 or more.',
    'tip.intro': 'Keep working parts in view. Match or beat the target after the last check.',
    'tip.big': 'The first time you pass test 2, you unlock a fourth place for future bodies.',
    'tip.heap': 'Fill the new place with a free part or one you’re carrying.',
    'tip.harvest': 'Each turn, the System targets the most valuable part it can hit. You can lose the whole part.',
    'help.places': 'Pass tests 2 and 4 to unlock the fourth and fifth places. Pass each test again in a new body to open that place.',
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
