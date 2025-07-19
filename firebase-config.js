//Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.7.1/firebase-app.js";
// import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.7.1/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
apiKey: "AIzaSyCH_F5tvYT0aSdkY5uUVIJfrdeK_HcwEj0",
authDomain: "lavalamp-22284.firebaseapp.com",
projectId: "lavalamp-22284",
storageBucket: "lavalamp-22284.firebasestorage.app",
messagingSenderId: "412168678158",
appId: "1:412168678158:web:6b5f051690b0b4a688455f",
measurementId: "G-V80PT6P4JR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// 다른 파일에서 app, auth 인스턴스를 사용할 수 있도록 export
export { app, auth };


