import {
  Mesh, InstancedMesh, SphereGeometry, CircleGeometry, PlaneGeometry, BoxGeometry, Scene, Group, Object3D,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, SpotLight, HemisphereLight, Color, Fog, Vector2, Vector3, CanvasTexture, DataTexture, PMREMGenerator, DoubleSide,
} from './three.min.js';
import { CUP, RING_GLSL, coffeeTexture, cupGeometry, glazeGeometry, grainTexture, latheGeometry, random, ringPoint } from './shapes.js';

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (from, to, value) => {
  const k = clamp((value - from) / (to - from));
  return k * k * (3 - 2 * k);
};

export const spring = (value, stiffness = 150, damping = 17) => ({ x: value, v: 0, to: value, stiffness, damping });
export const advance = (s, dt) => {
  const steps = Math.max(1, Math.ceil(dt / 0.008));
  for (let i = 0; i < steps; i += 1) {
    s.v += ((s.to - s.x) * s.stiffness - s.v * s.damping) * dt / steps;
    s.x += s.v * dt / steps;
  }
  return s.x;
};
export const settle = s => {
  s.x = s.to;
  s.v = 0;
};

const studio = renderer => {
  const room = new Scene();
  room.background = new Color('#8d7a86');
  const panel = (width, height, power, position) => {
    const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ color: new Color(power, power * 0.93, power * 0.82), side: DoubleSide }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0, 0);
    room.add(mesh);
  };
  panel(5, 7, 9, [-8, 6, 5]);
  panel(9, 3, 3, [3, 9, 1]);
  panel(3, 6, 2, [9, 2, 5]);
  const generator = new PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.03);
  generator.dispose();
  return texture;
};

export const createKit = renderer => {
  const plaster = grainTexture(512, 380, 23, 0.16);
  plaster.repeat.set(16, 16);
  return { renderer, reflections: studio(renderer), grain: grainTexture(512, 900, 9, 0.3), plaster };
};

