import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Procedural supply crate: geometry and textures built in code, no GLB.
 * Reconstructed from fixed-camera renders of attached_assets/models/crate.glb
 * following the img2threejs procedural pass order (blockout, structure, form,
 * material, surface). Approximate by design: silhouette, proportions and
 * materials match the reference; plank-level detail is generated from `seed`.
 *
 * Local space: 1 x 0.453 x 0.547 m, base centred on the origin, +Z is the latch side.
 * Parts are named; `userData.sockets` gives attachment points.
 */
export type CrateOptions = {
  /** Picks plank layout, stains and wear. Same seed, same crate. */
  seed?: number;
  /** 0 = fresh, 1 = heavily weathered. */
  wear?: number;
  /** Strap colour (the reference uses olive webbing). */
  strapColor?: THREE.ColorRepresentation;
};

const W = 1, H = 0.453, D = 0.547;
const LID_Y = H * 0.7; // seam between body and lid
const TEX_M = 0.5; // one texture tile covers this many metres

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Box whose UVs are in metres / TEX_M, so texture density is the same on every face. */
function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, uvShift = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z (4 vertices each).
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) {
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * dims[f][0] / TEX_M + uvShift + f * 0.37, uv.getY(k) * dims[f][1] / TEX_M + uvShift * 0.61);
    }
  }
  g.translate(x, y, z);
  return g;
}

