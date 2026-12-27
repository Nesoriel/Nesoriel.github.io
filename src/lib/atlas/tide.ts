import { program, texture } from './gl';
const capacity = 12;
const lifetime = 1.6;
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
uniform float aspect;
uniform int count;
uniform vec4 impacts[${capacity}];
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
  // Project each short travelling packet onto the tilted sea. Advection and
  // the local swell break up its front, especially across the light path.
  vec2 slope=vec2(0.);
  for(int i=0;i<count;i++){
    vec4 hit=impacts[i];
    float age=hit.z;
    vec2 d=(uv-hit.xy)*vec2(aspect,1.)/(.36+.75*hit.y);
    d.x-=age*.052;
    d.y=(d.y-.055*d.x)/(.27+.32*hit.y);
    float r=length(d);
    if(r>age*.38+.13)continue;
    float front=r-age*.38+.14*swell.x+.014*sin(30.*d.x+13.*d.y);
    float energy=hit.w*exp(-232.*front*front)*(1.-smoothstep(0.,${lifetime},age));
    slope+=d/max(r,.02)*sin(front*104.)*energy;
  }
  slope=clamp(slope,vec2(-1.),vec2(1.))*smoothstep(.05,.18,z);
  vec3 n=normalize(vec3(-h.y-.49*slope.x,1.,-h.z-.56*slope.y));
  float w=smoothstep(.05,.54,z);
  vec2 q=st+w*vec2(swell.y*.0013,-swell.x*.012)+slope*vec2(.005,.004);
  // UVs point down. Use the unsigned, undisturbed footprint so crests stay
  // sharp without taking the logarithm of a negative derivative.
  float footprint=float(textureSize(sea,0).y)*abs(dFdy(st.y));
  vec3 rgb=textureLod(sea,q,log2(max(1.,footprint))).rgb;
  vec3 eye=normalize(vec3(-p.x,1.,-p.y));
  vec3 ray=reflect(-eye,n);
  float fresnel=pow(1.-clamp(dot(eye,n),0.,1.),4.);
  float shine=pow(max(0.,dot(ray,normalize(vec3(0.,.34,-1.)))),82.);
  float path=exp(-abs(p.x)*1.85);
  rgb*=1.+w*(n.z*.10+h.x*.32);
  rgb+=vec3(.015,.035,.042)*fresnel*w;
  rgb+=vec3(.74,.44,.13)*path*shine*(.12+.62*w);
  rgb+=mix(vec3(.23,.39,.45),vec3(.72,.51,.21),path)*max(0.,dot(slope,vec2(.19,.81)));
  rgb*=1.+.36*min(0.,slope.y);
  frag=vec4(rgb,smoothstep(.018,.115,z));
}`;

export function start(image: HTMLImageElement, motion: MediaQueryList) {
  const canvas = document.querySelector<HTMLCanvasElement>('.tide')!;
  const context = canvas.getContext('webgl2', {
    depth: false,
    premultipliedAlpha: false,
    antialias: false,
  });
  if (!context) return;
  const gl = context;
  const uniform = program(gl, vertex, fragment);
  texture(gl, image);
  const clock = uniform('time'),
    count = uniform('count'),
    impacts = uniform('impacts[0]'),
    aspect = uniform('aspect'),
    width = uniform('widthScale');
  const samples = new Float32Array(capacity * 4);
  const packets: { x: number; y: number; at: number; power: number }[] = [];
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
  function touch(event: PointerEvent) {
    if (
      !event.isPrimary ||
      canvas.hidden ||
      !visible ||
      document.hidden ||
      (event.target as Element).closest('a,button')
    )
      return;
    const press = event.type === 'pointerdown';
    const prev = packets.at(-1);
    const at = performance.now();
    const dt = prev ? at - prev.at : Infinity;
    if (!press && dt < 53) return;
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    if (y < 0.065 || y > 1 || x < 0 || x > 1) return;
    const distance = prev ? Math.hypot((x - prev.x) * box.width, (y - prev.y) * box.height) : 0;
    if (!press && prev && distance < 5) return;
    const speed = dt < 240 ? Math.min(1, distance / dt) : 0;
    if (packets.length === capacity) packets.shift();
    packets.push({ x, y, at, power: press ? 1.25 : 0.47 + speed * 0.5 });
  }
  const scene = image.parentElement!;
  scene.addEventListener('pointerdown', touch, { passive: true });
  scene.addEventListener('pointermove', touch, { passive: true });
  function resize() {
    packets.length = 0;
    const ratio = Math.min(Math.max(1.25, devicePixelRatio), 2.5, 2360 / canvas.clientWidth);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(aspect, canvas.width / canvas.height);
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
      while (packets.length && now - packets[0].at >= lifetime * 1000) packets.shift();
      for (let i = 0; i < packets.length; i++) {
        const { x, y, at, power } = packets[i];
        samples[i * 4] = x;
        samples[i * 4 + 1] = y;
        samples[i * 4 + 2] = Math.max(0, (now - at) / 1000);
        // Taper the oldest samples before a continuous stroke displaces them.
        samples[i * 4 + 3] = power * Math.min(1, (capacity - packets.length + i + 1) / 4);
      }
      gl.uniform1i(count, packets.length);
      if (packets.length) gl.uniform4fv(impacts, samples, 0, packets.length * 4);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    frame = requestAnimationFrame(paint);
  }
  function sync() {
    cancelAnimationFrame(frame);
    packets.length = 0;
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
    window.addEventListener(event, wake, { passive: true, capture: true });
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
