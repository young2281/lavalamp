import { getAuth, GoogleAuthProvider, signInWithPopup } from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
import { app } from "../firebase-config.js";

const auth = getAuth(app);
const provider = new GoogleAuthProvider();

console.log("login.js loaded");

document.getElementById("loginBtn").addEventListener("click", async () => {
    try {
        const result = await signInWithPopup(auth, provider);
        alert(`Welcome, ${result.user.displayName}`);
        window.location.href = "../monthly/monthly.html";
    } catch (e) {
        console.error(e);
        alert("Login failed: " + e.message);
    }
});


// --- 2. 라바 램프 애니메이션 코드 추가 ---

// 애니메이션을 넣을 부모 요소를 가져옵니다.
const wrapperEl = document.querySelector('.landing');

// PixiJS 애플리케이션 생성
const app_pixi = new PIXI.Application({
    background: "#0f0f0f",
    resizeTo: wrapperEl // .landing 요소에 크기를 맞춥니다.
});

// 생성된 캔버스를 .landing 요소에 추가합니다.
wrapperEl.appendChild(app_pixi.view);

// 원(orb)들을 담을 컨테이너 생성
const container = new PIXI.Container();
app_pixi.stage.addChild(container);

// 원 색상
const colors = ["#c6432e"];

// 랜덤 원 생성 함수
function randomCircle() {
    const circle = new PIXI.Graphics();
    const randomColor = Math.floor(Math.random() * colors.length);
    circle.beginFill(colors[randomColor]);
    circle.drawCircle(0, 0, (Math.random() * app_pixi.screen.width) / 5);
    circle.endFill();
    const texture = app_pixi.renderer.generateTexture(circle);
    return { texture };
}

// 원 배열
const orbs = [];

// 원의 이동 경계 설정
const padding = app_pixi.screen.width / 4;
const bounds = new PIXI.Rectangle(
    -padding,
    -padding,
    app_pixi.screen.width + padding * 2,
    app_pixi.screen.height + padding * 2
);

// 7개의 원을 무작위 속성으로 생성
for (let i = 0; i < 7; i++) {
    const orb = PIXI.Sprite.from(randomCircle().texture);

    orb.anchor.set(0.5);
    container.addChild(orb);

    orb.direction = Math.random() * Math.PI * 2;
    orb.speed = 0.5 + Math.random() * 0.5; // 속도 조절
    orb.turnSpeed = Math.random() - 0.8;

    orb.x = Math.random() * bounds.width;
    orb.y = Math.random() * bounds.height;

    orb.scale.set(1 + Math.random() * 0.2);
    orb.original = new PIXI.Point();
    orb.original.copyFrom(orb.scale);

    orbs.push(orb);
}

// 애니메이션 루프 (매 프레임마다 실행)
app_pixi.ticker.add((delta) => {
    for (let i = 0; i < orbs.length; i++) {
        const orb = orbs[i];

        orb.direction += orb.turnSpeed * 0.01;
        orb.x += Math.sin(orb.direction) * orb.speed;
        orb.y += Math.cos(orb.direction) * orb.speed;

        // 경계를 벗어나면 반대편에서 나타나도록 처리
        if (orb.x < bounds.x) orb.x += bounds.width;
        else if (orb.x > bounds.x + bounds.width) orb.x -= bounds.width;

        if (orb.y < bounds.y) orb.y += bounds.height;
        else if (orb.y > bounds.y + bounds.height) orb.y -= bounds.height;
    }
});
