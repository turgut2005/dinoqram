import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, push, onChildAdded } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "",
  databaseURL: ""
};

let db = null;
if (firebaseConfig.apiKey && firebaseConfig.databaseURL) {
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
}

const OWNER_DINOGRAM_USERNAME = "turgut2005";
const STORAGE_KEY = "dinoqram_bw_phone_v1";

const DINO_FACTS = [
  "T-Rex-in dişləmə gücü müasir yırtıcılardan dəfələrlə çox olub.",
  "Bəzi dinozavr növlərində lələk quruluşları aşkar edilib.",
  "Steqozavrın bədəni böyük olsa da, beyni çox kiçik idi.",
  "Velociraptor sürətli ovçu idi və ölçüsü kiçik idi.",
  "Argentinozavr ən ağır quru dinozavrlarından biridir."
];

const EMOJI_LIST = [
  "😀", "😂", "😍", "🤩", "😎", "🥳", "👍", "👏",
  "🙏", "🔥", "❤️", "🖤", "🤍", "⚡", "🎉", "📍",
  "🎲", "🪙", "🦖", "🏆"
];

const defaultRooms = [
  { id: "general", title: "Ümumi Çat", kind: "chat", owner: null, preview: "Dinoqram əsas söhbət otağı", time: "Aktiv" },
  { id: "games", title: "Oyun Mərkəzi", kind: "group", owner: null, preview: "/zar, /qepik, /tap, /rulet, /riyaziyyat", time: "Oyun" },
  { id: "secret", title: "Gizli Otaq", kind: "chat", owner: null, preview: "10 saniyəlik özünü məhvedən mesajlar", time: "10s" }
];

const state = {
  theme: "black", // "black" | "white"
  registeredUsers: [
    {
      phone: "+994000000000",
      username: OWNER_DINOGRAM_USERNAME,
      password: "",
      plan: "ultra5",
      banned: false,
      isAdmin: true
    }
  ],
  pendingOtp: null, // { phone, code, expiresAt }
  user: null,
  plan: "free",
  mood: "Onlayn",
  activeFilter: "all",
  isSelfDestruct: false,
  activeRoomId: "general",
  loadedListeners: {},
  replyingTo: null,
  gameScore: 0,
  secretNumber: Math.floor(Math.random() * 10) + 1,
  mathChallenge: null,
  rooms: [...defaultRooms],
  messages: {
    general: [],
    games: [],
    secret: []
  },
  statuses: []
};

function saveLocal() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      theme: state.theme,
      registeredUsers: state.registeredUsers,
      gameScore: state.gameScore,
      rooms: state.rooms,
      messages: state.messages,
      statuses: state.statuses
    }));
  } catch {
    // ignore storage errors
  }
}

function loadLocal() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const d = JSON.parse(raw);
    if (d.theme === "black" || d.theme === "white") state.theme = d.theme;
    if (Array.isArray(d.registeredUsers) && d.registeredUsers.length) state.registeredUsers = d.registeredUsers;
    if (typeof d.gameScore === "number") state.gameScore = d.gameScore;
    if (Array.isArray(d.rooms) && d.rooms.length) state.rooms = d.rooms;
    if (d.messages && typeof d.messages === "object") state.messages = { general: [], games: [], secret: [], ...d.messages };
    if (Array.isArray(d.statuses)) state.statuses = d.statuses;
  } catch {
    // ignore corrupt storage
  }
}

// QARA / AĞ MÖVZU
function applyTheme(mode) {
  state.theme = mode === "white" ? "white" : "black";
  document.body.classList.remove("theme-black", "theme-white");
  document.body.classList.add(state.theme === "white" ? "theme-white" : "theme-black");
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", state.theme === "white" ? "#ffffff" : "#000000");
  saveLocal();
}

document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
  applyTheme(state.theme === "black" ? "white" : "black");
});

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function normalizePhone(raw) {
  return String(raw || "").replace(/[^\d+]/g, "").trim();
}

function isValidPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  return /^\+?\d{8,15}$/.test(phone) && digits.length >= 8 && digits.length <= 15;
}

function getBadgeHtml(badgeType) {
  const starPath = "M10.8 1.2l1.9 2.1 2.8-.4.6 2.8 2.4 1.5-1.1 2.6 1.1 2.6-2.4 1.5-.6 2.8-2.8-.4-1.9 2.1-2.5-1.4-2.5 1.4-1.9-2.1-2.8.4-.6-2.8-2.4-1.5 1.1-2.6-1.1-2.6 2.4-1.5.6-2.8 2.8.4 1.9-2.1 2.5 1.4 2.5-1.4z";
  const checkPath = "M6.6 12.2l-2.7-2.7-1.4 1.4 4.1 4.1 8.2-8.2-1.4-1.4z";

  if (badgeType === "pro2") {
    return `
      <span class="tg-verify-badge tg-badge-pro2" title="Aylıq $2 Xamilyon Abunəlik">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="gradPro2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e879f9" />
              <stop offset="50%" stop-color="#c026d3" />
              <stop offset="100%" stop-color="#22d3ee" />
            </linearGradient>
          </defs>
          <path d="${starPath}" fill="url(#gradPro2)" />
          <path d="${checkPath}" fill="#ffffff" />
        </svg>
      </span>
    `;
  }

  if (badgeType === "ultra5") {
    return `
      <span class="tg-verify-badge tg-badge-ultra5" title="Aylıq $5 Mavi Xamilyon Abunəlik">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <defs>
            <linearGradient id="gradUltra5" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#38bdf8" />
              <stop offset="52%" stop-color="#6366f1" />
              <stop offset="100%" stop-color="#a855f7" />
            </linearGradient>
          </defs>
          <path d="${starPath}" fill="url(#gradUltra5)" />
          <path d="${checkPath}" fill="#ffffff" />
        </svg>
      </span>
    `;
  }

  return "";
}

