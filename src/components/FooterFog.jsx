import { useEffect, useRef, useState } from 'react';

// Fog bank rolling right→left (ported from the Clearway demo).
// Dark theme only: style.css hides the canvas in light, which also stops the loop.
// Without WebGL (switched off, or the context is lost) two drifting fog pictures stand in; the lightning is the same.
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}';
const FS = `precision highp float;uniform vec2 R;uniform float T;uniform vec3 L;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 p=vec2(uv.x*a,uv.y*1.6)*1.5;
  vec2 w=vec2(T*.07,0.);
  vec2 q=vec2(fbm(p+w),fbm(p+w*1.4+vec2(5.2,1.3)));
  float f=fbm(p+2.4*q+vec2(T*.1,T*.012));
  float top=.38+.12*(fbm(vec2(uv.x*a*1.1+T*.06,T*.04))-.5)*2.;
  float bank=smoothstep(top,top-.32,uv.y);
  float dens=bank*(smoothstep(.22,.72,f)*1.3+bank*.45);
  vec3 col=mix(vec3(.36,.36,.37),vec3(.94,.93,.91),clamp(f*1.25,0.,1.));
  vec3 o=col*(1.-exp(-dens*1.7));
  vec2 dl=(uv-L.xy)*vec2(a,1.);
  o+=vec3(.84,.83,.8)*L.z*.85*exp(-dot(dl,dl)*6.)*(1.-exp(-dens*2.5))*(.5+f);
  gl_FragColor=vec4(o,1.);
}`;

const g = (t, c, w) => Math.exp(-(((t - c) / w) ** 2));
export const flash = (t) => (t < 0 ? 0 : 0.9 * g(t, 0.05, 0.035) + 0.6 * g(t, 0.22, 0.05) + (t > 0.22 ? 0.22 * Math.exp(-(t - 0.22) * 5) : 0));

export default function FooterFog() {
  const ref = useRef(null);
  const [noGl, setNoGl] = useState(false);

  useEffect(() => {
    // Fresh canvas per mount: a lost context can't be reused (StrictMode remounts).
    const c = document.createElement(noGl ? 'div' : 'canvas');
    c.id = 'footer-canvas';
    c.setAttribute('aria-hidden', 'true');
    const gl = noGl ? null : c.getContext('webgl', { alpha: false, antialias: false });
    if (!gl && !noGl) { setNoGl(true); return; }
    const holder = ref.current;
    holder.replaceWith(c);
    const lost = () => setNoGl(true);
    c.addEventListener('webglcontextlost', lost);

    let uR, uT, uL;
    if (gl) {

    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { c.replaceWith(holder); setNoGl(true); return; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uR = gl.getUniformLocation(pr, 'R');
    uT = gl.getUniformLocation(pr, 'T');
    uL = gl.getUniformLocation(pr, 'L');
    }

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let on = false, raf = 0;
    let bolt = { t: performance.now() + 2500, x: 0.5, y: 0.3 };
    const wm = c.parentElement.querySelector('.footer-watermark');
    let wmBox = null, lastF = 0;

    const size = () => {
      if (gl) {
        c.width = Math.max(1, (c.clientWidth * 0.7) | 0);
        c.height = Math.max(1, (c.clientHeight * 0.7) | 0);
        gl.viewport(0, 0, c.width, c.height);
      }
      if (wm) {
        const f = c.getBoundingClientRect(), r = wm.getBoundingClientRect();
        wmBox = { x: r.left - f.left, y: r.top - f.top, w: f.width, h: f.height };
      }
    };
    const draw = (now) => {
      const bt = (now - bolt.t) / 1000;
      if (bt > 1.5) bolt = { t: now + 2200 + Math.random() * 2800, x: 0.25 + Math.random() * 0.5, y: 0.1 + Math.random() * 0.22 };
      const fl = still ? 0 : flash(bt);
      // Light the MAD watermark with the same bolt; skip style writes while dark.
      if (wm && wmBox && (fl > 0.01 || lastF > 0.01)) {
        wm.style.setProperty('--flash', fl.toFixed(3));
        wm.style.setProperty('--bx', `${bolt.x * wmBox.w - wmBox.x}px`);
        wm.style.setProperty('--by', `${(1 - bolt.y) * wmBox.h - wmBox.y}px`);
      }
      if (!gl && (fl > 0.01 || lastF > 0.01)) {
        c.style.setProperty('--flash', fl.toFixed(3));
        c.style.setProperty('--bx', `${bolt.x * 100}%`);
        c.style.setProperty('--by', `${(1 - bolt.y) * 100}%`);
      }
      lastF = fl;
      if (gl) {
        gl.uniform3f(uL, bolt.x, bolt.y, fl);
        gl.uniform2f(uR, c.width, c.height);
        gl.uniform1f(uT, now / 2400);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (on && !still) raf = requestAnimationFrame(draw);
    };

    size();
    const ro = new ResizeObserver(() => { size(); if (!on || still) draw(performance.now()); });
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      const was = on;
      on = e.isIntersecting;
      if (on && !was) { bolt.t = performance.now() + 900; cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }
    });
    io.observe(c);

    return () => {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      c.removeEventListener('webglcontextlost', lost);
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      c.replaceWith(holder);
    };
  }, [noGl]);

  return <span ref={ref} hidden />;
}
