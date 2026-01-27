import { getFirestore, doc, getDoc,collection, query, where, getDocs, documentId }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-firestore.js";
import { onAuthStateChanged }
    from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
import { app, auth } from "../firebase-config.js";
import { initSidePanel } from "../components/side-panel/side-panel.js";
const db = getFirestore(app);

const calendarGrid = document.querySelector('.calendar-grid');
const currentMonthYearSpan = document.getElementById('current-month-year');
const prevMonthBtn = document.getElementById('prev-month-btn');
const nextMonthBtn = document.getElementById('next-month-btn');
const hamburgerBtn = document.getElementById('hamburger-btn');
const sidePanel = document.getElementById('side-panel');
const animationToggle = document.getElementById('animation-toggle');
// HTML에서 정의한 id js 로 가져와 새로 선언하기
let currentDisplayedDate = new Date();
let currentUserId = null; // 현재 로그인한 사용자의 UID를 저장할 변수
initSidePanel();

// Firebase 인증 상태 변화를 감지하여 currentUserId 업데이트
onAuthStateChanged(auth, async(user) => {
    if (user) {
        // login by user 사용자가 로그인한 경우
        currentUserId = user.uid;
        console.log("현재 로그인된 사용자 UID:", currentUserId);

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


// 해당 월의 모든 감정 색상 데이터를 가져오는 함수
async function fetchMonthlyColors(year, month) {
    if (!currentUserId) {
        console.error("fetch 중단: currentUserId가 없습니다.");
        return new Map(); // 빈 Map 반환?을 왜해
    }

    const monthStr = String(month + 1).padStart(2, '0');
    const monthlyColors = new Map();

    const startDate = `${year}-${monthStr}-01`;
    const endDate = `${year}-${monthStr}-31`;

    try {
        // 2. 컬렉션 참조 생성
        const journalsRef = collection(db, "users", currentUserId, "journals");

        // 3. 쿼리 생성: 문서 ID(documentId)가 시작일과 종료일 사이에 있는 것만 가져옴
        const q = query(
            journalsRef,
            where(documentId(), ">=", startDate),
            where(documentId(), "<=", endDate)
        );

        // 4. 데이터 가져오기 (비동기 처리 - 여기서 딱 1번의 통신 발생)
        const querySnapshot = await getDocs(q);

        // 5. 가져온 데이터를 Map에 저장
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            if (data.colors) {
                // doc.id는 "2025-01-15" 같은 날짜 문자열임
                monthlyColors.set(doc.id, data.colors);
            }
        });

        console.log(`[Fetch 완료] ${year}-${monthStr} 데이터 ${querySnapshot.size}건 로드됨`);

    } catch (error) {
        console.error("월별 데이터 로드 중 오류 발생:", error);
    }

    // // 현재 월의 모든 날짜(1일부터 31일까지)를 순회합니다.=> 이것보다 한번에 다 가져오는게 빠름
    // for (let day = 1; day <= 31; day++) {
    //     }
    // }

    console.log("[간소화된 fetch] 최종 생성된 Map:", monthlyColors);
    return monthlyColors;
}



// 달력 렌더링 함수
async function renderCalendar(date) {
    currentMonthYearSpan.textContent = date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric'
    });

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
    // setupGlowListeners();
    setAllCellGradients();
}

function setAllCellGradients() {
    document.querySelectorAll('.date-cell[data-colors]').forEach(cell => {
        const colorsJson = cell.dataset.colors;
        if (colorsJson) {
            const colors = JSON.parse(colorsJson);
            if (colors.length > 0) {
                // conic-gradient 생성 (부드러운 연결을 위해 colors[0]을 끝에 추가하는 것이 좋음)
                const displayColors = colors.length > 1 ? [...colors, colors[0]] : colors;
                const gradient = `conic-gradient(from var(--a), ${displayColors.join(', ')})`;

                // CSS 변수에 즉시 할당하여 화면에 바로 보이게 함
                cell.style.setProperty('--cell-gradient', gradient);
            }
        }
    });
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




