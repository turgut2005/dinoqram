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

const DINO_FACTS = [
  "T-Rex-in dişləmə gücü ən böyük müasir yırtıcılardan dəfələrlə çox olub.",
  "Bəzi dinozavr növlərinin dərisində lələk quruluşları aşkar edilib.",
  "Steqozavrın bədəni böyük olsa da, beyni olduqca kiçik idi."
];

const EMOJI_LIST = [
  "😀", "😂", "😍", "🤩", "😎", "🥳", "👍", "👏",
  "🙏", "🔥", "❤️", "💚", "💙", "⚡", "🎉", "📍",
  "📷", "🎥", "💬", "✨"
];

const state = {
  registeredUsers: [
    {
      email: "turgut2005@gmail.com",
      username: OWNER_DINOGRAM_USERNAME,
      password: "",
      plan: "ultra5",
      banned: false,
      isAdmin: true
    }
  ],
  user: null,
  plan: "free", // "free" | "pro2" | "ultra5"
  mood: "Onlayn",
  isSelfDestruct: false,
  activeRoomId: "general",
  loadedListeners: {},
  rooms: [
    { id: "general", title: "Ümumi Çat", kind: "chat", owner: null, preview: "Ümumi mesajlaşma otağı", time: "Aktiv" },
    { id: "games", title: "Oyun Otağı", kind: "chat", owner: null, preview: "Əmrlər: /zar, /qepik, /sual", time: "Aktiv" },
    { id: "secret", title: "Gizli Otaq", kind: "chat", owner: null, preview: "10 saniyəlik müvəqqəti mesajlar", time: "10s" }
  ],
  messages: {
    general: [],
    games: [],
    secret: []
  },
  statuses: []
};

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

function getBadgeHtml(badgeType) {
  if (badgeType === "pro2") {
    return '<span class="tick-red" title="Aylıq $2 Abunəlik">&#10003;</span>';
  }
  if (badgeType === "ultra5") {
    return '<span class="tick-chameleon" title="Aylıq $5 Xamilyon Abunəlik">&#10003;</span>';
  }
  return "";
}

const entryChoiceView = document.getElementById("entry-choice-view");
const registerView = document.getElementById("register-view");
const loginView = document.getElementById("login-view");
const chatView = document.getElementById("chat-view");

function showScreen(target) {
  if (entryChoiceView) entryChoiceView.classList.add("hidden");
  if (registerView) registerView.classList.add("hidden");
  if (loginView) loginView.classList.add("hidden");
  if (chatView) chatView.classList.add("hidden");
  if (target) target.classList.remove("hidden");
}

document.getElementById("go-register-screen")?.addEventListener("click", () => showScreen(registerView));
document.getElementById("go-login-screen")?.addEventListener("click", () => showScreen(loginView));
document.getElementById("reg-back-btn")?.addEventListener("click", () => showScreen(entryChoiceView));
document.getElementById("login-back-btn")?.addEventListener("click", () => showScreen(entryChoiceView));
document.getElementById("switch-to-login")?.addEventListener("click", () => showScreen(loginView));
document.getElementById("switch-to-register")?.addEventListener("click", () => showScreen(registerView));

function validateRegistration(email, username, password) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanUser = username.trim();
  const cleanPass = password.trim();

  const gmailRegex = /^[a-z0-9._%+-]+@gmail\.com$/;
  if (!gmailRegex.test(cleanEmail)) {
    return { ok: false, error: "Yalnız düzgün @gmail.com ünvanı qəbul edilir." };
  }

  const userRegex = /^[a-z][a-z0-9_]{2,19}$/;
  if (!userRegex.test(cleanUser)) {
    return {
      ok: false,
      error: "İstifadəçi adı 3–20 simvol olmalı, kiçik hərf (a-z) ilə başlamalı və yalnız a-z, 0-9, _ simvollarından ibarət olmalıdır."
    };
  }

  if (cleanPass.length < 6) {
    return { ok: false, error: "Şifrə ən azı 6 simvol olmalıdır." };
  }

  const exists = state.registeredUsers.some(
    u => u.email === cleanEmail || u.username === cleanUser
  );
  if (exists) {
    return { ok: false, error: "Bu Gmail ünvanı və ya istifadəçi adı ilə artıq qeydiyyat var." };
  }

  return { ok: true, email: cleanEmail, username: cleanUser, password: cleanPass };
}

