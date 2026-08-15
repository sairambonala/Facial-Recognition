let stream = null;
let autoInterval = null;
let cameraRunning = false;
let recognitionRequestInFlight = false;
let recognitionHistory = new Map();
let markedThisSession = new Set();
const REQUIRED_STABLE_PREDICTIONS = 3;

let registrationQueue = [];
let activeEnrollmentIndex = 0;
let enrollmentSamples = [];
let poseCounts = { front: 0, left: 0, right: 0 };
let enrollmentStream = null;
let enrollmentTimer = null;
let enrollmentRequestInFlight = false;
const POSE_TARGETS = { front: 8, left: 6, right: 6 };

// ======= AI Live Wallpaper (generative flow) =======
let wallpaperCanvas = null;
let wallpaperCtx = null;
let wallpaperAnimationId = null;
let particles = [];
const PARTICLE_COUNT = 500;
let mouse = { x: -9999, y: -9999, down: false };
let time = 0;

function createParticles(width, height) {
    particles = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const x = Math.random() * width;
        const y = Math.random() * height;
        particles.push({
            x, y,
            px: x, py: y,
            vx: 0, vy: 0,
            life: Math.random() * 100 + 100,
            hue: 200 + Math.random() * 120,
            size: 0.6 + Math.random() * 1.8
        });
    }
}

