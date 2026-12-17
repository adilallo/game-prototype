import * as T from './vendor/three.module.min.js';

// Values in these shaders are display RGB, including the offscreen mirror.
export const palettes = [
  ['#291e42', '#dd7981', '#ffdfae', '#191427', '#ffa364'],
  ['#151234', '#8362bb', '#ffc7c1', '#130d24', '#fa7198'],
  ['#060b1c', '#20759a', '#c4f8f4', '#090e1c', '#8bfff7'],
  ['#578ca9', '#ffcea4', '#ffffe5', '#45384a', '#ffdc98']
];
export function generator(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const rand = generator(621);
const texture = new T.DataTexture(
  Uint8Array.from({length: 256 * 256}, () => rand() * 256),
  256,
  256,
  T.RedFormat
);
texture.wrapS = texture.wrapT = T.RepeatWrapping;
texture.magFilter = texture.minFilter = T.LinearFilter;
texture.needsUpdate = true;
const rgb = (hex) => new T.Color(hex).convertLinearToSRGB();
const gradients = palettes.map((colors) => colors.map(rgb));
const names = ['zenith', 'dusk', 'mist', 'rock', 'light'];
export const uniform = (value) => ({value});
export const uniforms = {
  tm: uniform(0),
  noiseMap: uniform(texture),
  depth: uniform(0),
  pulse: uniform(0),
  ...Object.fromEntries(names.map((k) => [k, uniform(new T.Color())]))
};
export function atmosphere(from, to, fraction) {
  uniforms.depth.value = T.MathUtils.lerp(from, to, fraction);
  names.forEach((k, i) => uniforms[k].value.copy(gradients[from][i]).lerp(gradients[to][i], fraction));
}

const source = `
uniform vec3 zenith, dusk, mist, rock, light;
uniform float tm, depth, pulse;
uniform sampler2D noiseMap;
uniform sampler2D mirror; uniform vec2 res; uniform float tint;
varying vec3 pos, nrm;
varying vec2 st;
float noise(vec2 p){return texture2D(noiseMap,p/256.).r;}
float cloud(vec2 p){
  return noise(p)*.5 + noise(p*2.1)*.24 + noise(p*4.3)*.13 + noise(p*9.)*.08 + noise(p*18.)*.05;
}
float sat(float f){return clamp(f,0.,1.);}
vec3 air(vec3 color){
  float d=distance(cameraPosition,pos);
  vec3 fog=mix(mist,dusk,smoothstep(.025,.32,pos.y/d));
  float cover=1.-exp(-max(0.,d-7.)*(.027+.017*exp(-max(0.,pos.y)*.8)));
  return mix(color,fog,cover);
}
`;
export function surface(fragment, options = {}, extra = {}) {
  return new T.ShaderMaterial({
    uniforms: {...uniforms, ...extra},
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 pos,nrm; varying vec2 st;
      void main(){
        mat4 m=modelMatrix;
        #ifdef USE_INSTANCING
          m=m*instanceMatrix;
        #endif
        pos=(m*vec4(position,1.)).xyz;
        mat3 a=mat3(m);
        nrm=a*(normal/vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2])));
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
      }`,
    fragmentShader:
      source +
      `
      void main(){
        vec3 V=normalize(cameraPosition-pos), N=normalize(nrm);
        if(dot(N,V)<0.) N=-N;
        vec3 R=reflect(-V,N);
        ${fragment}
      }`,
    ...options
  });
}

export const sky = surface(
  `
  vec2 p=vec2(atan(-V.x,V.z),-V.y);
  float veil=cloud(p*vec2(4.,10.)+vec2(tm*.006,0.));
  float streak=cloud(p*vec2(11.,58.)+veil*2.);
  float h=max(0.,p.y+.18*(veil-.52)+.10*(streak-.55));
  vec3 c=mix(mist,dusk,smoothstep(.005,.22,h));
  c=mix(c,zenith,smoothstep(.13,.56,h));
  c+=(streak-.5)*.22 + pow(sat(1.-length(p*vec2(1.2,2.)-vec2(.0,.23))),3.)*vec3(.54,.42,.22);
  float sun=length(p-vec2(-.27,.115));
  c+=vec3(1.,.66,.32)*(.11/(sun+.08))*.36;
  c+=(1.-smoothstep(.028,.029,sun))*.8;
  gl_FragColor=vec4(c,1.);
`,
  {side: T.BackSide, depthWrite: false}
);

export const cliff = surface(`
  if(pos.y<0.)discard;
  vec2 uv=pos.xy+pos.z*vec2(.43,.16);
  float seam=cloud(uv*.88);
  float vein=abs(sin(seam*16.+uv.y*.93));

  float ridge=cloud(uv*vec2(3.,1.2));
  float dust=noise(uv*83.);
  float edge=pow(1.-sat(dot(N,V)),3.);
  float high=sat(dot(N,normalize(vec3(-pos.x,2.,-6.))));
  float wet=sat(1.-pos.y*.48);
  vec3 c=rock*(.5+ridge) + dusk*(.03+high*high*.36)*ridge;
  c+=light*(edge*.32*high+pow(high,6.)*.11)*(.42+ridge);
  c+=mist*pow(sat(R.y*.77+.18+(dust-.5)*.31),7.)*(.35+wet);
  c*=.58+.23*dust+.32*seam;
  c+=light*pow(1.-vein,11.)*(.025+.27*seam)*smoothstep(.25,.55,ridge);
  gl_FragColor=vec4(air(c),1.);
`);

export const shell = surface(`
  if(pos.y<0.)discard;
  float f=pow(sat(1.-dot(N,V)),2.);
  float bands=st.y*25.+st.x*3.;
  float grain=noise(st*vec2(46.,640.));
  float grooves=sin(bands*6.283);
  float facing=sat(dot(N,normalize(vec3(-pos.x,2.,-5.))));
  vec3 c=rock*(.58+.34*grain)+dusk*(.03+facing*facing*.23);
  c+=light*(pow(f,2.)*.4+.13*pow(sat(R.y),12.))*(.45+.55*grain);
  c+=mist*pow(sat(dot(R,normalize(vec3(-.4,.4,-.9)))),20.)*.61;
  c*=.84+.16*grooves;
  c+=light*pow(sat(grooves),12.)*(.045+facing*.12);
  gl_FragColor=vec4(air(c),1.);
`);
export const fiber = surface(`
  if(pos.y<0.) discard;
  gl_FragColor=vec4(air(mix(rock,light,.26+.45*pow(1.-abs(dot(N,V)),2.)+.22*sin(st.x*12.))),1.);
`);
export const flower = surface(`
  if(pos.y<0.) discard;
  vec3 c=mix(vec3(.92,.067,.047),light,.4*st.y+.17*abs(N.y));
  gl_FragColor=vec4(air(mix(rock,c,st.y*st.y)),1.);
`);
export function water(mirror, size) {
  return surface(
    `
    vec2 p=pos.xz;
    float dist=length(pos-cameraPosition);
    vec2 dir=vec2(.18,.34)*tm;
    float r=cloud(p*vec2(1.8,12.)+dir);
    float rip=noise(p*vec2(7.,75.)-dir*1.75)-.5;
    float wave=sin(length(p-cameraPosition.xz+vec2(0.,8.))*11.-tm*2.+r*4.);
    float frost=abs(noise(p*vec2(1.,7.)+tm*.09)-.5);
    float d=(r-.5)*.84+rip*.18+.034*wave;
    vec2 q=gl_FragCoord.xy/res;
    vec2 coord=vec2(q.x,1.-q.y)+vec2(rip*.008,d*.48)*min(1.,10./dist);
    vec3 memory=texture2D(mirror,coord).rgb;
    float shine=pow(sat(d+.61),15.);
    vec3 c=mix(rock*.42,memory,.26+pow(1.-V.y,3.)*.72);
    c+=light*shine*(.6+frost)+mist*(.022+.065*wave*wave)*r;
    gl_FragColor=vec4(mix(c,mist,smoothstep(44.,110.,dist)*.6),1.);
  `,
    {side: T.FrontSide},
    {mirror: uniform(mirror), res: uniform(size)}
  );
}

// An analytic studio environment keeps even very small chrome filaments legible.
export function metal(tint = 0) {
  return surface(
    `
    vec3 ray=R;
    ray.y+=.062*sin(ray.x*6.+ray.z*3.)+.014*sin(ray.z*28.);
    float fres=pow(1.-abs(dot(V,N)),3.);
    float y=ray.y;
    vec3 c=mix(vec3(.11,.04,.075),vec3(.91,.55,.37),smoothstep(-1.,-.32,y));
    c=mix(c,vec3(.065,.028,.068),smoothstep(-.38,-.29,y));
    c+=vec3(.78,.39,.21)*exp(-abs(y+.21)*88.);
    c=mix(c,vec3(.14,.12,.24),smoothstep(-.2,.16,y));
    c=mix(c,vec3(.92,.86,.92),smoothstep(.045,.42,y));
    c+=vec3(.95,.98,1.)*exp(-abs(y-.065)*35.);
    c=mix(c,vec3(.17,.16,.31),smoothstep(.44,.7,y));
    c=mix(c,vec3(1.,.92,.73),smoothstep(.74,1.,y));
    c+=vec3(.45,.7,1.)*pow(sat(dot(R,normalize(vec3(-1.,.15,-.15)))),12.);
    c+=vec3(1.,.42,.14)*pow(sat(dot(R,normalize(vec3(1.,.1,-.25)))),8.);
    c+=mist*pow(sat(dot(R,normalize(vec3(.3,.5,.6)))),64.)*1.8;
    c=mix(c,c*vec3(1.36,.78,.29)+.04,tint);
    c+=fres*vec3(.66,.55,.42);
    c*=.69+.3*smoothstep(-.4,.5,N.y);
    gl_FragColor=vec4(c,1.);
  `,
    {},
    {tint: uniform(tint)}
  );
}
export const tissue = surface(`
  float f=pow(sat(1.-dot(V,N)),1.7);
  vec3 c=mix(vec3(.39,.003,.027),vec3(1.,.18,.018),sat(.48+N.y*.54+f+.22*sin(tm*1.8)));
  c+=vec3(.64,.38,.19)*pow(sat(-N.y),3.);
  c+=mist*pow(sat(dot(R,normalize(vec3(-.5,.6,.45)))),19.);
  vec2 tissueUV=st*vec2(5.,3.);
  float strand=cloud(tissueUV+vec2(0.,tm*.045));
  c*=.84+strand*.3;
  c+=vec3(.44,.27,.09)*pow(1.-abs(sin(strand*18.+st.y*9.)),13.)*.42;
  c+=light*(f*.56+pulse*.46);
  gl_FragColor=vec4(c,1.);
`);