export const patchRing = (material, position, test, uniforms, head = '') => {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying vec3 vRing;\n${head}\n${shader.vertexShader}`.replace('#include <begin_vertex>', `#include <begin_vertex>\nvRing=${position};`);
    shader.fragmentShader = `varying vec3 vRing;\n${head}${RING_GLSL}\n${shader.fragmentShader}`.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${test}`);
  };
  material.customProgramCacheKey = () => position + test + head;
  return material;
};

export const crustMaterial = ({ reflections, grain }) => new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, bumpMap: grain, bumpScale: 1.6, envMap: reflections, envMapIntensity: 0.6, clearcoat: 0.55, clearcoatRoughness: 0.32 });

const uniform = (min, max) => next => {
  const s = min + next() * (max - min);
  return [s, s, s * 0.8];
};

export const createToppings = ({ reflections }, patch, reach = 1.7) => {
  const place = new Object3D();
  const grainOf = new SphereGeometry(1, 10, 8), cube = new BoxGeometry(1, 1, 1);
  const allOver = (next, u) => Math.PI / 2 + (next() + next() - 1) * (reach + Math.sin(u * 3) * Math.min(0.25, reach - 1.3));
  const onGlaze = (next, u) => Math.PI / 2 + (next() + next() - 1) * (1.1 + Math.sin(u * 3) * 0.1);
  const paint = options => new MeshPhysicalMaterial({ roughness: 0.5, envMap: reflections, envMapIntensity: 0.5, ...options });
  const scatter = (index, geometry, material, count, seed, area, sink, scale) => {
    const mesh = new InstancedMesh(geometry, patch(material, '(instanceMatrix*vec4(position,1.0)).xyz', index), count);
    const next = random(seed);
    for (let i = 0; i < count; i += 1) {
      const u = next() * Math.PI * 2, v = area(next, u);
      place.position.set(...ringPoint(u, v, sink));
      place.up.set(next() - 0.5, next() - 0.5, next() - 0.5).normalize();
      place.lookAt(...ringPoint(u, v, 1));
      place.rotateZ(next() * 6);
      place.scale.set(...scale(next));
      place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    }
    return mesh;
  };
  const glaze = new MeshPhysicalMaterial({ color: '#ff5f95', roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12, envMap: reflections, envMapIntensity: 0.9 });
  const sets = [
    [scatter(0, grainOf, paint({ color: '#2a2540' }), 1500, 5, allOver, 0.006, uniform(0.013, 0.021))],
    [scatter(1, grainOf, paint({ color: '#fff0c4' }), 520, 6, allOver, 0.008, next => [0.026, 0.044 + next() * 0.012, 0.016])],
    [
      scatter(2, cube, paint({ color: '#ffffff', roughness: 0.2 }), 230, 7, allOver, 0.012, uniform(0.03, 0.062)),
      scatter(2, grainOf, paint({ color: '#6d3a12' }), 190, 8, allOver, 0.008, () => [0.013, 0.052, 0.013]),
    ],
    [
      new Mesh(glazeGeometry(), patch(glaze, 'position', 3)),
      scatter(3, cube, paint({ color: '#a80f3a' }), 90, 11, onGlaze, 0.05, uniform(0.03, 0.07)),
    ],
  ];
  sets.flat().forEach(mesh => { mesh.receiveShadow = true; });
  return sets;
};

export const windowLight = () => {
  const size = 176, image = Object.assign(document.createElement('canvas'), { width: size, height: size }), context = image.getContext('2d');
  const next = random(41);
  const leaves = Array.from({ length: 34 }, () => ({ along: next(), side: next() - 0.5, size: 5 + next() * 7, turn: next() * 3, phase: next() * 6 }));
  const texture = new CanvasTexture(image);
  const draw = (time, soft) => {
    const shade = Math.round(255 * (0.06 + soft * 0.62));
    const dark = `rgb(${shade},${shade},${shade})`;
    context.fillStyle = dark;
    context.fillRect(0, 0, size, size);
    context.fillStyle = '#fff';
    context.fillRect(size * 0.09, size * 0.16, size * 0.82, size * 0.66);
    context.fillStyle = dark;
    [0.27, 0.49, 0.71].forEach(x => context.fillRect(size * x, 0, size * 0.018, size));
    [0.36, 0.6].forEach(y => context.fillRect(0, size * y, size, size * 0.018));
    leaves.forEach(leaf => {
      const sway = Math.sin(time * 0.9 + leaf.phase) * 1.6 + Math.sin(time * 0.37 + leaf.along * 4) * 3;
      context.save();
      context.translate(size * (0.93 - leaf.along * 0.34) + sway, size * (0.12 + leaf.along * 0.3 + leaf.side * 0.24));
      context.rotate(leaf.turn + sway * 0.05);
      context.beginPath();
      context.ellipse(0, 0, leaf.size, leaf.size * 0.36, 0, 0, 7);
      context.fill();
      context.restore();
    });
    texture.needsUpdate = true;
  };
  return { texture, draw };
};

const clear = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
clear.needsUpdate = true;

export const createDay = (kit, scene, { cookie = null, shadow = 2048 } = {}) => {
  scene.background = new Color('#1c0d2b');
  scene.fog = new Fog('#1c0d2b', 18, 40);
  const table = new MeshStandardMaterial({ roughness: 0.92, bumpMap: kit.plaster, bumpScale: 0.7 });
  const floor = new Mesh(new CircleGeometry(70, 60), table);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  const sun = new SpotLight('#fff', 4, 0, 0.64, 0.25, 0);
  sun.map = cookie?.texture ?? clear;
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadow, shadow);
  sun.shadow.camera.near = 8;
  sun.shadow.camera.far = 60;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 3.4;
  sun.target.position.set(0, 0.7, 0);
  const sky = new HemisphereLight('#fff', '#fff', 1);
  scene.add(floor, sun, sun.target, sky);
  const wanted = new Color();
  const set = light => {
    scene.background.set(light.back);
    scene.fog.color.set(light.back);
    sun.color.set(light.sun);
    sun.intensity = light.power * Math.PI * 0.42;
    const up = light.height * Math.PI / 180, side = light.side * Math.PI / 180;
    sun.position.set(Math.sin(side) * Math.cos(up) * 30, Math.sin(up) * 30 + 0.7, Math.cos(side) * Math.cos(up) * 30);
    sky.color.set(light.sky);
    sky.groundColor.set(light.table);
    sky.intensity = light.fill;
    const reach = sun.intensity * Math.sin(up);
    wanted.set(light.table);
    table.color.setRGB(...['r', 'g', 'b'].map(key => Math.min(1.25, wanted[key] * Math.PI / (sun.color[key] * reach + sky.color[key] * light.fill))));
  };
  return { table, floor, sun, set };
};

export const steamMaterial = () => new ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { time: { value: 0 }, power: { value: 1 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `varying vec2 vUv;uniform float time,power;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){
    vec2 p=vUv;float bend=(n(vec2(p.y*2.4-time*0.35,time*0.12))-0.5)*0.5*p.y;
    float x=p.x-0.5+bend;
    float strands=n(vec2(x*7.0,p.y*2.6-time*0.5))*n(vec2(x*13.0+4.0,p.y*3.4-time*0.8));
    float body=smoothstep(0.24+p.y*0.12,0.0,abs(x))*smoothstep(0.0,0.14,p.y)*smoothstep(1.0,0.25,p.y);
    gl_FragColor=vec4(1.0,0.97,0.92,clamp(strands*body*1.7*power,0.0,0.75));
  }`,
});

export const createCup = ({ reflections }) => {
  const cup = new Group(), place = new Object3D();
  const ceramic = new MeshPhysicalMaterial({ color: '#fff3e2', roughness: 0.38, envMap: reflections, envMapIntensity: 0.35, clearcoat: 0.4, clearcoatRoughness: 0.25 });
  const body = new Mesh(cupGeometry(), ceramic);
  body.position.y = 0.09;
  const handle = new InstancedMesh(new SphereGeometry(0.078, 18, 14), ceramic, 136);
  for (let i = 0; i < 136; i += 1) {
    const a = -1.4 + i / 135 * 2.8, y = 0.66 + Math.sin(a) * 0.31;
    place.position.set(0.5 + 0.24 * Math.sin(Math.min(1, y / CUP.height * 1.12) * Math.PI / 2) + Math.cos(a) * 0.4, y + 0.09, 0);
    place.scale.set(1, 1, 1.25);
    place.updateMatrix();
    handle.setMatrixAt(i, place.matrix);
  }
  const plate = ceramic.clone();
  plate.side = DoubleSide;
  const saucer = new Mesh(latheGeometry([[0, 0.02], [0.5, 0.02], [0.56, 0.03], [0.9, 0.1], [1.16, 0.19], [1.2, 0.21], [1.19, 0.235], [1.15, 0.23], [0.9, 0.145], [0.56, 0.08], [0.5, 0.085], [0, 0.085]].reverse()), plate);
  const coffee = new Mesh(new CircleGeometry(1, 64), new MeshPhysicalMaterial({ map: coffeeTexture(), roughness: 0.22, envMap: reflections, envMapIntensity: 0.5, clearcoat: 0.6 }));
  coffee.rotation.x = -Math.PI / 2;
  coffee.receiveShadow = true;
  [body, handle, saucer].forEach(mesh => {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
  const steam = new Mesh(new PlaneGeometry(1.7, 2.5), steamMaterial());
  steam.position.y = CUP.height + 1.16;
  steam.renderOrder = 4;
  cup.add(body, handle, saucer, coffee, steam);
  cup.rotation.y = 0.5;
  steam.rotation.y = -0.5;
  const drink = (drunk, time) => {
    const level = 0.86 - drunk * 0.72;
    coffee.position.y = 0.09 + level * CUP.height;
    coffee.scale.setScalar(0.43 + 0.24 * Math.sin(Math.min(1, level * 1.12) * Math.PI / 2));
    steam.material.uniforms.time.value = time;
    steam.material.uniforms.power.value = Math.max(0, 1 - drunk * 1.25);
  };
  return { cup, drink };
};

const portalUniforms = { map: { value: null }, size: { value: new Vector2(1, 1) } };
export const portal = portalUniforms;

export const createHole = radius => {
  const material = new ShaderMaterial({
    transparent: true,
    side: DoubleSide,
    uniforms: { ...portalUniforms, glow: { value: 0 } },
    vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform sampler2D map;uniform vec2 size;uniform float glow;
    void main(){
      gl_FragColor=vec4(texture2D(map,gl_FragCoord.xy/size).rgb,glow);
    }`,
  });
  const mesh = new Mesh(new CircleGeometry(radius, 64), material);
  mesh.visible = false;
  mesh.renderOrder = 3;
  const open = k => {
    material.uniforms.glow.value = smooth(0, 0.16, k);
    mesh.visible = k > 0;
  };
  return { mesh, open };
};