// MOBİL KEÇİD
const sidebar = document.getElementById("sidebar");
const chatMain = document.getElementById("chat-main");

function showMobileChat() {
  sidebar?.classList.add("mobile-hidden");
  chatMain?.classList.remove("mobile-hidden");
}

function showMobileList() {
  chatMain?.classList.add("mobile-hidden");
  sidebar?.classList.remove("mobile-hidden");
}

document.getElementById("mobile-back-btn")?.addEventListener("click", showMobileList);

// HESAB VƏ GİRİŞ
function enterMessenger(account) {
  if (account.banned) {
    alert("Bu hesab admin tərəfindən bloklanıb.");
    return;
  }
  state.user = account;
  state.plan = account.plan || "free";

  document.getElementById("my-avatar").textContent = account.username.slice(0, 2).toUpperCase();
  document.getElementById("my-username-label").textContent = "@" + account.username;
  document.getElementById("my-mood-label").textContent = state.mood;

  const adminBtn = document.getElementById("open-admin-btn");
  if (adminBtn) {
    adminBtn.classList.toggle("hidden", !(account.isAdmin || account.username === OWNER_DINOGRAM_USERNAME));
  }

  loadRoomMessages(state.activeRoomId);
  renderAll();
}

function autoGuestLogin() {
  const num = Math.floor(1000 + Math.random() * 9000);
  enterMessenger({
    phone: "",
    username: `qonaq_${num}`,
    password: "",
    plan: "free",
    banned: false,
    isAdmin: false
  });
}

// HESAB MODALI (YALNIZ TELEFON NÖMRƏSİ İLƏ QEYDİYYAT + DOĞRULAMA KODU İLƏ PAROL BƏRPASI)
const authModal = document.getElementById("auth-modal");
const tabLoginBtn = document.getElementById("tab-login-btn");
const tabRegBtn = document.getElementById("tab-reg-btn");
const modalLoginBox = document.getElementById("modal-login-box");
const modalRegBox = document.getElementById("modal-reg-box");
const modalForgotBox = document.getElementById("modal-forgot-box");

function showAuthSection(section) {
  modalLoginBox?.classList.toggle("hidden", section !== "login");
  modalRegBox?.classList.toggle("hidden", section !== "register");
  modalForgotBox?.classList.toggle("hidden", section !== "forgot");

  tabLoginBtn?.classList.toggle("active", section === "login");
  tabRegBtn?.classList.toggle("active", section === "register");
}

function openAuthModal() {
  showAuthSection("login");
  authModal?.classList.remove("hidden");
}

document.getElementById("menu-account-btn")?.addEventListener("click", openAuthModal);
document.getElementById("profile-chip")?.addEventListener("click", openAuthModal);
document.getElementById("close-auth-modal-btn")?.addEventListener("click", () => authModal?.classList.add("hidden"));

tabLoginBtn?.addEventListener("click", () => showAuthSection("login"));
tabRegBtn?.addEventListener("click", () => showAuthSection("register"));
document.getElementById("open-forgot-btn")?.addEventListener("click", () => {
  const curId = document.getElementById("login-identifier")?.value.trim() || "";
  if (isValidPhone(normalizePhone(curId))) {
    document.getElementById("reset-phone").value = normalizePhone(curId);
  }
  document.getElementById("reset-error")?.classList.add("hidden");
  document.getElementById("otp-delivery-notice")?.classList.add("hidden");
  showAuthSection("forgot");
});
document.getElementById("back-to-login-btn")?.addEventListener("click", () => showAuthSection("login"));

function validatePhoneRegistration(rawPhone, rawUsername, rawPassword) {
  const phone = normalizePhone(rawPhone);
  const username = rawUsername.trim();
  const password = rawPassword.trim();

  if (!isValidPhone(phone)) {
    return { ok: false, error: "Düzgün telefon nömrəsi daxil edin (məsələn: +994501234567)." };
  }
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(username)) {
    return { ok: false, error: "İstifadəçi adı 3–20 simvol və kiçik hərf (a-z) ilə başlamalıdır (a-z, 0-9, _)." };
  }
  if (password.length < 6) {
    return { ok: false, error: "Parol ən azı 6 simvol olmalıdır." };
  }
  if (state.registeredUsers.some(u => u.phone === phone)) {
    return { ok: false, error: "Bu telefon nömrəsi ilə artıq hesab var." };
  }
  if (state.registeredUsers.some(u => u.username === username)) {
    return { ok: false, error: "Bu istifadəçi adı artıq mövcuddur." };
  }
  return { ok: true, phone, username, password };
}

