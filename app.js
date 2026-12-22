let currentUser = "";
let currentPass = "";
let attendanceState = {};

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

  listDiv.innerHTML = "";
  attendanceState = {};

  students.forEach((student, index) => {
    attendanceState[student] = true;
    const row = document.createElement("div");
    row.className = "student-row";

    const nameSpan = document.createElement("span");
    nameSpan.className = "student-name";
    nameSpan.textContent = `${index + 1}. ${student}`;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "toggle-btn present";
    btn.textContent = "✅ Keldi";
    btn.onclick = function () {
      toggleStatus(student, btn);
    };

    row.appendChild(nameSpan);
    row.appendChild(btn);
    listDiv.appendChild(row);
  });

  updateStats();
}

function toggleStatus(student, btn) {
  attendanceState[student] = !attendanceState[student];
  if (attendanceState[student]) {
    btn.textContent = "✅ Keldi";
    btn.className = "toggle-btn present";
  } else {
    btn.textContent = "❌ Kelmadi";
    btn.className = "toggle-btn absent";
  }
  updateStats();
}

function updateStats() {
  let presentCount = 0;
  let absentCount = 0;
  for (let student in attendanceState) {
    if (attendanceState[student]) presentCount++;
    else absentCount++;
  }
  document.getElementById("stat-present").textContent = `✅ Keldi: ${presentCount}`;
  document.getElementById("stat-absent").textContent = `❌ Kelmadi: ${absentCount}`;
}

function sendReport() {
  const sendBtn = document.getElementById("send-btn");
  const selectedClass = document.getElementById("class-select").value;
  const note = document.getElementById("note").value.trim();

  let presentCount = 0;
  let absentList = [];

  for (let student in attendanceState) {
    if (attendanceState[student]) presentCount++;
    else absentList.push(student);
  }

  sendBtn.disabled = true;
  sendBtn.textContent = "Yuborilmoqda...";

  fetch("/api/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "report",
      user: currentUser,
      pass: currentPass,
      selectedClass,
      presentCount,
      absentList,
      note
    })
  })
    .then(res => res.json())
    .then(data => {
      if (data.ok) {
        alert("✅ Davomat hisoboti direktorga muvaffaqiyatli yuborildi!");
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
      sendBtn.textContent = "📤 Direktorga Telegramdan yuborish";
    });
}