function resizeWallpaper() {
    if (!wallpaperCanvas || !wallpaperCtx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    wallpaperCanvas.width = Math.floor(w * dpr);
    wallpaperCanvas.height = Math.floor(h * dpr);
    wallpaperCanvas.style.width = w + 'px';
    wallpaperCanvas.style.height = h + 'px';
    wallpaperCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function onPointerMove(e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
}
function onPointerDown() { mouse.down = true; }
function onPointerUp() { mouse.down = false; }

function initWallpaperCanvas() {
    if (wallpaperCanvas) return;
    wallpaperCanvas = document.createElement('canvas');
    wallpaperCanvas.id = 'ai-wallpaper';
    document.body.appendChild(wallpaperCanvas);
    wallpaperCtx = wallpaperCanvas.getContext('2d');
    resizeWallpaper();
    createParticles(window.innerWidth, window.innerHeight);
    window.addEventListener('resize', resizeWallpaper);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    if (!wallpaperAnimationId) wallpaperAnimationId = requestAnimationFrame(wallpaperLoop);
}

function startWallpaper() { initWallpaperCanvas(); }

function stopWallpaper() {
    if (wallpaperAnimationId) {
        cancelAnimationFrame(wallpaperAnimationId);
        wallpaperAnimationId = null;
    }
    if (wallpaperCanvas) {
        window.removeEventListener('resize', resizeWallpaper);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        try { document.body.removeChild(wallpaperCanvas); } catch (e) {}
        wallpaperCanvas = null;
        wallpaperCtx = null;
        particles = [];
    }
}

function wallpaperLoop() {
    wallpaperAnimationId = requestAnimationFrame(wallpaperLoop);
    const ctx = wallpaperCtx;
    if (!ctx) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    time += 1;

    // draw a slight translucent overlay to create trails
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(6,10,24,0.085)';
    ctx.fillRect(0, 0, w, h);

    // subtle moving gradient tint
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, `rgba(16,40,80,${0.08 + Math.sin(time * 0.002) * 0.02})`);
    g.addColorStop(1, `rgba(8,18,36,${0.08 + Math.cos(time * 0.0017) * 0.02})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // update and draw particles
    ctx.lineWidth = 1;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        // keep previous
        p.px = p.x;
        p.py = p.y;

        // flow field derived from sin/cos functions (cheap pseudo-noise)
        const nx = (p.x / Math.max(w, h)) * 6;
        const ny = (p.y / Math.max(w, h)) * 6;
        const t = time * 0.0025;
        const angle = (Math.sin(nx * 2.1 + t) + Math.cos(ny * 1.9 - t * 1.2)) * Math.PI;
        p.vx += Math.cos(angle) * 0.12;
        p.vy += Math.sin(angle) * 0.12;

        // mouse attraction/repel
        const mx = mouse.x;
        const my = mouse.y;
        if (mx > -9000) {
            const dx = mx - p.x;
            const dy = my - p.y;
            const dd = Math.sqrt(dx * dx + dy * dy) || 1;
            if (dd < 220) {
                const f = (1 - dd / 220) * (mouse.down ? -2.2 : 0.9);
                p.vx += (dx / dd) * f * 0.08;
                p.vy += (dy / dd) * f * 0.08;
            }
        }

        // damping and movement
        p.vx *= 0.96;
        p.vy *= 0.96;
        p.x += p.vx;
        p.y += p.vy;

        // wrap
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;

        // draw trail segment
        ctx.beginPath();
        const hue = p.hue;
        ctx.strokeStyle = `hsla(${hue},72%,62%,0.14)`;
        ctx.moveTo(p.px, p.py);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        // tiny dot
        ctx.fillStyle = `hsla(${hue},72%,62%,0.06)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
    }
}


function loadDashboard() {
    // ensure login background video is removed when navigating to dashboard
    if (typeof stopLoginVideo === 'function') stopLoginVideo();
    stopEnrollmentCamera();
    document.getElementById("app").innerHTML = `
        <div class="main-content">
            <div class="topbar">
                <div>
                    <h2>Facial Recognition Dashboard</h2>
                    <p class="subtitle">Multi-person face recognition</p>
                </div>
            </div>
            <div class="container">
                <div class="card">
                    <h3>Attendance Control</h3>
                    <div class="camera-box attendance-camera-box">
                        <video id="video" autoplay muted playsinline></video>
                        <canvas id="recognition-overlay" aria-label="Face recognition results"></canvas>
                    </div>
                    <div class="action-row">
                        <button type="button" class="btn primary" onclick="startAttendanceCamera()">Start Camera</button>
                        <button type="button" class="btn primary" onclick="startAutoAttendance()">Start Auto Attendance</button>
                        <button type="button" class="btn danger" onclick="stopAttendance()">Stop</button>
                    </div>
                    <div class="status-row">Status: <span id="status">Idle</span></div>
                </div>
                <div class="card management-card">
                    <h3>Management</h3>
                    <button type="button" class="btn outline full-btn" onclick="showRegister()">Batch Register Students</button>
                    <button type="button" class="btn outline full-btn" onclick="showAttendance()">View Attendance</button>
                </div>
            </div>
        </div>`;
    // start dashboard background video instead of canvas wallpaper (if available)
    if (typeof stopWallpaper === 'function') stopWallpaper();
    if (typeof startDashboardVideo === 'function') {
        try { startDashboardVideo(); } catch (e) { console.warn('startDashboardVideo failed', e); startWallpaper(); }
    } else {
        // fallback to canvas wallpaper if dashboard video isn't ready
        startWallpaper();
        // try starting dashboard video shortly after in case it's defined later
        setTimeout(() => {
            if (typeof startDashboardVideo === 'function') {
                try { stopWallpaper(); startDashboardVideo(); } catch (e) { /* ignore */ }
            }
        }, 300);
    }
}

function captureFrame(video) {
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg", 0.9);
}

function drawRecognitionBoxes(faces, video) {
    const canvas = document.getElementById("recognition-overlay");
    if (!canvas) return;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    context.clearRect(0, 0, canvas.width, canvas.height);

    faces.forEach(face => {
        const { x, y, width, height } = face.bbox;
        const known = face.name !== "Unknown";
        context.strokeStyle = known ? "#22c55e" : "#ef4444";
        context.lineWidth = 3;
        context.strokeRect(x, y, width, height);
        context.font = "bold 18px Segoe UI";
        const label = known ? `${face.name} ${(face.confidence * 100).toFixed(0)}%` : "Unknown";
        const labelWidth = context.measureText(label).width + 14;
        context.fillStyle = known ? "#15803d" : "#b91c1c";
        context.fillRect(x, Math.max(0, y - 30), labelWidth, 28);
        context.fillStyle = "#ffffff";
        context.fillText(label, x + 7, Math.max(20, y - 10));
    });
}

async function startAttendanceCamera() {
    const video = document.getElementById("video");
    if (!video) return;
    try {
        stopAttendance();
        stream = await navigator.mediaDevices.getUserMedia({ video: true });
        video.srcObject = stream;
        await video.play();
        cameraRunning = true;
        recognitionHistory = new Map();
        markedThisSession = new Set();
        document.getElementById("status").innerText = "Camera started";
    } catch (error) {
        console.error(error);
        document.getElementById("status").innerText = "Camera permission was denied";
    }
}

async function recognizeAttendanceFrame() {
    const video = document.getElementById("video");
    if (!video || !cameraRunning || !video.videoWidth || recognitionRequestInFlight) return;
    recognitionRequestInFlight = true;
    const image = captureFrame(video);
    try {
        const response = await fetch("/recognize", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image })
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Recognition failed");

        const faces = data.faces || [];
        drawRecognitionBoxes(faces, video);
        if (faces.length === 0) {
            recognitionHistory.clear();
            document.getElementById("status").innerText = "No faces detected";
            return;
        }

        const visibleIds = new Set();
        faces.filter(face => face.id).forEach(face => {
            visibleIds.add(face.id);
            recognitionHistory.set(face.id, (recognitionHistory.get(face.id) || 0) + 1);
        });
        [...recognitionHistory.keys()].forEach(id => {
            if (!visibleIds.has(id)) recognitionHistory.delete(id);
        });

        const readyIds = [...recognitionHistory.entries()]
            .filter(([, count]) => count >= REQUIRED_STABLE_PREDICTIONS)
            .map(([id]) => id)
            .filter(id => !markedThisSession.has(id));

        const knownFaces = faces.filter(face => face.id);
        if (readyIds.length > 0) {
            const attendanceResponse = await fetch("/attendance", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image })
            });
            const attendance = await attendanceResponse.json();
            if (!attendanceResponse.ok) throw new Error(attendance.message || "Unable to mark attendance");
            (attendance.attendance || []).forEach(face => markedThisSession.add(face.id));
            const names = (attendance.attendance || []).map(face => face.name).join(", ");
            document.getElementById("status").innerText = names
                ? `Attendance checked: ${names}`
                : "Hold the camera steady";
        } else if (knownFaces.length > 0) {
            const names = knownFaces.map(face => face.name).join(", ");
            document.getElementById("status").innerText = `Confirming: ${names}`;
        } else {
            document.getElementById("status").innerText = "Unknown face detected";
        }
    } catch (error) {
        console.error(error);
        document.getElementById("status").innerText = error.message || "Recognition error";
    } finally {
        recognitionRequestInFlight = false;
    }
}