const regError = document.getElementById("reg-error");
document.getElementById("register-submit-btn")?.addEventListener("click", () => {
  const check = validatePhoneRegistration(
    document.getElementById("reg-phone").value,
    document.getElementById("reg-username").value,
    document.getElementById("reg-password").value
  );
  if (!check.ok) {
    regError.textContent = check.error;
    regError.classList.remove("hidden");
    return;
  }
  regError.classList.add("hidden");

  const acc = {
    phone: check.phone,
    username: check.username,
    password: check.password,
    plan: "free",
    banned: false,
    isAdmin: check.username === OWNER_DINOGRAM_USERNAME
  };
  state.registeredUsers.push(acc);
  saveLocal();
  authModal?.classList.add("hidden");
  enterMessenger(acc);
});

const loginError = document.getElementById("login-error");
document.getElementById("login-submit-btn")?.addEventListener("click", () => {
  const rawId = document.getElementById("login-identifier").value.trim().toLowerCase().replace(/^@/, "");
  const normPhone = normalizePhone(rawId);
  const passVal = document.getElementById("login-password").value.trim();

  if (rawId === OWNER_DINOGRAM_USERNAME) {
    let ownerAcc = state.registeredUsers.find(u => u.username === OWNER_DINOGRAM_USERNAME);
    if (!ownerAcc) {
      ownerAcc = {
        phone: "+994000000000",
        username: OWNER_DINOGRAM_USERNAME,
        password: passVal,
        plan: "ultra5",
        banned: false,
        isAdmin: true
      };
      state.registeredUsers.push(ownerAcc);
    } else if (ownerAcc.password && passVal && ownerAcc.password !== passVal) {
      loginError.textContent = "Parol yanlışdır.";
      loginError.classList.remove("hidden");
      return;
    } else if (!ownerAcc.password && passVal) {
      ownerAcc.password = passVal;
    }
    ownerAcc.isAdmin = true;
    saveLocal();
    loginError.classList.add("hidden");
    authModal?.classList.add("hidden");
    enterMessenger(ownerAcc);
    return;
  }

  const found = state.registeredUsers.find(u =>
    ((u.phone && normalizePhone(u.phone) === normPhone) || u.username === rawId) &&
    u.password === passVal
  );
  if (!found) {
    loginError.textContent = "Telefon nömrəsi / istifadəçi adı və ya parol yanlışdır.";
    loginError.classList.remove("hidden");
    return;
  }
  loginError.classList.add("hidden");
  authModal?.classList.add("hidden");
  enterMessenger(found);
});

// NÖMRƏYƏ DOĞRULAMA KODU İLƏ PAROL BƏRPASI
const resetError = document.getElementById("reset-error");
const otpNotice = document.getElementById("otp-delivery-notice");

document.getElementById("send-otp-btn")?.addEventListener("click", () => {
  const phone = normalizePhone(document.getElementById("reset-phone").value);
  if (!isValidPhone(phone)) {
    resetError.textContent = "Əvvəlcə düzgün telefon nömrəsi yazın.";
    resetError.classList.remove("hidden");
    return;
  }
  const targetUser = state.registeredUsers.find(u => normalizePhone(u.phone) === phone);
  if (!targetUser) {
    resetError.textContent = "Bu telefon nömrəsi ilə qeydiyyatlı hesab tapılmadı.";
    resetError.classList.remove("hidden");
    return;
  }
  resetError.classList.add("hidden");
  const code = String(Math.floor(100000 + Math.random() * 900000));
  state.pendingOtp = {
    phone,
    code,
    expiresAt: Date.now() + 5 * 60 * 1000
  };
  otpNotice.innerHTML = `<strong>${escapeHtml(phone)}</strong> nömrəsinə doğrulama kodu göndərildi: <strong>${code}</strong> (5 dəqiqə etibarlıdır).`;
  otpNotice.classList.remove("hidden");
});

document.getElementById("confirm-reset-btn")?.addEventListener("click", () => {
  const phone = normalizePhone(document.getElementById("reset-phone").value);
  const code = document.getElementById("reset-otp-input").value.trim();
  const newPass = document.getElementById("reset-new-password").value.trim();

  if (!state.pendingOtp || Date.now() > state.pendingOtp.expiresAt) {
    resetError.textContent = "Doğrulama kodunun vaxtı bitib və ya göndərilməyib. Yenidən kod göndərin.";
    resetError.classList.remove("hidden");
    return;
  }
  if (state.pendingOtp.phone !== phone || state.pendingOtp.code !== code) {
    resetError.textContent = "Doğrulama kodu və ya telefon nömrəsi uyğun gəlmir.";
    resetError.classList.remove("hidden");
    return;
  }
  if (newPass.length < 6) {
    resetError.textContent = "Yeni parol ən azı 6 simvol olmalıdır.";
    resetError.classList.remove("hidden");
    return;
  }

  const targetUser = state.registeredUsers.find(u => normalizePhone(u.phone) === phone);
  if (!targetUser) {
    resetError.textContent = "Hesab tapılmadı.";
    resetError.classList.remove("hidden");
    return;
  }

  targetUser.password = newPass;
  state.pendingOtp = null;
  resetError.classList.add("hidden");
  saveLocal();

  document.getElementById("reset-otp-input").value = "";
  document.getElementById("reset-new-password").value = "";
  otpNotice.classList.add("hidden");
  showAuthSection("login");
  document.getElementById("login-identifier").value = phone;
  document.getElementById("login-password").value = "";
  alert("Parol uğurla yeniləndi. İndi yeni parolla daxil ola bilərsiniz.");
});

