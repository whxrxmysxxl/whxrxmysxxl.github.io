import { HalfFloatType, NeutralToneMapping, PCFShadowMap, SRGBColorSpace, WebGLRenderTarget, WebGLRenderer } from './three.min.js';
import { createKit, portal } from './kit.js';
import { createTable } from './table.js';
import { createOven } from './oven.js';
import { createKitchen } from './kitchen.js';
import { createFinale } from './finale.js';

const MAKERS = { table: createTable, oven: createOven, kitchen: createKitchen, finale: createFinale };

export const createStage = canvas => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  const kit = createKit(renderer);
  const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, colorSpace: SRGBColorSpace });
  target.isXRRenderTarget = true;
  portal.map.value = target.texture;
  const worlds = {}, ready = new Set(), size = { width: 1, height: 1 };

  const world = name => {
    if (!worlds[name]) {
      worlds[name] = MAKERS[name](kit);
      Object.assign(worlds[name].view, size);
    }
    return worlds[name];
  };

  const paint = (name, shot, into = null) => {
    world(name).draw(shot);
    renderer.setRenderTarget(into);
    renderer.render(world(name).scene, world(name).camera);
    renderer.setRenderTarget(null);
  };

  const warm = name => {
    const { scene, camera } = world(name), hidden = [];
    scene.traverse(node => node.visible || hidden.push(node));
    hidden.forEach(node => { node.visible = true; });
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    hidden.forEach(node => { node.visible = false; });
  };

  return {
    world,
    paint,
    ready,
    live: name => worlds[name],
    peek: (name, shot) => paint(name, shot, target),
    async prepare(name, shot) {
      const { scene, camera, draw } = world(name);
      draw(shot);
      await renderer.compileAsync(scene, camera);
      warm(name);
      ready.add(name);
    },
    resize(width, height, density) {
      Object.assign(size, { width, height });
      renderer.setPixelRatio(density);
      renderer.setSize(width, height, false);
      const across = Math.round(width * density), down = Math.round(height * density);
      target.setSize(across, down);
      portal.size.value.set(across, down);
      Object.values(worlds).forEach(({ view }) => Object.assign(view, size));
    },
  };
};
