// One short breath with two pitches. Keep its timing identical across
// locations. Only direction, resonance and reflections change.
function canalSound(){
 const button=document.getElementById('sound');
 const Audio=window.AudioContext||window.webkitAudioContext;
 let context,bus,enabled=false,slot='';
 if(!Audio){button.hidden=true;return {update(){},quiet(){}}}
 function quiet(){
   if(!bus)return;
   const now=context.currentTime;
   bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(0,now,.012);
   const old=bus;setTimeout(()=>old.disconnect(),160);bus=null;
 }
 function cue(id,side){
   if(!enabled)return;
   quiet();
   const a=context,now=a.currentTime;
   bus=a.createGain();bus.gain.value=.27;bus.connect(a.destination);
   const [freq,trail]=({contact:[960,.21],mask:[1780,.09],ghost:[560,.17],glitch:[1180,.29],occult:[360,.12],system:[1800,.02]})[id];
   const filter=a.createBiquadFilter();filter.type='lowpass';filter.frequency.value=freq;
   const pan=a.createStereoPanner();pan.pan.value=side;
   filter.connect(pan);pan.connect(bus);
   const echo=a.createDelay();echo.delayTime.value=trail;
   const reflected=a.createStereoPanner();reflected.pan.value=-side*.73;
   const tail=a.createGain();tail.gain.value=id==='system'?0:id==='glitch'?.52:.24;
   filter.connect(echo);echo.connect(reflected);reflected.connect(tail);tail.connect(bus);
   function tone(hz,end,offset,life,level){
     const osc=a.createOscillator(),vol=a.createGain(),at=now+offset;
     osc.frequency.setValueAtTime(hz,at);osc.frequency.exponentialRampToValueAtTime(end,at+life*.57);
     vol.gain.setValueAtTime(0,at);vol.gain.linearRampToValueAtTime(level,at+life*.14);
     vol.gain.exponentialRampToValueAtTime(.0001,at+life);
     osc.connect(vol);vol.connect(filter);osc.start(at);osc.stop(at+life+.02);
   }
   if(id==='system'){tone(660,660,0,.23,.36);return}
   for(const [k,v] of [[1,.43],[2,.22],[3.01,.16],[5.02,.08],[7,.05]]){
     tone(198*k,224*k,0,.96,v);
     tone(165*k,148*k,.53,1.4,v*.84)
   }
 }
 function update(id,i,stage,n,history){
   const stamp=id+i+stage+(stage==='shot'&&n>=.73?'answer':'');
   if(stamp===slot)return;
   slot=stamp;
   if(stage==='ready'){quiet();if(id==='contact')cue(id,0)}
   if(stage!=='shot'||n<.73)return;
   if(i===3&&id!=='ghost')cue('system',0);
   else cue(id,({contact:.68,mask:i===2? .65:-.25,ghost:-.8,glitch:i===1?-.8:.8,occult:history[0] ? .37 : -.37})[id]);
 }
 button.onclick=async()=>{
   enabled=!enabled;
   button.setAttribute('aria-pressed',String(enabled));
   button.textContent='Sound '+(enabled?'on':'off');
   if(enabled){
     context??=new Audio();
     await context.resume();
     cue('contact',0)
   }else quiet()
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)quiet()});
 return {quiet,update,question:(id)=>cue(id,id==='ghost'?-.76:id==='glitch'?.73:0)}
}
