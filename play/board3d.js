// 도토리 길막기 3D 판: 숲속 그루터기 위 호두나무 판, 방에서 쓰는 3D 다람쥐가 말.
// 판 좌표: 칸 (r, c) 가운데 = x c-4, z r-4. 칸 단위 좌표(xu, yu)는 왼쪽 위 모서리가 0 (index.html의 울타리 계산용).
import * as THREE from 'three';
import { makeSquirrel } from '../js/squirrel.js';

const N = 9, SLAB = 0.3, TOP = 0.42, TILE = 0.84;   // 판 윗면 · 칸 윗면 높이 · 칸 크기 (틈 0.16)
const WALL_H = 0.5, WALL_T = 0.15;
const SQ = 0.28;                                      // 다람쥐 크기 (원래 키 3.5 → 약 1)
const cellPos = (r, c) => new THREE.Vector3(c - 4, TOP, r - 4);

function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function tex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  return t;
}
const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, ...o });

// ---------- 재질 ----------
function grain(base, lines, n, seed) {
  return (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      g.strokeStyle = lines[i % lines.length]; g.lineWidth = 1 + r() * 2.5; g.globalAlpha = 0.25 + r() * 0.35;
      const y0 = r() * h, a = 2 + r() * 6, f = 0.005 + r() * 0.02, p = r() * 6;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) g.lineTo(x, y0 + Math.sin(x * f + p) * a);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
}
const walnutT = tex(512, 512, grain('#6b3a19', ['#4a240c', '#86502a', '#3d1d08'], 70, 7));
const mapleT = tex(256, 256, grain('#ecc790', ['#d6a868', '#f6dcaa', '#c99856'], 26, 3));
const barkT = tex(256, 128, (g, w, h) => {
  const r = rng(11);
  g.fillStyle = '#7a4e2c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = r() < 0.5 ? 'rgba(50,28,12,.45)' : 'rgba(160,110,70,.3)'; g.fillRect(r() * w, 0, 2 + r() * 5, h); }
}, 6, 1);
const ringsT = tex(512, 512, (g, w, h) => {
  g.fillStyle = '#d9a86a'; g.fillRect(0, 0, w, h);
  for (let rad = 8; rad < w / 2; rad += 9 + Math.sin(rad) * 3) { g.strokeStyle = 'rgba(120,70,30,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h / 2, rad, 0, 7); g.stroke(); }
});
const grassT = tex(512, 512, (g, w, h) => {
  const r = rng(5);
  g.fillStyle = '#7cbf4e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = ['#6aae3f', '#8fd15c', '#74b847', '#5f9f38'][i % 4]; g.fillRect(r() * w, r() * h, 3, 6); }
}, 6, 6);

const walnut = M({ map: walnutT, roughness: 0.55 });
const maples = [0xffffff, 0xf6ead8, 0xffe8c6].map(c => M({ map: mapleT, color: c, roughness: 0.6 }));
const gold = M({ color: 0xe8b23a, metalness: 0.35, roughness: 0.3, emissive: 0x3a2400 });
// 벽: 남색. 옆면은 벽돌 세 줄 + 밝은 줄눈, 윗면은 민무늬
const WALL = '#2b3a67', MORTAR = '#efe8da';
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
const brickT = tex(256, 96, (g, w, h) => {
  g.fillStyle = MORTAR; g.fillRect(0, 0, w, h);
  const rows = 3, bh = h / rows, bw = w / 4, tone = [1, 0.88, 1.12, 0.95].map(k => shade(WALL, k));
  for (let r = 0; r < rows; r++) for (let i = -1; i < 5; i++) {
    const x = i * bw + (r % 2 ? bw / 2 : 0);
    g.fillStyle = tone[(r * 7 + i * 3 + 8) % 4]; g.fillRect(x + 3, r * bh + 3, bw - 6, bh - 6);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, r * bh + 3, bw - 6, 3);
  }
});
const brick = M({ map: brickT, roughness: 0.85 });
const cap = M({ color: WALL, roughness: 0.6 });   // 윗면은 민무늬 남색