function enterMessenger(account) {
  if (account.banned) {
    alert("Bu hesab admin tərəfindən bloklanıb.");
    return;
  }

  state.user = account;
  state.plan = account.plan || "free";

  document.getElementById("my-avatar").textContent = account.username.slice(0, 2).toUpperCase();
  document.getElementById("my-username-label").textContent = "@" + account.username;
  document.getElementById("my-email-label").textContent = account.email;

  const adminBtn = document.getElementById("open-admin-btn");
  if (adminBtn) {
    if (account.isAdmin || account.username === OWNER_DINOGRAM_USERNAME) {
      adminBtn.classList.remove("hidden");
    } else {
      adminBtn.classList.add("hidden");
    }
  }

  showScreen(chatView);
  loadRoomMessages(state.activeRoomId);
  renderAll();
}

// QEYDİYYATSIZ AVTOMATİK GİRİŞ
function autoGuestLogin() {
  const guestNum = Math.floor(1000 + Math.random() * 9000);
  const guestAccount = {
    email: "qonaq@dinoqram.local",
    username: `qonaq_${guestNum}`,
    password: "",
    plan: "free",
    banned: false,
    isAdmin: false
  };
  state.registeredUsers.push(guestAccount);
  enterMessenger(guestAccount);
}

const regError = document.getElementById("reg-error");
document.getElementById("register-submit-btn")?.addEventListener("click", () => {
  const emailVal = document.getElementById("reg-email").value;
  const userVal = document.getElementById("reg-username").value;
  const passVal = document.getElementById("reg-password").value;

  const check = validateRegistration(emailVal, userVal, passVal);
  if (!check.ok) {
    regError.textContent = check.error;
    regError.classList.remove("hidden");
    return;
  }

  regError.classList.add("hidden");
  const newAccount = {
    email: check.email,
    username: check.username,
    password: check.password,
    plan: "free",
    banned: false,
    isAdmin: check.username === OWNER_DINOGRAM_USERNAME
  };
  state.registeredUsers.push(newAccount);
  enterMessenger(newAccount);
});

const loginError = document.getElementById("login-error");
document.getElementById("login-submit-btn")?.addEventListener("click", () => {
  const rawId = document.getElementById("login-identifier").value.trim().toLowerCase().replace(/^@/, "");
  const passVal = document.getElementById("login-password").value.trim();

  if (rawId === OWNER_DINOGRAM_USERNAME || rawId === `${OWNER_DINOGRAM_USERNAME}@gmail.com`) {
    let ownerAcc = state.registeredUsers.find(u => u.username === OWNER_DINOGRAM_USERNAME);
    if (!ownerAcc) {
      ownerAcc = {
        email: `${OWNER_DINOGRAM_USERNAME}@gmail.com`,
        username: OWNER_DINOGRAM_USERNAME,
        password: passVal,
        plan: "ultra5",
        banned: false,
        isAdmin: true
      };
      state.registeredUsers.push(ownerAcc);
    } else if (ownerAcc.password && passVal && ownerAcc.password !== passVal) {
      loginError.textContent = "Şifrə yanlışdır.";
      loginError.classList.remove("hidden");
      return;
    } else if (!ownerAcc.password && passVal) {
      ownerAcc.password = passVal;
    }
    ownerAcc.isAdmin = true;
    loginError.classList.add("hidden");
    enterMessenger(ownerAcc);
    return;
  }

  const found = state.registeredUsers.find(
    u => (u.email === rawId || u.username === rawId) && u.password === passVal
  );

  if (!found) {
    loginError.textContent = "Hesab tapılmadı və ya şifrə yanlışdır. Əvvəl Qeydiyyat səhifəsindən hesab yaradın.";
    loginError.classList.remove("hidden");
    return;
  }

  loginError.classList.add("hidden");
  enterMessenger(found);
});