// OYUN MÜHƏRRİKİ
function processGameCommand(rawText) {
  const lower = rawText.toLowerCase().trim();

  if (state.mathChallenge && /^\d+$/.test(lower)) {
    const ans = Number(lower);
    if (ans === state.mathChallenge.answer) {
      state.gameScore += 20;
      const expr = state.mathChallenge.expr;
      state.mathChallenge = null;
      saveLocal();
      return `🧮 Düzgündür! (${expr} = ${ans}) → +20 xal | Cəmi: ${state.gameScore}`;
    }
  }

  if (lower === "/zar") {
    const dice = Math.floor(Math.random() * 6) + 1;
    state.gameScore += dice;
    saveLocal();
    return `🎲 Zər: ${dice} | Xal: ${state.gameScore}`;
  }

  if (lower === "/qepik") {
    return `🪙 Qəpik: ${Math.random() > 0.5 ? "Yazı" : "Tura"}`;
  }

  if (lower === "/sual") {
    return `🦖 Dino-Fakt: ${DINO_FACTS[Math.floor(Math.random() * DINO_FACTS.length)]}`;
  }

  if (lower === "/riyaziyyat") {
    const a = Math.floor(Math.random() * 25) + 5;
    const b = Math.floor(Math.random() * 25) + 5;
    state.mathChallenge = { expr: `${a} + ${b}`, answer: a + b };
    return `🧮 Misal: ${a} + ${b} = ? (Cavabı rəqəmlə yazın, +20 xal)`;
  }

  if (lower === "/rulet") {
    const prizes = [
      { label: "🏆 Cekpot (+50)", pts: 50 },
      { label: "💎 Almaz (+25)", pts: 25 },
      { label: "🦖 Dino (+10)", pts: 10 },
      { label: "🍀 Şans (+5)", pts: 5 },
      { label: "💨 Boş (0)", pts: 0 }
    ];
    const win = prizes[Math.floor(Math.random() * prizes.length)];
    state.gameScore += win.pts;
    saveLocal();
    return `🎡 Rulet: ${win.label} | Xal: ${state.gameScore}`;
  }

  if (lower === "/daş" || lower === "/das" || lower === "/kağız" || lower === "/kagiz" || lower === "/qayçı" || lower === "/qayci") {
    const userMove = (lower === "/daş" || lower === "/das") ? "Daş" : (lower === "/kağız" || lower === "/kagiz") ? "Kağız" : "Qayçı";
    const opts = ["Daş", "Kağız", "Qayçı"];
    const botMove = opts[Math.floor(Math.random() * 3)];
    if (userMove === botMove) return `⚔️ ${userMove} vs ${botMove} — Heç-heçə!`;
    const won =
      (userMove === "Daş" && botMove === "Qayçı") ||
      (userMove === "Kağız" && botMove === "Daş") ||
      (userMove === "Qayçı" && botMove === "Kağız");
    if (won) {
      state.gameScore += 15;
      saveLocal();
      return `🏆 ${userMove} vs ${botMove} — Qalib gəldin! (+15 xal | ${state.gameScore})`;
    }
    return `🤖 ${userMove} vs ${botMove} — Bot qalib gəldi!`;
  }

  if (lower.startsWith("/tap")) {
    const guess = Number(lower.split(/\s+/)[1]);
    if (!Number.isInteger(guess) || guess < 1 || guess > 10) {
      return "🎯 1-dən 10-a rəqəm yazın: /tap 7";
    }
    if (guess === state.secretNumber) {
      state.gameScore += 30;
      const found = state.secretNumber;
      state.secretNumber = Math.floor(Math.random() * 10) + 1;
      saveLocal();
      return `🎉 Tapdın! Rəqəm ${found} idi (+30 xal | ${state.gameScore}). Yeni rəqəm tutuldu!`;
    }
    return `❌ ${guess} deyil — ${guess < state.secretNumber ? "daha BÖYÜK" : "daha KİÇİK"} rəqəm yoxla.`;
  }

  return null;
}

// ADMİN PANELİ
const adminModal = document.getElementById("admin-modal");
const adminUserSelect = document.getElementById("admin-user-select");
const adminPlanSelect = document.getElementById("admin-plan-select");
const adminStatusMsg = document.getElementById("admin-status-msg");

function refreshAdminPanel() {
  if (!adminUserSelect) return;
  const cur = adminUserSelect.value;
  adminUserSelect.innerHTML = state.registeredUsers
    .map(u => `<option value="${escapeHtml(u.username)}">@${escapeHtml(u.username)}</option>`)
    .join("");
  if (cur && state.registeredUsers.some(u => u.username === cur)) adminUserSelect.value = cur;
  const selAcc = state.registeredUsers.find(u => u.username === adminUserSelect.value) || state.registeredUsers[0];
  if (selAcc) adminPlanSelect.value = selAcc.plan || "free";

  const listBox = document.getElementById("admin-users-list");
  if (listBox) {
    listBox.innerHTML = state.registeredUsers
      .map(u => `<div class="user-item-pill"><strong>@${escapeHtml(u.username)}</strong> • ${escapeHtml(u.phone || "nömrəsiz")} • ${u.plan}${u.banned ? " • BLOKLU" : ""}</div>`)
      .join("");
  }
}

document.getElementById("open-admin-btn")?.addEventListener("click", () => {
  adminStatusMsg.textContent = "";
  refreshAdminPanel();
  adminModal?.classList.remove("hidden");
});

