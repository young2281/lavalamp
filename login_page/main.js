import LoginController from "./LoginController.js";
import AuthService from "../services/authService.js";
import LoginView from "./LoginView.js";

const tag = "[main]";
document.addEventListener("DOMContentLoaded", main);

function main() {
    console.log(tag, "main()");
    const authService = new AuthService();
    const views = {
        loginView: new LoginView(),
    };
    new LoginController(authService, views);
}