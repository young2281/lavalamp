import { getFirestore, doc, getDoc }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-firestore.js";
import { onAuthStateChanged }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
import { app, auth } from "../firebase-config.js";

const db = getFirestore(app);

const calendarGrid = document.querySelector('.calendar-grid');
const currentMonthYearSpan = document.getElementById('current-month-year');
const prevMonthBtn = document.getElementById('prev-month-btn');
const nextMonthBtn = document.getElementById('next-month-btn');

let currentDisplayedDate = new Date();
let currentUserId = null; // 현재 로그인한 사용자의 UID를 저장할 변수

// Firebase 인증 상태 변화를 감지하여 currentUserId 업데이트
onAuthStateChanged(auth, async(user) => {
    if (user) {
        // 사용자가 로그인한 경우
        currentUserId = user.uid;
        console.log("현재 로그인된 사용자 UID:", currentUserId);
        // ★ 2. 테스트 함수를 먼저 await로 호출하여 완료될 때까지 기다림
        // await testSpecificDocFetch();
        // await testJournalCollectionAccess();

        // ★ 3. 그 다음에 renderCalendar를 await로 호출
        await renderCalendar(currentDisplayedDate);
        // 사용자 로그인 상태에 따라 UI 업데이트 또는 데이터 로드 등 필요한 작업 수행
    } else {
        // 사용자가 로그아웃했거나 로그인되지 않은 경우
        currentUserId = null;
        console.log("사용자가 로그인되지 않았습니다.");
        // 로그인 페이지로 리디렉션하거나, 로그인 메시지를 표시하는 등의 처리
        alert("로그인이 필요합니다. 로그인 페이지로 이동합니다.");
        window.location.href = "../login/login.html"; // 예시: 로그인 페이지로 이동
    }
});

// ★★★ 수정된 함수: 해당 월의 모든 감정 색상 데이터를 가져오는 함수 ★★★
async function fetchMonthlyColors(year, month) {
    if (!currentUserId) {
        console.error("fetch 중단: currentUserId가 없습니다.");
        return new Map();
    }

    const monthStr = String(month + 1).padStart(2, '0');
    //const yearMonthPrefix = `${year}-${monthStr}`; // "2025-07"
    const monthlyColors = new Map();

    // 현재 월의 모든 날짜(1일부터 31일까지)를 순회합니다.
    for (let day = 1; day <= 31; day++) {
        const dayStr = String(day).padStart(2, '0');
        const fullDate = `${year}-${monthStr}-${dayStr}`;

        // 해당 날짜의 문서 주소를 직접 만듭니다.
        const journalDocRef = doc(db, "users", currentUserId, "journals", fullDate);

        try {
            const docSnap = await getDoc(journalDocRef);

            // 문서가 존재하고, 그 안에 colors 필드가 있는지 확인합니다.
            if (docSnap.exists() && docSnap.data().colors) {
                // colors 필드(배열)를 Map에 저장합니다.
                monthlyColors.set(fullDate, docSnap.data().colors);
            }
        } catch (error) {
            // 개별 문서 조회 실패는 오류로 처리하지 않고 넘어갑니다.
            // (예: 보안 규칙으로 인해 접근이 거부된 경우 등)
        }
    }

    console.log("[간소화된 fetch] 최종 생성된 Map:", monthlyColors);
    return monthlyColors;
}



