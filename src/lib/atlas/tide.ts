import { program, texture } from './gl';
const vertex = `
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=vec2(p.x,1.-p.y);
  gl_Position=vec4(2.*p-1.,0.,1.);
}`;
const fragment = `
in vec2 uv;
uniform sampler2D sea;
uniform float time, widthScale;
out vec4 frag;
// Deep-water dispersion. Superpose travelling swells and fine capillary ripples.
void wave(inout vec3 h,vec2 p,vec2 k,float a){
  float phase=dot(k,p)-sqrt(9.81*length(k))*time;
  a*=1.-smoothstep(.62,2.4,fwidth(phase));
  h+=a*vec3(sin(phase),k*cos(phase));
}
void main(){
  float z=uv.y;
  vec2 st=vec2(.5+(uv.x-.5)*widthScale,.62+z*.38);
  float depth=1./(.12+z);
  vec2 p=vec2((st.x-.63)*13.,-5.)*depth;
  vec3 h=vec3(0.);
  wave(h,p,vec2(1.3,2.6),.047);
  wave(h,p,vec2(-1.7,4.4),.033);
  wave(h,p,vec2(.26,8.8),.018);
  vec3 swell=h;
  wave(h,p,vec2(-4.7,13.6),.009);
  wave(h,p,vec2(8.3,24.5),.004);
  wave(h,p,vec2(-12.,48.5),.0014);
  vec3 n=normalize(vec3(-h.y,1.,-h.z));
  float w=smoothstep(.05,.54,z);
  vec2 q=st+w*vec2(swell.y*.0013,-swell.x*.012);
  vec3 rgb=textureLod(sea,q,max(0.,log2(992.*dFdy(st.y)))).rgb;
  vec3 eye=normalize(vec3(-p.x,1.,-p.y));
  vec3 ray=reflect(-eye,n);
  float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),4.);
  float shine=pow(max(0.,dot(ray,normalize(vec3(0.,.34,-1.)))),82.);
  float path=exp(-abs(p.x)*1.85);
  rgb*=1.+w*(n.z*.10+h.x*.32);
  rgb+=vec3(.015,.035,.042)*fresnel*w;
  rgb+=vec3(.74,.44,.13)*path*shine*(.12+.62*w);
  frag=vec4(rgb,smoothstep(.018,.115,z));
}`;

export function start(image: HTMLImageElement, motion: MediaQueryList) {
  const canvas = document.querySelector<HTMLCanvasElement>('.tide')!;
  const context = canvas.getContext('webgl2', { depth: false, premultipliedAlpha: false, antialias: false });
  if (!context) return;
  const gl = context;
  const uniform = program(gl, vertex, fragment);
  texture(gl, image);
  const clock = uniform('time'),
    width = uniform('widthScale');
  const control = document.querySelector<HTMLButtonElement>('[data-pause]')!;
  const pause = control.textContent;
  let paused = false;
  let idle = false;
  let lastInput = performance.now();
  control.classList.remove('hidden');
  control.addEventListener('click', () => {
    paused = !paused;
    control.textContent = paused ? control.dataset.resume! : pause;
    sync();
  });
  let frame = 0,
    last = 0,
    visible = false,
    elapsed = 0,
    slow = 0;
  function resize() {
    const ratio = Math.min(Math.max(1.25, devicePixelRatio), 2.5, 2360 / canvas.clientWidth);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(width, image.parentElement!.clientWidth / image.clientWidth);
  }
  function paint(now: number) {
    if (now - lastInput > 30000) {
      idle = true;
      return;
    }
    if (now - last > 32) {
      if (last && now - last > 95) slow++;
      else slow = 0;
      if (slow > 9) {
        canvas.hidden = true;
        control.hidden = true;
        return;
      }
      elapsed += Math.min(60, now - last) * 0.00045;
      last = now;
      gl.uniform1f(clock, elapsed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    canvas.hidden = motion.matches || paused || gl.isContextLost();
    control.hidden = motion.matches || gl.isContextLost();
    if (visible && !document.hidden && !canvas.hidden) {
      idle = false;
      lastInput = performance.now();
      last = 0;
      frame = requestAnimationFrame(paint);
    }
  }
  function wake() {
    lastInput = performance.now();
    if (idle) sync();
  }
  for (const event of ['pointermove', 'pointerdown', 'keydown', 'scroll', 'resize']) {
    window.addEventListener(event, wake, { passive: true });
  }
  resize();
  new ResizeObserver(resize).observe(image);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(image.parentElement!);
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener('change', sync);
  canvas.addEventListener('webglcontextlost', sync);
}
