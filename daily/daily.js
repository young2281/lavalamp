import { getFirestore, doc, setDoc, getDoc, serverTimestamp, collection, addDoc, onSnapshot, updateDoc }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-firestore.js";
import { onAuthStateChanged }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
import { app, auth } from "../firebase-config.js";

const db = getFirestore(app);

// --- DOM 요소 변수들 ---
const journalDateElement = document.getElementById('journalDate');
const backToMonthlyBtn = document.getElementById('backToMonthlyBtn'); // ID 수정
const addEmotionBtn = document.getElementById('addEmotionBtn');
const emotionCard = document.getElementById('emotionCard');
const emotionColorPicker = document.getElementById('emotionColorPicker');
const emotionTitleInput = document.getElementById('emotionTitleInput');
const emotionTextInput = document.getElementById('emotionTextInput');
const saveEmotionBtn = document.getElementById('saveEmotionBtn');
const cancelEmotionBtn = document.getElementById('cancelEmotionBtn');
const emotionList = document.getElementById('emotionList');
const lavaGlass = document.querySelector('.glass'); // 라바 램프 유리잔
const lava = document.querySelector('.lava'); // 라바 블롭 컨테이너


// --- 전역 변수 ---
let currentJournalDate = '';
let currentUserId = null;
let emotionDataMap = new Map();

// ★★★★★ 핵심 로직: 라바 램프 색상을 업데이트하는 함수 ★★★★★
function updateLavaColors(colors = []) {
    if (colors.length === 0) {
        // 저장된 색상이 없으면 기본 그라데이션으로 설정
        lavaGlass.style.background = 'linear-gradient(to top, BLACK, BLACK)';
        lava.style.setProperty('--color-1', '#686868');
        lava.style.setProperty('--color-2', '#393939');
        return;
    }

    // 1. 개별 블롭 색상 지정 (CSS 변수 업데이트)
    lava.style.setProperty('--color-1', colors[0]);
    lava.style.setProperty('--color-2', colors[colors.length - 1]);

    // 2. 배경 그라데이션 생성 및 적용
    let gradient = '';
    let lavaColor = '';
    if (colors.length === 1) {
        // 색상이 1개: 아래는 밝게(흰색과 50% 혼합), 위는 어둡게(검은색과 20% 혼합)
        const singleColor = colors[0];
        const lightTone = `color-mix(in srgb, ${singleColor}, #686868 70%)`;
        const darkTone = `color-mix(in srgb, ${singleColor}, #000000 20%)`;
        gradient = `linear-gradient(to top, ${lightTone}, ${singleColor}, ${darkTone})`;
        lava.style.setProperty('--color-2', colors[0]);
        lava.style.setProperty('--color-1', `color-mix(in srgb, ${colors[colors.length - 1]}, #ffffff 30%)`);

    } else {
        const desaturatedColors = colors.map(color =>
            `color-mix(in srgb, ${color}, #393939 50%)` // 각 색상에 회색(gray)을 30% 섞음
        );
        const lavaColors = colors.map(color =>
            `color-mix(in srgb, ${color})` // 각 색상에 회색(gray)을 30% 섞음
        );
        lavaColor = `linear-gradient(to top, ${lavaColors.join(', ')})`;
        lava.style.setProperty('--lava-background', lavaColor);
        gradient = `linear-gradient(to top, ${desaturatedColors.join(', ')})`;
    }
    lavaGlass.style.setProperty('--glass-background', gradient);
}

// --- 기존 로직들 (수정 포함) ---

onAuthStateChanged(auth, async (user) => {
    if (user) {
        currentUserId = user.uid;
        const urlParams = new URLSearchParams(window.location.search);
        currentJournalDate = urlParams.get('date');

        if (currentJournalDate) {
            journalDateElement.textContent = `${currentJournalDate}`;
            listenForEmotions(currentJournalDate);
            new Sortable(emotionList, {
                swapThreshold: 0.65, sortInvert: true,
                animation: 150, // 정렬 시 애니메이션 효과
                ghostClass: 'sortable-ghost', // 드래그 중인 아이템의 스타일 클래스
                forceFallback: true,
                fallbackClass: "sortable-fallback",
                fallbackOnBody: true,



                onEnd: async function () {
                    // 1. 화면의 새 순서대로 ID 목록을 만듭니다.
                    const newIdOrder = Array.from(emotionList.querySelectorAll('.emotion-item'))
                        .map(item => item.dataset.id);

                    // 새 ID 순서에 맞춰 색상 배열을 다시 만듭니다.
                    const newColors = newIdOrder.map(id => emotionDataMap.get(id).color);

                    // Firestore의 'color' 필드를 새 순서로 업데이트합니다.
                    const journalDocRef = doc(db, "users", currentUserId, "journals", currentJournalDate);
                    await setDoc(journalDocRef, {
                        colors: newColors, // 라바 램프 UI를 위해 색상 순서도 계속 저장합니다.
                        emotionOrder: newIdOrder // 데이터 정렬의 기준이 될 ID 순서를 저장합니다.
                    }, { merge: true });

                    updateLavaColors(newColors);
                    console.log("Firestore의 감정 순서(ID)와 색상 순서가 업데이트되었습니다.");
                }
            });
        } else {
            journalDateElement.textContent = "날짜 정보 없음";
            alert("날짜 정보가 없어 월별 달력으로 돌아갑니다.");
            window.location.href = "../monthly/monthly.html";
        }
    } else {
        currentUserId = null;
        alert("로그인이 필요합니다. 로그인 페이지로 이동합니다.");
        window.location.href = "../login/login.html";
    }
});

