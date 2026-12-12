// 1인 플레이 "초고수" 컴퓨터 (2명 판 전용).
// 몇 수 앞을 내다본다: 내 수 → 상대 수 → 내 수 … 를 시간 안에서 최대한 깊게 (알파베타 탐색 + 본 판 기억).
// 점수 = (상대가 남은 칸 - 내가 남은 칸) 중심 + 울타리 수 + 차례 이점.
// 울타리 후보: 상대의 모든 지름길 위 걸음을 끊는 자리 → "상대가 늘어나는 칸 - 내가 늘어나는 칸"으로 줄 세워
//   좋은 것부터 몇 개만 깊이 본다 (루트에서는 전부).
// 판 상태는 rules.js와 같은 모양을 받아서, 안에서는 빠른 모양(비트 · 숫자 배열)으로 바꿔 쓴다.

const N = 9, INF = 999, WIN = 100000;
const DN = 1, UP = 2, RT = 4, LT = 8;   // 칸에서 나갈 수 있는 쪽 (비트)
const STEP = [[1, 0, DN], [-1, 0, UP], [0, 1, RT], [0, -1, LT]];

export const W = { wall: 9, back: 5, keep: 16 };   // wall: 울타리 한 개 값 (칸 하나 = 10), keep: 속에서 깊이 볼 울타리 수. 둘 다 서로 붙여 본 판으로 고름
export let lastDepth = 0, lastNodes = 0;

// ── 판 ──────────────────────────────────────────────
// S = { r[2], c[2], w[2], g[2], h[64], v[64], open[81], turn, k1, k2 }
// 울타리 (r,c) 번호 = r*8+c. 가로 울타리는 r줄과 r+1줄 사이, c·c+1칸을 막음. 세로는 c열과 c+1열 사이, r·r+1줄을 막음.
function edges(S, o, k, on) {   // 울타리 하나가 막는 걸음 네 개를 열고 닫음 (울타리끼리 겹치지 않으니 그냥 비트를 켜고 끔)
  const r = k >> 3, c = k & 7, a = r * N + c;
  const f = on ? (x, b) => { S.open[x] |= b; } : (x, b) => { S.open[x] &= ~b; };
  if (o === 0) { f(a, DN); f(a + 1, DN); f(a + N, UP); f(a + N + 1, UP); }
  else { f(a, RT); f(a + N, RT); f(a + 1, LT); f(a + N + 1, LT); }
}

// 해시 (같은 판을 다시 만나면 기억해 둔 걸 씀): 32비트 두 개
const rnd = (() => { let x = 0x2545f491; return () => { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return x >>> 0; }; })();
const ZP = [0, 1].map(() => Array.from({ length: 81 }, () => [rnd(), rnd()]));
const ZW = [0, 1].map(() => Array.from({ length: 64 }, () => [rnd(), rnd()]));
const ZC = [0, 1].map(() => Array.from({ length: 11 }, () => [rnd(), rnd()]));
const ZT = [rnd(), rnd()];
const zx = (S, z) => { S.k1 ^= z[0]; S.k2 ^= z[1]; };
const key = S => S.k1 * 2097152 + (S.k2 & 0x1fffff);

// ── 길 찾기 ─────────────────────────────────────────
const Q = new Int16Array(81), D = new Int16Array(81), D2 = new Int16Array(81);
// (r,c)에서 도착 줄 g까지 몇 칸 (막혔으면 INF)
function dist(S, r0, c0, g) {
  D.fill(-1);
  let h = 0, t = 0; Q[t++] = r0 * N + c0; D[r0 * N + c0] = 0;
  while (h < t) {
    const x = Q[h++];
    if (((x / N) | 0) === g) return D[x];
    const o = S.open[x], d = D[x] + 1;
    if (o & DN && D[x + N] < 0) { D[x + N] = d; Q[t++] = x + N; }
    if (o & UP && D[x - N] < 0) { D[x - N] = d; Q[t++] = x - N; }
    if (o & RT && D[x + 1] < 0) { D[x + 1] = d; Q[t++] = x + 1; }
    if (o & LT && D[x - 1] < 0) { D[x - 1] = d; Q[t++] = x - 1; }
  }
  return INF;
}
const distOf = (S, i) => dist(S, S.r[i], S.c[i], S.g[i]);
// 거리 지도 전체: 한 칸에서 (out = D) / 도착 줄 전체에서 거꾸로 (out = D2)
function fill(S, out, starts) {
  out.fill(-1);
  let h = 0, t = 0;
  for (const x of starts) { out[x] = 0; Q[t++] = x; }
  while (h < t) {
    const x = Q[h++], o = S.open[x], d = out[x] + 1;
    if (o & DN && out[x + N] < 0) { out[x + N] = d; Q[t++] = x + N; }
    if (o & UP && out[x - N] < 0) { out[x - N] = d; Q[t++] = x - N; }
    if (o & RT && out[x + 1] < 0) { out[x + 1] = d; Q[t++] = x + 1; }
    if (o & LT && out[x - 1] < 0) { out[x - 1] = d; Q[t++] = x - 1; }
  }
}
const ROW = g => Array.from({ length: N }, (_, c) => g * N + c);
const GOAL = [ROW(0), ROW(8)];