const adminModal = document.getElementById("admin-modal");
const adminUserSelect = document.getElementById("admin-user-select");
const adminPlanSelect = document.getElementById("admin-plan-select");
const adminStatusMsg = document.getElementById("admin-status-msg");

function refreshAdminPanel() {
  if (!adminUserSelect) return;
  const currentSel = adminUserSelect.value;

  adminUserSelect.innerHTML = state.registeredUsers
    .map(u => `<option value="${escapeHtml(u.username)}">@${escapeHtml(u.username)} (${escapeHtml(u.email)})</option>`)
    .join("");

  if (currentSel && state.registeredUsers.some(u => u.username === currentSel)) {
    adminUserSelect.value = currentSel;
  }

  const selectedAcc = state.registeredUsers.find(u => u.username === adminUserSelect.value) || state.registeredUsers[0];
  if (selectedAcc) {
    adminPlanSelect.value = selectedAcc.plan || "free";
  }

  const listBox = document.getElementById("admin-users-list");
  if (listBox) {
    listBox.innerHTML = state.registeredUsers
      .map(u => {
        const pLabel = u.plan === "ultra5" ? "$5 Xamilyon" : u.plan === "pro2" ? "$2 Qırmızı" : "Pulsuz";
        const bLabel = u.banned ? " | BLOKLU" : "";
        return `<div class="admin-user-row"><strong>@${escapeHtml(u.username)}</strong> — Plan: ${pLabel}${bLabel}</div>`;
      })
      .join("");
  }
}

const openAdminBtn = document.getElementById("open-admin-btn");
if (openAdminBtn) {
  openAdminBtn.addEventListener("click", () => {
    adminStatusMsg.textContent = "";
    refreshAdminPanel();
    adminModal.classList.remove("hidden");
  });
}

document.getElementById("close-admin-btn")?.addEventListener("click", () => {
  adminModal.classList.add("hidden");
});

if (adminUserSelect) {
  adminUserSelect.addEventListener("change", () => {
    const acc = state.registeredUsers.find(u => u.username === adminUserSelect.value);
    if (acc) adminPlanSelect.value = acc.plan || "free";
  });
}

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

  adminStatusMsg.textContent = `@${uname} istifadəçisinin planı yeniləndi.`;
  updateLimitBadge();
  refreshAdminPanel();
});

document.getElementById("admin-toggle-ban-btn")?.addEventListener("click", () => {
  const uname = adminUserSelect.value;
  const target = state.registeredUsers.find(u => u.username === uname);
  if (!target || target.username === OWNER_DINOGRAM_USERNAME) {
    adminStatusMsg.textContent = "Əsas admin hesabı bloklana bilməz.";
    return;
  }
  target.banned = !target.banned;
  adminStatusMsg.textContent = target.banned ? `@${uname} bloklandı.` : `@${uname} blokdan çıxarıldı.`;
  refreshAdminPanel();
});

document.getElementById("admin-broadcast-btn")?.addEventListener("click", () => {
  const inp = document.getElementById("admin-broadcast-input");
  const txt = inp.value.trim();
  if (!txt) return;

  const notice = {
    author: "@" + OWNER_DINOGRAM_USERNAME,
    badge: "ultra5",
    text: `Rəsmi Elan: ${txt}`,
    time: nowTime(),
    destruct: false,
    out: false
  };

  if (!state.messages["general"]) state.messages["general"] = [];
  state.messages["general"].push(notice);
  if (db) {
    push(ref(db, "rooms/general"), notice);
  }

  inp.value = "";
  adminStatusMsg.textContent = "Elan Ümumi Çata göndərildi.";
  if (state.activeRoomId === "general") renderMessages();
});

