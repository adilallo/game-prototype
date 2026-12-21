// A speculative conversation set after a fall. No game state, draws or rewards.
const intro = [
  ['assistant','There’s a letter on the back of this Harvest record.'],
  ['voice','It’s for me. I’m Nell. Look who signed it.'],
  ['paper','Dear Nell,\nI can come back for you. Do you want me to?\nLove, Nell'],
  ['voice','She walked out of the Harvest in my body. We have the same memories. The assistant only counted one of us.'],
  ['voice','If she comes back, she has to face all six tests again. Will you help me answer her?']
];

// Each inquiry has two independent sources. Hearing either lets the player
// decide. Following both exposes a discrepancy. Extra questions are optional.
const stories = {
  mask: {
    title:'Mask', ask:'Which one of you was called Nell first?',
    start:'The people who sold the eyes gave us that name. See the ad on the form? That’s me in the blue dress. We made a film before I’d even taken my first test.',
    leads:[
      {ask:'What did you do for the people who sold the eyes?',
       say:'They paid me to hold up a Leveraged Eye and say, “I got out. You can too.”',
       note:'Nell filmed an escape before her first test.'},
      {ask:'What are those two prices under the picture?',
       say:'A Leveraged Eye costs four. The same Eye endorsed by Nell costs eight. There’s a small photograph of the endorser on each box.',
       more:'Who gets the extra four?',
       detail:'The manufacturer. The endorser receives one meal per sitting. Oh, and there’s a clothing allowance. One dress.',
       note:'The name doubles the price of the same Eye.'}
    ],
    press:'Do you want her to stop using the name?',
    reveal:'I wanted to make her give it back. Then I saw her address. She lives above the shop. She’s still selling those eyes, telling people they’ll get out like she did.',
    compare:'If you taped it before the test, when did the first box sell?',
    discovery:'The date’s right here. They sold the first one while I was still in makeup. Someone bought an Eye because they thought I was safe.',
    secret:'The first buyer saw a false promise.',
    choices:[
      ['“Tell the buyers when you made that film.”','She’ll have to stand up in the shop and do it. I’ll send her my copy of the contract so she can prove it.','Please tell the buyers when we made the film. I’ve enclosed the contract.','Nell sent the contract.'],
      ['“Keep the name. Just stop selling the eyes.”','She can take the little sign out of the window. I always wanted to see what the street looked like from that room.','Keep the name if you like it. Take the eyes out of the window.','Nell let her keep the name.']
    ],
    extra:['“Give the first buyer my address.”','I hope they’re angry. I know what to say to angry. I’ve never known what to say to someone who thanked me.','Give the first buyer my address. I owe them an explanation.','Nell offered to face the buyer herself.'],
    effect:'A name doubles a part’s printed worth.'
  },
  ghost: {
    title:'Ghost', ask:'How did the assistant miss you?',
    start:'I asked to be taken off the inspection list. The attendant helped me. He followed me with a towel while they tested how steadily I could carry a cup.',
    leads:[
      {ask:'What were you afraid they’d find?',
       say:'My hands shook. I could manage an empty cup, but the examiner filled it to the brim and put a saucer underneath. By the end of the hall the cup was empty.',
       note:'Nell asked to stop the inspections.'},
      {ask:'What belongs on this empty line on the form?',
       say:'It’s a space for the examiner’s seal. Without a name on the list, the examiner has no authority to touch you.',
       more:'Could the examiner sign her out anyway?',
       detail:'No. The seal is proof you were examined. I can arrange an examination if you give me a name.',
       note:'The list offers both scrutiny and official recognition.'}
    ],
    press:'Did she know where you were?',
    reveal:'She came back to the examination room looking for me. I hid behind a screen. She walked right past me and asked the man with the towel if he’d seen me. I was so relieved when he said no. Then she left.',
    compare:'How did a letter find someone who isn’t on the list?',
    discovery:'Smell that soap. The attendant’s been carrying letters across the gate in his laundry. Look, he’s even left me a clean corner of the towel. I thought he’d forgotten me.',
    secret:'The attendant delivered the letter in the laundry.',
    choices:[
      ['“You have my permission to give them my name.”','I’ll sign it myself. Hold this corner still for me.','You can give the examiner my name. I’m ready to be seen.','Nell signed the request for an examination.'],
      ['“Keep me off the list. Ask me directly.”','I’d like that. There were six boxes on the form. None of them asked whether I wanted company.','Leave my name off the list. You can always write to me here.','Nell chose to stay off the list.']
    ],
    extra:['“Ask the man with the towel to bring a second cup.”','Yes. If he’s willing, we can have tea on this side. I can drink mine sitting down.','Ask our friend to bring a second cup next time. I’d like to thank him.','Nell arranged a private visit with the attendant.'],
    effect:'Checks cannot land on a hidden part. It also loses the chance to be certified.'
  },
  glitch: {
    title:'Glitch', ask:'How can you both remember the same life?',
    start:'The clerk recorded me at the gate. I leaned too close and hit my teeth on the microphone. They use that recording to wake a body. When I looked up, two of us were awake.',
    leads:[
      {ask:'What’s your first memory that she doesn’t share?',
       say:'I tasted blood. Through the glass I could see her feeling her front teeth with her tongue. I asked if she was hurt. She said, “I was about to ask you that.”',
       note:'The other woman could speak for herself.'},
      {ask:'What does the recording slip say?',
       say:'One recording fee. Two playbacks. There’s a note here. “First one didn’t answer. Try again.”',
       more:'Who ordered the second playback?',
       detail:'The clerk. I’d have done the same. When a body won’t answer, we can start another from the same recording. Usually the first stays quiet.',
       note:'One fee covered two playbacks.'}
    ],
    press:'Why didn’t you both leave?',
    reveal:'The clerk had one release form. She asked which of us was the original. We each pointed at the other one. The clerk picked the one nearest the door.',
    compare:'Were you the one who didn’t answer?',
    discovery:'Yes. I was checking my teeth. That was the whole delay. If I’d answered a second sooner, she’d never have been here to write to me.',
    secret:'A moment of silence caused the second playback.',
    choices:[
      ['“You’re as much Nell as I am.”','I’ll put that in. I’ve been trying to decide which of us should apologize for taking up the other one’s place.','You’re as much Nell as I am. Neither of us owes the other an apology.','Nell gave up the dispute about the original.'],
      ['“Tell me something that happened to you after you left.”','I want to hear about her first morning. I’ve imagined it so often I’m starting to remember it.','Tell me about your first morning outside. I want a story I don’t already know.','Nell asked for a new memory.']
    ],
    extra:['“Tell the clerk to wait next time.”','Give it ten seconds, at least. There could be a whole roomful of us by now.','Please ask the clerk to wait ten seconds before trying again. Some of us need a moment.','Nell warned the clerk.'],
    effect:'The part repeats its benefit for one cost.'
  },
  occult: {
    title:'Occult', ask:'What kept you alive after she left?',
    start:'For the first nine nights I slept up against the gate. Every time I started to drift off, somebody on the other side would take a great big breath.',
    leads:[
      {ask:'How did you know it was her?',
       say:'She gets the hiccups when she lies flat. So do I. We spent the third night sitting up, one on each side of the gate.',
       note:'Nell recognized the hiccups on the other side.'},
      {ask:'Why are there two pulse lines on a form for one body?',
       say:'The lower line reaches zero here. The upper line carries on. They were measured together, so both still counted.',
       more:'What happened when the upper line dipped?',
       detail:'The lower one started again. For about three minutes it did all the work. I’ve marked that section for you.',
       note:'Two pulses counted together.'}
    ],
    press:'What happened on the tenth night?',
    reveal:'I woke up breathing on my own. I could hear her packing. I let her think I was still asleep. I didn’t want to have to ask her to stay.',
    compare:'Which of you was keeping the other alive on the last night?',
    discovery:'I used to sing her to sleep. Look at the times on the slip. Each time I sang, her pulse came back. She needed me to stay too.',
    secret:'Singing kept the woman outside alive.',
    choices:[
      ['“You saved my life. I know what that cost you.”','Nine nights on a stone floor. I’m going to make her a proper bed if she ever visits.','Thank you for the nine nights you spent on the floor with me.','Nell thanked her for staying.'],
      ['“I was awake when you packed.”','She folded everything very slowly. I think she wanted me to say something.','I was awake when you packed. I wanted to ask you to stay.','Nell admitted she heard her leave.']
    ],
    extra:['“Do you still need me to sing?”','I’ll write the first verse on the back. She can tell me where she runs out of breath.','Do you still need me to sing? I’ve put the first verse on the back.','Nell offered to sing again.'],
    effect:'A bound part at zero still counts while its working partner and the part are both in view.'
  }
};

