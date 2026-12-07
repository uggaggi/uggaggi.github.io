// 프로젝트 창 안에서 도는 작은 그림들. 그 프로그램이 하는 일을 글 대신 보여 준다.
// 실제 화면이나 고객 데이터가 아니라 전부 코드로 흉내 낸 그림이다.
// 함수마다 (g, t, m): g = 480x300 좌표로 맞춰진 2D 캔버스, t = 흐른 시간(초), m = 마우스 {x, y} 또는 null
export const W = 480, H = 300;

const FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
const OK = '#12b455', NG = '#ff2e1f', INK = '#221a15';
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const pop = x => { x = clamp(x); return x === 0 ? 0 : 1 + Math.pow(2, -9 * x) * Math.sin((x * 9 - 0.75) * 2.1) * (1 - x); };   // 톡 튀어나옴
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5; return s - Math.floor(s); };
const bg = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, W, H); };
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const text = (g, s, x, y, px, color, align = 'left', weight = 800) => { g.font = `${weight} ${px}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
function stamp(g, s, x, y, color, k) {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.rotate(-0.12); g.scale(pop(k), pop(k));
  rr(g, -62, -32, 124, 64, 12); g.fillStyle = color; g.fill();
  text(g, s, 0, 3, 46, '#fff', 'center'); g.restore();
}
function arrow(g, x, y, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath();
  [[0, 0], [0, 25], [6, 19], [11, 29], [15, 27], [10, 17], [18, 17]].forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b));
  g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 2.5; g.lineJoin = 'round'; g.fill(); g.stroke(); g.restore();
}

// ---------- 재단품 도면 비교: 부품이 도면 위로 맞춰지고 OK / NG ----------
function platePath(g, bad) {
  g.beginPath();
  g.moveTo(-120, -70); g.lineTo(70, -70); g.lineTo(120, -25);
  if (bad) { g.lineTo(120, 12); g.lineTo(88, 24); g.lineTo(92, 48); g.lineTo(120, 58); }
  g.lineTo(120, 70); g.lineTo(-85, 70); g.lineTo(-120, 35); g.closePath();
  for (const [x, y, r] of [[-78, -30, 15], [0, 0, 28], [70, 34, 13]]) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2, true); }
}
function cut(g, t) {
  const n = Math.floor(t / 4.6), u = t % 4.6, bad = n % 2 === 0;
  bg(g, '#0b6b52');
  g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 1; g.beginPath();
  for (let x = 0; x <= W; x += 24) { g.moveTo(x, 0); g.lineTo(x, H); }
  for (let y = 12; y <= H; y += 24) { g.moveTo(0, y); g.lineTo(W, y); }
  g.stroke();
  const k = ease(u / 1.5), out = ease((u - 4.1) / 0.5);
  g.save(); g.translate(210 + (1 - k) * -330 + out * 430, 150 + (1 - k) * 50); g.rotate((1 - k) * -0.7);
  platePath(g, bad); g.fillStyle = '#dfe5ea'; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fill('nonzero');
  g.restore();
  g.save(); g.translate(210, 150); platePath(g, false); g.setLineDash([9, 6]); g.lineWidth = 3; g.strokeStyle = '#ffe600'; g.stroke(); g.restore();
  if (u > 1.7 && u < 4.1) {
    if (bad) {
      g.save(); g.translate(210, 150); g.beginPath(); g.moveTo(120, 12); g.lineTo(88, 24); g.lineTo(92, 48); g.lineTo(120, 58); g.closePath();
      g.fillStyle = NG; g.globalAlpha = 0.65 + 0.35 * Math.sin(t * 12); g.fill(); g.globalAlpha = 1;
      g.beginPath(); g.arc(106, 35, 38, 0, Math.PI * 2); g.lineWidth = 5; g.strokeStyle = NG; g.stroke(); g.restore();
    }
    stamp(g, bad ? 'NG' : 'OK', 400, 70, bad ? NG : OK, (u - 1.8) / 0.5);
  }
}

// ---------- RT 이미지 판정: 용접부 사진을 훑으며 결함 찾기 ----------
let film;
function makeFilm() {
  film = document.createElement('canvas'); film.width = W; film.height = H;
  const g = film.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, H);
  [[0, '#23272b'], [0.3, '#3b4146'], [0.38, '#9da5aa'], [0.5, '#c9cfd2'], [0.62, '#9da5aa'], [0.7, '#3b4146'], [1, '#23272b']].forEach(([a, c]) => gr.addColorStop(a, c));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.lineWidth = 3;
  for (let i = 0; i < 44; i++) { g.strokeStyle = `rgba(${i % 2 ? 255 : 30},${i % 2 ? 255 : 34},${i % 2 ? 255 : 38},.1)`; g.beginPath(); g.ellipse(i * 12 - 18, 150, 17, 40 + rnd(i) * 7, 0, -1.4, 1.4); g.stroke(); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(rnd(i + 0.3) * W, rnd(i + 0.6) * H, 2, 2); }
  g.fillStyle = 'rgba(20,22,25,.85)';
  for (const [x, y, r] of [[112, 142, 7], [126, 155, 5], [104, 160, 4], [133, 140, 3.5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(15,17,20,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(292, 138);
  for (const [x, y] of [[308, 148], [322, 143], [340, 156], [356, 151], [374, 163]]) g.lineTo(x, y);
  g.stroke();
}
function rt(g, t) {
  if (!film) makeFilm();
  g.drawImage(film, 0, 0);
  const u = t % 5.5, sx = u / 2.4 * (W + 40) - 20;
  if (sx < W + 20) {
    const gr = g.createLinearGradient(sx - 90, 0, sx, 0); gr.addColorStop(0, 'rgba(0,220,255,0)'); gr.addColorStop(1, 'rgba(0,220,255,.5)');
    g.fillStyle = gr; g.fillRect(sx - 90, 0, 90, H); g.fillStyle = '#9ff4ff'; g.fillRect(sx - 2, 0, 4, H);
  }
  for (const [x, y, w, h, name, c] of [[90, 122, 58, 56, '기공', '#ffb300'], [280, 122, 108, 56, '균열', NG]]) {
    const k = (u - (x + w + 20) / (W + 40) * 2.4) / 0.45;
    if (k <= 0) continue;
    const s = pop(k);
    g.save(); g.translate(x + w / 2, y + h / 2); g.scale(s, s);
    g.lineWidth = 5; g.strokeStyle = c; g.strokeRect(-w / 2, -h / 2, w, h);
    g.fillStyle = c; g.fillRect(-w / 2 - 2.5, -h / 2 - 36, 64, 36); text(g, name, -w / 2 + 29, -h / 2 - 17, 24, c === NG ? '#fff' : INK, 'center'); g.restore();
  }
}

// ---------- 3D 프린팅 단면: 도면(파랑)과 스캔(주황)을 밀어서 비교 ----------
function ring(g, scan) {
  const edge = (r, f, dir) => {
    for (let i = 0; i <= 160; i++) {
      const a = dir * i / 160 * Math.PI * 2;
      let q = r + f * Math.cos(a * 8);
      if (scan) q += (rnd(i % 160) - 0.5) * 2.5 + (f ? -34 * Math.exp(-Math.pow((((a + Math.PI * 4) % (Math.PI * 2)) - 5.75) * 5, 2)) : 0);
      g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
  };
  g.beginPath(); edge(108, 11, 1); edge(52, 0, -1);
  for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2 + 0.3, x = Math.cos(a) * 77, y = Math.sin(a) * 77; g.moveTo(x + 10, y); g.arc(x, y, 10, 0, Math.PI * 2, true); }
}
function section(g, t, m) {
  const x = m ? clamp(m.x, 0, W) : W / 2 + Math.sin(t * 1.1) * 165;
  const side = (x0, x1, back, fill, scan) => {
    g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); bg(g, back); g.translate(W / 2, H / 2);
    ring(g, scan); g.fillStyle = fill; g.fill();
    if (scan) {
      ring(g, false); g.strokeStyle = '#fff'; g.lineWidth = 2; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.arc(88, -52, 30 + Math.sin(t * 6) * 3, 0, 7); g.lineWidth = 6; g.strokeStyle = NG; g.stroke();
    }
    g.restore();
  };
  side(0, x, '#0a3fb8', '#8fc2ff', false); side(x, W, '#2a1408', '#ff8a1f', true);
  text(g, '도면', 18, 28, 24, '#fff'); text(g, '스캔', W - 18, 28, 24, '#fff', 'right');
  g.fillStyle = '#fff'; g.fillRect(x - 2.5, 0, 5, H); g.beginPath(); g.arc(x, H / 2, 19, 0, 7); g.fill();
  text(g, '◂▸', x, H / 2 + 1, 18, INK, 'center');
}

// ---------- AI 이미지 분석: 사진이 들어오면 그 모델만 켜졌다가 꺼짐 ----------
function photo(g, kind, s) {
  rr(g, -s, -s * 0.75, s * 2, s * 1.5, 6); g.fillStyle = '#fff'; g.fill();
  g.save(); rr(g, -s + 5, -s * 0.75 + 5, s * 2 - 10, s * 1.5 - 10, 3); g.clip();
  g.fillStyle = ['#36b4ff', '#ffd21f', '#ff6fa8'][kind]; g.fillRect(-s, -s, s * 2, s * 2);
  g.fillStyle = INK;
  if (kind === 0) { g.fillStyle = '#0c8a43'; g.beginPath(); g.moveTo(-s, s); g.lineTo(-s * 0.2, -s * 0.3); g.lineTo(s * 0.3, s * 0.3); g.lineTo(s * 0.6, 0); g.lineTo(s * 1.3, s); g.fill(); }
  if (kind === 1) { g.beginPath(); for (let i = 0; i < 24; i++) { const r = s * (i % 4 < 2 ? 0.52 : 0.38), a = i / 24 * Math.PI * 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = '#ffd21f'; g.beginPath(); g.arc(0, 0, s * 0.16, 0, 7); g.fill(); }
  if (kind === 2) { g.beginPath(); g.arc(0, s * 0.08, s * 0.4, 0, 7); g.moveTo(-s * 0.4, 0); g.lineTo(-s * 0.36, -s * 0.55); g.lineTo(-s * 0.05, -s * 0.25); g.moveTo(s * 0.4, 0); g.lineTo(s * 0.36, -s * 0.55); g.lineTo(s * 0.05, -s * 0.25); g.fill(); }
  g.restore();
}
function cloud(g, t) {
  bg(g, '#4a1fb8');
  const n = Math.floor(t / 3.2), u = t % 3.2, who = n % 3, names = ['산', '톱니', '고양이'];
  for (let i = 0; i < 3; i++) {
    const on = i === who && u > 0.8 && u < 2.8, x = 88 + i * 152, shake = on && u < 1.7 ? Math.sin(t * 60) * 2 : 0;
    g.save(); g.translate(x + shake, 205);
    rr(g, -62, -48, 124, 108, 12); g.fillStyle = on ? '#18e07a' : '#2f1180'; g.fill();
    g.strokeStyle = on ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.12)'; g.lineWidth = 5; g.beginPath(); for (let j = -2; j <= 2; j++) { g.moveTo(j * 22, -30); g.lineTo(j * 22, 18); } g.stroke();
    text(g, on ? '켜짐' : '꺼짐', 0, 41, 22, on ? INK : '#9c83ea', 'center'); g.restore();
  }
  const x = 88 + who * 152, k = ease(u / 0.8);
  if (u < 1.7) { const s = 44 * (1 - 0.8 * ease((u - 0.6) / 0.3)); g.save(); g.translate(240 + (x - 240) * k, -50 + 220 * k); g.rotate((1 - k) * 0.4); if (u < 0.9) photo(g, who, s); g.restore(); }
  else if (u < 3) {
    const s = pop((u - 1.7) / 0.5); g.save(); g.translate(x, 92); g.scale(s, s); photo(g, who, 50);
    rr(g, -42, 24, 84, 34, 17); g.fillStyle = '#fff'; g.fill(); text(g, names[who], 0, 42, 22, INK, 'center'); g.restore();
  }
}

// ---------- 추론 서버 자동 생성: 폴더가 기계로 들어가고 서버가 나옴 ----------
function gen(g, t) {
  const u = t % 4.4;
  bg(g, '#ffcf1a'); g.fillStyle = INK; g.fillRect(0, 222, W, 78);
  g.strokeStyle = '#6b5b50'; g.lineWidth = 4; g.beginPath(); for (let i = -1; i < 14; i++) { const x = i * 40 + (t * 60) % 40; g.moveTo(x, 232); g.lineTo(x - 14, 252); } g.stroke();
  const fx = -60 + ease(u / 1.4) * 270;
  if (u < 1.45) {
    g.save(); g.translate(fx, 186); g.fillStyle = '#0a6cff'; rr(g, -44, -40, 40, 20, 6); g.fill(); rr(g, -44, -30, 88, 64, 7); g.fill();
    text(g, 'model', 0, 4, 22, '#fff', 'center'); g.restore();
  }
  if (u > 2.1) {
    const x = 262 + ease((u - 2.1) / 0.9) * 122 + ease((u - 4) / 0.4) * 180;
    g.save(); g.translate(x, 170);
    for (let i = 0; i < 3; i++) { rr(g, -50, -54 + i * 36, 100, 32, 6); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 4; g.strokeStyle = INK; g.stroke(); g.fillStyle = Math.sin(t * 9 + i * 2) > -0.3 ? OK : '#b9e8cb'; g.beginPath(); g.arc(-32, -38 + i * 36, 6, 0, 7); g.fill(); g.fillStyle = INK; g.fillRect(-14, -41 + i * 36, 48, 6); }
    g.restore();
    if (u > 3) { const s = pop((u - 3) / 0.4); g.save(); g.translate(x, 84); g.scale(s, s); rr(g, -54, -19, 108, 38, 19); g.fillStyle = OK; g.fill(); text(g, '서버 완성', 0, 2, 21, '#fff', 'center'); g.restore(); }
  }
  const busy = u > 1.2 && u < 2.3, j = busy ? Math.sin(t * 50) * 3 : 0;
  g.save(); g.translate(240 + j, 0); g.fillStyle = '#e5281c'; rr(g, -62, 62, 124, 168, 12); g.fill();
  rr(g, -44, 80, 88, 50, 8); g.fillStyle = INK; g.fill();
  if (busy) { g.save(); g.translate(0, 105); g.rotate(t * 8); g.strokeStyle = '#ffcf1a'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 14, 0, 4.4); g.stroke(); g.restore(); }
  else { g.fillStyle = '#ffcf1a'; for (const x of [-18, 18]) { g.beginPath(); g.arc(x, 103, 6, 0, 7); g.fill(); } }
  g.fillStyle = '#a3160d'; g.fillRect(-62, 146, 10, 76); g.fillRect(52, 146, 10, 76); g.restore();
}

// ---------- 매크로: 화면이 바뀌는 순간 커서가 알아서 누름 ----------
function macro(g, t) {
  const n = Math.floor(t / 2.4), u = t % 2.4, spots = [[120, 110], [350, 92], [240, 200], [92, 222], [384, 208]];
  const [x, y] = spots[n % 5], [px, py] = spots[(n + 4) % 5], k = ease((u - 0.7) / 0.6), click = u > 1.4;
  bg(g, '#00a3c4');
  spots.forEach(([a, b], i) => {
    const lit = i === n % 5 && u > 0.4, press = lit && click && u < 1.6 ? 5 : 0;
    rr(g, a - 58, b - 24 + 7, 116, 48, 12); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
    rr(g, a - 58, b - 24 + press, 116, 48, 12); g.fillStyle = lit ? (click ? OK : '#ffe600') : '#e8fbff'; g.fill();
    text(g, lit ? (click ? '완료' : '확인') : '대기', a, b + 2 + press, 24, lit ? (click ? '#fff' : INK) : '#6fb4c4', 'center');
  });
  if (u > 0.4 && !click) { g.strokeStyle = NG; g.lineWidth = 5; const s = 1 + (1 - pop((u - 0.4) / 0.4)) * 0.6; g.strokeRect(x - 68 * s, y - 34 * s, 136 * s, 68 * s); }
  if (click) { const r = (u - 1.4) * 130; g.globalAlpha = clamp(1 - (u - 1.4) * 1.8); g.lineWidth = 6; g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.globalAlpha = 1; }
  text(g, `자동 클릭 ${n + (click ? 1 : 0)}번`, 18, 30, 24, '#fff');
  arrow(g, px + (x - px) * k, py + (y - py) * k, 1.5);
}

// ---------- 3D 검사 라인: 실제 데모를 찍은 그림 (열면 진짜가 나옴) ----------
const lineImg = new Image(); lineImg.src = 'images/inspection-line.png';
export const lineReady = new Promise(r => { lineImg.onload = lineImg.onerror = r; });
function line(g, t) {
  bg(g, '#0d0e11');
  if (!lineImg.naturalWidth) return;
  const z = 1 + 0.06 * Math.sin(t * 0.5), w = 620 / z;
  g.drawImage(lineImg, 660 - w / 2, 355 - w * 0.3125, w, w * 0.625, 0, 0, W, H);
}

// still: 바탕화면 아이콘에 쓸 순간(초)
export const DEMOS = {
  cut: { draw: cut, still: 2.6 }, rt: { draw: rt, still: 3.6 }, section: { draw: section, still: 0 }, cloud: { draw: cloud, still: 8.7 },
  gen: { draw: gen, still: 3.6 }, macro: { draw: macro, still: 1.25 }, line: { draw: line, still: 0 },
};
