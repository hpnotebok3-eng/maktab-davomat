let currentUser = "";
let currentPass = "";
let attendanceState = {}; // "present" | "late" | "absent"

// Tugma bosilganda yumshoq ovoz chiqarish
function playClickSound(freq = 520) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch (e) {}
}

// Tungi rejim
function toggleTheme() {
  playClickSound(650);
  document.body.classList.toggle("dark");
  const btn = document.getElementById("theme-toggle");
  btn.textContent = document.body.classList.contains("dark") ? "☀️" : "🌙";
}

window.onload = function () {
  const select = document.getElementById("class-select");
  if (!select) return;
  select.innerHTML = "";
  for (let className in CLASSES) {
    let option = document.createElement("option");
    option.value = className;
    option.textContent = className + " sinf";
    select.appendChild(option);
  }
  renderStudents();
};

function login() {
  const user = document.getElementById("username").value.trim();
  const pass = document.getElementById("password").value.trim();
  const errorEl = document.getElementById("login-error");
  const loginBtn = document.getElementById("login-btn");

  if (!user || !pass) {
    errorEl.textContent = "❌ Login va parolni kiriting!";
    return;
  }

  playClickSound(600);
  loginBtn.disabled = true;
  loginBtn.textContent = "Tekshirilmoqda...";

  fetch("/api/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "login", user, pass })
  })
    .then(res => res.json())
    .then(data => {
      if (data.ok) {
        currentUser = user;
        currentPass = pass;
        errorEl.textContent = "";
        document.getElementById("login-screen").classList.add("hidden");
        document.getElementById("attendance-screen").classList.remove("hidden");
      } else {
        errorEl.textContent = "❌ Login yoki parol noto‘g‘ri!";
      }
    })
    .catch(() => {
      errorEl.textContent = "❌ Server bilan aloqa yo‘q!";
    })
    .finally(() => {
      loginBtn.disabled = false;
      loginBtn.textContent = "Kirish";
    });
}

function logout() {
  playClickSound(400);
  currentUser = "";
  currentPass = "";
  document.getElementById("password").value = "";
  document.getElementById("attendance-screen").classList.add("hidden");
  document.getElementById("login-screen").classList.remove("hidden");
}

function renderStudents() {
  const selectedClass = document.getElementById("class-select").value;
  const students = CLASSES[selectedClass] || [];
  const listDiv = document.getElementById("student-list");
  document.getElementById("search-input").value = "";

  listDiv.innerHTML = "";
  attendanceState = {};

  students.forEach((student, index) => {
    attendanceState[student] = "present";
    const row = document.createElement("div");
    row.className = "student-row";
    row.style.animationDelay = `${index * 0.03}s`;

    const nameSpan = document.createElement("span");
    nameSpan.className = "student-name";
    nameSpan.textContent = `${index + 1}. ${student}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toggle-btn present";
    btn.textContent = "✅ Keldi";
    btn.onclick = function () {
      cycleStatus(student, btn);
    };

    row.appendChild(nameSpan);
    row.appendChild(btn);
    listDiv.appendChild(row);
  });

  updateStats();
}

// 3 ta holat bo'yicha aylantirish: Keldi -> Kechikdi -> Kelmadi
function cycleStatus(student, btn) {
  btn.classList.add("flip");
  setTimeout(() => btn.classList.remove("flip"), 200);

  if (attendanceState[student] === "present") {
    attendanceState[student] = "late";
    btn.textContent = "⏰ Kechikdi";
    btn.className = "toggle-btn late";
    playClickSound(480);
  } else if (attendanceState[student] === "late") {
    attendanceState[student] = "absent";
    btn.textContent = "❌ Kelmadi";
    btn.className = "toggle-btn absent";
    playClickSound(340);
  } else {
    attendanceState[student] = "present";
    btn.textContent = "✅ Keldi";
    btn.className = "toggle-btn present";
    playClickSound(620);
  }
  updateStats();
}

// Jonli qidiruv
function filterStudents() {
  const query = document.getElementById("search-input").value.toLowerCase();
  const rows = document.querySelectorAll(".student-row");
  rows.forEach(row => {
    const name = row.querySelector(".student-name").textContent.toLowerCase();
    row.style.display = name.includes(query) ? "flex" : "none";
  });
}

// Statistika va foiz chizig'ini yangilash
function updateStats() {
  let present = 0, late = 0, absent = 0;
  for (let s in attendanceState) {
    if (attendanceState[s] === "present") present++;
    else if (attendanceState[s] === "late") late++;
    else absent++;
  }
  const total = present + late + absent;
  const percent = total > 0 ? Math.round(((present + late) / total) * 100) : 100;

  document.getElementById("stat-present").textContent = `✅ ${present}`;
  document.getElementById("stat-late").textContent = `⏰ ${late}`;
  document.getElementById("stat-absent").textContent = `❌ ${absent}`;
  document.getElementById("percent-text").textContent = `Davomat: ${percent}%`;
  document.getElementById("total-text").textContent = `Jami: ${total}`;
  document.getElementById("progress-fill").style.width = `${percent}%`;
}

function sendReport() {
  const sendBtn = document.getElementById("send-btn");
  const selectedClass = document.getElementById("class-select").value;
  const note = document.getElementById("note").value.trim();

  let presentCount = 0;
  let lateList = [];
  let absentList = [];

  for (let s in attendanceState) {
    if (attendanceState[s] === "present") presentCount++;
    else if (attendanceState[s] === "late") lateList.push(s);
    else absentList.push(s);
  }

  playClickSound(700);
  sendBtn.disabled = true;
  sendBtn.classList.add("sending");

  fetch("/api/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "report",
      user: currentUser,
      pass: currentPass,
      selectedClass,
      presentCount,
      lateList,
      absentList,
      note
    })
  })
    .then(res => res.json())
    .then(data => {
      if (data.ok) {
        if (typeof confetti === "function") {
          confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });
        }
        alert("✅ Davomat hisoboti direktorga yuborildi!");
        document.getElementById("note").value = "";
      } else {
        alert("❌ Xatolik: " + (data.error || "Yuborilmadi"));
      }
    })
    .catch(() => {
      alert("❌ Tarmoq xatosi yuz berdi!");
    })
    .finally(() => {
      sendBtn.disabled = false;
      sendBtn.classList.remove("sending");
    });
}
