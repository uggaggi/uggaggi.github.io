// 도토리 가게: config.js의 HOBBIES 하나 = 도토리 한 알.
// 가게에 다가가면 뚜껑이 차례로 톡톡 열리며 물건이 다 나온다. 물건을 누르면 이름과 함께 크게 떠오른다.
import * as THREE from 'three';
import { HOBBIES } from './config.js';

// ---------- 물건 그리기 (크기 1 안팎, 앞 = +z) ----------
const mats = {};
const M = (c, o) => o ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }) : (mats[c] ??= new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
const put = (p, geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, c.isMaterial ? c : M(c)); m.position.set(x, y, z); p.add(m); return m; };
const box = (p, w, h, d, c, x, y, z) => put(p, new THREE.BoxGeometry(w, h, d), c, x, y, z);
const cyl = (p, r0, r1, h, c, x, y, z) => put(p, new THREE.CylinderGeometry(r0, r1, h, 28), c, x, y, z);
const ball = (p, r, c, x, y, z) => put(p, new THREE.SphereGeometry(r, 20, 14), c, x, y, z);
const grp = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
function rod(p, a, b, r, c) {   // 두 점을 잇는 막대
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = cyl(p, r, r, A.distanceTo(B), c);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return m;
}
function slab(p, pts, d, c, bevel = 0.03) {   // 옆모습을 그려 두께를 준 덩어리
  const s = new THREE.Shape(); s.moveTo(...pts[0]);
  s.splineThru([...pts.slice(1), pts[0]].map(q => new THREE.Vector2(...q)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: d - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 40 });
  geo.translate(0, 0, -d / 2 + bevel);
  return put(p, geo, c);
}
const frac = x => x - Math.floor(x), { sin, cos, PI, max, min, abs } = Math;
const INK = 0x221a15, WHITE = 0xffffff;

