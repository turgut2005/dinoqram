(function () {
  const OWNER_DINOGRAM_USERNAME = "turgut2005";
  const STORAGE_KEY = "dinoqram_tg_complete_v1";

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
    theme: "black",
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
    pendingOtp: null,
    user: null,
    plan: "free",
    mood: "Onlayn",
    activeFilter: "all",
    isSelfDestruct: false,
    activeRoomId: "general",
    replyingTo: null,
    gameScore: 0,
    secretNumber: Math.floor(Math.random() * 10) + 1,
    mathChallenge: null,
    rooms: defaultRooms.slice(),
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
    } catch (e) {}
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
      if (d.messages && typeof d.messages === "object") {
        state.messages = Object.assign({ general: [], games: [], secret: [] }, d.messages);
      }
      if (Array.isArray(d.statuses)) state.statuses = d.statuses;
    } catch (e) {}
  }

  function applyTheme(mode) {
    state.theme = mode === "white" ? "white" : "black";
    document.body.classList.remove("theme-black", "theme-white");
    document.body.classList.add(state.theme === "white" ? "theme-white" : "theme-black");
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", state.theme === "white" ? "#ffffff" : "#000000");
    saveLocal();
  }

  function nowTime() {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function escapeHtml(str) {
    return String(str || "")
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
      return '<span class="tg-verify-badge tg-badge-pro2" title="Aylıq $2 Xamilyon Abunəlik"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gradPro2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#e879f9" /><stop offset="50%" stop-color="#c026d3" /><stop offset="100%" stop-color="#22d3ee" /></linearGradient></defs><path d="' + starPath + '" fill="url(#gradPro2)" /><path d="' + checkPath + '" fill="#ffffff" /></svg></span>';
    }

    if (badgeType === "ultra5") {
      return '<span class="tg-verify-badge tg-badge-ultra5" title="Aylıq $5 Mavi Xamilyon Abunəlik"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="gradUltra5" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#38bdf8" /><stop offset="52%" stop-color="#6366f1" /><stop offset="100%" stop-color="#a855f7" /></linearGradient></defs><path d="' + starPath + '" fill="url(#gradUltra5)" /><path d="' + checkPath + '" fill="#ffffff" /></svg></span>';
    }

    return "";
  }

  function showMobileChat() {
    document.getElementById("sidebar")?.classList.add("mobile-hidden");
    document.getElementById("chat-main")?.classList.remove("mobile-hidden");
  }

  function showMobileList() {
    document.getElementById("chat-main")?.classList.add("mobile-hidden");
    document.getElementById("sidebar")?.classList.remove("mobile-hidden");
  }

  function enterMessenger(account) {
    if (account.banned) {
      alert("Bu hesab admin tərəfindən bloklanıb.");
      return;
    }
    state.user = account;
    state.plan = account.plan || "free";

    const av = document.getElementById("my-avatar");
    const ul = document.getElementById("my-username-label");
    const ml = document.getElementById("my-mood-label");
    if (av) av.textContent = account.username.slice(0, 2).toUpperCase();
    if (ul) ul.textContent = "@" + account.username;
    if (ml) ml.textContent = state.mood;

    const adminBtn = document.getElementById("open-admin-btn");
    if (adminBtn) {
      const canAdmin = Boolean(account.isAdmin || account.username === OWNER_DINOGRAM_USERNAME);
      adminBtn.classList.toggle("hidden", !canAdmin);
    }

    renderAll();
  }

  function autoGuestLogin() {
    const num = Math.floor(1000 + Math.random() * 9000);
    enterMessenger({
      phone: "",
      username: "qonaq_" + num,
      password: "",
      plan: "free",
      banned: false,
      isAdmin: false
    });
  }

  function showAuthSection(section) {
    document.getElementById("modal-login-box")?.classList.toggle("hidden", section !== "login");
    document.getElementById("modal-reg-box")?.classList.toggle("hidden", section !== "register");
    document.getElementById("modal-forgot-box")?.classList.toggle("hidden", section !== "forgot");
    document.getElementById("tab-login-btn")?.classList.toggle("active", section === "login");
    document.getElementById("tab-reg-btn")?.classList.toggle("active", section === "register");
  }

  function openAuthModal() {
    showAuthSection("login");
    document.getElementById("auth-modal")?.classList.remove("hidden");
  }

  function closeAuthModal() {
    document.getElementById("auth-modal")?.classList.add("hidden");
  }

  function validatePhoneRegistration(rawPhone, rawUsername, rawPassword) {
    const phone = normalizePhone(rawPhone);
    const username = String(rawUsername || "").trim();
    const password = String(rawPassword || "").trim();

    if (!isValidPhone(phone)) {
      return { ok: false, error: "Düzgün telefon nömrəsi daxil edin (məsələn: +994501234567)." };
    }
    if (!/^[a-z][a-z0-9_]{2,19}$/.test(username)) {
      return { ok: false, error: "İstifadəçi adı 3–20 simvol və kiçik hərf (a-z) ilə başlamalıdır (a-z, 0-9, _)." };
    }
    if (password.length < 6) {
      return { ok: false, error: "Parol ən azı 6 simvol olmalıdır." };
    }
    if (state.registeredUsers.some(u => normalizePhone(u.phone) === phone)) {
      return { ok: false, error: "Bu telefon nömrəsi ilə artıq hesab var." };
    }
    if (state.registeredUsers.some(u => u.username === username)) {
      return { ok: false, error: "Bu istifadəçi adı artıq mövcuddur." };
    }
    return { ok: true, phone: phone, username: username, password: password };
  }

  function handleRegisterSubmit() {
    const regError = document.getElementById("reg-error");
    const check = validatePhoneRegistration(
      document.getElementById("reg-phone")?.value,
      document.getElementById("reg-username")?.value,
      document.getElementById("reg-password")?.value
    );
    if (!check.ok) {
      if (regError) {
        regError.textContent = check.error;
        regError.classList.remove("hidden");
      }
      return;
    }
    regError?.classList.add("hidden");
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
    closeAuthModal();
    enterMessenger(acc);
  }

  function handleLoginSubmit() {
    const loginError = document.getElementById("login-error");
    const rawId = String(document.getElementById("login-identifier")?.value || "").trim().toLowerCase().replace(/^@/, "");
    const normPhone = normalizePhone(rawId);
    const passVal = String(document.getElementById("login-password")?.value || "").trim();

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
        if (loginError) {
          loginError.textContent = "Parol yanlışdır.";
          loginError.classList.remove("hidden");
        }
        return;
      } else if (!ownerAcc.password && passVal) {
        ownerAcc.password = passVal;
      }
      ownerAcc.isAdmin = true;
      saveLocal();
      loginError?.classList.add("hidden");
      closeAuthModal();
      enterMessenger(ownerAcc);
      return;
    }

    const found = state.registeredUsers.find(u =>
      ((u.phone && normalizePhone(u.phone) === normPhone) || u.username === rawId) &&
      u.password === passVal
    );
    if (!found) {
      if (loginError) {
        loginError.textContent = "Telefon nömrəsi / istifadəçi adı və ya parol yanlışdır.";
        loginError.classList.remove("hidden");
      }
      return;
    }
    loginError?.classList.add("hidden");
    closeAuthModal();
    enterMessenger(found);
  }

  function handleSendOtp() {
    const resetError = document.getElementById("reset-error");
    const otpNotice = document.getElementById("otp-delivery-notice");
    const phone = normalizePhone(document.getElementById("reset-phone")?.value);

    if (!isValidPhone(phone)) {
      if (resetError) {
        resetError.textContent = "Əvvəlcə düzgün telefon nömrəsi yazın.";
        resetError.classList.remove("hidden");
      }
      return;
    }

    const targetUser = state.registeredUsers.find(u => normalizePhone(u.phone) === phone);
    if (!targetUser) {
      if (resetError) {
        resetError.textContent = "Bu telefon nömrəsi ilə qeydiyyatlı hesab tapılmadı.";
        resetError.classList.remove("hidden");
      }
      return;
    }

    resetError?.classList.add("hidden");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    state.pendingOtp = {
      phone: phone,
      code: code,
      expiresAt: Date.now() + 5 * 60 * 1000
    };
    if (otpNotice) {
      otpNotice.innerHTML = "<strong>" + escapeHtml(phone) + "</strong> nömrəsinə doğrulama kodu göndərildi: <strong>" + code + "</strong> (5 dəqiqə etibarlıdır).";
      otpNotice.classList.remove("hidden");
    }
  }

  function handleConfirmReset() {
    const resetError = document.getElementById("reset-error");
    const otpNotice = document.getElementById("otp-delivery-notice");
    const phone = normalizePhone(document.getElementById("reset-phone")?.value);
    const code = String(document.getElementById("reset-otp-input")?.value || "").trim();
    const newPass = String(document.getElementById("reset-new-password")?.value || "").trim();

    if (!state.pendingOtp || Date.now() > state.pendingOtp.expiresAt) {
      if (resetError) {
        resetError.textContent = "Doğrulama kodunun vaxtı bitib və ya göndərilməyib.";
        resetError.classList.remove("hidden");
      }
      return;
    }
    if (state.pendingOtp.phone !== phone || state.pendingOtp.code !== code) {
      if (resetError) {
        resetError.textContent = "Doğrulama kodu və ya telefon nömrəsi uyğun gəlmir.";
        resetError.classList.remove("hidden");
      }
      return;
    }
    if (newPass.length < 6) {
      if (resetError) {
        resetError.textContent = "Yeni parol ən azı 6 simvol olmalıdır.";
        resetError.classList.remove("hidden");
      }
      return;
    }

    const targetUser = state.registeredUsers.find(u => normalizePhone(u.phone) === phone);
    if (!targetUser) {
      if (resetError) {
        resetError.textContent = "Hesab tapılmadı.";
        resetError.classList.remove("hidden");
      }
      return;
    }

    targetUser.password = newPass;
    state.pendingOtp = null;
    resetError?.classList.add("hidden");
    otpNotice?.classList.add("hidden");
    saveLocal();

    const otpInp = document.getElementById("reset-otp-input");
    const passInp = document.getElementById("reset-new-password");
    const loginIdInp = document.getElementById("login-identifier");
    if (otpInp) otpInp.value = "";
    if (passInp) passInp.value = "";
    showAuthSection("login");
    if (loginIdInp) loginIdInp.value = phone;
    alert("Parol yeniləndi. İndi yeni parolla daxil ola bilərsiniz.");
  }

  function processGameCommand(rawText) {
    const lower = String(rawText || "").toLowerCase().trim();

    if (state.mathChallenge && /^\d+$/.test(lower)) {
      const ans = Number(lower);
      if (ans === state.mathChallenge.answer) {
        state.gameScore += 20;
        const expr = state.mathChallenge.expr;
        state.mathChallenge = null;
        saveLocal();
        return "🧮 Düzgündür! (" + expr + " = " + ans + ") → +20 xal | Cəmi: " + state.gameScore;
      }
    }

    if (lower === "/zar") {
      const dice = Math.floor(Math.random() * 6) + 1;
      state.gameScore += dice;
      saveLocal();
      return "🎲 Zər: " + dice + " | Xal: " + state.gameScore;
    }

    if (lower === "/qepik") {
      return "🪙 Qəpik: " + (Math.random() > 0.5 ? "Yazı" : "Tura");
    }

    if (lower === "/sual") {
      return "🦖 Dino-Fakt: " + DINO_FACTS[Math.floor(Math.random() * DINO_FACTS.length)];
    }

    if (lower === "/riyaziyyat") {
      const a = Math.floor(Math.random() * 25) + 5;
      const b = Math.floor(Math.random() * 25) + 5;
      state.mathChallenge = { expr: a + " + " + b, answer: a + b };
      return "🧮 Misal: " + a + " + " + b + " = ? (Cavabı rəqəmlə yazın, +20 xal)";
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
      return "🎡 Rulet: " + win.label + " | Xal: " + state.gameScore;
    }

    if (lower === "/daş" || lower === "/das" || lower === "/kağız" || lower === "/kagiz" || lower === "/qayçı" || lower === "/qayci") {
      const userMove = (lower === "/daş" || lower === "/das") ? "Daş" : (lower === "/kağız" || lower === "/kagiz") ? "Kağız" : "Qayçı";
      const opts = ["Daş", "Kağız", "Qayçı"];
      const botMove = opts[Math.floor(Math.random() * 3)];
      if (userMove === botMove) return "⚔️ " + userMove + " vs " + botMove + " — Heç-heçə!";
      const won =
        (userMove === "Daş" && botMove === "Qayçı") ||
        (userMove === "Kağız" && botMove === "Daş") ||
        (userMove === "Qayçı" && botMove === "Kağız");
      if (won) {
        state.gameScore += 15;
        saveLocal();
        return "🏆 " + userMove + " vs " + botMove + " — Qalib gəldin! (+15 xal | " + state.gameScore + ")";
      }
      return "🤖 " + userMove + " vs " + botMove + " — Bot qalib gəldi!";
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
        return "🎉 Tapdın! Rəqəm " + found + " idi (+30 xal | " + state.gameScore + "). Yeni rəqəm tutuldu!";
      }
      return "❌ " + guess + " deyil — " + (guess < state.secretNumber ? "daha BÖYÜK" : "daha KİÇİK") + " rəqəm yoxla.";
    }

    return null;
  }

  function refreshAdminPanel() {
    const adminUserSelect = document.getElementById("admin-user-select");
    const adminPlanSelect = document.getElementById("admin-plan-select");
    const listBox = document.getElementById("admin-users-list");
    if (!adminUserSelect || !adminPlanSelect) return;

    const cur = adminUserSelect.value;
    adminUserSelect.innerHTML = state.registeredUsers
      .map(u => '<option value="' + escapeHtml(u.username) + '">@' + escapeHtml(u.username) + '</option>')
      .join("");
    if (cur && state.registeredUsers.some(u => u.username === cur)) adminUserSelect.value = cur;

    const selAcc = state.registeredUsers.find(u => u.username === adminUserSelect.value) || state.registeredUsers[0];
    if (selAcc) adminPlanSelect.value = selAcc.plan || "free";

    if (listBox) {
      listBox.innerHTML = state.registeredUsers
        .map(u => '<div class="user-item-pill"><strong>@' + escapeHtml(u.username) + '</strong> • ' + escapeHtml(u.phone || "nömrəsiz") + ' • ' + escapeHtml(u.plan) + (u.banned ? " • BLOKLU" : "") + '</div>')
        .join("");
    }
  }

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
    if (scoreEl) scoreEl.textContent = "🏆 " + state.gameScore;
    if (!limitEl || !badgeEl) return;

    if (state.plan === "free") {
      badgeEl.classList.add("hidden");
      badgeEl.innerHTML = "";
      limitEl.textContent = "Pulsuz • " + state.gameScore + " xal";
    } else if (state.plan === "pro2") {
      badgeEl.classList.remove("hidden");
      badgeEl.innerHTML = getBadgeHtml("pro2");
      limitEl.textContent = "$2 (" + counts.total + "/2) • " + state.gameScore + " xal";
    } else {
      badgeEl.classList.remove("hidden");
      badgeEl.innerHTML = getBadgeHtml("ultra5");
      limitEl.textContent = "$5 (" + counts.channels + "/5, " + counts.groups + "/1) • " + state.gameScore + " xal";
    }
  }

  function chooseSubscriptionPlan(plan) {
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
      text: "Abunəlik sorğusu: " + planText,
      time: nowTime(),
      destruct: false,
      out: true,
      reactions: {}
    };

    if (!state.messages[dmId]) state.messages[dmId] = [];
    state.messages[dmId].push(msg);
    saveLocal();

    state.activeRoomId = dmId;
    showMobileChat();
    renderAll();

    const notice = document.getElementById("redirect-notice");
    if (notice) {
      notice.innerHTML = "<strong>@" + OWNER_DINOGRAM_USERNAME + "</strong> söhbətinə yönləndirildi (" + planText + ").";
      notice.classList.remove("hidden");
    }
  }

  function submitCreateRoom() {
    const createError = document.getElementById("create-error");
    const kind = document.getElementById("room-kind-select")?.value || "channel";
    const title = String(document.getElementById("room-title-input")?.value || "").trim();

    if (!title) {
      if (createError) {
        createError.textContent = "Ad daxil edin.";
        createError.classList.remove("hidden");
      }
      return;
    }

    const chk = canCreateRoom(kind);
    if (!chk.ok) {
      if (createError) {
        createError.textContent = chk.msg;
        createError.classList.remove("hidden");
      }
      return;
    }

    const newId = kind + "_" + Date.now();
    state.rooms.unshift({
      id: newId,
      title: title,
      kind: kind,
      owner: state.user ? state.user.username : null,
      preview: (kind === "channel" ? "Kanal" : "Qrup") + " yaradıldı",
      time: nowTime()
    });

    state.messages[newId] = [{
      id: Date.now() + Math.random(),
      author: state.user ? "@" + state.user.username : "@qonaq",
      badge: state.plan,
      text: title + " yaradıldı.",
      time: nowTime(),
      destruct: false,
      out: true,
      reactions: {}
    }];

    saveLocal();
    state.activeRoomId = newId;
    document.getElementById("create-modal")?.classList.add("hidden");
    showMobileChat();
    renderAll();
  }

  function renderStatuses() {
    const ticker = document.getElementById("status-ticker");
    if (!ticker) return;
    if (!state.statuses.length) {
      ticker.innerHTML = '<span class="status-empty">Status yazmaq üçün yuxarıya toxun</span>';
      return;
    }
    ticker.innerHTML = state.statuses
      .slice(0, 8)
      .map(s => '<span class="status-chip"><strong>' + escapeHtml(s.username) + '</strong> ' + getBadgeHtml(s.badge) + ': ' + escapeHtml(s.text) + '</span>')
      .join("");
  }

  function renderChatList() {
    const listEl = document.getElementById("chat-list");
    if (!listEl) return;
    const q = String(document.getElementById("chat-search")?.value || "").trim().toLowerCase();

    const filtered = state.rooms.filter(r => {
      const matchText = r.title.toLowerCase().includes(q) || String(r.preview || "").toLowerCase().includes(q);
      const matchTab = state.activeFilter === "all" || r.kind === state.activeFilter;
      return matchText && matchTab;
    });

    listEl.innerHTML = filtered
      .map(room => {
        const active = room.id === state.activeRoomId ? "active" : "";
        const code = room.title.replace(/[^A-Za-z0-9əüöğıçşƏÜÖĞIÇŞ]/g, "").slice(0, 2).toUpperCase() || "DG";
        return (
          '<div class="tg-chat-row ' + active + '" data-action="select-room" data-room="' + escapeHtml(room.id) + '">' +
            '<div class="tg-avatar">' + escapeHtml(code) + '</div>' +
            '<div class="chat-row-body">' +
              '<div class="chat-row-top">' +
                '<span class="chat-row-title">' + escapeHtml(room.title) + '</span>' +
                '<span class="chat-row-time">' + escapeHtml(room.time || "") + '</span>' +
              '</div>' +
              '<div class="chat-row-sub">' + escapeHtml(room.preview || "") + '</div>' +
            '</div>' +
          '</div>'
        );
      })
      .join("");
  }

  function setReply(author, text) {
    state.replyingTo = { author: author, text: String(text || "").slice(0, 80) };
    const aEl = document.getElementById("reply-author-label");
    const tEl = document.getElementById("reply-text-label");
    if (aEl) aEl.textContent = author;
    if (tEl) tEl.textContent = text || "Media";
    document.getElementById("reply-preview-bar")?.classList.remove("hidden");
    document.getElementById("msg-text-input")?.focus();
  }

  function clearReply() {
    state.replyingTo = null;
    document.getElementById("reply-preview-bar")?.classList.add("hidden");
  }

  function buildEmojiPicker() {
    const emojiPicker = document.getElementById("emoji-picker");
    if (!emojiPicker) return;
    emojiPicker.innerHTML = EMOJI_LIST
      .map(em => '<button type="button" class="emoji-btn" data-action="pick-emoji" data-emoji="' + em + '">' + em + '</button>')
      .join("");
  }

  function sendMessage(extra) {
    const opts = extra || {};
    const msgTextInput = document.getElementById("msg-text-input");
    const raw = opts.text !== undefined ? String(opts.text) : String(msgTextInput?.value || "").trim();
    const hasMedia = Boolean(opts.imageUrl || opts.videoUrl);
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
      replyTo: state.replyingTo ? Object.assign({}, state.replyingTo) : null,
      imageUrl: opts.imageUrl || null,
      videoUrl: opts.videoUrl || null,
      time: nowTime(),
      destruct: destruct,
      out: true,
      reactions: {}
    };

    clearReply();
    if (!state.messages[state.activeRoomId]) state.messages[state.activeRoomId] = [];
    state.messages[state.activeRoomId].push(msg);

    const roomObj = state.rooms.find(r => r.id === state.activeRoomId);
    if (roomObj) {
      roomObj.preview = finalText || (opts.imageUrl ? "📷 Şəkil" : "🎥 Video");
      roomObj.time = msg.time;
    }

    saveLocal();
    if (opts.text === undefined && msgTextInput) msgTextInput.value = "";
    renderChatList();
    renderMessages();
  }

  function renderMessages() {
    const room = state.rooms.find(r => r.id === state.activeRoomId) || state.rooms[0];
    const titleEl = document.getElementById("room-title");
    const avatarEl = document.getElementById("room-avatar");
    const list = document.getElementById("messages-list");
    if (!titleEl || !list || !room) return;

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
          ? '<div class="tg-quote"><strong>' + escapeHtml(m.replyTo.author) + '</strong>: ' + escapeHtml(m.replyTo.text) + '</div>'
          : "";
        const img = m.imageUrl ? '<img class="tg-media" src="' + escapeHtml(m.imageUrl) + '" alt="Şəkil" />' : "";
        const vid = m.videoUrl ? '<video class="tg-media" src="' + escapeHtml(m.videoUrl) + '" controls></video>' : "";
        const tick = m.out ? " ✓✓" : "";

        const reacts = m.reactions || {};
        const reactHtml = Object.keys(reacts).length
          ? '<div class="react-chip-row">' + Object.entries(reacts).map(pair => '<span class="react-chip">' + pair[0] + ' ' + pair[1] + '</span>').join("") + '</div>'
          : "";

        return (
          '<div class="tg-msg-row ' + side + '">' +
            '<div class="tg-bubble">' +
              '<div class="tg-sender"><span>' + escapeHtml(m.author) + '</span>' + getBadgeHtml(m.badge) + '</div>' +
              quote +
              (m.text ? '<div>' + escapeHtml(m.text) + '</div>' : "") +
              img +
              vid +
              reactHtml +
              '<div class="tg-meta-foot"><span>' + (m.destruct ? "⏱ " : "") + escapeHtml(m.time) + tick + '</span></div>' +
            '</div>' +
            '<div class="tg-msg-actions">' +
              '<button type="button" class="tiny-action" data-action="msg-reply" data-idx="' + idx + '">Cavabla</button>' +
              '<button type="button" class="tiny-action" data-action="msg-like" data-idx="' + idx + '">❤️</button>' +
              '<button type="button" class="tiny-action" data-action="msg-del" data-idx="' + idx + '">Sil</button>' +
            '</div>' +
          '</div>'
        );
      })
      .join("");

    list.scrollTop = list.scrollHeight;
  }

  function renderAll() {
    updateBadges();
    renderStatuses();
    renderChatList();
    renderMessages();
  }

  // MƏRKƏZLƏŞDİRİLMİŞ KLİK İDARƏSİ
  document.addEventListener("click", function (event) {
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;

    const action = actionEl.getAttribute("data-action");
    const msgs = state.messages[state.activeRoomId] || [];
    const idx = Number(actionEl.getAttribute("data-idx"));

    switch (action) {
      case "open-auth":
        openAuthModal();
        break;
      case "close-auth":
        closeAuthModal();
        break;
      case "auth-tab-login":
        showAuthSection("login");
        break;
      case "auth-tab-reg":
        showAuthSection("register");
        break;
      case "auth-tab-forgot":
        showAuthSection("forgot");
        break;
      case "submit-login":
        handleLoginSubmit();
        break;
      case "submit-register":
        handleRegisterSubmit();
        break;
      case "send-otp":
        handleSendOtp();
        break;
      case "confirm-reset":
        handleConfirmReset();
        break;
      case "toggle-theme":
        applyTheme(state.theme === "black" ? "white" : "black");
        break;
      case "open-sub":
        document.getElementById("redirect-notice")?.classList.add("hidden");
        document.getElementById("sub-modal")?.classList.remove("hidden");
        break;
      case "close-sub":
        document.getElementById("sub-modal")?.classList.add("hidden");
        break;
      case "choose-plan":
        chooseSubscriptionPlan(actionEl.getAttribute("data-plan"));
        break;
      case "open-create":
        document.getElementById("create-error")?.classList.add("hidden");
        {
          const inp = document.getElementById("room-title-input");
          if (inp) inp.value = "";
        }
        document.getElementById("create-modal")?.classList.remove("hidden");
        break;
      case "close-create":
        document.getElementById("create-modal")?.classList.add("hidden");
        break;
      case "submit-create-room":
        submitCreateRoom();
        break;
      case "open-admin":
        {
          const st = document.getElementById("admin-status-msg");
          if (st) st.textContent = "";
          refreshAdminPanel();
          document.getElementById("admin-modal")?.classList.remove("hidden");
        }
        break;
      case "close-admin":
        document.getElementById("admin-modal")?.classList.add("hidden");
        break;
      case "admin-save-plan":
        {
          const uname = document.getElementById("admin-user-select")?.value;
          const chosenPlan = document.getElementById("admin-plan-select")?.value;
          const target = state.registeredUsers.find(u => u.username === uname);
          if (target) {
            target.plan = chosenPlan;
            if (state.user && state.user.username === uname) {
              state.plan = chosenPlan;
              state.user.plan = chosenPlan;
            }
            saveLocal();
            const st = document.getElementById("admin-status-msg");
            if (st) st.textContent = "@" + uname + " planı yeniləndi.";
            updateBadges();
            refreshAdminPanel();
          }
        }
        break;
      case "admin-toggle-ban":
        {
          const uname = document.getElementById("admin-user-select")?.value;
          const target = state.registeredUsers.find(u => u.username === uname);
          const st = document.getElementById("admin-status-msg");
          if (!target || target.username === OWNER_DINOGRAM_USERNAME) {
            if (st) st.textContent = "Əsas admin bloklana bilməz.";
            return;
          }
          target.banned = !target.banned;
          saveLocal();
          if (st) st.textContent = target.banned ? "@" + uname + " bloklandı." : "@" + uname + " açıldı.";
          refreshAdminPanel();
        }
        break;
      case "admin-broadcast":
        {
          const inp = document.getElementById("admin-broadcast-input");
          const txt = String(inp?.value || "").trim();
          if (!txt) return;
          if (!state.messages.general) state.messages.general = [];
          state.messages.general.push({
            id: Date.now() + Math.random(),
            author: "@" + OWNER_DINOGRAM_USERNAME,
            badge: "ultra5",
            text: "📢 Elan: " + txt,
            time: nowTime(),
            destruct: false,
            out: false,
            reactions: {}
          });
          saveLocal();
          if (inp) inp.value = "";
          const st = document.getElementById("admin-status-msg");
          if (st) st.textContent = "Elan göndərildi.";
          if (state.activeRoomId === "general") renderMessages();
        }
        break;
      case "filter-folder":
        document.querySelectorAll(".folder-tab").forEach(t => t.classList.remove("active"));
        actionEl.classList.add("active");
        state.activeFilter = actionEl.getAttribute("data-filter") || "all";
        renderChatList();
        break;
      case "select-room":
        state.activeRoomId = actionEl.getAttribute("data-room") || "general";
        showMobileChat();
        renderAll();
        break;
      case "mobile-back":
        showMobileList();
        break;
      case "toggle-destruct":
        state.isSelfDestruct = !state.isSelfDestruct;
        document.getElementById("timer-toggle")?.classList.toggle("active-mode", state.isSelfDestruct);
        break;
      case "clear-room":
        state.messages[state.activeRoomId] = [];
        saveLocal();
        renderMessages();
        break;
      case "cancel-reply":
        clearReply();
        break;
      case "toggle-games":
        document.getElementById("game-bar")?.classList.toggle("hidden");
        document.getElementById("emoji-picker")?.classList.add("hidden");
        break;
      case "toggle-emoji":
        document.getElementById("emoji-picker")?.classList.toggle("hidden");
        document.getElementById("game-bar")?.classList.add("hidden");
        break;
      case "pick-emoji":
        {
          const em = actionEl.getAttribute("data-emoji") || "";
          const inp = document.getElementById("msg-text-input");
          if (inp) {
            inp.value += em;
            inp.focus();
          }
        }
        break;
      case "game-cmd":
        sendMessage({ text: actionEl.getAttribute("data-cmd") || "" });
        break;
      case "send-text":
        sendMessage();
        break;
      case "send-location":
        if (!navigator.geolocation) {
          sendMessage({ text: "Məkan dəstəklənmir." });
          return;
        }
        navigator.geolocation.getCurrentPosition(
          pos => {
            const lat = pos.coords.latitude.toFixed(5);
            const lon = pos.coords.longitude.toFixed(5);
            sendMessage({ text: "📍 " + lat + ", " + lon + " (https://maps.google.com/?q=" + lat + "," + lon + ")" });
          },
          () => sendMessage({ text: "Məkan icazəsi verilmədi." })
        );
        break;
      case "msg-reply":
        if (msgs[idx]) setReply(msgs[idx].author, msgs[idx].text);
        break;
      case "msg-like":
        if (msgs[idx]) {
          if (!msgs[idx].reactions) msgs[idx].reactions = {};
          msgs[idx].reactions["❤️"] = (msgs[idx].reactions["❤️"] || 0) + 1;
          saveLocal();
          renderMessages();
        }
        break;
      case "msg-del":
        if (state.messages[state.activeRoomId]) {
          state.messages[state.activeRoomId].splice(idx, 1);
          saveLocal();
          renderMessages();
        }
        break;
    }
  });

  // DİGƏR HADİSƏLƏR
  document.getElementById("chat-search")?.addEventListener("input", renderChatList);

  document.getElementById("status-input")?.addEventListener("keypress", function (e) {
    if (e.key === "Enter") {
      const txt = String(e.target.value || "").trim();
      if (!txt) return;
      state.statuses.unshift({
        username: state.user ? "@" + state.user.username : "@qonaq",
        badge: state.plan,
        text: txt
      });
      e.target.value = "";
      saveLocal();
      renderStatuses();
    }
  });

  document.getElementById("mood-select")?.addEventListener("change", function (e) {
    state.mood = e.target.value;
    const ml = document.getElementById("my-mood-label");
    const sub = document.getElementById("room-subtitle");
    if (ml) ml.textContent = state.mood;
    if (sub) sub.textContent = state.mood.toLowerCase() + " • /zar, /qepik, /tap, /rulet, /riyaziyyat";
  });

  document.getElementById("admin-user-select")?.addEventListener("change", function (e) {
    const acc = state.registeredUsers.find(u => u.username === e.target.value);
    const planSel = document.getElementById("admin-plan-select");
    if (acc && planSel) planSel.value = acc.plan || "free";
  });

  document.getElementById("msg-text-input")?.addEventListener("keypress", function (e) {
    if (e.key === "Enter") sendMessage();
  });

  document.getElementById("image-file-input")?.addEventListener("change", function (e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    sendMessage({ text: "Şəkil", imageUrl: URL.createObjectURL(f) });
    e.target.value = "";
  });

  document.getElementById("video-file-input")?.addEventListener("change", function (e) {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    sendMessage({ text: "Video", videoUrl: URL.createObjectURL(f) });
    e.target.value = "";
  });

  loadLocal();
  applyTheme(state.theme);
  buildEmojiPicker();
  autoGuestLogin();
  showMobileList();
})();