// ── 둘 수 있는 수 ───────────────────────────────────
function shapeOk(S, o, k) {   // 겹치거나 엇갈리지 않음
  if (S.h[k] || S.v[k]) return false;
  const c = k & 7, r = k >> 3;
  if (o === 0) return !(c > 0 && S.h[k - 1]) && !(c < 7 && S.h[k + 1]);
  return !(r > 0 && S.v[k - 8]) && !(r < 7 && S.v[k + 8]);
}

function pawnMoves(S) {
  const t = S.turn, r = S.r[t], c = S.c[t], orr = S.r[1 - t], oc = S.c[1 - t], out = [];
  const o = S.open[r * N + c];
  for (const [dr, dc, b] of STEP) {
    if (!(o & b)) continue;
    const nr = r + dr, nc = c + dc;
    if (nr !== orr || nc !== oc) { out.push(nr * N + nc); continue; }
    const oo = S.open[nr * N + nc];
    if (oo & b) { out.push((nr + dr) * N + nc + dc); continue; }   // 뛰어넘기
    for (const [sr, sc, sb] of dr ? [[0, 1, RT], [0, -1, LT]] : [[1, 0, DN], [-1, 0, UP]]) {
      if (oo & sb) out.push((nr + sr) * N + nc + sc);                // 옆으로 비껴 뛰기
    }
  }
  return out;
}

// 수 번호: 이동 = 칸(0~80), 울타리 = 100 + 가로0/세로1 * 64 + 번호
function make(S, a) {
  const t = S.turn;
  if (a < 100) { zx(S, ZP[t][S.r[t] * N + S.c[t]]); S.r[t] = (a / N) | 0; S.c[t] = a % N; zx(S, ZP[t][a]); }
  else {
    const o = (a - 100) >> 6, k = (a - 100) & 63;
    (o ? S.v : S.h)[k] = 1; edges(S, o, k, false); zx(S, ZW[o][k]);
    zx(S, ZC[t][S.w[t]]); S.w[t]--; zx(S, ZC[t][S.w[t]]);
  }
  S.turn ^= 1; zx(S, ZT);
}
function unmake(S, a, prev) {   // prev: 이동이면 원래 칸
  S.turn ^= 1; zx(S, ZT);
  const t = S.turn;
  if (a < 100) { zx(S, ZP[t][a]); S.r[t] = (prev / N) | 0; S.c[t] = prev % N; zx(S, ZP[t][prev]); }
  else {
    const o = (a - 100) >> 6, k = (a - 100) & 63;
    (o ? S.v : S.h)[k] = 0; edges(S, o, k, true); zx(S, ZW[o][k]);
    zx(S, ZC[t][S.w[t]]); S.w[t]++; zx(S, ZC[t][S.w[t]]);
  }
}

