// A spoken turn can lead to another spoken turn, or to several existing
// decisions. Only the decisions go through the Opacity scoring rules.
const conversation=(()=>{
  // A question and its answer stay together. Follow-ups answer the last
  // line heard. A saved line key also lets the voice recall that exchange.
  // A question the player can take up while the decision is still open.
  // Each has a second visit if the player leaves it there.
  const asides=['reverse','delivery','reach','lift'];
  const lines={
    reverse:['Can I see what I look like from where the reader is?',
      'Put your head beside it. From this close the picture fills your whole view.', []],
    edge:['If I move just a little to the side?',
      'There. Just past the edge of your face you can see the water moving behind the screen.', []],
    delivery:['What else comes through the inlet?',
      'A strip of cloth comes through most days. It goes back the other way with a knot in it.', []],
    knot:['Is anyone at the other end?',
      'Pull on the loose end. Someone is undoing the knot while you hold it.', []],
    reach:['Could I reach for the flower on the floor while I’m still holding the stem?',
      'You have time to slip two fingers under it before the stem comes loose here.', []],
    petal:['What if I keep hold of the torn petal?',
      'Open your fingers. You’ve got the tip. Look through the join at the piece missing from the flower.', []],
    lift:['How much of that body would I have to lift to stop feeling the stone?',
      'Just the bit above the ridge. You can slip a finger under it.', []],
    finger:['Can I feel my own finger through the body?',
      'Press down with the tip. Let go. Those two little changes in pressure reached you through the part you drew away.', []],
    strange:['What did the fall look like from here?',
      'The lower part cracked before your body reached the water.', ['no','miss']],
    scared:['No. I was trying to stay up.',
      'For a moment all your weight was on that part.', ['warning','balance','walk']],
    experiment:['Yes. I wanted to see what would happen.',
      'What did you expect to happen?', ['expect','unsaid']],
    expect:['I thought I’d stop seeing anything.',
      'You can see the side of that body you couldn’t see from inside.', []],
    unsaid:['I’d rather keep that to myself.',
      'All right.', []],
    no:['Could you tell why I fell?',
      'I felt your weight shift. Did you mean to fall?', ['scared','experiment','unsaid','watching']],
    miss:['I miss it already.',
      'What do you miss about it?', ['walk','kept']],
    far:['I can see much further from here.',
      'How far can you see along the bank?', ['bend','together']],
    bend:['Only as far as the bend.',
      'The bank goes on past it. The water is shallower there.', ['together','staying']],
    watching:['Were you watching the whole time?',
      'I heard you before your body reached the water.', ['sound','privacy']],
    sound:['What did I sound like?',
      'Exactly as you sound now. Your mouth is under water.', ['embarrassed']],
    embarrassed:['I didn’t think anyone could hear me.',
      'Do you want to keep talking?', ['stay','privacy']],
    privacy:['I’d like a little quiet.',
      'You can take as long as you want.', ['stay']],
    stay:['Actually, I do want to keep talking.',
      'What would you like to know?', ['staying']],
    staying:['Does anything happen here while I’m gone?',
      'The water rises. Sometimes a picture stays on the appraisal screen.', ['others']],
    others:['Do other people cross here?',
      'Some cross. Some stay where the water runs back along the wall.', []],
    together:['Can I cross here?',
      'There are stones just below the surface. They go as far as the arch.', ['others','company']],
    warning:['Could I have seen it coming?',
      'The lower part was already slipping when you turned.', []],
    balance:['Could I have shifted my weight?',
      'There was still room on the other side.', ['together']],
    walk:['I could change direction so quickly in that body.',
      'You could still turn after the lower part broke.', ['together']],
    kept:['I’d got used to the broken part.',
      'There’s a hollow in it where it rests on a stone.', []],
    like:['I liked having it look at me like that.',
      'The reader leaned closer when you looked back.', ['alone','wide','lids']],
    dislike:['I don’t like how much of me it can see.',
      'From behind the screen you can see exactly where it’s looking.', ['wave','wide','lids']],
    nameUse:['Did the picture come with the name on my file?',
      'The name was there before you moved. The picture waited for you.', ['alone','wave']],
    alone:['Could I choose what to show it?',
      'Try a look you can hold for a moment.', ['wide','lids','staying']],
    wave:['What happens if I look away?',
      'You can watch the reader without it following you.', ['wide','lids','watching']],
    wide:['I’ll open my Eye as wide as I can.',
      'The skin is stretching right to the edge of the ring.', []],
    lids:['I’ll let my eyelid drop halfway.',
      'There’s a fold in the picture where your lid came down.', []],
    company:['Will you come with me?',
      'You can hear me all the way to the arch. Try the wall where the water runs back.', ['slow','companyOnly']],
    slow:['What if I stop hearing you?',
      'Feel along the flat stones. There’s a gap where the pods slip through.', ['tide']],
    companyOnly:['I just don’t want to be alone.',
      'You can stop here and keep talking if you like.', ['staying']],
    tide:['Can I get through that gap?',
      'You could reach through with one part. The rest of the body is too wide.', []],
    here:['Can we stay here and see what floats past?',
      'There’s a red pod caught on a root and a pale one just below it.', ['red','pale','company','together']],
    red:['I’ll follow the red one.',
      'You can see it through the grate. There’s a split down one side of the husk.', []],
    pale:['Where did the pale one go?',
      'Look behind the lower bars. It’s caught in a hollow in the wall.', []],
    wrong:['Are you sure it’s the same flower?',
      'One petal has a tear down the middle on both sides of the wall.', ['who','down','up']],
    who:['Could the second one be a reflection?',
      'A moment ago one was on the floor and the other was still on the stem.', ['still']],
    still:['What if I hold the stem still?',
      'It stops moving here. You can watch the other side catch up.', ['down','up']],
    funny:['What if I stay between the rooms?',
      'There’s room to turn sideways before the walls meet.', ['walk','down','up']],
    down:['I’ll bend the stem down towards the water.',
      'The tip touched the water on the far side first.', []],
    up:['I’ll lift the stem instead of letting it fall.',
      'The flower lifted in the far room before it moved here.', []],
    help:['Which body would feel the touch?',
      'Try it with one part. Then you can tell where you feel it.', ['left','right','kept']],
    mine:['I’d like to feel that body again.',
      'The place that rested on the stone is just below the surface.', ['left','right','kept']],
    left:['I’ll touch it with the part on my left.',
      'The ridge in the stone runs across it. Can you feel both ends?', []],
    right:['I’ll try the part on my right.',
      'You’ve reached the narrow end of the ridge. It presses into the underside.', []],
    mistake:['Could I get so used to doing this that I keep doing it when nobody’s looking?',
      'The reader closed a moment ago. You’re still holding the pose.', ['restEye']],
    restEye:['I hadn’t noticed. How long have I been doing that?',
      'Since before this room opened.', []],
    first:['When did you know I was here?',
      'Before you reached the ring. I could feel your weight on the way in.', ['known']],
    known:['And when I come back with a different name?',
      'I knew you before the first one.', []],
    gone:['Could somebody else find this opening?',
      'They could follow the pod from either bank.', ['share']],
    share:['What if they need the inlet for something else?',
      'There’s room behind the grate for more than one thing to pass.', []],
    deep:['How much can you tell from the tapping?',
      'I can tell which end of the root the pod is touching.', ['withhold']],
    withhold:['Can you tell who put it there?',
      'From the sound alone? No. Anyone could move the same pod.', []],
    quiet:['If I fire the Furnace here, how can I tell how many times it went off?',
      'Watch the jaws of the Furnace. They have to close each time you use it.', ['cost']],
    cost:['Could the second wave wear it out?',
      'You can check the jaws for wear before you fire it again.', []],
    again:['Can I take this opening with me?',
      'It closes when you leave. You could try sending heat through just as you go.', ['waitHeat']],
    waitHeat:['Would I feel it on both sides?',
      'Yes. You can feel warmth through either wall.', []],
    worry:['Could I just be remembering the fall?',
      'You remember how you landed. What would you feel if the body lay another way?', ['alive']],
    alive:['Does that mean it’s still alive?',
      'I can feel its weight. It’s only moved when you or the water moved it.', []],
    blame:['Could it be the water I’m feeling?',
      'The water moves under the body and the weight shifts. You could change one at a time.', ['doubt']],
    doubt:['If I find a connection here, I’ll start looking for one everywhere.',
      'Which one would you want to test first?', []],
    late:['What’s changed since I was here?',
      'The water has come up a little. You can hear it running through the wall now.', ['staying','watching']],
    please:['Yes. Is there anything you’d like to ask me?',
      'Where would you stand to hear me better?', ['maybe','unsure']],
    ask:['Can we try something with the sound of your voice?',
      'Where would you listen if you couldn’t see the swimmer?', ['maybe','unsure']],
    unsure:['I’m not sure. Would it matter where I stood?',
      'The same words sound different under the arch.', ['together']],
    maybe:['I’d listen from the other side.',
      'It’s shallow enough to cross near the reeds.', ['together']],
    fine:['I’d like to pick up where we left off.',
      'You were here on the bank.', ['ask','staying']],
    warnMe:['Yes. What should I look for?',
      'Look where the two walls meet. You can see the next room through the gap.', []],
    found:['I could see my body from above.',
      'You were looking down at your back. Your eyes were under water.', []],
    reconsider:['I’m less sure why I did it now.',
      'What do you remember seeing?', ['found','unsaid']]
  };

  // Sideways entrances have to establish the same facts as a direct start.
  const entrances={
    strange:{3:['What was pressing into my back?', 'A stone. The underside of your body still has the shape of it.']},
    no:{2:['Could I have seen the fall before it happened?', 'There’s a place between the walls where you can see a flower fall while it’s still on its stem.']},
    miss:{3:['Could I still feel anything through it?', 'There’s a stone pressed into its back. You could try touching it there.']},
    far:{1:['I can see those pods coming back towards me. How are they going upstream?', 'There’s another current behind the grate. It runs towards the service rooms.']},
    bend:{
      1:['What goes round the bend before the rest of the water?', 'Look at the pods. They’re following another current along the wall.'],
      2:['How can I see the same flower on both sides of the bend?', 'Look through the gap between rooms. On the far side the flower has already fallen.']
    },
    watching:{1:['Could the assistant hear me too?', 'It records the test. You can go right up to the grate where the pods go through. None of that is on the file.']},
    sound:{
      0:['If I can speak from here, what’s the reader looking at?', 'The screen kept a picture of your Eye. It’s still facing the reader.'],
      1:['Is any of that on my file?', 'Your last move is there. This conversation and the current behind the grate are both missing.']
    },
    embarrassed:{1:['Can I speak somewhere the assistant can’t hear?', 'Try the opening behind the grate. You can hear the pods coming through the wall there.']},
    privacy:{1:['Before I go, where could I be on my own?', 'There’s a current behind the grate. Follow the pods to a quiet inlet.']},
    staying:{0:['Does the reader have anything to look at while I’m gone?', 'The picture of your Eye stays on the screen. It keeps the last look you gave it.']},
    others:{
      0:['Can they see the picture I left behind?', 'From this side they can see your Eye on the screen long after you’ve turned away.'],
      1:['Is there another way through here?', 'Small things go through the grate. The pods go as far as the service rooms.']
    },
    together:{1:['Does the assistant record the crossing?', 'The file ends at the test. There’s a second current along the wall where the pods pass through.']},
    company:{1:['Can we do that without the assistant knowing?', 'Yes. The current behind the grate runs all the way to the service rooms.']},
    slow:{
      1:['Does the assistant know about that gap?', 'Its checks stop at the bars. The pods can go right through.'],
      2:['What can I see through the gap between the rooms?', 'A flower that’s still on the stem here has fallen on the far side.']
    },
    tide:{1:['What could I reach on the other side?', 'A current that runs behind the grate, right past the checks.']},
    scared:{3:['Can I find the place that took my weight?', 'Look for the ridge in the stone under your old body. You can still see its shape in your back.']},
    warning:{
      2:['Could I see it happen from the next room?', 'Look where the walls meet. A flower is falling in the next room. Here it’s still on the stem.'],
      0:['Did the reader see me fall?', 'The reader was facing the screen. The picture of your Eye didn’t move.']
    },
    walk:{
      2:['What happens if I turn where the walls meet?', 'You can see the flower fall in the next room before it falls in this one.'],
      3:['Could I feel that turn again?', 'You could try touching the place where the old body rests on the stone.']
    },
    kept:{
      3:['Could I feel what’s pressing against it now?', 'A stone presses into the underside. You can reach the same spot from above.'],
      2:['There’s a flower by the wall. Why did it fall twice?', 'You’re looking into two rooms. It fell on the far side first.']
    },
    here:{1:['Where do those pods go?', 'Through the bars, along a narrow current behind the wall.']},
    who:{1:['Is there a way to send something through the wall?', 'A second current carries pods behind the grate to the next room.']},
    mine:{3:['Could I reach it from here?', 'You can touch the place where the stone presses against it.']},
    unsure:{0:['Why can I see my Eye up on the ring?', 'The screen keeps your expression when you leave. You can see it best from the other bank.']},
    maybe:{1:['What runs along the other bank?', 'Water runs back along the wall. See the pods going upstream behind the grate?']},
    warnMe:{2:['What’s different in that room?', 'The flower has already fallen there. You can still see it on the stem here.']}
  };
  const middles={
    like:[0,'I want to try another expression.','Let’s put that look in the next room.'],
    dislike:[0,'I’d like to choose what stays on the screen.','I’ll send the picture into the next room without me.'],
    alone:[0,'Let me choose the look it keeps.','Can I put that look on the next screen too?'],
    wave:[0,'I’ll choose the expression before I turn away.','Could I send it ahead while I stay back here?'],
    wide:[0,'Keep the wide Eye there while I look away.','Send that wide Eye on ahead of me.'],
    lids:[0,'I’ll leave that fold in the picture.','Let the next screen have that same fold.'],
    company:[1,'Let’s start by marking the opening with a pod.','Could I find my way back by listening to a pod?'],
    slow:[1,'I’ll bring a pod out where I can see it.','Could I listen for a pod at the gap instead?'],
    tide:[1,'Let me mark the opening before I reach in.','I’ll keep a pod inside to listen for.'],
    here:[1,'Let’s bring a pod out to mark the inlet.','Can I leave one inside and listen for it?'],
    together:[1,'I’ll mark the way in with one of those pods.','Could we use the tap of a pod as a guide?'],
    red:[1,'I’ll use the split red husk to mark the way in.','Could I leave the red pod inside and listen for it?'],
    pale:[1,'I want the pale one out where I can see it.','I’ll tuck the pale one behind the grate.'],
    wrong:[2,'I’ll try moving the stem once.','Could I stay where I can see both flowers?'],
    who:[2,'I’ll move the flower and watch both sides.','I’ll stay in the gap and look again.'],
    still:[2,'I want to move the stem just once.','I’d like to stay between the rooms a little longer.'],
    funny:[2,'I’ll reach sideways and bend the stem.','I’ll turn sideways and stay there.'],
    down:[2,'I’ll bend it down again, just once.','I’ll stay between rooms with the stem bent down.'],
    up:[2,'I’ll lift the stem one more time.','I’ll keep the flower up and stay in the gap.'],
    help:[3,'I want to feel the ridge as I pull away.','I’ll pull away as the water comes up.'],
    mine:[3,'I’ll touch the hollow and see what stays with me.','I’ll let water pass between us after I touch it.'],
    kept:[3,'I’ll try touching it with a working part.','Let the water lift it after I touch the hollow.'],
    left:[3,'I’ll draw the left part back. Tell me when it’s clear.','I’ll draw the left part back and let the water in.'],
    right:[3,'I’ll pull the right part away. Tell me when I’m clear.','I’ll lift the right part and let water through.']
  };
  const endings={
    mistake:[0,'A'],restEye:[0,'A'],first:[0,'B'],known:[0,'B'],
    gone:[1,'A'],share:[1,'A'],deep:[1,'B'],withhold:[1,'B'],
    quiet:[2,'A'],cost:[2,'A'],again:[2,'B'],waitHeat:[2,'B'],
    worry:[3,'A'],alive:[3,'A'],blame:[3,'B'],doubt:[3,'B']
  };
  function words(turns,choice){
    const key=turns?.at(-1)?.key;
    if(choice.node==='Start')return entrances[key]?.[choice.id]??choice.words;
    const middle=middles[key];
    if(middle&&middle[0]===choice.id&&['A','B'].includes(choice.node)){
      return [middle[choice.node==='A'?1:2],...choice.words.slice(1)];
    }
    return choice.words;
  }
  // A new visit picks up a particular conversation. A short answer can be
  // enough, and previous subjects remain available even after a detour.
  const continuation=[
    {
      Start:['The picture is still on the screen. The reader has turned to face it again.', ['nameUse','like','dislike']],
      A:['It kept the look you chose. You can see the reader from behind the screen now.', ['mistake']],
      B:['Your picture got to the ring before you did. The reader is already watching it.', ['first']]
    },
    {
      Start:['The pods have reached the inlet. You can see them through the bars.', ['company','here']],
      A:['Your marker is visible from both banks. There’s room for a part to open behind it.', ['gone']],
      B:['Can you hear the pod tapping against the root? The opening is just below it.', ['deep']]
    },
    {
      Start:['There’s a flower at the next join. In one room it’s on the stem. In the other it’s on the ground.', ['wrong','funny']],
      A:['You moved the stem once and saw it bend twice. The Furnace will fit where the two rooms meet.', ['quiet']],
      B:['The gap is still open. There’s room for the Furnace if you keep the rest of your body back.', ['again']]
    },
    {
      Start:['You can reach the hollow in the back of the body you left. The stone is still underneath.', ['help','mine']],
      A:['You pulled away from the body. Can you still feel the ridge in the stone?', ['worry']],
      B:['The weight eases each time the water lifts your old body. You can feel that from here.', ['blame']]
    }
  ];
  // Keep a particular chosen gesture through intervening visits. The voice
  // can refer to it only if that turn led into this subject's second point.
  const details={
    wide:[0,['like','wide'],'The picture still has its Eye wide open. The reader is watching it. You can go round the back.',
      'The wide Eye reached the next screen before you did. The reader turned towards it.'],
    lids:[0,['dislike','lids'],'The fold you made is still halfway down the Eye. The reader has come closer to the screen.',
      'The next screen has the same fold across the eyelid. The reader got here before you did.'],
    red:[1,['here','red'],'There’s your marker. I can see the split in the red husk from the far bank.',
      'The red pod taps the root twice. Once with each half of the split husk.'],
    pale:[1,['here','pale'],'You can see the pale pod you brought out even in the dark under the bars.',
      'The pale pod you left inside has caught on the root. You can hear it knocking.'],
    down:[2,['wrong','down'],'The tip of the flower is still wet from the bend you made. The Furnace fits between the walls here.',
      'The gap you held open is just above the bent stem. There’s room for the Furnace.'],
    up:[2,['wrong','up'],'The flower you lifted is still upright in both rooms. You can reach the join with the Furnace.',
      'You can see the raised flower through the gap. There’s room to put the Furnace through.'],
    left:[3,['help','left'],'You made contact on the left. Can you feel the ridge on that side of this body too?',
      'Each time the water lifts the old body, the pressure eases on your left.'],
    right:[3,['help','right'],'You touched the narrow end with the part on your right. Can you still feel it there?',
      'When the water comes up, the pressure lets up on the right side of this body.']
  };
  const short=[
    {A:'Try holding a look until the screen takes it. You can turn away now. The reader is still watching the picture.',
      B:'Watch the next screen. It takes your expression before you reach it. The reader faces the picture.'},
    {A:'A pod catches on the lip of the inlet. You can mark the opening with it. Both banks have a clear view.',
      B:'The pod behind the grate taps against a root. That’s how you can find the inlet even when the opening is hidden.'},
    {A:'Move the stem once. It bends in one room and then the other. The Furnace fits in that same gap.',
      B:'Turn sideways between the walls. The gap stays open long enough for you to put the Furnace through.'},
    {A:'Touch the hollow above the stone and pull away. Can you still feel the ridge through the part you used?',
      B:'Try touching the body and drawing back. Each time the current lifts it, you can feel the weight ease.'}
  ];
  const memories={
    reverse:['You asked about the view from beside the reader. There’s room for you there now.', ['edge','late']],
    delivery:['The cloth is on its way back through the bars. There’s a knot in it now.', ['knot','late']],
    reach:['You asked about reaching for the flower. You can still get your fingers under it here.', ['petal','late']],
    lift:['There’s room for your finger under the body now.', ['finger','late']],
    experiment:['You said you fell on purpose. What did you notice?', ['found','reconsider','unsaid']],
    privacy:['You asked for quiet last time. We can leave it there if you like.', ['fine','late']],
    scared:['You said you were trying to stay up. Would you like to see what happened just before you fell?', ['warnMe','fine'], {
      fine:['I’d rather leave it there.', 'All right.', []]
    }],
    stay:['You wanted to keep talking. What would you like to know?', ['late','ask']],
    miss:['You said you missed that body. The broken part is still in the water.', ['mine','late']],
    together:['You asked about the crossing. I can tell you how to get there if you like.', ['company','here']],
    like:['You liked the way the reader looked at you. The screen is still here.', ['alone','late']],
    dislike:['You said you didn’t like how much the reader could see. Do you want to leave the screen alone?', ['fine','wave'], {
      fine:['Yes. I’d rather just say hello.', 'Hello.']
    }]
  };
  function opening(s,plan){
    const f=s.field;
    const ref=s.pending.reference;
    const previous=ref?s.talk.history.findLast(h=>h.next===ref.track):s.talk.history.at(-1);
    if(!f.sight)return null;
    const last=s.conversations.at(-1);
    // A refusal closes the subject, including a disclosure earlier in the visit.
    const memory=last?.turns.at(-1)?.key==='unsaid'?null:last?.turns.findLast(turn=>memories[turn.key]);
    const ready=plan.branches[''].filter(t=>typeof t==='number'&&plan.branches[''].includes('end2:'+t));
    const lastReady=s.talk.history.findLast(h=>ready.includes(h.next));
    const current=lastReady?.next??(previous?.offer==null?previous?.next:undefined);
    const waiting=current!==undefined&&!plan.branches[''].includes(current);
    const source=lastReady??previous;
    const branch=source?.node==='Start'&&lastReady?
      (plan.pairs.some(k=>k.includes(String(current)))?'B':'A'):source?.node;
    const usual=current===undefined?null:continuation[current][branch];
    if(lastReady&&source.node==='Start'){
      return {prompt:short[current][branch],options:usual[1],focus:[current]};
    }
    const focus=current===undefined||waiting?[]:[current];
    // When a familiar subject can resolve, pick up its outstanding
    // decision. The person can still wander, wait or leave.
    if(lastReady){
      const detail=details[source.turns?.at(-1)?.key];
      const prompt=detail?.[0]===current?detail[branch==='A'?2:3]:usual[0];
      return {prompt,options:usual[1],focus};
    }
    if(memory&&!ref){
      const [prompt,options,replies]=memories[memory.key];
      const offer=waiting&&!last?.rest&&current===0&&['like','dislike'].includes(memory.key);
      return {prompt,options:offer?[...options,asides[current]]:options,focus,replies};
    }
    if(waiting&&!last?.rest)return {prompt:'Would you like to keep talking?',options:['please','privacy',asides[current]],focus};
    if(last?.rest&&!ref)return {prompt:'We can go on from here.',options:['late','ask'],focus};
    if(!previous)return {options:f.sight==='reeds'?['strange','watching','far']:['far','watching','strange'],focus:[]};
    if(waiting||!usual)return {prompt:'What would you like to go back to?',options:['fine','late','ask'],focus:[]};
    const [prompt,options]=usual;
    return {prompt,options,focus};
  }
  function menu(s,choices){
    const p=s.pending,key=p.turns.at(-1)?.key;
    const options=key?(p.repliesByKey?.[key]?.[2]??lines[key][2]):p.options;
    const turns=options.map(next=>{
      const [q,a]=(!key&&p.repliesByKey?.[next])||lines[next];
      return {id:'say:'+next,key:next,q,a};
    });
    if(!key)return {turns,subjects:turns.length>1?[]:p.focus};
    // A topic being available doesn't mean it follows from this line.
    // A shortened first boon can also bypass the middle choice entirely.
    const subjects=Object.keys(entrances[key]??{}).map(Number).filter(t=>s.talk.counts[t]===0);
    for(const {id,node} of choices){
      if(typeof id!=='number')continue;
      if(middles[key]?.[0]===id&&(node==='A'||node==='B'))subjects.push(id);
      const end=endings[key];
      if(end?.[0]===id&&node===end[1]+'1')subjects.push(id);
    }
    return {turns,subjects};
  }
  return {opening,menu,words,short,asides,details,lines,entrances,middles,endings,continuation,memories};
})();
if(typeof module!=='undefined')module.exports=conversation;
