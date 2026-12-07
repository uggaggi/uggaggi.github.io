// 모니터 안 바탕화면 "uggaggi OS". 모니터로 줌인하면 3D 화면 위에 딱 맞게 겹쳐 뜬다.
// 아이콘 = 프로젝트. 누르면 젤리 창이 열리고, 창은 끌어서 던질 수 있다.
import { PROJECTS } from './config.js';
import { DEMOS, W, H, lineReady } from './demos.js';

const el = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; parent?.append(e); return e; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeOS({ root, screenTexture, onExit }) {
  const icons = el('div', 'os-icons', root), desk = el('div', 'os-desk', root), bar = el('div', 'os-bar', root);
  el('b', 'os-name', bar).textContent = 'uggaggi OS';
  const tasks = el('div', 'os-tasks', bar), clock = el('span', 'os-clock', bar);
  const exit = el('button', 'os-exit', bar); exit.textContent = '방으로 (Esc)'; exit.onclick = () => { exit.blur(); onExit(); };

  const wins = [];          // 맨 뒤가 맨 위 창
  let count = 0, bw = 0, bh = 0, on = false;

  function paint(canvas, demo, t, m, scale) {
    const w = Math.round(W * scale), h = Math.round(H * scale), g = canvas.getContext('2d');
    if (canvas.width !== w) { canvas.width = w; canvas.height = h; }
    g.setTransform(scale, 0, 0, scale, 0, 0); g.save(); demo.draw(g, t, m); g.restore();
  }

  // ---------- 아이콘 ----------
  const buttons = PROJECTS.map(p => {
    const b = el('button', 'os-icon', icons), c = el('canvas', '', b);
    el('span', '', b).textContent = p.name;
    b.onclick = e => { open(p.id); if (e.detail) b.blur(); };
    b.draw = () => paint(c, DEMOS[p.id], DEMOS[p.id].still, null, 0.8);
    return b;
  });
  // 방에서 보이는 모니터 그림도 같은 바탕화면으로
  function paintIcons() {
    buttons.forEach(b => b.draw());
    const c = screenTexture.image, g = c.getContext('2d'), w = c.width, h = c.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#ff5a14'; g.fillRect(0, 0, w, h); g.fillStyle = '#221a15'; g.fillRect(0, h * 0.93, w, h * 0.07);
    buttons.forEach((b, i) => {
      const iw = w * 0.115, ih = iw * H / W, x = w * 0.025 + Math.floor(i / 4) * w * 0.14, y = h * 0.04 + (i % 4) * h * 0.215;
      g.drawImage(b.firstChild, x, y, iw, ih); g.strokeStyle = '#221a15'; g.lineWidth = 3; g.strokeRect(x, y, iw, ih);
    });
    screenTexture.needsUpdate = true;
  }
  Promise.all([lineReady, document.fonts?.load('800 24px "Pretendard Variable"', '가A')]).catch(() => {}).then(paintIcons);

  // ---------- 창 ----------
  function front(w) {
    wins.splice(wins.indexOf(w), 1); wins.push(w);
    wins.forEach((v, i) => { v.box.style.zIndex = i + 1; v.box.classList.toggle('top', v === w); v.task.classList.toggle('top', v === w); });
  }
  function open(id) {
    const p = PROJECTS.find(q => q.id === id);
    if (!p) return;
    const had = wins.find(w => w.p === p);
    if (had) { front(had); had.sv += 3; return; }
    const box = el('div', 'os-win', desk), jelly = el('div', 'os-jelly', box), head = el('div', 'os-head', jelly);
    el('span', '', head).textContent = p.name;
    const x = el('button', '', head); x.textContent = '✕'; x.setAttribute('aria-label', '닫기');
    const c = el('canvas', '', jelly), foot = el('div', 'os-foot', jelly);
    el('h3', '', foot).textContent = p.line;
    el('p', '', foot).textContent = p.stack;
    if (p.link) { const a = el('a', '', foot); a.href = p.link; a.textContent = '직접 해 보기 →'; }
    const task = el('button', '', tasks); task.textContent = p.name;
    const w = { p, box, c, task, jelly, t: 0, m: null, vx: 0, vy: 0, s: calm ? 0 : -0.35, sv: 0, k: 0, drag: null };
    wins.push(w); front(w);
    // 아이콘을 가리지 않는 오른쪽에, 열 때마다 조금씩 비켜서
    const ww = box.offsetWidth, wh = box.offsetHeight, left = Math.min(bw * 0.31, Math.max(0, bw - ww)), i = count++ % 5;
    w.x = Math.min(bw - ww, left + Math.max(0, bw - ww - left) * (0.3 + i * 0.16)); w.y = Math.max(0, (desk.clientHeight - wh) * (0.35 + (i * 2 % 5) * 0.14));
    w.x = Math.max(0, w.x);

    x.onclick = () => close(w);
    task.onclick = () => { task.blur(); front(w); w.sv += 3; };
    box.addEventListener('pointerdown', () => front(w));
    c.onpointermove = e => { const r = c.getBoundingClientRect(); w.m = { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; };
    c.onpointerleave = () => { w.m = null; };
    head.onpointerdown = e => { if (e.target === x) return; head.setPointerCapture(e.pointerId); w.drag = { x: e.clientX, y: e.clientY, t: performance.now() }; w.vx = w.vy = 0; };
    head.onpointermove = e => {
      if (!w.drag) return;
      const now = performance.now(), dt = Math.max(4, now - w.drag.t) / 1000, dx = e.clientX - w.drag.x, dy = e.clientY - w.drag.y;
      w.x += dx; w.y += dy;
      w.vx += (dx / dt - w.vx) * 0.5; w.vy += (dy / dt - w.vy) * 0.5;
      w.drag = { x: e.clientX, y: e.clientY, t: now };
    };
    head.onpointerup = head.onpointercancel = () => {
      if (w.drag && performance.now() - w.drag.t > 80) w.vx = w.vy = 0;    // 멈췄다가 놓으면 던지지 않음
      w.drag = null;
    };
  }
  function close(w = wins[wins.length - 1]) {
    if (!w) return false;
    wins.splice(wins.indexOf(w), 1); w.box.remove(); w.task.remove();
    if (wins.length) front(wins[wins.length - 1]);
    return true;
  }
  function step(d) {
    const i = buttons.indexOf(document.activeElement);
    buttons[i < 0 ? 0 : (i + d + buttons.length) % buttons.length].focus();
  }

  function show(v) { on = v; root.classList.toggle('on', v); root.inert = !v; }
  // rect: 모니터 화면이 놓인 자리 (px)
  function place(r) {
    bw = r.w; bh = r.h;
    Object.assign(root.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    root.classList.toggle('small', r.w < 760);
  }

  function update(dt) {
    if (!on) return;
    const now = new Date(); clock.textContent = `${now.getHours()}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const w of wins) {
      w.t += dt;
      const mx = Math.max(0, desk.clientWidth - w.box.offsetWidth), my = Math.max(0, desk.clientHeight - w.box.offsetHeight);
      if (!w.drag) {
        w.x += w.vx * dt; w.y += w.vy * dt;
        const f = Math.exp(-dt * 1.8); w.vx *= f; w.vy *= f;
        // 벽에 부딪히면 튕기면서 출렁
        if (w.x < 0 || w.x > mx) { w.x = Math.max(0, Math.min(mx, w.x)); w.sv -= Math.min(7, Math.abs(w.vx) / 220); w.vx *= -0.75; }
        if (w.y < 0 || w.y > my) { w.y = Math.max(0, Math.min(my, w.y)); w.sv += Math.min(7, Math.abs(w.vy) / 220); w.vy *= -0.75; }
      } else { const f = Math.exp(-dt * 6); w.vx *= f; w.vy *= f; }
      // 젤리: s는 납작/길쭉, k는 끌리는 쪽으로 기울기
      const n = 4, h = dt / n;
      for (let i = 0; i < n; i++) { w.sv += (-260 * w.s - 11 * w.sv) * h; w.s += w.sv * h; }
      w.k += (Math.max(-9, Math.min(9, -w.vx / 160)) - w.k) * Math.min(1, dt * 12);
      const s = calm ? 0 : Math.max(-0.4, Math.min(0.3, w.s)), k = calm ? 0 : w.k;
      w.box.style.transform = `translate(${w.x}px, ${w.y}px)`;
      w.jelly.style.transform = Math.abs(s) < 0.0008 && Math.abs(k) < 0.03 ? 'none' : `skewX(${k}deg) scale(${1 + s}, ${1 - s * 0.8})`;
      paint(w.c, DEMOS[w.p.id], w.t, w.m, Math.min(2.6, w.c.clientWidth / W * dpr) || 1);
    }
  }

  show(false);
  return { open, close, step, show, place, update, get on() { return on; } };
}