document.getElementById("close-admin-btn")?.addEventListener("click", () => adminModal?.classList.add("hidden"));

adminUserSelect?.addEventListener("change", () => {
  const acc = state.registeredUsers.find(u => u.username === adminUserSelect.value);
  if (acc) adminPlanSelect.value = acc.plan || "free";
});

document.getElementById("admin-save-plan-btn")?.addEventListener("click", () => {
  const uname = adminUserSelect.value;
  const chosenPlan = adminPlanSelect.value;
  const target = state.registeredUsers.find(u => u.username === uname);
  if (!target) return;
  target.plan = chosenPlan;
  if (state.user && state.user.username === uname) {
    state.plan = chosenPlan;
    state.user.plan = chosenPlan;
  }
  saveLocal();
  adminStatusMsg.textContent = `@${uname} planı yeniləndi.`;
  updateBadges();
  refreshAdminPanel();
});

document.getElementById("admin-toggle-ban-btn")?.addEventListener("click", () => {
  const uname = adminUserSelect.value;
  const target = state.registeredUsers.find(u => u.username === uname);
  if (!target || target.username === OWNER_DINOGRAM_USERNAME) {
    adminStatusMsg.textContent = "Əsas admin bloklana bilməz.";
    return;
  }
  target.banned = !target.banned;
  saveLocal();
  adminStatusMsg.textContent = target.banned ? `@${uname} bloklandı.` : `@${uname} açıldı.`;
  refreshAdminPanel();
});

document.getElementById("admin-broadcast-btn")?.addEventListener("click", () => {
  const inp = document.getElementById("admin-broadcast-input");
  const txt = inp.value.trim();
  if (!txt) return;
  const notice = {
    id: Date.now() + Math.random(),
    author: "@" + OWNER_DINOGRAM_USERNAME,
    badge: "ultra5",
    text: `📢 Elan: ${txt}`,
    time: nowTime(),
    destruct: false,
    out: false,
    reactions: {}
  };
  if (!state.messages["general"]) state.messages["general"] = [];
  state.messages["general"].push(notice);
  if (db) push(ref(db, "rooms/general"), notice);
  saveLocal();
  inp.value = "";
  adminStatusMsg.textContent = "Elan göndərildi.";
  if (state.activeRoomId === "general") renderMessages();
});

// VƏZİYYƏT, REJİMLƏR VƏ LİMİTLƏR
const moodSelect = document.getElementById("mood-select");
moodSelect?.addEventListener("change", () => {
  state.mood = moodSelect.value;
  document.getElementById("my-mood-label").textContent = state.mood;
  document.getElementById("room-subtitle").textContent = `${state.mood.toLowerCase()} • /zar, /qepik, /tap, /rulet, /riyaziyyat`;
});

const timerBtn = document.getElementById("timer-toggle");
timerBtn?.addEventListener("click", () => {
  state.isSelfDestruct = !state.isSelfDestruct;
  timerBtn.classList.toggle("active-mode", state.isSelfDestruct);
});

document.getElementById("clear-room-btn")?.addEventListener("click", () => {
  state.messages[state.activeRoomId] = [];
  saveLocal();
  renderMessages();
});

function getUserCounts() {
  if (!state.user) return { channels: 0, groups: 0, total: 0 };
  const mine = state.rooms.filter(r => r.owner === state.user.username);
  return {
    channels: mine.filter(r => r.kind === "channel").length,
    groups: mine.filter(r => r.kind === "group").length,
    total: mine.length
  };
}

function canCreateRoom(kind) {
  const counts = getUserCounts();
  if (state.plan === "free") return { ok: false, msg: "Kanal/qrup yaratmaq üçün $2 və ya $5 plan seçin." };
  if (state.plan === "pro2" && counts.total >= 2) return { ok: false, msg: "$2 planında maksimum 2 yaratma limiti var." };
  if (state.plan === "ultra5" && kind === "channel" && counts.channels >= 5) return { ok: false, msg: "$5 planında maksimum 5 kanal yaradıla bilər." };
  if (state.plan === "ultra5" && kind === "group" && counts.groups >= 1) return { ok: false, msg: "$5 planında maksimum 1 qrup yaradıla bilər." };
  return { ok: true };
}

function updateBadges() {
  const counts = getUserCounts();
  const limitEl = document.getElementById("limit-info");
  const badgeEl = document.getElementById("my-badge");
  const scoreEl = document.getElementById("sidebar-score");
  if (scoreEl) scoreEl.textContent = `🏆 ${state.gameScore}`;
  if (!limitEl || !badgeEl) return;

  if (state.plan === "free") {
    badgeEl.classList.add("hidden");
    badgeEl.innerHTML = "";
    limitEl.textContent = `Pulsuz • ${state.gameScore} xal`;
  } else if (state.plan === "pro2") {
    badgeEl.classList.remove("hidden");
    badgeEl.innerHTML = getBadgeHtml("pro2");
    limitEl.textContent = `$2 (${counts.total}/2) • ${state.gameScore} xal`;
  } else {
    badgeEl.classList.remove("hidden");
    badgeEl.innerHTML = getBadgeHtml("ultra5");
    limitEl.textContent = `$5 (${counts.channels}/5, ${counts.groups}/1) • ${state.gameScore} xal`;
  }
}

