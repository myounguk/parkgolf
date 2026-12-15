const admin = require('firebase-admin');

// GitHub Secret에 넣어둔 키를 불러옵니다.
const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://parkgolf-scorecard-default-rtdb.firebaseio.com/"
});

async function cleanup() {
  const db = admin.database();
  // 7일 전 시간 계산 (밀리초)
  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  console.log(`기준 시각: ${new Date(sevenDaysAgo).toLocaleString('ko-KR')} 이전 경기 삭제 시작`);

  const ref = db.ref('games');
  // 7일 이전 생성된 경기들만 조회
  const snapshot = await ref.orderByChild('createdAt').endAt(sevenDaysAgo).once('value');
  const data = snapshot.val();

  if (!data) {
    console.log('✅ 7일 이상 지난 경기가 없습니다.');
    return;
  }

  const keys = Object.keys(data);
  console.log(`🗑️ 삭제 대상 경기 ${keys.length}개 발견: [${keys.join(', ')}]`);

  const updates = {};
  keys.forEach(key => { updates[key] = null; });
  await ref.update(updates);

  console.log('🎉 오래된 경기 정리가 성공적으로 완료되었습니다!');
}

cleanup()
  .then(async () => {
    console.log('🏁 정리 작업이 끝났습니다. 프로세스를 종료합니다.');
  })
  .catch(err => {
    console.error('❌ 청소 중 오류 발생:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    // firebase-admin이 연결을 열어둔 채로 남아 있으면 프로세스가 끝나지 않아
    // GitHub Actions 작업이 6시간 뒤 cancelled 되므로, 연결을 닫고 명시적으로 종료합니다.
    try {
      await Promise.race([
        admin.app().delete(),
        new Promise(resolve => setTimeout(resolve, 10000))
      ]);
    } catch (e) {
      console.error('⚠️ Firebase 연결 종료 실패:', e);
    }
    process.exit(process.exitCode || 0);
  });