function startAutoAttendance() {
    if (!cameraRunning) {
        document.getElementById("status").innerText = "Start the camera first";
        return;
    }
    if (autoInterval) return;
    autoInterval = setInterval(() => void recognizeAttendanceFrame(), 1000);
    void recognizeAttendanceFrame();
    document.getElementById("status").innerText = "Scanning all visible faces...";
}

function stopAttendance() {
    if (autoInterval) clearInterval(autoInterval);
    autoInterval = null;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null;
    cameraRunning = false;
    recognitionHistory.clear();
    const overlay = document.getElementById("recognition-overlay");
    if (overlay) overlay.getContext("2d").clearRect(0, 0, overlay.width, overlay.height);
}

function showRegister() {
    stopAttendance();
    stopWallpaper();
    if (typeof stopDashboardVideo === 'function') stopDashboardVideo();
    document.getElementById("app").innerHTML = `
        <div class="topbar">
            <div><h2>Automatic Batch Registration</h2><p class="subtitle">Add students, then enroll one person at a time</p></div>
            <button class="btn outline" onclick="loadDashboard()">Back</button>
        </div>
        <div class="container registration-layout">
            <div class="card queue-card">
                <h3>Student Queue</h3>
                <div class="registration-fields">
                    <input type="text" id="studentId" placeholder="Student ID">
                    <input type="text" id="studentName" placeholder="Student name">
                </div>
                <button class="btn primary full-btn" onclick="addStudentToQueue()">Add Student to Batch</button>
                <div id="queue-list" class="queue-list"><p class="empty-queue">No students queued</p></div>
            </div>
            <div class="card enrollment-card">
                <h3 id="enrollment-title">Ready to enroll</h3>
                <div class="camera-box enrollment-camera-box"><video id="enrollment-video" autoplay muted playsinline></video></div>
                <div class="pose-progress" id="pose-progress">Front 0/8 · Left 0/6 · Right 0/6</div>
                <div class="action-row">
                    <button class="btn primary" onclick="startBatchEnrollment()">Start Batch</button>
                    <button class="btn success" id="next-student" onclick="continueBatchEnrollment()" disabled>Next Student</button>
                    <button class="btn danger" onclick="stopEnrollmentCamera()">Stop</button>
                </div>
                <p id="registration-status" class="registration-status">Add students to the queue, then start the batch.</p>
            </div>
        </div>`;
}

