// One shared surface shader (snow, wood, candy, ice, knit…), the sky, aerial fog, clouds, snowfall and sprites.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uSun: { value: new THREE.Vector3(-.78, .2, -.59).normalize() }, uMoon: { value: new THREE.Vector3(.55, .5, .35).normalize() },
  uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
  uFog: { value: .0011 }, uNoise: { value: null }, uAurora: { value: 0 }, uPlayer: { value: new THREE.Vector3() }, uRes: { value: new THREE.Vector2(1, 1) },
};
{
  const n = 32, d = new Uint8Array(n ** 3); let s = 9; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; d[i] = (Math.imul(s ^ s >>> 13, 0x297a2d39) >>> 24) & 255; }
  const t = new THREE.Data3DTexture(d, n, n, n); t.format = THREE.RedFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; U.uNoise.value = t;
}
// palettes: golden hour at the foot, blue hour halfway, aurora night at the star
const PALS = [
  { t: -.5, zen: '#2a6fd0', mid: '#72aef0', hor: '#cfe4ff', glow: '#ffe6bd', shade: '#7b98d6', sun: '#fff0d8', si: 3.3, hs: '#b6d0ff', hg: '#d3d8ee', hi: 1.05, n: 0, au: 0, fog: .00042 },
  { t: 0, zen: '#3a63b8', mid: '#9d94d6', hor: '#ffbf95', glow: '#ff9a55', shade: '#6f7fc9', sun: '#ffb37a', si: 5.4, hs: '#a7b8ff', hg: '#d6b3c4', hi: .95, n: 0, au: 0, fog: .00062 },
  { t: .34, zen: '#2c4a9c', mid: '#9a78c2', hor: '#ff9d92', glow: '#ff6f5e', shade: '#5a62b4', sun: '#ff9076', si: 4.2, hs: '#9aa4f5', hg: '#c598b8', hi: .95, n: .22, au: 0, fog: .00056 },
  { t: .62, zen: '#131f5c', mid: '#4d4a9e', hor: '#c878a8', glow: '#b3486c', shade: '#38428f', sun: '#ff86a0', si: 1.1, hs: '#7f8cf0', hg: '#7a6cb0', hi: 1.3, n: .65, au: .45, fog: .0005 },
  { t: .8, zen: '#070d30', mid: '#1b2f72', hor: '#4f6fb4', glow: '#31518c', shade: '#1e2c66', sun: '#b9d2ff', si: 1.7, hs: '#6f8df0', hg: '#44528f', hi: 1.35, n: 1, au: 1, fog: .00042 },
  { t: 1, zen: '#050926', mid: '#123063', hor: '#3f7fae', glow: '#2b6a8f', shade: '#1a2a62', sun: '#c3dcff', si: 2, hs: '#6f98f0', hg: '#44588f', hi: 1.4, n: 1, au: 1, fog: .00036 },
];
PALS.forEach(p => ['zen', 'mid', 'hor', 'glow', 'shade', 'sun', 'hs', 'hg'].forEach(k => p[k] = new THREE.Color(p[k])));
export const light = { dir: new THREE.Vector3(), color: new THREE.Color(), i: 1, hs: new THREE.Color(), hg: new THREE.Color(), hi: 1 };
export function setProgress(t) {
  t = Math.min(1, Math.max(-.5, t)); let i = 0; while (i < PALS.length - 2 && t > PALS[i + 1].t) i++;
  const a = PALS[i], b = PALS[i + 1]; let f = Math.min(1, (t - a.t) / (b.t - a.t)); f = f * f * (3 - 2 * f); const n = k => a[k] + (b[k] - a[k]) * f;
  for (const [u, k] of [['uZen', 'zen'], ['uMid', 'mid'], ['uHor', 'hor'], ['uGlow', 'glow'], ['uShade', 'shade']]) U[u].value.lerpColors(a[k], b[k], f);
  light.color.lerpColors(a.sun, b.sun, f); light.i = n('si'); light.hs.lerpColors(a.hs, b.hs, f); light.hg.lerpColors(a.hg, b.hg, f); light.hi = n('hi');
  U.uNight.value = n('n'); U.uAurora.value = n('au'); U.uFog.value = n('fog');
  U.uSun.value.set(-.78, .27 - .37 * Math.min(1, t / .72), -.59).normalize();
  const mo = Math.min(1, Math.max(0, (t - .62) / .1)); // hand over from sun to moon while the light is dimmest
  light.dir.copy(U.uSun.value); light.dir.y = Math.max(light.dir.y, .13); light.dir.lerp(U.uMoon.value, mo * mo * (3 - 2 * mo)).normalize();
}