// ABUNƏLİK
const subModal = document.getElementById("sub-modal");
const redirectNotice = document.getElementById("redirect-notice");

document.getElementById("open-sub-btn")?.addEventListener("click", () => {
  redirectNotice?.classList.add("hidden");
  subModal?.classList.remove("hidden");
});

document.getElementById("close-sub-btn")?.addEventListener("click", () => subModal?.classList.add("hidden"));

document.querySelectorAll(".choose-plan-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const plan = btn.dataset.plan;
    state.plan = plan;
    if (state.user) state.user.plan = plan;
    updateBadges();

    const planText = plan === "pro2" ? "Aylıq $2 (Xamilyon tik)" : "Aylıq $5 (Mavi xamilyon tik)";
    const dmId = "dm_" + OWNER_DINOGRAM_USERNAME;
    if (!state.rooms.some(r => r.id === dmId)) {
      state.rooms.unshift({
        id: dmId,
        title: "@" + OWNER_DINOGRAM_USERNAME,
        kind: "chat",
        owner: null,
        preview: "Abunəlik müraciəti",
        time: nowTime()
      });
      state.messages[dmId] = [];
    }

    const msg = {
      id: Date.now() + Math.random(),
      author: state.user ? "@" + state.user.username : "@qonaq",
      badge: state.plan,
      text: `Abunəlik sorğusu: ${planText}`,
      time: nowTime(),
      destruct: false,
      out: true,
      reactions: {}
    };

    if (db) push(ref(db, `rooms/${dmId}`), msg);
    else state.messages[dmId].push(msg);

    saveLocal();
    state.activeRoomId = dmId;
    showMobileChat();
    loadRoomMessages(dmId);
    renderAll();

    redirectNotice.innerHTML = `<strong>@${OWNER_DINOGRAM_USERNAME}</strong> söhbətinə yönləndirildi (${planText}).`;
    redirectNotice.classList.remove("hidden");
  });
});

// YENİ KANAL / QRUP
const createModal = document.getElementById("create-modal");
const createError = document.getElementById("create-error");

document.getElementById("open-create-btn")?.addEventListener("click", () => {
  createError?.classList.add("hidden");
  document.getElementById("room-title-input").value = "";
  createModal?.classList.remove("hidden");
});

document.getElementById("close-create-btn")?.addEventListener("click", () => createModal?.classList.add("hidden"));

document.getElementById("create-room-submit")?.addEventListener("click", () => {
  const kind = document.getElementById("room-kind-select").value;
  const title = document.getElementById("room-title-input").value.trim();
  if (!title) {
    createError.textContent = "Ad daxil edin.";
    createError.classList.remove("hidden");
    return;
  }
  const chk = canCreateRoom(kind);
  if (!chk.ok) {
    createError.textContent = chk.msg;
    createError.classList.remove("hidden");
    return;
  }

  const newId = kind + "_" + Date.now();
  state.rooms.unshift({
    id: newId,
    title,
    kind,
    owner: state.user.username,
    preview: `${kind === "channel" ? "Kanal" : "Qrup"} yaradıldı`,
    time: nowTime()
  });

  const initMsg = {
    id: Date.now() + Math.random(),
    author: "@" + state.user.username,
    badge: state.plan,
    text: `${title} yaradıldı.`,
    time: nowTime(),
    destruct: false,
    out: true,
    reactions: {}
  };

  state.messages[newId] = [];
  if (db) push(ref(db, `rooms/${newId}`), initMsg);
  else state.messages[newId].push(initMsg);

  saveLocal();
  state.activeRoomId = newId;
  createModal?.classList.add("hidden");
  showMobileChat();
  loadRoomMessages(newId);
  renderAll();
});

// STATUSLAR
const statusInput = document.getElementById("status-input");
function postStatus() {
  const txt = statusInput.value.trim();
  if (!txt || !state.user) return;
  state.statuses.unshift({
    username: "@" + state.user.username,
    badge: state.plan,
    text: txt
  });
  statusInput.value = "";
  saveLocal();
  renderStatuses();
}
statusInput?.addEventListener("keypress", e => {
  if (e.key === "Enter") postStatus();
});

function renderStatuses() {
  const ticker = document.getElementById("status-ticker");
  if (!ticker) return;
  if (!state.statuses.length) {
    ticker.innerHTML = '<span class="status-empty">Status yazmaq üçün yuxarıya toxun</span>';
    return;
  }
  ticker.innerHTML = state.statuses
    .slice(0, 8)
    .map(s => `<span class="status-chip"><strong>${escapeHtml(s.username)}</strong> ${getBadgeHtml(s.badge)}: ${escapeHtml(s.text)}</span>`)
    .join("");
}

// TABLAR VƏ AXTARIŞ
document.querySelectorAll(".folder-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".folder-tab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    state.activeFilter = tab.dataset.filter;
    renderChatList();
  });
});

const chatSearchInput = document.getElementById("chat-search");
chatSearchInput?.addEventListener("input", renderChatList);

