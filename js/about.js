// 액자 → "혼자서 한 팀" 자기소개. 팀원 여섯 자리에 모두 같은 다람쥐가 앉아 있다.
// 팀원 그림은 3D 다람쥐에 모자 · 도구를 씌워 처음 열 때 한 번만 찍어 둔다 (모델 파일 없음).
import * as THREE from 'three';
import { makeSquirrel } from './squirrel.js';
import { ABOUT } from './config.js';

const el = (tag, cls, parent, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent?.append(e); return e; };

export function makeAbout({ root, onGo }) {
  // ---------- 글 ----------
  const head = el('header', '', root);
  el('h2', '', head, ABOUT.title);
  el('p', 'who', head, ABOUT.line);

  const team = el('section', 'team', root);
  el('h3', '', team, '우리 팀을 소개합니다');
  const list = el('ul', '', team);
  const imgs = ABOUT.team.map((m, i) => {
    const li = el('li', '', list); li.style.setProperty('--c', m.color); li.style.setProperty('--i', i);
    const img = el('img', '', li); img.alt = '';
    el('b', '', li, m.role); el('small', '', li, ABOUT.name);
    return img;
  });

  const ways = el('section', 'ways', root);
  for (const w of ABOUT.ways) {
    const d = el('div', '', ways);
    el('h4', '', d, w.icon + ' ' + w.title); el('p', '', d, w.line);
    if (w.go) { const b = el('button', '', d, w.goText + ' →'); b.onclick = () => onGo(w.go); }
  }
  const stack = el('div', 'stack', root);
  ABOUT.stack.forEach(s => el('span', '', stack, s));
  const rest = el('button', 'rest', root, ABOUT.rest.text + ' →'); rest.onclick = () => onGo(ABOUT.rest.go);

  // ---------- 팀원 그림 ----------
  let drawn = false;
  function draw() {
    if (drawn) return; drawn = true;
    const S = 320, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(S, S, false); r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xfff3e2, 0xc9a27a, 1.6));
    const sun = new THREE.DirectionalLight(0xfff4e0, 2.2); sun.position.set(3, 6, 8); scene.add(sun);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50); cam.position.set(1.1, 2.75, 6.2); cam.lookAt(0.2, 2.0, 0);
    ABOUT.team.forEach((m, i) => {
      const sq = makeSquirrel();
      sq.parts.acorn.visible = false;
      (PROPS[m.prop] || (() => {}))(sq.parts);
      sq.root.rotation.y = -0.18;
      sq.update(0.016, false);
      scene.add(sq.root); r.render(scene, cam); scene.remove(sq.root);
      imgs[i].src = r.domElement.toDataURL();
    });
    r.dispose(); r.forceContextLoss();
  }

  function show(v) {
    if (v) { try { draw(); } catch (e) { console.error(e); } root.scrollTop = 0; }
    root.classList.toggle('on', v); root.inert = !v;
  }
  show(false);
  return { show };
}

// ---------- 모자와 도구 (다람쥐 머리 · 손 좌표) ----------
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
const GLOW = c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); parent.add(m); return m;
}
const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const C = (r0, r1, h, n = 24) => new THREE.CylinderGeometry(r0, r1, h, n);
const HAND = [0, 1.58, 0.98];   // 손에 든 물건 자리