// ---------- 숲 ----------
function forest(scene, camDir) {
  const g = new THREE.Group(); scene.add(g);
  const r = rng(42);
  const put = (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const GY = -1.7;   // 땅 높이

  const ground = new THREE.Mesh(new THREE.CylinderGeometry(17, 16.2, 1.4, 72),
    [M({ color: 0x8a5a33 }), M({ map: grassT }), M({ color: 0x6d4526 })]);
  put(ground, 0, GY - 0.7, 0).castShadow = false;

  // 그루터기 (판 받침)
  const stump = put(new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7.0, 1.62, 48), [M({ map: barkT }), M({ map: ringsT }), M({ color: 0x5a3a20 })]), 0, GY + 0.8, 0);
  stump.receiveShadow = true;
  for (let i = 0; i < 9; i++) {   // 뿌리
    const a = i / 9 * Math.PI * 2 + r() * 0.3;
    const root = put(new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), M({ map: barkT })), Math.cos(a) * 6.9, GY + 0.1, Math.sin(a) * 6.9);
    root.scale.set(0.5, 0.45, 1.5); root.rotation.y = -a + Math.PI / 2;
  }

  const front = (x, z) => (x * camDir.x + z * camDir.z) / Math.hypot(x, z);   // 1 = 카메라 쪽
  const greens = [0x3f9a3a, 0x4fae45, 0x2f8a3a, 0x5bb84a, 0x2e7d32].map(c => M({ color: c, roughness: 0.9 }));
  const trunkM = M({ map: barkT });

  function tree(x, z, s) {
    const t = new THREE.Group(); t.position.set(x, GY, z); t.scale.setScalar(s); g.add(t);
    const add = (m, y) => { m.position.y = y; m.castShadow = true; t.add(m); return m; };
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 10), trunkM), 0.8);
    if (r() < 0.45) {   // 뾰족 나무
      for (let k = 0; k < 3; k++) add(new THREE.Mesh(new THREE.ConeGeometry(1.5 - k * 0.35, 1.6, 12), greens[(k + (x > 0 ? 2 : 0)) % 5]), 1.8 + k * 0.85);
    } else {            // 동글 나무
      const m = greens[Math.floor(r() * 5)];
      add(new THREE.Mesh(new THREE.SphereGeometry(1.25, 18, 14), m), 2.5);
      add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), m), 3.3).position.x = 0.35;
      add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), m), 2.3).position.x = -0.8;
    }
  }
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, R = 9.2 + r() * 7, x = Math.cos(a) * R, z = Math.sin(a) * R;
    if (front(x, z) > 0.1 || Math.hypot(x, z) > 16.3) continue;      // 판을 가리는 앞쪽은 나무 없음
    tree(x, z, 0.85 + r() * 0.7);
  }

  const capR = M({ color: 0xe0352b, roughness: 0.5 }), dot = M({ color: 0xffffff }), stem = M({ color: 0xf3e6cf });
  function mushroom(x, z, s) {
    const m = new THREE.Group(); m.position.set(x, GY, z); m.scale.setScalar(s); g.add(m);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.4, 10), stem); st.position.y = 0.2; m.add(st);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), capR); c.position.y = 0.36; m.add(c);
    for (let k = 0; k < 5; k++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dot); const a = k * 1.3; d.position.set(Math.cos(a) * 0.2, 0.6 - (k === 0 ? -0.06 : 0.06), Math.sin(a) * 0.2); if (k === 0) d.position.set(0, 0.7, 0); m.add(d); }
    m.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  const petals = [0xff6fa8, 0xffd23f, 0xffffff, 0xa77bff, 0xff8a3d].map(c => M({ color: c, roughness: 0.6 }));
  const leaf = M({ color: 0x4e9a2f });
  function flower(x, z) {
    const f = new THREE.Group(); f.position.set(x, GY, z); g.add(f);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.35, 5), leaf); st.position.y = 0.17; f.add(st);
    const p = petals[Math.floor(r() * 5)];
    for (let k = 0; k < 5; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), p); b.position.set(Math.cos(k * 1.257) * 0.08, 0.37, Math.sin(k * 1.257) * 0.08); f.add(b); }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), petals[1]); c.position.y = 0.39; f.add(c);
  }
  const rockM = M({ color: 0x9a948c, roughness: 0.95 });
  const bushM = greens[1];
  for (let i = 0; i < 130; i++) {
    const a = r() * Math.PI * 2, R = 7.3 + r() * 8.5, x = Math.cos(a) * R, z = Math.sin(a) * R, k = r();
    if (Math.hypot(x, z) > 16.4) continue;
    if (k < 0.16) mushroom(x, z, 0.8 + r() * 0.8);
    else if (k < 0.62) flower(x, z);
    else if (k < 0.8) { const s = put(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + r() * 0.35), rockM), x, GY + 0.1, z); s.scale.y = 0.55; s.rotation.y = r() * 3; }
    else if (front(x, z) < 0.5 || R > 10) { const b = put(new THREE.Mesh(new THREE.SphereGeometry(0.5 + r() * 0.4, 14, 10), bushM), x, GY + 0.2, z); b.scale.y = 0.7; }
  }
  return g;
}

