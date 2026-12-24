import {
  BoxGeometry, BufferAttribute, CanvasTexture, CapsuleGeometry, CircleGeometry, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  Scene, SphereGeometry, SRGBColorSpace, Vector3,
} from './three.min.js';
import { frameGeometry, glyphGeometry, glyphWidth, ringGeometry } from './shapes.js';
import { createBun } from './bun.js';
import { advance, aimCamera, createBox, createCup, createDay, crustMaterial, spring } from './kit.js';

const TONE = '#2ba6ea';
const LIGHT = { table: '#4fc0f7', back: TONE, sun: '#fff0d0', power: 3.6, sky: '#ffffff', fill: 1.3, height: 38, side: -38 };
const FRAME = { R: 1.42, r: 0.36 };

const angleOf = hours => Math.PI / 2 - hours / 12 * Math.PI * 2;

const bagGeometry = () => {
  const shape = new BoxGeometry(1.7, 2.3, 1, 34, 12, 8), position = shape.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i), high = (y + 1.15) / 2.3;
    position.setX(i, x * (0.94 + high * 0.08));
    position.setZ(i, z * (1 - high * 0.12) - Math.sign(z) * Math.max(0, 0.16 - Math.abs(Math.abs(x) - 0.85)) * 0.1 * high);
    if (y > 1.14) position.setY(i, y + (Math.abs((x * 10) % 1) > 0.5 ? 0.06 : -0.03));
  }
  shape.setAttribute('position', new BufferAttribute(position.array, 3));
  shape.computeVertexNormals();
  return shape;
};