// 달력 렌더링 함수
async function renderCalendar(date) {
    currentMonthYearSpan.textContent = `${date.getFullYear()}년 ${date.getMonth() + 1}월`;

    const year = date.getFullYear();
    const month = date.getMonth(); // 0-indexed

    // 1. 해당 월의 색상 데이터를 미리 가져옴
    const monthlyColors = await fetchMonthlyColors(year, month);
    // ★ 디버깅 1: Firestore에서 가져온 월별 색상 데이터 전체를 확인합니다.
    console.log('월별 색상 데이터:', monthlyColors);

    // 해당 월의 첫째 날
    const firstDayOfMonth = new Date(year, month, 1);
    // 해당 월의 마지막 날
    const lastDayOfMonth = new Date(year, month + 1, 0);
    // 해당 월의 첫째 날 요일 (0:일, 1:월, ...)
    const startDayOfWeek = firstDayOfMonth.getDay();
    // 해당 월의 마지막 날짜
    const daysInMonth = lastDayOfMonth.getDate();

    calendarGrid.innerHTML = '';

    // 시작 요일까지 빈 칸 채우기
    for (let i = 0; i < startDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.classList.add('date-cell', 'empty');
        calendarGrid.appendChild(emptyCell);
    }

    // 날짜 채우기 (이 부분을 아래 코드로 교체)
    for (let day = 1; day <= daysInMonth; day++) {
        const dateCell = document.createElement('div');
        dateCell.classList.add('date-cell');
        const fullDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        // 1. 날짜 숫자를 span으로 감싸고 'day-number' 클래스 추가
        const dayNumberSpan = document.createElement('span');
        dayNumberSpan.classList.add('day-number');
        dayNumberSpan.textContent = day;
        dateCell.appendChild(dayNumberSpan);

        // 2. '오늘' 날짜인지 확인하고 'today' 클래스 추가
        const today = new Date();
        if (year === today.getFullYear() && month === today.getMonth() && day === today.getDate()) {
            // ★ 디버깅 2: 특정 날짜에 색상이 발견되면 해당 색상 배열을 출력합니다.
            console.log(`${fullDate} 날짜에 색상 발견:`, monthlyColors.get(fullDate));
            dateCell.classList.add('today');
        }

        // --- 기존 코드는 그대로 유지 ---
        dateCell.dataset.date = fullDate; // data-date 속성에 날짜 저장

        if (monthlyColors.has(fullDate)) {
            dateCell.dataset.colors = JSON.stringify(monthlyColors.get(fullDate));
        }

        // dateCell.textContent = day; // 이 줄은 이제 dayNumberSpan이 역할을 대신하므로 삭제하거나 주석 처리합니다.
        dateCell.addEventListener('click', () => {
            window.location.href = `../daily/daily.html?date=${fullDate}`;
        });
        calendarGrid.appendChild(dateCell);
    }
    setupGlowListeners();
}

// 이전/다음 달 버튼 이벤트 리스너
prevMonthBtn.addEventListener('click', () => {
    console.log('이전 달 버튼 클릭 시 타겟:', calendarGrid); // 디버깅 코드 추가
    currentDisplayedDate.setMonth(currentDisplayedDate.getMonth() - 1);
    renderCalendar(currentDisplayedDate);
});

nextMonthBtn.addEventListener('click', () => {
    console.log('다음 달 버튼 클릭 시 타겟:', calendarGrid); // 디버깅 코드 추가
    currentDisplayedDate.setMonth(currentDisplayedDate.getMonth() + 1);
    renderCalendar(currentDisplayedDate);
});

// ★★★ 신규 함수: 모든 날짜 셀에 호버 이벤트를 설정하는 함수 ★★★
function setupGlowListeners() {
    document.querySelectorAll('.date-cell:not(.empty)').forEach(cell => {
        cell.addEventListener('mouseenter', (event) => {
            const cell = event.currentTarget;
            const colorsJson = cell.dataset.colors;

            // ★ 디버깅 3: 마우스를 올린 셀의 data-colors 속성 값을 확인합니다.
            console.log('마우스 올림! data-colors:', colorsJson);


            // 저장된 색상이 있을 때만 효과 적용
            if (colorsJson) {
                const colors = JSON.parse(colorsJson);
                if (colors.length > 0) {
                    // 코닉 그라디언트 문자열 생성
                    // (마지막에 첫 색상을 한번 더 넣어주면 색이 끊기지 않고 부드럽게 연결됨)
                    const gradient = `conic-gradient(from var(--a), ${colors.join(', ')})`;

                    // ★ 디버깅 4: 생성된 그라디언트 문자열이 올바른지 확인합니다.
                    console.log('생성된 그라디언트:', gradient);

                    // CSS 변수('--hover-gradient')에 동적으로 생성한 그라디언트 할당
                    cell.style.setProperty('--hover-gradient', gradient);

                    // 'is-glowing' 클래스를 추가하여 애니메이션 활성화
                    cell.classList.add('is-glowing');
                }
            }
        });

        cell.addEventListener('mouseleave', (event) => {
            // 마우스가 벗어나면 클래스를 제거하여 효과 숨김
            event.currentTarget.classList.remove('is-glowing');
        });
    });
}



