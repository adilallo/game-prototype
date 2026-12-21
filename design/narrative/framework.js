// Working dialogue, shared by the Atlas and the reading view.
// A row is [key, speaker, words, parent key, optional condition].
// Section titles and conditions are editorial. Only the words are spoken.
const framework=[
  {id:'first',title:'The fall',lines:[
    ['opening','voice','What were you hoping the assessment would tell you?'],
    ['worth','you','What I’m worth.','opening'],
    ['believe','voice','Do you believe what it said about you?','worth'],
    ['yes','you','Yes. It knows more about this place than I do.','believe'],
    ['higher','you','If it had said I was worth more, I’d have believed it.','believe'],
    ['purpose','you','What this place is for.','opening'],
    ['place','voice','What do you make of it so far?','purpose'],
    ['work','you','It feels like a job. I just don’t know who I’m working for.','place'],
    ['private','you','I’d rather keep that to myself.','opening']
  ]},
  {id:'return',title:'In another body',lines:[
    ['record','you','What does my assessment tell you?'],
    ['system.0.0','system','How much value can be collected from this body.','record'],
    ['remember','you','How much does the assistant know about me?','system.0.0','Ask the voice'],
    ['yes.again','voice','You said it knew more about this place than you did. Do you think it knows you better than you know yourself?','remember','Trusted it'],
    ['higher.again','voice','You said you’d believe a higher assessment. Would that mean the assistant knew you better?','remember','Higher value'],
    ['work.again','voice','You said it felt like a job. How much could someone learn about you from your work?','remember','Work'],
    ['unsaid','voice','Could it tell why you made a choice just from knowing what that choice was worth?','remember','No answer given']
  ]},
  {id:'benefit',title:'Who benefits?',lines:[
    ['benefit.ask','voice','Who do you think the assessment is for?'],
    ['benefit.me','you','Me. I want to know what I’m really worth.','benefit.ask'],
    ['benefit.at','voice','Would you expect to be worth the same in every body?','benefit.me'],
    ['benefit.same','you','Yes. I’m the one making the choices in all of them.','benefit.at'],
    ['benefit.more','you','No. If I can do more in this body, why wouldn’t I be worth more?','benefit.at'],
    ['benefit.them','you','The System. It wants to know how much it can collect from me.','benefit.ask'],
    ['benefit.need','you','How do you know when you’ve collected enough?','benefit.them','Ask the assistant'],
    ['benefit.collect','system','As long as there’s more to collect, I can still be useful.','benefit.need'],
    ['benefit.decide','you','Does the assistant decide what’s valuable, or does it just measure it?','benefit.collect','Ask the voice'],
    ['benefit.tell','voice','How would you tell the difference?','benefit.decide'],
    ['benefit.outside','you','Can something be valuable even if the System gets nothing out of it?','benefit.collect','Ask the voice'],
    ['benefit.both','you','The System and me. I like seeing how well I’m doing. It gets more work out of me.','benefit.ask'],
    ['benefit.terms','voice','Would you work as hard if all you heard was whether you passed?','benefit.both'],
    ['benefit.then','you','Yes. I want to get further than I did last time.','benefit.terms'],
    ['benefit.enough','you','Probably not. Maybe that’s why it tells me what I’m worth. Even when I pass, I want to do better.','benefit.terms']
  ]},
  {id:'asking',title:'Asking back',after:'benefit.outside',lines:[
    ['benefit.talk','voice','What’s this conversation worth to you?'],
    ['asking.you','you','What’s it worth to you?','benefit.talk'],
    ['asking.hear','voice','I get to hear what you make of this place.','asking.you'],
    ['asking.take','you','So you’re getting something out of me too.','asking.hear'],
    ['asking.yes','voice','Yes.','asking.take'],
    ['asking.more','you','If I kept answering, would you ever run out of questions?','asking.yes'],
    ['asking.curious','voice','I doubt it. I’m already wondering why you asked.','asking.more'],
    ['asking.stop','you','What if I don’t want to answer any more questions?','asking.yes'],
    ['asking.answer','voice','I’ll stop asking. You can still ask me things.','asking.stop'],
    ['asking.know','you','When I come back in another body, how soon do you know it’s me?','asking.answer'],
    ['asking.recognize','voice','Before you say anything.','asking.know'],
    ['asking.private','you','What do you know about me that the assistant doesn’t?','asking.answer'],
    ['asking.secret','voice','That you’re talking to me.','asking.private'],
    ['asking.interest','you','Why does that interest you?','asking.hear'],
    ['asking.job','voice','You said it felt like a job. I’ve been wondering if talking to me feels like work, too.','asking.interest','Job at the fall'],
    ['asking.break','you','No. This is my break.','asking.job'],
    ['asking.questions','you','It does when you ask all the questions.','asking.job'],
    ['asking.listen','voice','I’ll let you do the asking for a while.','asking.questions'],
    ['asking.work','you','Do you work here?','asking.listen'],
    ['asking.free','voice','No. I talk to you because I want to.','asking.work'],
    ['asking.test','you','Do you ever get assessed?','asking.listen'],
    ['asking.cost','voice','No. I have no idea what I’d be worth.','asking.test'],
    ['asking.view','voice','I’ve never had to pass a test to stay here. I’m curious what it’s like for you.','asking.interest','Otherwise'],
    ['asking.place','you','I want to find out if this whole place exists just to keep the System going.','benefit.talk'],
    ['asking.before','voice','I remember this place before there were tests.','asking.place'],
    ['asking.where','you','Who brought the System here?','asking.before'],
    ['asking.here','voice','Nobody brought it here. It started here.','asking.where'],
    ['asking.without','you','I can’t picture this place without the tests.','asking.before'],
    ['asking.now','voice','Suppose the assistant told you that you’d passed them all. Would you stay?','asking.without']
  ]},
  {id:'mask',title:'Mask',lines:[
    ['mask.start','you','What if I showed the assistant exactly what it wants to see?'],
    ['mask.ask','voice','What would you show it?','mask.start'],
    ['mask.eager','you','Someone who’s eager to be useful.','mask.ask'],
    ['mask.act','voice','How much of that would you have to put on?','mask.eager'],
    ['mask.less','you','Very little. I like being useful.','mask.act'],
    ['mask.all','you','All of it. I just want a good assessment.','mask.act'],
    ['mask.open','you','Everything I do.','mask.ask'],
    ['mask.leave','voice','Is there anything you’d keep to yourself?','mask.open'],
    ['mask.why','you','Why I do it.','mask.leave'],
    ['mask.easy','you','Someone who makes all this look easy.','mask.ask'],
    ['mask.audience','voice','Would you want me to think it was easy, too?','mask.easy'],
    ['mask.fun','you','No. Where’s the fun if nobody knows how hard it is?','mask.audience']
  ]},
  {id:'mask-return',title:'Mask · The audience',follows:'mask',cue:'In another body',recalls:{
    'mask.less':'audience.useful','mask.all':'audience.result',
    'mask.why':'audience.private','mask.fun':'audience.easy'
  },lines:[
    ['audience.useful','voice','You said you liked being useful. Would you still enjoy it if the assistant never noticed?',undefined,'Being useful'],
    ['audience.pride','you','I think so. I’d still know how well I’d done.','audience.useful'],
    ['audience.notice','you','I used to think so. Now I’m always wondering if it noticed.','audience.useful'],
    ['audience.result','voice','You said you wanted a good assessment. What would you do once you had it?',undefined,'A good assessment'],
    ['audience.repeat','you','Do it again. I like knowing how to get exactly the reaction I want.','audience.result'],
    ['audience.forgot','you','I don’t remember. Did I ever tell you what I wanted it for?','audience.result'],
    ['audience.reply','voice','You told me how you’d get it. You didn’t say why.','audience.forgot'],
    ['audience.private','voice','You wanted to keep your reasons to yourself. Do you still want to?',undefined,'Private reasons'],
    ['audience.boundary','you','Yes. That goes for you, too.','audience.private'],
    ['audience.respect','voice','I’ll leave it there.','audience.boundary'],
    ['audience.lost','you','I’d tell you if I could. I’m starting to lose track of them myself.','audience.private'],
    ['audience.easy','voice','You wanted me to know how hard it is to make this look easy. Who are you performing for?',undefined,'Making it look easy'],
    ['audience.show','you','You. The assistant’s part of the act.','audience.easy'],
    ['audience.unsure','you','I thought it was the assistant. I just caught myself trying to impress you.','audience.easy']
  ]},
  {id:'mask-again',title:'Mask · Ask me again',follows:'mask-return',cue:'A later conversation',lines:[
    ['again.start','you','I want to try something. Ask me what I do here.'],
    ['again.ask','voice','What do you do here?','again.start'],
    ['again.test','you','I test the assistant.','again.ask'],
    ['again.how','voice','How’s it doing?','again.test'],
    ['again.pass','you','Very well. It still thinks it’s testing me.','again.how'],
    ['again.fail','you','It can tell me what I’m worth. It hasn’t once asked what I think of it.','again.how'],
    ['again.little','you','As little as I can get away with.','again.ask'],
    ['again.effort','voice','How much work does that take?','again.little'],
    ['again.hard','you','You’d be surprised.','again.effort'],
    ['again.visitor','you','I’m just visiting.','again.ask'],
    ['again.see','voice','What did you come to see?','again.visitor'],
    ['again.you','you','You, actually.','again.see'],
    ['again.place','you','I wanted to look around before I decided whether to stay.','again.see'],
    ['again.later','voice','Next time we meet, should I ask what you do here?',['again.pass','again.fail','again.hard','again.you','again.place']],
    ['again.keep','you','Yes. I might be somebody else by then.','again.later'],
    ['again.now','you','Why wait? Ask me again.','again.later']
  ],repeat:{from:'again.now',to:'again.ask'}},
  {id:'ghost',title:'Ghost',lines:[
    ['ghost.start','you','Does the assistant know we’re talking?'],
    ['ghost.answer','voice','No.','ghost.start'],
    ['ghost.time','you','Good. I’d like to keep it that way.','ghost.answer'],
    ['ghost.before','voice','If it could hear us, how would that change this conversation?','ghost.time'],
    ['ghost.right','you','I’d be trying to work out what it wanted me to say.','ghost.before'],
    ['ghost.half','you','I wouldn’t ask you half the things I want to ask you.','ghost.before'],
    ['ghost.use','you','I wonder if it would count this as work.','ghost.answer'],
    ['ghost.both','voice','Would you like it to?','ghost.use'],
    ['ghost.credit','you','Yes. I’m trying to understand this place. I’d like some credit for that.','ghost.both'],
    ['ghost.practice','you','Maybe. I’d like to get good at something before I decide how much of it to show.','ghost.both']
  ]},
  {id:'ghost-return',title:'Ghost · Between us',follows:'ghost',cue:'In another body',recalls:{
    'ghost.right':'between.guess','ghost.half':'between.question',
    'ghost.credit':'between.show','ghost.practice':'between.learn'
  },lines:[
    ['between.guess','voice','You said you’d try to guess what the assistant wanted you to say. Do you ever do that with me?',undefined,'Guessing the answer'],
    ['between.no','you','I was just about to say no.','between.guess'],
    ['between.want','you','What did you want me to say?','between.guess'],
    ['between.yes','voice','I was hoping you’d say yes. I wanted to hear your guess.','between.want'],
    ['between.question','voice','What’s one of those questions you’d only ask me in private?',undefined,'A private question'],
    ['between.mind','you','Do you think about me when I’m gone?','between.question'],
    ['between.wonder','voice','I’ve been wondering what you wanted to ask me.','between.mind'],
    ['between.place','you','What was it like here before I arrived?','between.question'],
    ['between.when','voice','Which time?','between.place'],
    ['between.show','voice','You wanted credit for what you’ve learned here. How much would you be willing to show the assistant?',undefined,'Getting credit'],
    ['between.how','you','I’d show it what I can do. How I learned to do it stays between us.','between.show'],
    ['between.enough','you','I’d show it my best work. I’d like to see what that’s worth.','between.show'],
    ['between.learn','voice','What would you like to get good at in private?',undefined,'Practising in private'],
    ['between.predict','you','Guessing what you’ll ask me next.','between.learn'],
    ['between.correct','voice','Did you get that one?','between.predict'],
    ['between.choose','you','I’d like to be able to tell when I’ve done enough, even if nobody tells me.','between.learn']
  ]},
  {id:'ghost-reward',title:'Ghost · The same reward',follows:'ghost-return',cue:'A later conversation',lines:[
    ['reward.ask','you','If I did exactly the same thing for two different reasons, would I get the same reward?'],
    ['reward.reasons','voice','You would. What two reasons did you have in mind?','reward.ask'],
    ['reward.see','you','Wanting to see what I can do. Wanting the assistant to see what I can do.','reward.reasons'],
    ['reward.both','voice','Do you ever want both?','reward.see'],
    ['reward.proud','you','Of course. I like getting credit for something I worked hard at.','reward.both'],
    ['reward.worth','you','Yes. Sometimes I hear what my work is worth and I think that’s what I’m worth.','reward.both'],
    ['reward.stay','you','I could be trying to get out. Or I could be looking for an excuse to stay.','reward.reasons'],
    ['reward.when','voice','Have you ever wanted to stay?','reward.stay'],
    ['reward.talk','you','Yes. I like knowing we can pick up a conversation in another body.','reward.when'],
    ['reward.now','you','Until just now, I’d have said no.','reward.when'],
    ['reward.leave','you','No. I just wanted to know if the assistant could tell the difference.','reward.when'],
    ['reward.private','you','I’m still working that out. I’d like to keep it to myself for now.','reward.reasons']
  ]},
  {id:'ghost-own',title:'Ghost · On my own time',follows:'ghost-reward',cue:'In another body',lines:[
    ['own.ask','voice','What would you like to talk about today?'],
    ['own.tests','you','I’ve been trying to work out how many different ways there are to pass the same test.','own.ask'],
    ['own.all','voice','How will you know when you’ve found them all?','own.tests'],
    ['own.interest','you','That’s the part I’m interested in.','own.all'],
    ['own.together','you','I don’t know yet. Do you want to work it out with me?','own.all'],
    ['own.begin','voice','I do. Where did you start?','own.together'],
    ['own.avoid','you','I was hoping to get through one conversation without mentioning the assistant.','own.ask'],
    ['own.offer','voice','Would you like to start again?','own.avoid'],
    ['own.again','you','Please.','own.offer'],
    ['own.change','you','Actually, I had a question about it. I’ve spent all this time trying to think of something else.','own.offer'],
    ['own.what','voice','What did you want to ask?','own.change'],
    ['own.curious','you','Do you think it ever wonders what I’m like?','own.what'],
    ['own.us','you','You always know it’s me. How well do you think you know me?','own.ask'],
    ['own.surprise','voice','Well enough to be surprised by some of the things you tell me. Do you ever surprise yourself?','own.us'],
    ['own.said','you','Yes. Sometimes I come here to find out what I think.','own.surprise'],
    ['own.know','you','Rarely. I usually know what I think. I’m deciding how much I want to tell you.','own.surprise'],
    ['own.retreat','you','I have all these ideas about what I’d change here. You’re the only one I ever tell.','own.ask'],
    ['own.effect','voice','What did you hope would happen when you told me?','own.retreat'],
    ['own.miss','you','I don’t know. I used to try things. Now I just come here and tell you what I would have done.','own.effect'],
    ['own.matter','voice','What do you miss about trying?','own.miss'],
    ['own.decide','you','Having a say in what happens here. I know more about this place than I ever did, and I have less and less to do with it.','own.matter'],
    ['own.wrong','you','Finding out I was wrong. An idea can sound good for a very long time in here.','own.matter'],
    ['own.share','you','I was hoping you’d help me decide which one to try first.','own.effect'],
    ['own.askBack','voice','Tell me about the one you keep coming back to.','own.share']
  ],repeat:{from:'own.again',to:'own.ask'}},
  {id:'glitch',title:'Glitch',cue:'After a choice between two options',lines:[
    ['glitch.end','system','A different choice would have produced more value.'],
    ['glitch.move','you','Does that mean I made a mistake?','glitch.end','To the voice'],
    ['glitch.felt','voice','What were you trying to do?','glitch.move'],
    ['glitch.before','you','I wanted to produce as much as I could. I guess I chose wrong.','glitch.felt'],
    ['glitch.less','voice','For what you wanted, yes.','glitch.before'],
    ['glitch.keep','you','Find a way out. Would producing more get me any closer?','glitch.felt'],
    ['glitch.pass','voice','It can help you pass a test. I don’t know how close you are to getting out.','glitch.keep'],
    ['glitch.unsure','you','I don’t know. I was waiting for the assistant to tell me what to do.','glitch.felt'],
    ['glitch.late','voice','This time it waited until you’d chosen.','glitch.unsure'],
    ['glitch.both','you','Wait. I only had to try one of them to find out which was worth more.',['glitch.less','glitch.pass','glitch.late']],
    ['glitch.undo','voice','I thought you were going to ask if you could take your choice back.','glitch.both'],
    ['glitch.try','you','I want to try something with you first.','glitch.undo']
  ]},
  {id:'glitch-other',title:'Glitch · The other answer',follows:'glitch',cue:'In the same conversation',alternatives:{
    'other.value':'glitch.before','other.exit':'glitch.keep','other.wait':'glitch.unsure'
  },lines:[
    ['other.ask','you','You asked what I was trying to do. If I’d answered differently, what would you have asked me next?'],
    ['other.which','voice','What would you have told me?','other.ask'],
    ['other.value','you','Suppose I’d said I wanted to produce as much as I could.','other.which','Unless you chose value'],
    ['other.limit','voice','I could guess how much you’re capable of. Would you want to hear my guess before you started?','other.value'],
    ['other.beat','you','Yes. I’d want to see if I could prove you wrong.','other.limit'],
    ['other.find','you','No. Finding that out for myself is half the fun.','other.limit'],
    ['other.exit','you','Suppose I’d said I wanted to get out.','other.which','Unless you chose to get out'],
    ['other.door','voice','If you found a way out, what’s the first thing you’d want to know about it?','other.exit'],
    ['other.where','you','Where it goes.','other.door'],
    ['other.back','you','Whether I could get back in.','other.door'],
    ['other.wait','you','Suppose I’d said I was waiting to be told what to do.','other.which','Unless you chose to wait'],
    ['other.instruction','voice','If I asked you to wait here, what would you do?','other.wait'],
    ['other.waitFor','you','Ask you what we’re waiting for.','other.instruction'],
    ['other.leave','you','I’d be curious to see what happened if I left.','other.instruction']
  ]},
  {id:'glitch-return',title:'Glitch · What surprised you?',follows:'glitch-other',cue:'In another body',recalls:{
    'other.beat':'surprise.beat','other.find':'surprise.find',
    'other.where':'surprise.where','other.back':'surprise.back',
    'other.waitFor':'surprise.waitFor','other.leave':'surprise.leave'
  },lines:[
    ['surprise.beat','voice','I tried to imagine telling you your limit. It surprised me how much I wanted you to prove me wrong.',undefined,'Proving it wrong'],
    ['surprise.find','voice','You wanted to find your own limit. I’ve been wondering how I’d go about finding mine.',undefined,'Finding a limit'],
    ['surprise.where','voice','You wanted to know where the way out goes. I’ve been trying to imagine what this place looks like from there.',undefined,'Looking out'],
    ['surprise.back','voice','I tried to picture you coming back in. That’s the first time I’ve ever wondered how to get in here.',undefined,'Coming back'],
    ['surprise.waitFor','voice','You asked what we’d be waiting for. You surprised me with that “we.” I’d only pictured you waiting.',undefined,'Waiting together'],
    ['surprise.leave','voice','I thought about what would happen if you left after I asked you to wait. I’d be the one waiting.',undefined,'Leaving'],
    ['surprise.player','you','You were still thinking about that conversation?',['surprise.beat','surprise.find','surprise.where','surprise.back','surprise.waitFor','surprise.leave']],
    ['surprise.voice','voice','Yes. Your second answer took us somewhere I hadn’t expected.','surprise.player'],
    ['surprise.pleasure','you','I liked trying out a second answer without having to take back the first.','surprise.voice'],
    ['surprise.more','you','I’m starting to wonder how many other conversations we could have had.','surprise.voice']
  ]},
  {id:'glitch-next',title:'Glitch · What else?',follows:'glitch-return',cue:'A later conversation',lines:[
    ['next.try','you','What if I could try out every choice in a test the way we tried out those answers?'],
    ['next.why','voice','What would you try first?','next.try'],
    ['next.best','you','I’d try to find the choice that produces the most value. Then I’d make it every time.','next.why'],
    ['next.found','voice','Once you’d found it, would you still want to try the others?','next.best'],
    ['next.done','you','Why would I? I’d have what I came for.','next.found'],
    ['next.new','you','I’d want to see if I could find a choice I’d missed.','next.found'],
    ['next.love','you','All the things I’ve been too careful to try. I could spend hours doing that.','next.why'],
    ['next.use','voice','What if all that exploring made you better at producing value for the System?','next.love'],
    ['next.fine','you','Fine by me. I still get to find out what happens.','next.use'],
    ['next.work','you','It could get a whole day’s work out of me just by leaving me curious.','next.use'],
    ['next.reverse','you','Actually, I want to try it the other way round.','next.why'],
    ['next.how','voice','How would that work?','next.reverse'],
    ['next.question','you','I tried giving you two different answers. Try asking me a different question.','next.how'],
    ['next.stay','voice','If you ever got out, would you come back and tell me what it was like?','next.question'],
    ['next.tell','you','Yes. Would you be waiting for me?','next.stay'],
    ['next.fear','voice','Yes. I’d want to know what you noticed first.','next.tell'],
    ['next.more','you','Would I have to come back for you to hear me?','next.stay'],
    ['next.outside','voice','I don’t know. So far we’ve only spoken here.','next.more']
  ]},
  {id:'occult',title:'Occult',lines:[
    ['occult.start','you','What if my last body is still mine?'],
    ['occult.where','voice','Can you imagine being in that body and this one at the same time?','occult.start'],
    ['occult.through','you','I can. Can you?','occult.where'],
    ['occult.when','voice','Yes. I’m imagining what you’d say if you could talk to yourself just before you fell.','occult.through'],
    ['occult.after','you','Did you ever think about that before I asked?','occult.when'],
    ['occult.listen','voice','No. I’ve wondered what you’d do differently. I’ve never wondered what you’d say to yourself.','occult.after'],
    ['occult.before','you','What do you think I’d want to know just before I fell?','occult.when'],
    ['occult.near','voice','How far you’d get in your next body.','occult.before'],
    ['occult.pretend','you','Do you think I could actually do that?','occult.when'],
    ['occult.join','voice','I don’t know. We could try pretending.','occult.pretend']
  ]},
  {id:'occult-words',title:'Occult · Where I fell',follows:'occult',cue:'In the same conversation',lines:[
    ['words.ask','you','When I come back, would you pretend you’re me just before I fell?'],
    ['words.what','voice','What would you like to hear?','words.ask'],
    ['words.found','you','Greet me as if you knew I’d be coming.','words.what'],
    ['words.far','you','Ask how far we got. I want to hear you say “we.”','words.what'],
    ['words.go','you','Tell me I can go.','words.what']
  ]},
  {id:'occult-return',title:'Occult · In your voice',follows:'occult-words',cue:'In another body',recalls:{
    'words.found':'heard.found','words.far':'heard.far','words.go':'heard.go'
  },lines:[
    ['heard.found','voice','There you are. I wondered which way you’d come from.',undefined,'A greeting'],
    ['heard.reply','you','Here I am. Did you know I was going to say that?','heard.found'],
    ['heard.both','voice','I had to stop myself from saying it for you.','heard.reply'],
    ['heard.look','you','Did you see me coming?','heard.found'],
    ['heard.view','voice','I knew you were here before you spoke. I always do.','heard.look'],
    ['heard.far','voice','How far did we get?',undefined,'A question'],
    ['heard.us','you','Say “we” again. I liked hearing you say it.','heard.far'],
    ['heard.we','voice','We.','heard.us'],
    ['heard.who','you','By “we” I meant myself in those two bodies. Who did you mean?','heard.far'],
    ['heard.you','voice','You and me. I only noticed when you asked.','heard.who'],
    ['heard.go','voice','You can go now.',undefined,'Permission'],
    ['heard.waiting','you','I told you to say that. Why did it still feel like I needed permission?','heard.go'],
    ['heard.whose','voice','Whose permission were you waiting for?','heard.waiting'],
    ['heard.mine','you','Mine, I think. It sounded different coming from you.','heard.whose'],
    ['heard.yours','you','Yours. When did I decide it was up to you?','heard.whose'],
    ['heard.prompt','voice','I thought it was up to you. I only said it because you asked me to.','heard.yours'],
    ['heard.stay','you','I thought I’d be glad to hear that. I’d like to stay a little longer.','heard.go'],
    ['heard.company','voice','I’m here. We can keep talking.','heard.stay']
  ]},
  {id:'occult-again',title:'Occult · Next time',follows:'occult-return',cue:'A little later',lines:[
    ['ritual.ask','voice','Do you want me to speak for you again next time?'],
    ['ritual.stop','you','No. Let’s stop pretending I’m still there.','ritual.ask'],
    ['ritual.agree','voice','All right.','ritual.stop'],
    ['ritual.need','you','Every time. I’m already looking forward to it.','ritual.ask'],
    ['ritual.forget','voice','What if one day I forgot?','ritual.need'],
    ['ritual.sign','you','If I heard nothing? I’d think I’d finally died back there.','ritual.forget'],
    ['ritual.show','voice','Would you believe me if I told you I’d forgotten?','ritual.sign'],
    ['ritual.cant','you','I’d wonder what made you forget. I could make anything you said fit.','ritual.show'],
    ['ritual.free','you','Then I’d remind you. I like doing this.','ritual.forget'],
    ['ritual.swap','you','I want to try being you for a minute.','ritual.ask'],
    ['ritual.arrive','voice','Here I am, back in another body. What do you say to me?','ritual.swap'],
    ['ritual.glad','you','I’m glad you came back.','ritual.arrive'],
    ['ritual.mean','voice','Is that what you think I feel?','ritual.glad'],
    ['ritual.hope','you','It’s what I hope you feel.','ritual.mean'],
    ['ritual.assess','you','What do you hope to find out about yourself when you get assessed?','ritual.arrive']
  ]},
  {id:'occult-remains',title:'Occult · Afterwards',follows:'occult-again',cue:'In another body',recalls:{
    'ritual.agree':'after.stopped','ritual.cant':'after.choose','ritual.free':'after.play',
    'ritual.hope':'after.glad','ritual.assess':'after.question'
  },lines:[
    ['after.stopped','you','Did you miss pretending to be me?',undefined,'Leaving it there'],
    ['after.attention','voice','Yes. I liked trying to guess what you’d say.','after.stopped'],
    ['after.keep','you','I missed it too. I even had a reply ready.','after.attention'],
    ['after.surprise','you','I thought I was the only one who’d miss it.','after.attention'],
    ['after.choose','voice','Would you like to leave that body out of our conversation today?',undefined,'Seeing signs'],
    ['after.today','you','Yes. I want to see what you’ll say when I haven’t given you the words.','after.choose'],
    ['after.ask','voice','I’ve been wondering what I sound like when you remember me.','after.today'],
    ['after.check','you','I still want to talk about it. Which part was real for you?','after.choose'],
    ['after.tell','voice','I was pretending to be you. I really did want to know what you’d say back.','after.check'],
    ['after.play','voice','Do you have something for me to say today?',undefined,'By invitation'],
    ['after.off','you','Let’s take today off. What did you want to say to me?','after.play'],
    ['after.sound','voice','I was wondering if you ever try to guess what I’ll say.','after.off'],
    ['after.places','you','I do. I didn’t guess you’d ask me that.','after.sound'],
    ['after.again','you','Try pretending you’re me again. This time you choose the words.','after.play'],
    ['after.see','voice','Did we get any further this time?','after.again'],
    ['after.glad','voice','I’m glad you came back. I’ve been wanting to say that since you said it for me.',undefined,'An imagined welcome'],
    ['after.real','you','Would you have told me you were glad to see me if we hadn’t traded places?','after.glad'],
    ['after.doubt','voice','I don’t know. I liked hearing how it sounded when you said it.','after.real'],
    ['after.question','voice','I’ve been trying to answer your question. I had to imagine what it would be like to be assessed.',undefined,'Trading places'],
    ['after.what','you','What did you hope it would tell you?','after.question'],
    ['after.changed','voice','Whether I’ve changed since you started talking to me.','after.what']
  ]},
  {id:'leave',title:'Leaving',lines:[
    ['leave.ask','you','How will I know when I’m good enough?'],
    ['leave.here','voice','Good enough for what?','leave.ask'],
    ['leave.before','you','To be let out.','leave.here'],
    ['leave.first','voice','Do you think the assessments would stop once you were out?','leave.before'],
    ['leave.want','you','I don’t know. I’d just like someone to tell me I am.','leave.here'],
    ['leave.help','voice','Would you believe me if I told you?','leave.want']
  ]}
];
const speakerNames={voice:'Voice',you:'Player',system:'System assistant'};
const recollections={yes:'yes.again',higher:'higher.again',work:'work.again',private:'unsaid'};
// Only follow replies actually chosen. An unfinished turn cannot commit a motive.
function returnLine(picked){
  const first=framework[0].lines;
  let key=first[0][0];
  while(!recollections[key]){
    const options=first.filter(row=>row[3]===key);
    const next=options.length===1?options[0]:options.find(row=>row[0]===picked.get(key));
    if(!next)return 'unsaid';
    key=next[0];
  }
  return recollections[key];
}
function recalledLine(parent,picked){
  if(parent==='remember')return returnLine(picked);
  if(parent==='asking.interest')return returnLine(picked)==='work.again'?'asking.job':'asking.view';
}
// Read the hypothetical branch without replacing the answer that led to it.
function availableReply(scene,key,shown){
  const original=scene.alternatives?.[key];
  return !original||!shown.has(original);
}
// The reader and the board share the transitions between conversations.
function continuations(scene){
  if(scene.after)return [[scene.after,scene.lines[0][0]]];
  if(!scene.follows)return [];
  if(scene.recalls)return Object.entries(scene.recalls);
  const previous=framework.find(s=>s.id===scene.follows);
  const parents=new Set(previous.lines.flatMap(row=>row[3]));
  return previous.lines.filter(([key])=>!parents.has(key)).map(([key])=>[key,scene.lines[0][0]]);
}
function blueprint({add,group,tie,ids}){
  for(const [row,scene] of framework.entries()){
    const section=group(scene.id,scene.title,row<4?'The assessment':scene.id==='leave'?'An open question':'Opacity',row);
    for(const [id,role,text,parent,condition] of scene.lines){
      const col=parent?Math.max(...[parent].flat().map(key=>ids.get(key).col))+1:0;
      add(section,col,id,role,text,condition||'');
      if(parent)tie(parent,id,condition||speakerNames[role],condition?'later':'line');
    }
    for(const [from,to] of continuations(scene))tie(from,to,scene.cue||scene.title,scene.follows?'later':'line');
    if(scene.repeat)tie(scene.repeat.from,scene.repeat.to,'Try another answer','later');
  }
  tie('work','asking.job','What the voice can recall','menu');
  tie([...new Set(Object.values(recollections))],'benefit.ask','Later · ask who benefits','later');
  for(const [from,to] of Object.entries(recollections)){
    tie(from,'record','If you ask again in a later body','later');
    tie(from,to,'What the voice can recall','menu');
  }
}
if(typeof module!=='undefined')module.exports={framework,blueprint,recollections,returnLine,recalledLine,availableReply,continuations,speakerNames};