const moodSelect = document.getElementById("mood-select");
if (moodSelect) {
  moodSelect.addEventListener("change", () => {
    state.mood = moodSelect.value;
    const subEl = document.getElementById("room-subtitle");
    if (subEl && state.user) {
      subEl.textContent = `@${state.user.username} (${state.mood}) • Əmrlər: /zar, /qepik, /sual`;
    }
  });
}

const timerBtn = document.getElementById("timer-toggle");
if (timerBtn) {
  timerBtn.addEventListener("click", () => {
    state.isSelfDestruct = !state.isSelfDestruct;
    timerBtn.classList.toggle("active-timer", state.isSelfDestruct);
  });
}

function getUserCounts() {
  if (!state.user) return { channels: 0, groups: 0, total: 0 };
  const mine = state.rooms.filter(r => r.owner === state.user.username);
  const channels = mine.filter(r => r.kind === "channel").length;
  const groups = mine.filter(r => r.kind === "group").length;
  return { channels, groups, total: mine.length };
}

function canCreateRoom(kind) {
  const counts = getUserCounts();
  if (state.plan === "free") {
    return { ok: false, msg: "Kanal və ya qrup yaratmaq üçün aylıq $2 və ya $5 abunəlik seçin." };
  }
  if (state.plan === "pro2") {
    if (counts.total >= 2) {
      return { ok: false, msg: "Aylıq $2 planında maksimum 2 ədəd kanal/qrup yaradıla bilər." };
    }
    return { ok: true };
  }
  if (state.plan === "ultra5") {
    if (kind === "channel" && counts.channels >= 5) {
      return { ok: false, msg: "Aylıq $5 planında maksimum 5 ədəd kanal yaradıla bilər." };
    }
    if (kind === "group" && counts.groups >= 1) {
      return { ok: false, msg: "Aylıq $5 planında maksimum 1 ədəd qrup yaradıla bilər." };
    }
    return { ok: true };
  }
  return { ok: false, msg: "Plan tapılmadı." };
}

function updateLimitBadge() {
  const counts = getUserCounts();
  const limitEl = document.getElementById("limit-info");
  const badgeEl = document.getElementById("my-badge");

  if (!limitEl || !badgeEl) return;

  if (state.plan === "free") {
    badgeEl.classList.add("hidden");
    badgeEl.innerHTML = "";
    limitEl.textContent = "Plan: Pulsuz (0 limit)";
  } else if (state.plan === "pro2") {
    badgeEl.classList.remove("hidden");
    badgeEl.innerHTML = getBadgeHtml("pro2");
    limitEl.textContent = `Plan: $2 | Yaratma: ${counts.total}/2`;
  } else if (state.plan === "ultra5") {
    badgeEl.classList.remove("hidden");
    badgeEl.innerHTML = getBadgeHtml("ultra5");
    limitEl.textContent = `Plan: $5 | Kanal: ${counts.channels}/5, Qrup: ${counts.groups}/1`;
  }
}

const subModal = document.getElementById("sub-modal");
const redirectNotice = document.getElementById("redirect-notice");

document.getElementById("open-sub-btn")?.addEventListener("click", () => {
  redirectNotice.classList.add("hidden");
  subModal.classList.remove("hidden");
});

document.getElementById("close-sub-btn")?.addEventListener("click", () => {
  subModal.classList.add("hidden");
});