function addStudentToQueue() {
    const idInput = document.getElementById("studentId");
    const nameInput = document.getElementById("studentName");
    const id = idInput.value.trim();
    const name = nameInput.value.trim();
    if (!/^[A-Za-z0-9_-]{1,50}$/.test(id) || !name) {
        document.getElementById("registration-status").innerText = "Enter a valid ID and name";
        return;
    }
    registrationQueue.push({ id, name });
    idInput.value = "";
    nameInput.value = "";
    renderRegistrationQueue();
}

function renderRegistrationQueue() {
    const list = document.getElementById("queue-list");
    if (!list) return;
    list.innerHTML = "";
    if (registrationQueue.length === 0) {
        list.innerHTML = '<p class="empty-queue">No students queued</p>';
        return;
    }
    registrationQueue.forEach((student, index) => {
        const row = document.createElement("div");
        row.className = "queue-row";
        const label = document.createElement("span");
        label.textContent = `${index + 1}. ${student.name} (${student.id})`;
        row.appendChild(label);
        list.appendChild(row);
    });
}

function poseProgressText() {
    return `Front ${poseCounts.front}/8 · Left ${poseCounts.left}/6 · Right ${poseCounts.right}/6`;
}

function requiredPose() {
    return Object.keys(POSE_TARGETS).find(pose => poseCounts[pose] < POSE_TARGETS[pose]);
}

function poseInstruction(pose) {
    if (pose === "left") return "Turn your face slightly to one side";
    if (pose === "right") return "Turn your face slightly to the other side";
    return "Face the camera straight on";
}

async function startBatchEnrollment() {
    if (registrationQueue.length === 0) {
        document.getElementById("registration-status").innerText = "Add at least one student first";
        return;
    }
    if (!enrollmentStream) {
        try {
            enrollmentStream = await navigator.mediaDevices.getUserMedia({ video: true });
            const video = document.getElementById("enrollment-video");
            video.srcObject = enrollmentStream;
            await video.play();
        } catch (error) {
            document.getElementById("registration-status").innerText = "Camera permission was denied";
            return;
        }
    }
    activeEnrollmentIndex = 0;
    beginCurrentStudentEnrollment();
}

function beginCurrentStudentEnrollment() {
    if (activeEnrollmentIndex >= registrationQueue.length) {
        document.getElementById("registration-status").innerText = "Batch registration complete";
        document.getElementById("next-student").disabled = true;
        return;
    }
    enrollmentSamples = [];
    poseCounts = { front: 0, left: 0, right: 0 };
    const student = registrationQueue[activeEnrollmentIndex];
    document.getElementById("enrollment-title").innerText = `Enrolling: ${student.name}`;
    document.getElementById("pose-progress").innerText = poseProgressText();
    document.getElementById("next-student").disabled = true;
    document.getElementById("registration-status").innerText = poseInstruction(requiredPose());
    if (enrollmentTimer) clearInterval(enrollmentTimer);
    enrollmentTimer = setInterval(() => void captureEnrollmentSample(), 700);
}

async function captureEnrollmentSample() {
    const video = document.getElementById("enrollment-video");
    if (!video || !video.videoWidth || enrollmentRequestInFlight || !requiredPose()) return;
    enrollmentRequestInFlight = true;
    const image = captureFrame(video);
    try {
        const response = await fetch("/register/check", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ image })
        });
        const check = await response.json();
        if (!check.valid) {
            document.getElementById("registration-status").innerText = check.guidance;
            return;
        }
        const expectedPose = requiredPose();
        if (check.pose !== expectedPose) {
            document.getElementById("registration-status").innerText = expectedPose === "front"
                ? poseInstruction(expectedPose)
                : check.pose === "front"
                    ? "Turn your face slightly to one side"
                    : "Turn your face to the opposite side";
            return;
        }
        enrollmentSamples.push(image);
        poseCounts[check.pose] += 1;
        document.getElementById("pose-progress").innerText = poseProgressText();
        const nextPose = requiredPose();
        document.getElementById("registration-status").innerText = nextPose
            ? poseInstruction(nextPose)
            : "All pose samples captured. Saving registration...";
        if (!nextPose) await submitCurrentEnrollment();
    } catch (error) {
        console.error(error);
        document.getElementById("registration-status").innerText = "Unable to analyze the camera frame";
    } finally {
        enrollmentRequestInFlight = false;
    }
}

