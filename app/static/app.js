const API_BASE = "";

const PALETTE = [
  { a: "#F2B84B", b: "#FF6B4A", glow: "242, 184, 75" },
  { a: "#6C86C7", b: "#9775FA", glow: "108, 134, 199" },
  { a: "#4CAF6D", b: "#2FD08A", glow: "76, 175, 109" },
  { a: "#FF6FA5", b: "#FF9E6D", glow: "255, 111, 165" },
  { a: "#5AC8E0", b: "#4C6EF5", glow: "90, 200, 224" },
  { a: "#C77DFF", b: "#7B5CFA", glow: "199, 125, 255" },
  { a: "#F2836B", b: "#E0524C", glow: "242, 131, 107" },
];

function paletteFor(slug) {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

const root = document.documentElement;
const glowField = document.getElementById("glowField");
const moodSwitch = document.getElementById("moodSwitch");
const moodIndicator = document.getElementById("moodIndicator");
const heroEyebrow = document.getElementById("heroEyebrow");
const heroTitle = document.getElementById("heroTitle");
const heroSub = document.getElementById("heroSub");
const trackGrid = document.getElementById("trackGrid");
const emptyState = document.getElementById("emptyState");
const emptyMsg = document.getElementById("emptyMsg");

const userTag = document.getElementById("userTag");
const adminDashToggle = document.getElementById("adminDashToggle");
const adminDashPanel = document.getElementById("adminDashPanel");
const adminDashClose = document.getElementById("adminDashClose");
const usersList = document.getElementById("usersList");
const loginsList = document.getElementById("loginsList");
const usersTab = document.getElementById("usersTab");
const loginsTab = document.getElementById("loginsTab");

const resetPanel = document.getElementById("resetPanel");
const resetClose = document.getElementById("resetClose");
const resetHeaderTitle = document.getElementById("resetHeaderTitle");
const resetForm = document.getElementById("resetForm");
const resetPasswordInput = document.getElementById("resetPasswordInput");
const resetMsg = document.getElementById("resetMsg");
let resetTargetUserId = null;

const adminToggle = document.getElementById("adminToggle");
const adminPanel = document.getElementById("adminPanel");
const adminClose = document.getElementById("adminClose");
const adminHeaderTitle = document.getElementById("adminHeaderTitle");
const authSection = document.getElementById("authSection");
const addForm = document.getElementById("addForm");
const logoutBtn = document.getElementById("logoutBtn");

const authTabBtns = document.querySelectorAll(".tab-btn");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginMsg = document.getElementById("loginMsg");
const signupMsg = document.getElementById("signupMsg");

const categoryInput = document.getElementById("categoryInput");
const categoryOptions = document.getElementById("categoryOptions");
const adminMsg = document.getElementById("adminMsg");

let categories = [];
let currentSlug = null;
let currentUser = null;

function getToken() {
  return localStorage.getItem("access_token");
}
function setToken(token) {
  localStorage.setItem("access_token", token);
}
function clearToken() {
  localStorage.removeItem("access_token");
}
function authHeaders() {
  const token = getToken();
  return token ? { Authorization: "Bearer " + token } : {};
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function applyMoodColors(slug) {
  const colors = slug ? paletteFor(slug) : PALETTE[0];
  root.style.setProperty("--mood-a", colors.a);
  root.style.setProperty("--mood-b", colors.b);
  root.style.setProperty("--mood-glow", colors.glow);
  root.style.setProperty("--mood-glow-b", hexToRgb(colors.b));
}

document.addEventListener("mousemove", (e) => {
  const x = (e.clientX / window.innerWidth - 0.5) * 24;
  const y = (e.clientY / window.innerHeight - 0.5) * 16;
  glowField.style.transform = `translate(${x}px, ${y}px)`;
});

function positionIndicator(btn) {
  if (!btn) return;
  moodIndicator.style.width = btn.offsetWidth + "px";
  moodIndicator.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
}

function renderCategoryTabs() {
  moodSwitch.querySelectorAll(".mood-btn").forEach((b) => b.remove());

  if (categories.length === 0) {
    moodSwitch.classList.add("hidden");
    return;
  }
  moodSwitch.classList.remove("hidden");

  categories.forEach((cat) => {
    const btn = document.createElement("button");
    btn.className = "mood-btn" + (cat.slug === currentSlug ? " active" : "");
    btn.dataset.slug = cat.slug;
    btn.type = "button";
    btn.setAttribute("role", "tab");
    btn.innerHTML = `${escapeHtml(cat.name)} <span class="count">${cat.track_count}</span>`;
    btn.addEventListener("click", () => setMood(cat.slug));
    moodSwitch.insertBefore(btn, moodIndicator);
  });

  const activeBtn = moodSwitch.querySelector(".mood-btn.active");
  requestAnimationFrame(() => positionIndicator(activeBtn));
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function setMood(slug) {
  currentSlug = slug;
  applyMoodColors(slug);

  const cat = categories.find((c) => c.slug === slug);
  heroEyebrow.textContent = "currently in";
  heroTitle.textContent = cat ? cat.name : "the mix";
  heroSub.textContent = cat
    ? `${cat.track_count} track${cat.track_count === 1 ? "" : "s"} the team's added`
    : "pick a mood, the team's picks live here";

  moodSwitch.querySelectorAll(".mood-btn").forEach((b) => {
    const active = b.dataset.slug === slug;
    b.classList.toggle("active", active);
    if (active) positionIndicator(b);
  });

  loadTracks();
}

window.addEventListener("resize", () => {
  const activeBtn = moodSwitch.querySelector(".mood-btn.active");
  if (activeBtn) positionIndicator(activeBtn);
});

function embedHeight(spotifyType) {
  return spotifyType === "track" ? 152 : 352;
}

let spotifyIframeAPI = null;
let activeControllers = [];
let pendingMounts = [];

window.onSpotifyIframeApiReady = (IFrameAPI) => {
  spotifyIframeAPI = IFrameAPI;
  pendingMounts.forEach((mount) => mountEmbed(mount.el, mount.uri, mount.height));
  pendingMounts = [];
};

function mountEmbed(el, uri, height) {
  if (!spotifyIframeAPI) {
    pendingMounts.push({ el, uri, height });
    return;
  }
  spotifyIframeAPI.createController(el, { uri, width: "100%", height }, (controller) => {
    controller._isPlaying = false;
    activeControllers.push(controller);
    controller.addListener("playback_update", (e) => {
      controller._isPlaying = !e.data.isPaused && !e.data.isBuffering;
      updateGlobalPlaybackState();
    });
  });
}

function updateGlobalPlaybackState() {
  const anyPlaying = activeControllers.some((c) => c._isPlaying);
  document.body.classList.toggle("is-playing", anyPlaying);
}

function destroyActiveControllers() {
  activeControllers.forEach((c) => {
    try {
      c.destroy();
    } catch (err) {
      /* controller already gone */
    }
  });
  activeControllers = [];
  pendingMounts = [];
  document.body.classList.remove("is-playing");
}

function renderTracks(tracks) {
  destroyActiveControllers();
  trackGrid.innerHTML = "";

  if (tracks.length === 0) {
    emptyState.classList.remove("hidden");
    emptyMsg.textContent = "no tracks here yet, be the first to add one.";
    return;
  }
  emptyState.classList.add("hidden");

  tracks.forEach((track, i) => {
    const card = document.createElement("div");
    card.className = "track-card";
    card.style.animationDelay = `${Math.min(i * 60, 420)}ms`;

    const embedHost = document.createElement("div");
    embedHost.className = "embed-host";
    card.appendChild(embedHost);

    const uri = `spotify:${track.spotify_type}:${track.spotify_id}`;
    mountEmbed(embedHost, uri, embedHeight(track.spotify_type));

    const meta = document.createElement("div");
    meta.className = "track-meta";

    const left = document.createElement("div");
    left.className = "track-meta-left";

    if (track.note) {
      const note = document.createElement("p");
      note.className = "track-note";
      note.textContent = track.note;
      left.appendChild(note);
    }

    if (track.added_by) {
      const owner = document.createElement("span");
      owner.className = "track-owner";
      owner.textContent = track.added_by;
      left.appendChild(owner);
    }

    meta.appendChild(left);

    const del = document.createElement("button");
    del.className = "track-delete";
    del.textContent = "×";
    del.title = "remove track";
    del.addEventListener("click", () => deleteTrack(track.id));
    meta.appendChild(del);

    card.appendChild(meta);
    trackGrid.appendChild(card);
  });
}

async function loadCategories() {
  const res = await fetch(API_BASE + "/categories/");
  categories = await res.json();

  if (categories.length === 0) {
    renderCategoryTabs();
    emptyState.classList.remove("hidden");
    emptyMsg.textContent = "no categories yet. log in and add the first track to start one.";
    heroTitle.textContent = "the mix";
    heroSub.textContent = "pick a mood, the team's picks live here";
    return;
  }

  if (!currentSlug || !categories.find((c) => c.slug === currentSlug)) {
    currentSlug = categories[0].slug;
  }
  renderCategoryTabs();
  setMood(currentSlug);
}

async function loadTracks() {
  if (!currentSlug) return;
  const res = await fetch(API_BASE + `/tracks/?category=${encodeURIComponent(currentSlug)}`);
  const tracks = await res.json();
  renderTracks(tracks);
}

async function deleteTrack(id) {
  if (!getToken()) {
    adminPanel.classList.remove("hidden");
    return;
  }
  const res = await fetch(API_BASE + `/tracks/${id}`, {
    method: "DELETE",
    headers: authHeaders(),
  });
  if (res.ok) {
    await loadCategories();
  } else if (res.status === 401) {
    handleLoggedOut();
  }
}

function refreshCategoryDatalist() {
  categoryOptions.innerHTML = "";
  categories.forEach((cat) => {
    const opt = document.createElement("option");
    opt.value = cat.name;
    categoryOptions.appendChild(opt);
  });
}

authTabBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    authTabBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    if (btn.dataset.tab === "login") {
      loginForm.classList.remove("hidden");
      signupForm.classList.add("hidden");
    } else {
      signupForm.classList.remove("hidden");
      loginForm.classList.add("hidden");
    }
  });
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  loginMsg.textContent = "";
  loginMsg.classList.remove("ok");

  const username = document.getElementById("loginUsername").value;
  const password = document.getElementById("loginPassword").value;

  const body = new URLSearchParams();
  body.append("username", username);
  body.append("password", password);

  try {
    const res = await fetch(API_BASE + "/auth/login", { method: "POST", body });
    const data = await res.json();

    if (!res.ok) {
      loginMsg.textContent = data.detail || "login failed";
      return;
    }

    setToken(data.access_token);
    const meRes = await fetch(API_BASE + "/auth/me", { headers: authHeaders() });
    const user = await meRes.json();
    await handleLoggedIn(user);
  } catch (err) {
    loginMsg.textContent = "could not reach the server";
  }
});

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  signupMsg.textContent = "";
  signupMsg.classList.remove("ok");

  const username = document.getElementById("signupUsername").value;
  const password = document.getElementById("signupPassword").value;

  try {
    const res = await fetch(API_BASE + "/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      signupMsg.textContent = typeof data.detail === "string" ? data.detail : "signup failed";
      return;
    }

    signupMsg.textContent = "account created, log in now";
    signupMsg.classList.add("ok");
    document.querySelector('.tab-btn[data-tab="login"]').click();
    document.getElementById("loginUsername").value = username;
  } catch (err) {
    signupMsg.textContent = "could not reach the server";
  }
});

