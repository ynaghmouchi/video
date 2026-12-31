import React, { useMemo } from "react";
import * as THREE from "three";
import { seaChart } from "./paint";
import { V3 } from "./time";

// Houle partagée par le shader et par les coques (le navire suit vraiment l'eau).
const WAVES = [
  [0.86, 0.5, 0.115, 0.62, 1.15],
  [-0.35, 0.94, 0.07, 1.15, 1.5],
  [0.98, -0.2, 0.04, 2.2, 2.1],
  [0.4, 0.92, 0.02, 4.1, 3.0],
] as const; // dx, dz, amplitude, nombre d'onde, pulsation
export const waterY = (x: number, z: number, t: number, k = 1) =>
  k * WAVES.reduce((s, [dx, dz, a, f, w]) => s + a * Math.sin((dx * x + dz * z) * f + t * w), 0);

const glslWaves = WAVES.map(([dx, dz, a, f, w]) =>
  `{ vec2 d=vec2(${dx.toFixed(3)},${dz.toFixed(3)}); float q=dot(d,p)*${f.toFixed(3)}+t*${w.toFixed(3)}; h+=${a.toFixed(3)}*sin(q); g+=d*${(a * f).toFixed(4)}*cos(q); }`).join("\n");

const vert = /* glsl */ `
uniform float t; uniform float amp; varying vec3 W; varying vec2 G; varying float H; varying float K;
uniform vec4 reveal; // x,z du centre, rayon, largeur du fondu
void main(){
  vec4 w=modelMatrix*vec4(position,1.); vec2 p=w.xz; float h=0.; vec2 g=vec2(0.);
  ${glslWaves}
  float r=distance(p,reveal.xy)+1.1*sin(p.x*.9+1.3)*sin(p.y*.8);
  K=1.-smoothstep(reveal.z-reveal.w,reveal.z,r);
  h*=amp*K; g*=amp*K; w.y+=h; W=w.xyz; G=g; H=h; gl_Position=projectionMatrix*viewMatrix*w;
}`;
const frag = /* glsl */ `
uniform float t; uniform vec3 sun; uniform vec3 sunCol; uniform vec3 deep; uniform vec3 shallow; uniform vec3 sky; uniform vec3 haze; uniform vec2 far;
uniform sampler2D chart; uniform float chartScale; uniform float ripple; uniform float glitter;
varying vec3 W; varying vec2 G; varying float H; varying float K;
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
void main(){
  float dist=length(cameraPosition-W); float lod=1./(1.+dist*.09);
  vec2 q=W.xz*3.1+vec2(t*.5,t*.32); vec2 q2=W.zx*7.3-vec2(t*.7,t*.4); float e=.12;
  float a=n2(q),b=n2(q2);
  vec2 d=vec2(n2(q+vec2(e,0.))-a,n2(q+vec2(0.,e))-a)*1.2+vec2(n2(q2+vec2(0.,e))-b,n2(q2+vec2(e,0.))-b)*.8;
  vec2 g=G+d*ripple*lod; vec3 N=normalize(vec3(-g.x,1.,-g.y)); vec3 V=normalize(cameraPosition-W);
  float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.); fr=min(fr,.85);
  vec3 body=mix(deep,shallow,clamp(.35+H*2.2+.25*dot(N.xz,normalize(sun).xz),0.,1.));
  vec3 L=normalize(sun); vec3 R=reflect(-V,N);
  vec3 refl=mix(sky,haze,pow(1.-max(R.y,0.),4.));
  float s=max(dot(R,L),0.);
  vec3 c=mix(body,refl,fr)+sunCol*(pow(s,260.)*7.*glitter+pow(s,28.)*.35*glitter);
  float fn=n2(W.xz*7.-t*.3)*.5+n2(W.zx*17.+t*.5)*.3+n2(W.xz*39.)*.2;
  float foam=smoothstep(.12,.24,H)*smoothstep(.5,.72,fn)*lod;
  c=mix(c,vec3(.95,.88,.76),foam*.45);
  vec3 ch=texture2D(chart,W.xz*chartScale+.5).rgb; ch*=.55+.7*max(L.y,0.)+.25;
  float edge=smoothstep(0.,.5,K)*(1.-smoothstep(.5,1.,K));
  c=mix(ch,c,smoothstep(.25,.8,K))+vec3(1.,.62,.25)*edge*.5;
  c=mix(c,haze,smoothstep(far.x,far.y,dist)*K);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export const Ocean: React.FC<{
  t: number; sun: V3; y?: number; size?: number; center?: [number, number]; seg?: number; amp?: number; ripple?: number; glitter?: number;
  colors?: { sun?: string; deep?: string; shallow?: string; sky?: string; haze?: string }; far?: [number, number];
  /** Rayon de la mer révélée autour de (x,z) ; au-delà, la carte marine. */
  reveal?: [number, number, number, number]; chartScale?: number;
}> = ({ t, sun, y = 0, size = 120, center = [0, 0], seg = 180, amp = 1, ripple = 1, glitter = 1, colors = {}, far = [30, 70], reveal = [0, 0, 1e4, 1], chartScale = 0.05 }) => {
  const mat = useMemo(() => {
    const c = (v: string) => new THREE.Color(v);
    return new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag,
      uniforms: {
        t: { value: 0 }, amp: { value: 1 }, sun: { value: new THREE.Vector3() }, sunCol: { value: c(colors.sun ?? "#ffb766") }, deep: { value: c(colors.deep ?? "#0d2c36") },
        shallow: { value: c(colors.shallow ?? "#2d6d6b") }, sky: { value: c(colors.sky ?? "#6f8ba0") }, haze: { value: c(colors.haze ?? "#f0b878") }, far: { value: new THREE.Vector2() },
        chart: { value: seaChart() }, chartScale: { value: 0.05 }, ripple: { value: 1 }, glitter: { value: 1 }, reveal: { value: new THREE.Vector4() },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const geo = useMemo(() => new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2), [size, seg]);
  const u = mat.uniforms;
  u.t.value = t; u.amp.value = amp; u.sun.value.set(...sun); u.far.value.set(...far); u.ripple.value = ripple; u.glitter.value = glitter;
  u.reveal.value.set(...reveal); u.chartScale.value = chartScale;
  return <mesh geometry={geo} material={mat} position={[center[0], y, center[1]]} frustumCulled={false} />;
};

const skyFrag = /* glsl */ `
varying vec3 D; uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; uniform vec3 sunCol; uniform float t; uniform float clouds;
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
float fb(vec2 p){ return .5*n2(p)+.25*n2(p*2.1)+.125*n2(p*4.3)+.06*n2(p*8.7); }
void main(){
  vec3 d=normalize(D); float y=max(d.y,0.);
  vec3 c=mix(low,mid,smoothstep(0.,.22,y)); c=mix(c,top,smoothstep(.18,.75,y));
  float s=max(dot(d,normalize(sun)),0.);
  vec2 p=d.xz/(y+.16); float k=smoothstep(.42,.72,fb(p*vec2(.9,1.7)+vec2(t*.012,2.)))*smoothstep(.02,.2,y);
  c=mix(c,mix(sunCol*.8,vec3(1.,.9,.78),.35),k*clouds*(.35+.5*pow(s,3.)));
  c+=sunCol*(pow(s,1400.)*5.+pow(s,90.)*.3+pow(s,8.)*.14);
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const Sky: React.FC<{ t: number; sun: V3; top: string; mid: string; low: string; sunCol?: string; clouds?: number }> = ({ t, sun, top, mid, low, sunCol = "#ffb25e", clouds = 0.8 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fragmentShader: skyFrag,
    vertexShader: "varying vec3 D; void main(){ D=(modelMatrix*vec4(position,0.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    uniforms: { t: { value: 0 }, clouds: { value: clouds }, sun: { value: new THREE.Vector3(...sun) }, top: { value: new THREE.Color(top) }, mid: { value: new THREE.Color(mid) }, low: { value: new THREE.Color(low) }, sunCol: { value: new THREE.Color(sunCol) } },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);
  mat.uniforms.t.value = t;
  mat.uniforms.sun.value.set(...sun);
  return <mesh material={mat} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[190, 32, 20]} /></mesh>;
};
