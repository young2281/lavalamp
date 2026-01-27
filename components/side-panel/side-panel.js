export function initSidePanel() {
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const sidePanel = document.getElementById('side-panel');
    if(hamburgerBtn) {
        //이 토글 true false 는 어디서 결정하는 거지?
        hamburgerBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // 열림과 동시에 닫히는 것 방지
            sidePanel.classList.toggle('is-open'); //open 된 상태로 toggle
        });
    }
}

const showToggle = document.getElementById('show-toggle');
if (showToggle) {
    showToggle.addEventListener('change', (event) => {
        // body에 클래스를 붙였다 떼는 로직은 그대로 유지
        document.body.classList.toggle('animations-on', event.target.checked);
    });
}