// 도토리 길막기 규칙. 화면 없이 상태만 다룬다 (온라인으로 붙일 때도 그대로 씀).
// 판 9x9. 내 차례에 한 칸 가거나, 울타리(두 칸 길이)를 하나 세운다.
// 2명: 맞은편 끝에 먼저 닿으면 이긴다 · 4명: 가운데 칸(황금 도토리)에 먼저 닿으면 이긴다.
// 3명: 4인 판에 컴퓨터 다람쥐(bot)를 하나 넣는다. 컴퓨터는 앞서가는 사람을 막는다 (botMove).
// 울타리는 누구의 길도 완전히 막을 수 없다.
// 상태는 JSON 그대로 주고받을 수 있게 숫자와 배열만 쓴다.

export const N = 9;
export const COLORS = ['#e5581c', '#1f5fd0', '#2f9a3f', '#7b3fd1'];

// 자리: 아래 → 왼쪽 → 위 → 오른쪽 순서로 돈다 (2명이면 아래 · 위)
const SEATS = {
  bottom: { r: 8, c: 4, goal: { r: 0 } },
  left: { r: 4, c: 0, goal: { c: 8 } },
  top: { r: 0, c: 4, goal: { r: 8 } },
  right: { r: 4, c: 8, goal: { c: 0 } },
};

export const BOT_COLOR = '#3a3532';

export function newGame(n) {
  const four = n >= 3;
  const seats = four ? ['bottom', 'left', 'top', 'right'] : ['bottom', 'top'];
  const walls = four ? 5 : 10;
  const players = seats.map((s, i) => ({ ...SEATS[s], ...(four ? { goal: { mid: 1 } } : {}), seat: s, walls, color: COLORS[i], out: false }));
  if (n === 3) Object.assign(players[3], { bot: true, color: BOT_COLOR });   // 마지막 자리(오른쪽)가 컴퓨터
  return {
    n,
    players,
    h: [], v: [],                      // 울타리 자리 "r,c" (r, c는 0~7: 칸 네 개가 만나는 점)
    turn: Math.floor(Math.random() * players.length),   // 먼저 두는 다람쥐는 제비뽑기 (먼저 들어온 사람이 늘 먼저 두지 않게)
    winner: -1,
  };
}

const has = (list, r, c) => list.includes(r + ',' + c);
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

// (r,c)에서 (r+dr, c+dc)로 가는 길이 울타리로 막혔나
function blocked(s, r, c, dr, dc) {
  if (dr === 1) return has(s.h, r, c) || has(s.h, r, c - 1);
  if (dr === -1) return has(s.h, r - 1, c) || has(s.h, r - 1, c - 1);
  if (dc === 1) return has(s.v, r, c) || has(s.v, r - 1, c);
  return has(s.v, r, c - 1) || has(s.v, r - 1, c - 1);
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const MID = 4;
const atGoal = (p, r, c) => (p.goal.mid ? r === MID && c === MID : p.goal.r !== undefined ? r === p.goal.r : c === p.goal.c);

// 지금 차례인 다람쥐가 갈 수 있는 칸. 붙어 있는 다람쥐는 뛰어넘고, 뒤가 막혔으면 옆으로
export function moves(s) {
  const me = s.players[s.turn];
  const busy = (r, c) => s.players.some(p => p.r === r && p.c === c);   // 기권한 다람쥐도 돌처럼 남아 길을 막는다
  const out = [];
  for (const [dr, dc] of DIRS) {
    const r = me.r + dr, c = me.c + dc;
    if (!inside(r, c) || blocked(s, me.r, me.c, dr, dc)) continue;
    if (!busy(r, c)) { out.push([r, c]); continue; }
    const jr = r + dr, jc = c + dc;
    if (inside(jr, jc) && !blocked(s, r, c, dr, dc) && !busy(jr, jc)) { out.push([jr, jc]); continue; }
    for (const [sr, sc] of dr ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]]) {
      const xr = r + sr, xc = c + sc;
      if (inside(xr, xc) && !blocked(s, r, c, sr, sc) && !busy(xr, xc)) out.push([xr, xc]);
    }
  }
  return out;
}

// (r,c)에서 이 다람쥐의 도착까지 몇 칸인가 (다른 다람쥐는 무시). 길이 없으면 Infinity
export function dist(s, p, r = p.r, c = p.c) {
  const seen = new Set([r * N + c]);
  let q = [[r, c]];
  for (let d = 0; q.length; d++) {
    const nq = [];
    for (const [cr, cc] of q) {
      if (atGoal(p, cr, cc)) return d;
      for (const [dr, dc] of DIRS) {
        const nr = cr + dr, nc = cc + dc;
        if (!inside(nr, nc) || blocked(s, cr, cc, dr, dc) || seen.has(nr * N + nc)) continue;
        seen.add(nr * N + nc);
        nq.push([nr, nc]);
      }
    }
    q = nq;
  }
  return Infinity;
}
const hasPath = (s, p) => dist(s, p) < Infinity;

