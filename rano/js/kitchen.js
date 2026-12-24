import { BoxGeometry, Color, Group, InstancedMesh, MeshStandardMaterial, Object3D, PerspectiveCamera, Scene, SphereGeometry, Vector3 } from './three.min.js';
import { RING, random } from './shapes.js';
import { FILLINGS, TOPPINGS } from './morning.js';
import { createBun } from './bun.js';
import { advance, aimCamera, clamp, createBox, createDay, createHole, mix, smooth, spring } from './kit.js';

const DROPS = 260;
const CENTER = 1.45;
const SCALE = 1.18;
const LIGHT = { sun: '#fff1da', power: 3.6, sky: '#ffffff', fill: 1.35, height: 44, side: -34 };

export const createKitchen = kit => {
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  const day = createDay(kit, scene);
  const bun = new Group();
  const { spin, upper, levels, toppings, fillings } = createBun(kit);
  scene.add(bun);
  bun.add(spin);
  bun.scale.setScalar(SCALE);
  bun.position.y = CENTER;

  const hatch = createHole(0.35);
  hatch.mesh.position.z = 0.02;
  upper.add(hatch.mesh);

  const next = random(97), place = new Object3D();
  const seedPaint = new MeshStandardMaterial({ roughness: 0.6 });
  const rain = new InstancedMesh(new SphereGeometry(1, 8, 6), seedPaint, DROPS);
  const cubes = new InstancedMesh(new BoxGeometry(1.5, 1.5, 1.5), seedPaint, DROPS);
  const drops = Array.from({ length: DROPS }, () => ({ p: new Vector3(0, -9, 0), v: new Vector3(), turn: next() * 6, size: 0, stuck: true }));
  [rain, cubes].forEach(mesh => {
    drops.forEach((_, i) => mesh.setColorAt(i, new Color(TOPPINGS[0].ink)));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  });

  const box = createBox(), view = { width: 1, height: 1 };
  const turn = spring(0, 40, 12), tilt = spring(0, 40, 12), squash = spring(1, 260, 9), thickness = spring(0, 120, 16), roll = spring(0, 60, 14);
  const state = { topping: 0, filling: 0, rained: false, poured: 9, closed: 0, drag: 0, laying: 0 };
  const table = new Color(TOPPINGS[0].table), back = new Color(TOPPINGS[0].back), tableTo = new Color(), backTo = new Color();
  const target = new Vector3(), hero = new Vector3();

  const shower = () => {
    const paint = new Color(TOPPINGS[state.topping].ink), dark = new Color(state.topping === 2 ? '#6d3a12' : TOPPINGS[state.topping].ink);
    state.poured = 0;
    drops.forEach((drop, i) => {
      drop.p.set((next() - 0.5) * 3.4, 4.6 + next() * 6.5, (next() - 0.45) * 1.1);
      drop.v.set((next() - 0.5) * 0.5, -3 - next() * 2, (next() - 0.5) * 0.4);
      drop.size = (state.topping === 0 ? 0.026 : 0.036) * (0.8 + next() * 0.6);
      drop.stuck = false;
      [rain, cubes].forEach(mesh => mesh.setColorAt(i, i % 3 ? paint : dark));
    });
    rain.instanceColor.needsUpdate = true;
    cubes.instanceColor.needsUpdate = true;
  };

  const moveDrops = dt => {
    const cube = state.topping >= 2;
    rain.visible = !cube;
    cubes.visible = cube;
    drops.forEach((drop, i) => {
      if (!drop.stuck) {
        drop.v.y -= 9 * dt;
        drop.p.addScaledVector(drop.v, dt);
        const x = drop.p.x, y = drop.p.y - CENTER, reach = Math.hypot(x, y) || 1;
        const off = Math.hypot(reach - RING.R * SCALE, drop.p.z);
        if (off < RING.r * SCALE && state.laying < 0.1) {
          const nx = x / reach * Math.sign(reach - RING.R * SCALE || 1), ny = y / reach * Math.sign(reach - RING.R * SCALE || 1);
          drop.p.addScaledVector(hero.set(nx, ny, drop.p.z), RING.r * SCALE - off + 0.02);
          drop.v.set(nx * 1.5 + drop.v.x * 0.4, Math.abs(ny) * 1.3 * next(), drop.p.z * 1.6 + (next() - 0.4));
        }
        if (drop.p.y < drop.size) {
          drop.p.y = drop.size;
          drop.stuck = Math.abs(drop.v.y) < 2;
          drop.v.set(drop.v.x * 0.5, -drop.v.y * 0.22, drop.v.z * 0.5);
        }
      }
      place.position.copy(drop.p);
      place.rotation.set(drop.turn + drop.p.y * 3, drop.turn * 2, drop.p.y * 2);
      place.scale.set(drop.size, drop.size * (state.topping === 1 ? 1.7 : 1), drop.size * 0.8);
      place.updateMatrix();
      rain.setMatrixAt(i, place.matrix);
      cubes.setMatrixAt(i, place.matrix);
    });
    rain.instanceMatrix.needsUpdate = true;
    cubes.instanceMatrix.needsUpdate = true;
  };

  const drawLayers = (dt, spread, shown) => {
    fillings.forEach(({ layers }, index) => layers.forEach((layer, i) => {
      const chosen = index === state.filling && shown;
      layer.on.to = chosen && spread.arrive > i * 0.2 ? 1 : 0;
      const k = clamp(advance(layer.on, dt), 0, 1.2);
      layer.group.visible = k > 0.02;
      layer.group.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k));
      layer.group.position.y = layer.base + spread.gap * (i + 1) + (1 - k) * 0.9;
    }));
  };

  return {
    scene, camera, view, box,
    get tone() { return `#${back.getHexString()}`; },
    frame: values => box.set(values),
    pointer(x, y) {
      turn.to = x;
      tilt.to = y;
    },
    drag(amount) { state.drag += amount; },
    topping(index) {
      state.topping = index;
      shower();
    },
    filling(index) { state.filling = index; },
    skip() {
      box.settle();
      state.rained = true;
      state.poured = 9;
      table.set(TOPPINGS[state.topping].table);
      back.set(TOPPINGS[state.topping].back);
    },
    draw({ dt, elapsed, fly, arrive, dress, stuff, still }) {
      if (dress > 0.02 && dress < 0.98 && !state.rained) {
        state.rained = true;
        shower();
      }
      if (dress >= 0.98 && !state.rained) {
        state.rained = true;
        state.poured = 9;
      }
      if (dress <= 0) state.rained = false;
      const laying = smooth(0.0, 0.16, stuff);
      state.laying = laying;
      const pick = laying > 0.5 ? FILLINGS[state.filling] : TOPPINGS[state.topping];
      const pace = still ? 1 : 1 - Math.exp(-dt * 5);
      table.lerp(tableTo.set(pick.table), pace);
      back.lerp(backTo.set(pick.back), pace);
      day.set({ ...LIGHT, table, back });

      state.poured += dt;
      levels.forEach((level, i) => {
        const wanted = i === state.topping && state.rained ? mix(1.4, -1.4, clamp((state.poured - 0.75) / 1.5)) : 1.4;
        level.value = i === state.topping || level.value > 1.35 ? wanted : Math.min(1.4, level.value + dt * 5);
      });
      if (dress <= 0) levels.forEach(level => { level.value = 1.4; });
      toppings.forEach((meshes, i) => meshes.forEach(mesh => { mesh.visible = levels[i].value < 1.35; }));
      moveDrops(dt);

      const shut = smooth(0.66, 0.8, stuff), open = smooth(0.12, 0.3, stuff);
      if (shut > 0.97 && !state.closed) squash.v = -7;
      state.closed = shut > 0.97;
      const spread = { arrive: clamp((stuff - 0.16) / 0.3) * 1.2 + (shut > 0 ? 1 : 0), gap: open * (1 - shut) * 0.34 };
      const count = FILLINGS[state.filling].layers.length;
      drawLayers(dt, spread, stuff > 0.14);
      thickness.to = fillings[state.filling].total * smooth(0.14, 0.3, stuff);
      const lid = advance(thickness, dt) + spread.gap * (count + 1);
      upper.position.y = lid;
      upper.children[1].visible = lid > 0.02;
      const middle = lid / 2;
      spin.position.y = -middle;

      const stand = Math.max(1 - laying, smooth(0, 0.45, fly));
      const press = clamp(advance(squash, dt), 0.7, 1.3);
      bun.scale.set(SCALE * (2 - press) ** 0.5, SCALE * mix(press, 1, stand), SCALE * (2 - press) ** 0.5);
      bun.rotation.x = mix(0.46, Math.PI / 2, stand);
      const sway = Math.sin(elapsed * 0.9) * 0.14 + state.drag * 0.006;
      bun.rotation.y = sway * stand * (1 - smooth(0, 0.4, fly));
      state.drag *= laying > 0.5 ? 1 : Math.exp(-dt * 1.6);
      roll.to = laying * (stuff * 2.6 + state.drag * 0.008);
      spin.rotation.y = advance(roll, dt) + laying * elapsed * 0.12 * (1 - fly);
      bun.position.y = CENTER + Math.sin(elapsed * 1.3) * 0.035 + laying * 0.35;
      bun.updateMatrixWorld();
      hatch.open(fly);
      hatch.mesh.getWorldPosition(hero);
      target.set(0, mix(CENTER - 0.1, CENTER + 0.32, laying), 0);
      const distance = aimCamera(camera, view, box.step(dt), {
        target, size: laying > 0.02 ? [mix(2.9, 3.6, laying), mix(3.0, 3.6, laying) + spread.gap * 4.6] : [2.9, 3.0],
        lift: 0.2 - advance(tilt, dt) * 0.05, turn: advance(turn, dt) * 0.1, arrive, fly, point: hero, end: 0.55,
      });
      scene.fog.near = distance + 1;
      scene.fog.far = distance + 14;
    },
  };
};
