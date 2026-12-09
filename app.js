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

let currentUser = { name: "Qonaq", dino: "🦖", mood: "🟢 Onlayn" };
let currentRoom = "general";
let isSelfDestruct = false;

const authScreen = document.getElementById("auth-screen");
const appScreen = document.getElementById("app-screen");
const usernameInput = document.getElementById("username-input");
const joinBtn = document.getElementById("join-btn");
const messagesBox = document.getElementById("messages-box");
const messageInput = document.getElementById("message-input");
const sendBtn = document.getElementById("send-btn");

document.querySelectorAll(".dino-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".dino-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentUser.dino = btn.dataset.dino;
  });
});

joinBtn.addEventListener("click", () => {
  const name = usernameInput.value.trim();
  if (!name) return alert("Zəhmət olmasa adınızı yazın!");
  currentUser.name = name;
  document.getElementById("my-profile-badge").textContent = `${currentUser.dino} ${currentUser.name}`;
  authScreen.classList.add("hidden");
  appScreen.classList.remove("hidden");
  loadRoomMessages(currentRoom);
});

document.getElementById("menu-btn").addEventListener("click", () => {
  const html = document.documentElement;
  const isDark = html.getAttribute("data-theme") === "dark";
  html.setAttribute("data-theme", isDark ? "light" : "dark");
});

const timerBtn = document.getElementById("timer-toggle");
timerBtn.addEventListener("click", () => {
  isSelfDestruct = !isSelfDestruct;
  timerBtn.classList.toggle("active-timer", isSelfDestruct);
});

document.getElementById("sticker-btn").addEventListener("click", () => {
  document.getElementById("sticker-panel").classList.toggle("hidden");
});

document.querySelectorAll(".sticker").forEach(st => {
  st.addEventListener("click", () => {
    sendMessage(st.textContent, true);
    document.getElementById("sticker-panel").classList.add("hidden");
  });
});

document.getElementById("roar-btn").addEventListener("click", () => {
  sendMessage("/roar");
});

document.querySelectorAll(".chat-item").forEach(item => {
  item.addEventListener("click", () => {
    document.querySelectorAll(".chat-item").forEach(i => i.classList.remove("active"));
    item.classList.add("active");
    currentRoom = item.dataset.room;
    document.getElementById("room-title").textContent = item.querySelector(".chat-name").textContent;
    document.getElementById("room-avatar").textContent = item.querySelector(".avatar").textContent;
    loadRoomMessages(currentRoom);
  });
});

function sendMessage(customText = null, isSticker = false) {
  let text = customText ?? messageInput.value.trim();
  if (!text) return;

  if (text === "/zar") {
    const dice = Math.floor(Math.random() * 6) + 1;
    text = `🎲 Zər atdı və nəticə: **${dice}** düşdü!`;
  } else if (text === "/qepik") {
    const coin = Math.random() > 0.5 ? "Yazı (Rəqəm)" : "Tura (Gerb)";
    text = `🪙 Qəpik atdı: **${coin}**!`;
  } else if (text === "/roar") {
    text = `🦖 ROOOOAAAR! (${currentUser.name} nərildədi!)`;
    triggerShake();
  }

  const msgData = {
    sender: `${currentUser.dino} ${currentUser.name}`,
    text: text,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    destruct: isSelfDestruct || currentRoom === "secret",
    isSticker: isSticker
  };

  if (db) {
    push(ref(db, `rooms/${currentRoom}`), msgData);
  } else {
    renderMessage(msgData, true);
  }

  if (!customText) messageInput.value = "";
}

sendBtn.addEventListener("click", () => sendMessage());
messageInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") sendMessage();
});

function renderMessage(data, isMine = false) {
  const div = document.createElement("div");
  div.className = `message ${isMine ? "outgoing" : "incoming"}`;
  if (data.isSticker) div.style.fontSize = "38px";

  div.innerHTML = `
    ${!isMine ? `<div class="msg-sender">${data.sender}</div>` : ""}
    <div>${data.text}</div>
    <div class="msg-meta">${data.destruct ? "⏳ 10s • " : ""}${data.time} ✓✓</div>
  `;

  messagesBox.appendChild(div);
  messagesBox.scrollTop = messagesBox.scrollHeight;

  if (data.text.includes("ROOOOAAAR")) triggerShake();

  if (data.destruct) {
    setTimeout(() => {
      div.style.opacity = "0";
      setTimeout(() => div.remove(), 400);
    }, 10000);
  }
}

function loadRoomMessages(room) {
  messagesBox.innerHTML = `<div class="system-msg">Otaq: ${room.toUpperCase()} — Söhbət başladı</div>`;
  if (db) {
    onChildAdded(ref(db, `rooms/${room}`), (snapshot) => {
      const data = snapshot.val();
      const isMine = data.sender === `${currentUser.dino} ${currentUser.name}`;
      renderMessage(data, isMine);
    });
  }
}

function triggerShake() {
  appScreen.classList.add("shake-screen");
  setTimeout(() => appScreen.classList.remove("shake-screen"), 500);
}
