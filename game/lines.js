// Provisional copy only. Keys, including the track + leaf, are saved in traces.
// Replace the values freely. An opened menu and transcript retain their text.
(function(root){
  'use strict';
  const lines = {
    sender: 'Unrecognized communication',
    interrupted: 'Channel interrupted. Unable to identify sender.',
    'wake.3': 'Three places open. Pass the first big test to qualify the next body for a fourth.',
    'wake.4': 'Three places open. Pass the first big test to open a fourth.',
    'wake.5': 'Three places open. Pass the first big test for a fourth and the second for a fifth.',
    'qualify.4': 'The next body qualifies for a fourth place. This body keeps {places}.',
    'qualify.5': 'The next body qualifies for a fifth place. This body keeps {places}.',
    'growth.4': 'Fourth place open. A scrap heap is available at the next stop.',
    'growth.5': 'Fifth place open. A scrap heap is available at the next stop.',
    'fall.initial': 'Body closed. Three places available on waking.',
    fall: 'Body closed. The next starts with three places and can reach {limit}.',
    retry: 'Body closed before the first test. You can try again.',
    'advice.second': 'Still at three places. Protect the parts worth the most before the next big test.',
    'advice.harvest': 'Harvest targets the highest eligible value each turn. Four collections. Target 25.',
    'tip.intro': 'Working parts contribute value. Pass six tests to escape. If this body falls, wake in another.',
    'tip.big': 'Big tests can qualify future bodies for more places. Pass the test again in a qualified body to open the place.',
    'tip.heap': 'A new place comes with a free heap. Take a part or bring one out of reserve.',
    'tip.harvest': 'Each unblocked collection can remove a whole part, taking its value with it.',
    'help.places': 'Pass tests 2 and 4 to qualify future bodies for four and five places. Each body starts at three and must pass those tests to open them.',
    'help.test': 'Keep working parts in view. Your value after the last check decides the test. Use Hold when you want to save a part for later.',
    'help.fall': 'Qualifications and earned boons carry over. The next body gets a fresh deal.',
    'help.harvest': 'Protect your most valuable working part in view. Collection checks the values again after the market settles.',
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