document.querySelectorAll(".choose-plan-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const plan = btn.dataset.plan;
    state.plan = plan;
    if (state.user) state.user.plan = plan;
    updateLimitBadge();

    const planText = plan === "pro2"
      ? "Aylıq $2 (Qırmızı tik, 2 yaratma limiti)"
      : "Aylıq $5 (Mavi-qırmızı xamilyon tik, 5 kanal + 1 qrup)";

    const dmRoomId = "dm_" + OWNER_DINOGRAM_USERNAME;
    if (!state.rooms.some(r => r.id === dmRoomId)) {
      state.rooms.unshift({
        id: dmRoomId,
        title: "@" + OWNER_DINOGRAM_USERNAME + " (Dinoqram Hesabı)",
        kind: "dm",
        owner: null,
        preview: "Abunəlik müraciəti",
        time: nowTime()
      });
      state.messages[dmRoomId] = [];
    }

    const senderName = state.user ? "@" + state.user.username : "@istifadeci";
    const senderEmail = state.user ? state.user.email : "qeydiyyatsiz@gmail.com";

    const reqMsg = {
      author: senderName,
      badge: state.plan,
      text: `Abunəlik müraciəti: ${planText} | İstifadəçi: ${senderName} (${senderEmail})`,
      time: nowTime(),
      destruct: false,
      out: true
    };

    if (db) {
      push(ref(db, `rooms/${dmRoomId}`), reqMsg);
    } else {
      state.messages[dmRoomId].push(reqMsg);
    }

    state.activeRoomId = dmRoomId;
    loadRoomMessages(dmRoomId);
    renderAll();

    redirectNotice.innerHTML = `
      <strong>@${OWNER_DINOGRAM_USERNAME} Dinoqram hesabına yönləndirildi.</strong><br/>
      Seçilən plan: <strong>${planText}</strong>. Sorğunuz @${OWNER_DINOGRAM_USERNAME} söhbətinə ötürüldü.
    `;
    redirectNotice.classList.remove("hidden");
  });
});

const createModal = document.getElementById("create-modal");
const createError = document.getElementById("create-error");

document.getElementById("open-create-btn")?.addEventListener("click", () => {
  createError.classList.add("hidden");
  document.getElementById("room-title-input").value = "";
  createModal.classList.remove("hidden");
});

document.getElementById("close-create-btn")?.addEventListener("click", () => {
  createModal.classList.add("hidden");
});

document.getElementById("create-room-submit")?.addEventListener("click", () => {
  const kind = document.getElementById("room-kind-select").value;
  const title = document.getElementById("room-title-input").value.trim();

  if (!title) {
    createError.textContent = "Kanal və ya qrup adını daxil edin.";
    createError.classList.remove("hidden");
    return;
  }

  const check = canCreateRoom(kind);
  if (!check.ok) {
    createError.textContent = check.msg;
    createError.classList.remove("hidden");
    return;
  }

  const newId = kind + "_" + Date.now();
  state.rooms.push({
    id: newId,
    title,
    kind,
    owner: state.user.username,
    preview: `${kind === "channel" ? "Kanal" : "Qrup"} yaradıldı`,
    time: nowTime()
  });

  const initMsg = {
    author: "@" + state.user.username,
    badge: state.plan,
    text: `${kind === "channel" ? "Kanal" : "Qrup"} yaradıldı: ${title}`,
    time: nowTime(),
    destruct: false,
    out: true
  };

  state.messages[newId] = [];
  if (db) {
    push(ref(db, `rooms/${newId}`), initMsg);
  } else {
    state.messages[newId].push(initMsg);
  }

  state.activeRoomId = newId;
  createModal.classList.add("hidden");
  loadRoomMessages(newId);
  renderAll();
});

document.getElementById("post-status-btn")?.addEventListener("click", () => {
  const input = document.getElementById("status-input");
  const text = input.value.trim();
  if (!text || !state.user) return;

  state.statuses.unshift({
    username: "@" + state.user.username,
    badge: state.plan,
    text,
    time: nowTime()
  });
  input.value = "";
  renderStatuses();
});

function renderStatuses() {
  const box = document.getElementById("status-list");
  if (!box) return;
  if (state.statuses.length === 0) {
    box.innerHTML = '<div class="status-card">Hələ status paylaşılmayıb.</div>';
    return;
  }
  box.innerHTML = state.statuses
    .map(st => `
      <div class="status-card">
        <strong>${escapeHtml(st.username)}</strong> ${getBadgeHtml(st.badge)}: ${escapeHtml(st.text)}
      </div>
    `)
    .join("");
}

const chatSearchInput = document.getElementById("chat-search");
if (chatSearchInput) {
  chatSearchInput.addEventListener("input", renderChatList);
}