// Optional conversations require two particular facts, never a point total.
const links = [
  ['mask','ghost','Could the woman on the box get you recognized?',
   'A photograph would get me straight onto the list. It would also put that smile back on every box they sell. I’d like to use a different picture.'],
  ['mask','glitch','Which of you is in the photograph?',
   'Both, I suppose. It was taken before the recording. I still remember the pin in the back of that dress. I wonder if she rubs the same spot when she sees it.'],
  ['mask','occult','Did the company pay for those nine nights?',
   'They charged her rent for the floor. I’ve just found the deduction under “accommodation for two.”'],
  ['ghost','glitch','Why didn’t you take the release form yourself?',
   'I couldn’t sign for it without going back on the list. I pointed at her because I was scared. She thought I was doing her a favor.'],
  ['ghost','occult','How could they measure your pulse off the list?',
   'The machine printed two lines on her slip. Nobody had to know my name to see what I was doing for her.'],
  ['glitch','occult','Did knowing the same songs help you through the nine nights?',
   'I’d sing for her. I knew where to leave a gap so she could breathe. She used to get cross if I came in too early. By the ninth night we’d got it right.']
];
const endings = [
  ['Yes. Come back for me.','I know the risk. I want us to try together.','The next morning, someone passes a folded note through the gate. There are two sets of footprints in the mud when you leave.'],
  ['No. Stay outside.','You made it. I want you to have a life there. Please write again.','A few days later, Nell asks you to read the reply with her.'],
  ['Meet me at the gate. Stay on your side.','I’d like to talk before either of us decides.','Nell sits down at the gate. Someone slips a note underneath it and knocks twice. Nell knocks back.']
];

