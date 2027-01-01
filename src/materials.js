// Bahan berkongsi: goyangan angin, rumput yang tersibak, dan lubang "nampak pemain" menembusi bumbung/daun.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 },
  uWind: { value: 1 },
  uPlayer: { value: new THREE.Vector3(0, -50, 0) },
  uHole: { value: new THREE.Vector4(0, 0, 0, 0) }, // x,y piksel, jejari piksel, kedalaman pandangan
  uRim: { value: new THREE.Color(0xffc27a) },
  uGlow: { value: 0 },
  uSkyTop: { value: new THREE.Color() },
  uSkyMid: { value: new THREE.Color() },
  uSkyLow: { value: new THREE.Color() },
  uSunDir: { value: new THREE.Vector3(-1, 0.4, 0) },
  uSunCol: { value: new THREE.Color() },
};

const SWAY_PARS = `
attribute float aSway;
uniform float uTime; uniform float uWind; uniform vec3 uPlayer;
vec3 swayOff(vec3 wp, float k){
  if(k <= 0.0) return vec3(0.0);
  float ph = wp.x*.35 + wp.z*.28;
  float g = sin(uTime*.55 + ph*.35)*.5+.5;
  vec3 o = vec3(sin(uTime*1.7+ph)*.10 + sin(uTime*3.9+ph*2.3)*.035, 0., cos(uTime*1.35+ph*1.2)*.07) * (.45+g)*uWind*k;
  vec2 d = wp.xz - uPlayer.xz; float l = length(d);
  float p = smoothstep(.95,.15,l) * step(wp.y, 1.5) * min(k,1.);
  o.xz += (l>.001 ? d/l : vec2(1.,0.))*p*.42; o.y -= p*.22;
  return o;
}`;
const PROJECT = `
vec4 wpS = vec4(transformed,1.);
#ifdef USE_INSTANCING
  wpS = instanceMatrix*wpS;
#endif
wpS = modelMatrix*wpS;
vec3 sOff = swayOff(wpS.xyz, aSway);
wpS.xyz += sOff;
vec4 mvPosition = viewMatrix*wpS;
gl_Position = projectionMatrix*mvPosition;
`;

function patchVertex(sh) {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\n${SWAY_PARS}\nvarying vec3 vW; varying float vZ;`)
    .replace('#include <project_vertex>', `${PROJECT}\nvW = wpS.xyz; vZ = -mvPosition.z;`)
    .replace('#include <worldpos_vertex>', `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = wpS;
#endif`);
}

/** Bahan utama seluruh kampung. */
export function makeMat({ double = false, hole = true, rim = 0.35, glow = false, map = null, cutY = 1.5, lift = 0 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: double ? THREE.DoubleSide : THREE.FrontSide, map });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    patchVertex(sh);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec4 uHole; uniform vec3 uRim; uniform float uGlow; varying vec3 vW; varying float vZ;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
${hole ? `if(uHole.z > 1. && vW.y > ${cutY.toFixed(2)} && vZ < uHole.w - .9){
  float hd = distance(gl_FragCoord.xy, uHole.xy)/uHole.z;
  if(hd < 1. && smoothstep(.84,1.,hd) < ign(gl_FragCoord.xy)) discard;
}` : ''}`)
      .replace('#include <opaque_fragment>', `
{ vec3 vd = normalize(vViewPosition);
  float fr = pow(1.-clamp(abs(dot(normal,vd)),0.,1.),3.);
  outgoingLight += diffuseColor.rgb*uRim*fr*${rim.toFixed(2)};
  outgoingLight += diffuseColor.rgb*${lift.toFixed(3)};
  ${glow ? 'outgoingLight = mix(diffuseColor.rgb*.25, diffuseColor.rgb*2.4, uGlow);' : ''}
}
#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `k${+hole}${+glow}${rim}_${cutY}_${lift}`;
  return m;
}

/** Bahan bayang yang ikut bergoyang. */
export function makeDepth(double = true) {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: double ? THREE.DoubleSide : THREE.FrontSide });
  m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); patchVertex(sh); };
  m.customProgramCacheKey = () => 'depthSway';
  return m;
}

export const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: U,
  vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