export const SKY = /* glsl */`
uniform vec3 uZen,uMid,uHor,uGlow,uSun,uMoon,uShade; uniform float uNight,uTime,uAurora,uFog; uniform highp sampler3D uNoise;
float n3(vec3 p){return texture(uNoise,p/32.).r;}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+7.1)*.27+n3(p*4.1+3.3)*.15+n3(p*8.2+1.7)*.08;}
vec3 skyBase(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(uHor,uMid,smoothstep(0.,.24,h)); c=mix(c,uZen,smoothstep(.12,.8,h));
  float s=max(dot(d,uSun),0.); c+=uGlow*(pow(s,4.)*.28+pow(s,24.)*.45)*(1.-uNight*.7); return c; }
vec3 aerial(vec3 col,vec3 wp){
  vec3 d=wp-cameraPosition; float L=length(d); vec3 r=d/max(L,.001); float k=.0042,a=k*r.y*L;
  float od=uFog*exp(-k*max(cameraPosition.y,0.))*L*(abs(a)<1e-3?1.:(1.-exp(-a))/a);
  float f=1.-exp(-od); vec3 hz=skyBase(normalize(vec3(r.x,max(r.y,.02)*.6+.03,r.z)));
  return mix(col,mix(hz,uShade,.22),f); }`;

