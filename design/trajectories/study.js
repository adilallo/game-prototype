'use strict';
const $=id=>document.getElementById(id);
const bodies=['Body 1','Body 2','Body 5','Body 6'];
const names={contact:'First contact',mask:'Mask',ghost:'Ghost',glitch:'Glitch',occult:'Occult'};
const colors=['#f6d7a6','#ffc47b','#92e5d4','#dcc3ff','#ffb799'];
const paths=[
 'M3 12C3 .5 21 .5 21 12Q12 17 3 12M7 15Q9 18 6 21M12 16V22M17 15Q15 18 18 21',
 'M2 12Q12 -1 22 12Q12 25 2 12ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8',
 'M2 8Q7 3 12 8T22 8M2 13Q7 8 12 13T22 13M2 18Q7 13 12 18T22 18',
 'M6 2V10L2 14H12V22M13 2V9H22L18 13V22',
 'M9 6A6 6 0 1 0 9 18A6 6 0 1 0 9 6M15 6A6 6 0 1 0 15 18A6 6 0 1 0 15 6'
];
const keys=Object.keys(studies);
const audio=canalSound();
const render=makeFilm(document.querySelector('canvas'));
const still=document.createElement('canvas');still.width=336;still.height=168;
const poster=makeFilm(still);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const duration=8;
let track,index,scene,playing,phase,pos,clock=0,waitFor=0;
const saved={},places={};
const answers=()=>saved[track];
const resolve=v=>Array.isArray(v)?v[answers()[index]??0]:v;
const prior=v=>Array.isArray(v)?v[answers()[index-1]??0]:v;
const button=(txt,cls,fn)=>{
 const b=document.createElement('button');b.className=cls;b.textContent=txt;b.onclick=fn;return b;
};
function navigate(k,i=0){
 const h='#'+k+'/'+(i+1);
 if(h===location.hash)load();else location.hash=h;
}
function load(){
 const [k,number]=location.hash.slice(1).split('/');
 track=keys.includes(k)?k:'contact';
 index=Math.max(0,Math.min(studies[track].length-1,parseInt(number,10)-1||0));
 places[track]=index;
 scene=studies[track][index];
 const a=saved[track]??=[];
 while(a.length<index)a.push(0);
 document.documentElement.style.setProperty('--gold',colors[keys.indexOf(track)]);
 document.title=names[track]+' · '+scene.title+' — Two voices';
 $('tracks').replaceChildren(...keys.map((k,i)=>{
   const b=button('',track===k?'selected':'',()=>navigate(k,places[k]));
   b.innerHTML='<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5" fill="none"><path d="'+paths[i]+'"/></svg>'+names[k];
   if(track===k)b.setAttribute('aria-current','page');return b
 }));
 $('striptitle').textContent=track==='contact'?'Choose a trajectory':names[track]+'  /  Four visits';
 $('strip').replaceChildren(...(track==='contact'?keys.slice(1):studies[track]).map((entry,i)=>{
    const home=track==='contact',k=home?entry:track,j=home?0:i;
    const b=button('','shot'+(!home&&j===index?' here':''),()=>navigate(k,j));
    poster(k,j,saved[k]||[],[.36,.72,.44,.64][i],2);
    const img=new Image();img.src=still.toDataURL('image/jpeg',.89);img.alt='';
    const span=document.createElement('span');
    span.innerHTML='<small>'+(home?names[k]:bodies[j]+(j===3?' · Boon':''))+'</small>'+studies[k][j].title;
    b.append(img,span);return b;
 }));
 $('reset').textContent=track==='contact'?'Replay opening ↺':'Restart '+names[track]+' ↺';
 $('place').textContent=(track==='contact'?'Opening':bodies[index])+'  /  '+scene.place;
 $('name').textContent=scene.title;
 document.querySelector('canvas').setAttribute('aria-label',scene.title+'. '+prior(scene.setup));
 start();
 if(window.scrollY>60)window.scrollTo(0,0)
}
function start(){
 pos=0;clock=0;phase='ready';playing=!reduce.matches;
 const p=$('panel');p.replaceChildren();
 const text=document.createElement('p');text.textContent=prior(scene.setup);p.append(text);
 const ask=button(scene.ask,'ask',()=>{
   const a=document.createElement('p');a.className='reply';a.textContent='“'+scene.answer+'”';
   audio.question?.(track);ask.after(a);ask.disabled=true;ask.style.opacity=1;
 });
 p.append(ask);
 scene.actions.forEach((txt,i)=>p.append(button(txt,i?'action':'primary',()=>choose(i))));
 sync();
}
function choose(i){
 // The full cause and response should stay in view on narrow screens.
 if($('stage').getBoundingClientRect().top<0)$('stage').scrollIntoView({block:'start'});
 const arr=answers();
 if(arr[index]!==i)arr.splice(index,arr.length-index,i);
 playShot(!reduce.matches);
}
function playShot(auto){
 audio.quiet();
 pos=0;playing=auto;phase='shot';during();sync();
}
function during(){
 $('panel').replaceChildren();
 const p=document.createElement('p');p.textContent=prior(scene.setup);
 const q=document.createElement('p');q.className='caption';q.textContent=resolve(scene.actions);
 $('panel').append(p,q,button('Back to the choice','link',start));
}
function end(){
 phase='done';pos=1;playing=false;
 const p=$('panel');p.replaceChildren();
 const line=document.createElement('p');line.textContent=scene.note;p.append(line);
 const seen=document.createElement('p');seen.className='caption';seen.textContent=resolve(scene.before);p.prepend(seen);
 if(scene.reflect){
   const extra=document.createElement('div');p.append(extra);
   for(const [q,a] of scene.reflect){
     const b=button(q,'ask',()=>{
       const text=document.createElement('p');text.className='reply';text.textContent='“'+a+'”';
       audio.question?.(track);b.style.opacity=1;b.disabled=true;extra.replaceChildren(b,text)
     });extra.append(b)
   }
 }
 if(track==='contact'){
   for(const k of keys.slice(1))p.append(button(names[k]+'  ·  '+studies[k][0].title,'action',()=>navigate(k)));
 }else if(index<3){
   p.append(button(index===2?'See the boon in a later body':'Next · '+studies[track][index+1].place,'primary',()=>navigate(track,index+1)));
 }else{
   const next=keys[keys.indexOf(track)+1]||'contact';
   p.append(button('Explore '+names[next],'primary',()=>navigate(next)));
 }
 const links=document.createElement('div');links.className='links';
 links.append(button('Replay shot','link',()=>playShot(true)),button(scene.actions.length===2?'Try another choice':'Back to the choice','link',start));
 p.append(links);sync()
}
function caption(){
 const d=$('subtitles');
 const html=phase==='ready'?(track==='contact'?'<b>Unrecognized voice</b>“Can you still see your body?”':''):
   pos<.29?'<b>You</b>'+resolve(scene.actions):pos<.73?'&nbsp;':
   '<b>'+scene.source+'</b>“'+resolve(scene.reply)+'”';
 if(d.innerHTML!==html)d.innerHTML=html;
}
function sync(){
 $('play').textContent=playing?'Ⅱ':'▶';
 $('play').setAttribute('aria-label',playing?'Pause motion':'Play');
 for(const id of ['seek','replay','skip'])$(id).disabled=phase==='ready';
 $('skip').disabled=phase!=='shot';
 $('seek').value=Math.round(pos*1000);
 $('clock').textContent='0:0'+Math.floor(pos*duration)+' / 0:08';
 audio.update(track,index,phase,pos,answers());
 caption();render(track,index,answers(),pos,clock)
}
$('seek').oninput=()=>{
 const target=Number($('seek').value)/1000;
 if(target>=1)return end();
 if(phase==='done')during();
 phase='shot';pos=target;playing=false;sync()
};
$('skip').onclick=end;
$('replay').onclick=()=>playShot(true);
$('play').onclick=()=>{
 if(phase==='done')return playShot(true);
 playing=!playing;if(!playing)audio.quiet();sync()
};
$('reset').onclick=()=>{saved[track]=[];navigate(track)};
$('info').onclick=()=>{waitFor=playing;playing=false;sync();$('guide').showModal()};
$('guide').onclose=()=>{playing=waitFor;sync()};
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>$('guide').close());
addEventListener('hashchange',load);
addEventListener('keydown',e=>{
 if(e.target===document.body&&e.code==='Space'&&!$('guide').open){e.preventDefault();$('play').click()}
});
let last=0;
function loop(ts){
 if(ts-last>30){
   const dt=Math.min(.12,(ts-last)/1000);last=ts;
   if(playing&&!document.hidden){
     clock+=dt;
     if(phase==='shot')pos+=dt/duration;
     if(pos>=1)end();else sync()
   }
 }
 requestAnimationFrame(loop)
}
load();requestAnimationFrame(loop);
