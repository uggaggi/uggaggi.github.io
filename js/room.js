// 작업실 방과 가구. 방은 바닥 8x8 (x, z 모두 -4 ~ 4), 뒷벽은 z=-4, 왼벽은 x=-4.
// 물건마다 spots[key]에 다람쥐가 설 자리(stand), 줌인 시점(view)을 적는다.
// view.clip: 줌인하면 물건 앞 이 거리보다 카메라 쪽에 있는 가구(편지함 등)를 잘라 가리지 않게 한다. 다람쥐는 자르지 않는다.
// face: 도착했을 때 다람쥐가 볼 방향 (없으면 물건 쪽).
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
  box(0.2, 3.2, 8.0, M(0xf1dcc2, 0.95), -4.1, 1.6, 0, room);        // 왼벽 (뒷벽과 겹치지 않게)
  box(8.2, 0.16, 0.06, woodDark, -0.1, 0.08, -3.98, room);           // 걸레받이
  box(0.06, 0.16, 7.99, woodDark, -3.98, 0.08, 0.005, room);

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
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.35, 48), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1, transparent: true }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(-0.4, 0.012, -0.3); rug.receiveShadow = true; room.add(rug);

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
  const screenTex = canvasTex(1024, 600, (g, w, h) => { g.fillStyle = '#ff5a14'; g.fillRect(0, 0, w, h); });   // 바탕화면 그림은 os.js가 그림
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.88), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
  screen.position.set(0, 1.6, 0.055); monitor.add(screen);
  block(-2.15, 0.35, -4, -2.7);
  spots.monitor = {
    group: monitor, stand: [0.55, -2.4], reach: desk,   // 가까이 판정은 책상 기준 (모니터는 책상 안쪽이라 닿지 않음)
    view: { target: [-0.9, 1.6, -3.45], dir: [0, 0, 1], fit: [1.42, 0.9], clip: 0.3 },   // 정면: 위에 겹치는 바탕화면과 딱 맞게
    screen,
  };

  // ---------- 책장 (왼벽) ----------
  const shelf = new THREE.Group(); shelf.position.set(-3.65, 0, -0.6); room.add(shelf);
  const SH = 2.9, SW = 2.8, SD = 0.6;
  box(SD, 0.08, SW, woodDark, 0, SH, 0, shelf);
  for (const z of [-SW / 2, SW / 2]) box(SD, SH, 0.08, woodDark, 0, SH / 2, z, shelf);
  box(0.05, SH, SW, woodDark, -SD / 2 + 0.02, SH / 2, 0, shelf);
  const rows = [0.08, 0.78, 1.48, 2.18];
  rows.forEach(y => box(SD - 0.04, 0.06, SW - 0.17, wood, -0.01, y, 0, shelf));   // 옆판 안쪽에 쏙 (면이 겹치면 깜빡임)
  const books = new THREE.Group(); shelf.add(books);        // 진짜 책은 bookshelf.js가 books/list.js를 읽어 꽂음
  // 장식 (책이 아닌 것): 도토리 단지, 선인장, 상자
  const deco = (o, y, z) => { o.position.set(0, y, z); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); shelf.add(o); };
  const jar = new THREE.Group();
  jar.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.26, 20), new THREE.MeshStandardMaterial({ color: 0xd8eef2, roughness: 0.15, transparent: true, opacity: 0.55 })));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 20), M(0x7a4a25)); lid.position.y = 0.15; jar.add(lid);
  for (let i = 0; i < 5; i++) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), M(0xa8622c, 0.6));
    a.scale.y = 1.25; a.position.set(Math.cos(i * 2.4) * 0.06, -0.07 + (i % 2) * 0.06, Math.sin(i * 2.4) * 0.06); jar.add(a);
  }
  jar.children[0].position.y = 0; deco(jar, rows[1] + 0.16, -1.05);
  const cactus = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 16), M(0xd0643a)); cactus.add(pot);
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 10), M(0x4f9d5a, 0.9)); body.position.y = 0.2; cactus.add(body);
  deco(cactus, rows[3] + 0.11, -1.0);
  for (const [z, w] of [[-0.75, 0.62], [0.05, 0.58]]) {
    const bx = new THREE.Group();
    bx.add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, w), M(0xc89a62, 0.9)));
    const lab = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.1, w * 0.5), M(0xfbf5ec)); lab.position.x = 0.215; bx.add(lab);
    deco(bx, rows[0] + 0.2, z);
  }
  block(-4, -3.25, -2.05, 0.85);
  spots.books = {
    group: shelf, stand: [-2.8, 1.15], face: 1.9,   // 책장 왼쪽 옆에서 화면 쪽을 봄
    view: { target: [-3.6, 1.45, -0.35], dir: [1, 0.12, 0], fit: [4.3, 3.2], clip: 0.75 },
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
  picM.position.z = 0.05; frame.add(picM);
  spots.frame = {
    group: frame, stand: [2.0, -2.9],
    view: { target: [2.0, 2.0, -3.9], dir: [0.15, 0.12, 1], fit: [2.4, 2.1], clip: 0.8 },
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

  // ---------- 도토리 가게 (취미) ----------
  // 화면 쪽을 보는 계단식 진열대. 도토리와 물건은 acorns.js가 올림
  const hobby = new THREE.Group(); hobby.position.set(2.75, 0, 2.75); hobby.rotation.y = Math.PI / 4; room.add(hobby);
  const steps = [{ y: 0.22, z: 0.4 }, { y: 0.58, z: 0 }, { y: 0.94, z: -0.4 }], HW = 1.8;
  const green = M(0x1f9a63, 0.7);
  for (const s of steps) {
    box(HW, s.y - 0.05, 0.39, green, 0, (s.y - 0.05) / 2, s.z, hobby);
    box(HW + 0.06, 0.05, 0.43, wood, 0, s.y - 0.025, s.z + 0.015, hobby);
  }
  for (const o of [-0.45, 0, 0.45]) block(2.75 + o - 0.45, 2.75 + o + 0.45, 2.75 - o - 0.45, 2.75 - o + 0.45);
  spots.hobby = {
    group: hobby, stand: [1.35, 3.65], face: 0.9,   // 진열대 왼쪽 옆에서 화면 쪽을 봄
    view: { target: [2.75, 1.58, 2.75], dir: [1, 0.6, 1], fit: [2.7, 3.75] },
    steps, width: HW,
  };

  // ---------- 게임 탁자 (도토리 길막기) ----------
  // 낮은 탁자 위에 9x9 판, 다람쥐 말 둘, 노란 울타리. 누르면 play/로 가는 패널이 뜸
  const game = new THREE.Group(); game.position.set(-1.9, 0, 2.3); game.rotation.y = Math.PI / 4; room.add(game);
  box(1.15, 0.08, 1.15, woodDark, 0, 0.42, 0, game);
  for (const [x, z] of [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]]) box(0.08, 0.4, 0.08, woodDark, x, 0.2, z, game);
  const boardTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#6b3d17'; g.fillRect(0, 0, w, w);
    const u = (w - 16) / 9;
    g.fillStyle = '#e9c48a';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) g.fillRect(8 + c * u + 2, 8 + r * u + 2, u - 4, u - 4);
    g.fillStyle = '#ffd60a'; g.strokeStyle = '#221a15'; g.lineWidth = 3;
    for (const [x, y, ww, hh] of [[8 + 2 * u, 8 + 4 * u - 3, 2 * u, 6], [8 + 5 * u - 3, 8 + 2 * u, 6, 2 * u], [8 + 4 * u, 8 + 6 * u - 3, 2 * u, 6]]) { g.fillRect(x, y, ww, hh); g.strokeRect(x, y, ww, hh); }
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.9), [woodDark, woodDark, new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.8 }), woodDark, woodDark, woodDark]);
  board.position.y = 0.48; board.castShadow = board.receiveShadow = true; game.add(board);
  for (const [color, x, z] of [[0xe5581c, 0, 0.3], [0x1f5fd0, 0.1, -0.3]]) {
    const pawn = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.12, 16), M(color, 0.5));
    pawn.position.set(x, 0.56, z); pawn.castShadow = true; game.add(pawn);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), M(color, 0.5));
    head.position.set(x, 0.65, z); head.castShadow = true; game.add(head);
  }
  block(-2.6, -1.2, 1.6, 3.0);
  spots.game = {
    group: game, stand: [-2.85, 3.25],   // 탁자 왼쪽 앞에 서서 패널(오른쪽)을 가리지 않음
    view: { target: [-1.6, 0.5, 2.0], dir: [1, 0.95, 1], fit: [3.4, 2.8] },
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
