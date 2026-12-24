const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const NOISE = `precision highp float;
uniform vec2 u_size;uniform float u_time;uniform vec2 u_mouse;uniform float u_push;
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(hash(i+vec2(0,1)),f-vec2(0,1)),dot(hash(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}`;

const NOODLES = `#extension GL_OES_standard_derivatives:enable
${NOISE}
uniform vec3 u_bgA,u_lineA,u_bgB,u_lineB;uniform vec2 u_from;uniform float u_flood,u_scroll,u_unit;
void main(){
vec2 px=gl_FragCoord.xy/u_unit;vec2 m=u_mouse/u_unit;
vec2 q=(px+vec2(0.,-u_scroll*.35))/620.;
vec2 d=px-m;float near=exp(-dot(d,d)/52000.)*u_push;
q+=vec2(noise(q*1.3+u_time*.03),noise(q*1.3+vec2(5.2,1.3)-u_time*.025))*.55;
q+=normalize(d+.001)*near*.16;
float h=noise(q*1.05+vec2(0.,u_time*.02))*9.;
float f=fract(h),w=fwidth(h)*1.1;
float one=smoothstep(.16-w,.16+w,f)-smoothstep(.36-w,.36+w,f);
float two=smoothstep(.5-w,.5+w,f)-smoothstep(.7-w,.7+w,f);
float line=clamp(one+two,0.,1.)*(1.-smoothstep(.12,.4,w));
float edge=distance(gl_FragCoord.xy,u_from)+noise(px/150.+u_time*.2)*46.*u_unit;
float flood=smoothstep(u_flood+u_unit,u_flood-u_unit,edge);
gl_FragColor=vec4(mix(mix(u_bgA,u_lineA,line),mix(u_bgB,u_lineB,line),flood),1.);}`;

const STEAM = `${NOISE}
uniform vec3 u_tint;
void main(){
vec2 uv=gl_FragCoord.xy/u_size;vec2 m=uv-u_mouse;float a=u_size.x/u_size.y;
float push=exp(-(m.x*m.x*a*a+m.y*m.y)*26.)*u_push;
vec2 q=vec2(uv.x*2.1*a*1.5,uv.y*1.7-u_time*.17);
q.x+=noise(vec2(uv.y*2.6-u_time*.22,u_time*.07))*(.22+uv.y*.75)+m.x*push*3.;
float n=noise(q*1.5)+.5*noise(q*3.1+4.)+.25*noise(q*6.3);
float wisps=smoothstep(.0,.5,n+.16);
float spread=.13+uv.y*.24;
float column=exp(-pow((uv.x-.5)/spread,2.));
float fade=smoothstep(0.,.2,uv.y)*smoothstep(1.,.42,uv.y);
float alpha=wisps*column*fade*(1.-push*.8)*.95;
gl_FragColor=vec4(u_tint*alpha,alpha);}`;

const compile = (gl, type, source) => {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
  return shader;
};

const stage = (canvas, fragment, options) => {
  const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power', ...options });
  if (!gl) return null;
  gl.getExtension('OES_standard_derivatives');
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  const cache = {};
  const at = name => (cache[name] ??= gl.getUniformLocation(program, name));
  return {
    set: (name, ...v) => gl[`uniform${v.length}f`](at(name), ...v),
    size: (w, h) => { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(at('u_size'), w, h); },
    draw: () => gl.drawArrays(gl.TRIANGLES, 0, 3)
  };
};

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
const FLOOD_MS = 950;
const ease = t => 1 - (1 - t) ** 3;

export const createBroth = (canvas, theme, calm) => {
  const scene = stage(canvas, NOODLES);
  if (!scene) return { flood: () => {} };
  let unit = 1, width = 0, height = 0, start = -Infinity, dirty = true, from = [0, 0], scroll = 0;
  let current = theme;
  const mouse = { x: -999, y: -999, tx: -999, ty: -999, push: 0, tp: 0 };

  const paint = (next, slot) => {
    scene.set(`u_bg${slot}`, ...rgb(next.bg));
    scene.set(`u_line${slot}`, ...rgb(next.line));
  };
  const resize = () => {
    unit = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 1.25);
    width = Math.round(innerWidth * unit);
    height = Math.round(canvas.clientHeight * unit);
    scene.size(width, height);
    scene.set('u_unit', unit);
    dirty = true;
  };
  const frame = now => {
    const progress = Math.min((now - start) / FLOOD_MS, 1);
    if (!document.hidden && (!calm || dirty)) {
      mouse.x += (mouse.tx - mouse.x) * .08;
      mouse.y += (mouse.ty - mouse.y) * .08;
      mouse.push += (mouse.tp - mouse.push) * .06;
      scroll += (window.scrollY - scroll) * .12;
      scene.set('u_time', calm ? 12 : now / 1000);
      scene.set('u_scroll', calm ? 0 : scroll);
      scene.set('u_mouse', mouse.x * unit, height - mouse.y * unit);
      scene.set('u_push', mouse.push);
      scene.set('u_from', from[0] * unit, height - from[1] * unit);
      scene.set('u_flood', ease(progress) * Math.hypot(width, height) * 1.12);
      scene.draw();
      dirty = progress < 1;
    }
    requestAnimationFrame(frame);
  };

  paint(theme, 'A');
  paint(theme, 'B');
  resize();
  addEventListener('resize', resize);
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    Object.assign(mouse, { tx: event.clientX, ty: event.clientY, tp: 1 });
    if (mouse.x < -900) Object.assign(mouse, { x: event.clientX, y: event.clientY });
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.tp = 0; });
  requestAnimationFrame(frame);
  canvas.dataset.ready = '';

  return {
    flood: (next, x = innerWidth / 2, y = innerHeight) => {
      paint(current, 'A');
      paint(next, 'B');
      current = next;
      from = [x, y];
      start = calm ? -Infinity : performance.now();
      dirty = true;
    }
  };
};

export const createSteam = (canvas, tint, calm) => {
  const scene = stage(canvas, STEAM, { premultipliedAlpha: true, alpha: true });
  if (!scene) return;
  let visible = true, drawn = false, push = 0, target = 0;
  const point = { x: .5, y: .5 };
  const resize = () => {
    scene.size(Math.round(canvas.clientWidth * .55), Math.round(canvas.clientHeight * .55));
    drawn = false;
  };
  const frame = now => {
    if (visible && !document.hidden && (!calm || !drawn)) {
      push += (target - push) * .05;
      scene.set('u_time', calm ? 9 : now / 1000);
      scene.set('u_mouse', point.x, point.y);
      scene.set('u_push', push);
      scene.draw();
      drawn = true;
    }
    requestAnimationFrame(frame);
  };
  scene.set('u_tint', ...rgb(tint));
  resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries => { visible = entries[0].isIntersecting; }).observe(canvas);
  addEventListener('pointermove', event => {
    const box = canvas.getBoundingClientRect();
    point.x = (event.clientX - box.left) / box.width;
    point.y = 1 - (event.clientY - box.top) / box.height;
    target = Math.abs(point.x - .5) < .6 && Math.abs(point.y - .5) < .6 ? 1 : 0;
  }, { passive: true });
  requestAnimationFrame(frame);
};
