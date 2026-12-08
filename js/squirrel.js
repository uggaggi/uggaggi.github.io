// 3D 다람쥐. 기본 도형만으로 만든다. 원래 크기는 키 약 3.5, 방에서는 scale로 줄여 쓴다.
import * as THREE from 'three';

export function makeSquirrel() {
  const M = (c, r = 0.8) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const fur = M(0xd46a2a), furDark = M(0xb5561c), furTip = M(0xe8904c), cream = M(0xf7e4c6);
  const pink = M(0xf09a92), noseM = M(0x2b1a12, 0.35), eyeM = M(0x120a06, 0.12), whiteM = M(0xffffff, 0.3);
  const acornM = M(0xb26b2e, 0.45), capM = M(0x6b4322, 0.95);
  const ball = (r, mat, seg = 32) => new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  const put = (o, x, y, z, parent) => { o.position.set(x, y, z); parent.add(o); return o; };

  const root = new THREE.Group();   // 방 안 위치 · 방향 (밖에서 움직임)
  const sq = new THREE.Group();     // 점프 · 기울기 (안에서 움직임)
  root.add(sq);

  const bodyG = new THREE.Group(); sq.add(bodyG);
  put(ball(1, fur), 0, 1.05, 0, bodyG).scale.set(0.85, 1.0, 0.78);
  put(ball(1, cream), 0, 0.98, 0.4, bodyG).scale.set(0.58, 0.72, 0.42);
  const feet = [];
  for (const s of [-1, 1]) {
    put(ball(0.42, fur), s * 0.5, 0.52, 0.12, bodyG);
    const f = put(ball(0.2, fur), s * 0.38, 0.12, 0.48, sq); f.scale.set(1.1, 0.55, 1.6); feet.push(f);
  }

  const up = new THREE.Vector3(0, 1, 0);
  function limb(a, b, r, mat, parent) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const d = B.clone().sub(A); const len = d.length();
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 12), mat);
    m.position.copy(A).add(B).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(up, d.normalize());
    parent.add(m); return m;
  }
  const hands = new THREE.Group(); bodyG.add(hands);
  for (const s of [-1, 1]) {
    limb([s * 0.52, 1.62, 0.32], [s * 0.2, 1.42, 0.78], 0.11, fur, hands);
    put(ball(0.12, cream), s * 0.17, 1.42, 0.82, hands);
  }
  const acorn = new THREE.Group();
  put(ball(0.2, acornM), 0, -0.04, 0, acorn).scale.set(1, 1.25, 1);
  put(new THREE.Mesh(new THREE.SphereGeometry(0.23, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), capM), 0, 0.1, 0, acorn).scale.set(1, 0.6, 1);
  put(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.13, 8), capM), 0, 0.26, 0, acorn);
  put(acorn, 0, 1.55, 0.9, hands);

  const head = new THREE.Group(); head.position.set(0, 2.15, 0.05); bodyG.add(head);
  put(ball(0.72, fur, 40), 0, 0, 0, head).scale.set(1.08, 0.95, 0.98);
  const cheeks = [];
  for (const s of [-1, 1]) {
    const c = put(ball(0.32, cream), s * 0.36, -0.2, 0.45, head); c.scale.set(1, 0.85, 0.9); cheeks.push(c);
    put(ball(0.08, pink, 16), s * 0.5, -0.09, 0.64, head).scale.set(1, 0.6, 0.35);
  }
  put(ball(0.2, cream), 0, -0.12, 0.66, head);
  put(ball(0.075, noseM, 16), 0, -0.02, 0.86, head).scale.set(1.3, 0.9, 1);
  for (const s of [-1, 1]) put(new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.02), whiteM), s * 0.032, -0.31, 0.75, head);
  const eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * 0.27, 0.1, 0.6); head.add(e);
    put(ball(0.115, eyeM, 20), 0, 0, 0, e).scale.set(1, 1.15, 0.8);
    put(ball(0.036, whiteM, 10), 0.035, 0.05, 0.085, e);
    eyes.push(e);
  }
  const ears = [];
  for (const s of [-1, 1]) {
    const ear = new THREE.Group(); ear.position.set(s * 0.42, 0.52, -0.05); ear.rotation.set(-0.1, 0, -s * 0.25); head.add(ear);
    put(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.45, 20), fur), 0, 0.2, 0, ear);
    put(new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 16), pink), 0, 0.16, 0.07, ear);
    put(new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 10), furDark), 0, 0.5, 0, ear);
    ears.push(ear);
  }

  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.6); sq.add(tail);
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.25, 0.5, -0.55], [0.55, 1.4, -0.85], [0.6, 2.3, -0.7], [0.45, 2.85, -0.25], [0.25, 2.75, 0.15]].map(p => new THREE.Vector3(...p)));
  const N = 16;
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1);
    put(ball(0.32 + 0.3 * Math.sin(Math.PI * u), i > N - 4 ? furTip : (i % 2 ? fur : furDark), 22), ...curve.getPoint(u).toArray(), tail);
  }

  sq.traverse(o => { if (o.isMesh) o.castShadow = true; });

  // ---------- 움직임 ----------
  let t = 0, phase = 0, walkAmt = 0, nextBlink = 2, blink = -1, nextTwitch = 3, twitch = -1, hop = -1, nibble = 0;

  function update(dt, moving, lookYaw = 0) {
    t += dt;
    walkAmt += ((moving ? 1 : 0) - walkAmt) * Math.min(1, dt * 8);
    if (moving) phase += dt * 13;

    // 걷기: 콩콩 뛰며 앞으로 살짝 숙임
    const bounce = Math.abs(Math.sin(phase)) * 0.38 * walkAmt;
    let jump = 0;
    if (hop >= 0) { hop += dt; const p = hop / 0.5; jump = p < 1 ? Math.sin(p * Math.PI) * 0.9 : 0; if (p >= 1) hop = -1; }
    sq.position.y = bounce + jump;
    sq.rotation.x = 0.16 * walkAmt;
    feet.forEach((f, i) => { f.position.z = 0.48 + Math.sin(phase + i * Math.PI) * 0.18 * walkAmt; });

    bodyG.scale.y = 1 + Math.sin(t * 2.2) * 0.012 * (1 - walkAmt);
    tail.rotation.z = Math.sin(t * 1.5) * 0.09;
    tail.rotation.x = Math.sin(t * 1.1) * 0.05 + Math.sin(phase) * 0.14 * walkAmt;

    head.rotation.y += (lookYaw + Math.sin(t * 0.45) * 0.25 * (1 - walkAmt) - head.rotation.y) * Math.min(1, dt * 5);
    head.rotation.z = Math.sin(t * 1.3) * 0.03;

    if (t > nextBlink && blink < 0) blink = 0;
    if (blink >= 0) {
      blink += dt;
      const s = blink < 0.08 ? 1 - blink / 0.08 : Math.min(1, (blink - 0.08) / 0.08);
      eyes.forEach(e => e.scale.y = Math.max(0.08, s));
      if (blink > 0.16) { blink = -1; nextBlink = t + 2 + Math.random() * 3; }
    }
    if (t > nextTwitch && twitch < 0) twitch = 0;
    if (twitch >= 0) {
      twitch += dt;
      ears[1].rotation.x = -0.1 + Math.sin(twitch * 30) * 0.15 * (1 - twitch / 0.3);
      if (twitch > 0.3) { twitch = -1; ears[1].rotation.x = -0.1; nextTwitch = t + 3 + Math.random() * 4; }
    }
    if (nibble > 0) {
      nibble = Math.max(0, nibble - dt * 1.2);
      const k = Math.sin(nibble * Math.PI);
      hands.position.set(0, k * 0.28, -k * 0.05);
      cheeks.forEach(c => c.scale.set(1 + k * 0.15, 0.85 + k * 0.1, 0.9));
    }
  }

  // 누르면 점프하고 도토리 냠
  function poke() { if (hop < 0) hop = 0; nibble = 1; }

  return { root, update, poke, hitMeshes: sq, parts: { head, hands, acorn } };   // parts: 모자 · 도구를 씌울 자리 (about.js)
}
