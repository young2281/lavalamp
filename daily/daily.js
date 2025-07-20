import { getFirestore, doc, setDoc, getDoc, serverTimestamp, collection, addDoc, onSnapshot, updateDoc, deleteDoc }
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

// 라바램프 ui 를 업데이트하는 함수
function updateLavaColors(colors = []) {
    if (colors.length === 0) {
        // 저장된 색상이 없으면 기본 그라데이션으로 설정
        lavaGlass.style.background = 'linear-gradient(to top, BLACK, BLACK)';
        lava.style.setProperty('--color-1', '#686868');
        lava.style.setProperty('--color-2', '#393939');
        return;
    }

    // 1. 개별 블롭 색상 지정 (CSS 변수 업데이트)
    lava.style.setProperty('--color-2', colors[0]);
    lava.style.setProperty('--color-1', colors[colors.length - 1]);

    // 2. 배경 그라데이션 생성 및 적용
    let gradient = '';
    let lavaColor = '';
    if (colors.length === 1) {
        // 색상이 1개: 아래는 밝게(흰색과 50% 혼합), 위는 어둡게(검은색과 20% 혼합)
        const singleColor = colors[0];
        const lightTone = `color-mix(in srgb, ${singleColor}, #686868 70%)`;
        const darkTone = `color-mix(in srgb, ${singleColor}, #000000 20%)`;
        gradient = `linear-gradient(to top, ${lightTone}, ${singleColor}, ${darkTone})`;
        lava.style.setProperty('--color-1', colors[0]);
        lava.style.setProperty('--color-2', `color-mix(in srgb, ${colors[colors.length - 1]}, #ffffff 30%)`);

    } else {
        const desaturatedColors = colors.map(color =>
            `color-mix(in srgb, ${color}, #393939 50%)` // 각 색상에 회색(gray)을 30% 섞음
        ).reverse();
        const lavaColors = colors.map(color =>
            `color-mix(in srgb, ${color})` // 각 색상에 회색(gray)을 30% 섞음
        ).reverse();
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
                    // 1. 화면의 감정 목록 순으로 ID 순서 만들기
                    const newIdOrder = Array.from(emotionList.querySelectorAll('.emotion-item-shell'))
                        .map(item => item.dataset.id);

                    // ID 순서에 맞춰 ID에 대응하는 색상 순으로 배열을 다시 만듭니다.
                    const newColors = newIdOrder.map(id => emotionDataMap.get(id).color);

                    // Firestore의 'colors' 필드를 새 순서로 업데이트, emotionOrder에 위에서 만든 newInOrder 대입
                    const journalDocRef = doc(db, "users", currentUserId, "journals", currentJournalDate);
                    // ▼▼▼ 콘솔 추가 ▼▼▼
                    console.log("============= 드래그 앤 드롭 ==============");
                    console.log("새로 정렬된 ID 순서 (emotionOrder):", newIdOrder);
                    console.log("새로 정렬된 색상 순서 (colors):", newColors);
                    console.log("========================================");
                    // ▲▲▲ 콘솔 추가 ▲▲▲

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

    // ▼▼▼ 콘솔 추가 ▼▼▼
    console.log("=============== 페이지 로드 ===============");
    console.log("Firestore에서 불러온 ID 순서 (emotionOrder):", savedOrder);
    console.log("Firestore에서 불러온 색상 순서 (colors):", savedColors);
    console.log("========================================");
    // ▲▲▲ 콘솔 추가 ▲▲▲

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

// '달력으로 돌아가기' 버튼
backToMonthlyBtn.addEventListener('click', () => {
    window.location.href = "../monthly/monthly.html";
});


// '+' 버튼 클릭 시: 새 감정 기록을 위한 '공용' 카드를 엽니다.
addEmotionBtn.addEventListener('click', () => {
    // 이전에 정의된 openNewCard() 함수를 호출합니다.
    // 이 함수는 폼을 초기화하고 화면에 표시합니다.
    openNewCard();
});

// (공용 카드 안의) '취소' 버튼 클릭
cancelEmotionBtn.addEventListener('click', () => {
    // 이전에 정의된 closeAndResetCard() 함수를 호출합니다.
    closeAndResetCard();
});

// (공용 카드 안의) '저장' 버튼 클릭: '새 감정 추가' 기능만 수행합니다.
saveEmotionBtn.addEventListener('click', async () => {
    const color = emotionColorPicker.value;
    const title = emotionTitleInput.value.trim();
    const text = emotionTextInput.value.trim();

    if (!title) {
        alert("감정을 나타내는 제목을 입력해주세요.");
        return;
    }

    const emotionData = { color, title, text, createdAt: serverTimestamp() };

    try {
        const journalDocRef = doc(db, "users", currentUserId, "journals", currentJournalDate);
        const collectionRef = collection(db, "users", currentUserId, "journals", currentJournalDate, "emotions");

        // 새 문서를 'emotions' 컬렉션에 추가
        const newDocRef = await addDoc(collectionRef, emotionData);
        alert("감정이 기록되었습니다.");

        // journals 문서의 emotionOrder와 colors 배열 업데이트
        const journalDocSnap = await getDoc(journalDocRef);
        const currentOrder = journalDocSnap.data()?.emotionOrder || [];
        const currentColors = journalDocSnap.data()?.colors || [];

        const newOrder = [...currentOrder, newDocRef.id];
        const newColors = [...currentColors, color];

        await setDoc(journalDocRef, {
            emotionOrder: newOrder,
            colors: newColors
        }, { merge: true });

        // 라바 램프 UI 즉시 업데이트
        updateLavaColors(newColors);
        closeAndResetCard(); // 카드 닫기

    } catch (e) {
        console.error("저장 실패:", e);
        alert("작업에 실패했습니다.");
    }
});


// 새 감정 기록 카드를 여는 함수 (기존과 동일)
function openNewCard() {
    delete emotionCard.dataset.editingId;
    emotionTitleInput.value = '';
    emotionTextInput.value = '';
    emotionColorPicker.value = '#ff6905';
    saveEmotionBtn.textContent = '저장';
    emotionCard.style.display = 'flex';
    addEmotionBtn.style.display = 'none';
}

// 감정 기록 카드를 닫고 초기화하는 함수 (기존과 동일)
function closeAndResetCard() {
    emotionCard.style.display = 'none';
    addEmotionBtn.style.display = 'block';
    delete emotionCard.dataset.editingId;
}

// 개별 감정 항목을 UI에 그리는 함수
function renderEmotionItem(id, data) {
    const emotionList = document.getElementById('emotionList');



    // 1. 아이템 전체를 감싸는 셸(Shell) 생성
    const shell = document.createElement('div');
    shell.className = 'emotion-item-shell';
    shell.dataset.id = id;
    // 동적 색상 적용을 위해 CSS 변수 설정
    shell.style.setProperty('--emotion-glow-color', data.color);

    // 2. 유리 표면(a 태그) 생성
    const glassLink = document.createElement('a');
    glassLink.href = '#';

    // 3. 유리 표면 위 텍스트
    const titleSpan = document.createElement('span');
    titleSpan.className = 'emotion-title-text';
    titleSpan.textContent = data.title;

    // 4. 숨겨진 액션 버튼 (수정, 삭제) 컨테이너
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'actions';

    // const editBtn = document.createElement('button');
    // editBtn.className = 'edit-btn';
    // editBtn.textContent = '수정';

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = '삭제';

    actionsDiv.append(deleteBtn);

    // 5. 확장될 편집 폼 영역
    const editFormWrapper = document.createElement('div');
    editFormWrapper.className = 'edit-form-wrapper';
    editFormWrapper.innerHTML = `
    <div class="emotion-card-content">
        <label>감정 색상:</label>
        <input type="color" class="form-color" value="${data.color}">
        <label>감정:</label>
        <input type="text" class="form-title" value="${data.title}">
        <label>내용:</label>
        <textarea class="form-text" rows="4">${data.text}</textarea>
        <div class="form-buttons">
            <button class="save-edit-btn">저장</button>
            <button class="cancel-edit-btn">취소</button>
            <button class="ai-btn">Ai talk</button>
        </div>
    </div>
`;

    // 6. 모든 요소를 조립
    glassLink.append(titleSpan, actionsDiv);
    shell.append(glassLink, editFormWrapper);

    // 7. 최종적으로 목록에 추가
    emotionList.appendChild(shell);
}

// emotionList 전체에 클릭 이벤트 리스너를 추가합니다.
emotionList.addEventListener('click', async (e) => {
    // a 태그의 기본 동작(페이지 상단으로 이동 등)을 막습니다.
    e.preventDefault();

    // 클릭된 요소에서 가장 가까운 .emotion-item-shell을 찾습니다.
    const shell = e.target.closest('.emotion-item-shell');
    if (!shell) return; // 아이템 외부를 클릭했다면 아무것도 하지 않음

    const emotionId = shell.dataset.id;
    const docRef = doc(db, "users", currentUserId, "journals", currentJournalDate, "emotions", emotionId);

    // --- 1. '삭제' 버튼을 클릭한 경우 ---
    if (e.target.classList.contains('delete-btn')) {
        if (confirm('정말 이 감정을 삭제하시겠습니까?')) {
            await deleteDoc(docRef);
        }
        return; // 삭제 후에는 수정 모드로 넘어가지 않도록 여기서 종료
    }

    // --- 2. '수정 폼 내부의 저장' 버튼을 클릭한 경우 ---
    if (e.target.classList.contains('save-edit-btn')) {
        const color = shell.querySelector('.form-color').value;
        const title = shell.querySelector('.form-title').value.trim();
        const text = shell.querySelector('.form-text').value.trim();

        if (!title) {
            alert('감정 제목을 입력해주세요.');
            return;
        }
        await updateDoc(docRef, { color, title, text });
        shell.classList.remove('editing'); // 수정 완료 후 폼 닫기
        // ★★★ 모든 아이템 다시 표시
        document.querySelectorAll('.emotion-list-item').forEach(item => {
            item.classList.remove('is-hidden-by-sibling');
        });
        return;
    }

    // --- 3. '수정 폼 내부의 취소' 버튼을 클릭한 경우 ---
    if (e.target.classList.contains('cancel-edit-btn')) {
        shell.classList.remove('editing'); // 폼 닫기
        return;
    }

    // --- 4. 그 외 아이템 영역을 클릭한 경우 (수정 화면 토글) ---
    // 이미 열려있는 다른 카드가 있다면 닫아줍니다.
    document.querySelectorAll('.emotion-item-shell.editing').forEach(item => {
        if (item !== shell) item.classList.remove('editing');
    });
    // 현재 클릭한 카드의 수정 모드를 토글(열고 닫기)합니다.
    shell.classList.toggle('editing');
});

