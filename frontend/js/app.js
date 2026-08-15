window.recStream = null;
window.redirectLock = false;
window.onload = () => {
    loadLogin();
};

function loadLogin() {
    document.getElementById("app").innerHTML = `
        <main class="login-container">
            <section class="login-card">
                <div class="brand">
                    <span class="brand-mark">🔐</span>
                    <div>
                        <h1>Face Attendance</h1>
                        <p class="subtitle">Secure AI login for your campus</p>
                    </div>
                </div>

                <p class="login-info">Enter your credentials to access the attendance dashboard.</p>

                <div class="input-group">
                    <input type="text" id="username" required placeholder=" ">
                    <label for="username">Username</label>
                </div>

                <div class="input-group">
                    <input type="password" id="password" required placeholder=" ">
                    <label for="password">Password</label>
                </div>

                <button class="btn primary full-btn" onclick="login()">Sign In</button>

                <p class="helper-text">Use your registered ID. Contact support if you need help.</p>
                <p id="login-status" class="status-message"></p>
            </section>
        </main>
    `;
    // start login background video
    startLoginVideo();
    // ensure floating labels behave correctly (avoid overlap)
    attachFloatingLabels();
    // allow Enter key to submit the login form
    attachLoginSubmit();
}

// inject or start the login background video
window.startLoginVideo = function startLoginVideo() {
    const SRC = 'https://media.wallpaperengine.space/fallback/live-capture/v1/dark-night-street-lamps.mp4';
    if (document.getElementById('login-bg-video')) return;
    const v = document.createElement('video');
    v.id = 'login-bg-video';
    v.src = SRC;
    v.autoplay = true;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('aria-hidden', 'true');
    document.body.appendChild(v);
    // add a darkening overlay to match the login card
    let ov = document.getElementById('login-bg-overlay');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'login-bg-overlay';
        document.body.appendChild(ov);
    }
    // trigger fade-in on next animation frame
    requestAnimationFrame(() => {
        v.classList.add('bg-visible');
        ov.classList.add('bg-visible');
    });
    // play promise handling
    const playP = v.play();
    if (playP && playP.catch) playP.catch(() => { /* autoplay blocked; user interaction may be required */ });
};

window.stopLoginVideo = function stopLoginVideo() {
    const v = document.getElementById('login-bg-video');
    const ov = document.getElementById('login-bg-overlay');
    if (!v && !ov) return;
    // fade out
    if (v) v.classList.remove('bg-visible');
    if (ov) ov.classList.remove('bg-visible');
    // remove after transition completes
    const delay = 650;
    setTimeout(() => {
        if (v) {
            try { v.pause(); } catch (e) {}
            try { v.removeAttribute('src'); } catch (e) {}
            try { document.body.removeChild(v); } catch (e) {}
        }
        if (ov) {
            try { document.body.removeChild(ov); } catch (e) {}
        }
    }, delay);
};

// Ensure label floats when input has content to avoid overlap
function attachFloatingLabels() {
    const groups = document.querySelectorAll('.input-group');
    groups.forEach(group => {
        const input = group.querySelector('input');
        if (!input) return;
        const update = () => {
            if (input.value && input.value.trim() !== '') group.classList.add('filled');
            else group.classList.remove('filled');
        };
        input.addEventListener('input', update);
        input.addEventListener('change', update);
        // run once to set initial state (useful when browser autofills)
        setTimeout(update, 0);
    });
}

// allow Enter key in username/password to submit login
function attachLoginSubmit() {
    const username = document.getElementById('username');
    const password = document.getElementById('password');
    if (!username || !password) return;
    const handler = (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            // small delay to let autofill finish updating value in some browsers
            setTimeout(() => { if (typeof login === 'function') login(); }, 0);
        }
    };
    username.addEventListener('keydown', handler);
    password.addEventListener('keydown', handler);
}

function getVideoAndCanvas() {
    return {
        video: document.getElementById("video"),
        canvas: document.getElementById("canvas")
    };
}
async function startCamera() {
    const { video } = getVideoAndCanvas();

    if (!video) {
        console.error("Video element not found");
        return;
    }

    window.recStream = await navigator.mediaDevices.getUserMedia({ video: true });
    video.srcObject = window.recStream;

    await video.play();
}
async function autoCapture() {
    const CAPTURE_COUNT = 20;

    for (let i = 0; i < CAPTURE_COUNT; i++) {
        await captureImage();   // existing capture API call
        await new Promise(r => setTimeout(r, 300)); // 300ms gap
    }

    alert("Registration complete!");
}

async function recognizeFace() {
    const ctx = canvas.getContext("2d");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL("image/jpeg");

    const response = await fetch("http://127.0.0.1:5000/recognize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: imageData })
    });

    const data = await response.json();

    if (data.status === "success") {
        handleRecognition(data.name);
    }
}

function handleRecognition(name) {
    document.getElementById("result").innerText = name;

    if (name !== "Unknown" && !window.redirectLock) {
        window.redirectLock = true;
        window.location.href = "dashboard.html";
    }
}

async function registerStudent() {
    const name = document.getElementById("student-name")?.value || "Sairam";
    const { video, canvas } = getVideoAndCanvas();

    if (!video || !canvas) {
        alert("Camera UI not loaded");
        return;
    }

    if (!window.recStream) {
        await startCamera();
    }

    // wait until video has dimensions
    while (video.videoWidth === 0) {
        await new Promise(r => setTimeout(r, 100));
    }

    const ctx = canvas.getContext("2d");
    const CAPTURE_COUNT = 20;

    for (let i = 0; i < CAPTURE_COUNT; i++) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        ctx.drawImage(video, 0, 0);

        const imageData = canvas.toDataURL("image/jpeg");

        await fetch("/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: 1,
                name: name,
                image: imageData
            })
        });

        console.log(`Captured ${i + 1}/${CAPTURE_COUNT}`);
        await new Promise(r => setTimeout(r, 300));
    }

    alert("Registration completed with 20 images!");
}
if (window.recStream) {
    window.recStream.getTracks().forEach(track => track.stop());
    window.recStream = null;
}

function stopCamera() {
    if (window.recStream) {
        window.recStream.getTracks().forEach(track => track.stop());
        window.recStream = null;
    }
}