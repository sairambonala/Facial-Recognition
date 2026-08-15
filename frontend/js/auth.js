function login() {
    const user = document.getElementById("username").value;
    const pass = document.getElementById("password").value;

    if (user === "admin" && pass === "me") {
        loadDashboard();
    } else {
        document.getElementById("login-status").innerText =
            "Invalid credentials";
    }
}
