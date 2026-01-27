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
        lava.style.setProperty('--color-2', colors[0]);
        lava.style.setProperty('--color-1', `color-mix(in srgb, ${colors[colors.length - 1]}, #ffffff 30%)`);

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
// chatWithEmotionBtn.addEventListener('click', () => {
//     requestAiChat();
// })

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
    saveEmotionBtn.textContent = 'Save';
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

    // ★★★ 1. 부모 역할을 할 li 요소를 생성합니다.
    const listItem = document.createElement('li');
    listItem.className = 'emotion-list-item';

    // 2. 아이템 전체를 감싸는 셸(Shell) 생성 (기존과 동일)
    const shell = document.createElement('div');
    shell.className = 'emotion-item-shell';
    shell.dataset.id = id;
    shell.style.setProperty('--emotion-glow-color', data.color);

    // 3. 유리 표면(a 태그) 생성 (기존과 동일)
    const glassLink = document.createElement('a');
    glassLink.href = '#';

    // ... (이하 shell 내부 요소들: titleSpan, actionsDiv, editFormWrapper 등은 기존 코드와 동일)
    const titleSpan = document.createElement('span');
    titleSpan.className = 'emotion-title-text';
    titleSpan.textContent = data.title;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn-external'; // 새로운 클래스 이름 부여
    // 아이콘(SVG)으로 내용 변경
    deleteBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;
    // 중요: 접근성을 위해 스크린 리더 사용자에게 버튼의 용도를 알려줍니다.
    deleteBtn.setAttribute('aria-label', '삭제');

    const editFormWrapper = document.createElement('div');
    editFormWrapper.className = 'edit-form-wrapper';
    editFormWrapper.innerHTML = `
    <div class="emotion-card-content">
        
        <label for="emotionColorPicker">Label Color</label>
        <input type="color" class="form-color" value="${data.color}">

        <label for="emotionTitleInput">Mood</label>
        <input type="text" class="form-title" value="${data.title}">

        <label for="emotionTextInput">Thoughts</label>
        <textarea class="form-text" rows="4">${data.text}</textarea>
        
<!--        <button class="ai-btn">ai와 대화하기 🤖</button>-->
        <div class="form-buttons">
            <button class="save-edit-btn">Save</button>
            <button class="cancel-edit-btn">Cancel</button>
        </div>
    </div>
    `;


    // 4. 모든 요소를 조립 (기존과 동일)
    glassLink.append(titleSpan);
    shell.append(glassLink, editFormWrapper);

    // ★★★ 5. shell을 listItem에 먼저 추가합니다.
    listItem.append(shell, deleteBtn);
    // ★★★ 이 로그를 확인하세요 ★★★
    console.log("생성된 listItem:", listItem);
    console.log(`'${data.title}' 아이템의 자식 노드 개수:`, listItem.childNodes.length);
    console.log("------------------------------------");

    // ★★★ 6. 최종적으로 완성된 listItem을 목록에 추가합니다.
    emotionList.appendChild(listItem);
}


emotionList.addEventListener('click', async (e) => {
    e.preventDefault();

    const shell = e.target.closest('.emotion-item-shell');
    if (!shell) return;

    const emotionId = shell.dataset.id;
    const docRef = doc(db, "users", currentUserId, "journals", currentJournalDate, "emotions", emotionId);

    // --- '삭제' 버튼 클릭 시 ---
    if (e.target.classList.contains('delete-btn')) {
        if (confirm('정말 이 감정을 삭제하시겠습니까?')) {
            await deleteDoc(docRef);
        }
        return;
    }

    // --- '저장' 버튼 클릭 시 ---
    if (e.target.classList.contains('save-edit-btn')) {
        // '저장' 버튼(e.target)을 기준으로 가장 가까운 부모 폼을 찾는다.
        const formWrapper = e.target.closest('.edit-form-wrapper');

// 그 폼 안에서 새로운 색상, 제목, 내용 값을 찾아낸다.
        const newColor = formWrapper.querySelector('.form-color').value;
        const newTitle = formWrapper.querySelector('.form-title').value;
        const newText = formWrapper.querySelector('.form-text').value;

        await updateDoc(docRef, {
            color: newColor,
            title: newTitle,
            text: newText
         });
        shell.classList.remove('editing');

        // ★★★ 모든 아이템 다시 표시
        document.querySelectorAll('.emotion-list-item').forEach(item => {
            item.classList.remove('is-hidden-by-sibling');
        });
        return;
    }
    else

    // --- '취소' 버튼 클릭 시 ---
    if (e.target.classList.contains('cancel-edit-btn')) {
        shell.classList.remove('editing');

        // ★★★ 모든 아이템 다시 표시
        document.querySelectorAll('.emotion-list-item').forEach(item => {
            item.classList.remove('is-hidden-by-sibling');
        });
        return;
    }
    else
        // ★★★★★ 바로 이 부분! AI 버튼 클릭 감지! ★★★★★
    if (e.target.closest('.ai-btn')) {
        e.stopPropagation(); // 이벤트 버블링 방지!

        // 1. 현재 폼에서 title과 text를 찾아낸다.
        const formWrapper = e.target.closest('.edit-form-wrapper');
        const title = formWrapper.querySelector('.form-title').value;
        const text = formWrapper.querySelector('.form-text').value;

        // 2. 업그레이드된 함수에 데이터를 실어서 호출!
        await requestAiChat(title, text);
        return; // AI 호출 후에는 다른 작업 안 하도록 함수 종료
    }


    // --- 폼 내부 클릭 시 닫힘 방지 ---
    if (e.target.closest('.edit-form-wrapper')) {
        return;
    }



    // ★★★ 수정 화면 토글 및 다른 아이템 숨기기 로직 ★★★
    const parentListItem = shell.closest('.emotion-list-item');
    const allListItems = document.querySelectorAll('.emotion-list-item');

    // 현재 셸의 수정 모드를 토글하고, 그 결과를 변수에 저장
    const isNowEditing = shell.classList.toggle('editing');

    if (isNowEditing) {
        // 수정 모드가 켜졌을 때 다른 모든 아이템 숨김
        allListItems.forEach(item => {
            if (item !== parentListItem) {
                item.classList.add('is-hidden-by-sibling');
            }
        });
    } else {
        // 수정 모드가 꺼졌을 때 모든 아이템 표시
        allListItems.forEach(item => {
            item.classList.remove('is-hidden-by-sibling');
        });
    }
});

// 업그레이드된 requestAiChat 함수
async function requestAiChat(title, text) { // ID를 찾는 대신, title과 text를 직접 받는다!
    // 로딩 시작!
    alert('대화 준비 중...');

    try {
        const response = await fetch('http://localhost:3000/ask-emotion', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            // 직접 받은 title과 text를 body에 담아 보낸다.
            body: JSON.stringify({ title, text }),
        });

        if (!response.ok) {
            throw new Error('AI 서버와 연결이 좋지 않아요!');
        }

        const data = await response.json();
        const aiResponse = data.response;

        alert(`AI 답변:\n\n${aiResponse}`);

    } catch (error) {
        console.error('소환 실패...:', error);
        alert('AI를 불러오는 데 실패했어요. 서버가 켜져 있는지 확인해보세요!');
    }
}



