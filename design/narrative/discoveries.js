// Spoken decisions carry [player, voice, private observation, assessment].
// The assistant can report the same outcome after very different choices.
const discoveries=(()=>{
  const first='Can you still see your body?';
  const sights={
    reeds:{label:'Look towards the reeds',name:'the reeds',
      change:'Your body lies face down beside the reeds. You can see its back.',
      answer:'See the crease across your back? It was there before you hit the water.',
      final:'You call towards the reeds. The blades bend one after another, all the way back to where you fell.'},
    arch:{label:'Look under the arch',name:'the arch',
      change:'You can see the underside of the arch. Your body is caught just short of it.',
      answer:'You can see past the bend from here. Your body never got that far.',
      final:'You call back under the arch. Your last word comes through the ground beneath you.'}
  };
  const paths=[
    {
      place:'The sitting',object:'Screen',title:'What do I let the reader see?',
      via:[['How does the reader see me?','Look at the skin stretched across the ring.'],
        ['Why is my Eye still up there?','It kept the last look you gave it.']],
      Start:['Why is there a picture of my Eye above the water?',
        'That’s the screen the reader faces. Turn away for a moment. The picture keeps looking at it.'],
      inspect:'Compare my Eye with the one on the screen.',
      find:'You look down. The Eye on the screen stays wide open. The reader tilts towards it.',
      ask:'What do you use to appraise this body?',
      system:'I use the parts in view and their current values.',
      press:'Did you need that picture to know it was me?',
      voice:'No. I knew it was you before you spoke. The screen was still empty then.',
      rule:'The reader can keep watching an expression after you’ve stopped making it.',
      trial:['Blink once, then turn away.',
        'Your eyelid closes. A crease stays in the thin skin over the reader.',
        'A crease crosses the picture at the height of your eyelid.','Appraisal complete.'],
      A:['I want to choose which look it keeps.',
        'Hold it until the skin stops moving. Now look down. The picture stays as you left it.',
        'The screen holds the expression you chose. The reader faces it.','Visible parts appraised.'],
      B:['Could I send the picture on ahead?',
        'There’s a strip of the same skin around the next ring. Watch it take your expression.',
        'Your expression reaches the next room ahead of you.','Visible parts appraised.'],
      A1:['I’ll give it my full attention. Then I’ll go round the back.',
        'You’re behind it now. The reader is still looking straight into your Eye.',
        'From behind the screen you can watch the reader study your attentive face.','Appraisal accepted.'],
      A2:['I want to see how little I can give it. I’ll let the lid drop.',
        'It leaned in when you did that. You can close your Eye the rest of the way.',
        'The reader moves closer to a half-closed Eye. You can rest yours.','Appraisal accepted.'],
      B1:['Let it see me looking at the first place I looked after I fell.',
        'It’s turned to follow your gaze. You can see down the other side of the passage.',
        'The picture directs the reader towards the place you first looked.','Appraisal accepted.'],
      B2:['I’ll leave it a picture of me waiting. I want to go on.',
        'You’ve passed the ring. It’s still adjusting the picture to get a better view of you.',
        'The reader keeps attending to the waiting figure after you’ve gone.','Appraisal accepted.'],
      echo:'The last look you gave the reader is still on the screen.'
    },
    {
      place:'The second current',object:'Inlet',title:'Who should be able to find the inlet?',
      via:[['What’s moving along the wall?','Two pods. They’re travelling against the main current.'],
        ['Where did those pods go?','Look through the grate.']],
      Start:['How are those pods going upstream?',
        'There’s another current behind the grate. It runs all the way to the service rooms.'],
      inspect:'Follow the pods behind the grate.',
      find:'A red pod and a pale one slip between the bars. The check sweeps over the opening and stops.',
      ask:'How do you choose what to check?',
      system:'I select an eligible working part in view. At Harvest I start with the most valuable one.',
      press:'Where does that current come out?',
      voice:'Put your ear to the wall behind the service desk. You can hear the pods knocking there.',
      rule:'Water and small objects pass through the grate. The check stops at the bars.',
      trial:['Slip a reed into the narrow current.',
        'It turns upstream. You see the same bent tip through an opening behind the desk.',
        'The bent reed catches in the inlet behind the desk.','Check complete.'],
      A:['I’ll draw a pod out where I can see the opening.',
        'It’s caught on the lip. You can see it from either bank.',
        'A pod marks the inlet in full view of the passage.','Check complete.'],
      B:['I’ll leave the pod inside. Can I find it by sound?',
        'Listen to the short tap after the water rises. The pod is hitting a root.',
        'The inlet disappears behind the roots. A tap gives away its position.','Check complete.'],
      A1:['Leave the marker there. I want someone else to find this way in.',
        'It’s visible from the far bank. Behind it there’s room for a part to open.',
        'The pod marks a way in. A part can open inside, beyond the reach of a check.','No eligible target there.'],
      A2:['I know the way now. I’ll take the marker back.',
        'You’ve got the pod. Can you feel the pull through the opening where it was?',
        'You can reach the current by touch after removing the marker.','No eligible target there.'],
      B1:['Could I send a tap back through the wall?',
        'Try it. The pod has moved off the root. You can hear it against the grate now.',
        'A tap from the service room carries back to the grate.','No eligible target there.'],
      B2:['I’ll move the pod off the root. I’d like a way in that stays quiet.',
        'The tapping has stopped. The water still pulls at the tips of the roots.',
        'The movement of the roots is the only sign of the inlet.','No eligible target there.'],
      echo:'Something is moving upstream behind the grate.'
    },
    {
      place:'Between rooms',object:'Join',title:'What can one movement do here?',
      via:[['How far apart are those flowers?','Come closer to the join between the rooms.'],
        ['Did I miss the flower falling?','You can still see it on this side.']],
      Start:['Why is that flower on the ground over there? It’s still on the stem here.',
        'Stay where the walls meet. You can watch it fall on this side too.'],
      inspect:'Look through the join before the rooms close.',
      find:'The flower on the floor has a torn petal. The same tear is visible on the flower still on the stem.',
      ask:'When do you charge me for using a part?',
      system:'I charge for each activation. A forecast costs nothing.',
      press:'Am I looking at two flowers?',
      voice:'You can reach the stem. Try moving it in a way you’ll recognize.',
      rule:'From the join you can see one movement arrive in the two rooms at different times.',
      trial:['Hold the torn petal between the walls.',
        'The petal slips free on the far side while you can still feel it on this side.',
        'The same torn edge is visible on both sides of the join.','No activation recorded.'],
      A:['I’ll bend the stem once. Watch the other room.',
        'It bent there first. Now look at the side you’re touching.',
        'One bend reaches the far room, then the near one.','No activation recorded.'],
      B:['Can I keep the gap open long enough to see both sides?',
        'Stay in the join. The walls have stopped moving around you. Now you can watch both sides at once.',
        'From inside the join you can follow the same movement through both rooms.','No activation recorded.'],
      A1:['I’ll fire the Furnace once while I can see both rooms.',
        'The jaws have already opened again. Here comes the heat on this side.',
        'The Furnace closes once. Heat reaches the far room, then the near one.','One activation charged.'],
      A2:['I’ll use it once and pull it back before the heat gets here.',
        'It’s back beside you. The near room is warming up now.',
        'You take the Furnace out of the gap. The second wave of heat still arrives.','One activation charged.'],
      B1:['I’ll keep the Furnace in the gap and watch the jaws.',
        'They closed once. Put your hand near each wall in turn.',
        'Both walls warm up from a single closure of the Furnace.','One activation charged.'],
      B2:['I’ll fire it as I leave. Can I take the second wave with me?',
        'The join has closed behind you. Feel the heat coming through the floor.',
        'The second wave reaches you on the far side of the closed join.','One activation charged.'],
      echo:'You can still see both rooms from where the walls meet.'
    },
    {
      place:'After contact',object:'Body',title:'What can I still feel through that body?',
      via:[['What’s under my old body?','A stone. You can see where it presses into the underside.'],
        ['Could I touch it again?','You can reach its back from here.']],
      Start:['Could I still feel it if I touched the body I left?',
        'There’s a stone underneath it. Look where the weight has pressed it into your back.'],
      inspect:'Look under my fallen body.',
      find:'Part of the body has flattened against a stone. The stone has a ridge down the middle.',
      ask:'What happens when a part reaches zero Condition?',
      system:'It can’t act. On its own it contributes no value.',
      press:'Which side of it can you feel?',
      voice:'The side underneath. There’s a narrow ridge in the stone.',
      rule:'You can see the hollow in the body. The ridge that made it is underneath.',
      trial:['Touch the hollow with a working part and pull away.',
        'Water fills the gap. You can still feel the ridge against the part you drew back.',
        'You can feel the underside of the old body after contact ends.','Condition unchanged.'],
      A:['I’ll touch the hollow. Can you tell me when I’m clear of it?',
        'Now. There’s water between you and the body. Where do you feel the stone?',
        'You’ve pulled away. The pressure remains in the part that touched your old body.','Condition unchanged.'],
      B:['I want to feel what happens to it when I let the water between us.',
        'You’re clear of it. The current is lifting one edge of the body.',
        'The pressure eases in the living part each time the water lifts the old body.','Condition unchanged.'],
      A1:['I’ll turn my old body over. I want to know if this is a memory.',
        'The stone stayed where it was. Where do you feel the ridge now?',
        'The pressure travels across your living part as the old body rolls. You never lay that way in it.','Condition unchanged.'],
      A2:['I’ll lift the body off the stone and put it down somewhere else.',
        'It’s resting on sand now. Can you feel the separate grains?',
        'The narrow ridge gives way to the feel of sand in the part you touched it with.','Condition unchanged.'],
      B1:['I’ll hold the old body still and let the water move around it.',
        'The water is still rising and falling. The weight on the stone is steady.',
        'The pressure steadies in your living part while the current goes on moving.','Condition unchanged.'],
      B2:['Leave the body where it is. I’ll turn the stone underneath it.',
        'The ridge runs the other way now. You’ve never felt it like that before.',
        'The pressure turns across the living part without either body moving.','Condition unchanged.'],
      echo:'Your old body is still resting on the stone.'
    }
  ];
  const pairs={
    '01':['Leave my picture facing the reader while I look behind the screen.',
      'The reader follows the picture. Behind it you see pods moving through a narrow inlet.',
      'The inlet is within reach while the reader studies the picture.','Visible parts appraised.'],
    '02':['Blink where I can see both rooms and the screen.',
      'Your eyelid closes in the far room first. The Eye on the screen stays open throughout.',
      'You see two blinks and one steady gaze.','Appraisal complete.'],
    '03':['Put the picture beside the body I left.',
      'You tilt the old body. The stone presses into a different place. The picture keeps the same expression.',
      'You can move the body without changing the face on display.','Visible parts appraised.'],
    '12':['Follow a pod with a split in its husk through the join.',
      'The split pod hits the far wall. You can still see the split coming through the grate on this side.',
      'One split pod passes the same opening twice.','No activation recorded.'],
    '13':['Let a pod tap against my fallen body while I touch its back.',
      'You lift away. The next tap comes through the part you used to touch the body.',
      'The current carries a tap you can feel after you pull away.','Condition unchanged.'],
    '23':['Wait for both views of the flower to agree. Then tip the body off the stone.',
      'Both flowers are on the ground before you start. You feel the weight shift as soon as the body tips.',
      'The pressure changes even after the two rooms agree.','Condition unchanged.']
  };
  const bridges=[
    {1:'Could I send my picture ahead while I stay by the inlet?',
      2:'Can I put the same expression in the next room before I get there?',
      3:'I want to leave the body here and send the picture on ahead.'},
    {0:'If I can’t see past the screen, could I find the inlet by sound?',
      2:'Could I hear the pod when the join closes?',
      3:'Let the pod tap against a root instead. Could I follow it that way?'},
    {0:'While the reader watches the screen, can I stay between rooms?',
      1:'I want to stay in the gap where I saw the pod go through twice.',
      3:'Could I hold the rooms apart and see how long the difference lasts?'},
    {0:'I’ll leave the picture still and let the water lift my old body.',
      1:'I’ll take the pod away. Can I feel the current lift the body?',
      2:'With both rooms in step, I want to feel the water move the body.'}
  ];
  const challenges=[
    ['If the reader only needs the parts, why does it keep the expression?',
      'Turn your Eye away. The reader stays where you left it.'],
    ['How far into the opening can a check reach?',
      'Look at the ends of the bars. The tip stops there. The roots grow on the other side.'],
    ['Could the far room just be showing me a prediction?',
      'Try bending the stem in a direction you choose at the last moment.'],
    ['If a part can’t do anything, can it still feel something?',
      'You can try the same touch from both sides. Which side would you start with?']
  ];

  // A return isolates the thing that changed. The swimmer is out of sight.
  const tests={
    '0':['Wait for the swimmer to leave the appraisal ring.',
      'The swimmer passes under the arch. You can see both sides of the screen.',
      'Touch the crease left by my blink.','“A little higher.” The words come from the fold under your fingertip.',
      'You can hear words in the skin of the screen.'],
    '1':['Listen at the inlet while the swimmer is away.',
      'The swimmer goes round the bend. Water is moving behind the grate.',
      'Draw the reed halfway through the grate.','“A little further.” You hear the words through the hollow stem.',
      'You hear the voice through the inlet.'],
    '2':['Step into the join after the swimmer passes.',
      'The swimmer is out of sight in both rooms. You can see the torn petal from here.',
      'Listen on both sides of the wall.','You hear “Here” twice. The second time you feel the word through the nearer wall.',
      'You hear the same word in both rooms.'],
    '3':['Wait beside my old body until the swimmer is gone.',
      'The water settles. You can see where the stone presses into the body.',
      'Take my hand away and listen.','“You’re clear of it.” You feel the words against the part that touched the body.',
      'You feel the words through the point of contact.'],
    '01':['Look behind the screen after the swimmer goes.',
      'Water runs behind the screen. The swimmer has gone under the arch.',
      'Cover the opening with the skin.','The words go faint. When you lift the skin, the last syllable comes through the grate.',
      'You can hear the inlet through the screen.'],
    '02':['Wait until the swimmer is out of sight on both sides of the join.',
      'The reader faces the picture. The two rooms are quiet.',
      'Close my Eye. “When did I do that?”','“Just now.” A pause. “Just now.” The picture hasn’t blinked.',
      'Both rooms answer while the picture holds still.'],
    '03':['Wait with the picture beside the body until the swimmer leaves.',
      'The picture holds its pose. The water around the body is still.',
      'Touch the back of the picture and the back of the body in turn.','“Once.” You hear it in the skin. “Twice.” You feel it against the stone.',
      'The same voice counts through two surfaces.'],
    '12':['Watch the split pod go through the grate without the swimmer.',
      'The tap reaches the far side of the join first.',
      'Ask which side the pod is on.','“This side.” The answer comes from each room as the pod reaches it.',
      'The answer travels with the pod.'],
    '13':['Let the swimmer pass and listen for the pod.',
      'The pod taps the underside of the body. You feel it a moment later.',
      'Stop the pod with my hand.','The tapping stops. You feel “There” as clearly as you felt the tap.',
      'You can feel a word in place of the tap.'],
    '23':['Wait until the swimmer and the flower are gone from both views.',
      'You see a bare stem in each room. The body rests against the stone.',
      'Lift one edge of the body. “When can you feel that?”','“Now.” Both walls answer at once, just as the pressure lifts.',
      'You hear the same answer from both walls at once.']
  };
  const returns=[
    {
      A:['Look away before the reader opens.',
        'The picture holds. From inside the skin you hear, “You can turn all the way around.”'],
      B:['Listen at the next screen before I enter.',
        '“It’s already here.” The voice comes from the picture on the far side of the ring.'],
      A1:['Go behind the screen while the reader studies my open Eye.',
        '“From here you can see it blink.” The reader closes first. You hear the words behind the skin.'],
      A2:['Rest my Eye. Listen to the reader move closer.',
        '“It came right up to the skin.” You feel the words where your eyelid closed.'],
      B1:['Follow the direction I left my picture looking.',
        '“Towards the reeds.” The voice reaches you from the back of the screen.'],
      B2:['Come back to the picture I left waiting.',
        '“It’s still your turn.” The words come from the skin. The reader is waiting for the picture to move.']
    },
    {
      A:['Listen just inside the marked opening.',
        '“Close enough.” You hear it through the pod, louder on the side facing the water.'],
      B:['Put my ear to the root where I left the pod.',
        '“After the next tap.” You hear the words in the root before the pod hits it.'],
      A1:['Go to the far bank and look for the marker.',
        'You spot the pod from there. “Here.” You hear it from both sides of the inlet.'],
      A2:['Find the unmarked opening by touch.',
        '“Further down.” The water presses the words against the part you put through the bars.'],
      B1:['Tap back from the grate this time.',
        'The answer comes from the service room. “I felt that.”'],
      B2:['Feel for the moving roots without making a sound.',
        '“You’ve found it.” The root moves with each word. The pod is still.']
    },
    {
      A:['Hold the bent stem between the rooms.',
        '“You can let go.” The far room finishes the sentence first.'],
      B:['Listen with one side of my body in each room.',
        'You hear the end of a question on one side while it’s still being asked on the other.'],
      A1:['Count the closures of the Furnace from the far side.',
        'One closure. “Once.” You hear the same answer as the second wave reaches the near wall.'],
      A2:['Leave the Furnace outside and feel for the second wave.',
        '“It got here before you.” The words come from a warm patch in the floor.'],
      B1:['Compare the warmth of the two walls.',
        '“The left one is cooling.” The cooler wall is the one you hear it through.'],
      B2:['Put my ear to the floor beyond the join.',
        'The floor is warm. “You brought it through.” You hear each word further along the passage.']
    },
    {
      A:['Pull away again. Check where I feel the ridge.',
        '“Is it still there?” You feel the question through the same part as the ridge.'],
      B:['Wait for the current to lift the body again.',
        'As the weight eases you hear, “There.” The word reaches you through the water underneath it.'],
      A1:['Turn the body back onto the ridge.',
        '“It’s back where it was.” You feel the pressure move in reverse as you hear the words.'],
      A2:['Pick up a little sand from under the body.',
        '“That much.” You hear the words where the grains slip away.'],
      B1:['Release my grip and let the body rise.',
        'The weight lifts. You feel the words “You can let go now” through the part you used to hold it.'],
      B2:['Turn the stone back without touching the body.',
        '“Half a turn.” The words seem to come from the underside. The line of pressure turns with the stone.']
    }
  ];
  const key=pair=>pair.slice().sort().join('');
  const fresh=()=>({fall:null,sight:null,body:1,visits:[],seen:[],via:[0,0,0,0],read:{},pairs:[],notes:[],
    marks:{},traces:[],file:[],source:null,tested:null,proof:0,signal:null,answer:null});
  function snapshot(f,text,report='',cause=''){
    // Returning to a choice recalls its original entry, even if the player
    // has since made another arrangement. A private test files nothing.
    const entry=report?f.file.at(-1):f.sourceEntry;
    f.visits.push({body:f.body,text,report,cause,entry,marks:{...f.marks},links:f.pairs.slice(),
      source:f.source,proof:f.proof,tested:f.tested,call:!!f.read.call});
  }
  function change(f,k,mode,q,text,report){
    if(k.length===1)f.marks[k]=mode;
    else if(!f.pairs.includes(k))f.pairs.push(k);
    f.traces=f.traces.filter(x=>x.key!==k);
    const entry={body:f.body,report};
    f.file.push(entry);
    f.traces.push({key:k,body:f.body,mode,cause:q,entry});
    snapshot(f,text,report,q);
  }
  function opening(s,p){
    const f=s.field,last=s.talk.history.at(-1);
    if(!last)return f.sight?sights[f.sight].answer:first;
    if(p.reference){
      const {exchange,track}=p.reference;
      const step=s.steps[exchange-1].find(x=>x.choice===track);
      const spoken=step?.choices.find(x=>x.id===track)?.words?.[0];
      const prefix=s.direct?'':['Mask','Ghost','Glitch','Occult'][track]+' · ';
      if(spoken)return prefix+'You said, “'+spoken+'” '+paths[track].echo;
    }
    if(last.link)return pairs[key(last.link.pair)][2]+' What would you like to try?';
    if(f.proof===1)return 'I can still hear you from here.';

    if(s.talk.history.length===1&&!f.traces.length)return paths[last.next].echo;


    return paths[last.next].echo;
  }
  function words(f,c){
    if(c.link)return pairs[key(c.link.pair)].slice(0,2);
    const t=typeof c.id==='number'?c.id:Number(String(c.id).split(':')[1]);
    const path=paths[t];
    if(!path)return [c.label,'I remember where we stopped.'];
    if(c.memory){
      const topic=path.object.toLowerCase();
      return ['Do you remember what I said about the '+topic+'?', 'Yes. You said, “'+path[c.memory][0]+'”'];
    }
    if(c.node==='B'&&c.connection)return [bridges[t][c.connection.replace(String(t),'')],...path.B.slice(1)];
    if(c.node)return path[c.node];
    return path.via[f.via[t]%path.via.length];
  }
  function select(f,c){
    // Old drafts can predate the choice of where to look.
    if(!f.sight){f.sight='reeds';snapshot(f,sights.reeds.change);}
    const mark=t=>{if(!f.seen.includes(t))f.seen.push(t);};
    if(c.link){
      c.link.pair.forEach(mark);
      const id=key(c.link.pair);
      change(f,id,'pair',c.words[0],...pairs[id].slice(2));
      f.focus=c.link.pair[1];
    }else if(c.node||c.next){
      const t=c.node?Number(String(c.id).split(':').at(-1)):c.id;
      mark(t);
      f.focus=t;
      if(c.next&&!c.memory)f.via[t]++;
      if(c.node&&c.node!=='Start')change(f,String(t),c.node,c.words[0],c.words[2],c.words[3]);
    }
    f.answer=c.words;
  }
  function experiment(f,k,mode){
    if(k==='0'&&mode==='B1'&&f.sight==='arch'){
      return [returns[0].B1[0],'“Under the arch.” You hear the words from the back of the screen.'];
    }
    return returns[k]?.[mode]??tests[k].slice(2,4);
  }
  const listening=f=>f.proof===1&&f.tested!==null&&f.body>f.testBody;
  const canReturn=f=>f.traces.some(trace=>trace.body<f.body);
  function actions(f,archive=false){
    if(!f.fall||!f.sight)return [];
    const out=[];
    const add=(id,q,a,by,subject)=>out.push({id:'field:'+id,q,a,by,subject});
    for(const t of f.seen){
      const path=paths[t];
      if(!f.read['find'+t]){
        add('find'+t,path.inspect,path.find,'On the road',t);
        continue;
      }
      if(!f.read['ask'+t])add('ask'+t,path.ask,path.system,'System assistant',t);
      if(!f.read['try'+t]&&(!f.marks[t]||archive))add('try'+t,path.trial[0],path.trial[1],'On the road',t);
      if(!f.read['press'+t]){
        add('press'+t,...(f.read['ask'+t]?challenges[t]:[path.press,path.voice]),'Voice',t);
      }
    }
    const nearby=k=>Number(k.includes(String(f.focus)));
    for(const k of Object.keys(pairs).sort((a,b)=>nearby(b)-nearby(a))){
      if(!f.pairs.includes(k)&&[...k].every(t=>f.read['find'+t]))add('pair'+k,pairs[k][0],pairs[k][1],'On the road',k);
    }
    if(!f.proof){
      const earlier=f.traces.filter(t=>t.body<f.body).reverse();
      if(archive&&!earlier.length&&f.seen.length)earlier.push({key:f.traces.at(-1)?.key??String(f.seen[0])});
      for(const [i,trace] of earlier.entries()){
        const [question,answer]=tests[trace.key];
        add(i?'back'+trace.key:'away',question,answer,'On the road');
        Object.assign(out.at(-1),{trace:trace.key,mode:trace.mode,cause:trace.cause,entry:trace.entry});
      }
    }else if(f.proof===1){
      if(!f.tested){
        const test=experiment(f,f.source,f.sourceMode);
        add('repeat',...test,'On the road');
        add('cover','Wait without saying anything.',
          'The swimmer is gone. After a while you hear, “Can you still see your body?”','On the road');
      }else if(listening(f)||archive){
        const echo=f.tested==='still'?'The voice is still there.':tests[f.source][4];
        add('where','Stand under the arch. “Where am I?”',
          '“Under the arch. Close to the water.” You hear the answer from directly below you.','On the road');
        add('call','Call the swimmer back.',
          'The swimmer turns towards you. The words “You called” come from the bank behind you.','On the road');
        add('listen','Walk away from the water and listen.',
          echo+' At the edge of the bank the voice fades. One step back and you can hear it again.','On the road');
      }
    }else if(f.proof===2){
      add('why','When I stood on the bank, what could you feel?',
        'Your weight. Then less of it as the water took you. I can feel both banks from here.','Voice');
    }else if(f.proof===3){
      add('thread','I’ll call back towards '+sights[f.sight].name+'.',
        'You’ll hear how far the sound carries.','Voice');
      add('water','I’ll put my hand in the water on the other side. Do you think you’ll feel it?',
        'You can try it with just your fingertips.','Voice');
      add('decline','I’d like to go the rest of the way on my own.',
        'All right. I won’t call after you.','Voice');
    }
    // The swimmer only has to leave once. Trying another arrangement
    // never puts the player back at the beginning of the conversation.
    if(f.tested){
      for(const trace of f.traces.slice().reverse()){
        if(trace.body>=f.body)continue;
        const [q,a]=experiment(f,trace.key,trace.mode);
        if(f.notes.some(note=>note.q===q))continue;
        add('again'+trace.key,q,a,'On the road');
        Object.assign(out.at(-1),{revisit:trace.key,mode:trace.mode,cause:trace.cause,entry:trace.entry});
      }
    }
    return out;
  }
  function apply(s,id,index,archive){
    const f=s.field;
    if((id==='field:turn'||id==='field:arch')&&f.fall&&!f.sight){
      f.sight=id==='field:arch'?'arch':'reeds';
      const sight=sights[f.sight];
      snapshot(f,sight.change);
      f.notes.push({id,index,body:s.body,q:sight.label,a:sight.change+' Your fallen body stays still.',by:'On the road'});
      return;
    }
    let item=actions(f,archive).find(a=>a.id===id);
    // Retain prior observation questions in old tab histories only.
    if(!item&&archive&&['field:sample','field:notice'].includes(id)){
      item={id,q:'Look back at the bank',a:sights[f.sight].change,by:'On the road'};
    }
    if(!item)throw Error('Unavailable discovery');
    const name=id.slice(6);
    f.read[name]=true;
    if(name.startsWith('pair'))change(f,item.subject,'pair',item.q,...pairs[item.subject].slice(2));
    if(name.startsWith('try')&&!f.marks[item.subject]){
      change(f,String(item.subject),'trial',item.q,...paths[item.subject].trial.slice(2));
    }
    if(item.trace||item.revisit){
      f.source=item.trace??item.revisit;
      f.sourceMode=item.mode;
      f.sourceEntry=item.entry;
      if(item.trace)f.proof=1;
      else f.tested=item.revisit;
    }
    if(name==='repeat'||name==='cover'){
      f.tested=name==='repeat'?f.source:'still';
      f.testBody=s.body;
    }
    if(['where','call','listen','why'].includes(name))f.proof++;
    if(['thread','water','decline'].includes(name)){f.signal=name;f.proof=4;}
    if(item.subject===undefined&&item.by==='On the road'&&!['sample','notice'].includes(name)){
      snapshot(f,item.a,'',item.q);
    }
    if(Number.isInteger(item.subject))f.focus=item.subject;
    f.notes.push({...item,body:s.body,index});
  }
  function departure(f){
    if(f.signal==='thread')return sights[f.sight].final;
    if(f.signal==='water')return 'You touch the water on the other side. From just below the surface you hear, “Only the tips of your fingers are wet.”';
    if(f.signal==='decline')return 'You reach the other side. No one calls after you.';
    if(f.sight)return 'From the other side of the arch you can see the whole crossing.';
    return '';
  }
  // An optional sketch after the exit. Only the player can start it.
  const outside={
    enter:['Go into the gas station.',
      'You take a bottle of water to the till. The screen asks you to put it on the scale. Below the price is a button marked PLAY FOR A SECOND BOTTLE.', ['pay','play']],
    pay:['Pay the shelf price.',
      'The receipt is long enough to touch the floor. The cashier tears off the game at the bottom and gives it to you separately.', ['touch','go']],
    play:['Press the button.',
      'A light moves between KEEP and LOSE. The cashier has already put a second bottle beside yours. “Tap the scale when you want it to stop.”', ['stop','wait']],
    stop:['Tap the scale.',
      'KEEP. The cashier slides both bottles over. The screen offers another round.', ['take']],
    wait:['Wait for it to stop on its own.',
      'The light keeps moving. The cashier leans on the scale to reach a bag. LOSE. They put the second bottle back under the counter.', ['take']],
    take:['Pay and take the water.',
      'The cashier tears off your receipt. The next customer puts a carton of milk on the scale.', ['touch','go']],
    touch:['Rest my fingertips on the scale.',
      'The display stays at zero. Through the metal you hear, “Only the tips of your fingers.”', []],
    go:['Carry the water outside.',
      'Outside, you unscrew the cap. There’s a code printed inside it.', []]
  };
  function outsideOptions(s){
    if(s.status!=='escaped')return [];
    return s.outside?outside[s.outside][2]:['enter'];
  }
  return {outside,outsideOptions,first,tests,returns,bridges,challenges,experiment,fresh,paths,pairs,key,sights,opening,words,select,actions,apply,departure,listening,canReturn};
})();
if(typeof module!=='undefined')module.exports=discoveries;