// 울타리를 여기 세울 수 있나. o: 'h'(가로) | 'v'(세로)
export function canWall(s, o, r, c) {
  if (s.winner >= 0 || s.players[s.turn].walls <= 0) return false;
  if (r < 0 || r > N - 2 || c < 0 || c > N - 2) return false;
  if (has(s.h, r, c) || has(s.v, r, c)) return false;               // 같은 점, 또는 십자로 겹침
  if (o === 'h' && (has(s.h, r, c - 1) || has(s.h, r, c + 1))) return false;
  if (o === 'v' && (has(s.v, r - 1, c) || has(s.v, r + 1, c))) return false;
  const t = { ...s, [o]: [...s[o], r + ',' + c] };
  return s.players.every(p => p.out || hasPath(t, p));
}

// 한 수 두기. a: { t: 'm', r, c } 이동 · { t: 'w', o, r, c } 울타리. 안 되는 수면 null
export function play(s, a) {
  if (s.winner >= 0) return null;
  const t = structuredClone(s);
  const me = t.players[t.turn];
  if (a.t === 'p') {                     // 갈 곳도 울타리도 없을 때만 쉬기
    if (moves(s).length || me.walls > 0) return null;
  } else if (a.t === 'm') {
    if (!moves(s).some(([r, c]) => r === a.r && c === a.c)) return null;
    me.r = a.r; me.c = a.c;
    if (atGoal(me, a.r, a.c)) { t.winner = t.turn; return t; }
  } else {
    if (!canWall(s, a.o, a.r, a.c)) return null;
    t[a.o].push(a.r + ',' + a.c);
    me.walls--;
  }
  next(t);
  return t;
}

// 기권 · 나감: 돌과 울타리는 그대로 두고 차례만 빠진다. 한 명만 남으면 그 다람쥐가 이긴다
export function leave(s, i) {
  const t = structuredClone(s);
  t.players[i].out = true;
  const left = t.players.map((p, k) => k).filter(k => !t.players[k].out);
  if (left.length === 1) t.winner = left[0];
  else if (left.every(k => t.players[k].bot)) t.winner = left[0];   // 사람이 다 나가면 컴퓨터 승
  else if (t.turn === i) next(t);
  return t;
}

function next(t) {
  do t.turn = (t.turn + 1) % t.players.length; while (t.players[t.turn].out);
}

// 컴퓨터 머리. 지금 차례인 다람쥐(컴퓨터)가 둘 수를 고른다.
// 1) 나보다 가운데에 가깝거나 같은 사람이 있고 울타리가 남았으면,
//    가능한 울타리를 다 세워 보고 "그 사람은 가장 많이 돌아가고 나는 덜 돌아가는" 자리에 세운다.
// 2) 아니면(또는 막아도 1칸도 안 늘면) 가장 짧은 길로 한 칸 간다.
export function botMove(s) {
  const i = s.turn, me = s.players[i];
  const mine = dist(s, me);
  const rivals = s.players.map((p, k) => k).filter(k => k !== i && !s.players[k].out);
  const d = Object.fromEntries(rivals.map(k => [k, dist(s, s.players[k])]));
  const lead = rivals.reduce((a, b) => (d[b] < d[a] ? b : a), rivals[0]);

  if (me.walls > 0 && rivals.length && d[lead] <= mine) {
    let best = null, bestScore = 0;
    for (const o of ['h', 'v']) for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) {
      if (!canWall(s, o, r, c)) continue;
      const t = { ...s, [o]: [...s[o], r + ',' + c] };
      let score = (dist(t, s.players[lead]) - d[lead]) * 2 - (dist(t, me) - mine) * 1.5;
      for (const k of rivals) if (k !== lead) score += (dist(t, s.players[k]) - d[k]) * 0.4;
      score += Math.random() * 0.1;                     // 같은 점수면 아무거나
      if (score > bestScore) { bestScore = score; best = { t: 'w', o, r, c }; }
    }
    if (best && bestScore >= 2) return best;             // 앞선 사람을 1칸 이상 돌게 할 때만
  }

  const opts = moves(s);
  if (!opts.length) return { t: 'p' };
  let pick = opts[0], pd = Infinity;
  for (const [r, c] of opts) {
    const v = dist(s, me, r, c) + Math.random() * 0.1;
    if (v < pd) { pd = v; pick = [r, c]; }
  }
  return { t: 'm', r: pick[0], c: pick[1] };
}
