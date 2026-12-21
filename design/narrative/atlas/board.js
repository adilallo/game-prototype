(()=>{
'use strict';
const params=new URLSearchParams(location.search);
const compare=params.get('compare')==='3d';
const connected=!compare&&params.get('view')==='connected';
const G=narrativeGraph(connected?connectedBlueprint:blueprint,compare?mapJourney:null);
const $=id=>document.getElementById(id),map=$('map'),ctx=map.getContext('2d'),mini=$('mini'),detail=$('detail');
const groups=new Map(G.groups.map(g=>[g.id,g]));
const palette={
  voice:['#754ca1','#f5efff','#cfbde5'],you:['#2d6397','#f2f8ff','#b6cee4'],
  system:['#147665','#ebf7f0','#accfc3'],road:['#996018','#fff7e6','#e3cda0'],
  note:['#995462','#fff1f2','#dfbec5'],boon:['#aa481f','#fff0e7','#e3b699'],
  body:['#4c655c','#eff6f2','#bed1c8'],action:['#94520d','#fff8e9','#e3cda0'],
  rule:['#52625e','#f1f4f1','#c5d2ce']
};
const W=266,GAP=68,STEP=W+GAP,FONT='18px Georgia,serif',sans=' -apple-system,BlinkMacSystemFont,Arial,sans-serif';
let width,height,dpr,scale=1,x=0,y=0,all=false,selected=null,hover=null,local=null,active=null,painted=[],pending=0;
const history=[],mobile=()=>innerWidth<=620,compact=()=>innerWidth<=920;
const label=n=>n.boon?'Boon · '+n.boon:G.roles[n.role];
const escape=s=>s.replace(/[&<>"]/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[v]));
const norm=s=>s.toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g,' ');
const primary=e=>e.kind!=='menu';
const degree=n=>n.outgoing.filter(primary).length;
function wrap(text){
  ctx.font=FONT;
  const result=[];let line='';
  for(let word of text.split(/\s+/)){
    if(line&&ctx.measureText(line+' '+word).width>W-36){result.push(line);line=''}
    while(ctx.measureText(word).width>W-36){
      let i=1;while(ctx.measureText(word.slice(0,i+1)).width<=W-36)i++;
      result.push(word.slice(0,i));word=word.slice(i);
    }
    line+=line?' '+word:word;
  }
  return [...result,line];
}
// Layout is stable regardless of pan, zoom, search or which path is selected.
// Parallel columns share row heights for question / response pairs.
function arrange(g,cols){
  const left=38,top=106;
  const gap=g.id==='first'?18:27;
  const sizes=cols.map(ns=>ns.map(n=>n.h));
  for(let j=0;j+1<cols.length;j++){
    const a=cols[j],b=cols[j+1];
    if(a.length===b.length&&a.every((n,i)=>n.outgoing.some(e=>e.b===b[i]))){
      sizes[j]=sizes[j+1]=sizes[j].map((s,i)=>Math.max(s,sizes[j+1][i]));
    }
  }
  const sum=arr=>arr.reduce((a,b)=>a+b+gap,0)-gap;
  const max=Math.max(...sizes.map(sum));
  g.w=left*2+cols.length*STEP-GAP;g.h=max+top+54;
  cols.forEach((ns,i)=>{
    let yy=top+(max-sum(sizes[i]))/2;
    ns.forEach((n,j)=>{
      n.x=left+i*STEP;n.y=yy+(sizes[i][j]-n.h)/2;
      yy+=sizes[i][j]+gap;
    });
  });
}
const world={x:0,y:0,w:0,h:0};
const bandOf=g=>g.part!=='3D prototype'?0:g.row<14?1:2;
const bands=[];
function layout(){
  world.h=world.w=bands.length=0;
  for(const n of G.nodes){
    n.source??=n.text;
    const value=drafts.get(n.source);
    if(n.lines&&n.text===value)continue;
    n.text=value;
    n.lines=value.split('\n').flatMap(wrap);n.w=W;n.h=55+24*n.lines.length;
    n.search=norm([n.text,n.source,label(n),...n.uses.flatMap(u=>[u.id,u.tag,groups.get(u.section).title,groups.get(u.section).part])].join(' '));
  }
  for(const [i,g] of G.groups.entries()){
    g.index=i+1;
    const cols=[];
    for(const n of g.nodes){
      const j=n.col;
      (cols[j]??=[]).push(n);
    }
    arrange(g,cols.filter(Boolean));
  }
  const headings=['Two voices'];
  if(compare)headings.push('3D · System & notes','3D · Voice & road');
  for(const [index,title] of headings.entries()){
    const band={x:world.w,y:0,title,w:0,h:0};bands.push(band);
    const bandGroups=G.groups.filter(g=>bandOf(g)===index);
    const rows=[...new Set(bandGroups.map(g=>g.row))].sort((a,b)=>a-b);
    for(const row of rows){
      const blocks=bandGroups.filter(g=>g.row===row);
      let left=0;

      const height=Math.max(...blocks.map(g=>g.h));
      for(const [i,g] of blocks.entries()){
        g.x=band.x+left;g.y=band.h;
        for(const n of g.nodes){n.x+=g.x;n.y+=g.y}
        left+=g.w+150;
      }
      band.w=Math.max(band.w,left-150);
      band.h+=height+(index===0?410:186);
    }
    world.w+=band.w+1100;world.h=Math.max(world.h,band.h-(index===0?410:186));
  }
  world.w-=1100;
}
layout();
const overviewLinks=new Map();
for(const e of G.edges){
  const a=groups.get(e.a.section),b=groups.get(e.b.section);
  if(a===b||e.kind==='menu')continue;
  const id=a.id+'|'+b.id;
  if(!overviewLinks.has(id))overviewLinks.set(id,{a,b});
}
function connections(){
  ctx.strokeStyle='#57817765';ctx.lineWidth=.9/scale;
  ctx.beginPath();
  for(const {a,b} of overviewLinks.values()){
    const x1=a.x+a.w/2,y1=mid(a),x2=b.x+b.w/2,y2=mid(b);
    ctx.moveTo(x1,y1);ctx.bezierCurveTo(x1,(y1+y2)/2,x2,(y1+y2)/2,x2,y2);
  }
  ctx.stroke();
}
const mid=n=>n.y+n.h/2;
function neighbourhood(n){
  const links=[...n.incoming,...n.outgoing];
  const showMenu=all||n.role==='rule'||!links.some(primary);
  const positions=new Map(),around=new Set(links.filter(e=>showMenu||primary(e)));
  const cols=[[],[],[]];
  const place=(src,col)=>{
    if(positions.has(src))return;
    const copy={...src,original:src};positions.set(src,copy);cols[col].push(copy);
  };
  place(n,1);
  for(const e of n.incoming)if(around.has(e))place(e.a,0);
  for(const e of n.outgoing)if(around.has(e))place(e.b,2);
  const g={id:'near',x:0,y:0,title:'Connected lines',part:'Selected passage',nodes:[...positions.values()]};
  arrange(g,cols);
  g.edges=[...around].map(e=>({...e,a:positions.get(e.a),b:positions.get(e.b)}));
  return g;
}
function available(){
  const show=!detail.hidden;
  return {w:width-(show&&!mobile()?detail.offsetWidth:0),h:height-(show&&mobile()?detail.offsetHeight:0)};
}
function remember(){
  history.push({x,y,scale,selected,local,active});
  if(history.length>100)history.shift();
}
function move(cx,cy,z){
  const box=available();
  scale=Math.min(2.2,Math.max(.008,z));x=box.w/2-cx*scale;y=box.h/2-cy*scale;
  hover=null;draw();
}
function zoom(factor,px=available().w/2,py=available().h/2){
  const z=Math.min(2.5,Math.max(.008,scale*factor));
  x=px-(px-x)*z/scale;y=py-(py-y)*z/scale;scale=z;draw();
}
function fit(g){
  const {w,h}=available();
  move(g.x+g.w/2,g.y+g.h/2,Math.max(.04,Math.min((w-50)/g.w,(h-150)/g.h,1.15)));
}
function clear(){
  detail.hidden=true;selected=null;local=null;hover=null;
  if(compact())$('index').hidden=true;
}
function go(g,save=true){
  if(save)remember();
  clear();resize();active=g;
  if(g===world){
    const z=Math.max(.008,Math.min((width-60)/g.w,(height-208)/g.h));
    move(g.w/2,g.h/2,z);
  }
  else if(g.part!=='3D prototype'&&width<760){
    const n=g.nodes[0];
    move(n.x+W/2,mid(n),Math.min(1,(width-65)/W));
  }else if(g.part!=='3D prototype'){
    fit(g);
  }else if(Math.min((width-50)/g.w,(height-150)/g.h)<.67){
    // A wide cluster can span twelve columns. Enter at reading size.
    const z=mobile() ? .98 : Math.min(1,Math.max(.78,(width-54)/(STEP*4)));
    const X=Math.min(g.w/2,(width-36)/(2*z));
    const Y=g.h*z<height-164?g.h/2:Math.min(g.h/2,(height-150)/(2*z));
    move(g.x+X,g.y+Y,z);
  }else fit(g);
  draw();
}
function focus(n,isolated=false,save=true){
  if(save)remember();
  if(compact())$('index').hidden=true;
  selected=n;active=groups.get(n.section);
  local=isolated?neighbourhood(n):null;
  panel();resize();
  if(local)fit(local);
  else move(n.x+W/2,mid(n),mobile()?1:Math.min(1.04,Math.max(.70,(available().w-42)/(STEP*2+W))));
  draw();
}
function resize(){
  const w=map.clientWidth,h=map.clientHeight;
  if(width){x+=(w-width)/2;y+=(h-height)/2}
  width=w;height=h;dpr=Math.min(2,devicePixelRatio||1);
  map.width=width*dpr;map.height=height*dpr;
  if(!mini.hidden){mini.width=mini.clientWidth*dpr;mini.height=mini.clientHeight*dpr}
  draw();
}
function draw(){if(!pending)pending=requestAnimationFrame(paint)}
function box(c,X,Y,w,h,r,bg,stroke,line=1){
  c.beginPath();c.roundRect(X,Y,w,h,r);c.fillStyle=bg;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function dot(X,Y,r,fill){
  ctx.beginPath();ctx.arc(X,Y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
}
function text(s,X,Y,font,color,max){
  ctx.fillStyle=color;ctx.font=font;
  if(max)ctx.fillText(s,X,Y,max);else ctx.fillText(s,X,Y);
}
function visible(n){return (n.x+n.w)*scale+x>=-24&&n.x*scale+x<width+24&&(n.y+n.h)*scale+y>=-24&&n.y*scale+y<height+24}
function frame(g){
  const tiny=scale<.14;
  const color=g.part==='3D prototype'?'#745e9d':'#18675a';
  box(ctx,g.x,g.y,g.w,g.h,21,tiny?'#ffffffeb':'#ffffff85','#bdcfc7',Math.max(1,1/scale));
  if(!tiny){
    const title=g.part.toUpperCase()+'   /   '+g.nodes.length+' LINES';
    text(title,g.x+37,g.y+35,'600 13px ui-monospace,monospace',color);
    text(g.title,g.x+36,g.y+72,'32px Georgia,serif','#1d3534');
  }
}
function card(n,hot,near){
  const original=n.original||n;
  const active=original===hot;
  const [ink,bg,border]=palette[n.role];
  const focus=near.has(original);
  const xx=n.x,yy=n.y;
  if(scale<.21&&!active){
    box(ctx,xx,yy,W,n.h,10,scale<.1?ink+'8c':border);return;
  }
  box(ctx,xx,yy+3,W,n.h,13,'#143a3210');
  box(ctx,xx,yy,W,n.h,13,bg,(active||focus)?ink:border,active?3:focus?2:1.4);

  dot(xx+22,yy+23,4.6,ink);
  text(label(n).toUpperCase(),xx+34,yy+27,'bold 12px'+sans,ink);
  const tag=n.uses[0].tag;
  const mark=n.text!==n.source?'Edited':tag&&tag.length<=18&&n.role!=='system'?tag:imported(n)&&degree(n)?degree(n)+' →':'';
  if(mark){
    ctx.textAlign='right';text(mark,xx+W-16,yy+27,'500 12px'+sans,ink,98);ctx.textAlign='left';
  }
  for(const [i,line] of n.lines.entries())text(line,xx+17,yy+54+24*i,FONT,'#1e3033');
  if(n.incoming.length)dot(xx,mid(n),3.5,ink);
  if(n.outgoing.length)dot(xx+W,mid(n),3.5,ink);
}
function wire(e,bright){
  const {a,b}=e,across=a.section!==b.section&&!local;
  let ax=a.x+W,ay=mid(a),bx=b.x,by=mid(b);
  const gap=bx-ax;
  if((Math.max(ax,bx)+100)*scale+x<0||(Math.min(ax,bx)-100)*scale+x>width||
     (Math.max(ay,by)+150)*scale+y<0||(Math.min(ay,by)-150)*scale+y>height)return;
  const color=bright?'#0c6559':across?'#71958e':'#77928d';
  ctx.strokeStyle=color;ctx.fillStyle=color;
  ctx.lineWidth=(bright?2.5:across?1:1.65)/Math.max(.24,scale);
  ctx.globalAlpha=bright ? 1 : across ? .18 : .83;
  ctx.setLineDash(e.kind==='line'?[]:[6,5]);
  ctx.beginPath();ctx.moveTo(ax,ay);
  if(gap>0){
    const d=Math.min(180,gap*.54);
    ctx.bezierCurveTo(ax+d,ay,bx-d,by,bx,by);
  }else{
    const off=ay>by?-1:1;
    // Keep a replay link below the entire conversation, clear of the replies.
    const frame=groups.get(a.section);
    const bend=across?(ay+by)/2:!local&&e.kind==='later'&&bx<a.x
      ?frame.y+frame.h-25:ay+off*(a.h/2+13);
    ctx.bezierCurveTo(ax+46,ay,ax+46,bend,ax+16,bend);
    ctx.lineTo(bx-16,bend);ctx.bezierCurveTo(bx-48,bend,bx-48,by,bx,by);
  }
  ctx.stroke();ctx.setLineDash([]);
  if(scale>.22){
    ctx.beginPath();
    ctx.moveTo(bx-2,by);ctx.lineTo(bx-12,by-5);ctx.lineTo(bx-12,by+5);
    ctx.fill();
  }
  ctx.globalAlpha=1;
}
function paint(){
  pending=0;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.fillStyle='#f2f5f1';ctx.fillRect(0,0,width,height);
  let step=23*scale;
  while(step<16)step*=2;
  for(let i=x%step;i<width;i+=step)for(let j=y%step;j<height;j+=step)dot(i,j,.86,'#c9d3cd');
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
  const blocks=(local?[local]:G.groups).filter(visible);
  if(scale<.14&&!local&&!all)connections();
  blocks.forEach(frame);
  const hot=hover||selected,near=new Set(),lit=[];
  const edges=local?local.edges:G.edges;
  for(const e of edges){
    const a=e.a.original||e.a,b=e.b.original||e.b;
    if(hot&&(a===hot||b===hot)){
      near.add(a);near.add(b);
      if(local||all||e.kind!=='menu')lit.push(e);
    }else if(local||all||e.a.section===e.b.section&&primary(e))wire(e,false);
  }
  for(const e of lit)wire(e,true);
  painted=blocks.flatMap(g=>g.nodes).filter(visible);
  for(const n of painted)card(n,hot,near);
  ctx.restore();

  if(scale<.075&&!local){
    for(const b of bands){
      text(b.title, b.x*scale+x,y-10,'600 15px'+sans,'#324c46',b.w*scale);
    }
  }
  if(scale<.22){
    for(const g of blocks){
      const w=g.w*scale,h=g.h*scale,c=g.x*scale+x,d=g.y*scale+y;
      if(w<28||h<13)continue;
      const title=g.title.split(' · '),short=title.length>1&&w<125;
      const tag=short?(g.id.startsWith('visit')?title[0]:title.at(-1)):g.title;
      const size=Math.max(8,Math.min(13,w/(tag.length*.53),h/2.2));
      box(ctx,c+1,d+1,w-2,size+4,3,'#fdfefd');
      text(tag,c+4,d+size+1,'600 '+size+'px'+sans,'#243a37',w-8);
    }
  }
  $('percent').textContent=(scale<.05?(scale*100).toFixed(1):Math.round(scale*100))+'%';
  $('back').disabled=!history.length;
  $('wires').hidden=false;
  $('exit').hidden=!local;$('mini').hidden=!compare||!!local||!detail.hidden;
  $('hint').hidden=!detail.hidden;
  if(!local)drawMini();
  const current=local?active:blocks.find(g=>contains(g,(available().w/2-x)/scale,(available().h/2-y)/scale));
  for(const el of document.querySelectorAll('#list [data-id]'))el.classList.toggle('active',el.dataset.id===selected?.id);
  for(const el of document.querySelectorAll('#list [data-group]')){
    const here=el.dataset.group===current?.id;
    const entering=here&&!el.classList.contains('active');
    el.classList.toggle('active',here);
    if(here&&el.parentElement.tagName==='DETAILS'&&selected)el.parentElement.open=true;
    if(entering&&!$('index').hidden)el.scrollIntoView({block:'nearest'});
  }
}
function contains(n,px,py){return px>=n.x&&px<=n.x+n.w&&py>=n.y&&py<=n.y+n.h}
function drawMini(){
  if(mini.hidden)return;
  const c=mini.getContext('2d'),w=mini.clientWidth,h=mini.clientHeight;
  if(mini.width!==w*dpr||mini.height!==h*dpr){mini.width=w*dpr;mini.height=h*dpr}
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);
  const sx=(w-16)/world.w,sy=(h-16)/world.h;
  for(const g of G.groups){
    c.fillStyle=g.part==='3D prototype'?'#c3bbd9':'#9dbfb5';
    c.fillRect(8+g.x*sx,8+g.y*sy,Math.max(2,g.w*sx-1),Math.max(2,g.h*sy-1));
  }
  box(c,8-x*sx/scale,8-y*sy/scale,Math.max(6,width*sx/scale),Math.max(5,height*sy/scale),1,'#3e8d7433','#145b52',1.5);
}
const editor=$('editor'),writing=$('writing'),revisions=$('revisions');
const imported=n=>groups.get(n.section).part==='3D prototype';
function readingLink(n){
  if(imported(n))return '<a target="_blank" rel="noopener" href="../read.html?compare=3d#'+encodeURIComponent(n.id)+'">Read branch ↗</a>';
  if(connected)return '<a target="_blank" rel="noopener" href="../connected.html#preview/'+encodeURIComponent(n.id)+'">Preview in play ↗</a>';
  return '<a target="_blank" rel="noopener" href="../#'+encodeURIComponent(n.id)+'">Read in context ↗</a>';
}
function edit(n){
  const before=n.text;
  $('editorSection').textContent=label(n)+' · '+groups.get(n.section).title;
  $('scope').textContent=(otherView.has(n.source)?'This line is shared by both dialogue maps. ':n.uses.length>1?'All '+n.uses.length+' uses share this text. ':'')+
    (imported(n)?'3D snapshot only. Edits appear on this map and in Read branch. The 3D build stays unchanged.':
      'Saved in this browser. The reading view updates with your edits.');
  $('original').open=false;
  $('original').querySelector('p').textContent=n.source;
  $('restore').onclick=()=>{writing.value=n.source;writing.focus()};
  $('saveError').textContent=drafts.error;
  writing.value=before;
  $('save').onclick=()=>{
    try{drafts.save(n.source,before,writing.value)}
    catch(err){$('saveError').textContent=err.message;return}
    editor.close();
    updateBoard();
  };
  editor.showModal();
  writing.focus();
}
$('cancel').onclick=()=>editor.close();
writing.onkeydown=e=>{
  if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();$('save').click()}
};
let combined;
function comparisonGraph(){
  return compare?G:(combined??=narrativeGraph(blueprint,mapJourney));
}
function editList(){
  const lines=$('editedLines');
  lines.replaceChildren();
  $('export').disabled=!drafts.edits.size;
  $('editHelp').textContent=drafts.error||(drafts.edits.size?
    'Saved in this browser. Download a copy before clearing site data. Select a line to find it on the board.':
    'Double-click a card or select Edit text to start a draft. Your edits will appear here.');
  for(const [source,text] of drafts.edits){
    const n=bySource.get(source);
    const other=otherView.get(source);
    const reference=!n&&!other&&!compare&&comparisonGraph().nodes.find(item=>item.text===source);
    const b=document.createElement('button'),tag=document.createElement('small');
    tag.textContent=n?label(n)+' · '+groups.get(n.section).title:other?(connected?'Individual exchanges ↗':'Connected conversation ↗'):reference?'3D snapshot ↗':'Retired line · Included in download';
    b.disabled=!n&&!other&&!reference;b.append(tag,text);lines.append(b);
    b.onclick=()=>{
      revisions.close();
      if(n)focus(n,true);
      else if(other)location.href=(connected?'./':'?view=connected')+'#focus/'+encodeURIComponent(other.id);
      else location.href='?compare=3d#focus/'+encodeURIComponent(reference.id);
    };
  }
}
const bySource=new Map(G.nodes.map(n=>[n.source,n]));
const otherView=new Map(narrativeGraph(connected?blueprint:connectedBlueprint).nodes.map(n=>[n.text,n]));
$('edits').onclick=()=>{editList();revisions.showModal()};
$('export').onclick=()=>{
  const lines=Array.from(drafts.edits,([source,text])=>({id:bySource.get(source)?.id??otherView.get(source)?.id??comparisonGraph().nodes.find(n=>n.text===source)?.id,source,text}));
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([JSON.stringify(lines,null,2)],{type:'application/json'}));
  link.download='two-voices-edits.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),10000);
};
function countEdits(){
  $('edits').textContent='Edits · '+drafts.edits.size;
}
function updateBoard(){
  layout();countEdits();
  if(selected)focus(selected,!!local,false);
  else draw();
  if(!results.hidden)lookup();
  if(revisions.open)editList();
}
countEdits();
drafts.watch(updateBoard);
function panel(){
  const n=selected;
  detail.hidden=!n;
  if(!n)return;
  const list=(title,edges,key)=>!edges.length?'':'<div class="label">'+title+' · '+edges.length+'</div>'+edges.map(e=>{
    const target=e[key];
    return '<button class="jump" style="--c:'+palette[target.role][0]+'" data-id="'+escape(target.id)+'"><small>'+label(target)+' · '+escape(e.conditions.join(' / '))+'</small>'+escape(target.text)+'</button>';
  }).join('');
  const menu=[...n.incoming,...n.outgoing].filter(e=>!primary(e));
  detail.innerHTML='<div class="bar"><b style="color:'+palette[n.role][0]+'">'+label(n)+'</b><button id="close" class="close" aria-label="Close details">×</button></div>'+
    ('<small>'+escape(groups.get(n.section).title)+'</small>')+'<h2>'+escape(n.text)+'</h2>'+
    '<div class="editRow"><button id="edit" class="save">Edit text</button>'+readingLink(n)+'</div>'+
    (imported(n)?'<small>3D snapshot · Reading only</small>':'')+
    '<div class="commands"><button id="isolate">'+(local?'Locate on board':'Isolate')+'</button><button id="link">Copy link</button><button id="copy">Copy text</button></div>'+
    (imported(n)?'<details><summary>Source keys</summary>'+n.uses.map(u=>'<small>'+escape(u.id)+'</small>').join('')+'</details>':'')+
    list('What follows',n.outgoing.filter(primary),'b')+list('What came before',n.incoming.filter(primary),'a')+
    (menu.length?'<details><summary>Other connections · '+menu.length+'</summary>'+list('Outgoing',n.outgoing.filter(e=>!primary(e)),'b')+list('Incoming',n.incoming.filter(e=>!primary(e)),'a')+'</details>':'');
  detail.scrollTop=0;
  $('edit').onclick=()=>edit(n);
  detail.querySelector('h2').ondblclick=()=>edit(n);
  $('close').onclick=close;
  $('isolate').onclick=()=>focus(n,!local);
  for(const id of ['copy','link'])$(id).onclick=async()=>{
    const button=$(id),before=button.textContent;
    const fragment=(local?'focus/':'')+encodeURIComponent(n.id);
    const value=id==='link'?location.href.split('#')[0]+'#'+fragment:n.text;
    try{await navigator.clipboard.writeText(value);button.textContent='Copied';setTimeout(()=>button.textContent=before,1100)}
    catch{const input=document.createElement('textarea');input.value=value;button.after(input);input.select()}
  };
}
function close(){
  const n=selected,wasLocal=local;
  clear();
  if(n)move(n.x+W/2,mid(n),wasLocal?1:Math.max(.58,scale));
  draw();
}
detail.onclick=e=>{

  const el=e.target.closest('[data-id]');
  if(el)focus(G.ids.get(el.dataset.id),local?.id==='near');
};
function index(){
  $('counts').textContent=G.nodes.length.toLocaleString('en')+' lines · '+G.edges.length.toLocaleString('en')+' links';
  const button=g=>'<button data-group="'+g.id+'">'+escape(g.title)+'<span class="num">'+g.nodes.length+'</span></button>';
  const section=(s,gs)=>'<details><summary>'+s+'<span class="num">'+gs.reduce((a,g)=>a+g.nodes.length,0)+'</span></summary>'+gs.map(button).join('')+'</details>';
  const row=(a,b=a)=>G.groups.filter(g=>g.part==='3D prototype'&&g.row>=a&&g.row<=b);
  const part=name=>G.groups.filter(g=>g.part===name).map(button).join('');
  if(connected){
    document.title='Two voices · Connected conversation';
    document.querySelector('.brand b').textContent='Connected';
    $('readView').href='../connected.html';
    $('readView').textContent='Play conversation ↗';
    $('home').textContent='The assessment';
    $('switchView').href='./';
    $('switchView').textContent='← Individual exchanges';
    $('list').innerHTML=[...new Set(G.groups.map(g=>g.part))].map(name=>
      '<div class="label">'+name+'</div>'+part(name)).join('');
  }else $('list').innerHTML='<div class="label">The assessment</div>'+part('The assessment')+
    '<div class="label">Four trajectories</div>'+part('Opacity')+
    '<div class="label">An open question</div>'+part('An open question')+
    '<a class="readAll" href="../">Read all exchanges ↗</a>';
  if(compare)$('list').innerHTML+=
    '<div class="label">3D prototype</div>'+section('Guidance & parts',row(9))+section('System assistant',row(11,12))+section('Voice',row(14,18))+
    section('Names',row(13))+section('Observations',row(19,22))+section('More connections',row(10));
  if(compare){
    $('comparison').href='./';
    $('comparison').textContent='← Current dialogue';
  }
  $('list').onclick=e=>{
    const b=e.target.closest('[data-group]');
    if(b)go(groups.get(b.dataset.group));
  };
  $('key').innerHTML=Object.keys(palette).filter(k=>G.nodes.some(n=>n.role===k)).map(k=>'<span><i class="dot" style="--c:'+palette[k][0]+'"></i>'+G.roles[k]+'</span>').join('');
}
const search=$('search'),results=$('results');
let matches=[];
function lookup(){
  const q=norm(search.value.trim());results.hidden=!q;
  if(!q)return;
  const gs=G.groups.filter(g=>norm(g.title).includes(q));
  const found=G.nodes.filter(n=>n.search.includes(q)).sort((a,b)=>Number(norm(b.text).includes(q))-Number(norm(a.text).includes(q)));
  matches=[...gs,...found];
  results.innerHTML='<small>'+found.length+' matching lines · '+gs.length+' sections</small>';
  let next=0;
  const more=()=>{
    for(const item of matches.slice(next,next+50)){
      const b=document.createElement('button');
      if(item.nodes)b.innerHTML='<small>Section · '+item.part+'</small>'+escape(item.title);
      else{
        const i=norm(item.text).indexOf(q);
        b.innerHTML='<small>'+escape(label(item)+' · '+groups.get(item.section).title)+'</small>'+
          (i<0?escape(item.text):escape(item.text.slice(0,i))+'<mark>'+escape(item.text.slice(i,i+q.length))+'</mark>'+escape(item.text.slice(i+q.length)));
      }
      b.onclick=()=>{
        results.hidden=true;search.blur();map.focus();
        if(item.nodes)go(item);else focus(item);
      };
      results.append(b);
    }
    next+=50;
    if(next<matches.length){
      const b=document.createElement('button');b.textContent='More matches ↓';
      b.onclick=()=>{b.remove();more()};results.append(b);
    }
  };
  more();results.scrollTop=0;
}
search.oninput=search.onfocus=lookup;
search.onkeydown=e=>{
  if(e.key==='Enter')results.querySelector('button')?.click();
  if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus()}
};
results.onkeydown=e=>{
  const next={ArrowDown:e.target.nextElementSibling,ArrowUp:e.target.previousElementSibling}[e.key];
  if(next){e.preventDefault();next.focus()}
};
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('.searchbox'))results.hidden=true;
  if(compact()&&!e.target.closest('#index,#outline'))$('index').hidden=true;
});
$('outline').onclick=()=>{
  $('index').hidden=!$('index').hidden;
  if(!$('index').hidden)$('list').querySelector('.active')?.scrollIntoView({block:'nearest'});
};
$('help').onclick=()=>$('info').showModal();
$('wires').onclick=()=>{all=!all;$('wires').setAttribute('aria-pressed',all);if(local)focus(selected,true,false);draw()};
$('home').onclick=()=>go(groups.get('first'));
$('fit').onclick=()=>go(world);
$('plus').onclick=()=>zoom(1.35);
$('minus').onclick=()=>zoom(1/1.35);
$('percent').onclick=()=>zoom(1/scale);
$('exit').onclick=()=>focus(selected,false);
$('back').onclick=()=>{
  if(!history.length)return;
  const view=history.pop();
  ({x,y,scale,selected,local,active}=view);hover=null;
  if(local)local=neighbourhood(selected);
  panel();draw();
};
window.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Escape'){
    if(!results.hidden){results.hidden=true;search.blur()}
    else if(local)focus(selected,false);
    else if(selected)close();
    else if(compact())$('index').hidden=true;
    return;
  }
  if(e.target===search||e.target.closest('#results,textarea'))return;
  if(e.key==='/'){e.preventDefault();search.focus();search.select()}
  else if(e.key==='+'||e.key==='=')zoom(1.3);
  else if(e.key==='-')zoom(1/1.3);
  else if(e.key==='f')go(world);
  else if(e.key==='Backspace')$('back').click();
  else if(e.key.startsWith('Arrow')){
    e.preventDefault();
    x+=({ArrowLeft:95,ArrowRight:-95}[e.key]||0);y+=({ArrowUp:95,ArrowDown:-95}[e.key]||0);draw();
  }
});
function at(e){
  const r=map.getBoundingClientRect();
  return {px:e.clientX-r.left,py:e.clientY-r.top};
}
function hit({px,py}){

  const X=(px-x)/scale,Y=(py-y)/scale;
  if(scale<.22&&!local)return G.groups.find(g=>contains(g,X,Y));
  const n=painted.find(n=>contains(n,X,Y));
  return n?.original||n;
}
const touches=new Map();
let down,drag,lastClick;
map.onpointerdown=e=>{
  if(e.button>1)return;
  map.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,at(e));drag=touches.size>1;down=at(e);hover=null;
  map.style.cursor='grabbing';
};
function pinch(){
  const [a,b]=touches.values();
  return {px:(a.px+b.px)/2,py:(a.py+b.py)/2,d:Math.hypot(a.px-b.px,a.py-b.py)};
}
map.onpointermove=e=>{
  const p=at(e),a=touches.get(e.pointerId);
  if(!a){
    const n=hit(p);map.style.cursor=n?'pointer':'grab';
    const target=n&&!n.nodes?n:null;
    map.title=n?.nodes?n.title:'';
    if(hover!==target){hover=target;draw()}
    return;
  }
  if(touches.size===2){
    const old=pinch();touches.set(e.pointerId,p);const next=pinch();
    if(old.d>0)zoom(next.d/old.d,old.px,old.py);
    x+=next.px-old.px;y+=next.py-old.py;
  }else{
    if(Math.hypot(down.px-p.px,down.py-p.py)>4)drag=true;
    if(drag){x+=p.px-a.px;y+=p.py-a.py}
    touches.set(e.pointerId,p);
  }
  draw();
};
map.onpointerup=map.onpointercancel=e=>{
  if(!touches.delete(e.pointerId))return;
  if(touches.size)return;
  map.style.cursor='grab';
  if(!drag&&e.type==='pointerup'){
    // A first click recentres the board before the second click lands.
    const n=hit(at(e)),prev=lastClick;
    lastClick=null;
    if(prev&&prev.n===selected&&e.timeStamp-prev.time<425&&Math.hypot(e.clientX-prev.x,e.clientY-prev.y)<6){
      edit(selected);return;
    }
    if(n&&!n.nodes)lastClick={n,x:e.clientX,y:e.clientY,time:e.timeStamp};
    if(n?.nodes)go(n);
    else if(n)focus(n,!!local);
    else if(selected)close();
  }
};
map.onpointerleave=()=>{hover=null;draw()};
map.addEventListener('wheel',e=>{
  e.preventDefault();const {px,py}=at(e);
  if(!e.ctrlKey&&(e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))){
    x-=e.deltaX||e.deltaY;if(!e.shiftKey)y-=e.deltaY;draw();
  }else zoom(Math.exp(-Math.max(-1,Math.min(1,e.deltaY*(e.ctrlKey ? .009 : e.deltaMode ? .04 : .002)))),px,py);
},{passive:false});
function relocate(e){
  move((e.offsetX-8)*world.w/(mini.clientWidth-16),(e.offsetY-8)*world.h/(mini.clientHeight-16),scale);
}
mini.onpointerdown=e=>{remember();mini.setPointerCapture(e.pointerId);relocate(e)};
mini.onpointermove=e=>{if(mini.hasPointerCapture(e.pointerId))relocate(e)};
$('index').hidden=compact();index();resize();
function openFragment(){
  const fragment=location.hash.slice(1);
  let id;
  const path=fragment.match(/^path\/(\d+)\//);
  try{id=decodeURIComponent(path?fragment.slice(path[0].length):fragment.replace(/^focus\//,''))}catch{ /* Ignore malformed fragment. */ }
  const link=G.ids.get(id);
  // Older snapshot links predate the comparison switch.
  if(!compare&&!connected&&id&&id!=='all'&&!link&&comparisonGraph().ids.has(id)){
    location.replace('?compare=3d'+location.hash);return;
  }
  if(link)focus(link,fragment.startsWith('focus/'),false);
  else go(fragment==='all'?world:groups.get(id)||groups.get('first'),false);
}
openFragment();
window.addEventListener('hashchange',openFragment);
new ResizeObserver(resize).observe($('stage'));
})();
