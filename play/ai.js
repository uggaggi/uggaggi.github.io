// 1인 플레이 "고수" 컴퓨터 (2명 판 전용).
// 몇 수 앞을 내다본다: 내 수 → 상대 수 → 내 수 … 를 시간 안에서 최대한 깊게 (알파베타 탐색).
// 점수 = (상대가 남은 칸 - 내가 남은 칸) 중심 + 울타리 수 + 차례 이점.
// 울타리 후보는 상대 지름길(앞쪽 몇 걸음)을 끊는 자리만 본다 (빠르고, 쓸모없는 벽을 안 세움).
// 판 상태는 rules.js와 같은 모양을 받아서, 안에서는 빠른 모양(Set)으로 바꿔 쓴다.

const N = 9, INF = 999, WIN = 100000;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const K = (r, c) => (r >= 0 && r < N - 1 && c >= 0 && c < N - 1 ? r * 8 + c : -1);   // 울타리 점 번호 (판 밖이면 -1)
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

function blk(S, r, c, dr, dc) {
  if (dr === 1) return S.h.has(K(r, c)) || S.h.has(K(r, c - 1));
  if (dr === -1) return S.h.has(K(r - 1, c)) || S.h.has(K(r - 1, c - 1));
  if (dc === 1) return S.v.has(K(r, c)) || S.v.has(K(r - 1, c));
  return S.v.has(K(r, c - 1)) || S.v.has(K(r - 1, c - 1));
}

const seen = new Int32Array(N * N), queue = new Int16Array(N * N), from = new Int16Array(N * N);
let stamp = 0;
// 도착 줄(g)까지 몇 칸. path=true면 지름길 칸 목록도 돌려줌
function bfs(S, r0, c0, g, path) {
  stamp++;
  let head = 0, tail = 0;
  queue[tail++] = r0 * N + c0; seen[r0 * N + c0] = stamp; from[r0 * N + c0] = -1;
  let d = 0, levelEnd = tail;
  while (head < tail) {
    const cur = queue[head++], r = (cur / N) | 0, c = cur % N;
    if (r === g) {
      if (!path) return d;
      const out = []; for (let x = cur; x !== -1; x = from[x]) out.push(x);
      return out.reverse();
    }
    for (const [dr, dc] of DIRS) {
      const nr = r + dr, nc = c + dc, k = nr * N + nc;
      if (!inside(nr, nc) || seen[k] === stamp || blk(S, r, c, dr, dc)) continue;
      seen[k] = stamp; from[k] = cur; queue[tail++] = k;
    }
    if (head === levelEnd) { d++; levelEnd = tail; }
  }
  return path ? null : INF;
}
const distOf = (S, i) => bfs(S, S.p[i].r, S.p[i].c, S.p[i].g, false);

function wallOk(S, o, r, c) {
  const k = K(r, c);
  if (k < 0 || S.h.has(k) || S.v.has(k)) return false;
  if (o === 'h' && (S.h.has(K(r, c - 1)) || S.h.has(K(r, c + 1)))) return false;
  if (o === 'v' && (S.v.has(K(r - 1, c)) || S.v.has(K(r + 1, c)))) return false;
  S[o].add(k);
  const ok = distOf(S, 0) < INF && distOf(S, 1) < INF;
  S[o].delete(k);
  return ok;
}

function pawnMoves(S) {
  const me = S.p[S.turn], op = S.p[1 - S.turn], out = [];
  for (const [dr, dc] of DIRS) {
    const r = me.r + dr, c = me.c + dc;
    if (!inside(r, c) || blk(S, me.r, me.c, dr, dc)) continue;
    if (r !== op.r || c !== op.c) { out.push([r, c]); continue; }
    const jr = r + dr, jc = c + dc;
    if (inside(jr, jc) && !blk(S, r, c, dr, dc)) { out.push([jr, jc]); continue; }
    for (const [sr, sc] of dr ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) {
      const xr = r + sr, xc = c + sc;
      if (inside(xr, xc) && !blk(S, r, c, sr, sc)) out.push([xr, xc]);
    }
  }
  return out;
}

// 상대 지름길의 앞쪽 걸음들을 끊는 울타리 자리
function wallCands(S, steps) {
  const op = S.p[1 - S.turn];
  const path = bfs(S, op.r, op.c, op.g, true);
  const seenW = new Set(), out = [];
  if (!path) return out;
  for (let i = 0; i + 1 < path.length && i < steps; i++) {
    const ar = (path[i] / N) | 0, ac = path[i] % N, br = (path[i + 1] / N) | 0, bc = path[i + 1] % N;
    const list = ar !== br
      ? [['h', Math.min(ar, br), ac], ['h', Math.min(ar, br), ac - 1]]
      : [['v', ar, Math.min(ac, bc)], ['v', ar - 1, Math.min(ac, bc)]];
    for (const [o, r, c] of list) {
      const id = o + K(r, c);
      if (K(r, c) < 0 || seenW.has(id)) continue;
      seenW.add(id);
      if (wallOk(S, o, r, c)) out.push({ t: 'w', o, r, c });
    }
  }
  return out;
}

