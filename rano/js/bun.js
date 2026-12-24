import { CylinderGeometry, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial } from './three.min.js';
import { RING, creamGeometry, cutGeometry, halfGeometry, leafGeometry, salmonGeometry, sliceTextures } from './shapes.js';
import { FILLINGS, TOPPINGS } from './morning.js';
import { createToppings, crustMaterial, patchRing, spring } from './kit.js';

const THICK = { cream: 0.13, leaf: 0.07, cucumber: 0.1, tomato: 0.12, egg: 0.12, salmon: 0.15 };
const LEVEL = 'uniform float uLevel;\n';
const POUR = 'if(vRing.y<uLevel+0.05*sin(vRing.x*8.0+1.0)+0.03*sin(vRing.x*19.0))discard;';

const createLayers = ({ reflections }) => {
  const food = options => new MeshPhysicalMaterial({ roughness: 0.42, envMap: reflections, envMapIntensity: 0.4, clearcoat: 0.45, clearcoatRoughness: 0.3, ...options });
  const slice = (kind, count, radius, height, skin, tilt) => {
    const texture = sliceTextures[kind]();
    const face = food({ map: texture }), side = food({ color: skin });
    const shape = new CylinderGeometry(radius, radius, height, 40);
    return () => {
      const group = new Group();
      Array.from({ length: count }, (_, i) => i / count * Math.PI * 2 + 0.3).forEach((a, i) => {
        const mesh = new Mesh(shape, [side, face, face]);
        mesh.position.set(Math.cos(a) * RING.R * 1.04, 0, Math.sin(a) * RING.R * 1.04);
        mesh.rotation.set(Math.cos(a) * tilt, i * 1.7, Math.sin(a) * tilt);
        group.add(mesh);
      });
      return group;
    };
  };
  const cream = [creamGeometry(), food({ color: '#fffaf0', roughness: 0.5 })];
  const leaf = [leafGeometry(), food({ color: '#7fc53a', roughness: 0.55, side: DoubleSide, clearcoat: 0.2 })];
  const fish = [salmonGeometry(), food({ map: sliceTextures.salmon(), side: DoubleSide, roughness: 0.3 })];
  return {
    cream: () => new Group().add(new Mesh(...cream)),
    leaf: () => new Group().add(new Mesh(...leaf)),
    salmon: () => {
      const group = new Group();
      Array.from({ length: 7 }, (_, i) => i / 7 * Math.PI * 2).forEach((a, i) => {
        const mesh = new Mesh(...fish);
        mesh.position.set(Math.cos(a) * RING.R * 1.06, (i % 2) * 0.03, Math.sin(a) * RING.R * 1.06);
        mesh.rotation.set(0, -a + Math.PI / 2 + 0.35, 0.1);
        group.add(mesh);
      });
      return group;
    },
    cucumber: slice('cucumber', 8, 0.31, 0.055, '#3f7f27', 0.16),
    tomato: slice('tomato', 6, 0.4, 0.085, '#c91d14', 0.12),
    egg: slice('egg', 6, 0.36, 0.09, '#fffaf0', 0.14),
  };
};

export const createBun = kit => {
  const spin = new Group(), upper = new Group(), lower = new Group();
  spin.add(upper, lower);
  upper.rotation.x = -Math.PI / 2;
  lower.rotation.x = -Math.PI / 2;
  const crust = crustMaterial(kit);
  crust.color.set('#ffd2a0');
  const crumb = new MeshStandardMaterial({ color: '#ffe7b8', roughness: 0.95, bumpMap: kit.grain, bumpScale: 5, side: DoubleSide });
  const cut = cutGeometry();
  [[upper, true], [lower, false]].forEach(([half, top]) => {
    const shell = new Mesh(halfGeometry(top), crust), face = new Mesh(cut, crumb);
    shell.castShadow = true;
    [shell, face].forEach(mesh => { mesh.receiveShadow = true; });
    half.add(shell, face);
  });

  const levels = TOPPINGS.map(() => ({ value: 1.4 }));
  const pour = (material, position, index) => patchRing(material, position, POUR, { uLevel: levels[index] }, LEVEL);
  const toppings = createToppings(kit, pour, 1.42);
  toppings.flat().forEach(mesh => upper.add(mesh));
  const make = createLayers(kit);
  const fillings = FILLINGS.map(filling => {
    const total = filling.layers.reduce((sum, name) => sum + THICK[name], 0);
    let base = 0;
    const layers = filling.layers.map((name, i) => {
      const group = make[name]();
      group.traverse(node => {
        node.castShadow = Boolean(node.isMesh);
        node.receiveShadow = Boolean(node.isMesh);
      });
      group.rotation.y = i * 0.7;
      spin.add(group);
      const layer = { group, base: base + THICK[name] / 2, on: spring(0, 120, 15), delay: 0 };
      base += THICK[name];
      return layer;
    });
    return { layers, total };
  });

  const serve = (topping, filling) => {
    levels.forEach((level, i) => { level.value = i === topping ? -1.4 : 1.4; });
    toppings.forEach((meshes, i) => meshes.forEach(mesh => { mesh.visible = i === topping; }));
    fillings.forEach(({ layers }, i) => layers.forEach(({ group, base }) => {
      group.visible = i === filling;
      group.position.y = base;
    }));
    upper.position.y = fillings[filling].total;
  };
  return { spin, upper, lower, levels, toppings, fillings, serve };
};
