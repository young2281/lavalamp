import { getAuth, GoogleAuthProvider, signInWithPopup, signOut} from "https://www.gstatic.com/firebasejs/11.7.1/firebase-auth.js";
import { app } from "../firebase-config.js";

const tag = "[firebaseAuth]";

export default class firebaseAuth {
    constructor(){
        console.log(tag, "constructor");
        this.auth = getAuth(app);
        this.provider = new GoogleAuthProvider();
    }
    async login() {
        const result = await signInWithPopup(this.auth, this.provider);
        const user = result.user;
        console.log(tag, "login() - user:", user);
        return {
            name: user.displayName,
            email: user.email,
            id: user.uid,
        };
    }

    async logout() {
        await signOut(this.auth);
        console.log(tag, "logout()");
    }
}