logoutBtn.addEventListener("click", () => {
  handleLoggedOut();
  adminPanel.classList.add("hidden");
});

function handleLoggedOut() {
  clearToken();
  currentUser = null;
  userTag.classList.add("hidden");
  authSection.classList.remove("hidden");
  addForm.classList.add("hidden");
  adminHeaderTitle.textContent = "log in";
  adminDashToggle.classList.add("hidden");
  loginForm.reset();
}

async function handleLoggedIn(user) {
  currentUser = user;
  userTag.textContent = user.username;
  userTag.classList.remove("hidden");
  authSection.classList.add("hidden");
  addForm.classList.remove("hidden");
  adminHeaderTitle.textContent = "add a track";
  adminPanel.classList.add("hidden");
  adminDashToggle.classList.toggle("hidden", !user.is_admin);
  refreshCategoryDatalist();
  if (currentSlug) categoryInput.value = categories.find((c) => c.slug === currentSlug)?.name || "";
}

addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  adminMsg.textContent = "";
  adminMsg.classList.remove("ok");

  const spotify_url = document.getElementById("spotifyUrl").value;
  const category = categoryInput.value;
  const note = document.getElementById("noteInput").value;

  try {
    const res = await fetch(API_BASE + "/tracks/", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ spotify_url, category, note: note || null }),
    });
    const data = await res.json();

    if (!res.ok) {
      if (res.status === 401) {
        handleLoggedOut();
        adminMsg.textContent = "your session expired, log in again";
        return;
      }
      adminMsg.textContent = typeof data.detail === "string" ? data.detail : "could not add that track";
      return;
    }

    adminMsg.textContent = "added";
    adminMsg.classList.add("ok");
    document.getElementById("spotifyUrl").value = "";
    document.getElementById("noteInput").value = "";
    await loadCategories();
    setMood(data.category_slug);
  } catch (err) {
    adminMsg.textContent = "could not reach the server";
  }
});

