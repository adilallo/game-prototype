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
    escape: 'Assessment complete. Remaining value meets the requirement. You may leave.',
    'advice.second': 'Still at three places. Protect the parts worth the most before the next big test.',
    'advice.harvest': 'Collection targets the highest eligible value. Protect enough to keep 25 after four turns.',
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
    'source.follow': 'Returning to {topic} · exchange #{exchange}',
    'prompt.fall.0': 'What do you remember about that fall?',
    'prompt.fall.1': 'What did you try to keep working?',
    'prompt.fall.2': 'What would you do differently in another body?',
    'prompt.fall.limit': 'What will the next body have that this one couldn’t use?',
    'prompt.fall.harvest': 'Which part did you want to keep?',
    'prompt.growth': 'What changed when the new place opened?',
    'prompt.return': 'What did you do differently this time?',
    'prompt.pause': 'What are you thinking about while you wait?',
    'prompt.follow': 'You mentioned {topic} in {body}. How do you see it now?',
    'reply.link': 'Put {a} and {b} together.',
    'reply.legacy': 'I remember {topic}.'
  };
  // A via line leads to another choice. Start, A, B and the four leaves land.
  // Callbacks quote the saved ending by default. Override any one by ID below.
  Object.assign(lines, {
    'mask.topic': 'appearances',
    'mask.via': 'How it looked.',
    'mask.Start': 'I wanted to look different.',
    'mask.A': 'I chose what to show.',
    'mask.B': 'I changed how I looked.',
    'mask.A1': 'Keep the face I chose.',
    'mask.A2': 'Show another side.',
    'mask.B1': 'Keep the new face.',
    'mask.B2': 'Change it again.',
  });
  Object.assign(lines, {
    'ghost.topic': 'absence',
    'ghost.via': 'What went unseen.',
    'ghost.Start': 'I wanted to go unnoticed.',
    'ghost.A': 'I stayed out of sight.',
    'ghost.B': 'I slipped away.',
    'ghost.A1': 'Stay hidden.',
    'ghost.A2': 'Let them see me.',
    'ghost.B1': 'Leave no trace.',
    'ghost.B2': 'Leave a sign behind.',
  });
  Object.assign(lines, {
    'glitch.topic': 'repetition',
    'glitch.via': 'What happened twice.',
    'glitch.Start': 'I wanted another try.',
    'glitch.A': 'I repeated the same move.',
    'glitch.B': 'I tried it another way.',
    'glitch.A1': 'Repeat it once more.',
    'glitch.A2': 'Stop after the second time.',
    'glitch.B1': 'Keep the change.',
    'glitch.B2': 'Return to the first try.',
  });
  Object.assign(lines, {
    'occult.topic': 'connections',
    'occult.via': 'What held together.',
    'occult.Start': 'I wanted to keep two parts together.',
    'occult.A': 'I kept the pair.',
    'occult.B': 'I found a different partner.',
    'occult.A1': 'Keep that bond.',
    'occult.A2': 'Let the pair separate.',
    'occult.B1': 'Stay with the new partner.',
    'occult.B2': 'Find another match.',
  });
  for(const track of ['mask','ghost','glitch','occult']){
    for(const leaf of ['A1','A2','B1','B2']){
      lines[track+'.callback.'+leaf]='I remember choosing “{memory}”';
    }
  }
  function line(id,values={}){
    const text=lines[id].replace(/\{(\w+)\}/g,(_,key)=>values[key]);
    return {id,text};
  }
  if(typeof module!=='undefined')module.exports=line;
  else root.PLEB_LINE=line;
})(globalThis);
