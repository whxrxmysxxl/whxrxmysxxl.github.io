import { Color, Group, InstancedMesh, Mesh, BoxGeometry, SphereGeometry, MeshPhysicalMaterial, MeshStandardMaterial, MeshDepthMaterial, Object3D, PerspectiveCamera, Raycaster, RGBADepthPacking, BackSide, Scene, Vector2, Vector3, Vector4 } from './three.min.js';
import { RING, glyphGeometry, glyphWidth, ringGeometry } from './shapes.js';
import { lightAt } from './morning.js';
import { advance, aimCamera, clamp, createBox, createCup, createDay, createHole, createToppings, crustMaterial, patchRing, settle, spring, windowLight } from './kit.js';

const RING_SIZE = RING.R + RING.r;
const BITES = 6;
const CRUMBS = 150;
const CHOMPS = [0.9, 2.05, -0.2, 3.1, -1.25, 4.15];

const biteUniforms = { uBites: { value: Array.from({ length: BITES }, () => new Vector4(0, 0, 0, 0)) } };
const FIELD = `uniform vec4 uBites[${BITES}];
float biteField(vec3 p,vec4 b){return length(p-b.xyz)-b.w+0.022*sin(p.x*27.0)*sin(p.y*25.0+1.0)*sin(p.z*23.0);}
`;
const OUTSIDE = `for(int i=0;i<${BITES};i++){if(uBites[i].w>0.0&&biteField(vRing,uBites[i])<0.0)discard;}`;
const INSIDE = `if(ringField(vRing)>0.0)discard;for(int i=0;i<${BITES};i++){if(i!=uIndex&&uBites[i].w>0.0&&biteField(vRing,uBites[i])<0.0)discard;}`;
const outside = (material, position) => patchRing(material, position, OUTSIDE, biteUniforms, FIELD);