function renderChatList() {
  const listEl = document.getElementById("chat-list");
  if (!listEl) return;
  const q = chatSearchInput ? chatSearchInput.value.trim().toLowerCase() : "";

  const filtered = state.rooms.filter(r => {
    const matchText = r.title.toLowerCase().includes(q) || (r.preview || "").toLowerCase().includes(q);
    const matchTab = state.activeFilter === "all" || r.kind === state.activeFilter;
    return matchText && matchTab;
  });

  listEl.innerHTML = filtered
    .map(room => {
      const active = room.id === state.activeRoomId ? "active" : "";
      const code = room.title.replace(/[^A-Za-z0-9əüöğıçşƏÜÖĞIÇŞ]/g, "").slice(0, 2).toUpperCase() || "DG";
      return `
        <div class="tg-chat-row ${active}" data-room="${room.id}">
          <div class="tg-avatar">${escapeHtml(code)}</div>
          <div class="chat-row-body">
            <div class="chat-row-top">
              <span class="chat-row-title">${escapeHtml(room.title)}</span>
              <span class="chat-row-time">${escapeHtml(room.time || "")}</span>
            </div>
            <div class="chat-row-sub">${escapeHtml(room.preview || "")}</div>
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll(".tg-chat-row").forEach(row => {
    row.addEventListener("click", () => {
      state.activeRoomId = row.dataset.room;
      showMobileChat();
      loadRoomMessages(state.activeRoomId);
      renderAll();
    });
  });
}

// CAVAB, REAKSİYA, OYUN VƏ EMOJİ
const msgTextInput = document.getElementById("msg-text-input");
const emojiPicker = document.getElementById("emoji-picker");
const gameBar = document.getElementById("game-bar");
const replyBar = document.getElementById("reply-preview-bar");

function setReply(author, text) {
  state.replyingTo = { author, text: text.slice(0, 80) };
  document.getElementById("reply-author-label").textContent = author;
  document.getElementById("reply-text-label").textContent = text || "Media";
  replyBar?.classList.remove("hidden");
  msgTextInput?.focus();
}

function clearReply() {
  state.replyingTo = null;
  replyBar?.classList.add("hidden");
}

document.getElementById("cancel-reply-btn")?.addEventListener("click", clearReply);

document.getElementById("game-toggle-btn")?.addEventListener("click", () => {
  gameBar?.classList.toggle("hidden");
  emojiPicker?.classList.add("hidden");
});

document.querySelectorAll(".game-pill").forEach(btn => {
  btn.addEventListener("click", () => {
    if (btn.dataset.cmd) sendMessage({ text: btn.dataset.cmd });
  });
});

function buildEmojiPicker() {
  if (!emojiPicker || !msgTextInput) return;
  emojiPicker.innerHTML = EMOJI_LIST
    .map(em => `<button type="button" class="emoji-btn" data-emoji="${em}">${em}</button>`)
    .join("");
  emojiPicker.querySelectorAll(".emoji-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      msgTextInput.value += btn.dataset.emoji;
      msgTextInput.focus();
    });
  });
}

document.getElementById("emoji-toggle-btn")?.addEventListener("click", () => {
  emojiPicker?.classList.toggle("hidden");
  gameBar?.classList.add("hidden");
});

function sendMessage(extra = {}) {
  const raw = extra.text !== undefined ? extra.text : msgTextInput.value.trim();
  const hasMedia = Boolean(extra.imageUrl || extra.videoUrl);
  if (!raw && !hasMedia) return;

  const gameOut = processGameCommand(raw);
  const finalText = gameOut || raw;
  updateBadges();

  const sender = state.user ? "@" + state.user.username : "@qonaq";
  const destruct = state.isSelfDestruct || state.activeRoomId === "secret";

  const msg = {
    id: Date.now() + Math.random(),
    author: sender,
    badge: state.plan,
    text: finalText,
    replyTo: state.replyingTo ? { ...state.replyingTo } : null,
    imageUrl: extra.imageUrl || null,
    videoUrl: extra.videoUrl || null,
    time: nowTime(),
    destruct,
    out: true,
    reactions: {}
  };

  clearReply();

  if (db) push(ref(db, `rooms/${state.activeRoomId}`), msg);
  else {
    if (!state.messages[state.activeRoomId]) state.messages[state.activeRoomId] = [];
    state.messages[state.activeRoomId].push(msg);
    saveLocal();
    renderMessages();
  }

  const roomObj = state.rooms.find(r => r.id === state.activeRoomId);
  if (roomObj) {
    roomObj.preview = finalText || (extra.imageUrl ? "📷 Şəkil" : "🎥 Video");
    roomObj.time = msg.time;
    saveLocal();
    renderChatList();
  }

  if (extra.text === undefined && msgTextInput) msgTextInput.value = "";
}

document.getElementById("send-msg-btn")?.addEventListener("click", () => sendMessage());
msgTextInput?.addEventListener("keypress", e => {
  if (e.key === "Enter") sendMessage();
});

document.getElementById("image-file-input")?.addEventListener("change", e => {
  const f = e.target.files[0];
  if (!f) return;
  sendMessage({ text: "Şəkil", imageUrl: URL.createObjectURL(f) });
  e.target.value = "";
});

document.getElementById("video-file-input")?.addEventListener("change", e => {
  const f = e.target.files[0];
  if (!f) return;
  sendMessage({ text: "Video", videoUrl: URL.createObjectURL(f) });
  e.target.value = "";
});

document.getElementById("location-btn")?.addEventListener("click", () => {
  if (!navigator.geolocation) {
    sendMessage({ text: "Məkan dəstəklənmir." });
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude.toFixed(5);
      const lon = pos.coords.longitude.toFixed(5);
      sendMessage({ text: `📍 ${lat}, ${lon} (https://maps.google.com/?q=${lat},${lon})` });
    },
    () => sendMessage({ text: "Məkan icazəsi verilmədi." })
  );
});

