// 책장: books/list.js의 링크 하나 = 책 한 권. 누르면 표지(이름 · 저자 · 주소)가 크게 떠오르고, 사이트로 간다.
// 책장 안 좌표: 책등이 +x(방 쪽), 화면 왼쪽이 +z. 아래에서 위로 rows[0..3].
import * as THREE from 'three';

const FONT = '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
const PALETTE = ['#1f5fd0', '#0f8f7f', '#e2401f', '#7b3fd1', '#e88a00', '#2f9a3f', '#d02a6b'];
export const STATUS = { read: '다 봤어요', reading: '보는 중', next: '다음에 볼 것' };
const DEPTH = 0.42;

// 책을 꽂을 칸: 눈높이 칸부터. zMin 아래로는 장식이 있어서 비워 둠.
const LANES = [{ row: 2, zMin: -1.3 }, { row: 1, zMin: -0.85 }, { row: 3, zMin: -0.8 }];

const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };

export function makeShelf(spot, { onChange }) {
  const { books: holder, rows, size } = spot;
  const items = [];
  let opened = null, hovered = null;

  // ---------- 책 그리기 ----------
  function canvas(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  }
  function spineTex(b, ghost) {
    return canvas(96, 384, (g, w, h) => {
      if (!ghost) {
        g.fillStyle = b.color; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 22, w, 5); g.fillRect(0, h - 27, w, 5);
      }
      g.fillStyle = ghost ? '#ff7a30' : '#fff';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (/^[\x00-\x7F]+$/.test(b.title)) {              // 영어는 눕혀서
        let fs = 54; g.font = `800 ${fs}px ${FONT}`;
        while (g.measureText(b.title).width > h - 80 && fs > 20) { fs -= 2; g.font = `800 ${fs}px ${FONT}`; }
        g.save(); g.translate(w / 2, h / 2); g.rotate(Math.PI / 2); g.fillText(b.title, 0, 2); g.restore();
      } else {                                            // 한글은 위에서 아래로 세워서
        const chars = [...b.title.replace(/\s+/g, '')], fs = Math.min(54, 300 / chars.length);
        g.font = `800 ${fs}px ${FONT}`;
        chars.forEach((ch, i) => g.fillText(ch, w / 2, h / 2 + (i - (chars.length - 1) / 2) * fs * 1.06));
      }
    });
  }
  // 표지: 이름을 제일 크게, 그 아래 저자, 맨 아래 주소. 설명은 쓰지 않는다.
  function coverTex(b, hh) {
    return canvas(640, Math.round(640 * hh / DEPTH), (g, w, h) => {
      const ghost = b.status === 'next', ink = ghost ? '#e5581c' : '#fff', L = 56, maxW = w - L - 40;
      g.fillStyle = ghost ? '#fff7ec' : b.color; g.fillRect(0, 0, w, h);
      if (ghost) { g.strokeStyle = ink; g.lineWidth = 8; g.setLineDash([26, 18]); g.strokeRect(16, 16, w - 32, h - 32); g.setLineDash([]); }
      else { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 0, 26, h); }
      g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
      g.font = `700 30px ${FONT}`; g.fillText(STATUS[b.status], L, 84);

      // 이름: 낱말 단위로 줄을 나누고, 세 줄 안에 들어갈 때까지 줄임
      let fs = 128, lines;
      for (; fs > 40; fs -= 4) {
        g.font = `800 ${fs}px ${FONT}`; lines = [];
        for (const word of b.title.split(' ')) {
          const last = lines.length - 1, joined = last >= 0 ? lines[last] + ' ' + word : word;
          if (last >= 0 && g.measureText(joined).width <= maxW) lines[last] = joined; else lines.push(word);
        }
        if (lines.length <= 3 && lines.every(l => g.measureText(l).width <= maxW)) break;
      }
      const top = 130 + fs * 0.95;
      lines.forEach((l, i) => g.fillText(l, L, top + i * fs * 1.08));
      const fit = (text, weight, px, y) => {
        g.font = `${weight} ${px}px ${FONT}`;
        while (g.measureText(text).width > maxW && px > 18) { px -= 2; g.font = `${weight} ${px}px ${FONT}`; }
        g.fillText(text, L, y);
      };
      if (b.author) fit(b.author, 600, 42, top + (lines.length - 1) * fs * 1.08 + 78);
      g.fillRect(L, h - 128, 90, 8);
      fit(b.host || '링크 준비 중', 700, 38, h - 62);
      if (b.example) { g.textAlign = 'right'; g.font = `700 26px ${FONT}`; g.fillText('예시', w - 40, 84); }
    });
  }

  function makeBook(b, th, z, y) {
    const hh = 0.5 + (b.seed % 4) * 0.035, ghost = b.status === 'next';
    const item = { data: b, k: 0, open: 0 };
    const geo = new THREE.BoxGeometry(DEPTH, hh, th);
    // 표지는 조명을 받지 않게 해서 색과 글자가 또렷함
    const cover = new THREE.MeshBasicMaterial({ map: coverTex(b, hh), toneMapped: false, transparent: ghost, opacity: ghost ? 0 : 1 });
    let mesh;
    if (ghost) {                                          // 다음에 볼 것: 점선 빈자리
      const none = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
      const spine = new THREE.MeshBasicMaterial({ map: spineTex(b, true), transparent: true, opacity: 0.7, depthWrite: false });
      mesh = new THREE.Mesh(geo, [spine, none, none, none, cover, none]);
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineDashedMaterial({ color: 0xff7a30, dashSize: 0.035, gapSize: 0.025 }));
      lines.computeLineDistances(); lines.raycast = () => {};
      mesh.add(lines);
      item.ghost = { spine, cover };
    } else {
      const page = new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.9 });
      const col = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.75 });
      const spine = new THREE.MeshStandardMaterial({ map: spineTex(b), roughness: 0.7 });
      mesh = new THREE.Mesh(geo, [spine, page, page, page, cover, col]);
      mesh.castShadow = mesh.receiveShadow = true;
      if (b.status === 'reading') {                       // 보는 중: 위로 삐져나온 책갈피
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.03), new THREE.MeshStandardMaterial({ color: 0xff3b1f }));
        rib.position.set(DEPTH / 2 - 0.05, hh / 2 - 0.05, 0); mesh.add(rib);
      }
    }
    item.mesh = mesh;
    item.home = new THREE.Vector3(0.04, y + 0.03 + hh / 2, z - th / 2);
    mesh.position.copy(item.home);
    mesh.userData.book = item;
    holder.add(mesh);
    items.push(item);
  }

  async function load() {
    let list;
    try { list = (await import('../books/list.js')).default; }
    catch (e) { console.error('books/list.js를 못 읽음', e); list = []; }
    try { await document.fonts?.load(`800 40px ${FONT}`, '가나다 ABC'); } catch {}
    const order = { read: 0, reading: 1, next: 2 };
    list = list.map((b, i) => ({
      ...b, id: b.id || hostOf(b.url) || b.title, host: hostOf(b.url),
      status: STATUS[b.status] ? b.status : 'read', color: b.color || PALETTE[i % PALETTE.length],
      seed: [...b.title].reduce((a, c) => a + c.charCodeAt(0), 0),
    })).sort((a, b) => order[a.status] - order[b.status]);
    let lane = 0, z = size.w / 2 - 0.14;
    for (const b of list) {
      const th = 0.15 + (b.seed % 3) * 0.025;
      if (z - th < LANES[lane].zMin) { lane++; z = size.w / 2 - 0.14; if (!LANES[lane]) { console.warn('책장이 꽉 참:', b.title); break; } }
      makeBook(b, th, z, rows[LANES[lane].row]);
      z -= th + 0.02;
    }
  }

  // ---------- 꺼내기 ----------
  function open(it) {
    if (typeof it === 'string') it = items.find(i => i.data.id === it);
    if (!it || it === opened) return;
    opened = hovered = it;
    onChange(it.data);
  }
  function close() {
    if (!opened) return false;
    opened = null;
    onChange(null);
    return true;
  }
  function hover(it) { hovered = it || null; }
  // 방향키: 옆 책 고르기. 꺼낸 상태면 바로 바꿔 꺼냄
  function step(d) {
    if (!items.length) return;
    const i = items.indexOf(opened || hovered);
    const it = items[i < 0 ? (d > 0 ? 0 : items.length - 1) : (i + d + items.length) % items.length];
    if (opened) open(it); else hovered = it;
  }

  // 꺼낸 책이 떠 있을 자리 (책장 안 좌표). 폰처럼 좁은 화면에서는 더 크게.
  const FLOAT = new THREE.Vector3(1.4, 1.85, 0);
  const tmp = new THREE.Vector3();
  const ease = x => x * x * (3 - 2 * x);

  function update(dt, t, active, narrow) {
    if (!active) { close(); hovered = null; }
    const big = narrow ? 5.6 : 3.1;
    for (const it of items) {
      const m = it.mesh;
      it.open = Math.max(0, Math.min(1, it.open + (it === opened ? dt * 1.6 : -dt * 2.6)));
      it.k += ((it === hovered && it !== opened ? 1 : 0) - it.k) * Math.min(1, dt * 12);
      // 1단계: 앞으로 쑥 빠짐 (0~0.3) → 2단계: 떠올라 표지가 보이게 돌며 커짐
      const a = ease(Math.min(1, it.open / 0.3)), b = ease(Math.max(0, (it.open - 0.3) / 0.7));
      tmp.copy(it.home);
      tmp.x += 0.5 * a + 0.12 * it.k;
      tmp.y += 0.07 * it.k;
      tmp.lerp(FLOAT, b);
      tmp.y += Math.sin(t * 1.8) * 0.025 * b;
      m.position.copy(tmp);
      m.rotation.y = b * Math.PI / 2 * 0.94;
      m.rotation.z = b * 0.03;
      m.scale.setScalar(1 + b * (big - 1));
      if (it.ghost) { it.ghost.cover.opacity = b; it.ghost.spine.opacity = 0.7 + it.k * 0.3; }
    }
  }
  // 꺼낸 책 바로 아래 (월드 좌표): "열기" 버튼 자리
  function below(out, narrow) { return holder.localToWorld(out.set(FLOAT.x, FLOAT.y - (narrow ? 1.75 : 1.0), FLOAT.z)); }

  return { load, items, open, close, hover, step, update, below, get opened() { return opened; }, get hovered() { return hovered; } };
}