// 물건마다 만들고, 움직이는 함수(t초)를 돌려준다
const THINGS = {
  run(g) {
    const shoe = z => {
      const s = grp(g, 0, 0, z);
      slab(s, [[-0.46, -0.12], [-0.47, 0.12], [-0.4, 0.29], [-0.2, 0.22], [-0.05, 0.24], [0.14, 0.04], [0.42, -0.03], [0.48, -0.12], [0.2, -0.15], [-0.2, -0.15]], 0.27, 0xff3b1f);
      slab(s, [[-0.5, -0.12], [-0.5, -0.24], [-0.1, -0.26], [0.3, -0.25], [0.54, -0.14], [0.46, -0.1], [0, -0.13]], 0.31, WHITE);
      for (const x of [-0.24, -0.12, 0]) rod(s, [x - 0.06, -0.06, 0.14], [x + 0.06, 0.12, 0.14], 0.022, WHITE);
      for (const x of [0.02, 0.09, 0.16]) rod(s, [x, 0.2 - (x - 0.02) * 1.2, -0.09], [x, 0.2 - (x - 0.02) * 1.2, 0.09], 0.02, WHITE);
      return s;
    };
    const a = shoe(0.2), b = shoe(-0.2);
    return t => [a, b].forEach((s, i) => { const w = t * 7 + i * PI; s.position.x = cos(w) * 0.16; s.position.y = max(0, sin(w)) * 0.28 - 0.02; s.rotation.z = -sin(w) * 0.35; });
  },
  ride(g) {
    const wheel = x => {
      const w = grp(g, x, -0.14, 0);
      put(w, new THREE.TorusGeometry(0.26, 0.032, 10, 36), INK);
      for (let i = 0; i < 4; i++) { const a = i * PI / 4; rod(w, [cos(a) * 0.25, sin(a) * 0.25, 0], [-cos(a) * 0.25, -sin(a) * 0.25, 0], 0.008, 0xb9c2c9); }
      ball(w, 0.04, 0xb9c2c9); return w;
    };
    const A = [-0.36, -0.14, 0], B = [0.36, -0.14, 0], P = [-0.04, -0.16, 0], S = [-0.14, 0.2, 0], H = [0.25, 0.2, 0], blue = 0x1f6fe0;
    const ws = [wheel(A[0]), wheel(B[0])];
    for (const [p, q] of [[A, P], [A, S], [P, S], [P, H], [S, H], [H, B]]) rod(g, p, q, 0.026, blue);
    rod(g, S, [-0.16, 0.3, 0], 0.018, INK); box(g, 0.22, 0.05, 0.11, INK, -0.16, 0.32, 0);
    rod(g, H, [0.23, 0.33, 0], 0.018, INK); rod(g, [0.24, 0.33, -0.17], [0.24, 0.33, 0.17], 0.02, INK);
    const ped = grp(g, ...P);
    rod(ped, [0, 0, 0.05], [0, 0.12, 0.05], 0.014, INK); rod(ped, [0, 0, -0.05], [0, -0.12, -0.05], 0.014, INK);
    box(ped, 0.1, 0.025, 0.07, 0xffc21a, 0, 0.12, 0.09); box(ped, 0.1, 0.025, 0.07, 0xffc21a, 0, -0.12, -0.09);
    return t => { ws.forEach(w => { w.rotation.z = -t * 6; }); ped.rotation.z = -t * 4; g.position.y = abs(sin(t * 5)) * 0.03; };
  },
  climb(g) {
    box(g, 0.8, 1.05, 0.1, 0x2b5fb8, 0, 0, -0.08);
    const at = [[-0.2, -0.36], [0.2, -0.2], [-0.16, 0.02], [0.22, 0.16], [-0.1, 0.36]], cs = [0xff3b1f, 0xffc21a, 0x24b35a, 0xff5fa2, 0xffffff];
    at.forEach(([x, y], i) => { const h = put(g, new THREE.IcosahedronGeometry(0.095, 1), cs[i], x, y, 0); h.scale.set(1.25, 0.8, 0.9); });
    for (const [x, y, c] of [[0.28, -0.42, 2], [-0.3, 0.2, 1], [0.28, 0.42, 0], [-0.32, -0.12, 3]]) ball(g, 0.045, cs[c], x, y, -0.02);
    const a = grp(g); acorn(a, 0xb9692c).g.scale.setScalar(0.62);   // 벽을 타는 도토리
    return t => {
      const s = t * 1.1 % at.length, i = Math.floor(s), k = min(1, (s - i) * 2.2), e = k * k * (3 - 2 * k), p = at[i], q = at[(i + 1) % at.length];
      a.position.set(p[0] + (q[0] - p[0]) * e, p[1] + (q[1] - p[1]) * e - 0.1, 0.16 + sin(e * PI) * 0.14);
      a.rotation.z = sin(e * PI) * (q[0] > p[0] ? -0.5 : 0.5);
    };
  },
  gym(g) {
    const d = grp(g), side = new THREE.CylinderGeometry(1, 1, 1, 8);
    rod(d, [-0.5, 0, 0], [0.5, 0, 0], 0.045, 0xb9c2c9);
    for (const s of [-1, 1]) for (const [x, r, w, c] of [[0.24, 0.27, 0.1, 0xe5281c], [0.35, 0.22, 0.09, INK], [0.44, 0.16, 0.07, 0xffc21a]]) {
      const m = put(d, side, c, x * s, 0, 0); m.scale.set(r, w, r); m.rotation.z = PI / 2;
    }
    return t => { const u = (1 - cos(t * 3)) / 2; d.position.y = -0.22 + u * 0.44; d.rotation.z = sin(t * 3) * 0.1; };
  },
  yoga(g) {
    const m = grp(g, 0, -0.05, 0); m.rotation.x = 0.55;
    const mat = box(m, 1, 0.035, 0.5, 0x8a3fd1), roll = grp(m, 0, 0.06, 0);
    const r = cyl(roll, 0.11, 0.11, 0.5, 0x8a3fd1); r.rotation.x = PI / 2;
    for (const z of [0.252, -0.252]) for (const q of [0.09, 0.055, 0.022]) put(roll, new THREE.TorusGeometry(q, 0.008, 6, 24), 0xe6c8ff, 0, 0, z);
    const line = box(m, 1, 0.006, 0.03, 0xe6c8ff, 0, 0.02, 0);
    return t => {
      const u = 0.12 + 0.88 * (0.5 - 0.5 * cos(t * 1.5)), x = -0.5 + u;
      mat.scale.x = line.scale.x = u; mat.position.x = line.position.x = (-0.5 + x) / 2;
      roll.position.x = x; roll.rotation.z = -x * 9; roll.scale.set(1.25 - u * 0.75, 1.25 - u * 0.75, 1); roll.position.y = 0.11 * roll.scale.y - 0.01;
    };
  },
  game(g) {
    const p = grp(g);
    slab(p, [[-0.3, 0.22], [0, 0.18], [0.3, 0.22], [0.46, 0.08], [0.5, -0.26], [0.36, -0.28], [0.2, -0.1], [-0.2, -0.1], [-0.36, -0.28], [-0.5, -0.26], [-0.46, 0.08]], 0.2, 0x2a2f45, 0.05);
    box(p, 0.19, 0.06, 0.05, WHITE, -0.28, 0.08, 0.11); box(p, 0.06, 0.19, 0.05, WHITE, -0.28, 0.08, 0.11);
    const bs = [[0.28, 0.15, 0xffc21a], [0.35, 0.08, 0xff3b1f], [0.28, 0.01, 0x24b35a], [0.21, 0.08, 0x2f8bff]].map(([x, y, c]) => { const b = cyl(p, 0.036, 0.036, 0.06, c, x, y, 0.11); b.rotation.x = PI / 2; return b; });
    const st = [-0.12, 0.12].map(x => { const s = grp(p, x, -0.02, 0.1); cyl(s, 0.07, 0.07, 0.05, 0x8d93ab, 0, 0, 0.03).rotation.x = PI / 2; return s; });
    return t => {
      p.rotation.z = sin(t * 3) * 0.22; p.rotation.x = sin(t * 2.1) * 0.15;
      bs.forEach((b, i) => { b.position.z = Math.floor(t * 6) % 4 === i ? 0.09 : 0.115; });
      st.forEach((s, i) => { s.position.x = (i ? 0.12 : -0.12) + sin(t * 4 + i) * 0.018; });
    };
  },
  trip(g) {
    const e = grp(g); e.rotation.z = 0.35;
    const globe = put(e, new THREE.SphereGeometry(0.36, 32, 24), new THREE.MeshStandardMaterial({ map: earth(), roughness: 0.6 }));
    const o = grp(g); o.rotation.set(0.35, 0, -0.3);
    const pl = grp(o, 0.54, 0, 0), bodyM = put(pl, new THREE.CapsuleGeometry(0.045, 0.2, 6, 14), WHITE); bodyM.rotation.x = PI / 2;
    box(pl, 0.34, 0.015, 0.08, 0xff3b1f, 0, 0, 0); box(pl, 0.14, 0.015, 0.05, 0xff3b1f, 0, 0, 0.13); box(pl, 0.015, 0.1, 0.05, 0xff3b1f, 0, 0.06, 0.13);
    return t => { globe.rotation.y = t * 0.5; o.rotation.y = t * 1.6; };
  },
  food(g) {
    const b = grp(g, 0, -0.12, 0); b.rotation.x = 0.25;
    put(b, new THREE.LatheGeometry([[0.16, -0.26], [0.2, -0.26], [0.2, -0.2], [0.38, -0.06], [0.46, 0.12], [0.43, 0.12], [0.34, -0.04], [0, -0.1]].map(p => new THREE.Vector2(...p)), 40), M(0xe5281c, { side: THREE.DoubleSide }));
    cyl(b, 0.415, 0.4, 0.02, 0xf0912a, 0, 0.06, 0);
    for (let i = 0; i < 7; i++) { const n = put(b, new THREE.TorusGeometry(0.1 + (i % 3) * 0.05, 0.018, 8, 30), 0xffdf7a, cos(i * 2.2) * 0.12 - 0.04, 0.075, sin(i * 2.2) * 0.12); n.rotation.x = PI / 2; }
    const egg = ball(b, 0.11, WHITE, -0.2, 0.07, 0.17); egg.scale.y = 0.45; ball(b, 0.055, 0xff9d1a, -0.2, 0.1, 0.17).scale.y = 0.6;
    box(b, 0.16, 0.24, 0.015, 0x1d3b2a, -0.18, 0.18, -0.26);
    for (const [x, z] of [[0.1, 0.26], [0.02, 0.3], [0.2, 0.2], [0.05, 0.2]]) cyl(b, 0.025, 0.025, 0.02, 0x3fbf4a, x, 0.085, z);
    const lift = grp(b, 0.14, 0, 0);
    const st = [-0.03, 0, 0.03, 0.06].map(x => { const n = cyl(lift, 0.013, 0.013, 1, 0xffdf7a, x, 0, 0); return n; });
    const ch = grp(lift); rod(ch, [-0.04, 0, 0.03], [0.42, 0.34, 0.03], 0.016, 0x7a4a25); rod(ch, [-0.04, 0, -0.03], [0.42, 0.3, -0.06], 0.016, 0x7a4a25);
    return t => { const h = 0.2 + 0.2 * (0.5 - 0.5 * cos(t * 2.4)); ch.position.y = 0.08 + h; st.forEach(n => { n.scale.y = h; n.position.y = 0.08 + h / 2; }); };
  },
  cafe(g) {
    const c = grp(g, 0, -0.04, 0);
    const glass = M(0xdff3fb, { transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false });
    cyl(c, 0.26, 0.2, 0.52, 0x4a2410, 0, -0.1, 0);
    const ice = [0, 1, 2, 3].map(i => { const m = box(c, 0.13, 0.13, 0.13, M(0xe8f8ff, { roughness: 0.15 }), 0, 0.17, 0); m.rotation.set(i, i * 2, i * 0.7); return m; });
    const cup = cyl(c, 0.31, 0.215, 0.78, glass, 0, 0.01, 0); cup.renderOrder = 2;
    put(c, new THREE.TorusGeometry(0.31, 0.02, 10, 40), WHITE, 0, 0.4, 0).rotation.x = PI / 2;
    cyl(c, 0.272, 0.24, 0.24, 0xff5fa2, 0, -0.06, 0);
    const straw = rod(c, [-0.02, -0.1, 0], [0.12, 0.66, 0], 0.026, 0xff3b1f);
    return t => { ice.forEach((m, i) => { const a = t * 1.4 + i * PI / 2; m.position.set(cos(a) * 0.13, 0.17 + sin(t * 3 + i * 2) * 0.02, sin(a) * 0.13); }); straw.rotation.y = t; c.rotation.z = sin(t * 2) * 0.07; };
  },
  photo(g) {
    const c = grp(g);
    box(c, 0.9, 0.42, 0.26, INK, 0, -0.06, 0); box(c, 0.9, 0.12, 0.262, 0xc9ced4, 0, 0.2, 0); box(c, 0.3, 0.12, 0.2, 0xc9ced4, 0, 0.3, 0);
    cyl(c, 0.055, 0.055, 0.06, 0xff3b1f, -0.32, 0.28, 0);
    const lens = grp(c, 0, -0.04, 0.13); lens.rotation.x = PI / 2;
    cyl(lens, 0.2, 0.21, 0.12, 0xc9ced4, 0, 0.05, 0); const zoom = grp(lens);
    cyl(zoom, 0.165, 0.175, 0.16, INK, 0, 0.12, 0); cyl(zoom, 0.12, 0.12, 0.02, 0x2f8bff, 0, 0.2, 0); cyl(zoom, 0.03, 0.03, 0.02, WHITE, -0.045, 0.206, -0.045);
    const fl = put(c, new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xfffbe0, toneMapped: false }), 0.3, 0.2, 0.15);
    box(c, 0.16, 0.09, 0.02, 0xfff3b0, 0.3, 0.2, 0.135);
    return t => { const u = frac(t / 1.7), f = u > 0.8 ? sin((u - 0.8) / 0.2 * PI) : 0; fl.scale.setScalar(max(0.001, f * 1.7)); fl.rotation.z = t * 3; c.position.z = -f * 0.08; zoom.position.y = 0.05 * min(1, u * 2); };
  },
  make(g) {
    const l = grp(g, 0, -0.26, 0.1); l.rotation.x = 0.12;
    box(l, 0.96, 0.05, 0.56, 0xc9ced4); box(l, 0.82, 0.01, 0.28, INK, 0, 0.03, -0.06); box(l, 0.26, 0.01, 0.13, 0xaab1b8, 0, 0.03, 0.18);
    const s = grp(l, 0, 0.03, -0.27); s.rotation.x = -0.2;
    box(s, 0.96, 0.66, 0.04, 0xc9ced4, 0, 0.33, 0); box(s, 0.88, 0.57, 0.01, M(0x1a2140, { roughness: 1 }), 0, 0.33, 0.022);
    const rows = [[0, 0.3, 0xff5fa2], [0.08, 0.5, 0x5fd0ff], [0.08, 0.36, 0xffc21a], [0.16, 0.4, 0x5be07a], [0.08, 0.24, 0x5fd0ff], [0, 0.14, 0xff5fa2]].map(([x, w, c], i) => {
      const r = grp(s, -0.38 + x, 0.55 - i * 0.087, 0.03); box(r, w, 0.04, 0.01, new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), w / 2, 0, 0); return r;
    });
    return t => { const u = t * 2.6 % 9; rows.forEach((r, i) => { r.scale.x = max(0.001, min(1, u - i)); }); };
  },
  more(g) {
    const q = grp(g), c = 0xff5a14;
    const a = put(q, new THREE.TorusGeometry(0.2, 0.075, 14, 36, PI * 1.35), c, 0, 0.22, 0); a.rotation.z = -PI * 0.4;
    rod(q, [0.03, 0.03, 0], [0, -0.16, 0], 0.075, c); ball(q, 0.075, c, 0.035, 0.03, 0); ball(q, 0.075, c, 0, -0.16, 0); ball(q, 0.09, c, 0, -0.37, 0);
    return t => { q.rotation.z = sin(t * 2.4) * 0.28; };
  },
};
function earth() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#1f7fe8'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#35b44a';
  for (const [x, y, rx, ry] of [[95, 80, 48, 34], [130, 105, 22, 20], [150, 165, 24, 42], [270, 80, 34, 24], [280, 140, 32, 44], [370, 75, 66, 36], [400, 112, 30, 22], [440, 175, 28, 18]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0.3, 0, 7); g.fill(); }
  g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 18); g.fillRect(0, 238, 512, 18);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- 도토리 (높이 약 0.4, 바닥 = 0) ----------
