// Hand-drawn layers in a 1200 × 600 frame. A shot is a pure function of
// the visit, earlier decisions, the playhead and a separate idle clock.
function makeFilm(canvas) {
 const W=1200,H=600,PI=Math.PI,TAU=PI*2,{sin,cos,abs}=Math;
 let c=canvas.getContext('2d'), t=0, u=0, key='',act=0,first=0,second=0,choice=0;
 const palettes={
  contact:['#171430','#a74e68','#ffc789','#241832','#ffd477'],
  mask:['#39142d','#dc6444','#ffdb81','#2d1122','#ffbb48'],
  ghost:['#082035','#168688','#d2efbf','#072732','#50f4d0'],
  glitch:['#1b1444','#855aba','#ffbd93','#20143c','#a1ecff'],
  occult:['#17162d','#455583','#ff9986','#171933','#ff7679']
 };
 let deep,mid,light,ink,gold;
 const paper=document.createElement('canvas'),noise=document.createElement('canvas');
 paper.width=W; paper.height=H; noise.width=noise.height=320;
 const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,f)=>a+(b-a)*f;
 function smooth(a,b,x=u){x=clamp((x-a)/(b-a));return x*x*(3-2*x)}
 const pulse=(a,b)=>sin(PI*clamp((u-a)/(b-a)));
 let seed=44;
 function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
 const path=d=>typeof d==='string'?new Path2D(d):d;
 function draw(d,fill,stroke,w=1){
   const p=path(d);
   if(fill){c.fillStyle=fill;c.fill(p)}
   if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
 }
 const line=(d,s,w)=>draw(d,null,s,w);
 function ellipse(x,y,r,h,f,s,w){const p=new Path2D();p.ellipse(x,y,r,h,0,0,TAU);draw(p,f,s,w)}
 function rect(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function at(x,y,z=1,r=0,sy=z){c.save();c.translate(x,y);c.rotate(r);c.scale(z,sy)}
 const out=()=>c.restore();
 function grad(g,cols){cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g}
 const linear=(x,y,X,Y,...cols)=>grad(c.createLinearGradient(x,y,X,Y),cols);
 const radial=(x,y,r,...cols)=>grad(c.createRadialGradient(x,y,0,x,y,r),cols);
 const metal=r=>linear(-r,0,r,0,'#0c1424','#8f5244','#fff0ad','#c67c3e','#341829','#ca8461','#fff3c0','#4c2639','#0c1624');
 function glow(x,y,r,color,amount=1){at(x,y);c.globalCompositeOperation='lighter';c.globalAlpha*=amount;rect(-r,-r,2*r,2*r,radial(0,0,r,color,color+'00'));out()}
 function fade(a){c.globalAlpha*=clamp(a)}
 function noiseTexture(){
   const b=noise.getContext('2d'),im=b.createImageData(320,320);
   for(let i=0;i<im.data.length;i+=4){
    const x=rnd()*255;im.data[i]=x;im.data[i+1]=x;im.data[i+2]=x;im.data[i+3]=21;
   }
   b.putImageData(im,0,0)
 }
 noiseTexture();
 function arch(x,y,z,s){
   at(x,y,s*z,0,z);
   const d='M-190 42 Q-132 -28 -152 -207 Q-174 -440 217 -617 L368 -660 Q-80 -402 -42 -215 Q-10 -6 80 44Z';
   draw(d,linear(-150,0,32,0,ink,mid,deep,ink),light+'88',2);
   for(let i=0;i<30;i++){
     const a=i/30;
     line('M'+(-188+260*a)+' 40 Q'+(-130+120*a)+' -53 '+(-150+106*a)+' -207 Q'+(-170+90*a)+' -410 '+(217+148*a)+' -625',i%4?ink+'a0':light+'60',i%4?1.4:3);
   }
   for(let i=0;i<27;i++){
     const a=rnd()*220,h=rnd()*320;
     line('M'+a+' -628 L'+a+' '+(-85-h),ink+'94',rnd()*2+.6);
     if(i%2){ellipse(a,-85-h,2,6,light);glow(a,-85-h,14,gold,.55)}
   }
   out()
 }
 function bank(side){
  at(side>0?0:W,0,side,0,1);
  for(let i=0;i<115;i++){
    const x=rnd()**1.75*386,y=425+(386-x)*.5+rnd()*52,r=11+rnd()*48;
    at(x,y,r/40,rnd()-.5);
    ellipse(0,0,56,38,linear(-5,-34,0,25,mid,ink,'#060d19'),deep,1);
    for(let j=0;j<10;j++)line('M-44 '+(-j*1.7)+'Q-10 '+(-52+j*3)+' 39 -12',light+'2c',.9);
    out();
    if(i%2===0)for(let j=0;j<9;j++){
      at(x,y-14,.4+rnd()*.72,rnd()*1.5-.75);
      let h=rnd()*124+14;
      draw('M0 0 Q-20 -44 4 -'+h+' Q16 -57 0 0',linear(0,-h,0,0,j%4?mid:gold,ink),gold+'67',1.1);out()
    }
  }
  out()
 }
 function landscape(id,i){
   const main=c;c=paper.getContext('2d');seed=736+i*21;
   [deep,mid,light,ink,gold]=palettes[id];
   rect(0,0,W,H,linear(0,0,0,400,deep,mid,light));
   const sx=568+80*sin(i*4);
   glow(sx,301,310,light,.56);
   ellipse(sx,305,92,92,'#ffedb989');
   for(let j=0;j<5;j++){
    at(0,0);fade(.16+j*.105);
    for(let k=0;k<89;k++){
      const x=rnd()*W, h=(abs(x-600)*.8+52)*rnd()+40-j*4;
      draw('M'+(x-125)+' 458 Q'+x+' '+(465-h)+' '+x+' '+(410-h)+' L'+(x+65)+' 449Z',j<2?mid:ink)
    }out()
   }
   for(const z of [.23,.42,.71,1.2]){
     at(0,0);fade(.26+z*.6);
     for(const s of [1,-1])arch(600-s*395*z,377+z*26,z,s);
     out()
   }
   rect(0,402,W,198,linear(0,402,0,H,mid,ink,deep));
   for(let j=0;j<1300;j++){
     let y=402+rnd()*198,x=W*rnd(),a=1-abs(x-600)/600;
     rect(x,y,rnd()*85+.6,rnd()*2, a>rnd()+.14?light+'5c':ink+'9a')
   }
   bank(1);bank(-1);
   rect(0,0,W,H,radial(600,265,665,'#070f1d00','#070f1d18','#080c1dbf'));
   c=main
 }
 function ripple(x,y,s,a=1){
   at(x,y);fade(a);
   for(let i=0;i<4;i++){
     const r=((t*.47+i/4)%1);
     ellipse(0,0,s*r,s*r*.12,null,light+Math.round((1-r)*150).toString(16).padStart(2,'0'),2)
   }out()
 }
 function flecks(){
   for(let i=0;i<82;i++){
    const x=(i*347+8*t)%1200,y=295+260*cos(i*150+t*.1);
    ellipse(x,y,1.3+.8*sin(i),1.4,light+'9c')
   }
   for(let i=0;i<28;i++){
    const y=433+141*sin(i*7.57)*.26,x=588+278*sin(i*33.83+t*.09);
    ellipse(x,y,4+abs(22*sin(i*13+t)),.9,light+'55')
   }
 }
 function iris(x,y,r,look=0,open=1,col=gold){
   at(x,y,r/100);
   ellipse(0,0,103,103,radial(-38,-61,163,light,mid,'#0f1328','#08091a'),metal(110),9);
   for(let i=0;i<48;i++){at(0,0,1,i*TAU/48);line('M0 89V98',i%3?light+'82':gold,i%3?1:3);out()}
   at(0,0);const p=new Path2D();p.ellipse(0,0,85,85*open,0,0,TAU);draw(p,'#fbe6b9',gold,4);c.clip(p);
   at(look*33,0);
   ellipse(0,0,68,81,radial(0,0,80,deep,col,ink));
   for(let i=0;i<76;i++){at(0,0,1,TAU*i/76);line('M0 22L0 '+(60+6*sin(i*17)),i%2?ink+'85':'#fffddb9a',1.4);out()}
   ellipse(0,0,23,61,'#0a0919');ellipse(-16,-26,9,14,'#fffaca');ellipse(10,25,4,4,light);
   out();out();out()
 }
 function swimmer(x,y,s,angle){
   at(x,y,s,angle);glow(0,0,216,'#af81ff',.64);
   for(let i=-7;i<=7;i++){
     let a=sin(i*.81+t*2.1),b=sin(i*1.6+t*2.2),h=157+52*cos(i*3.72);
     at(i*12,0);line('M0 0 C'+(a*44)+' 62 '+(-a*35)+' 137 '+(b*28)+' '+h,i%3?'#e7cbffcc':'#acfff2',i%3?1.6:3.2);
     ellipse(b*28,h,2.1,4,light);out()
   }
   const cap='M-110 8 C-118 -137 117 -137 110 8 Q0 63 -110 8';
   draw(cap,radial(-22,-83,128,'#feefcf','#c399ef','#602d91','#271756'),'#ffe8e0',3);
   for(let i=-6;i<=6;i++){
     line('M0 -99 Q'+(i*17)+' -79 '+(i*18)+' '+(34-i*i*.7),'#fff0de9c',2);
     ellipse(i*18,34-i*i*.7,3.5,5,'#fff5cf')
   }
   iris(0,-27,37,sin(t*.68)*.53,1-.94*Math.pow(Math.max(0,cos(t*1.25)),60),'#86ebfc');out()
 }
 function body(x,y,s,a=0,old=false,lit=-1,pressure=0,bind=false){
   at(x,y,s,a);
   if(old)fade(.82);
   for(const flip of [-1,1]){
     at(0,0,flip,0,1);
     for(let i=0;i<6;i++){
      const w=149-i*17,h=79+i*7;
      draw('M24 -38 Q'+(w*.91)+' -45 '+w+' -'+h+' Q'+(w+17)+' 9 '+(w-24)+' 33 L30 44Z',linear(w-36,0,w+9,0,ink,'#ffd39c','#a15141',ink),ink,2);
     }
     out()
   }
   for(const side of [-1,1]){
     const col=old?'#96858b':side===-1?'#ff633b':'#6ee3d7';
     at(side*97,0);
     ellipse(0,0,37,49,metal(37),ink,4);
     ellipse(0,0,27,40,radial(-8,-17,49,light,col,ink));
     if(side===lit){glow(0,0,92,gold,pressure);ellipse(0,0,26+7*pressure,39,null,light,pressure*3)}
     out()
   }
   draw('M0 -133 C81 -51 103 60 0 148 C-103 60 -81 -51 0 -133',metal(70),ink,4);
   for(let i=-1;i<=1;i++)line('M0 -122 Q'+i*102+' -6 0 142','#f9bf7e',2);
   if(old){
     for(let i=-3;i<=3;i++)ellipse(0,i*24,38-i*i*2,9,ink,'#c88a76',3)
   }else iris(0,-3,49,.25,1);
   if(bind)line('M-98 0 Q0 104 98 0',light,5);
   out()
 }
 function ring(x,y,r){
   at(x,y,r/100);
   ellipse(0,0,108,108,null,ink,18); ellipse(0,0,108,108,null,metal(112),11);
   ellipse(0,0,118,118,null,light,1.1);
   for(let i=0;i<24;i++){
     at(0,0,1,i*TAU/24);
     draw('M-4 104L0 95L4 104L0 115Z',gold,deep,1);out()
   }out()
 }
 function reader(x,y,z,a=0){
   at(x,y,z,a);line('M0 -570V-45',ink,26);line('M-6 -570V-45',gold,4);
   for(const s of [-1,1]){
    at(0,0,s,0,1);draw('M0 -78L39 -58L68 43L31 92L42 38L0 -9Z',metal(63),ink,3);out()
   }
   iris(0,0,49,0,1,'#ff5142');out()
 }
 function opening(){
   let fly=smooth(.05,.85),lift=smooth(.25,.94);
   ripple(567,476,218);
   body(571,452,.72,1.39,true);
   swimmer(579+441*fly,218-208*fly+7*sin(t*1.8),1.04-.66*fly,fly*.55);
   if(u>.55)ripple(choice?557:873,choice?460:399,126,lift);
 }
 function mask(){
   const pose=act===0?choice:first,style=act===1?choice:second;
   const rise=smooth(.03,.36),away=smooth(.5,.88);
   let look=pose?-1:.95,wide=.73,live=look;
   if(!act){look*=rise;live=lerp(look,pose?.86:-1,away)}
   else if(act===1){wide=lerp(.73,style?.36:1,rise);look*=1-rise;live=lerp(look,-1,away)}
   else{wide=lerp(act===3?.72:style?.36:1,style?.36:1,rise);look=0;live=lerp(.1,-1,away)}
   const reverse=act===2?smooth(.25,.82):0;
   const x=lerp(704,476,reverse), y=269;
   const camera=lerp(973,220,reverse)+(act===2&&style?72:0)*rise;
   const b=lerp(349,856,reverse);
   const side=Math.abs(cos(reverse*PI));
   function screen(){
    at(x,y,.07+.93*side,0,1);
    for(const s of [-1,1]){
      at(0,0,s,0,1);
      draw('M0 -182 Q151 -169 175 -415 L175 243 Q118 164 0 181Z',linear(0,0,178,0,ink+'cc',mid+'aa',light+'88'),gold,2);
      for(let i=0;i<8;i++)line('M'+(138+i*5)+' -430Q'+(75+i*13)+' 0 '+(138+i*6)+' 232',light+'8f',1.6);out()
    }
    ring(0,0,151);iris(0,0,130,look,wide,'#ffb546');
    if(act===3){
      const lift=smooth(.33,.79);
      at(0,0);fade(lift);
      for(let side of [-1,1]){
        at(side*(164+26*lift),0,side,0,1);
        draw('M-29 -116Q42 0 -29 116Q18 0 -29 -116',light,gold,3);out()
      }
      out()
    }
    out()
   }
   function gaze(){
    const y0=121+76*rise;
    draw('M'+camera+' '+y0+' L'+x+' 161L'+x+' 348Z',linear(camera,y0,x,260,'#fff5ba99','#fffdb90e'));
    reader(camera,y0,.86,-.06+(pose?.27:0)*rise)
   }
   if(reverse<.5){screen();gaze()}else{gaze();screen()}
   iris(b,287+sin(t)*5,80,live,act===1?lerp(wide,.83,away):.86,'#86beba');
   ripple(b,421,135);
 }
 function pod(x,y,z,red){
   const color=red?'#ff664b':'#fff9d5';
   at(x,y,z);glow(0,0,85,color,.42);
   for(let i=0;i<7;i++){
    at(0,0,1,i*.898);draw('M0 0 Q-28 -32 0 -52 Q29 -30 0 0',linear(0,0,0,-51,ink,color),light,1.4);out()
   }
   ellipse(0,0,12,12,light,ink,3);out()
 }
 function membrane(x,y,z,open,dead=false){
   at(x,y,z);
   const clr=dead?'#726779':'#61ffdc',h=19+open*73;
   ellipse(0,0,107,100,null,metal(110),9);
   for(const s of [-1,1]){
     at(0,0,1,0,s);draw('M-108 0 Q0 -'+h*2+' 108 0Q0 -16 -108 0',linear(0,0,0,-h,deep,clr,light),light,1.9);
     for(let i=-8;i<=8;i++)line('M'+i*12+' -1Q'+i*10+' -29 0 -'+h,deep+'83',1.1);
     out()
   }
   if(!dead)glow(0,0,83,clr,.35);
   out()
 }
 function ghost(){
   const pick=act===0?choice:first,hidden=act===1?choice:second;
   const pass=smooth(.08,.79),reach=smooth(.05,.53);
   const check=act===3?(u<.48?pulse(.03,.44):pulse(.52,.99)):pulse(.23,.96);
   const x=act===0?lerp(pick?701:877,401,pass):act===1?lerp(401,hidden?300:593,pass):hidden?300:593;
   const y=act===0?lerp(pick?369:389,324,pass)+sin(pass*PI)*53:act===1?lerp(324,hidden?277:143,pass):hidden?277:143;
   at(0,0);
   draw('M39 534 Q183 179 390 159 Q548 192 548 394 Q365 541 39 534',linear(300,184,439,508,ink,deep,mid),gold,3);
   for(let i=0;i<13;i++)line('M'+(-i*16)+' 581Q215 '+(206+i*10)+' 396 '+(155+i*15)+'Q518 200 682 514',i%3?mid:ink,5);
   for(let i=0;i<32;i++){
     let k=(t*.19+i*.142)%1,a=k*PI;
     ellipse(899-632*k,412+37*sin(a*2+i*3)-85*k,11,2,light+'9f')
   }
   ripple(755,447,208);
   if(act===0)pod(lerp(pick?877:701,181,pass),(pick?389:369)+49*pass,.52,!!pick);
   if(act>=2){
     const a=act===2?reach:1;
     membrane(776-386*a,314+5*sin(t),.84,a);
   }
   const tucked=act===0?pass:act===1?hidden?1:1-pass:hidden?1:0;
   const curtain=1-(act===0?pulse(.35,1):act===1?pulse(.01,.88):act===2?pulse(.01,.68):0);
   if(tucked>.5)pod(x,y+sin(t*3)*5,.66,!pick);
   for(let i=0;i<18;i++){
    let a=i*18+216,b=sin(i*.82+t*.67)*28;
    line('M'+a+' -85Q'+(a-61)+' 130 '+(a+b)+' '+(181+curtain*(93+i*2)+42*sin(i)),linear(a,0,a,430,deep,ink,mid),i%2?5:12);
    line('M'+(a-2)+' -85Q'+(a-63)+' 130 '+(a+b)+' '+(181+curtain*(93+i*2)+42*sin(i)),gold+'8c',1.6)
   }
   for(let i=0;i<5;i++){
    const X=483+i*19;
    draw('M'+X+' -66L'+(X+13)+' -66V371L'+(X+4)+' 399L'+X+' 371Z',linear(X,0,X+13,0,ink,light,mid,deep),ink,2)
   }
   if(tucked<=.5)pod(x,y+6*sin(t*3),.68,!pick);
   if(act===3){
     // Cut on the fully extended stamp. The second machine reaches the same limit.
     at(0,0);fade(pulse(.42,.54));rect(-150,-100,1500,820,ink);out()
   }
   if(act===3&&u<.48){
    at(870-229*check,299,1,PI/2);
    rect(-20,-500,40,477,metal(22));ring(0,0,65);
    draw('M0 -60L11 -13L57 0L11 11L0 60L-11 11L-61 0L-11 -13Z',gold);out()
   }else if(act!==1)reader(858-230*check,177+109*check,.98,-.27-.65*check);
   else {ring(885,219,90);line('M768 -66V214Q775 380 1099 393',metal(1150),22)}
   out()
 }
 function bloom(x,y,angle,broken){
   at(x,y,1,angle);
   if(!broken)line('M0 210Q-22 83 0 0',gold,7);
   else line('M0 220Q-12 180 -8 130',gold,7);
   if(!broken)pod(0,0,1.16,true);
   out()
 }
 function furnace(x,y,a,z=1){
  at(x,y,z);
  const radius=11+26*a;
  glow(0,0,160,'#ff610e',.37+.55*a);
  ellipse(0,0,radius,78,'#ffc054','#ffefd3',6);
  for(let k of [-1,1]){
    at(k*36*(1-a),0,k,0,1);
    draw('M6 -104 Q116 -67 106 0 Q101 86 6 105Z',linear(0,0,106,0,deep,'#742a38','#e79251',ink),gold,3);
    for(let i=0;i<8;i++){
     const b=i*22-77;
     line('M10 '+b+' Q64 '+(b*1.2)+' '+(102-b*b*.008)+' '+b,metal(108),10)
    }out()
  }out()
 }
 function glitch(){
   const gap=act===0?lerp(64,choice?441:144,smooth(.01,.65)):act===1?344:act===2?lerp(377,222,smooth(.1,.45)):0;
   const bend=act===1?choice:second;
   const panels=act===0?[smooth(.51,.88),smooth(.14,.5)]:[smooth(.49,.74),smooth(.17,.39)];
   const split=gap/2;
   for(let side of [-1,1]){
     const far=side===1,v=panels[far?1:0],x=600+side*(act===3?301:split+124);
     at(0,0);c.beginPath();c.rect(far?600:-200,-200,820,1000);c.clip();
     if(far&&act<3)rect(600,-25,650,650,linear(600,0,1160,0,'#f7855566','#64237032'));
     const off=act===0?86*(1-smooth(.03,.74)):0;
     ring(x,276+off,181);ring(x,276+off,165);
     const cy=act===0?223:act===1?251:310;
     if(act<2){
       if(act===0){
         bloom(x,cy,0,v>.03);
         if(v>.03){pod(x+sin(PI*v)*48,cy+218*v*v,1.14,true);if(v>.8)ripple(x,447,82)}
       }else {
         const dy=(bend?-1:1)*83*v;
         line('M'+x+' 468 Q'+(x-64*v)+' 358 '+x+' '+(cy+dy),gold,6);pod(x,cy+dy,1.18,true)
       }
     }else{
       const h=act===2?.03:0;
       const f=far?smooth(.41+h,.71+h):smooth(.64+h,.97+h);
       const heat=far?pulse(.4,.78):pulse(.63,1.02);
       for(let i=0;i<6;i++){
         const y=202+i*28,l=33+i*6;
         rect(x-l,y,l*2,16,i<f*6?'#ffdc6e':ink);line('M'+(x-l)+' '+y+'h'+l*2,gold,2)
       }
       glow(x,cy-43,210,'#fa5715',heat*.94);
       if(heat>0){
         for(let j=0;j<8;j++)ellipse(600,303,(100+j*9+f*327),123+heat*46,null,'#fff2a688',2)
       }
       if(act===2)pod(x,cy+(bend?-1:1)*77,.55,true)
     }
     out();
     if(act===3)continue;
     at(600+side*split,0,side,0,1);
     draw('M-10 -5H45L14 270L48 615H-16Z',linear(-12,0,45,0,ink,light,deep,mid),ink,3);
     for(let k=0;k<25;k++)rect(-8,k*27,13,3,gold);
     out()
   }
   if(act===3){furnace(600,287,pulse(.27,.57),.85);return}
   const wb=act===0?.6:.83;
   at(600,0,split/160,0,1);
   rect(-158,-2,316,606,linear(-156,0,156,0,ink,'#100e26','#311545',ink));
   for(let i=0;i<10;i++){
      at(0,288,Math.pow(wb,i));line('M-155 400V-79 A155 206 0 0 1 155 -79V400',i%2?gold+'7a':mid,5);out()
   }out();
   if(act>=2)furnace(600,act===2?lerp(500,287,smooth(0,.31)):287,pulse(.27,.57),.85)
 }
 function occult(){
   const side=(act===0?choice:first)?1:-1,which=(act===1?choice:second)?1:-1;
   if(act===3){
     const paired=smooth(.03,.31),hit=smooth(.58,.65),dx=251-68*paired;
     at(600,294);
     for(const i of [-1,1]){
      ring(dx*i,0,131);
      if(paired)line('M'+(i*dx)+' 71 Q'+(i*dx*.5)+' '+(157+19*sin(t))+' '+(i*dx*(1-paired))+' 104',light,6)
     }
     const x=which*dx;
     membrane(x,0,.77,hit?0:.53+.4*sin(t*2),hit>.01);
     iris(-x,0,87,.45*sin(t),.93,gold);
     reader(x,-266+128*pulse(.42,.77),.71);
     if(hit){
       glow(x,-55,135,'#fff6c4',pulse(.57,.81));
       for(const i of [-1,1])ellipse(i*dx,0,155,155,null,light,4*smooth(.74,.95))
     }
     out();return
   }
   const touch=act===1?smooth(.03,.35)-smooth(.48,.82):0;
   const roll=act===2?smooth(.11,.8):0;
   const bx=563+side*66*roll,by=378-72*sin(PI*roll);
   const stone=563+side*33;
   at(stone,475);
   draw('M-81 39L-72 -18L-39 -40L8 -52L52 -27L82 22L66 40Z',linear(0,-48,0,43,light,mid,ink),ink,3);
   draw('M-41 -38L8 -50L53 -24L27 -1Z',light+'b3');
   line('M-78 22L-31 -11L-9 35M-31 -11L7 -49L28 0L66 32',deep,2);
   out();
   ripple(stone,505,138);
   body(bx,by,.79,PI*.48+side*PI*roll,true);
   if(act===0)glow(stone,445,123,gold,smooth(.2,.64)*.57);
   if(act>0){
    const nx=lerp(605,stone-which*67,touch),ny=lerp(137,298,touch);
    const link=act===1?smooth(.31,.41):1;
    body(nx,ny,.69,0,false,which,link*(.68+sin(t*3)*.22));
    if(link){
      const shift=side*(1-2*roll),x=nx+which*67+shift*15;
      // Matching compression on the living part and at the contact surface.
      for(const [a,b,r] of [[x,ny,17],[stone,447,28]]){
        at(a,b);fade(link);
        for(let i=-2;i<=2;i++)ellipse(0,i*3.1,r-i*i*1.3,2.4,'#fff2c2');
        out()
      }
    }
   }
 }
 const frames={contact:opening,mask,ghost,glitch,occult};
 function render(id,seq,history,p,time){
   if(key!==id+seq){key=id+seq;landscape(id,seq)}
   act=seq;t=time;u=p;
   first=history[0]||0;second=history[1]||0;choice=history[act]||0;
   const f=smooth(.14,.57),g=smooth(.67,.99),m=pulse(0,1);
   let cx=600,cy=299,z=1.015+.2*m;
   if(id==='contact'){cx=choice?572:666;cy=choice?423:285;z=1.02+(choice?.52:.12)*f}
   if(id==='mask'){
     cx=seq===1?704-290*g:713-170*g;cy=259;
     z=seq===1?1.04+.62*m:seq===2?1.01+.35*f:1.04+.25*m
   }
   if(id==='ghost'){
     cx=act<2?685-251*f:518;cy=303;z=act===1?1.24+.61*m:1.03+.33*m
   }
   if(id==='glitch'){cx=659-118*f;z=act===0?1.04+.13*m:act===1?1.02+.12*first+.12*m:1.01+.15*m}
   if(id==='occult'){
     cx=563;cy=act===0?411:323;
     z=act===0?1.07+.58*f:act===1?1.02+.38*pulse(.01,.69):1.02+.09*m
   }
   function camera(k){
     const a=1+(z-1)*k;
     const bound=(l,v)=>Math.max(l*(1-a),Math.min(0,l/2-a*v));
     at(bound(W,600+(cx-600)*k),bound(H,300+(cy-300)*k),a)
   }
   c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
   camera(.52);c.drawImage(paper,0,0);out();
   camera(1);frames[id]();flecks();out();
   at(0,0);c.globalCompositeOperation='overlay';rect(0,0,W,H,c.createPattern(noise,'repeat'));out()
 }
 return render;
}