function toggleReaction(msg, emoji) {
  if (!msg.reactions) msg.reactions = {};
  msg.reactions[emoji] = (msg.reactions[emoji] || 0) + 1;
  saveLocal();
  renderMessages();
}

function deleteMessageAt(roomId, idx) {
  if (!state.messages[roomId]) return;
  state.messages[roomId].splice(idx, 1);
  saveLocal();
  renderMessages();
}

function renderMessages() {
  const room = state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
  const titleEl = document.getElementById("room-title");
  const avatarEl = document.getElementById("room-avatar");
  const list = document.getElementById("messages-list");
  if (!titleEl || !list) return;

  titleEl.textContent = room.title;
  if (avatarEl) {
    avatarEl.textContent = room.title.replace(/[^A-Za-z0-9əüöğıçşƏÜÖĞIÇŞ]/g, "").slice(0, 2).toUpperCase() || "DG";
  }

  const msgs = state.messages[room.id] || [];
  if (!msgs.length) {
    list.innerHTML = '<div class="tg-empty-pill">Hələ mesaj yoxdur — ilk mesajı və ya oyun əmrini yazın</div>';
    return;
  }

  list.innerHTML = msgs
    .map((m, idx) => {
      const side = m.out ? "out" : "in";
      const quote = m.replyTo
        ? `<div class="tg-quote"><strong>${escapeHtml(m.replyTo.author)}</strong>: ${escapeHtml(m.replyTo.text)}</div>`
        : "";
      const img = m.imageUrl ? `<img class="tg-media" src="${escapeHtml(m.imageUrl)}" alt="Şəkil" />` : "";
      const vid = m.videoUrl ? `<video class="tg-media" src="${escapeHtml(m.videoUrl)}" controls></video>` : "";
      const tick = m.out ? " ✓✓" : "";

      const reacts = m.reactions || {};
      const reactHtml = Object.keys(reacts).length
        ? `<div class="react-chip-row">${Object.entries(reacts)
            .map(([em, cnt]) => `<span class="react-chip">${em} ${cnt}</span>`)
            .join("")}</div>`
        : "";

      return `
        <div class="tg-msg-row ${side}">
          <div class="tg-bubble">
            <div class="tg-sender"><span>${escapeHtml(m.author)}</span>${getBadgeHtml(m.badge)}</div>
            ${quote}
            ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ""}
            ${img}
            ${vid}
            ${reactHtml}
            <div class="tg-meta-foot">
              <span>${m.destruct ? "⏱ " : ""}${escapeHtml(m.time)}${tick}</span>
            </div>
          </div>
          <div class="tg-msg-actions">
            <button type="button" class="tiny-action act-reply" data-idx="${idx}">Cavabla</button>
            <button type="button" class="tiny-action act-like" data-idx="${idx}">❤️</button>
            <button type="button" class="tiny-action act-del" data-idx="${idx}">Sil</button>
          </div>
        </div>
      `;
    })
    .join("");

  list.querySelectorAll(".act-reply").forEach(b => {
    b.addEventListener("click", () => {
      const m = msgs[Number(b.dataset.idx)];
      if (m) setReply(m.author, m.text);
    });
  });

  list.querySelectorAll(".act-like").forEach(b => {
    b.addEventListener("click", () => {
      const m = msgs[Number(b.dataset.idx)];
      if (m) toggleReaction(m, "❤️");
    });
  });

  list.querySelectorAll(".act-del").forEach(b => {
    b.addEventListener("click", () => deleteMessageAt(room.id, Number(b.dataset.idx)));
  });

  list.scrollTop = list.scrollHeight;

  msgs.forEach(m => {
    if (m.destruct) {
      setTimeout(() => {
        const i = (state.messages[room.id] || []).indexOf(m);
        if (i !== -1) {
          state.messages[room.id].splice(i, 1);
          saveLocal();
          renderMessages();
        }
      }, 10000);
    }
  });
}

function loadRoomMessages(roomId) {
  if (!state.messages[roomId]) state.messages[roomId] = [];
  if (db && !state.loadedListeners[roomId]) {
    state.loadedListeners[roomId] = true;
    onChildAdded(ref(db, `rooms/${roomId}`), snap => {
      const data = snap.val();
      if (!data) return;
      const mine = state.user && data.author === "@" + state.user.username;
      state.messages[roomId].push({ ...data, out: Boolean(mine), reactions: data.reactions || {} });
      if (state.activeRoomId === roomId) renderMessages();
    });
  }
  renderMessages();
}

function renderAll() {
  updateBadges();
  renderStatuses();
  renderChatList();
  renderMessages();
}

loadLocal();
applyTheme(state.theme);
buildEmojiPicker();
autoGuestLogin();
showMobileList();
```[cite: 2, 3]

İstədiyin vaxt yuxarıdakı **Ağ / Qara** düyməsi ilə tətbiqi tam qara və ya tam ağ rejimə keçirə bilərsən, qeydiyyat yalnız telefon nömrəsi ilə gedir və unudulan parol nömrəyə göndərilən doğrulama kodu ilə yenilənir. Başqa nəyi əlavə etmək istəyirsən?