// ---------- 다람쥐 말 ----------
function makePawn(color, bot) {
  const s = makeSquirrel();
  const base = new THREE.Color(bot ? 0x8d8780 : color);   // 컴퓨터는 밝은 회색 (판 위에서 잘 보이게)
  const fur = M({ color: base }), dark = M({ color: base.clone().multiplyScalar(0.75) }), tip = M({ color: base.clone().lerp(new THREE.Color(0xffffff), 0.35) });
  const map = { 0xd46a2a: fur, 0xb5561c: dark, 0xe8904c: tip };
  s.root.traverse(o => { if (o.isMesh && map[o.material.color.getHex()]) o.material = map[o.material.color.getHex()]; });
  if (bot) {   // 컴퓨터: 더듬이 + 파란 눈가리개
    const h = s.parts.head;
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), M({ color: 0x222222 })); ant.position.set(0, 0.95, 0); h.add(ant);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), M({ color: 0xffd60a, emissive: 0xffb000, emissiveIntensity: 0.8 })); bulb.position.set(0, 1.3, 0); h.add(bulb);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.26, 0.3), M({ color: 0x5ee0ff, emissive: 0x1aa8d8, emissiveIntensity: 0.7, roughness: 0.2 })); visor.position.set(0, 0.1, 0.58); h.add(visor);
    s.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  }
  s.root.scale.setScalar(SQ);
  s.tail = s.hitMeshes.children.find(o => o.isGroup && o.children.length === 16);
  return s;
}
function stone(s) {   // 기권: 회색 돌 다람쥐
  s.root.traverse(o => {
    if (!o.isMesh) return;
    const c = o.material.color, l = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    o.material = M({ color: new THREE.Color(l, l, l).lerp(new THREE.Color(0x9a958e), 0.6), roughness: 1 });
  });
}