const VS_DECL = `attribute vec3 aL; attribute vec4 aC1; attribute vec4 aC2; attribute vec4 aM;
varying vec3 vL; varying vec3 vC1; flat varying vec4 vC2; varying vec4 vM; varying vec3 vW; varying float vSeed;
vec3 s2l(vec3 c){return pow(c,vec3(2.2));}`;
const FS_DECL = SKY + /* glsl */`
varying vec3 vL; varying vec3 vC1; flat varying vec4 vC2; varying vec4 vM; varying vec3 vW; varying float vSeed; uniform vec3 uTint; uniform float uFur;
vec3 bumpN(vec3 N,float h,float s){vec3 dx=dFdx(vW),dy=dFdy(vW);float hx=dFdx(h),hy=dFdy(h);vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(hx*r1+hy*r2);return normalize(abs(det)*N-s*g);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float fl6(vec2 p){float a=atan(p.y,p.x),r=length(p);a=abs(mod(a,1.0472)-.5236);vec2 q=vec2(cos(a),sin(a))*r;float d=abs(q.y);d=min(d,abs(dot(q-vec2(.22,0.),vec2(-.6,.8)))+step(.36,q.x)*.2+step(q.x,.2)*.2);return smoothstep(.055,.03,d)*step(r,.42);}
vec2 facet(vec3 p,vec3 n){n=abs(n);return n.x>n.y&&n.x>n.z?p.zy:n.y>n.z?p.xz:p.xy;}
`;
const FS_MAIN = /* glsl */`
{
  vec3 V=normalize(cameraPosition-vW); vec3 N=inverseTransformDirection(normal,viewMatrix); vec3 GN=N; float camD=length(cameraPosition-vW); float nr=1.-smoothstep(18.,60.,camD);
  int pat=int(vC2.w*255.+.5); vec3 L=vL,a=vC1,b=vC2.rgb,c=a; float rg=vM.x,mt=vM.y,em=vM.z,sn=vM.w,bp=0.,bs=0.; vec3 fn=normalize(cross(dFdx(vL),dFdy(vL))+1e-9);
  if(pat==1){float s=fract(atan(L.z,L.x)/6.28318+L.y*.62);float w=fwidth(L.y*.62)*1.5+.02;float m=smoothstep(.0,w,s)-smoothstep(.5,.5+w,s);c=mix(a,b,m);}
  else if(pat==2){vec3 W=abs(fn.x)>.75?L.zyx:L;vec3 q=W*vec3(1.4,9.,9.);float g=fb(q*vec3(.5,1.,1.));float l=sin((g*3.+W.y*2.+W.z*2.)*9.)*.5+.5;c=mix(a,b,l*.45+g*.35);bp=l*.6+g;bs=.012;rg=clamp(rg-.1*l,.3,1.);}
  else if(pat==3){vec2 q=facet(L,fn)*1.7;q.x+=step(1.,mod(floor(q.y),2.))*.5;float d=length(fract(q)-.5);c=mix(b,a,smoothstep(.2,.2+fwidth(q.x)*1.5+.01,d));}
  else if(pat==4){float s=abs(fract((L.x+L.z*.0)*1.1)-.5);c=mix(a,b,smoothstep(.25,.25+fwidth(L.x)*1.6+.01,s));}
  else if(pat==5){vec2 q=facet(L,fn)*1.3;vec2 s=smoothstep(.22,.24,abs(fract(q)-.5));c=mix(a,b,(s.x+s.y)*.36);vec2 t=smoothstep(.03,.015,abs(fract(q)-.5));c=mix(c,vec3(1.),max(t.x,t.y)*.6);}
  else if(pat==6){vec2 q=vec2(facet(L,fn).x*6.,L.y*7.);q.y+=abs(fract(q.x)-.5)*1.4;float k=abs(fract(q.y)-.5)*2.;c=mix(a,b,k*.6);float bd=smoothstep(.1,.0,abs(abs(fract(L.y*.55)-.5)-.12)-.06);c=mix(c,vec3(1.),bd*.85);bp=k;bs=.03;}
  else if(pat==7){float q=fb(L*1.3+3.),e=pow(1.-abs(q*2.-1.),9.);float fr=pow(1.-max(dot(N,V),0.),2.5);c=mix(b,a,q*.9+.15);c=mix(c,vec3(.93,.98,1.),e*.6+smoothstep(.62,.8,fb(L*6.))*.35);em+=.012+fr*.05;bp=q;bs=.05;rg+=smoothstep(.55,.75,n3(L*5.))*.3;}
  else if(pat==8){float r=length(L.xz),an=atan(L.z,L.x)/6.28318;float s=fract(an*4.+r*.28);float w=.012+fwidth(r)*.4;c=mix(a,b,smoothstep(.5-w,.5+w,s)*(1.-smoothstep(1.-w*2.,1.,s)));}
  else if(pat==9){float q=fb(L*2.6),g=n3(L*17.);c=mix(b,a,.35+q*1.1);c*=.86+.28*g;bp=g+q;bs=.03;}
  else if(pat==10){vec2 q=abs(fn.y)>.7?L.xz*2.:vec2(L.x+L.z,L.y)*vec2(1.6,3.);q.x+=step(1.,mod(floor(q.y),2.))*.5;vec2 f=abs(fract(q)-.5);float m=smoothstep(.5,.44,f.x)*smoothstep(.5,.4,f.y);c=mix(b,a*(.8+.4*h21(floor(q))),m);bp=m;bs=.05;}
  else if(pat==11){float tw=.55+.45*sin(uTime*2.3+vSeed*17.+L.x*5.);em*=tw;}
  else if(pat==12){float q=n3(L*9.);c=mix(a,b,smoothstep(.45,.75,fb(L*2.))*.35);c*=.9+.2*q;bp=n3(L*42.)+q;bs=.006;}
  else if(pat==13){float s=n3(vec3(L.y*42.,L.xz*.3));c=mix(a,b,s*.8);bp=s;bs=.01;}
  else if(pat==14){vec2 q=abs(fract(vec2(L.x+L.z,L.y)*2.2+.5)-.5);float m=smoothstep(.03,.07,min(q.x,q.y));float g=.55+.45*n3(L*2.+vSeed*9.);c=mix(vec3(.12,.05,.03),a*g,m);em*=m*(.75+.25*sin(uTime*1.7+vSeed*30.+vW.x));}
  else if(pat==15){vec2 q=vec2(L.x*1.8,L.z*2.4);q.x+=step(1.,mod(floor(q.y),2.))*.5;vec2 f=fract(q);c=mix(b,a,.5+.5*h21(floor(q)));c*=.65+.35*smoothstep(0.,.25,f.y);bp=f.y+smoothstep(.5,.4,abs(f.x-.5));bs=.05;}
  else if(pat==16){float q=fb(vW*.9);bp=q+n3(vW*4.)*.3;bs=.09;c=mix(mix(a,b,.35),a,smoothstep(-.4,.5,N.y));}
  else if(pat==17){vec2 q=facet(L,fn)*1.25;vec2 i=floor(q);float f=fl6(fract(q)-.5+(h21(i)-.5)*.16);c=mix(a,b,f);}
  else if(pat==18){float q=n3(vW*vec3(9.,3.,9.));c=mix(b,a,q);bp=q;bs=.05;}
  float up=N.y;
  if(pat==19){ // terrain: wind-packed snow, blue hollows, rock where it is steep
    float q=fb(vW*.02),d=fb(vW*.13+5.);bp=(d*1.2+n3(vW*.7)*.25)*mix(1.,.0,smoothstep(300.,900.,camD));bs=.35;
    float st=smoothstep(.80,.60,GN.y+(q-.45)*.4+(d-.45)*.2);
    // wind ripples underfoot; snow-filled gullies and rock bands on the peaks
    float nearW=1.-smoothstep(22.,55.,camD);if(nearW>0.)bp+=(sin(vW.x*3.1+vW.z*1.7+fb(vW*.25)*14.)*.5+.5)*.13*nearW;
    float far=smoothstep(220.,420.,length(vW.xz));if(far>0.&&st>0.){float gu=fb(vec3(atan(vW.z,vW.x)*48.,vW.y*.014,3.));st*=mix(1.,smoothstep(.64,.46,gu),far*.85);}vec3 rock=mix(vec3(.11,.11,.18),vec3(.36,.28,.33),fb(vW*vec3(.03,.12,.03)));rock*=.85+.3*smoothstep(.35,.65,n3(vec3(vW.x*.02,vW.y*.19,vW.z*.02)));
    c=mix(mix(vec3(.76,.83,.97),vec3(.97,.975,1.),smoothstep(.2,.75,d)),rock,st*smoothstep(110.,260.,length(vW.xz)));rg=mix(.9,.85,st);sn=1.-st;N=bumpN(N,bp,bs);
  } else {
    if(bs>0.) N=bumpN(N,bp,bs*(.25+.75*nr));
    float s=smoothstep(.42,.72,up+(fb(vW*1.1)-.45)*.75)*sn;
    vec3 sc=mix(vec3(.82,.88,.99),vec3(1.),n3(vW*2.));
    c=mix(c,sc,s);rg=mix(rg,.92,s);mt*=1.-s;em*=1.-s*.7;if(s>.02)N=normalize(mix(N,bumpN(GN,fb(vW*2.2),.12),s));sn=max(s,pat==16?.8:0.);
  }
  float fr=pow(1.-max(dot(N,V),0.),3.);
  // low sun catching the edges of things
  totalEmissiveRadiance+=(c*.8+.12)*uGlow*pow(max(dot(-V,uSun),0.),3.)*fr*(1.-uNight)*(pat==19?.25:1.1);
  // snow glitter
  if(camD<45.&&sn>.1){vec3 g=vec3(vW.x*22.,0.,vW.z*22.);vec3 id=floor(g);g.y=.5;vec3 h3=fract(id.xzx*vec3(.1031,.1030,.0973));h3+=dot(h3,h3.yzx+33.33);h3=fract((h3.xxy+h3.yzz)*h3.zyx);float r=h3.x;vec3 rd=normalize(h3.zxy-.5+vec3(0.,.25,0.));float gl=pow(max(dot(normalize(V+light0),rd),0.),60.)*step(.6,r)*smoothstep(.45,.15,length(fract(g.xz)-.5));em+=0.;totalEmissiveRadiance+=vec3(1.,.95,.9)*gl*sn*5.*(1.-camD/45.);}
  totalEmissiveRadiance+=c*uMid*fr*sn*.35;                                   // light bleeding through snow edges
  totalEmissiveRadiance+=mix(uGlow,uMid,uNight)*fr*uFur*(c*.7+.3)*.9;          // character rim
  diffuseColor.rgb=c*uTint;roughnessFactor=clamp(rg,.05,1.);metalnessFactor=mt;
  totalEmissiveRadiance+=c*c*em*mix(3.2,6.,uNight);
  normal=normalize((viewMatrix*vec4(N,0.)).xyz);
}`;
export function surface(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ envMapIntensity: opts.env ?? .75 }); m.fog = false;
  const tint = { value: new THREE.Color('#fff') }, fur = { value: opts.fur || 0 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uTint: tint, uFur: fur });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VS_DECL).replace('#include <fog_vertex>', `
      vec4 wq=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wq=instanceMatrix*wq; vSeed=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.91);
      #else
        vSeed=0.;
      #endif
      vW=(modelMatrix*wq).xyz; vL=aL; vC1=s2l(aC1.rgb); vC2=vec4(s2l(aC2.rgb),aC2.w); vM=aM;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + FS_DECL)
      .replace('#include <emissivemap_fragment>', FS_MAIN.replace(/light0/g, 'normalize(mix(uSun,uMoon,step(.7,uNight)))'))
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=aerial(gl_FragColor.rgb,vW);');
  };
  m.userData = { tint, fur }; m.customProgramCacheKey = () => 'everpine'; return m;
}

export function skyDome() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U, vertexShader: `varying vec3 vD; void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: SKY + /* glsl */`varying vec3 vD;
    float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d); float s=max(dot(d,uSun),0.);
      c+=vec3(1.,.72,.45)*smoothstep(.9993,.9997,s)*22.*(1.-uNight)*step(-.02,uSun.y+.02);
      // thin high cloud lit from below
      if(d.y>.015){vec2 q=d.xz/(d.y+.16);float n=fb(vec3(q*vec2(2.2,4.2)+uTime*.006,3.));float w=smoothstep(.47,.78,n)*smoothstep(.015,.2,d.y)*(1.-smoothstep(.55,.95,d.y));c=mix(c,mix(uHor*1.15+uGlow*.35*pow(s,2.),uMid,smoothstep(.1,.6,d.y)),w*.75*(1.-uNight*.65));}
      if(uNight>.05&&d.y>0.){vec3 q=d*170.;vec3 i=floor(q);float r=hs(i);float st=smoothstep(.42,.0,length(fract(q)-.5))*step(.985,r);float tw=.6+.4*sin(uTime*(1.+r*3.)*1.5+r*300.);
        vec3 q2=d*85.;float r2=hs(floor(q2)+9.);st+=smoothstep(.3,.0,length(fract(q2)-.5))*step(.994,r2)*2.2;c+=mix(vec3(1.,.85,.7),vec3(.7,.85,1.),fract(r*77.))*st*tw*uNight*1.5*smoothstep(0.,.2,d.y);
        float mw=fb(vec3(d.xz*3.,d.y*2.))*exp(-pow(dot(d,normalize(vec3(.5,.3,-.8)))*3.2,2.));c+=vec3(.25,.28,.5)*mw*uNight*.35;}
      float mo=dot(d,uMoon);c+=vec3(.75,.86,1.)*(smoothstep(.99935,.9995,mo)*(3.2-1.2*fb(d*40.))+pow(max(mo,0.),300.)*.35)*smoothstep(.35,.9,uNight);
      if(uAurora>.02&&d.y>.02){ vec3 A=vec3(0.);for(int i=0;i<18;i++){float h=.55+float(i)*.055;vec3 p=d*(h/(d.y+.12));vec2 w=p.xz*1.1;w+=(vec2(n3(vec3(w*1.6,uTime*.05)),n3(vec3(w*1.6+9.,uTime*.05)))-.5)*1.6;float b=n3(vec3(w*vec2(1.3,.8)+2.,uTime*.02));float r=pow(1.-abs(b*2.-1.),14.);float ray=.55+.45*n3(vec3(w*13.,uTime*.25));
          A+=mix(vec3(.1,1.,.55),mix(vec3(.15,.7,1.),vec3(.85,.25,.9),smoothstep(.4,1.,float(i)/17.)),smoothstep(.1,.8,float(i)/17.))*r*ray*exp(-float(i)*.09);}
        c+=A*.17*uAurora*smoothstep(.02,.22,d.y);}
      gl_FragColor=vec4(c,1.);}` });
  const me = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 4), m); me.frustumCulled = false; me.renderOrder = -10; return me;
}