// 차례인 쪽에서 본 점수
export const W = { wall: 12, first: 0, back: 5 };   // 울타리 한 개 값 (칸 하나 = 10). 시뮬레이션으로 고름: 12가 5·10·16·25보다 셈
const wv = w => w * W.wall + (w > 0 ? W.first : 0);
export let lastDepth = 0;
function evaluate(S) {
  const me = S.turn, op = 1 - me;
  const dm = distOf(S, me), dd = distOf(S, op);
  let v = (dd - dm) * 10 + (wv(S.p[me].w) - wv(S.p[op].w)) + 5;   // +5: 내 차례라 반 걸음 앞섬
  if (S.p[op].w === 0 && dm <= dd) v += 200;                       // 상대 울타리가 없고 내가 같거나 빠르면 사실상 이김
  if (S.p[me].w === 0 && dd < dm) v -= 200;
  return v;
}

let deadline = 0, aborted = false;
function search(S, depth, alpha, beta, ply) {
  if ((ply & 1) === 0 && performance.now() > deadline) { aborted = true; return 0; }
  if (depth === 0) return evaluate(S);
  const me = S.p[S.turn];
  // 이동: 도착에 가까워지는 순서로
  const mv = pawnMoves(S).map(([r, c]) => ({ t: 'm', r, c, k: bfs(S, r, c, me.g, false) })).sort((a, b) => a.k - b.k);
  const acts = me.w > 0 ? mv.concat(wallCands(S, depth >= 2 ? 7 : 4)) : mv;
  if (!acts.length) return evaluate(S);
  let best = -Infinity;
  for (const a of acts) {
    let v;
    if (a.t === 'm') {
      if (a.r === me.g) v = WIN - ply;
      else {
        const pr = me.r, pc = me.c; me.r = a.r; me.c = a.c; S.turn ^= 1;
        v = -search(S, depth - 1, -beta, -alpha, ply + 1);
        S.turn ^= 1; me.r = pr; me.c = pc;
      }
    } else {
      const k = K(a.r, a.c); S[a.o].add(k); me.w--; S.turn ^= 1;
      v = -search(S, depth - 1, -beta, -alpha, ply + 1);
      S.turn ^= 1; me.w++; S[a.o].delete(k);
    }
    if (aborted) return 0;
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}

// s: rules.js 상태 (2명). 지금 차례인 다람쥐가 둘 수를 고른다. ms: 생각할 시간
// trail: 컴퓨터가 최근에 서 있던 칸들 "r,c" (왔다갔다 하지 않게 되돌아가는 수에 벌점)
export function expertMove(s, ms = 900, trail = []) {
  const S = {
    p: s.players.map(p => ({ r: p.r, c: p.c, w: p.walls, g: p.goal.r })),
    h: new Set(s.h.map(k => { const [r, c] = k.split(',').map(Number); return K(r, c); })),
    v: new Set(s.v.map(k => { const [r, c] = k.split(',').map(Number); return K(r, c); })),
    turn: s.turn,
  };
  const me = S.p[S.turn];
  const mv = pawnMoves(S).map(([r, c]) => ({ t: 'm', r, c, k: bfs(S, r, c, me.g, false) })).sort((a, b) => a.k - b.k);
  const now = bfs(S, me.r, me.c, me.g, false);
  const win = mv.find(a => a.r === me.g);
  if (win) return { t: 'm', r: win.r, c: win.c };
  let acts = me.w > 0 ? mv.concat(wallCands(S, 9)) : mv;
  if (!acts.length) return { t: 'p' };

  deadline = performance.now() + ms;
  let bestAct = acts[0];
  for (let depth = 1; depth <= 6; depth++) {           // 시간 안에서 한 수씩 더 깊게
    aborted = false;
    let best = -Infinity, bestHere = null, alpha = -Infinity;
    const scored = [];
    for (const a of acts) {
      let v;
      if (a.t === 'm') {
        const pr = me.r, pc = me.c; me.r = a.r; me.c = a.c; S.turn ^= 1;
        v = -search(S, depth - 1, -Infinity, -alpha, 1);
        S.turn ^= 1; me.r = pr; me.c = pc;
      } else {
        const k = K(a.r, a.c); S[a.o].add(k); me.w--; S.turn ^= 1;
        v = -search(S, depth - 1, -Infinity, -alpha, 1);
        S.turn ^= 1; me.w++; S[a.o].delete(k);
      }
      if (aborted) break;
      if (a.t === 'm') {
        v += (now - a.k) * 0.8;                          // 같으면 앞으로 가는 수
        if (trail.includes(a.r + ',' + a.c)) v -= W.back;  // 방금 있던 칸으로 되돌아가기 벌점 (비슷한 수끼리 왔다갔다 끊기)
      }
      v += Math.random() * 0.5;                          // 같은 점수면 아무거나 (매번 똑같은 판이 안 되게)
      scored.push([v, a]);
      if (v > best) { best = v; bestHere = a; }
      if (v > alpha) alpha = v;
    }
    if (aborted) break;
    bestAct = bestHere; lastDepth = depth;
    if (best > WIN / 2) break;                          // 이기는 길을 찾음
    acts = scored.sort((x, y) => y[0] - x[0]).map(x => x[1]);   // 다음 깊이는 좋은 수부터 (가지치기가 잘 되게)
  }
  const { k, ...act } = bestAct;
  void k;
  return act;
}