function woodTexture(seed: number, wear: number) {
  const r = rng(seed);
  const S = 512;
  const color = document.createElement('canvas');
  const bump = document.createElement('canvas');
  color.width = color.height = bump.width = bump.height = S;
  const c = color.getContext('2d')!;
  const b = bump.getContext('2d')!;
  const planks = 5;
  const ph = S / planks;
  for (let p = 0; p < planks; p++) {
    const y = p * ph;
    const hue = 30 + r() * 8;
    const light = 43 - wear * 9 + (r() - 0.5) * 14;
    c.fillStyle = `hsl(${hue}, ${32 - wear * 12}%, ${light}%)`;
    c.fillRect(0, y, S, ph);
    b.fillStyle = `rgb(${150 + r() * 30 | 0},0,0)`;
    b.fillRect(0, y, S, ph);
    // grain: long thin streaks along the plank
    for (let i = 0; i < 90; i++) {
      const gy = y + r() * ph;
      const gx = r() * S;
      const len = 60 + r() * 260;
      const dark = r() < 0.6;
      c.strokeStyle = dark ? `rgba(40,24,10,${0.08 + r() * 0.16})` : `rgba(255,226,170,${0.05 + r() * 0.12})`;
      c.lineWidth = 0.6 + r() * 1.8;
      c.beginPath();
      c.moveTo(gx, gy);
      c.bezierCurveTo(gx + len * 0.3, gy + (r() - 0.5) * 5, gx + len * 0.7, gy + (r() - 0.5) * 5, gx + len, gy + (r() - 0.5) * 3);
      c.stroke();
      if (dark) {
        b.strokeStyle = 'rgba(60,0,0,.35)';
        b.lineWidth = c.lineWidth;
        b.beginPath();
        b.moveTo(gx, gy);
        b.lineTo(gx + len, gy);
        b.stroke();
      }
    }
    // board ends: one or two vertical joints per plank
    const joints = 1 + (r() < 0.5 ? 1 : 0);
    for (let j = 0; j < joints; j++) {
      const jx = r() * S;
      c.fillStyle = 'rgba(20,12,6,.7)';
      c.fillRect(jx, y + 2, 2.5, ph - 4);
      b.fillStyle = 'rgb(20,0,0)';
      b.fillRect(jx, y, 3, ph);
    }
    // gap between planks
    c.fillStyle = 'rgba(16,10,5,.85)';
    c.fillRect(0, y, S, 3);
    b.fillStyle = 'rgb(0,0,0)';
    b.fillRect(0, y, S, 4);
    c.fillStyle = 'rgba(255,235,190,.10)';
    c.fillRect(0, y + 3, S, 2);
  }
  // stains, scorch marks and sun-bleached patches
  const blotches = Math.round(18 + wear * 46);
  for (let i = 0; i < blotches; i++) {
    const x = r() * S, y = r() * S, rad = 14 + r() * 60;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    const dark = r() < 0.62;
    g.addColorStop(0, dark ? `rgba(30,18,8,${0.18 + wear * 0.3 * r()})` : `rgba(240,215,170,${0.12 + wear * 0.2 * r()})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.save();
    c.translate(x, y);
    c.scale(1 + r() * 2.2, 0.5 + r() * 0.5);
    c.translate(-x, -y);
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    c.restore();
  }
  // faint olive overspray, as on the reference
  for (let i = 0; i < 6; i++) {
    c.fillStyle = `rgba(96,104,48,${0.05 + r() * 0.07})`;
    c.fillRect(r() * S, r() * S, 40 + r() * 160, 10 + r() * 50);
  }
  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bump);
  for (const t of [map, bumpMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }
  return { map, bumpMap };
}

function metalTexture(seed: number, wear: number) {
  const r = rng(seed + 101);
  const S = 256;
  const cv = document.createElement('canvas');
  cv.width = cv.height = S;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#6c7075';
  c.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.07})` : `rgba(0,0,0,${r() * 0.12})`;
    c.fillRect(r() * S, r() * S, 1 + r() * 26, 1 + r() * 2);
  }
  for (let i = 0; i < 10 + wear * 30; i++) {
    const x = r() * S, y = r() * S, rad = 6 + r() * 26;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(96,58,30,${0.2 + wear * 0.35 * r()})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const map = new THREE.CanvasTexture(cv);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return map;
}

function mesh(name: string, parts: THREE.BufferGeometry[], material: THREE.Material) {
  const geometry = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
  parts.forEach((g) => g.dispose());
  const m = new THREE.Mesh(geometry, material);
  m.name = name;
  m.castShadow = m.receiveShadow = true;
  return m;
}

export function createCrate({ seed = 1, wear = 0.7, strapColor = '#565a2e' }: CrateOptions = {}): THREE.Group {
  const r = rng(seed + 7);
  const group = new THREE.Group();
  group.name = 'crate';

  const wood = woodTexture(seed, wear);
  const woodMat = new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 1.6, roughness: 0.86, metalness: 0 });
  const frameMat = new THREE.MeshStandardMaterial({ map: wood.map, bumpMap: wood.bumpMap, bumpScale: 1.2, color: '#dccbb0', roughness: 0.9 });
  const metalMat = new THREE.MeshStandardMaterial({ map: metalTexture(seed, wear), roughness: 0.5, metalness: 0.85 });
  const strapMat = new THREE.MeshStandardMaterial({ color: strapColor, roughness: 0.95 });

  // --- Blockout + structure: body, lid, recessed seam -----------------------
  const inset = 0.014; // panels sit inside the frame
  const body: THREE.BufferGeometry[] = [
    box(W - inset * 2, LID_Y - 0.006, D - inset * 2, 0, (LID_Y - 0.006) / 2, 0, r()),
    box(W - inset * 2, H - LID_Y - 0.006, D - inset * 2, 0, LID_Y + 0.006 + (H - LID_Y - 0.006) / 2, 0, r()),
  ];
  group.add(mesh('panels', body, woodMat));

  // --- Form: frame rails on every edge, slightly proud of the panels --------
  const t = 0.038; // rail thickness
  const rails: THREE.BufferGeometry[] = [];
  const edgeY = [t / 2, LID_Y - t / 2 - 0.004, LID_Y + t / 2 + 0.008, H - t / 2];
  for (const y of edgeY) {
    for (const sz of [-1, 1]) rails.push(box(W, t, t, 0, y, sz * (D / 2 - t / 2), r()));
    for (const sx of [-1, 1]) rails.push(box(t, t, D - t * 2, sx * (W / 2 - t / 2), y, 0, r()));
  }
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      rails.push(box(t, LID_Y - 0.004, t, sx * (W / 2 - t / 2), (LID_Y - 0.004) / 2, sz * (D / 2 - t / 2), r()));
      rails.push(box(t, H - LID_Y - 0.008, t, sx * (W / 2 - t / 2), LID_Y + 0.008 + (H - LID_Y - 0.008) / 2, sz * (D / 2 - t / 2), r()));
    }
  }
  // two battens across the lid and down the long sides, under the straps
  const battenX = [-W * 0.2, W * 0.2];
  for (const x of battenX) {
    rails.push(box(0.05, 0.012, D - t * 2, x, H + 0.002, 0, r()));
    for (const sz of [-1, 1]) rails.push(box(0.05, LID_Y - t * 2, 0.012, x, LID_Y / 2, sz * (D / 2 - inset + 0.004), r()));
  }
  group.add(mesh('frame', rails, frameMat));

  // --- Hardware: corner caps, latches, handles, rivets -----------------------
  const metal: THREE.BufferGeometry[] = [];
  const cap = 0.07, capT = 0.008;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const [y0, dir] of [[0, 1], [H, -1], [LID_Y - 0.004, -1], [LID_Y + 0.008, 1]] as const) {
        const tall = y0 === 0 || y0 === H ? cap : cap * 0.62;
        const cy = y0 + dir * tall / 2;
        // three plates wrapping the corner
        metal.push(box(capT, tall, cap, sx * (W / 2 + capT / 2 - 0.001), cy, sz * (D / 2 - cap / 2 + capT)));
        metal.push(box(cap, tall, capT, sx * (W / 2 - cap / 2 + capT), cy, sz * (D / 2 + capT / 2 - 0.001)));
        if (y0 === 0 || y0 === H) metal.push(box(cap, capT, cap, sx * (W / 2 - cap / 2 + capT), y0 === 0 ? capT / 2 : H + capT / 2 - 0.001, sz * (D / 2 - cap / 2 + capT)));
      }
    }
  }
  // latches on the +Z side: hasp plate on the lid, staple on the body
  const latchX = [-W * 0.31, W * 0.31];
  for (const x of latchX) {
    metal.push(box(0.07, 0.085, 0.01, x, LID_Y + 0.045, D / 2 + 0.006));
    metal.push(box(0.05, 0.075, 0.016, x, LID_Y - 0.03, D / 2 + 0.012));
    metal.push(box(0.085, 0.016, 0.022, x, LID_Y + 0.004, D / 2 + 0.016));
    const pin = new THREE.CylinderGeometry(0.009, 0.009, 0.075, 8);
    pin.rotateZ(Math.PI / 2);
    pin.translate(x, LID_Y - 0.062, D / 2 + 0.022);
    metal.push(pin);
  }
  // hinges on the -Z side
  for (const x of latchX) {
    metal.push(box(0.09, 0.05, 0.008, x, LID_Y + 0.03, -D / 2 - 0.005));
    metal.push(box(0.09, 0.05, 0.008, x, LID_Y - 0.03, -D / 2 - 0.005));
    const knuckle = new THREE.CylinderGeometry(0.011, 0.011, 0.1, 8);
    knuckle.rotateZ(Math.PI / 2);
    knuckle.translate(x, LID_Y + 0.002, -D / 2 - 0.012);
    metal.push(knuckle);
  }
  // carry handles on both short ends: backplate and a drop ring
  for (const sx of [-1, 1]) {
    const hx = sx * (W / 2 + 0.006);
    metal.push(box(0.012, 0.11, 0.15, hx, LID_Y * 0.52, 0));
    const ring = new THREE.TorusGeometry(0.052, 0.011, 8, 18, Math.PI);
    ring.rotateZ(Math.PI);
    ring.rotateY(Math.PI / 2);
    ring.rotateZ(sx * -0.28);
    ring.translate(sx * (W / 2 + 0.03), LID_Y * 0.5, 0);
    metal.push(ring);
    for (const sz of [-1, 1]) {
      const eye = new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8);
      eye.rotateZ(Math.PI / 2);
      eye.translate(sx * (W / 2 + 0.02), LID_Y * 0.5, sz * 0.052);
      metal.push(eye);
    }
  }
  // rivets on the corner caps and strap ends
  const rivet = (x: number, y: number, z: number, axis: 'x' | 'y' | 'z') => {
    const g = new THREE.SphereGeometry(0.0085, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    if (axis === 'x') g.rotateZ(x > 0 ? -Math.PI / 2 : Math.PI / 2);
    if (axis === 'z') g.rotateX(z > 0 ? Math.PI / 2 : -Math.PI / 2);
    g.translate(x, y, z);
    metal.push(g);
  };
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const y of [0.03, H - 0.03]) {
        rivet(sx * (W / 2 + capT), y, sz * (D / 2 - 0.05), 'x');
        rivet(sx * (W / 2 - 0.05), y, sz * (D / 2 + capT), 'z');
      }
      rivet(sx * (W / 2 - 0.045), H + capT, sz * (D / 2 - 0.045), 'y');
    }
  }
  // strap anchor rivets
  for (const x of [-W * 0.2, W * 0.2]) for (const sz of [-1, 1]) rivet(x, H * 0.16, sz * (D / 2 + 0.0085), 'z');
  // stencil plate on the latch side
  metal.push(box(0.11, 0.07, 0.004, -W * 0.05, LID_Y * 0.42, D / 2 - inset + 0.004));
  group.add(mesh('hardware', metal, metalMat));

  // --- Straps: webbing over the lid and down both long sides -----------------
  const straps: THREE.BufferGeometry[] = [];
  const sw = 0.034, st = 0.005;
  for (const x of battenX) {
    straps.push(box(sw, st, D + 0.02, x, H + 0.011, 0));
    for (const sz of [-1, 1]) straps.push(box(sw, H - 0.02, st, x, H / 2 + 0.01, sz * (D / 2 + 0.006)));
  }
  // one belt around the body below the seam
  for (const sz of [-1, 1]) straps.push(box(W + 0.012, sw, st, 0, LID_Y * 0.62, sz * (D / 2 + 0.004)));
  for (const sx of [-1, 1]) straps.push(box(st, sw, D + 0.012, sx * (W / 2 + 0.004), LID_Y * 0.62, 0));
  group.add(mesh('straps', straps, strapMat));

  group.userData.sockets = {
    lidHinge: new THREE.Vector3(0, LID_Y, -D / 2),
    top: new THREE.Vector3(0, H, 0),
    handleLeft: new THREE.Vector3(-W / 2 - 0.03, LID_Y * 0.5, 0),
    handleRight: new THREE.Vector3(W / 2 + 0.03, LID_Y * 0.5, 0),
  };
  group.userData.generator = { name: 'createCrate', seed, wear, method: 'img2threejs procedural order', reference: 'attached_assets/models/crate.glb' };
  return group;
}
