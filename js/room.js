// 작업실 방과 가구. 방은 바닥 8x8 (x, z 모두 -4 ~ 4), 뒷벽은 z=-4, 왼벽은 x=-4.
// 물건마다 spots[key]에 다람쥐가 설 자리(stand), 줌인 시점(view)을 적는다.
import * as THREE from 'three';

const M = (c, r = 0.8, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  o.position.set(x, y, z); o.castShadow = o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

export function buildRoom() {
  const room = new THREE.Group();
  const spots = {};
  const obstacles = [];
  const block = (x0, x1, z0, z1) => obstacles.push({ x0, x1, z0, z1 });

  const wood = M(0xa8703f, 0.7), woodDark = M(0x7a4a25, 0.75), cream = M(0xf6e7d2, 0.95);

  // ---------- 바닥 · 벽 ----------
  const planks = canvasTex(512, 512, (g, w, h) => {
    const tones = ['#d9a86c', '#d29f62', '#dcae74', '#cf9a5c'];
    for (let i = 0; i < 8; i++) {
      g.fillStyle = tones[i % 4]; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(90,50,20,.35)'; g.fillRect(0, i * 64, w, 2);
      const cut = (i * 197) % 512; g.fillRect(cut, i * 64, 2, 64);
    }
  });
  const floor = box(8, 0.3, 8, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.75 }), 0, -0.15, 0, room);
  floor.castShadow = false;

  box(8.2, 3.2, 0.2, cream, -0.1, 1.6, -4.1, room);                // 뒷벽
  box(0.2, 3.2, 8.2, M(0xf1dcc2, 0.95), -4.1, 1.6, -0.1, room);     // 왼벽
  box(8.2, 0.16, 0.06, woodDark, -0.1, 0.08, -3.98, room);           // 걸레받이
  box(0.06, 0.16, 8.2, woodDark, -3.98, 0.08, -0.1, room);

  // 창문 (왼벽)
  const win = new THREE.Group(); win.position.set(-3.97, 1.9, 2.3); room.add(win);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ color: 0xbfe3f5 }));
  sky.rotation.y = Math.PI / 2; win.add(sky);
  box(0.08, 0.08, 1.75, wood, 0.02, 0.69, 0, win); box(0.08, 0.08, 1.75, wood, 0.02, -0.69, 0, win);
  box(0.08, 1.45, 0.08, wood, 0.02, 0, 0.84, win); box(0.08, 1.45, 0.08, wood, 0.02, 0, -0.84, win);
  box(0.06, 1.3, 0.05, wood, 0.02, 0, 0, win); box(0.25, 0.06, 1.8, wood, 0.1, -0.72, 0, win);

  // 러그
  const rugTex = canvasTex(256, 256, (g) => {
    g.fillStyle = '#e5581c'; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fbf5ec'; g.lineWidth = 6;
    for (const r of [100, 70]) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  });
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.7, 48), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1, transparent: true }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.5, 0.012, 0.6); rug.receiveShadow = true; room.add(rug);

  // ---------- 책상 + 모니터 ----------
  const desk = new THREE.Group(); desk.position.set(-0.9, 0, -3.3); room.add(desk);
  box(2.4, 0.1, 1.1, wood, 0, 0.95, 0, desk);
  for (const x of [-1.1, 1.1]) for (const z of [-0.45, 0.45]) box(0.08, 0.9, 0.08, woodDark, x, 0.45, z, desk);
  box(0.6, 0.04, 0.22, M(0xf3efe9), -0.05, 1.02, 0.25, desk);       // 키보드
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.18, 16), M(0x3d6fb6)); mug.position.set(0.75, 1.09, 0.2); mug.castShadow = true; desk.add(mug);

  const monitor = new THREE.Group(); monitor.position.set(0, 0, -0.2); desk.add(monitor);
  box(0.12, 0.35, 0.12, M(0x2b2420), 0, 1.17, -0.05, monitor);
  box(0.5, 0.04, 0.3, M(0x2b2420), 0, 1.01, -0.05, monitor);
  box(1.62, 1.0, 0.08, M(0x221a15, 0.5), 0, 1.6, 0, monitor);
  const screenTex = canvasTex(512, 300, (g, w, h) => {
    const gr = g.createRadialGradient(w * 0.7, h * 0.3, 10, w * 0.6, h * 0.5, w * 0.8);
    gr.addColorStop(0, '#ff9a5a'); gr.addColorStop(0.5, '#e5581c'); gr.addColorStop(1, '#7a3218');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.font = '34px sans-serif';
    ['📁', '📁', '📁', '🧑‍💻', '✉️'].forEach((e, i) => g.fillText(e, 26, 52 + i * 48));
    g.fillStyle = 'rgba(34,26,21,.9)'; g.fillRect(0, h - 28, w, 28);
    g.fillStyle = '#e5581c'; g.fillRect(6, h - 23, 90, 18);
    g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText('uggaggi OS', 14, h - 9);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.88), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(0, 1.6, 0.045); monitor.add(screen);
  block(-2.15, 0.35, -4, -2.7);
  spots.monitor = {
    group: monitor, stand: [0.55, -2.4], reach: desk,   // 가까이 판정은 책상 기준 (모니터는 책상 안쪽이라 닿지 않음)
    view: { target: [-0.9, 1.6, -3.45], dir: [0, 0.1, 1], fit: [1.7, 1.05] },
    screen,
  };

  // ---------- 책장 (왼벽) ----------
  const shelf = new THREE.Group(); shelf.position.set(-3.65, 0, -0.6); room.add(shelf);
  const SH = 2.9, SW = 2.8, SD = 0.6;
  box(SD, 0.08, SW, woodDark, 0, SH, 0, shelf);
  for (const z of [-SW / 2, SW / 2]) box(SD, SH, 0.08, woodDark, 0, SH / 2, z, shelf);
  box(0.05, SH, SW, woodDark, -SD / 2 + 0.02, SH / 2, 0, shelf);
  const rows = [0.08, 0.78, 1.48, 2.18];
  rows.forEach(y => box(SD, 0.06, SW, wood, 0, y, 0, shelf));
  const books = new THREE.Group(); shelf.add(books);        // 3단계에서 진짜 책으로 바꿈
  const bc = [0xe5581c, 0x4f9d5a, 0xf2a33a, 0x3d6fb6, 0xd9482b, 0x8a5cc2, 0x2f8f8a];
  rows.forEach((y, r) => {
    let z = -SW / 2 + 0.12;
    let k = r * 3;
    while (z < SW / 2 - 0.5) {
      const th = 0.12 + (k % 3) * 0.03, hh = 0.48 + (k % 4) * 0.05;
      box(0.42, hh, th, M(bc[k % bc.length], 0.85), 0.04, y + 0.03 + hh / 2, z + th / 2, books);
      z += th + 0.015; k++;
      if (k % 9 === 4) z += 0.35;                            // 빈 자리
    }
  });
  block(-4, -3.25, -2.05, 0.85);
  spots.books = {
    group: shelf, stand: [-2.55, 1.5],
    view: { target: [-3.6, 1.45, -0.6], dir: [1, 0.12, 0], fit: [3.1, 3.2] },
    shelf, books, rows, size: { w: SW, d: SD, h: SH },
  };

  // ---------- 액자 (뒷벽) ----------
  const frame = new THREE.Group(); frame.position.set(2.0, 2.2, -3.97); room.add(frame);
  box(1.3, 1.0, 0.07, wood, 0, 0, 0, frame);
  const pic = canvasTex(256, 200, (g, w, h) => {
    g.fillStyle = '#fbf5ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f2a33a'; g.beginPath(); g.arc(w / 2, h + 40, 150, 0, Math.PI * 2); g.fill();
    g.font = '120px sans-serif'; g.textAlign = 'center'; g.fillText('🐿️', w / 2, h - 34);
  });
  const picM = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.84), new THREE.MeshBasicMaterial({ map: pic }));
  picM.position.z = 0.04; frame.add(picM);
  spots.frame = {
    group: frame, stand: [2.0, -2.9],
    view: { target: [2.0, 2.0, -3.9], dir: [0.15, 0.12, 1], fit: [2.4, 2.1] },
  };

  // 스탠드 조명 (장식)
  const lamp = new THREE.Group(); lamp.position.set(3.35, 0, -3.4); room.add(lamp);
  box(0.4, 0.05, 0.4, M(0x2b2420), 0, 0.03, 0, lamp);
  box(0.05, 2.0, 0.05, M(0x2b2420), 0, 1.0, 0, lamp);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.4, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc070, emissiveIntensity: 0.6, side: THREE.DoubleSide }));
  shade.position.y = 2.05; lamp.add(shade);
  const bulb = new THREE.PointLight(0xffb060, 3, 5, 1.5); bulb.position.y = 1.9; lamp.add(bulb);
  block(3.1, 3.6, -3.7, -3.15);

  // ---------- 편지함 ----------
  const mail = new THREE.Group(); mail.position.set(3.2, 0, -1.4); room.add(mail);
  box(0.1, 0.9, 0.1, M(0x6f625a), 0, 0.45, 0, mail);
  box(0.42, 0.36, 0.6, M(0xd9482b, 0.6), 0, 1.08, 0, mail);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.6, 20, 1, false, 0, Math.PI), M(0xd9482b, 0.6));
  top.rotation.set(Math.PI / 2, 0, -Math.PI / 2); top.position.y = 1.26; top.castShadow = true; mail.add(top);
  const flag = new THREE.Group(); flag.position.set(0.23, 1.1, 0.12); mail.add(flag);
  box(0.03, 0.4, 0.04, M(0xf7c948), 0, 0.2, 0, flag); box(0.03, 0.12, 0.16, M(0xf7c948), 0, 0.36, -0.08, flag);
  block(2.9, 3.5, -1.75, -1.05);
  spots.mail = {
    group: mail, stand: [2.35, -0.75], flag,
    view: { target: [3.2, 1.0, -1.4], dir: [1, 0.75, 1], fit: [2.4, 2.4] },
  };

  // ---------- 취미 자리 (빈 받침대) ----------
  const hobby = new THREE.Group(); hobby.position.set(2.4, 0, 2.4); room.add(hobby);
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.35, 32), M(0xefe3d3, 0.9));
  ped.position.y = 0.175; ped.castShadow = ped.receiveShadow = true; hobby.add(ped);
  const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#221a15'; g.lineWidth = 6; g.setLineDash([10, 8]); g.stroke();
    g.fillStyle = '#e5581c'; g.font = 'bold 72px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 68);
  }) }));
  q.scale.set(0.6, 0.6, 1); q.position.y = 0.95; hobby.add(q);
  block(1.8, 3.0, 1.8, 3.0);
  spots.hobby = {
    group: hobby, stand: [1.35, 1.55], bob: q,
    view: { target: [2.4, 0.6, 2.4], dir: [1, 0.75, 1], fit: [2.6, 2.6] },
  };

  // 화분 (장식)
  const plant = new THREE.Group(); plant.position.set(-3.35, 0, -3.35); room.add(plant);
  box(0.5, 0.5, 0.5, M(0xc8643a), 0, 0.25, 0, plant);
  for (const [x, y, z, r] of [[0, 0.95, 0, 0.42], [0.18, 1.25, 0.1, 0.3], [-0.15, 1.2, -0.12, 0.28]]) {
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), new THREE.MeshStandardMaterial({ color: 0x4f9d5a, roughness: 0.9, flatShading: true }));
    lf.position.set(x, y, z); lf.castShadow = true; plant.add(lf);
  }
  block(-3.8, -2.95, -3.8, -2.95);

  for (const [k, s] of Object.entries(spots)) s.group.userData.spot = k;
  return { room, floor, rug, spots, obstacles };
}
