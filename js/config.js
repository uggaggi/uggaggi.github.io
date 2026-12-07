// 방의 물건과 글 내용. 물건(취미 등)을 늘릴 때는 여기와 room.js를 고친다.

// 모니터 안 프로젝트. name: 아이콘 이름 · line: 창에 크게 쓰는 한 줄 (설명은 이것뿐) · id: 창 안 그림 (demos.js) · link: 직접 해 볼 수 있으면
export const PROJECTS = [
  { id: 'cut', name: '도면 비교 검사', line: '도면이랑 다르면 바로 NG', stack: 'Python · FastAPI · OpenCV · React' },
  { id: 'rt', name: 'RT 판정', line: '방사선 사진에서 결함 찾기', stack: 'PyTorch · YOLO · FastAPI · Docker' },
  { id: 'section', name: '3D 프린팅 단면', line: '도면과 스캔, 어긋난 곳 찾기', stack: 'Python · OpenCV · React' },
  { id: 'cloud', name: 'AI 이미지 분석', line: '모델은 쓸 때만 켜져요', stack: 'FastAPI · Docker Compose · React' },
  { id: 'gen', name: '추론 서버 생성기', line: '모델 폴더를 넣으면 서버가 나와요', stack: 'Python · FastAPI · Docker' },
  { id: 'macro', name: '화면 인식 매크로', line: '화면이 바뀌면 알아서 눌러요', stack: 'C# · .NET · OCR' },
  { id: 'line', name: '3D 검사 라인', line: '부품이 지나가면 OK, NG', stack: 'three.js · WebGL', link: 'demo/inspection-line/' },
];

// 취미: 하나 = 도토리 한 알. id: 튀어나오는 물건 (acorns.js의 THINGS, 없으면 물음표) · name: 크게 뜨는 이름 · tags: 있으면 작게
export const HOBBIES = [
  { id: 'run', name: '러닝' },
  { id: 'ride', name: '자전거 라이딩' },
  { id: 'climb', name: '클라이밍' },
  { id: 'gym', name: '헬스' },
  { id: 'yoga', name: '요가' },
  { id: 'game', name: '게임' },
  { id: 'trip', name: '여행' },
  { id: 'food', name: '맛집 가기' },
  { id: 'cafe', name: '카페 가기' },
  { id: 'photo', name: '사진 찍기' },
  { id: 'make', name: '프로그램 만들기', tags: ['놀이', '학습', '지식', '편의성 개선', '문서 관리'] },
  { id: 'more', name: '더 있는데 기억이 안 나네…' },
];

// 물건별 이름(마우스를 올리면 뜸)과 눌렀을 때 내용.
// label: 마우스를 올렸을 때 · sign: 물건 위에 뜨는 간판 · html이 함수면 열 때마다 만든다.
export const SPOTS = {
  monitor: {
    label: '모니터 · 프로젝트', sign: '프로젝트',   // 패널 없음. 화면 안 바탕화면은 os.js
  },
  books: {
    label: '책장 · 공부 링크', sign: '공부 책장',   // 패널 없음. 책 목록은 books/list.js
  },
  frame: {
    label: '액자 · 자기소개', sign: '자기소개',
    html: () => `<div class="tag">ABOUT</div><h3>다람쥐 닮은 개발자 uggaggi</h3><p>카메라로 찍은 사진에서 불량을 찾아내는 AI 검사 프로그램을 주로 만들어요. 모델이 잘 나와도 공장에서 못 쓰면 소용없어서, 서버와 화면, 인터넷 없는 현장 설치까지 직접 해요.</p><p>같은 일을 두 번 하게 되면 도구로 만들어 없애는 편이에요.</p>`,
  },
  mail: {
    label: '편지함 · 연락처', sign: '연락처',
    html: () => `<div class="tag">CONTACT</div><h3>도토리 하나 들고 놀러 오세요 🌰</h3><p><a href="https://github.com/uggaggi">github.com/uggaggi</a></p>`,
  },
  hobby: {
    label: '도토리 · 취미', sign: '취미',   // 패널 없음. 목록은 위 HOBBIES, 물건 그림은 acorns.js
  },
};
