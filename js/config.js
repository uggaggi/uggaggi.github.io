// 방의 물건과 글 내용. 물건(취미 등)을 늘릴 때는 여기와 room.js를 고친다.

export const PROJECTS = [
  { title: '재단품 도면 비교 검사 앱', desc: '작업대 카메라로 찍은 재단품을 DXF 도면과 겹쳐 비교해 합격 · 불합격을 판정해요. 인터넷 없이 현장 PC에서 도는 설치형이에요.', stack: 'Python · FastAPI · OpenCV · SQLite · React · TypeScript' },
  { title: '방사선 투과검사(RT) 이미지 판정 플랫폼', desc: 'RT 이미지를 AI로 판정하는 웹 시스템이에요. 감시 폴더에 들어온 이미지를 자동으로 추론하고, 모델마다 따로 추론 서비스를 돌려요.', stack: 'PyTorch · YOLO · FastAPI · Docker Compose · React' },
  { title: '3D 프린팅 단면 결함 비교', desc: '도면 단면 이미지와 실제 스캔 단면을 자동으로 맞춰 겹친 뒤 어긋난 결함 부위를 표시해요.', stack: 'Python · OpenCV · React · Vite' },
  { title: 'AI 이미지 분석 웹 서비스', desc: '웹에 이미지를 올리면 서버의 AI 모델이 분석해 결과를 보여 줘요. 모델 컨테이너는 필요할 때만 켜지고 꺼져요.', stack: 'FastAPI · SQLAlchemy · Docker Compose · React' },
  { title: '모델 → 추론 서버 자동 생성 도구', desc: 'ML 프로젝트 폴더를 분석해 표준 추론 서버와 Docker 이미지를 자동으로 만들어요. 모델마다 서버를 손으로 짜던 일을 없앴어요.', stack: 'Python · FastAPI · Docker' },
  { title: '화면 인식 자동화 매크로', desc: '클릭을 녹화해 두고, 화면의 이미지 · 글자(OCR) 변화나 시간 간격을 신호로 자동 재생하는 Windows 프로그램이에요.', stack: 'C# · .NET · OCR' },
  { title: '3D 검사 라인', desc: '부품이 스캐너를 지나면 OK · NG 판정이 뜨는 three.js 데모예요.', stack: 'three.js · WebGL', link: 'demo/inspection-line/' },
];

// 물건별 이름(마우스를 올리면 뜸)과 눌렀을 때 내용.
// label: 마우스를 올렸을 때 · sign: 물건 위에 뜨는 간판 · html이 함수면 열 때마다 만든다.
export const SPOTS = {
  monitor: {
    label: '모니터 · 프로젝트', sign: '프로젝트',
    html: () => `<div class="tag">PROJECTS</div><h3>만들어 온 것들</h3><ol class="plist">${PROJECTS.map(p =>
      `<li><b>${p.title}</b><span>${p.desc}</span><em>${p.stack}</em>${p.link ? `<a href="${p.link}">열어 보기 →</a>` : ''}</li>`).join('')}</ol>`,
  },
  books: {
    label: '책장 · 지식 매뉴얼', sign: '지식 매뉴얼',
    html: () => `<div class="tag">BOOKSHELF</div><h3>지식 매뉴얼 책장</h3><p>코드는 LLM이 써 줘도, 무엇을 고를지는 아는 만큼만 정할 수 있어요. 공부한 건 책 한 권으로 꽂아 두고, 모르는 건 빈칸으로 남겨 하나씩 채워요.</p><p class="soon">책을 꺼내 읽는 기능은 다음 단계에서 붙어요.</p>`,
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
    label: '취미 자리 · 준비 중', sign: '취미 · 준비 중',
    html: () => `<div class="tag">HOBBY</div><h3>비어 있는 자리</h3><p>여기에는 곧 취미가 들어와요.</p>`,
  },
};
