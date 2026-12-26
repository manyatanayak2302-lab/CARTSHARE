(() => {
  "use strict";
  const DB_KEY = "cartshare_rooms_v1";
  const SESSION_KEY = "cartshare_session_v1";
  const CHANNEL_NAME = "cartshare_sync_v1";
  const $ = (id) => document.getElementById(id);
  let currentUser = null, currentRoom = null, entryMode = "join", toastTimer;
  let channel = null;
  try { channel = new BroadcastChannel(CHANNEL_NAME); channel.onmessage = (event) => { if (event.data?.roomCode === currentRoom) render(); }; } catch (_) {}

  function readDB() {
    try { return JSON.parse(localStorage.getItem(DB_KEY)) || {}; } catch (_) { return {}; }
  }
  function writeDB(db) {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    if (channel && currentRoom) channel.postMessage({ roomCode: currentRoom, updatedAt: Date.now() });
  }
  function roomData() {
    const db = readDB();
    return currentRoom && db[currentRoom] ? db[currentRoom] : null;
  }
  function makeCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code;
    do { code = Array.from({length:6}, () => chars[Math.floor(Math.random()*chars.length)]).join(""); }
    while (readDB()[code]);
    return code;
  }
  function timeNow() { return new Date().toISOString(); }
  function addActivity(room, user, action, itemName = "") {
    room.activity = room.activity || [];
    room.activity.unshift({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()+Math.random()), user, action, itemName, time: timeNow() });
    room.activity = room.activity.slice(0, 35);
  }
  function showToast(message) {
    $("toast").textContent = message; $("toast").classList.add("show");
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $("toast").classList.remove("show"), 2400);
  }
  function showEntry() { $("welcomeView").classList.remove("hidden"); $("appView").classList.add("hidden"); }
  function showApp() { $("welcomeView").classList.add("hidden"); $("appView").classList.remove("hidden"); render(); }
  function enterRoom(code) {
    const db = readDB(), room = db[code];
    if (!room) { showToast("Room not found. Check the code and try again."); return; }
    if (!room.members.some(m => m.id === currentUser.id)) {
      room.members.push({ id: currentUser.id, name: currentUser.name, joinedAt: timeNow() });
      addActivity(room, currentUser.name, "joined the room");
    }
    currentRoom = code; db[code] = room; writeDB(db);
    localStorage.setItem(SESSION_KEY, JSON.stringify({user:currentUser, room:code}));
    showApp();
  }
  function createRoom() {
    const code = makeCode(), db = readDB();
    db[code] = { code, createdAt: timeNow(), createdBy: currentUser.name, members:[{id:currentUser.id,name:currentUser.name,joinedAt:timeNow()}], items:[], activity:[] };
    addActivity(db[code], currentUser.name, "created this room");
    currentRoom = code; writeDB(db);
    localStorage.setItem(SESSION_KEY, JSON.stringify({user:currentUser, room:code}));
    showApp(); showToast("Room created. Share the code with your group!");
  }
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function money(value) { return "₹" + Number(value || 0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2}); }
  function relativeTime(iso) {
    const seconds = Math.max(0, Math.floor((Date.now()-new Date(iso).getTime())/1000));
    if (seconds < 60) return "just now";
    if (seconds < 3600) return Math.floor(seconds/60)+"m ago";
    if (seconds < 86400) return Math.floor(seconds/3600)+"h ago";
    return Math.floor(seconds/86400)+"d ago";
  }
  function render() {
    const room = roomData(); if (!room) { showEntry(); return; }
    $("roomTitle").textContent = room.createdBy === currentUser.name ? "Your shopping room" : "Shared shopping room";
    $("roomSubtitle").textContent = "A shared space for " + room.members.length + (room.members.length === 1 ? " participant." : " participants.");
    $("roomCodeDisplay").textContent = room.code;
    $("memberCount").textContent = room.members.length;
    $("itemCount").textContent = room.items.length;
    const total = room.items.reduce((sum,item) => sum + item.price*item.qty, 0);
    const units = room.items.reduce((sum,item) => sum + item.qty, 0);
    $("grandTotal").textContent = money(total);
    $("totalItems").textContent = units + (units === 1 ? " item" : " items");
    $("cartHint").textContent = room.items.length ? "Added by your group · newest items at the bottom" : "Items added by your group appear here.";
    $("cartList").innerHTML = room.items.length ? room.items.map(item => `
      <div class="cart-item">
        <div class="item-main"><div class="item-check">✓</div><div><div class="item-name">${escapeHTML(item.name)}</div><div class="item-meta">Added by ${escapeHTML(item.addedBy)} · Qty ${item.qty}</div></div></div>
        <div class="item-price">${money(item.price*item.qty)}<small>${money(item.price)} each</small></div>
        <button class="remove-item" data-remove="${escapeHTML(item.id)}" aria-label="Remove ${escapeHTML(item.name)}" title="Remove item">×</button>
      </div>`).join("") : `<div class="empty-state"><div class="empty-illustration">🛒</div><h3>Your cart is waiting.</h3><p>Add the first item and let the group take it from there.</p></div>`;
    $("memberList").innerHTML = room.members.map(member => `<div class="member-row"><div class="avatar">${escapeHTML(member.name.trim().charAt(0).toUpperCase())}</div><div><div class="member-name">${escapeHTML(member.name)}</div><div class="member-role">${member.id === room.members[0]?.id ? "Room creator" : "Participant"}</div></div>${member.id===currentUser.id?'<span class="you-tag">YOU</span>':''}</div>`).join("");
    $("activityList").innerHTML = room.activity.length ? room.activity.slice(0,12).map(entry => {
      const verb = entry.action === "added an item" ? `added <strong>${escapeHTML(entry.itemName)}</strong>` : entry.action === "removed an item" ? `removed <strong>${escapeHTML(entry.itemName)}</strong>` : escapeHTML(entry.action);
      const icon = entry.action.includes("added") ? "+" : entry.action.includes("removed") ? "−" : "↗";
      return `<div class="activity-row"><div class="activity-icon">${icon}</div><div><div class="activity-text"><strong>${escapeHTML(entry.user)}</strong> ${verb}</div><div class="activity-time">${relativeTime(entry.time)}</div></div></div>`;
    }).join("") : '<p class="empty-activity">Room activity will show up here.</p>';
  }

  $("entryForm").addEventListener("submit", e => {
    e.preventDefault();
    const name = $("userName").value.trim();
    if (!name) return;
    currentUser = { id: (crypto.randomUUID ? crypto.randomUUID() : "u"+Date.now()), name };
    $("roomFormArea").classList.remove("hidden");
    $("showCreate").disabled = false; $("showJoin").disabled = false;
    $("roomInputLabel").textContent = "Room code";
    $("roomFormHint").textContent = "Create a new room or enter a code shared with you.";
    showToast("Welcome, " + name + "!");
  });
  $("showCreate").addEventListener("click", () => {
    if (!currentUser) { $("userName").focus(); showToast("Enter your name first."); return; }
    createRoom();
  });
  $("showJoin").addEventListener("click", () => {
    if (!currentUser) { $("userName").focus(); showToast("Enter your name first."); return; }
    entryMode = "join"; $("roomFormArea").classList.remove("hidden"); $("roomInputLabel").textContent = "Room code";
    $("roomFormHint").textContent = "Ask a group member for their room code."; $("roomCode").focus();
  });
  $("roomForm").addEventListener("submit", e => { e.preventDefault(); if (!currentUser) {showToast("Enter your name first.");return;} const code=$("roomCode").value.trim().toUpperCase(); if(code.length<4){showToast("Enter a valid room code.");return;} enterRoom(code); });
  $("addItemForm").addEventListener("submit", e => {
    e.preventDefault(); const name=$("itemName").value.trim(), price=Number($("itemPrice").value), qty=Number($("itemQty").value);
    if (!name || !Number.isFinite(price) || price<0 || !Number.isInteger(qty) || qty<1 || qty>99) {showToast("Please enter a valid item, price and quantity.");return;}
    const db=readDB(), room=db[currentRoom]; if(!room)return;
    const item={id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),name,price,qty,addedBy:currentUser.name,addedById:currentUser.id,createdAt:timeNow()};
    room.items.push(item); addActivity(room,currentUser.name,"added an item",name); db[currentRoom]=room; writeDB(db);
    $("itemName").value=""; $("itemPrice").value=""; $("itemQty").value="1"; $("itemName").focus(); render();
  });
  $("cartList").addEventListener("click", e => {
    const button=e.target.closest("[data-remove]"); if(!button)return;
    const db=readDB(),room=db[currentRoom]; if(!room)return;
    const item=room.items.find(i=>i.id===button.dataset.remove); if(!item)return;
    room.items=room.items.filter(i=>i.id!==item.id); addActivity(room,currentUser.name,"removed an item",item.name); db[currentRoom]=room; writeDB(db); render();
  });
  $("clearCart").addEventListener("click", () => {
    const db=readDB(),room=db[currentRoom]; if(!room||!room.items.length){showToast("The cart is already empty.");return;}
    if(!confirm("Remove all items from this shared cart?"))return;
    room.items=[]; addActivity(room,currentUser.name,"cleared the cart"); db[currentRoom]=room; writeDB(db); render(); showToast("Cart cleared.");
  });
  $("copyRoomCode").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(currentRoom); showToast("Room code copied!"); }
    catch (_) { showToast("Room code: "+currentRoom); }
  });
  $("leaveRoom").addEventListener("click", () => {
    if(!confirm("Leave this room on this browser? The shared room and cart will remain available to others."))return;
    localStorage.removeItem(SESSION_KEY); currentRoom=null; currentUser=null; $("entryForm").reset(); $("roomCode").value=""; $("roomFormArea").classList.add("hidden"); showEntry();
  });
  $("printReceipt").addEventListener("click", () => {
    const room=roomData(); if(!room){showToast("No active room.");return;}
    if(!room.items.length){showToast("Add at least one item before generating a receipt.");return;}
    window.print();
  });
  window.addEventListener("storage", event => { if(event.key===DB_KEY && currentRoom) render(); });
  document.addEventListener("visibilitychange", () => { if(!document.hidden && currentRoom) render(); });

  // Restore this browser's last active room.
  try {
    const saved=JSON.parse(localStorage.getItem(SESSION_KEY));
    if(saved?.user && saved?.room && readDB()[saved.room]) { currentUser=saved.user; currentRoom=saved.room; showApp(); }
  } catch (_) {}
})();