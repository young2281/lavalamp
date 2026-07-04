const tag = "[LoginController]";

export default class LoginController {
    constructor(
        authService, 
        {
            loginView, 
        }
    ){
        console.log(tag, "constructor");
        this.authService = authService;
        this.loginView = loginView;

        this.subscribeViewEvents();
    }
    subscribeViewEvents() {
        this.loginView.on("@googleLogin", () => this.handleGoogleLogin());   
    }
    
    async handleGoogleLogin() {
        try {
            const user = await this.authService.login();
            console.log(tag, "handleGoogleLogin() - user:", user);
            // Redirect to the monthly page after successful login
            window.location.href = "../monthly/monthly.html";
        } catch (error) {
            console.error(tag, "handleGoogleLogin() - error:", error);
            alert("Login failed: " + error.message);
        }
    }
}
