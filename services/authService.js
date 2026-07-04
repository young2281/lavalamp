import FirebaseAuth from "./firebaseAuth.js";
// import ApiAuth from "./apiAuth.js";

const adapter = new FirebaseAuth();   // ApiAuth(); // Use ApiAuth for API-based authentication
export default class AuthService {
  login() {
    return adapter.login();
  }
  logout() {
    return adapter.logout();
  }
}