import { on, qs } from "../shared/helpers.js";
import View from "../js/views/View.js";

const tag = "[LoginView]";

export default class LoginView extends View {
    constructor(){
        console.log(tag, "constructor");

        super(qs("#login-view"));

        this.firebaseBtnElement = qs("#firebase-btn", this.element);
        this.bindEvents();
    }

    bindEvents() {
        on(this.firebaseBtnElement,"click", () => this.handleFirebaseLogin());
    }

    handleFirebaseLogin() {
        this.emit("@googleLogin");
    }
}


// document.getElementById("loginBtn").addEventListener("click", async () => {
//     try {
//         const result = await signInWithPopup(auth, provider);
//         alert(`Welcome, ${result.user.displayName}`);
//         window.location.href = "../monthly/monthly.html";
//     } catch (e) {
//         console.error(e);
//         alert("Login failed: " + e.message);
//     }
// });