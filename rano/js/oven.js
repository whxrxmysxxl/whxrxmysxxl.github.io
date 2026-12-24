import {
  CircleGeometry, CylinderGeometry, Color, Fog, Group, HemisphereLight, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera,
  PlaneGeometry, PointLight, Scene, ShaderMaterial, SphereGeometry, SpotLight, Vector3, AdditiveBlending, BackSide,
} from './three.min.js';
import { brickTexture, ringGeometry, random } from './shapes.js';
import { advance, aimCamera, clamp, createBox, createHole, crustMaterial, mix, smooth, spring } from './kit.js';

const TONE = '#2b0b12';
const SPOTS = [[0, 1.7], [-2.35, 1.0], [2.35, 1.05], [-1.2, -0.75], [1.25, -0.7], [-3.4, -1.15], [3.45, -1.1]];

const flameMaterial = seed => new ShaderMaterial({
  transparent: true, depthWrite: false, blending: AdditiveBlending,
  uniforms: { time: { value: 0 }, heat: { value: 1 }, seed: { value: seed } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader: `varying vec2 vUv;uniform float time,heat,seed;
  float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float f(vec2 p){return n(p)*0.55+n(p*2.1+3.7)*0.3+n(p*4.3+8.1)*0.15;}
  void main(){
    vec2 p=vUv;float x=(p.x-0.5)*2.0;
    float sway=(f(vec2(p.x*2.0+seed,p.y*1.3-time*0.9))-0.5)*0.7*p.y;
    float tongues=f(vec2((x+sway)*3.2+seed*3.0,p.y*1.6-time*1.7));
    float top=(0.42+tongues*0.75)*heat*(1.0-x*x*0.85);
    float body=smoothstep(top,top*0.35,p.y)*smoothstep(1.0,0.7,abs(x+sway*0.5));
    float core=smoothstep(top*0.72,0.0,p.y+abs(x)*0.25);
    vec3 color=mix(vec3(1.0,0.16,0.02),vec3(1.0,0.55,0.08),core);
    color=mix(color,vec3(1.0,0.9,0.45),smoothstep(0.55,1.0,core));
    gl_FragColor=vec4(color*1.5,body*(0.55+core*0.45)*smoothstep(0.0,0.05,p.y));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});

export const createOven = kit => {
  const scene = new Scene();
  scene.background = new Color(TONE);
  scene.fog = new Fog(TONE, 9, 26);
  const camera = new PerspectiveCamera(34, 1, 0.1, 60);
  const bricks = brickTexture();
  bricks.repeat.set(3, 1.4);
  const wall = new Mesh(new SphereGeometry(8, 72, 40), new MeshStandardMaterial({ map: bricks, bumpMap: bricks, bumpScale: 3, roughness: 0.95, side: BackSide }));
  wall.scale.set(1, 0.74, 1);
  wall.position.y = -0.4;
  const stones = brickTexture();
  stones.repeat.set(1.3, 2.6);
  const floor = new Mesh(new CircleGeometry(9, 60), new MeshStandardMaterial({ map: stones, bumpMap: stones, bumpScale: 2, roughness: 0.9, color: '#d8b0a0' }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(wall, floor);

  const fire = new SpotLight('#ff9440', 60, 0, 1.25, 0.5, 0);
  fire.position.set(0, 3.1, -5.2);
  fire.target.position.set(0, 0, 3);
  fire.castShadow = true;
  fire.shadow.mapSize.set(1024, 1024);
  fire.shadow.camera.near = 0.5;
  fire.shadow.camera.far = 20;
  fire.shadow.radius = 5;
  fire.shadow.bias = -0.002;
  const glow = new PointLight('#ff6a22', 40, 0, 1.4);
  glow.position.set(0, 1.4, -3.4);
  const mouth = new PointLight('#ffb37a', 26, 0, 1.6);
  mouth.position.set(-3, 3.4, 5.5);
  scene.add(fire, fire.target, glow, mouth, new HemisphereLight('#ff9a6a', '#7a2417', 0.7));

  const flames = [[0, -4.6, 5.4, 4.2, 1], [-1.2, -4.1, 3.4, 2.7, 4], [1.4, -4.0, 3.2, 2.5, 7]].map(([x, z, width, height, seed]) => {
    const mesh = new Mesh(new PlaneGeometry(width, height), flameMaterial(seed));
    mesh.position.set(x, height / 2 + 0.05, z);
    mesh.renderOrder = 2;
    scene.add(mesh);
    return mesh;
  });
  const bark = new MeshStandardMaterial({ color: '#2b1410', emissive: '#ff4a12', emissiveIntensity: 0.35, roughness: 1, bumpMap: kit.grain, bumpScale: 6 });
  [[-1.2, 0.3, -4.2, 0.5], [1.1, 0.3, -4.1, -0.45], [0, 0.72, -4.3, 0.08], [0.3, 0.28, -3.7, -0.12]].forEach(([x, y, z, turn]) => {
    const log = new Mesh(new CylinderGeometry(0.27, 0.31, 2.7, 18), bark);
    log.position.set(x, y, z);
    log.rotation.set(0, turn, Math.PI / 2);
    scene.add(log);
  });

  const dough = new Color('#f7e2b6');
  const shape = ringGeometry();
  const bagels = SPOTS.map(([x, z], i) => {
    const bake = { value: 0 };
    const material = crustMaterial(kit);
    material.envMapIntensity = 0.25;
    material.onBeforeCompile = shader => {
      shader.uniforms.uBake = bake;
      shader.uniforms.uDough = { value: dough };
      shader.fragmentShader = `uniform float uBake;uniform vec3 uDough;\n${shader.fragmentShader}`.replace('#include <color_fragment>', 'vec3 baked=mix(uDough,vColor.rgb*vec3(1.05,1.0,1.0),smoothstep(0.0,1.0,uBake+(uDough.b-vColor.b)*0.35*uBake));diffuseColor.rgb*=baked*(1.0-0.55*max(0.0,uBake-1.0));');
    };
    material.customProgramCacheKey = () => 'bake';
    const group = new Group(), mesh = new Mesh(shape, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    group.position.set(x, 0.34, z);
    group.rotation.set(-Math.PI / 2, 0, i * 1.3);
    scene.add(group);
    return { group, bake, x, z, turn: i * 1.3, ahead: clamp((1.7 - z) * 0.09) };
  });
  const hatch = createHole(0.345);
  bagels[0].group.add(hatch.mesh);

  const next = random(53), place = new Object3D();
  const embers = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial({ color: new Color(3, 1.1, 0.25) }), 70);
  embers.frustumCulled = false;
  const sparks = Array.from({ length: 70 }, () => ({ x: next() * 5 - 2.5, z: -4 + next() * 5.5, phase: next(), speed: 0.12 + next() * 0.2, size: 0.012 + next() * 0.022 }));
  scene.add(embers);

  const box = createBox(), view = { width: 1, height: 1 }, blow = spring(0, 26, 7), turn = spring(0, 40, 12), tilt = spring(0, 40, 12);
  const state = { extra: 0 };
  const target = new Vector3(0, 0.75, 0.2), hero = new Vector3();

  return {
    scene, camera, view, box, tone: TONE,
    frame: values => box.set(values),
    pointer(x, y) {
      turn.to = x;
      tilt.to = y;
    },
    stoke() {
      blow.v += 9;
      state.extra = Math.min(0.5, state.extra + 0.18);
    },
    draw({ dt, elapsed, fly, arrive, q }) {
      const gust = Math.max(0, advance(blow, dt));
      state.extra = Math.max(0, state.extra - dt * 0.02);
      const flicker = 1 + Math.sin(elapsed * 11) * 0.04 + Math.sin(elapsed * 17.3) * 0.05 + Math.sin(elapsed * 4.1) * 0.06;
      flames.forEach(({ material }) => {
        material.uniforms.time.value = elapsed * (1 + gust * 0.05);
        material.uniforms.heat.value = 0.92 + gust * 0.32;
      });
      fire.intensity = 6 * flicker * (1 + gust * 0.7);
      glow.intensity = 46 * flicker * (1 + gust * 0.8);
      const baked = smooth(0.06, 0.66, q) + state.extra * smooth(0.05, 0.3, q);
      const up = smooth(0.66, 0.94, q);
      bagels.forEach(({ group, bake, x, z, turn: spin, ahead }, i) => {
        bake.value = clamp(baked * (1 + ahead) - (1 - ahead) * 0.04, 0, 1.28);
        const puff = 0.84 + Math.min(1, baked) * 0.2;
        const lift = i ? 0 : up;
        group.scale.setScalar(puff);
        group.position.set(x, mix(0.3 * puff, 1.55 + Math.sin(elapsed * 1.6) * 0.04, lift), mix(z, 2.2, lift));
        group.rotation.set(mix(-Math.PI / 2, 0, lift), 0, spin + lift * 1.4);
      });
      sparks.forEach((spark, i) => {
        const k = (elapsed * spark.speed * (1 + gust * 0.1) + spark.phase) % 1;
        place.position.set(spark.x + Math.sin(k * 9 + i) * 0.35, 0.3 + k * 4.4, spark.z);
        place.scale.setScalar(spark.size * Math.sin(k * Math.PI) * (1 + gust * 0.8));
        place.updateMatrix();
        embers.setMatrixAt(i, place.matrix);
      });
      embers.instanceMatrix.needsUpdate = true;
      hatch.open(fly);
      hero.copy(bagels[0].group.position);
      const slim = view.width < view.height;
      aimCamera(camera, view, box.step(dt), {
        target, size: slim ? [4.6, 4.8] : [8.2, 4.7], lift: 0.4 - q * 0.12 - advance(tilt, dt) * 0.04, turn: advance(turn, dt) * 0.09 + Math.sin(elapsed * 0.25) * 0.03,
        arrive, fly, point: hero, end: 0.5,
      });
    },
  };
};