adminToggle.addEventListener("click", () => {
  adminPanel.classList.remove("hidden");
});
adminClose.addEventListener("click", () => {
  adminPanel.classList.add("hidden");
});
adminPanel.addEventListener("click", (e) => {
  if (e.target === adminPanel) adminPanel.classList.add("hidden");
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") adminPanel.classList.add("hidden");
});

async function checkExistingSession() {
  if (!getToken()) return;
  const res = await fetch(API_BASE + "/auth/me", { headers: authHeaders() });
  if (res.ok) {
    const user = await res.json();
    await handleLoggedIn(user);
  } else {
    clearToken();
  }
}

function formatDate(iso) {
  if (!iso) return "never";
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
    " " + d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

async function loadUsersTab() {
  const res = await fetch(API_BASE + "/admin/users", { headers: authHeaders() });
  if (!res.ok) return;
  const users = await res.json();

  usersList.innerHTML = "";
  if (users.length === 0) {
    usersList.innerHTML = '<p class="dash-empty">no users yet</p>';
    return;
  }

  users.forEach((u) => {
    const row = document.createElement("div");
    row.className = "dash-row";

    const left = document.createElement("div");
    left.className = "dash-row-left";

    const nameRow = document.createElement("div");
    nameRow.className = "dash-row-name";
    nameRow.textContent = u.username;
    if (u.is_admin) {
      const badge = document.createElement("span");
      badge.className = "admin-badge";
      badge.textContent = "admin";
      nameRow.appendChild(badge);
    }
    left.appendChild(nameRow);

    const meta = document.createElement("div");
    meta.className = "dash-row-meta";
    meta.textContent = `joined ${formatDate(u.created_at)} · last login ${formatDate(u.last_login)}`;
    left.appendChild(meta);

    row.appendChild(left);

    const resetBtn = document.createElement("button");
    resetBtn.className = "dash-reset-btn";
    resetBtn.type = "button";
    resetBtn.textContent = "reset password";
    resetBtn.addEventListener("click", () => openResetPanel(u.id, u.username));
    row.appendChild(resetBtn);

    usersList.appendChild(row);
  });
}

async function loadLoginsTab() {
  const res = await fetch(API_BASE + "/admin/logins", { headers: authHeaders() });
  if (!res.ok) return;
  const events = await res.json();

  loginsList.innerHTML = "";
  if (events.length === 0) {
    loginsList.innerHTML = '<p class="dash-empty">no login activity yet</p>';
    return;
  }

  events.forEach((ev) => {
    const row = document.createElement("div");
    row.className = "dash-row";

    const left = document.createElement("div");
    left.className = "dash-row-left";

    const nameRow = document.createElement("div");
    nameRow.className = "dash-row-name";
    nameRow.textContent = ev.username_attempted;
    left.appendChild(nameRow);

    const meta = document.createElement("div");
    meta.className = "dash-row-meta";
    meta.textContent = `${formatDate(ev.created_at)}${ev.ip_address ? " · " + ev.ip_address : ""}`;
    left.appendChild(meta);

    row.appendChild(left);

    const statusTag = document.createElement("span");
    statusTag.className = "login-status " + (ev.success ? "success" : "failed");
    statusTag.textContent = ev.success ? "success" : "failed";
    row.appendChild(statusTag);

    loginsList.appendChild(row);
  });
}

function openResetPanel(userId, username) {
  resetTargetUserId = userId;
  resetHeaderTitle.textContent = `reset password for ${username}`;
  resetMsg.textContent = "";
  resetMsg.classList.remove("ok");
  resetForm.reset();
  resetPanel.classList.remove("hidden");
}

resetForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  resetMsg.textContent = "";
  resetMsg.classList.remove("ok");

  try {
    const res = await fetch(API_BASE + `/admin/users/${resetTargetUserId}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ new_password: resetPasswordInput.value }),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      resetMsg.textContent = typeof data.detail === "string" ? data.detail : "could not reset password";
      return;
    }

    resetMsg.textContent = "password updated";
    resetMsg.classList.add("ok");
    setTimeout(() => resetPanel.classList.add("hidden"), 900);
  } catch (err) {
    resetMsg.textContent = "could not reach the server";
  }
});

resetClose.addEventListener("click", () => resetPanel.classList.add("hidden"));
resetPanel.addEventListener("click", (e) => {
  if (e.target === resetPanel) resetPanel.classList.add("hidden");
});

document.querySelectorAll("[data-dashtab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-dashtab]").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const tab = btn.dataset.dashtab;
    usersTab.classList.toggle("hidden", tab !== "users");
    loginsTab.classList.toggle("hidden", tab !== "logins");
    if (tab === "users") loadUsersTab();
    if (tab === "logins") loadLoginsTab();
  });
});

adminDashToggle.addEventListener("click", () => {
  adminDashPanel.classList.remove("hidden");
  loadUsersTab();
});
adminDashClose.addEventListener("click", () => adminDashPanel.classList.add("hidden"));
adminDashPanel.addEventListener("click", (e) => {
  if (e.target === adminDashPanel) adminDashPanel.classList.add("hidden");
});

async function init() {
  applyMoodColors(null);
  await checkExistingSession();
  await loadCategories();
}

init();
