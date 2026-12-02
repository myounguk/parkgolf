// ==========================================================
// ⭐ [불러오기 엔진] 진행 중 게임 불러오기 & 구장 목록 새로 불러오기
// ==========================================================

// 1. 홈 화면 진입 시 진행 중인 게임이 있는지 자동 체크
function checkResumeGame() {
  const resumeBanner = document.getElementById('resume-banner');
  if (!resumeBanner) return;

  const raw = localStorage.getItem(GAME_KEY);
  if (!raw) {
    resumeBanner.style.display = 'none';
    return;
  }

  try {
    const savedState = JSON.parse(raw);
    // 유효한 라운드 상태인지 확인
    if (savedState && savedState.course && savedState.players && savedState.players.length > 0) {
      document.getElementById('resume-course-name').textContent = savedState.course.name || '구장 정보 없음';
      
      const holeText = (typeof savedState.currentHoleIndex === 'number') 
        ? `${savedState.currentHoleIndex + 1}홀 진행 중` 
        : '라운드 진행 중';
      const playerText = `${savedState.players.length}명 참여`;
      const roomText = savedState.roomCode ? `방코드: ${savedState.roomCode}` : '로컬 진행';
      
      document.getElementById('resume-details').textContent = `${playerText} · ${holeText} (${roomText})`;
      resumeBanner.style.display = 'block';
    } else {
      resumeBanner.style.display = 'none';
    }
  } catch (e) {
    console.error('진행 중인 게임 확인 실패:', e);
    resumeBanner.style.display = 'none';
  }
}

// 2. [진행 중인 게임 불러오기] 버튼 클릭 처리
document.getElementById('btn-resume-game')?.addEventListener('click', () => {
  const raw = localStorage.getItem(GAME_KEY);
  if (!raw) {
    showToast('불러올 진행 중인 게임이 없습니다.');
    return;
  }

  try {
    gameState = JSON.parse(raw);
    showToast(`⛳ ${gameState.course.name} 게임을 성공적으로 불러왔습니다!`);

    // 온라인 방일 경우 Firebase 실시간 동기화 재연결
    if (gameState.roomCode) {
      listenToRoom(gameState.roomCode);
    }

    // 만보기 재개
    pedometer.start();

    // 점수 입력 화면으로 즉시 이동
    showScreen('screen-score');
    renderScoreScreen();
  } catch (e) {
    showToast('저장된 게임 데이터를 불러오는 중 오류가 발생했습니다.');
  }
});

// 3. [진행 중인 게임 삭제] 버튼 클릭
document.getElementById('btn-discard-game')?.addEventListener('click', () => {
  if (confirm('현재 진행 중인 라운드 기록을 완전히 종료하고 삭제하시겠습니까?')) {
    localStorage.removeItem(GAME_KEY);
    pedometer.stop();
    pedometer.reset();
    checkResumeGame();
    showToast('진행 중이던 게임이 종료되었습니다.');
  }
});

// 4. [전국 55개 공식 구장 다시 불러오기] 버튼 클릭
document.getElementById('btn-reload-courses')?.addEventListener('click', async () => {
  const btn = document.getElementById('btn-reload-courses');
  const originText = btn.textContent;
  btn.textContent = '⏳ 전국 구장 불러오는 중...';
  btn.disabled = true;

  try {
    // 캐시 방지용 타임스탬프 쿼리 붙여서 fetch
    const response = await fetch(`courses.json?t=${Date.now()}`);
    if (!response.ok) throw new Error('구장 파일 로드 실패');
    
    const courses = await response.json();
    publicCourses = courses;
    localStorage.setItem(PUBLIC_KEY, JSON.stringify(courses));
    
    // UI 재렌더링
    renderRegionTags();
    renderCourseList();
    showToast(`✅ 전국 ${courses.length}개 공인 구장을 성공적으로 불러왔습니다! ⛳`);
  } catch (err) {
    console.warn('온라인 fetch 실패, 내장된 55개 백업 구장으로 복원:', err);
    publicCourses = DEFAULT_55_COURSES;
    localStorage.setItem(PUBLIC_KEY, JSON.stringify(DEFAULT_55_COURSES));
    renderRegionTags();
    renderCourseList();
    showToast(`✅ 55개 공식 구장을 즉시 복구하여 불러왔습니다! ⛳`);
  } finally {
    btn.textContent = originText;
    btn.disabled = false;
  }
});

// 5. 화면 전환 시 체크 트리거
const originalShowScreen = showScreen;
showScreen = function(screenId) {
  originalShowScreen(screenId);
  if (screenId === 'screen-home') {
    checkResumeGame();
  }
};

// 앱 초기 시작 시 체크
document.addEventListener('DOMContentLoaded', () => {
  checkResumeGame();
});
