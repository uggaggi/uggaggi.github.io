// 메인: 카메라, 다람쥐 이동, 물건 누르기 → 걸어가서 줌인.
import * as THREE from 'three';
import { buildRoom } from './room.js';
import { makeSquirrel } from './squirrel.js';
import { SPOTS } from './config.js';

const $ = id => document.getElementById(id);
const ui = { near: $('near'), panel: $('panel'), panelBody: $('panelBody'), back: $('back'), tip: $('tip'), bubble: $('bubble'), loader: $('loader') };

export function start() {
  const canvas = $('gl');
  const mobile = matchMedia('(pointer: coarse)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  let dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0xfbf5ec);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff3e2, 0xc9a27a, 1.25));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
  sun.position.set(5, 10, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  const { room, floor, rug, spots, obstacles } = buildRoom();
  scene.add(room);

  const sq = makeSquirrel();
  sq.root.scale.setScalar(0.3);
  sq.root.position.set(0.5, 0, 1.0);
  sq.root.rotation.y = 0.6;
  scene.add(sq.root);

  // ---------- 누를 수 있는 물건 표시 ----------
  // 1) 물건 위에 떠서 도는 주황 다이아 (게임의 NPC 머리 위 표시처럼)
  // 2) 마우스를 올리거나 가까이 가면 물건이 주황으로 은은하게 빛남
  // 3) 다이아 위에 떠 있는 간판 (누르면 그 물건으로 감)
  const GLOW = new THREE.Color(0xff7a30);
  const glow = {};
  const signs = [];
  function drawSign(text) {
    const c = document.createElement('canvas'), g = c.getContext('2d');
    const font = '800 44px "Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
    g.font = font;
    const h = 84, w = Math.ceil(g.measureText(text).width) + 64;
    c.width = w; c.height = h;
    g.font = font;
    g.fillStyle = '#221a15';                                   // 그림자
    g.beginPath(); g.roundRect(6, 8, w - 8, h - 10, 22); g.fill();
    g.fillStyle = '#fff'; g.strokeStyle = '#221a15'; g.lineWidth = 5;
    g.beginPath(); g.roundRect(3, 3, w - 10, h - 12, 20); g.fill(); g.stroke();
    g.fillStyle = '#221a15'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, (w - 4) / 2, (h - 6) / 2 + 2);
    return c;
  }
  room.updateMatrixWorld(true);   // 책상 안의 모니터처럼 묶인 물건도 실제 위치로 재도록
  for (const key in spots) {
    const mats = [];
    spots[key].group.traverse(o => {
      if (o.isMesh && o.material && o.material.emissive) {
        o.material = o.material.clone();   // 재질을 같이 쓰는 다른 물건까지 빛나지 않게
        mats.push({ m: o.material, base: o.material.emissive.clone(), bi: o.material.emissiveIntensity });
      }
    });
    const box = new THREE.Box3().setFromObject(spots[key].group);
    spots[key].box = spots[key].reach ? new THREE.Box3().setFromObject(spots[key].reach) : box;
    let gem = null;
    if (key !== 'hobby') {   // 취미 자리는 이미 "?"가 떠 있음
      gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xe5581c }));
      gem.scale.y = 1.5;
      gem.position.set((box.min.x + box.max.x) / 2, box.max.y + 0.35, (box.min.z + box.max.z) / 2);
      gem.userData.spot = key;   // 다이아를 눌러도 그 물건으로 감
      gem.userData.y = gem.position.y;
      scene.add(gem);
    }
    // 간판: 다이아 위 (취미 자리는 "?" 위)
    const tex = new THREE.CanvasTexture(drawSign(SPOTS[key].sign));
    tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, depthWrite: false, toneMapped: false }));
    const sh = 0.3;
    sign.scale.set(sh * tex.image.width / tex.image.height, sh, 1);
    sign.position.set((box.min.x + box.max.x) / 2, (gem ? gem.position.y : spots[key].bob.getWorldPosition(new THREE.Vector3()).y + 0.05) + 0.38, (box.min.z + box.max.z) / 2);
    sign.renderOrder = 10;
    sign.userData = { spot: key, y: sign.position.y, w: sign.scale.x, text: SPOTS[key].sign };
    scene.add(sign);
    signs.push(sign);
    glow[key] = { mats, k: 0, gem, s: 1, sign };
  }

  document.fonts && document.fonts.ready.then(() => {
    for (const sg of signs) {
      const c = drawSign(sg.userData.text), tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      sg.material.map.dispose(); sg.material.map = tex; sg.material.needsUpdate = true;
      sg.userData.w = 0.3 * c.width / c.height;
    }
  });

  // 목표 지점 표시
  const marker = new THREE.Mesh(new THREE.RingGeometry(0.12, 0.18, 32), new THREE.MeshBasicMaterial({ color: 0xe5581c, transparent: true, opacity: 0 }));
  marker.rotation.x = -Math.PI / 2; marker.position.y = 0.02; scene.add(marker);

  // ---------- 카메라 ----------
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const HOME_DIR = new THREE.Vector3(1, 0.95, 1).normalize();
  const HOME_TARGET = new THREE.Vector3(0, 0.9, 0);
  const goal = { target: HOME_TARGET.clone(), dir: HOME_DIR.clone(), zoom: 1 };
  const cur = { target: goal.target.clone(), dir: goal.dir.clone(), zoom: 1 };
  let D = 5, aspect = 1;

  function fitZoom(fit) { return Math.min(2 * D * aspect / fit[0], 2 * D / fit[1]) * 0.86; }
  function resize() {
    const w = innerWidth, h = innerHeight;
    aspect = w / h;
    D = Math.max(4.7, 6.6 / aspect);
    Object.assign(cam, { left: -D * aspect, right: D * aspect, top: D, bottom: -D });
    cam.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (focused) goal.zoom = fitZoom(spots[focused].view.fit);
  }

  // ---------- 상태 ----------
  let focused = null, pending = null, walkTo = null, stuckT = 0, lastDist = 0;
  const pos = sq.root.position;
  let heading = sq.root.rotation.y;
  const keys = new Set();

  function say(text, sec = 2.6) {
    ui.bubble.textContent = text;
    ui.bubble.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(() => ui.bubble.classList.remove('on'), sec * 1000);
  }
  const ARRIVE = { monitor: '제가 만든 것들이에요!', books: '공부한 걸 꽂아 둬요 📚', frame: '이게 저예요!', mail: '편지 환영해요 ✉️', hobby: '여긴 아직 비어 있어요' };
  const POKE = ['도토리는 제 거예요 🌰', '버그 잡는 중…', '물건 앞에서 Space!', '물건을 눌러 보세요!', '모델 학습 중… 🐿️'];

  function focus(key) {
    focused = key;
    const v = spots[key].view;
    goal.target.set(...v.target);
    goal.dir.set(...v.dir).normalize();
    goal.zoom = fitZoom(v.fit);
    document.body.classList.add('focused');
    ui.tip.classList.remove('on');
    clearTimeout(focus.t);
    focus.t = setTimeout(() => {
      ui.panelBody.innerHTML = SPOTS[key].html();
      ui.panel.className = 'on spot-' + key;
    }, 420);
    say(ARRIVE[key] || '');
  }
  function unfocus() {
    if (!focused) return;
    focused = null;
    clearTimeout(focus.t);
    goal.target.copy(HOME_TARGET); goal.dir.copy(HOME_DIR); goal.zoom = 1;
    document.body.classList.remove('focused');
    ui.panel.className = '';
  }
  function goToSpot(key) {
    if (focused === key) return;
    unfocus();
    const [x, z] = spots[key].stand;
    pending = key;
    walk(x, z);
  }
  function walk(x, z) {
    walkTo = new THREE.Vector2(x, z);
    stuckT = 0; lastDist = Infinity;
    marker.position.set(x, 0.02, z); marker.material.opacity = 1;
  }
  function arrive() {
    walkTo = null;
    if (pending) {
      const t = spots[pending].view.target;
      heading = Math.atan2(t[0] - pos.x, t[2] - pos.z);
      focus(pending);
      pending = null;
    }
  }

  function collide(p) {
    const r = 0.32;
    p.x = Math.max(-3.65, Math.min(3.7, p.x));
    p.z = Math.max(-3.65, Math.min(3.7, p.z));
    for (const o of obstacles) {
      const x0 = o.x0 - r, x1 = o.x1 + r, z0 = o.z0 - r, z1 = o.z1 + r;
      if (p.x > x0 && p.x < x1 && p.z > z0 && p.z < z1) {
        const m = Math.min(p.x - x0, x1 - p.x, p.z - z0, z1 - p.z);
        if (m === p.x - x0) p.x = x0; else if (m === x1 - p.x) p.x = x1; else if (m === p.z - z0) p.z = z0; else p.z = z1;
      }
    }
  }

  // ---------- 입력 ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hit(e) {
    ndc.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1);
    ray.setFromCamera(ndc, cam);
    for (const h of ray.intersectObjects(scene.children, true)) {
      let o = h.object;
      while (o) {
        if (o === sq.root) return { kind: 'squirrel' };
        if (o.userData.spot) return { kind: 'spot', key: o.userData.spot };
        o = o.parent;
      }
      if (h.object === floor || h.object === rug) return { kind: 'floor', point: h.point };
      return { kind: 'other' };
    }
    return null;
  }
  let down = null;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
    down = null;
    if (focused) { unfocus(); return; }
    const h = hit(e);
    if (!h) return;
    if (h.kind === 'squirrel') { sq.poke(); say(POKE[Math.floor(Math.random() * POKE.length)]); }
    else if (h.kind === 'spot') goToSpot(h.key);
    else if (h.kind === 'floor') { pending = null; walk(h.point.x, h.point.z); }
    $('hint').classList.add('off');
  });
  canvas.addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5;
    if (focused || mobile) return;
    const h = hit(e);
    const spot = h && h.kind === 'spot' ? h.key : null;
    canvas.style.cursor = spot ? LOOK_CURSOR : h && h.kind === 'squirrel' ? 'pointer' : 'default';
    if (spot) {
      ui.tip.textContent = SPOTS[spot].label;
      ui.tip.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 14}px)`;
      ui.tip.classList.add('on');
    } else ui.tip.classList.remove('on');
    hovered = spot;
  });
  const LOOK_CURSOR = `url("data:image/svg+xml,${encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='34' height='34' viewBox='0 0 34 34'>" +
    "<path d='M20.5 20.5l9 9' stroke='#221a15' stroke-width='5' stroke-linecap='round'/>" +
    "<circle cx='13' cy='13' r='10' fill='#fff' stroke='#221a15' stroke-width='3'/>" +
    "<circle cx='13' cy='13' r='4.5' fill='#e5581c'/></svg>")}") 13 13, pointer`;
  const mouse = { x: 0, y: 0 };
  let hovered = null;

  // 가까운 물건: 물건 자체(바닥에서 본 테두리)까지 이 거리 안이면 Space로 연다.
  // 바라보는 방향과 상관없이, 붙어 있는 동안은 계속 켜져 있다.
  let near = null;
  function nearest() {
    let best = null, bd = 0.85;
    for (const key in spots) {
      const b = spots[key].box;
      const dx = Math.max(b.min.x - pos.x, 0, pos.x - b.max.x);
      const dz = Math.max(b.min.z - pos.z, 0, pos.z - b.max.z);
      const d = Math.hypot(dx, dz);
      if (d < bd) { bd = d; best = key; }
    }
    return best;
  }
  function openNear() {
    if (!near) return false;
    const t = spots[near].view.target;
    heading = Math.atan2(t[0] - pos.x, t[2] - pos.z);
    walkTo = null; pending = null;
    focus(near);
    return true;
  }

  const KEYMAP = { w: 'u', arrowup: 'u', s: 'd', arrowdown: 'd', a: 'l', arrowleft: 'l', d: 'r', arrowright: 'r' };
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { unfocus(); return; }
    if (e.key === ' ' || e.key === 'Enter') {
      if (e.target.closest('a, input, textarea')) return;
      e.preventDefault();
      if (focused) unfocus(); else openNear();
      return;
    }
    const k = KEYMAP[e.key.toLowerCase()];
    if (k && !e.target.closest('input, textarea')) { keys.add(k); e.preventDefault(); }
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.key.toLowerCase()]; if (k) keys.delete(k); });
  ui.back.addEventListener('click', unfocus);

  // ---------- 루프 ----------
  const clock = new THREE.Clock();
  const v = new THREE.Vector2();
  let t = 0, first = true, frames = 0, acc = 0;
  const lerpAngle = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
  const tmp = new THREE.Vector3();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;

    // 이동 방향
    v.set(0, 0);
    const kx = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
    const kf = (keys.has('u') ? 1 : 0) - (keys.has('d') ? 1 : 0);
    if (kx || kf) {
      walkTo = null; pending = null; unfocus();
      v.set(0.707 * kx - 0.707 * kf, -0.707 * kx - 0.707 * kf).normalize();   // 화면 기준 위 = 방 안쪽
      $('hint').classList.add('off');
    } else if (walkTo) {
      const dx = walkTo.x - pos.x, dz = walkTo.y - pos.z, dist = Math.hypot(dx, dz);
      if (dist < 0.06) arrive();
      else {
        v.set(dx / dist, dz / dist);
        if (dist > lastDist - 0.002) stuckT += dt; else stuckT = 0;
        lastDist = dist;
        if (stuckT > 0.5) arrive();
      }
    }
    const moving = v.lengthSq() > 0;
    if (moving) {
      const sp = 2.3 * dt;
      pos.x += v.x * sp; pos.z += v.y * sp;
      collide(pos);
      heading = Math.atan2(v.x, v.y);
    }
    sq.root.rotation.y = lerpAngle(sq.root.rotation.y, heading, Math.min(1, dt * 10));
    sq.update(dt, moving);
    marker.material.opacity = Math.max(0, marker.material.opacity - dt * (walkTo ? 0.3 : 3));

    // 물건 작은 움직임
    spots.hobby.bob.position.y = 0.95 + Math.sin(t * 2) * 0.07;
    const flagUp = hovered === 'mail' || focused === 'mail' || near === 'mail';

    // 가까운 물건 위에 "Space" 표시
    const n = focused || walkTo ? null : nearest();
    if (n !== near) {
      near = n;
      if (n) ui.near.innerHTML = `<kbd>Space</kbd>${SPOTS[n].label}`;
      ui.near.classList.toggle('on', !!n);
    }
    spots.mail.flag.rotation.x += ((flagUp ? -1.4 : 0) - spots.mail.flag.rotation.x) * Math.min(1, dt * 8);

    // 강조: 마우스를 올린 물건 > 가까운 물건 > 걸어가는 중인 물건
    const hl = focused ? null : (hovered || near || pending);
    for (const key in glow) {
      const g = glow[key], on = key === hl;
      g.k += ((on ? 1 : 0) - g.k) * Math.min(1, dt * 10);
      const amt = g.k * (0.32 + 0.12 * Math.sin(t * 6));
      for (const { m, base, bi } of g.mats) {
        m.emissive.copy(base).lerp(GLOW, Math.min(1, g.k));
        m.emissiveIntensity = bi * (1 - g.k) + amt;
      }
      g.s += ((focused ? 0 : on ? 1.35 : 1) - g.s) * Math.min(1, dt * 8);
      if (g.gem) {
        g.gem.scale.set(g.s, g.s * 1.5, g.s);
        g.gem.visible = g.s > 0.02;
        g.gem.rotation.y += dt * (on ? 5 : 1.6);
        g.gem.position.y = g.gem.userData.y + Math.sin(t * 2.4 + key.length) * 0.07;
      }
      const ss = Math.min(1, Math.max(0, g.s)) * (1 + g.k * 0.12);
      g.sign.scale.set(g.sign.userData.w * ss, 0.3 * ss, 1);
      g.sign.visible = ss > 0.02;
      g.sign.position.y = g.sign.userData.y + Math.sin(t * 2.4 + key.length) * 0.07;
    }

    // 카메라: 방에서는 마우스 따라 살짝 돌아감
    if (!focused) goal.dir.copy(HOME_DIR).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -mouse.x * 0.16);
    const k = first ? 1 : 1 - Math.exp(-dt * 4.5);
    cur.target.lerp(goal.target, k);
    cur.dir.lerp(goal.dir, k).normalize();
    cur.zoom += (goal.zoom - cur.zoom) * k;
    cam.position.copy(cur.target).addScaledVector(cur.dir, 30);
    cam.lookAt(cur.target);
    cam.zoom = cur.zoom;
    cam.updateProjectionMatrix();

    renderer.render(scene, cam);

    // 말풍선은 다람쥐 머리 위
    tmp.copy(pos); tmp.y += 1.35; tmp.project(cam);
    ui.bubble.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth}px, ${(1 - tmp.y) / 2 * innerHeight}px) translate(-50%, -100%)`;

    if (near) {
      tmp.set(...spots[near].view.target); tmp.y += 0.5; tmp.project(cam);
      ui.near.style.transform = `translate(${(tmp.x + 1) / 2 * innerWidth}px, ${(1 - tmp.y) / 2 * innerHeight}px) translate(-50%, -100%)`;
    }

    if (first) { first = false; ui.loader.classList.add('done'); setTimeout(() => say(mobile ? '안녕하세요! 바닥을 눌러 보세요' : '안녕하세요! 방향키로 걸어 보세요', 3.5), 600); }
    frames++; acc += dt;
    if (acc > 1) {
      if (frames / acc < 40 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); renderer.setPixelRatio(dpr); resize(); }
      frames = 0; acc = 0;
    }
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}