const PROPS = {
  ai({ head, hands }) {                       // 더듬이 머리띠 + 빛나는 칩
    add(head, new THREE.TorusGeometry(0.7, 0.04, 8, 32, Math.PI), M(0x221a15), 0, 0.12, 0.05);
    for (const s of [-1, 1]) {
      add(head, C(0.025, 0.025, 0.45, 8), M(0x221a15), s * 0.22, 0.95, 0.05, 0, 0, -s * 0.35);
      add(head, new THREE.SphereGeometry(0.11, 16, 12), GLOW(0x3ee0ff), s * 0.3, 1.17, 0.05);
    }
    const g = new THREE.Group(); g.position.set(...HAND); hands.add(g);
    add(g, B(0.5, 0.5, 0.08), M(0x1b2233)); add(g, B(0.26, 0.26, 0.02), GLOW(0x3ee0ff), 0, 0, 0.05);
    for (let i = -1; i <= 1; i++) for (const [x, y, w, h] of [[i * 0.14, 0.3, 0.05, 0.1], [i * 0.14, -0.3, 0.05, 0.1], [0.3, i * 0.14, 0.1, 0.05], [-0.3, i * 0.14, 0.1, 0.05]]) add(g, B(w, h, 0.03), M(0xf2c14e, { metalness: 0.6 }), x, y, 0);
  },
  server({ head, hands }) {                   // 헤드셋 + 작은 서버
    add(head, new THREE.TorusGeometry(0.8, 0.055, 8, 32, Math.PI), M(0x221a15), 0, 0.05, 0);
    for (const s of [-1, 1]) add(head, C(0.2, 0.2, 0.16), M(0x221a15), s * 0.8, 0.02, 0, 0, 0, Math.PI / 2);
    add(head, C(0.025, 0.025, 0.55, 8), M(0x221a15), -0.62, -0.25, 0.4, 0.9, 0, -0.5);
    add(head, new THREE.SphereGeometry(0.06, 12, 8), M(0xe5281c), -0.5, -0.4, 0.62);
    const g = new THREE.Group(); g.position.set(0, 1.64, 0.98); hands.add(g);
    add(g, B(0.48, 0.66, 0.3), M(0x2b2f3a));
    for (let i = 0; i < 4; i++) {
      add(g, B(0.4, 0.11, 0.01), M(0x3d4250), 0, 0.23 - i * 0.155, 0.152);
      add(g, B(0.05, 0.035, 0.01), GLOW(i % 2 ? 0xffb020 : 0x40ff7a), 0.14, 0.23 - i * 0.155, 0.16);
    }
  },
  screen({ head, hands }) {                   // 베레모 + 태블릿
    add(head, new THREE.SphereGeometry(0.52, 24, 12), M(0xe5281c, { roughness: 0.9 }), 0.12, 0.6, 0, 0, 0, -0.28).scale.set(1.2, 0.32, 1.15);
    add(head, C(0.03, 0.03, 0.1, 8), M(0xe5281c), 0.06, 0.8, 0, 0, 0, -0.28);
    const g = new THREE.Group(); g.position.set(...HAND); g.rotation.x = -0.2; hands.add(g);
    add(g, B(0.66, 0.46, 0.04), M(0x221a15));
    const ui = [[-0.18, 0.1, 0.22, 0.14, 0xff5fa2], [0.12, 0.1, 0.3, 0.14, 0x3ee0ff], [-0.03, -0.1, 0.52, 0.12, 0xffc21a]];
    for (const [x, y, w, h, c] of ui) add(g, B(w, h, 0.01), GLOW(c), x, y, 0.025);
  },
  robot({ head, hands }) {                    // 이마에 고글 + 스패너
    add(head, new THREE.TorusGeometry(0.7, 0.05, 8, 40), M(0x221a15), 0, 0.42, 0, Math.PI / 2 - 0.15).scale.set(1.05, 1, 1);
    for (const s of [-1, 1]) {
      add(head, C(0.16, 0.16, 0.14), M(0x6f625a, { metalness: 0.4 }), s * 0.24, 0.44, 0.62, Math.PI / 2 - 0.5);
      add(head, C(0.12, 0.12, 0.02), M(0x7fe0ff, { roughness: 0.05 }), s * 0.24, 0.48, 0.69, Math.PI / 2 - 0.5);
    }
    const g = new THREE.Group(); g.position.set(0, 1.62, 1.0); g.rotation.z = 0.7; hands.add(g);
    const steel = M(0xc9ced4, { metalness: 0.7, roughness: 0.3 });
    add(g, B(0.12, 0.62, 0.05), steel);
    add(g, new THREE.TorusGeometry(0.11, 0.05, 8, 20, Math.PI * 1.45), steel, 0, 0.4, 0, 0, 0, -Math.PI * 0.22);
  },
  site({ head, hands }) {                     // 안전모 + 고깔
    const y = M(0xffc21a, { roughness: 0.35 });
    add(head, new THREE.SphereGeometry(0.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), y, 0, 0.42, 0).scale.set(1.12, 0.85, 1.08);
    add(head, C(0.78, 0.8, 0.05, 32), y, 0, 0.43, 0.06);
    add(head, B(0.08, 0.06, 1.0), y, 0, 0.94, 0);
    const g = new THREE.Group(); g.position.set(0, 1.62, 0.98); hands.add(g);
    add(g, new THREE.ConeGeometry(0.22, 0.55, 24), M(0xff5a14, { roughness: 0.6 }), 0, 0.08, 0);
    add(g, C(0.14, 0.17, 0.08), M(0xffffff), 0, 0.05, 0);
    add(g, B(0.5, 0.05, 0.5), M(0xff5a14), 0, -0.2, 0);
  },
  biz({ head, hands }) {                      // 동그란 안경 + 서류 가방
    const ink = M(0x221a15);
    for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.16, 0.025, 8, 28), ink, s * 0.27, 0.1, 0.72);
    add(head, B(0.2, 0.025, 0.025), ink, 0, 0.13, 0.75);
    const g = new THREE.Group(); g.position.set(0, 1.55, 1.0); hands.add(g);
    add(g, B(0.66, 0.46, 0.17), M(0x7a4a25, { roughness: 0.6 }));
    add(g, new THREE.TorusGeometry(0.1, 0.03, 8, 16, Math.PI), ink, 0, 0.23, 0);
    add(g, B(0.1, 0.07, 0.02), M(0xf2c14e, { metalness: 0.6 }), 0, 0.12, 0.09);
    add(g, B(0.66, 0.02, 0.18), ink, 0, 0.05, 0);
  },
};