const label = () => {
  const image = Object.assign(document.createElement('canvas'), { width: 512, height: 220 }), context = image.getContext('2d');
  context.lineCap = 'round';
  context.lineJoin = 'round';
  context.strokeStyle = '#2f1033';
  context.translate(14, 34);
  context.scale(1.26, 1.26);
  context.lineWidth = 28;
  context.stroke(new Path2D('M14 100V14H36a22 22 0 0 1 0 44H14M92 100 118 14 144 100M101 74H135M184 14V100M234 14V100M184 56H234'));
  context.strokeStyle = '#d9571e';
  context.beginPath();
  context.arc(322, 57, 43, 0, 7);
  context.stroke();
  const texture = new CanvasTexture(image);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

export const createFinale = kit => {
  const scene = new Scene();
  const camera = new PerspectiveCamera(28, 1, 0.1, 80);
  const day = createDay(kit, scene);
  day.sun.angle = 0.95;
  day.set(LIGHT);
  const shine = options => new MeshPhysicalMaterial({ roughness: 0.4, envMap: kit.reflections, envMapIntensity: 0.5, clearcoat: 0.4, ...options });
  const cast = object => {
    object.traverse(node => {
      if (node.isMesh) Object.assign(node, { castShadow: true, receiveShadow: true });
    });
    return object;
  };

  const clock = new Group(), face = new Group();
  const plum = shine({ color: '#2f1033' }), red = shine({ color: '#e23d4f' }), brass = shine({ color: '#ff9f1c', roughness: 0.25, envMapIntensity: 0.8, clearcoat: 1 });
  const crust = crustMaterial(kit);
  crust.color.set('#ffc890');
  clock.add(new Mesh(frameGeometry(FRAME), crust));
  const dial = new Mesh(new CircleGeometry(1.24, 72), shine({ color: '#fff6dc', roughness: 0.7, clearcoat: 0 }));
  dial.position.z = -0.05;
  const backing = new Mesh(new CylinderGeometry(1.3, 1.3, 0.1, 60), plum);
  backing.rotation.x = Math.PI / 2;
  backing.position.z = -0.12;
  const open = new Mesh(new CircleGeometry(1.05, 60, angleOf(11), Math.PI * 2 / 3), shine({ color: '#ffd94a', roughness: 0.7, clearcoat: 0 }));
  open.position.z = -0.035;
  face.add(backing, dial, open);
  Array.from({ length: 12 }, (_, i) => i + 1).forEach(hour => {
    const a = angleOf(hour), text = String(hour);
    const digits = new Group();
    const widths = [...text].map(char => glyphWidth(char) - 0.12), total = widths.reduce((sum, width) => sum + width, 0);
    let x = -total / 2;
    [...text].forEach((char, i) => {
      const mesh = new Mesh(glyphGeometry(char), hour >= 7 && hour <= 11 ? red : plum);
      mesh.position.set(x + widths[i] / 2, -1, 0);
      digits.add(mesh);
      x += widths[i];
    });
    digits.scale.setScalar(0.088);
    digits.position.set(Math.cos(a) * 0.89, Math.sin(a) * 0.89, 0);
    face.add(digits);
  });
  const hand = (length, width, material, z) => {
    const pivot = new Group(), mesh = new Mesh(new CapsuleGeometry(width, length, 8, 18), material);
    mesh.position.y = length / 2 - 0.08;
    pivot.position.z = z;
    pivot.add(mesh);
    face.add(pivot);
    return pivot;
  };
  const hourHand = hand(0.42, 0.055, plum, 0.09), minuteHand = hand(0.68, 0.04, plum, 0.17);
  const cap = new Mesh(ringGeometry(), brass);
  cap.scale.setScalar(0.1);
  cap.position.z = 0.24;
  face.add(cap);
  clock.add(face);

  const bells = [-1, 1].map(side => {
    const bell = new Group();
    bell.add(new Mesh(new SphereGeometry(0.55, 40, 22, 0, Math.PI * 2, 0, Math.PI / 2), brass));
    const knob = new Mesh(new SphereGeometry(0.1, 20, 14), brass);
    knob.position.y = 0.58;
    const stem = new Mesh(new CylinderGeometry(0.07, 0.07, 0.4, 16), plum);
    stem.position.y = -0.12;
    const rim = new Mesh(new CylinderGeometry(0.57, 0.57, 0.06, 40), brass);
    bell.add(knob, stem, rim);
    bell.position.set(side * 1.02, 1.62, 0);
    bell.rotation.z = -side * 0.55;
    clock.add(bell);
    const foot = new Mesh(new CapsuleGeometry(0.13, 0.5, 8, 18), plum);
    foot.position.set(side * 0.98, -1.68, 0);
    foot.rotation.z = side * 0.5;
    clock.add(foot);
    return bell;
  });
  const hammer = new Group(), head = new Mesh(new CapsuleGeometry(0.13, 0.26, 8, 16), red), rod = new Mesh(new CylinderGeometry(0.04, 0.04, 0.6, 12), plum);
  head.rotation.z = Math.PI / 2;
  head.position.y = 0.5;
  rod.position.y = 0.2;
  hammer.add(head, rod);
  hammer.position.y = 1.72;
  clock.add(hammer);
  clock.position.set(0, 2.02, 0);
  scene.add(cast(clock));

  const paper = new MeshStandardMaterial({ color: '#ffe36b', roughness: 0.85, bumpMap: kit.plaster, bumpScale: 0.5 });
  const bag = new Group(), sack = new Mesh(bagGeometry(), paper);
  const print = new Mesh(new PlaneGeometry(1.25, 0.54), new MeshStandardMaterial({ map: label(), transparent: true, roughness: 0.9 }));
  sack.position.y = 1.15;
  print.position.set(0, 1.62, 0.475);
  print.rotation.x = -0.028;
  bag.add(cast(sack), print);
  scene.add(bag);

  const bagel = new Group(), { spin, serve } = createBun(kit);
  bagel.add(cast(spin));
  scene.add(bagel);
  const { cup, drink } = createCup(kit);
  scene.add(cup);

  const box = createBox(), view = { width: 1, height: 1 };
  const turn = spring(0, 40, 12), tilt = spring(0, 40, 12), time = spring(8.67, 40, 11), hop = spring(0, 160, 10);
  const state = { ringing: 0 };
  const target = new Vector3();

  return {
    scene, camera, view, box, tone: TONE,
    frame: values => box.set(values),
    pointer(x, y) {
      turn.to = x;
      tilt.to = y;
    },
    serve,
    visit(minutes) { time.to = minutes / 60; },
    ring() {
      state.ringing = 1.6;
      hop.v = 5;
    },
    draw({ dt, elapsed, arrive }) {
      const sides = box.step(dt);
      const slim = sides[2] - sides[0] < (sides[3] - sides[1]) * 1.05;
      const hours = advance(time, dt);
      hourHand.rotation.z = angleOf(hours) - Math.PI / 2;
      minuteHand.rotation.z = -hours * Math.PI * 2;
      state.ringing = Math.max(0, state.ringing - dt);
      const shake = Math.min(1, state.ringing * 2) * Math.sin(elapsed * 62);
      const jump = Math.max(0, advance(hop, dt));
      clock.rotation.set(-0.06, slim ? 0 : 0.08, shake * 0.045);
      clock.position.y = 2.02 + jump * 0.12 + Math.abs(shake) * 0.03;
      hammer.rotation.z = shake * 0.55;
      bells.forEach((bell, i) => { bell.rotation.y = shake * 0.1 * (i ? 1 : -1); });
      bag.position.set(slim ? 1.42 : 2.72, jump * 0.1, slim ? 0.9 : -0.35);
      bag.rotation.y = -0.3;
      bag.scale.setScalar(slim ? 0.95 : 1.22);
      bagel.position.set(slim ? 0.42 : 1.72, slim ? 0.42 : 0.52, slim ? 2.5 : 1.75);
      bagel.scale.setScalar(slim ? 0.78 : 0.98);
      bagel.rotation.set(0.5, 0, -0.1);
      spin.rotation.y = elapsed * 0.25 + jump * 0.4;
      cup.position.set(slim ? -1.3 : -2.05, 0, slim ? 1.9 : 1.15);
      cup.scale.setScalar(slim ? 0.72 : 0.95);
      drink(0, elapsed);
      target.set(slim ? 0 : 0.3, 1.95, 0);
      const distance = aimCamera(camera, view, sides, {
        target, size: slim ? [4.3, 4.7] : [7.1, 4.5], lift: 0.19 - advance(tilt, dt) * 0.04, turn: advance(turn, dt) * 0.09, arrive,
      });
      scene.fog.near = distance + 2;
      scene.fog.far = distance + 18;
    },
  };
};