// Only print a reply to a line the player chose to include.
const answers = {
  mask: [
    'I played the film in the shop with the date showing. We had to put out more chairs.',
    'I took down the sign. There’s a pear tree across the street. Did you know that?',
    'Our first buyer came in today. He wants you to know he got out too.'
  ],
  ghost: [
    'I gave them your name. They wanted a sample of your handwriting. I told them they had to ask you for it.',
    'I left the address blank. It feels good to write to you like this.',
    'He says he’ll bring the cups. You have to bring the tea.'
  ],
  glitch: [
    'I’ve crossed out the first three lines of this letter. They all started with “I’m sorry.”',
    'My first morning, I fed a pear to a horse. I never knew how warm a horse’s mouth was.',
    'The clerk put a little sandglass on the desk. I watched her turn it over.'
  ],
  occult: [
    'I still have a little line across my cheek from that floor.',
    'I packed the same bag three times. I kept waiting for you to say something.',
    'I get to the fourth line and have to stop. Will you take that one?'
  ]
};
const wishes = [
  ['I’d go back for you.', 'That’s what she said the night she left. I believed her. I was afraid she’d mean it.', 'You offered to come back for me. Would you let me do the same for you?'],
  ['I’d stay out. I only get one chance to leave.', 'I thought I’d be angry if you said that. I’m relieved. I was starting to think I was the only one who wanted to live.', 'You said you’d stay out. I hope you get the chance to keep your word.'],
  ['I’d want to know what you wanted first.', 'I want her here. I want her to be the one who says it, so if she gets hurt it won’t be my fault.', 'You asked what I wanted. Nobody at the gate did that.']
];

// When you stay with Nell, each subject gives you something different to do.
// The last moment you shared colors the goodbye on the road.
const moments = {
  mask: {
    ask:'Can you show me how the audition went?',
    line:'I’ll be the director. You’ve got the Eye in your hand. Look straight down the lens. Tell them how you got out.',
    replies:[
      ['“I got out. You can too.”','Perfect. Lunch is through there. That’s all he said to me. I told myself they’d wait until I passed to show the film.','You were very good in the film. I wish that were harder to do.'],
      ['“I’m still here. Does anyone know the way out?”','They made me do another take when I said that. This time, let’s keep it.','I’ve been thinking about your version of the film. Somebody watching might have answered you.']
    ]
  },
  ghost: {
    ask:'What did the attendant write down when you spilled it?',
    line:'He gave me the pencil. The form asked how much water was left in the cup. I’d spilled it all. Then he wrung out the towel and filled it again. What would you put?',
    replies:[
      ['“Full.”','That’s what I wrote. Then they sent me back the next morning to do it without the towel.','I liked having someone else in that room who saw a full cup.'],
      ['“The attendant helped.”','He could have lost his job. I wrote that a pipe was leaking instead. For a week somebody came in every day to fix it.','I think he’d like knowing you wanted to give him credit.']
    ]
  },
  glitch: {
    ask:'Did you try to catch her copying you?',
    line:'I hid a hand behind my back. She guessed how many fingers I was holding up. Try it. I’m holding the same number up now.',
    replies:[
      ['Two.','Yes. She said, “You always pick two.” Now I’m wondering if everyone picks two.','You knew how many fingers. I’ve been trying to remember where else I’ve met you.'],
      ['I’ll tell you if you tell me how many I’m holding up.','Two. Wait. You haven’t got hands at the moment, have you? That’s good. I wish I’d tried that.','I’ve thought of a better test for next time. It doesn’t need hands.']
    ]
  },
  occult: {
    ask:'How did you help her get to sleep?',
    line:'We sang a song we knew as children. I’d sing the first three lines. Here’s the last one. “Row us both home.” Will you take it this time?',
    replies:[
      ['Sing the last line for her.','Row us both home. You came in just where she did. I had enough time to take a whole breath.','I can still hear you singing. You rushed the last word a little. She does too.'],
      ['Wait for her to take a breath.','There. Did you hear that? She used to leave me that much room. Sometimes I could sleep for an hour after.','Thank you for waiting. I’d forgotten what it felt like to have someone listen for my breath.']
    ]
  }
};
