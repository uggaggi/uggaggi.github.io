// 온라인 매칭. 서버 없이 Firebase Realtime Database(무료)를 칠판처럼 같이 쓴다.
// 게스트는 창을 열 때마다 새 아이디. 창을 닫으면 그 자리는 지워진다 (onDisconnect).
// lobby/<2|4>/<아이디>: 줄 선 시각 · 선착순으로 다 차면 마지막에 온 사람이 방을 만든다
// guests/<아이디>/room: 배정된 방 · rooms/<방>: { n, ids, state(JSON 글자), ts, on/<아이디> }
// 다 끝난 방은 나가는 사람이 지우고, 남은 찌꺼기는 2시간 뒤 다음 방을 만드는 사람이 지운다.
// 보안 규칙: database.rules.json (Firebase 콘솔 → Realtime Database → 규칙에 붙여 넣음)

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getDatabase, ref, set, get, update, remove, push, onValue, onDisconnect, runTransaction, query, orderByChild, endAt, limitToLast } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js';
import { newGame, play, leave, botMove } from './rules.js';

const db = getDatabase(initializeApp({
  apiKey: 'AIzaSyBUF5oQzzJzYC4Yor533a34KFoK-Vl9MnM',
  authDomain: 'uggaggi-play.firebaseapp.com',
  databaseURL: 'https://uggaggi-play-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'uggaggi-play',
  appId: '1:544276190847:web:127f24b4bcf0cd94f5114a',
}));

const me = Math.random().toString(36).slice(2, 10);
let H = {};                 // 화면 쪽 알림: onCount(k, n) · onStart({ seat, n }) · onState(s) · onError(msg)
let subs = [], timer = 0;
let room = null, seat = -1, stateRef = null, online = {}, lobbyN = 0, done = false;
let ids = [], last = null, botT = 0;   // 3명 판의 컴퓨터는 접속한 사람 중 맨 앞 자리 브라우저가 대신 둔다

const stop = () => { subs.forEach(f => f()); subs = []; clearInterval(timer); clearTimeout(botT); };
const fail = e => { console.error(e); H.onError?.('연결이 안 돼요 · 잠시 뒤 다시 해 보세요'); };

export function connect(handlers) { H = handlers; }

// 줄 서기
export async function seek(n) {
  try {
    await quit();
    lobbyN = n;
    const g = ref(db, `guests/${me}`);
    await onDisconnect(g).remove();
    await set(g, { at: Date.now() });
    subs.push(onValue(ref(db, `guests/${me}/room`), s => { if (s.exists()) enter(s.val()).catch(fail); }));
    subs.push(onValue(ref(db, `lobby/${n}`), s => { if (!room) H.onCount?.(Object.keys(s.val() || {}).length, n); }));
    await onDisconnect(ref(db, `lobby/${n}/${me}`)).remove();

    let group = null;
    const r = await runTransaction(ref(db, `lobby/${n}`), cur => {
      cur = cur || {};
      cur[me] = cur[me] || Date.now();
      const ids = Object.keys(cur).sort((a, b) => cur[a] - cur[b]);
      group = ids.length >= n ? ids.slice(0, n) : null;
      if (group) group.forEach(k => delete cur[k]);
      return cur;
    });
    if (r.committed && group) await makeRoom(n, group);
  } catch (e) { fail(e); }
}

async function makeRoom(n, ids) {
  const key = push(ref(db, 'rooms')).key;
  await set(ref(db, `rooms/${key}`), { n, ids: ids.join(','), state: JSON.stringify(newGame(n)), ts: Date.now() });
  for (const id of ids) if ((await get(ref(db, `guests/${id}`))).exists()) await update(ref(db, `guests/${id}`), { room: key });
  sweep();
}

// 2시간 넘은 방 · 게스트 자리 지우기
async function sweep() {
  const old = Date.now() - 2 * 3600e3;
  for (const path of ['rooms', 'guests']) {
    const snap = await get(query(ref(db, path), orderByChild(path === 'rooms' ? 'ts' : 'at'), endAt(old))).catch(() => null);
    snap?.forEach(c => { remove(c.ref); });
  }
}