// ★★★★★ 핵심 수정: listenForEmotions 함수 전체를 아래 코드로 교체하세요. ★★★★★

async function listenForEmotions(date) {
    if (!currentUserId || !date) return;

    // 1. 먼저 'journals' 문서에서 저장된 순서(emotionOrder)와 색상(colors)을 가져옵니다.
    const journalDocRef = doc(db, "users", currentUserId, "journals", date);
    const journalDocSnap = await getDoc(journalDocRef);

    const savedOrder = journalDocSnap.data()?.emotionOrder || []; // 저장된 ID 순서
    const savedColors = journalDocSnap.data()?.colors || [];     // 저장된 색상 순서

    // 2. 가져온 색상 정보로 라바 램프 UI를 즉시 업데이트합니다. (새로고침 문제 해결!)
    updateLavaColors(savedColors);

    // 3. 'emotions' 컬렉션의 모든 문서를 실시간으로 감지합니다.
    const emotionsRef = collection(db, "users", currentUserId, "journals", date, "emotions");
    onSnapshot(emotionsRef, (snapshot) => {
        emotionList.innerHTML = ''; // 목록 비우기
        emotionDataMap.clear();     // 맵 비우기

        // 4. 가져온 모든 감정 데이터를 Map에 저장하여 빠르게 찾아 쓸 수 있게 합니다.
        snapshot.forEach((doc) => {
            emotionDataMap.set(doc.id, doc.data());
        });

        // 5. 저장된 순서(savedOrder)를 기준으로 감정 목록 아이템을 화면에 그립니다.
        if (savedOrder.length > 0) {
            savedOrder.forEach(emotionId => {
                if (emotionDataMap.has(emotionId)) {
                    const emotionData = emotionDataMap.get(emotionId);
                    renderEmotionItem(emotionId, emotionData);
                }
            });
        } else {
            // 저장된 순서가 없을 경우, Firestore 기본 순서대로 그립니다.
            snapshot.forEach((doc) => {
                renderEmotionItem(doc.id, doc.data());
            });
        }
    });
}


// --- 나머지 코드는 이전과 동일하게 유지 ---

// '감정 기록' 버튼 클릭
addEmotionBtn.addEventListener('click', () => {
    openNewCard();
});
// '취소' 버튼 클릭
cancelEmotionBtn.addEventListener('click', () => {
    closeAndResetCard();
});
// '저장' 또는 '수정' 버튼 클릭
saveEmotionBtn.addEventListener('click', async () => {
    const color = emotionColorPicker.value;
    const title = emotionTitleInput.value.trim();
    const text = emotionTextInput.value.trim();

    if (!title) {
        alert("감정을 나타내는 제목을 입력해주세요.");
        return;
    }

    const emotionData = { color, title, text };
    const editingId = emotionCard.dataset.editingId;
    try {
        if (editingId) {
            const docRef = doc(db, "users", currentUserId, "journals", currentJournalDate, "emotions", editingId);
            await updateDoc(docRef, emotionData);
            alert("감정이 수정되었습니다.");
        } else {
            emotionData.createdAt = serverTimestamp();
            const collectionRef = collection(db, "users", currentUserId, "journals", currentJournalDate, "emotions");
            await addDoc(collectionRef, emotionData);
            alert("감정이 기록되었습니다.");
        }
        closeAndResetCard();
    } catch (e) {
        console.error("저장/수정 실패:", e);
        alert("작업에 실패했습니다.");
    }
});
// '달력으로 돌아가기' 버튼
backToMonthlyBtn.addEventListener('click', () => {
    window.location.href = "../monthly/monthly.html";
});
// 새 감정 기록 카드를 여는 함수
function openNewCard() {
    delete emotionCard.dataset.editingId;
    emotionTitleInput.value = '';
    emotionTextInput.value = '';
    emotionColorPicker.value = '#ff6905';
    saveEmotionBtn.textContent = '저장';
    emotionCard.style.display = 'flex';
    addEmotionBtn.style.display = 'none';
}
// 감정 기록 카드를 닫고 초기화하는 함수
function closeAndResetCard() {
    emotionCard.style.display = 'none';
    addEmotionBtn.style.display = 'block';
    delete emotionCard.dataset.editingId;
}
// 개별 감정 항목을 UI에 그리는 함수
function renderEmotionItem(id, data) {
    const emotionList = document.getElementById('emotionList');


    const item = document.createElement('div');
    item.classList.add('emotion-item');
    item.textContent = data.title;
    item.dataset.id = id;

    const lightColor = `${data.color}E6`;
    const darkColor = `${data.color}99`;
    item.style.background = `linear-gradient(135deg, ${lightColor}, ${darkColor})`;

    item.addEventListener('click', async () => {
        const docRef = doc(db, "users", currentUserId, "journals", currentJournalDate, "emotions", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            const emotionData = docSnap.data();
            emotionCard.dataset.editingId = id;
            emotionTitleInput.value = emotionData.title;
            emotionTextInput.value = emotionData.text;
            emotionColorPicker.value = emotionData.color;
            saveEmotionBtn.textContent = '수정 완료';
            emotionCard.style.display = 'flex';
            addEmotionBtn.style.display = 'none';
        }
    });
    emotionList.appendChild(item);
}