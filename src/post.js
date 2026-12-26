import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { U } from './materials.js';

export class Post {
  constructor(r, scene, cam) {
    this.r = r; this.cam = cam; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    const c = this.c = new EffectComposer(r, this.rt); this.rp = new RenderPass(scene, cam); c.addPass(this.rp);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .7, 1.05); c.addPass(this.bloom);
    this.fin = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uS: { value: new THREE.Vector3() }, uT: U.uTime, uN: U.uNight, uGC: U.uGlow, uRays: { value: 1 }, uPx: { value: new THREE.Vector2() }, uSharp: { value: .3 }, uSpeed: { value: 0 }, uFade: { value: 0 } },
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `uniform sampler2D tDiffuse;uniform vec3 uS,uGC;uniform float uT,uN,uRays,uSpeed,uFade,uSharp;uniform vec2 uPx;varying vec2 vUv;
      vec3 aces(vec3 v){mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);v=a*v;v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081);return clamp(b*v,0.,1.);}
      void main(){vec2 q=vUv-.5;float e=dot(q,q);vec2 ca=q*e*(.006+uSpeed*.03);vec3 c=vec3(texture2D(tDiffuse,vUv+ca).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-ca).b);
        // crisp up detail the resolution scaling softens
        if(uSharp>0.){vec3 m=texture2D(tDiffuse,vUv).rgb,n=(texture2D(tDiffuse,vUv+vec2(uPx.x,0.)).rgb+texture2D(tDiffuse,vUv-vec2(uPx.x,0.)).rgb+texture2D(tDiffuse,vUv+vec2(0.,uPx.y)).rgb+texture2D(tDiffuse,vUv-vec2(0.,uPx.y)).rgb)*.25;c=max(c+clamp(m-n,-.12,.12)*uSharp*2.,0.);}
        if(uSpeed>.01){vec3 s=c;for(int i=1;i<6;i++)s+=texture2D(tDiffuse,.5+q*(1.-uSpeed*.012*float(i))).rgb;c=mix(c,s/6.,smoothstep(.02,.3,e));}
        if(uRays*uS.z>.01){vec2 d=(uS.xy-vUv)/22.;vec2 p=vUv+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));vec3 g=vec3(0.);float w=1.;for(int i=0;i<22;i++){vec3 t=texture2D(tDiffuse,p).rgb;g+=max(t-1.7,0.)*w;w*=.94;p+=d;}c+=min(g/22.,vec3(.8))*uGC*uS.z*uRays*.8;}
        c*=1.02;c=aces(c*1.18);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.2);c=mix(c,c*c*(3.-2.*c),.22);
        c*=mix(vec3(1.),mix(vec3(1.02,.985,1.03),vec3(.96,1.,1.05),uN),.8);c*=1.-smoothstep(.12,.62,e)*.42;
        c=pow(max(c,0.),vec3(1./2.2));c+=(fract(sin(dot(gl_FragCoord.xy+uT*60.,vec2(12.9898,78.233)))*43758.5453)-.5)*.014;gl_FragColor=vec4(mix(c,vec3(.93,.96,1.),uFade),1.);}` });
    this.fin.renderToScreen = true; c.addPass(this.fin); this.v = new THREE.Vector3();
  }
  size(w, h, pr) { this.c.setPixelRatio(pr); this.c.setSize(w, h); U.uRes.value.set(w * pr, h * pr); this.fin.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); }
  quality(q) { const s = q === 0 ? 0 : q === 1 ? 2 : 4; for (const t of [this.c.renderTarget1, this.c.renderTarget2]) if (t.samples !== s) { t.samples = s; t.dispose(); } this.fin.uniforms.uRays.value = q ? 1 : 0; this.fin.uniforms.uSharp.value = q ? .3 : 0; this.bloom.enabled = q > 0; }
  render(dt) {
    const v = this.v.copy(U.uSun.value).multiplyScalar(1000).add(this.cam.position).project(this.cam), s = this.fin.uniforms.uS.value;
    const off = Math.max(Math.abs(v.x), Math.abs(v.y)); s.set(v.x * .5 + .5, v.y * .5 + .5, v.z < 1 ? Math.max(0, 1 - Math.max(0, off - .8) / .7) * (1 - U.uNight.value) : 0);
    this.c.render(dt);
  }
}