// 차례인 쪽이 세울 만한 울타리: 상대의 모든 지름길 위 걸음을 끊는 자리. [수, 효과] 효과 큰 순
function wallCands(S) {
  const me = S.turn, op = 1 - me;
  const p = S.r[op] * N + S.c[op];
  fill(S, D2, GOAL[S.g[op] === 0 ? 0 : 1]);
  const total = D2[p];
  if (total < 0) return [];
  fill(S, D, [p]);
  const from = D.slice();   // dist()가 D를 덮어쓰므로 미리 떠 둠
  const tried = new Uint8Array(128), out = [];
  const dm0 = distOf(S, me);
  for (let x = 0; x < 81; x++) {
    if (from[x] < 0 || from[x] + D2[x] !== total) continue;   // 지름길 위 칸만
    const r = (x / N) | 0, c = x % N, o = S.open[x];
    for (const [dr, dc, b] of STEP) {
      if (!(o & b)) continue;
      const y = x + dr * N + dc;
      if (D2[y] !== D2[x] - 1) continue;                     // 도착 쪽으로 한 걸음 가까워지는 걸음만
      // 이 걸음을 막는 울타리 두 자리
      const list = dr ? [[0, Math.min(r, r + dr), c], [0, Math.min(r, r + dr), c - 1]]
                      : [[1, r, Math.min(c, c + dc)], [1, r - 1, Math.min(c, c + dc)]];
      for (const [wo, wr, wc] of list) {
        if (wr < 0 || wr > 7 || wc < 0 || wc > 7) continue;
        const k = wr * 8 + wc, id = wo * 64 + k;
        if (tried[id]) continue;
        tried[id] = 1;
        if (!shapeOk(S, wo, k)) continue;
        (wo ? S.v : S.h)[k] = 1; edges(S, wo, k, false);
        const dd = distOf(S, op), dm = dd < INF ? distOf(S, me) : INF;
        (wo ? S.v : S.h)[k] = 0; edges(S, wo, k, true);
        if (dd >= INF || dm >= INF) continue;                   // 길을 완전히 막으면 못 세움
        out.push([100 + id, (dd - total) * 2 - (dm - dm0) * 2 + (from[x] < 3 ? 1 : 0)]);   // 가까운 걸음을 끊는 게 조금 더 좋음
      }
    }
  }
  return out.sort((a, b) => b[1] - a[1]);
}

// ── 점수 (차례인 쪽에서 본) ───────────────────────────
function evaluate(S) {
  const me = S.turn, op = 1 - me;
  const dm = distOf(S, me), dd = distOf(S, op);
  const wm = S.w[me], wo = S.w[op];
  if (wo === 0 && dm <= dd) return 5000 + (dd - dm) * 10;   // 상대 울타리가 없고 내가 같거나 빠르면 이김 (내 차례)
  if (wm === 0 && dd < dm) return -5000 - (dm - dd) * 10;
  return (dd - dm) * 10 + (wm - wo) * W.wall + 5;          // +5: 내 차례라 반 걸음 앞섬
}

// ── 탐색 ────────────────────────────────────────────
const TT = new Map();   // 해시 → { d, v, f(0 정확 · 1 이상 · 2 이하), a }
let deadline = 0, aborted = false, nodes = 0;