export const createBox = () => {
  const sides = ['l', 't', 'r', 'b'].map(() => spring(0, 70, 16));
  let fresh = true;
  return {
    set(values) {
      values.forEach((value, i) => { sides[i].to = value; });
      if (fresh) sides.forEach(settle);
      fresh = false;
    },
    settle: () => sides.forEach(settle),
    step: dt => sides.map(side => advance(side, dt)),
  };
};

const goal = new Vector3(), from = new Vector3();

export const aimCamera = (camera, view, box, shot) => {
  const { target, size, lift, turn, arrive = 1, fly = 0, point = target, end = 0.5, down = 0 } = shot;
  const [l, t, r, b] = box;
  const tan = Math.tan(camera.fov * Math.PI / 360), aspect = view.width / view.height;
  const wide = size[0] * view.width / Math.max(80, r - l), tall = size[1] * view.height / Math.max(80, b - t);
  const base = Math.max(wide / (2 * tan * aspect), tall / (2 * tan)) * (1 + (1 - arrive) ** 2 * 0.7);
  const near = 1 - (1 - fly) ** 3;
  const distance = base * (end / base) ** (fly ** 1.35);
  const up = mix(lift + (1 - arrive) * 0.12, down, near), side = turn * (1 - near);
  goal.copy(target).lerp(point, near);
  from.set(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up)).multiplyScalar(distance).add(goal);
  camera.aspect = aspect;
  camera.position.copy(from);
  camera.lookAt(goal);
  camera.setViewOffset(view.width, view.height, (view.width / 2 - (l + r) / 2) * (1 - near), (view.height / 2 - (t + b) / 2) * (1 - near), view.width, view.height);
  return distance;
};