// soft billboard cloud banks
export function clouds(list) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(c => [c.x, c.y, c.z, c.s])), 4)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute vec4 iP; uniform float uTime; varying vec2 vU; varying vec3 vW; varying float vS;
    void main(){vU=position.xy;vS=fract(iP.x*.013+iP.z*.027);vec3 c=iP.xyz;float a=uTime*.0016;c.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*c.xz;vec4 v=viewMatrix*vec4(c,1.);v.xy+=position.xy*vec2(iP.w,iP.w*.52);vW=(vec4(c,1.)).xyz+vec3(0.,position.y*iP.w*.52,0.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: SKY + `varying vec2 vU; varying vec3 vW; varying float vS;
    void main(){float r=length(vU*vec2(1.,1.1));if(r>1.)discard;float n=fb(vec3(vU*2.2+vS*31.,uTime*.02+vS*9.));float d=smoothstep(1.,.15,r+(.5-n)*1.25);
      float n2=fb(vec3((vU+vec2(uSun.x*.0,.16))*2.2+vS*31.,uTime*.02+vS*9.));float lit=clamp((n-n2)*3.+.45+vU.y*.45,0.,1.);
      vec3 dr=normalize(vW-cameraPosition);float s=pow(max(dot(dr,uSun),0.),3.);vec3 hi=mix(mix(vec3(1.15,.98,1.),uHor*1.2,.45),vec3(.42,.52,.85),uNight);vec3 c=mix(mix(uShade,uMid,.45),hi+uGlow*s*.8*(1.-uNight),lit);
      float near=smoothstep(12.,70.,distance(vW,cameraPosition));c=aerial(c,vW);gl_FragColor=vec4(c,d*.72*near);}` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5; return me;
}

export function snowfall(n = 3500) {
  const p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); s[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U, vertexShader: `attribute float s; uniform float uTime; uniform vec2 uRes; varying float vA;
    void main(){vec3 B=vec3(46.,30.,46.);vec3 p=position*B;p.y-=uTime*(1.1+s*1.3);p.x+=uTime*.9+sin(uTime*.7+s*40.)*.8;p.z+=cos(uTime*.6+s*70.)*.8;
      p=mod(p-cameraPosition,B)-B*.5+cameraPosition;vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;gl_PointSize=clamp((.035+s*.05)*uRes.y/d,1.,22.);vA=smoothstep(.6,2.5,d)*smoothstep(23.,12.,d);}`,
    fragmentShader: `uniform vec3 uHor;uniform float uNight;varying float vA;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,r)*vA;gl_FragColor=vec4(mix(vec3(1.05,1.,1.),vec3(.75,.85,1.1),uNight),a*.85);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 8; return o;
}

// twinkling lights as soft additive sprites
export function glows(list) { // {p:Vector3, c:Color, s:size, w:twinkle}
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(l => l.p.toArray()), 3));
  g.setAttribute('c', new THREE.Float32BufferAttribute(list.flatMap(l => l.c.toArray()), 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(list.flatMap((l, i) => [l.s, l.w ?? 1, i * 2.399 % 6.283]), 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: `attribute vec3 c;attribute vec3 q;uniform float uTime,uNight;uniform vec2 uRes;varying vec3 vC;
    void main(){vec4 v=viewMatrix*modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;float px=q.x*uRes.y*1.4/-v.z;gl_PointSize=clamp(px,2.2,uRes.y*.4);float tw=1.-q.y*.55*(.5+.5*sin(uTime*(1.2+fract(q.z*7.)*1.6)+q.z));vC=c*tw*mix(.8,1.35,uNight)*min(1.,max(px,.55)/2.2);}`,
    fragmentShader: `varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*.55+smoothstep(.34,.12,r)*1.6;a*=smoothstep(1.,.7,r);gl_FragColor=vec4(vC*a,a);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; return o;
}

export function glass() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: `varying vec3 vW,vN;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: SKY + `varying vec3 vW,vN;void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);float f=pow(1.-max(dot(N,V),0.),2.4);vec3 r=reflect(-V,N);vec3 c=skyBase(r);float s=pow(max(dot(r,normalize(vec3(-.5,.75,.4))),0.),180.);gl_FragColor=vec4(c*1.2+s*5.,clamp(.07+f*.75+s,0.,1.));}` });
}