function search(S, depth, alpha, beta, ply) {
  if ((++nodes & 255) === 0 && performance.now() > deadline) aborted = true;
  if (aborted) return 0;
  const t = S.turn;
  // 한 걸음이면 도착: 바로 이김
  const mv = pawnMoves(S);
  for (const x of mv) if (((x / N) | 0) === S.g[t]) return WIN - ply;
  if (depth <= 0) return evaluate(S);

  const kk = key(S), e = TT.get(kk);
  if (e && e.d >= depth) {
    if (e.f === 0) return e.v;
    if (e.f === 1 && e.v >= beta) return e.v;
    if (e.f === 2 && e.v <= alpha) return e.v;
  }
  // 수 순서: 기억해 둔 최선 → 도착에 가까워지는 이동 → 효과 큰 울타리 몇 개
  const acts = mv.map(x => [x, dist(S, (x / N) | 0, x % N, S.g[t])]).sort((a, b) => a[1] - b[1]).map(a => a[0]);
  if (S.w[t] > 0) for (const [a] of wallCands(S).slice(0, W.keep)) acts.push(a);
  if (e && e.a >= 0) { const i = acts.indexOf(e.a); if (i > 0) { acts.splice(i, 1); acts.unshift(e.a); } }
  if (!acts.length) return evaluate(S);

  const a0 = alpha;
  let best = -Infinity, bestA = -1;
  const here = S.r[t] * N + S.c[t];
  for (const a of acts) {
    make(S, a);
    const v = -search(S, depth - 1, -beta, -alpha, ply + 1);
    unmake(S, a, here);
    if (aborted) return 0;
    if (v > best) { best = v; bestA = a; }
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  TT.set(kk, { d: depth, v: best, f: best <= a0 ? 2 : best >= beta ? 1 : 0, a: bestA });
  return best;
}

function toS(s) {
  const S = {
    r: Int8Array.from(s.players, p => p.r), c: Int8Array.from(s.players, p => p.c),
    w: Int8Array.from(s.players, p => p.walls), g: Int8Array.from(s.players, p => p.goal.r),
    h: new Uint8Array(64), v: new Uint8Array(64), open: new Uint8Array(81), turn: s.turn, k1: 0, k2: 0,
  };
  for (let x = 0; x < 81; x++) {
    const r = (x / N) | 0, c = x % N;
    S.open[x] = (r < 8 ? DN : 0) | (r > 0 ? UP : 0) | (c < 8 ? RT : 0) | (c > 0 ? LT : 0);
  }
  for (const [o, list] of [[0, s.h], [1, s.v]]) for (const w of list) {
    const [r, c] = w.split(',').map(Number), k = r * 8 + c;
    (o ? S.v : S.h)[k] = 1; edges(S, o, k, false); zx(S, ZW[o][k]);
  }
  for (const i of [0, 1]) { zx(S, ZP[i][S.r[i] * N + S.c[i]]); zx(S, ZC[i][S.w[i]]); }
  if (S.turn) zx(S, ZT);
  return S;
}

// s: rules.js 상태 (2명). 지금 차례인 다람쥐가 둘 수를 고른다. ms: 생각할 시간
// trail: 컴퓨터가 최근에 서 있던 칸들 "r,c" (왔다갔다 하지 않게 되돌아가는 수에 벌점)
export function expertMove(s, ms = 1200, trail = []) {
  const S = toS(s), t = S.turn, g = S.g[t];
  const mv = pawnMoves(S);
  const win = mv.find(x => ((x / N) | 0) === g);
  if (win !== undefined) return { t: 'm', r: (win / N) | 0, c: win % N };
  const now = distOf(S, t);
  // 루트: 이동 전부 + 울타리 후보 전부. 덤(앞으로 가기 · 되돌아가기 벌점 · 조금 무작위)은 탐색 전에 정해서 창에 넣음
  let acts = mv.map(x => {
    const r = (x / N) | 0, c = x % N;
    return { a: x, b: (now - dist(S, r, c, g)) * 0.8 - (trail.includes(r + ',' + c) ? W.back : 0) + Math.random() * 0.5 };
  });
  if (S.w[t] > 0) for (const [a] of wallCands(S)) acts.push({ a, b: Math.random() * 0.5 });
  if (!acts.length) return { t: 'p' };

  TT.clear(); nodes = 0;
  deadline = performance.now() + ms;
  const here = S.r[t] * N + S.c[t];
  let bestA = acts[0].a;
  for (let depth = 1; depth <= 20; depth++) {   // 시간 안에서 한 수씩 더 깊게
    aborted = false;
    let alpha = -Infinity, bestHere = -1;
    for (const x of acts) {
      make(S, x.a);
      // v = b - (상대 점수). v > alpha 인지만 알면 되니 상대 창은 (-∞, b - alpha)
      const v = x.b - search(S, depth - 1, -Infinity, x.b - alpha, 1);
      unmake(S, x.a, here);
      if (aborted) break;
      x.v = v;
      if (v > alpha) { alpha = v; bestHere = x.a; }
    }
    if (aborted) {   // 끝까지 못 봤어도: 첫 수(지난 최선)를 이번 깊이로 다 본 뒤 그보다 나은 걸 찾았으면 그걸 씀
      if (bestHere >= 0) bestA = bestHere;
      break;
    }
    bestA = bestHere; lastDepth = depth;
    if (alpha > WIN / 2 || alpha < -WIN / 2) break;   // 승부가 보임
    // 다음 깊이는 좋은 수부터 (최선은 정확한 값, 나머지는 상한일 뿐이지만 순서 잡기엔 충분)
    acts.sort((p, q) => q.v - p.v);
  }
  lastNodes = nodes;
  if (bestA < 100) return { t: 'm', r: (bestA / N) | 0, c: bestA % N };
  const o = (bestA - 100) >> 6, k = (bestA - 100) & 63;
  return { t: 'w', o: o ? 'v' : 'h', r: k >> 3, c: k & 7 };
}
