// 초고수 컴퓨터를 화면과 따로 돌림 (생각하는 동안에도 판이 멈추지 않게)
import { expertMove } from './ai.js';
onmessage = e => {
  const { id, s, ms, trail } = e.data;
  postMessage({ id, a: expertMove(s, ms, trail) });
};