async function submitCurrentEnrollment() {
    if (enrollmentTimer) clearInterval(enrollmentTimer);
    enrollmentTimer = null;
    const student = registrationQueue[activeEnrollmentIndex];
    try {
        const response = await fetch("/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: student.id, name: student.name, images: enrollmentSamples })
        });
        const result = await response.json();
        document.getElementById("registration-status").innerText = result.message || "Registration finished";
    } catch (error) {
        document.getElementById("registration-status").innerText = error.message || "Registration failed";
    }
    activeEnrollmentIndex += 1;
    const nextButton = document.getElementById("next-student");
    nextButton.disabled = activeEnrollmentIndex >= registrationQueue.length;
    if (!nextButton.disabled) nextButton.innerText = "Next Student";
}

function continueBatchEnrollment() {
    beginCurrentStudentEnrollment();
}

function stopEnrollmentCamera() {
    if (enrollmentTimer) clearInterval(enrollmentTimer);
    enrollmentTimer = null;
    if (enrollmentStream) enrollmentStream.getTracks().forEach(track => track.stop());
    enrollmentStream = null;
    enrollmentSamples = [];
}

// Dashboard background video controls
window.startDashboardVideo = function startDashboardVideo() {
    const SRC = 'https://media.wallpaperengine.space/fallback/live-capture/v1/dark-night-street-lamps.mp4';
    if (document.getElementById('dashboard-bg-video')) return;
    // ensure any login video is removed
    if (typeof stopLoginVideo === 'function') stopLoginVideo();
    const v = document.createElement('video');
    v.id = 'dashboard-bg-video';
    v.src = SRC;
    v.autoplay = true;
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('aria-hidden', 'true');
    v.style.zIndex = '-3';
    v.style.pointerEvents = 'none';
    v.classList.add('bg-hidden');
    document.body.appendChild(v);
    // overlay
    let ov = document.getElementById('dashboard-bg-overlay');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'dashboard-bg-overlay';
        document.body.appendChild(ov);
    }
    // trigger fade-in
    requestAnimationFrame(() => {
        v.classList.add('bg-visible');
        ov.classList.add('bg-visible');
        document.body.classList.add('bg-dashboard-active');
    });
    const playP = v.play();
    if (playP && playP.catch) playP.catch(() => {});
};

window.stopDashboardVideo = function stopDashboardVideo() {
    const v = document.getElementById('dashboard-bg-video');
    const ov = document.getElementById('dashboard-bg-overlay');
    if (!v && !ov) return;
    if (v) v.classList.remove('bg-visible');
    if (ov) ov.classList.remove('bg-visible');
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
        document.body.classList.remove('bg-dashboard-active');
    }, delay);
};

function showAttendance() {
    stopAttendance();
    stopWallpaper();
    if (typeof stopDashboardVideo === 'function') stopDashboardVideo();
    document.getElementById("app").innerHTML = `
        <div class="topbar"><h2>Attendance Records</h2><button class="btn outline" onclick="loadDashboard()">Back</button></div>
        <div class="container"><div class="card table-card"><table>
            <thead><tr><th>#</th><th>Student ID</th><th>Name</th><th>Date</th><th>Time</th><th>Status</th></tr></thead>
            <tbody id="attendance-body"><tr><td colspan="6" class="empty-table">Loading attendance records...</td></tr></tbody>
        </table></div></div>`;
    fetch("/attendance-data")
        .then(response => response.json())
        .then(records => {
            const body = document.getElementById("attendance-body");
            body.innerHTML = "";
            if (records.length === 0) {
                body.innerHTML = '<tr><td colspan="6" class="empty-table">No attendance records found</td></tr>';
                return;
            }
            records.reverse().forEach((record, index) => {
                const row = body.insertRow();
                [index + 1, record.student_id, record.name, record.date, record.time].forEach(value => {
                    const cell = row.insertCell();
                    cell.textContent = value;
                });
                const statusCell = row.insertCell();
                const status = document.createElement("span");
                status.className = "attendance-status";
                status.textContent = "Marked";
                statusCell.appendChild(status);
            });
        })
        .catch(() => { document.getElementById("attendance-body").innerHTML = '<tr><td colspan="6" class="empty-table">Unable to load attendance records</td></tr>'; });
}