varying vec3 vD; uniform vec3 uSkyTop,uSkyMid,uSkyLow,uSunDir,uSunCol; uniform float uTime;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.03+7.; a*=.5; } return s; }
void main(){
  vec3 d = normalize(vD); float y = max(d.y,0.);
  vec3 c = mix(uSkyLow,uSkyMid,smoothstep(.0,.17,y)); c = mix(c,uSkyTop,smoothstep(.12,.62,y));
  float s = max(dot(d,normalize(uSunDir)),0.);
  c = mix(c, uSunCol, pow(s,9.)*.55); c += uSunCol*pow(s,90.)*.35;
  vec2 p = d.xz/(d.y+.22); 
  float cl = fbm(vec2(p.x*.55,p.y*1.5)+uTime*.006);
  float cm = smoothstep(.48,.78,cl)*smoothstep(.02,.16,d.y);
  vec3 lit = mix(mix(uSkyMid,uSkyTop,.35), uSunCol+.1, .3+.6*pow(s,3.));
  c = mix(c, lit, cm*.6);
  c = mix(c, vec3(1.,.93,.62), smoothstep(.9968,.9977,s)*(1.-cm*.35));
  gl_FragColor = vec4(min(c*1.05,vec3(1.)),1.); // tanpa tone mapping supaya jingga senja kekal pekat
  #include <colorspace_fragment>
}`,
});

export const waterMat = () => new THREE.ShaderMaterial({
  transparent: true, fog: true,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...U, uShallow: { value: new THREE.Color(0x5d8f7e) }, uDeep: { value: new THREE.Color(0x1f5a5c) }, uFlow: { value: 1 } },
  vertexShader: `
varying vec3 vW; varying vec2 vUv; attribute float aEdge; varying float vE;
#include <fog_pars_vertex>
void main(){ vUv=uv; vE=aEdge; vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mvPosition = viewMatrix*w; gl_Position = projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `
varying vec3 vW; varying vec2 vUv; varying float vE; uniform float uTime,uFlow; uniform vec3 uShallow,uDeep,uSkyMid,uSkyLow,uSkyTop,uSunCol,uSunDir;
#include <common>
#include <fog_pars_fragment>
float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec2 p = vW.xz; float t=uTime;
  vec2 q = vec2(p.x*1.1, p.y*.55 - t*.55*uFlow);
  float a = n2(q*1.6+n2(q*.9+t*.12)*1.4), b = n2(q*3.3-t*.22);
  vec3 N = normalize(vec3((a-.5)*.55+(b-.5)*.3, 1., (b-.5)*.5));
  vec3 V = normalize(cameraPosition-vW);
  float fr = .18+.82*pow(1.-max(dot(N,V),0.),3.);
  vec3 sky = mix(uSkyMid,uSkyTop,clamp(reflect(-V,N).y*.8,0.,1.));
  vec3 c = mix(uDeep,uShallow,smoothstep(.55,1.,vE)) * (.35+.65*(uSkyMid+.25));
  c = mix(c, sky, fr*.72);
  float rp = n2(vec2(p.x*2.4, p.y*.9-t*.7*uFlow)+a*1.6);
  float ca = smoothstep(.66,.72,rp)*smoothstep(.80,.74,rp);
  c += ca*(uSkyLow*.10+.02);
  float gl = pow(max(dot(reflect(-normalize(uSunDir+vec3(0,.25,0)),N),V),0.),22.);
  c += uSunCol*gl*1.3;
  vec2 sc = floor(p*7.); float sp = step(.975,h2(sc+floor(t*2.5)))*smoothstep(.55,.75,b)*smoothstep(.42,.05,length(fract(p*7.)-.5));
  c += uSunCol*sp*.9;
  float foam = smoothstep(.90,.97,vE+(a-.5)*.16);
  c = mix(c, vec3(.92,.95,.88)*(.25+.75*uSkyMid+.1), foam*.55*uFlow);
  gl_FragColor = vec4(c, .93);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
});

/** Sprite cahaya lembut (pelita, kunang-kunang, kilauan). */
let soft;
export function softTex() {
  if (soft) return soft;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.25, 'rgba(255,255,255,.55)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  soft = new THREE.CanvasTexture(c);
  return soft;
}