const V = a => a.map(p => new THREE.Vector2(...p));
const NUT = new THREE.LatheGeometry(V([[0, 0], [0.03, 0.02], [0.09, 0.06], [0.135, 0.13], [0.15, 0.21], [0.148, 0.26], [0.125, 0.26], [0.1, 0.2], [0, 0.17]]), 24);
const CAP = new THREE.LatheGeometry(V([[0, 0.0], [0.168, -0.02], [0.175, 0.02], [0.15, 0.075], [0.09, 0.115], [0.03, 0.125], [0.022, 0.19], [0, 0.19]]), 24);
function acorn(p, color) {
  const g = grp(p), nut = put(g, NUT, M(color, { roughness: 0.4, side: THREE.DoubleSide }));
  const hinge = grp(g, 0, 0.26, -0.15), cap = put(hinge, CAP, M(0x6a3d1c, { roughness: 0.95, side: THREE.DoubleSide }), 0, 0, 0.15);
  nut.castShadow = nut.receiveShadow = cap.castShadow = true;
  return { g, hinge };
}

// ---------- 가게 ----------
export function makeAcorns(spot, { onChange }) {
  const root = spot.group, { steps, width } = spot, cols = Math.ceil(HOBBIES.length / steps.length), gap = width / cols;
  const tones = [0xc8742e, 0xb9652a, 0xd68538];
  let shown = null, hovered = null, since = 0;   // since: 가게 앞에 온 뒤 지난 시간

  // 물건 뒤에서 도는 햇살
  const bc = document.createElement('canvas'); bc.width = bc.height = 512;
  const bg = bc.getContext('2d'); bg.translate(256, 256);
  for (let i = 0; i < 16; i++) { bg.fillStyle = i % 2 ? '#ffcf1a' : '#ff8a1a'; bg.beginPath(); bg.moveTo(0, 0); bg.arc(0, 0, 250, i * PI / 8, (i + 1) * PI / 8 + 0.01); bg.fill(); }
  const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace;
  const burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, toneMapped: false, alphaTest: 0.5 }));
  burst.raycast = () => {}; burst.scale.setScalar(0.001); burst.visible = false; root.add(burst);
  let bk = 0;

  const items = HOBBIES.map((h, i) => {
    const r = Math.floor(i / cols), n = min(cols, HOBBIES.length - r * cols), st = steps[r];
    const home = grp(root, (i % cols - (n - 1) / 2) * gap, st.y, st.z);
    const a = acorn(home, tones[(i * 2 + r) % 3]), thing = grp(root), inner = grp(thing);
    const move = (THINGS[h.id] || THINGS.more)(inner);
    thing.traverse(o => { if (o.isMesh) o.castShadow = true; });
    thing.scale.setScalar(0.001); thing.visible = false; thing.position.copy(home.position);
    const it = { data: h, home, a, thing, move, open: false, lid: 0, lv: 0, p: 0, f: 0, k: 0, t: i };
    home.userData.acorn = thing.userData.acorn = it;
    return it;
  });

  function open(it) {
    if (typeof it === 'string') it = items.find(i => i.data.id === it);
    if (!it || it === shown) return;
    shown = it; it.open = true; it.t = 0;
    onChange(it.data);
  }
  function close() {
    if (!shown) return false;
    shown = null; onChange(null);
    return true;
  }
  function hover(it) { hovered = it || null; }
  function step(dx, dy = 0) {   // 방향키: 옆 물건을 바로 띄움
    const i = items.indexOf(shown || hovered);
    open(items[i < 0 ? 0 : (i + dx + dy * cols + items.length * 2) % items.length]);
  }

  // 떠 있을 자리. 카메라 쪽으로 당겨서 뒷줄 도토리와 겹치지 않게 함 (직교 카메라라 크기는 그대로)
  const FLOAT = new THREE.Vector3(0, 2.83, 1.67), sit = new THREE.Vector3();
  const back = x => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;   // 살짝 넘쳤다 돌아옴
  function update(dt, t, active) {
    if (active) { since += dt; items.forEach((it, i) => { if (since > 0.45 + i * 0.07) it.open = true; }); }
    else { close(); hovered = null; }
    for (const it of items) {
      // 뚜껑: 용수철로 톡
      for (let i = 0; i < 3; i++) { it.lv += (((it.open ? 1 : 0) - it.lid) * 190 - it.lv * 13) * dt / 3; it.lid += it.lv * dt / 3; }
      it.a.hinge.rotation.x = -it.lid * 1.9;
      it.k += ((it === hovered && it !== shown ? 1 : 0) - it.k) * min(1, dt * 12);
      it.a.g.position.y = abs(sin(t * 7)) * 0.07 * it.k;
      it.a.g.rotation.z = sin(t * 14) * 0.1 * it.k;
      it.p = min(1, it.p + (it.open ? dt * 3 : 0));
      it.f = max(0, min(1, it.f + (it === shown ? dt * 1.9 : -dt * 3)));
      it.thing.visible = it.p > 0;
      if (!it.p) continue;
      const e = it === shown ? back(it.f) : it.f * it.f * (3 - 2 * it.f);
      sit.copy(it.home.position); sit.y += 0.38 + sin(it.p * PI) * 0.22 + it.a.g.position.y + sin(t * 2 + it.t) * 0.01; sit.z += 0.03;
      it.thing.position.lerpVectors(sit, FLOAT, e);
      it.thing.position.y += sin(t * 1.8) * 0.03 * it.f;
      it.thing.scale.setScalar(max(0.001, 0.36 * back(it.p) + (1.2 - 0.36) * e));
      it.thing.rotation.y = it.f * sin(it.t * 0.9) * 0.5 + (1 - it.f) * 0.15 + (1 - min(1, it.f)) * it.f * 8;
      it.t += dt; it.move(it.t);
    }
    bk += ((shown ? 1 : 0) - bk) * min(1, dt * 7);
    burst.visible = bk > 0.02; burst.scale.setScalar(max(0.001, bk * 1.65)); burst.material.rotation = t * 0.25;
    burst.position.set(0, FLOAT.y - 0.33, FLOAT.z - 0.78);
  }
  // 떠 있는 물건 바로 위 (월드 좌표): 이름 자리
  function above(out) { return root.localToWorld(out.set(FLOAT.x, FLOAT.y + 0.95, FLOAT.z)); }

  return { items, open, close, hover, step, update, above, get shown() { return shown; }, get hovered() { return hovered; } };
}
