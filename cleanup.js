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

cleanup().catch(err => {
  console.error('❌ 청소 중 오류 발생:', err);
  process.exit(1);
});
