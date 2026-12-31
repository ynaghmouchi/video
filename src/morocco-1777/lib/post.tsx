/** Post-traitement maison, pensé pour un rendu logiciel : flou de profondeur et halo calculés en demi/quart de résolution. */
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

const V = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }";
const COC = /* glsl */ `
uniform sampler2D depth; uniform float near; uniform float far; uniform float focus; uniform float aperture;
float coc(vec2 q){ float z=texture2D(depth,q).x; float d=near*far/(far-z*(far-near)); return clamp(aperture*abs(1.-focus/d),0.,1.); }`;
const mat = (frag: string, uniforms: Record<string, unknown>, toneMapped = false) =>
  new THREE.ShaderMaterial({ vertexShader: V, fragmentShader: frag, depthTest: false, depthWrite: false, toneMapped, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])) });

export const HUD_LAYER = 1;
export const Post: React.FC<{ focus: number; aperture: number; bloom: number }> = ({ focus, aperture, bloom }) => {
  const { gl, size, viewport } = useThree();
  const w = Math.round(size.width * viewport.dpr), h = Math.round(size.height * viewport.dpr);
  const s = useMemo(() => {
    const rt = (k: number, o: THREE.RenderTargetOptions = {}) => new THREE.WebGLRenderTarget(Math.ceil(w / k), Math.ceil(h / k), { type: THREE.HalfFloatType, depthBuffer: false, ...o });
    const main = rt(1, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    const depth = { depth: main.depthTexture, near: 0.05, far: 400, focus: 5, aperture: 0 };
    return {
      main, half: rt(2), dof: rt(2), b1: rt(4), b2: rt(4), quad: new FullScreenQuad(),
      down: mat(`uniform sampler2D map; varying vec2 u; ${COC} void main(){ gl_FragColor=vec4(min(texture2D(map,u).rgb,vec3(12.)),coc(u)); }`, { map: main.texture, ...depth }),
      blur: mat(/* glsl */ `uniform sampler2D map; uniform vec2 px; varying vec2 u;
        void main(){ vec4 c=texture2D(map,u); vec3 s=c.rgb; float n=1.;
          for(int i=1;i<24;i++){ float f=float(i); float r=sqrt(f/24.); float a=f*2.39996; vec4 q=texture2D(map,u+vec2(cos(a),sin(a))*r*px);
            float k=max(smoothstep(r-.25,r,q.a),0.)*step(.02,q.a); k=min(k,1.)*(q.a<=c.a+.02||c.a<.05?1.:1.); s+=q.rgb*k; n+=k; }
          gl_FragColor=vec4(s/n,c.a); }`, { map: null, px: new THREE.Vector2() }),
      bright: mat("uniform sampler2D map; varying vec2 u; void main(){ vec3 c=texture2D(map,u).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(.75,1.9,l),1.); }", { map: null }),
      gauss: mat("uniform sampler2D map; uniform vec2 d; varying vec2 u; void main(){ vec3 s=texture2D(map,u).rgb*.16; float w[6]; w[0]=.145;w[1]=.11;w[2]=.075;w[3]=.045;w[4]=.028;w[5]=.017; for(int i=0;i<6;i++){ vec2 o=d*(float(i)*1.6+1.); s+=(texture2D(map,u+o).rgb+texture2D(map,u-o).rgb)*w[i]; } gl_FragColor=vec4(s,1.); }", { map: null, d: new THREE.Vector2() }),
      final: mat(/* glsl */ `uniform sampler2D map; uniform sampler2D dof; uniform sampler2D glow; uniform float bloom; varying vec2 u; ${COC}
        void main(){ vec3 c=texture2D(map,u).rgb; vec4 b=texture2D(dof,u); float k=smoothstep(.04,.3,max(coc(u),0.)); c=mix(c,b.rgb,k)+texture2D(glow,u).rgb*bloom;
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, { map: main.texture, dof: null, glow: null, bloom: 0, ...depth }, true),
    };
  }, [w, h]);
  useFrame(({ scene, camera }) => {
    const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { s.quad.material = m; gl.setRenderTarget(to); s.quad.render(gl); };
    for (const m of [s.down, s.final]) { m.uniforms.focus.value = focus; m.uniforms.aperture.value = aperture; }
    camera.layers.set(0);
    gl.shadowMap.autoUpdate = true;
    gl.setRenderTarget(s.main); gl.clear(); gl.render(scene, camera);
    pass(s.down, s.half);
    s.blur.uniforms.map.value = s.half.texture; s.blur.uniforms.px.value.set((15 * w) / 1080 / w, (15 * w) / 1080 / h);
    pass(s.blur, s.dof);
    s.bright.uniforms.map.value = s.half.texture; pass(s.bright, s.b1);
    for (const r of [1, 2.6]) for (const [a, b, x, y] of [[s.b1, s.b2, r, 0], [s.b2, s.b1, 0, r]] as const) {
      s.gauss.uniforms.map.value = a.texture; s.gauss.uniforms.d.value.set((x * 4) / 1080, (y * 4) / 1920); pass(s.gauss, b);
    }
    s.final.uniforms.dof.value = s.dof.texture; s.final.uniforms.glow.value = s.b1.texture; s.final.uniforms.bloom.value = bloom;
    pass(s.final, null);
    // titres : nets, au-dessus de tout
    const bg = scene.background, fog = scene.fog;
    scene.background = null; scene.fog = null; gl.autoClear = false; gl.shadowMap.autoUpdate = false;
    camera.layers.set(HUD_LAYER); gl.clearDepth(); gl.render(scene, camera);
    camera.layers.set(0); scene.background = bg; scene.fog = fog; gl.autoClear = true;
  }, 1);
  return null;
};