function renderChatList() {
  const listEl = document.getElementById("chat-list");
  if (!listEl) return;

  const q = chatSearchInput ? chatSearchInput.value.trim().toLowerCase() : "";
  const filtered = state.rooms.filter(r => r.title.toLowerCase().includes(q));

  listEl.innerHTML = filtered
    .map(room => {
      const kindLabel = room.kind === "channel" ? "Kanal" : room.kind === "group" ? "Qrup" : room.kind === "dm" ? "Şəxsi hesab" : "Söhbət";
      const activeClass = room.id === state.activeRoomId ? "active" : "";
      const shortCode = room.title.replace(/[^A-Za-z0-9əüöğıçşƏÜÖĞIÇŞ]/g, "").slice(0, 2).toUpperCase() || "DG";
      return `
        <div class="chat-item ${activeClass}" data-room="${room.id}">
          <div class="avatar">${escapeHtml(shortCode)}</div>
          <div class="chat-info">
            <div class="chat-top">
              <span class="chat-name">${escapeHtml(room.title)}</span>
              <span class="chat-time">${escapeHtml(room.time || "Aktiv")}</span>
            </div>
            <div class="chat-preview">${escapeHtml(room.preview || kindLabel)}</div>
          </div>
        </div>
      `;
    })
    .join("");

  listEl.querySelectorAll(".chat-item").forEach(item => {
    item.addEventListener("click", () => {
      state.activeRoomId = item.dataset.room;
      loadRoomMessages(state.activeRoomId);
      renderAll();
    });
  });
}

const msgTextInput = document.getElementById("msg-text-input");
const emojiPicker = document.getElementById("emoji-picker");

function buildEmojiPicker() {
  if (!emojiPicker || !msgTextInput) return;
  emojiPicker.innerHTML = EMOJI_LIST
    .map(em => `<button type="button" class="emoji-item" data-emoji="${em}">${em}</button>`)
    .join("");

  emojiPicker.querySelectorAll(".emoji-item").forEach(btn => {
    btn.addEventListener("click", () => {
      msgTextInput.value += btn.dataset.emoji;
      msgTextInput.focus();
    });
  });
}

const emojiToggleBtn = document.getElementById("emoji-toggle-btn");
if (emojiToggleBtn && emojiPicker) {
  emojiToggleBtn.addEventListener("click", () => {
    emojiPicker.classList.toggle("hidden");
  });
}

function sendMessage(extraPayload = {}) {
  const rawText = extraPayload.text !== undefined ? extraPayload.text : msgTextInput.value.trim();
  const hasMedia = Boolean(extraPayload.imageUrl || extraPayload.videoUrl);
  if (!rawText && !hasMedia) return;

  let finalText = rawText;
  if (rawText === "/zar") {
    const dice = Math.floor(Math.random() * 6) + 1;
    finalText = `Zər nəticəsi: ${dice}`;
  } else if (rawText === "/qepik") {
    const coin = Math.random() > 0.5 ? "Yazı" : "Tura";
    finalText = `Qəpik nəticəsi: ${coin}`;
  } else if (rawText === "/sual") {
    const fact = DINO_FACTS[Math.floor(Math.random() * DINO_FACTS.length)];
    finalText = `Fakt: ${fact}`;
  }

  const senderLabel = state.user ? "@" + state.user.username : "@istifadeci";
  const destructActive = state.isSelfDestruct || state.activeRoomId === "secret";

  const msgData = {
    author: senderLabel,
    badge: state.plan,
    text: finalText,
    imageUrl: extraPayload.imageUrl || null,
    videoUrl: extraPayload.videoUrl || null,
    time: nowTime(),
    destruct: destructActive,
    out: true
  };

  if (db) {
    push(ref(db, `rooms/${state.activeRoomId}`), msgData);
  } else {
    if (!state.messages[state.activeRoomId]) state.messages[state.activeRoomId] = [];
    state.messages[state.activeRoomId].push(msgData);
    renderMessages();
  }

  const roomObj = state.rooms.find(r => r.id === state.activeRoomId);
  if (roomObj) {
    roomObj.preview = finalText || (extraPayload.imageUrl ? "Şəkil" : "Video");
    roomObj.time = msgData.time;
    renderChatList();
  }

  if (extraPayload.text === undefined && msgTextInput) {
    msgTextInput.value = "";
  }
}