// ---------- 판 ----------
export function createBoard3D(canvas, onPick) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0xfbf5ec);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff3e2, 0x6f8f4a, 1.25));
  const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
  sun.position.set(7, 14, 4); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const camDir = new THREE.Vector3(0.2, 1.35, 1).normalize();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const target = new THREE.Vector3(0, 0, 0.15);
  const aim = portrait => {   // 정면에서 내려다봄. 세로 화면(폰)은 조금 더 위에서
    camDir.set(0, portrait ? 1.6 : 1.45, 1).normalize();   // 항상 정면 (벽 놓을 틈이 반듯하게)
    cam.position.copy(target).addScaledVector(camDir, 40); cam.lookAt(target);
  };
  aim(false);

  forest(scene, camDir);

  // 판: 호두나무 판 + 금테 + 단풍나무 칸
  const board = new THREE.Group(); scene.add(board);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(10.3, 0.4, 10.3), walnut);
  slab.position.y = SLAB - 0.2; slab.castShadow = slab.receiveShadow = true; board.add(slab);
  for (const [w, d, x, z] of [[10.6, 0.18, 0, 5.21], [10.6, 0.18, 0, -5.21], [0.18, 10.6, 5.21, 0], [0.18, 10.6, -5.21, 0]]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), gold); t.position.set(x, SLAB - 0.17, z); t.castShadow = t.receiveShadow = true; board.add(t);
  }
  const tiles = [];
  const tileG = new THREE.BoxGeometry(TILE, TOP - SLAB, TILE);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const m = new THREE.Mesh(tileG, maples[(r * 7 + c * 3) % 3]);
    m.position.set(c - 4, (SLAB + TOP) / 2, r - 4); m.receiveShadow = true; board.add(m);
    tiles.push(m);
  }
  const midTile = tiles[4 * N + 4], midMat = midTile.material;
  const acorn = new THREE.Group();
  { const nut = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), M({ color: 0xc98a3a, metalness: 0.3, roughness: 0.3, emissive: 0x2a1500 })); nut.scale.set(1, 1.2, 1); acorn.add(nut);
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M({ color: 0x6b4322, roughness: 0.95 })); hat.position.y = 0.1; hat.scale.y = 0.6; acorn.add(hat);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.14, 8), hat.material); st.position.y = 0.26; acorn.add(st);
    acorn.traverse(o => { if (o.isMesh) o.castShadow = true; }); acorn.position.set(0, TOP + 0.26, 0); acorn.visible = false; board.add(acorn); }

  const goals = new THREE.Group(); board.add(goals);
  const dyn = new THREE.Group(); board.add(dyn);        // 갈 수 있는 칸 표시 · 유령 벽 (매번 새로 그림)
  const wallG = new THREE.Group(); board.add(wallG);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 10, 40), M({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 }));
  ring.rotation.x = -Math.PI / 2; board.add(ring);

  function wallMesh(o, r, c, mat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(2 - 0.16, WALL_H, WALL_T), mat || brick);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2 - 0.12, 0.07, WALL_T + 0.09), mat || cap);
    body.position.y = WALL_H / 2; top.position.y = WALL_H + 0.03;
    for (const m of [body, top]) { m.castShadow = !mat; m.receiveShadow = true; g.add(m); }
    g.position.set(c + 1 - 4.5, SLAB, r + 1 - 4.5);
    if (o === 'v') g.rotation.y = Math.PI / 2;
    return g;
  }

  // ---------- 상태 ----------
  let pawns = [], walls = new Map(), last = null, opts = {}, hover = null, goSet = new Set(), cur = null;
  const drops = [];

  function fresh() {
    for (const p of pawns) board.remove(p.s.root);
    pawns = []; walls.forEach(w => wallG.remove(w)); walls.clear(); last = null;
  }

  function render(s, o = {}) {
    cur = s; opts = o;
    // 말: 판이 바뀌면 새로
    if (!last || pawns.length !== s.players.length || s.players.some((p, i) => pawns[i].color !== p.color)) {
      fresh();
      pawns = s.players.map(p => {
        const sq = makePawn(p.color, p.bot); board.add(sq.root);
        sq.root.position.copy(cellPos(p.r, p.c));
        const face = new THREE.Vector3(-(p.c - 4), 0, -(p.r - 4));   // 처음엔 가운데 쪽을 봄
        const yaw = Math.atan2(face.x, face.z);
        sq.root.rotation.y = yaw;
        return { s: sq, color: p.color, yaw, jump: null, out: false, at: [p.r, p.c] };
      });
    }
    s.players.forEach((p, i) => {
      const P = pawns[i];
      if (p.out && !P.out) { P.out = true; stone(P.s); }
      if (P.at[0] !== p.r || P.at[1] !== p.c) {
        const from = P.jump ? P.jump.to.clone() : cellPos(...P.at), to = cellPos(p.r, p.c);
        const far = Math.abs(P.at[0] - p.r) + Math.abs(P.at[1] - p.c);
        P.jump = { from, to, t: 0, dur: far >= 2 ? 0.62 : 0.48, h: far >= 2 ? 0.95 : 0.55 };
        P.yaw = Math.atan2(to.x - from.x, to.z - from.z);
        P.at = [p.r, p.c];
      }
    });
    // 벽: 새로 생긴 것만 떨어뜨림
    const ids = new Set();
    for (const o2 of ['h', 'v']) for (const k of s[o2]) {
      const id = o2 + k; ids.add(id);
      if (walls.has(id)) continue;
      const [r, c] = k.split(',').map(Number), m = wallMesh(o2, r, c);
      wallG.add(m); walls.set(id, m);
      if (last) { m.position.y = SLAB + 3; drops.push({ m, t: 0 }); }
    }
    walls.forEach((m, id) => { if (!ids.has(id)) { wallG.remove(m); walls.delete(id); } });

    // 도착 띠 · 가운데 도토리
    goals.clear();
    s.players.forEach(p => {
      if (p.out || p.goal.mid) return;
      const m = new THREE.Mesh(new THREE.BoxGeometry(p.goal.c != null ? 0.22 : 9, 0.05, p.goal.c != null ? 9 : 0.22), M({ color: p.color, emissive: p.color, emissiveIntensity: 0.25 }));
      if (p.goal.r === 0) m.position.set(0, SLAB + 0.02, -4.82);
      if (p.goal.r === 8) m.position.set(0, SLAB + 0.02, 4.82);
      if (p.goal.c === 0) m.position.set(-4.82, SLAB + 0.02, 0);
      if (p.goal.c === 8) m.position.set(4.82, SLAB + 0.02, 0);
      goals.add(m);
    });
    acorn.visible = s.n >= 3; midTile.material = s.n >= 3 ? gold : midMat;

    // 갈 수 있는 칸 · 유령 벽
    dyn.clear();
    goSet = new Set((o.go || []).map(([r, c]) => r * N + c));
    const col = new THREE.Color(o.color || '#ffffff');
    for (const [r, c] of o.go || []) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 28), M({ color: col, emissive: col, emissiveIntensity: 0.45, transparent: true, opacity: 0.75 }));
      d.position.set(c - 4, TOP + 0.03, r - 4); d.userData.cell = r * N + c; dyn.add(d);
    }
    if (o.ghost) {
      const gm = M({ color: o.ghost.ok ? WALL : 0x888888, transparent: true, opacity: o.ghost.ok ? 0.55 : 0.35 });   // 미리보기는 벽과 같은 남색
      dyn.add(wallMesh(o.ghost.o, o.ghost.r, o.ghost.c, gm));
    }
    ring.material.color.set(s.players[s.turn].color); ring.material.emissive.set(s.players[s.turn].color);
    last = s;
  }

  // ---------- 누르기 ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), hit = new THREE.Vector3();
  // 벽을 고를 때는 벽 윗면 높이에서 잼: 비스듬히 보면 벽 윗면이 바닥보다 위로 보이므로, 손끝 아래에 벽 윗면이 오게
  function at(e) {
    const b = canvas.getBoundingClientRect();
    ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
    ray.setFromCamera(ndc, cam);
    plane.constant = -(opts.pick === 'wall' ? SLAB + WALL_H : TOP);
    if (!ray.ray.intersectPlane(plane, hit)) return null;
    const xu = hit.x + 4.5, yu = hit.z + 4.5;
    const c = Math.round(hit.x + 4), r = Math.round(hit.z + 4);
    const cell = r >= 0 && r < N && c >= 0 && c < N && Math.abs(hit.x + 4 - c) < 0.5 && Math.abs(hit.z + 4 - r) < 0.5 ? [r, c] : null;
    return { xu, yu, cell, inside: xu > -0.3 && xu < N + 0.3 && yu > -0.3 && yu < N + 0.3 };
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = e.button === 0 ? { x: e.clientX, y: e.clientY } : null; });   // 왼쪽 · 손가락만 (오른쪽은 돌리기)
  canvas.addEventListener('pointermove', e => {
    const p = at(e);
    hover = p && p.cell && goSet.has(p.cell[0] * N + p.cell[1]) && opts.pick === 'move' ? p.cell[0] * N + p.cell[1] : null;
    canvas.style.cursor = hover != null || (opts.pick === 'wall' && p?.inside) ? 'pointer' : 'default';
    if (opts.pick === 'wall' && (e.pointerType !== 'touch' || down)) onPick('hover', p && p.inside ? p : null, e);   // 손가락은 누른 채 끌 때만 따라감
  });
  canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (opts.pick === 'wall') onPick('rotate', null, e); });   // 오른쪽 클릭: 울타리 방향 바꾸기
  canvas.addEventListener('pointerleave', e => { hover = null; if (opts.pick === 'wall' && e.pointerType !== 'touch') onPick('hover', null, e); });   // 손가락을 떼도 미리보기는 남김
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) { down = null; return; }
    down = null;
    const p = at(e);
    if (!p) return;
    if (opts.pick === 'move' && p.cell && goSet.has(p.cell[0] * N + p.cell[1])) onPick('move', p.cell, e);
    else if (opts.pick === 'wall' && p.inside) onPick('wall', p, e);
  });

  // ---------- 화면 크기 ----------
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    aim(w < h);
    // 판(금테 포함) 여덟 꼭짓점이 다 들어오게
    cam.updateMatrixWorld();
    const inv = cam.matrixWorldInverse, v = new THREE.Vector3();
    let mx = 0, my = 0;
    for (const x of [-5.4, 5.4]) for (const y of [-0.1, 0.9]) for (const z of [-5.4, 5.4]) {
      v.set(x, y, z).applyMatrix4(inv); mx = Math.max(mx, Math.abs(v.x)); my = Math.max(my, Math.abs(v.y - (target.clone().applyMatrix4(inv).y)));
    }
    const a = w / h, hh = Math.max(my, mx / a) * (w < h ? 1.02 : 1.1);
    Object.assign(cam, { left: -hh * a, right: hh * a, top: hh, bottom: -hh });
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);

  // ---------- 움직임 ----------
  const clock = new THREE.Clock();
  let on = false, t = 0, cheer = 0;
  const ease = k => k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  function frame() {
    if (!on) return;
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05); t += dt;
    const s = cur;
    pawns.forEach((P, i) => {
      const sq = P.s, j = P.jump;
      if (P.out) return;
      sq.update(dt, !!j);
      sq.root.rotation.y += (((P.yaw - sq.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 14);
      const body = sq.hitMeshes;
      if (j) {
        j.t = Math.min(1, j.t + dt / j.dur);
        const k = j.t; let y = 0, sx = 1, sy = 1, pitch = 0, tail = 0;
        if (k < 0.2) { const q = Math.sin(k / 0.2 * Math.PI / 2); sy = 1 - 0.28 * q; sx = 1 + 0.16 * q; pitch = 0.25 * q; sq.root.position.copy(j.from); }   // 웅크리기
        else if (k < 0.82) {                                                                                                      // 날기
          const q = (k - 0.2) / 0.62;
          sq.root.position.lerpVectors(j.from, j.to, ease(q));
          y = 4 * q * (1 - q) * j.h; sy = 1.14 - 0.1 * q; sx = 0.92; pitch = -0.45 + 0.9 * q; tail = Math.sin(q * Math.PI) * 0.6;
        } else { const q = Math.sin((k - 0.82) / 0.18 * Math.PI); sq.root.position.copy(j.to); sy = 1 - 0.22 * q; sx = 1 + 0.14 * q; }   // 착지
        body.position.y = y / SQ; body.scale.set(sx, sy, sx); body.rotation.x = pitch;
        if (sq.tail) sq.tail.rotation.x = -tail;
        if (k >= 1) { P.jump = null; body.scale.set(1, 1, 1); body.rotation.x = 0; }
      }
    });
    // 벽 떨어지기
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i]; d.t += dt;
      const k = Math.min(1, d.t / 0.42);
      d.m.position.y = SLAB + (k < 0.75 ? 3 * (1 - (k / 0.75) ** 2) : Math.sin((k - 0.75) / 0.25 * Math.PI) * 0.12);
      if (k >= 1) { d.m.position.y = SLAB; drops.splice(i, 1); }
    }
    // 차례 고리 · 이긴 다람쥐 · 도토리 · 갈 칸
    if (s) {
      const P = pawns[s.turn];
      ring.visible = !!P && s.winner < 0 && !P.out;
      if (P) { ring.position.set(P.s.root.position.x, TOP + 0.02, P.s.root.position.z); ring.scale.setScalar(1 + Math.sin(t * 4) * 0.06); }
      if (s.winner >= 0 && pawns[s.winner] && (cheer -= dt) < 0) { pawns[s.winner].s.poke(); cheer = 0.75; }
    }
    acorn.rotation.y += dt * 1.2; acorn.position.y = TOP + 0.26 + Math.sin(t * 2) * 0.05;
    for (const d of dyn.children) if (d.userData.cell != null) { const k = d.userData.cell === hover ? 1.35 : 1 + Math.sin(t * 5) * 0.08; d.scale.set(k, 1, k); }
    renderer.render(scene, cam);
  }
  function active(v) { if (v === on) return; on = v; if (on) { clock.getDelta(); resize(); frame(); } }

  return { render, fresh, active, resize };
}
