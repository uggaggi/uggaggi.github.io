// 공부 책장. 사이트 하나 = 책 한 권. 여기에 한 줄 더하면 책이 한 권 늘어요.
//
//   title    이름 (책등과 표지에 크게)
//   author   저자나 만든 곳
//   url      누르면 열릴 주소
//   status   'read' 다 봤어요 · 'reading' 보는 중 (책갈피가 나옴) · 'next' 다음에 볼 것 (점선 빈자리)
//   color    책 색 (빼면 자동)
//   id       주소 끝에 붙일 이름 (#books/git). 빼면 사이트 주소를 씀
//   example  true면 표지에 "예시" 표시. 내 링크로 바꾸면 지운다.

export default [
  { id: 'protocol', title: 'Protocol Explorer', author: 'Dilum Sanjaya', url: 'https://protocol-explorer-alpha.vercel.app/', status: 'reading' },
  { id: 'algo', title: 'Algo Lab', author: 'Dilum Sanjaya', url: 'https://byte-sized-algorithms.vercel.app/#/big-o/1', status: 'reading', color: '#e2401f' },
];