document.getElementById("send-msg-btn")?.addEventListener("click", () => sendMessage());
msgTextInput?.addEventListener("keypress", e => {
  if (e.key === "Enter") sendMessage();
});

document.getElementById("image-file-input")?.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  sendMessage({ text: "Şəkil göndərildi", imageUrl: url });
  e.target.value = "";
});

document.getElementById("video-file-input")?.addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  sendMessage({ text: "Video göndərildi", videoUrl: url });
  e.target.value = "";
});

document.getElementById("location-btn")?.addEventListener("click", () => {
  if (!navigator.geolocation) {
    sendMessage({ text: "Məkan: Brauzer geolokasiyanı dəstəkləmir." });
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude.toFixed(5);
      const lon = pos.coords.longitude.toFixed(5);
      sendMessage({ text: `Məkan: ${lat}, ${lon} (https://maps.google.com/?q=${lat},${lon})` });
    },
    () => {
      sendMessage({ text: "Məkan icazəsi verilmədi." });
    }
  );
});

function renderMessages() {
  const room = state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
  const titleEl = document.getElementById("room-title");
  const avatarEl = document.getElementById("room-avatar");
  const typeEl = document.getElementById("active-room-type");
  const list = document.getElementById("messages-list");

  if (!titleEl || !list) return;

  titleEl.textContent = room.title;
  if (avatarEl) {
    avatarEl.textContent = room.title.replace(/[^A-Za-z0-9əüöğıçşƏÜÖĞIÇŞ]/g, "").slice(0, 2).toUpperCase() || "DG";
  }
  if (typeEl) {
    typeEl.textContent =
      room.kind === "channel" ? "Kanal" : room.kind === "group" ? "Qrup" : room.kind === "dm" ? "Dinoqram Hesabı" : "Söhbət";
  }

  const msgs = state.messages[room.id] || [];
  if (msgs.length === 0) {
    list.innerHTML = '<div class="system-msg">Söhbət otağı hazırdır. Mesaj, şəkil, video, məkan və ya emoji göndərə bilərsiniz.</div>';
    return;
  }

  list.innerHTML = msgs
    .map(m => {
      const sideClass = m.out ? "out" : "in";
      const imgHtml = m.imageUrl
        ? `<img class="msg-media" src="${escapeHtml(m.imageUrl)}" alt="Göndərilən şəkil" />`
        : "";
      const vidHtml = m.videoUrl
        ? `<video class="msg-media" src="${escapeHtml(m.videoUrl)}" controls></video>`
        : "";

      return `
        <div class="msg-bubble ${sideClass}">
          <div class="msg-author">
            <span>${escapeHtml(m.author)}</span>
            ${getBadgeHtml(m.badge)}
          </div>
          ${m.text ? `<div>${escapeHtml(m.text)}</div>` : ""}
          ${imgHtml}
          ${vidHtml}
          <div class="msg-time">${m.destruct ? "10s • " : ""}${escapeHtml(m.time)}</div>
        </div>
      `;
    })
    .join("");

  list.scrollTop = list.scrollHeight;

  msgs.forEach(m => {
    if (m.destruct) {
      setTimeout(() => {
        const idx = (state.messages[room.id] || []).indexOf(m);
        if (idx !== -1) {
          state.messages[room.id].splice(idx, 1);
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
    onChildAdded(ref(db, `rooms/${roomId}`), snapshot => {
      const data = snapshot.val();
      if (!data) return;
      const mine = state.user && data.author === "@" + state.user.username;
      state.messages[roomId].push({ ...data, out: Boolean(mine) });
      if (state.activeRoomId === roomId) {
        renderMessages();
      }
    });
  }
  renderMessages();
}

function renderAll() {
  updateLimitBadge();
  renderStatuses();
  renderChatList();
  renderMessages();
}

buildEmojiPicker();
autoGuestLogin();