export const createTable = kit => {
  const { reflections, grain } = kit;
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  const cookie = windowLight();
  const day = createDay(kit, scene, { cookie });
  const { table } = day;

  const step = new Mesh(new BoxGeometry(14, 1, 9), table);
  step.castShadow = true;
  step.receiveShadow = true;
  step.visible = false;
  scene.add(step);

  const ink = new MeshPhysicalMaterial({ color: '#ffe36b', roughness: 0.42, envMap: reflections, envMapIntensity: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 });
  const inkTo = new Color('#ffe36b');
  const geometries = {};
  const makeSlot = () => {
    const group = new Group();
    scene.add(group);
    return { group, glyphs: {}, char: '', x: spring(0), y: spring(0), z: spring(0), size: spring(1) };
  };
  const slots = Object.fromEntries(['h1', 'h2', 'colon', 'm1', 'uah'].map(name => [name, makeSlot()]));

  const showGlyph = (slot, char) => {
    slot.char = char;
    if (char && !slot.glyphs[char]) {
      geometries[char] ||= glyphGeometry(char);
      const mesh = new Mesh(geometries[char], ink);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      slot.group.add(mesh);
      slot.glyphs[char] = { mesh, rise: spring(0, 210, 15) };
    }
    Object.entries(slot.glyphs).forEach(([key, glyph]) => {
      glyph.rise.to = key === char ? 1 : 0;
    });
  };

  const ring = new Group();
  scene.add(ring);
  const crust = outside(crustMaterial(kit), 'position');
  const bread = new Mesh(ringGeometry(), crust);
  bread.castShadow = true;
  bread.receiveShadow = true;
  bread.customDepthMaterial = outside(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), 'position');
  const hatch = createHole(0.345);
  const pit = createHole(0.66);
  pit.mesh.rotation.x = -Math.PI / 2;
  pit.mesh.position.y = 0.012;
  ring.add(bread, hatch.mesh);
  scene.add(pit.mesh);

  const crumbSphere = new SphereGeometry(1, 40, 30);
  const bites = biteUniforms.uBites.value.map((bite, index) => {
    const material = new MeshStandardMaterial({ color: '#ffe9bd', emissive: '#a8652a', emissiveIntensity: 0.28, roughness: 0.95, bumpMap: grain, bumpScale: 5, side: BackSide });
    patchRing(material, 'position*uSelf.w+uSelf.xyz', INSIDE, { ...biteUniforms, uIndex: { value: index }, uSelf: { value: bite } }, `uniform vec4 uSelf;uniform int uIndex;\n${FIELD}`);
    const mesh = new Mesh(crumbSphere, material);
    mesh.receiveShadow = true;
    mesh.visible = false;
    ring.add(mesh);
    return mesh;
  });

  const place = new Object3D();
  const toppings = createToppings(kit, outside);
  toppings.flat().forEach(mesh => ring.add(mesh));

  const crumbGeometry = new SphereGeometry(1, 8, 6);
  const crumbs = new InstancedMesh(crumbGeometry, new MeshStandardMaterial({ roughness: 0.9 }), CRUMBS);
  crumbs.castShadow = true;
  crumbs.receiveShadow = true;
  crumbs.frustumCulled = false;
  scene.add(crumbs);
  const crumbState = Array.from({ length: CRUMBS }, () => ({ p: new Vector3(0, -9, 0), v: new Vector3(), size: 0, to: 0, spin: Math.random() * 6 }));
  crumbState.forEach((_, i) => crumbs.setColorAt(i, new Color(['#c4701f', '#ffdf9f', '#e79b45', '#8f420f'][i % 4])));
  let crumbNext = 0;
  const spill = (x, y, z, amount, force) => {
    for (let i = 0; i < amount; i += 1) {
      const crumb = crumbState[crumbNext % CRUMBS];
      crumbNext += 1;
      crumb.p.set(x + (Math.random() - 0.5) * 0.3, y + (Math.random() - 0.5) * 0.3, z + 0.15 + Math.random() * 0.2);
      crumb.v.set((Math.random() - 0.5) * force, Math.random() * force * 0.7, (Math.random() - 0.15) * force * 0.8);
      crumb.size = 0.018 + Math.random() ** 2 * 0.055;
      crumb.to = crumb.size;
    }
  };

  const { cup, drink } = createCup(kit);
  scene.add(cup);

  const roll = spring(0, 60, 13), ringX = spring(0, 90, 15);
  const state = { t: 6, topping: 0, closed: false, ring: false, chomp: -1, chomped: 0, narrow: false, bare: false, row: 7, pending: null, tilt: spring(0, 40, 12), turn: spring(0, 40, 12), wide: spring(7, 60, 15) };
  const box = createBox(), view = { width: 1, height: 1 };
  const center = new Vector3(), ringHome = new Vector3(), hole = new Vector3();
  const stepHeight = spring(0, 90, 17);

  const setBites = time => {
    biteUniforms.uBites.value.forEach((bite, i) => {
      const k = Math.min(1, Math.max(0, (time - i * 0.17) / 0.07));
      bite.w = k * 0.66;
      bites[i].visible = k > 0;
    });
  };

  const layout = () => {
    const { h1, h2, colon, m1, uah } = slots;
    const present = [h1, h2, colon, m1, uah].filter(slot => slot.char);
    const ringWidth = RING_SIZE * 2 + 0.14;
    const cell = slot => (typeof slot === 'string' ? ringWidth : glyphWidth(slot.char) + 0.06);
    const spread = (row, y, z, size) => {
      let x = -row.reduce((sum, item) => sum + cell(item) * size, 0) / 2;
      row.forEach(item => {
        const center = x + cell(item) * size / 2;
        if (item === 'hole') {
          hole.set(center, 0, z);
        } else if (item === 'ring') {
          ringHome.set(center, y, z);
        } else {
          Object.assign(item.x, { to: center });
          Object.assign(item.y, { to: y });
          Object.assign(item.z, { to: z });
          Object.assign(item.size, { to: size });
        }
        x += cell(item) * size;
      });
    };
    const withRing = state.ring;
    const stacked = state.narrow && !uah.char;
    const lower = [...(stacked ? [m1] : present.filter(slot => slot !== uah)).filter(slot => slot.char), ...(withRing ? ['ring'] : []), ...(state.closed ? ['hole'] : []), ...(uah.char ? [uah] : [])];
    if (stacked) {
      colon.x.to = 0;
      showGlyph(colon, '');
      spread([h1, h2].filter(slot => slot.char), 2.24, -1.5, 1);
      spread(lower, 0, 0.1, 1);
    } else {
      const tight = state.narrow && lower.length > 3 ? 0.7 : 0.86;
      spread(lower, 0, 0, state.narrow ? tight : 1);
    }
    stepHeight.to = stacked ? 2.24 : 0;
    state.row = lower.reduce((sum, item) => sum + cell(item), 0);
    ringX.to = 0;
  };

  const bringRing = there => {
    if (there && !state.ring) {
      ringX.x = 9;
      ringX.v = -6;
      state.chomp = -1;
      setBites(-1);
    }
    state.ring = there;
  };

  const write = ({ hour, minute, price, ringThere }) => {
    const text = String(hour);
    showGlyph(slots.h1, text.length > 1 ? text[0] : '');
    showGlyph(slots.h2, text[text.length - 1]);
    showGlyph(slots.colon, price ? '' : ':');
    showGlyph(slots.m1, String(minute));
    showGlyph(slots.uah, price ? '₴' : '');
    bringRing(ringThere);
    layout();
  };

  const drawRing = (dt, elapsed, straight) => {
    const offset = advance(ringX, dt);
    advance(roll, dt);
    ring.position.set(ringHome.x + offset, ringHome.y + RING_SIZE, ringHome.z);
    ring.rotation.set(0, (0.16 + Math.sin(elapsed * 1.1) * 0.02) * (1 - straight), roll.x - offset / RING_SIZE);
    toppings.forEach((meshes, i) => meshes.forEach(mesh => { mesh.visible = i === state.topping; }));
    if (state.chomp >= 0 && state.ring) {
      state.chomp += dt;
      setBites(state.chomp);
      while (state.chomped < BITES && state.chomp > state.chomped * 0.17) {
        const a = CHOMPS[state.chomped];
        spill(ring.position.x + Math.cos(a) * RING.R, ring.position.y + Math.sin(a) * RING.R, ring.position.z, 17, 2.6);
        state.chomped += 1;
      }
      if (state.chomp > BITES * 0.17 + 0.1) {
        state.ring = false;
        state.chomp = -1;
        setBites(-1);
        write({ hour: state.pending.hour, minute: state.pending.tens, price: true, ringThere: false });
      }
    }
    ring.visible = state.ring;
  };

  const drawCrumbs = dt => {
    crumbState.forEach((crumb, i) => {
      if (crumb.p.y > crumb.size * 0.6 || crumb.v.y > 0) {
        crumb.v.y -= 11 * dt;
        crumb.p.addScaledVector(crumb.v, dt);
        if (crumb.p.y < crumb.size * 0.6) {
          crumb.p.y = crumb.size * 0.6;
          crumb.v.set(crumb.v.x * 0.35, crumb.v.y < -1.4 ? -crumb.v.y * 0.25 : 0, crumb.v.z * 0.35);
        }
      }
      crumb.size += (crumb.to - crumb.size) * Math.min(1, dt * 5);
      place.position.copy(crumb.p);
      place.rotation.set(crumb.spin, crumb.spin * 2, 0);
      place.scale.set(crumb.size, crumb.size * 0.72, crumb.size * 1.2);
      place.updateMatrix();
      crumbs.setMatrixAt(i, place.matrix);
    });
    crumbs.instanceMatrix.needsUpdate = true;
  };

  return {
    scene, camera, view, box,
    get tone() { return lightAt(state.t).back; },
    name() {
      state.closed = false;
      state.chomp = -1;
      setBites(-1);
      state.topping = 0;
      inkTo.set('#ffe36b');
      crumbState.forEach(crumb => { crumb.to = 0; });
      ['h1', 'h2', 'm1'].forEach((slot, i) => showGlyph(slots[slot], 'РАН'[i]));
      showGlyph(slots.colon, '');
      showGlyph(slots.uah, '');
      bringRing(true);
      layout();
    },
    topping(index) { state.topping = index; },
    slot(slot, eaten) {
      if (state.chomp >= 0 && !eaten) state.ring = false;
      roll.to = -slot.stop * 0.42;
      inkTo.set(slot.ink);
      if (!eaten) crumbState.forEach(crumb => { crumb.to = slot.closed ? crumb.to : 0; });
      const closing = slot.closed && !state.closed;
      state.closed = slot.closed;
      write({ hour: slot.hour, minute: slot.tens, price: eaten, ringThere: !slot.closed && !eaten });
      if (closing) {
        Array.from({ length: 28 }, (_, i) => i / 28 * Math.PI * 2).forEach(a => spill(hole.x + Math.cos(a) * 0.78, 0.35, hole.z + Math.sin(a) * 0.78, 5, 0.4));
      }
    },
    eat(slot) {
      state.chomp = 0;
      state.chomped = 0;
      CHOMPS.forEach((angle, i) => {
        const local = angle - ring.rotation.z;
        biteUniforms.uBites.value[i].set(Math.cos(local) * (RING.R + 0.05), Math.sin(local) * (RING.R + 0.05), 0.08, 0);
      });
      state.pending = slot;
    },
    time(t) { state.t = t; },
    skip() {
      Object.values(slots).forEach(slot => {
        [slot.x, slot.y, slot.z, slot.size].forEach(settle);
        Object.values(slot.glyphs).forEach(glyph => settle(glyph.rise));
      });
      state.wide.to = Math.max(6.6, state.row);
      [roll, ringX, stepHeight, state.wide].forEach(settle);
      box.settle();
      ink.color.copy(inkTo);
    },
    pointer(x, y) {
      state.turn.to = x;
      state.tilt.to = y;
    },
    hits(x, y) {
      const ray = new Raycaster();
      ray.setFromCamera(new Vector2(x, y), camera);
      const reach = (ring.position.z - ray.ray.origin.z) / ray.ray.direction.z;
      const point = ray.ray.origin.clone().addScaledVector(ray.ray.direction, reach);
      return state.ring && state.chomp < 0 && Math.hypot(point.x - ring.position.x, point.y - ring.position.y) < RING_SIZE * 1.05;
    },
    frame(values) {
      box.set(values);
      const narrow = (values[2] - values[0]) / Math.max(1, values[3] - values[1]) < 1.35;
      const changed = narrow !== state.narrow;
      state.narrow = narrow;
      state.bare = !narrow && view.width < 600;
      if (changed && slots.h2.char) {
        if (!slots.uah.char && !narrow && slots.h1.char !== 'Р') showGlyph(slots.colon, ':');
        layout();
      }
    },
    draw({ dt, elapsed, fly, arrive }) {
      day.set(lightAt(state.t));
      cookie.draw(elapsed, clamp((state.t - 7) / 4) ** 1.4);
      ink.color.lerp(inkTo, 1 - Math.exp(-dt * 7));
      Object.values(slots).forEach(slot => {
        slot.group.position.set(advance(slot.x, dt), advance(slot.y, dt), advance(slot.z, dt));
        slot.group.scale.setScalar(advance(slot.size, dt));
        Object.values(slot.glyphs).forEach(({ mesh, rise }) => {
          const k = Math.max(0, advance(rise, dt));
          mesh.visible = k > 0.015;
          mesh.scale.set(0.72 + k * 0.28, k, 0.4 + k * 0.6);
        });
      });
      const height = advance(stepHeight, dt);
      step.visible = height > 0.02;
      step.scale.y = Math.max(0.01, height);
      step.position.set(0, height / 2, -5.45);
      const straight = 1 - (1 - fly) ** 3;
      drawRing(dt, elapsed, straight);
      drawCrumbs(dt);
      drink(clamp((state.t - 7) / 4), elapsed);

      hatch.open(state.closed ? 0 : fly);
      pit.open(state.closed ? fly : 0);
      pit.mesh.position.set(hole.x, 0.012, hole.z);
      pit.mesh.scale.setScalar(Math.max(0.01, clamp(fly * 4)));

      cup.visible = !state.bare;
      state.wide.to = Math.max(6.6, state.row);
      const row = advance(state.wide, dt);
      cup.position.set(state.narrow ? 1.28 : -(row / 2 + 1.3), 0, state.narrow ? 2.5 : 0.5);
      cup.scale.setScalar(state.narrow ? 0.62 : 1);
      const wide = state.narrow ? 4.7 : (state.bare ? (state.row + 0.5) / 0.98 : (row + 2.9) / 0.88);
      center.set(state.narrow || state.bare ? 0 : -1.05, state.narrow ? 1.86 : 0.78, 0);
      const distance = aimCamera(camera, view, box.step(dt), {
        target: center, size: [wide, state.narrow ? 5.5 : 3.5],
        lift: (state.narrow ? 15 : 17) * Math.PI / 180 - advance(state.tilt, dt) * 0.045, turn: advance(state.turn, dt) * 0.075,
        arrive, fly, point: state.closed ? pit.mesh.position : ring.position, end: state.closed ? 0.95 : 0.5, down: state.closed ? 1.55 : 0,
      });
      scene.fog.near = distance + 1;
      scene.fog.far = distance + 17;
    },
  };
};