async function enter(key) {
  if (room === key) return;
  const info = (await get(ref(db, `rooms/${key}`))).val();
  if (!info) return;
  const list = info.ids.split(',');
  if (!list.includes(me)) return;
  ids = list;
  stop();
  room = key; seat = ids.indexOf(me); done = false; online = {};
  remove(ref(db, `lobby/${lobbyN}/${me}`));
  const on = ref(db, `rooms/${key}/on/${me}`);
  await onDisconnect(on).remove();
  await set(on, true);
  H.onStart?.({ seat, n: info.n });

  stateRef = ref(db, `rooms/${key}/state`);
  subs.push(onValue(stateRef, s => {
    if (!s.exists()) return;
    const st = JSON.parse(s.val());
    done = st.winner >= 0; last = st;
    H.onState?.(st);
    driveBot();
  }));

  // 나간 사람은 판에서 뺀다. 한 번도 안 들어온 사람은 10초 기다린다
  const seen = new Set(), t0 = Date.now();
  const check = () => ids.forEach((id, i) => {
    if (online[id]) seen.add(id);
    else if (seen.has(id) || Date.now() - t0 > 10000) kick(i);
  });
  subs.push(onValue(ref(db, `rooms/${key}/on`), s => { online = s.val() || {}; check(); driveBot(); }));
  timer = setInterval(check, 3000);
}

const change = f => runTransaction(stateRef, cur => {
  if (!cur) return;                      // 아직 모르면 손대지 않음
  const t = f(JSON.parse(cur));
  return t ? JSON.stringify(t) : undefined;
});

// 컴퓨터 차례면 잠깐 뜸을 들인 뒤 한 수. 두 브라우저가 동시에 해도 트랜잭션이 하나만 받아 준다
function driveBot() {
  clearTimeout(botT);
  if (!last || last.winner >= 0 || !last.players[last.turn].bot) return;
  if (ids.find(id => online[id]) !== me) return;
  botT = setTimeout(() => change(s => (s.winner < 0 && s.players[s.turn].bot ? play(s, botMove(s)) : null)).catch(() => {}), 900);
}

function kick(i) {
  change(s => (s.winner < 0 && !s.players[i].out ? leave(s, i) : null)).catch(() => {});
}

// 한 수 두기. 내 차례가 아니면 아무 일도 없음
export function act(a) {
  if (!stateRef) return;
  change(s => (s.turn === seat ? play(s, a) : null)).catch(fail);
}

// 기권. 내 차례가 아니어도 된다
export function resign() {
  if (!stateRef) return;
  change(s => (s.winner < 0 && !s.players[seat].out ? leave(s, seat) : null)).catch(fail);
}

// 구경: 지금 돌아가는 방들 (최근 20개 중 사람이 남아 있는 것). cb([{ key, state }]) · 끝난 판도 잠깐 같이 보냄
let liveOff = null;
export function live(cb) {
  unlive();
  liveOff = onValue(query(ref(db, 'rooms'), orderByChild('ts'), limitToLast(20)), snap => {
    const out = [];
    snap.forEach(c => {
      const v = c.val();
      if (!v?.state || c.key === room || !Object.keys(v.on || {}).length || Date.now() - v.ts > 2 * 3600e3) return;
      out.push({ key: c.key, state: JSON.parse(v.state) });
    });
    cb(out.reverse());   // 최근 판부터
  }, () => cb([]));
}
export function unlive() { liveOff?.(); liveOff = null; }

// 나가기 (줄 · 방 모두)
export async function quit() {
  stop();
  if (lobbyN) await remove(ref(db, `lobby/${lobbyN}/${me}`)).catch(() => {});
  if (room) {
    const others = Object.keys(online).filter(k => k !== me).length;
    if (done || !others) await remove(ref(db, `rooms/${room}`)).catch(() => {});
    else await remove(ref(db, `rooms/${room}/on/${me}`)).catch(() => {});
  }
  room = null; seat = -1; stateRef = null; online = {}; ids = []; last = null;
}
