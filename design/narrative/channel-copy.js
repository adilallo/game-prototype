// Shared by the playthrough and the text map.
const channelCopy=(()=>{
  const swimmer='A swimmer turns towards the body you left in the water.';
  const fallen=test=>'This is the body you '+(test?'left at '+test:'just left')+'. You’re looking down at it from above the water.';
  const powers=[
    'The part is worth twice its printed value.',
    'Checks can’t land on the part. It can’t be certified.',
    'Pay once to activate the part. Its benefit applies twice.',
    'The part can bind to another. At zero Condition it can’t act. It still counts if both are visible and its partner works.'
  ];
  // A glimpse of using the assigned sign in a later body. These are
  // private previews, independent of the assistant and the test log.
  const carried=[
    {
      A1:'This time you can watch the appraisal from behind the reader. It counts the part twice while it studies your picture.',
      A2:'You let the eyelid drop halfway. The reader leans in again. It gives the part double its printed value.',
      B1:'You turn the picture towards the bank. The reader follows your gaze and appraises the part at twice its value.',
      B2:'You reach the next room before the reader finishes with the picture. The part is already worth twice as much.'
    },{
      A1:'You can see the marker from the check chamber. A part opens behind it. The tip of the check stops at the bars.',
      A2:'You find the opening by touch. Your part keeps working there. The stamp at the Certifier stops just short of it.',
      B1:'You tap on the wall. A part opens on the other side, close enough to hear. The check passes over it.',
      B2:'The roots move as the part opens. The water stays quiet. Even the Certifier can’t reach that far in.'
    },{
      A1:'The walls here meet without a gap. You use the part once. Its effect reaches you twice, with the same short delay.',
      A2:'You’ve already put the part away when you feel its effect again. The second time costs you nothing.',
      B1:'You watch the part through the whole test. One movement. You get the benefit twice.',
      B2:'You recognize the delay from the heat under your feet. Here, too, one use of the part gives you its benefit twice.'
    },{
      A1:'You bind two parts in this body. When one goes still, its weight shifts across the other as you turn. Both count.',
      A2:'You make a new bond. Through the working part you can feel the sand under the still one. Both contribute to the appraisal.',
      B1:'You bind a pair. One stops moving. You feel its steady weight through the one that still works. Both are counted.',
      B2:'You bind two parts and turn the one that still works. Through it you feel the other resting against your side. Both count.'
    }
  ];
  const tips={
    intro:'Each working part contributes value. Pass the tests to reach the Harvest. If this body falls, you can wake in another.',
    big:'Passing a big test can raise the limit for your next body. You’ll need to pass it again in that body to open the place.',
    heap:'A heap gives you a choice of parts for the new place.',
    harvest:'At the Harvest, checks can remove whole parts. A lost part stops contributing value.'
  };
  function guideQuestions(s,question){
    let advice='Each body wakes with three places. Pass the first big test to qualify the next body for a fourth place. The second big test qualifies it for a fifth.';
    if(s.unlocked>s.eligible)advice='You qualified for '+s.unlocked+' places. Your current limit stays at '+s.eligible+'. The next body must pass the same big tests to use the new places.';
    else if(s.eligible>s.places)advice='You can reach '+s.eligible+' places. '+(s.places===3?'Pass the first big test for place four.':'Pass the second big test for place five.');
    else if(s.places===5)advice='All five places are open. Further tests cannot increase this limit.';
    if(s.status==='fallen'){
      return question('What carries over?',s.unlocked===3?
        'Your next body starts with three places. Pass the first big test to qualify a later body for a fourth.':
        'You keep the qualifications you earned. Your next body starts with three places and can open up to '+s.unlocked+' by passing the same big tests again.');
    }
    return question('How do I open more places?',advice)+question(s.test===6?'What will be collected?':'What should I protect?',s.test===6?
      'A check targets the highest eligible value after actions and the market. Each unblocked check can remove a part.':
      'Protect the parts that contribute the most value. Keep them working and use the heap when a place opens.');
  }
  return {powers,carried,tips,guideQuestions,swimmer,fallen};
})();
if(typeof module!=="undefined")module.exports=channelCopy;
