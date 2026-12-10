(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

  // ---------- Settings ----------
  // Demo admin login from the design. Front-end only, so not secure.
  const ADMIN = { username: "admin", password: "admin123" };
  const USERS_KEY = "csdept_users";
  const SESSION_KEY = "csdept_session";

  const ROLES = {
    student: { label: "Student", idLabel: "Roll No" },
    staff: { label: "Staff", idLabel: "Staff ID" },
    hod: { label: "HOD", idLabel: "HOD ID" },
    admin: { label: "Admin" },
  };

  // Sample content for the feature cards. Replace with real data.
  const FEATURES = {
    circular: {
      title: "Circular",
      items: [
        { t: "Circular title 1", d: "Add circular details here." },
        { t: "Circular title 2", d: "Add circular details here." },
      ],
    },
    calendar: {
      title: "Academic Calendar",
      items: [
        { t: "Semester start", d: "Add date here." },
        { t: "Internal exams", d: "Add date here." },
        { t: "Semester exams", d: "Add date here." },
      ],
    },
    events: {
      title: "Events",
      items: [
        { t: "Event name 1", d: "Add date and venue here." },
        { t: "Event name 2", d: "Add date and venue here." },
      ],
    },
    announcement: {
      title: "University Announcement",
      items: [{ t: "Announcement 1", d: "Add announcement details here." }],
    },
    results: {
      title: "University Results",
      items: [{ t: "Result notice 1", d: "Add result details here." }],
    },
  };

  // ---------- Storage ----------
  const loadUsers = () => {
    try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; }
    catch { return {}; }
  };
  const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

  const getSession = () => {
    try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); }
    catch { return null; }
  };
  const setSession = (s) =>
    s ? sessionStorage.setItem(SESSION_KEY, JSON.stringify(s)) : sessionStorage.removeItem(SESSION_KEY);

  // ---------- Elements ----------
  const authDialog = $("#authDialog");
  const featureDialog = $("#featureDialog");
  const authForm = $("#authForm");
  const authMsg = $("#authMsg");
  const authTitle = $("#authTitle");
  const loginBtn = $("#loginBtn");
  const userChip = $("#userChip");
  const modeSwitch = $("#modeSwitch");

  let role = "student";
  let mode = "login";

  // ---------- Auth form ----------
  const fieldHTML = (name, label, type = "text", autocomplete = "off") => `
    <label>${label}
      <input name="${name}" type="${type}" autocomplete="${autocomplete}" required>
    </label>`;

  function renderForm() {
    const r = ROLES[role];
    let html = "";

    if (role === "admin") {
      html += fieldHTML("username", "Username", "text", "username");
      html += fieldHTML("password", "Password", "password", "current-password");
    } else if (mode === "register") {
      html += fieldHTML("name", "Name");
      html += fieldHTML("id", r.idLabel);
      html += fieldHTML("dob", "Date of birth", "date");
    } else {
      html += fieldHTML("id", r.idLabel);
      html += fieldHTML("dob", "Date of birth", "date");
    }

    const action = mode === "register" && role !== "admin" ? "Register" : "Login";
    html += `<button class="btn" type="submit">${action}</button>`;

    authForm.innerHTML = html;
    authTitle.textContent = role === "admin" ? "Admin login" : `${r.label} ${action.toLowerCase()}`;

    modeSwitch.hidden = role === "admin";
    $$(".tab").forEach((t) => t.setAttribute("aria-pressed", String(t.dataset.role === role)));
    $$(".mode").forEach((m) => m.setAttribute("aria-pressed", String(m.dataset.mode === mode)));
    setMsg("");
  }

  function setMsg(text, ok = false) {
    authMsg.textContent = text;
    authMsg.classList.toggle("ok", ok);
  }

  function openAuth(message = "") {
    renderForm();
    if (message) setMsg(message);
    if (!authDialog.open) authDialog.showModal();
  }

  function onSuccess(name) {
    setSession({ role, name });
    updateNav();
    setMsg(`Welcome, ${name}.`, true);
    setTimeout(() => authDialog.open && authDialog.close(), 900);
  }

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(authForm));
    const values = Object.values(data);
    if (values.some((v) => !String(v).trim())) {
      setMsg("Please fill in all the fields.");
      return;
    }

    // Admin
    if (role === "admin") {
      if (data.username.trim() === ADMIN.username && data.password === ADMIN.password) {
        onSuccess("Admin");
      } else {
        setMsg("Wrong username or password.");
      }
      return;
    }

    const users = loadUsers();
    users[role] = users[role] || {};
    const key = data.id.trim().toUpperCase();

    // Register
    if (mode === "register") {
      if (users[role][key]) {
        setMsg(`This ${ROLES[role].idLabel} is already registered. Use Login.`);
        return;
      }
      users[role][key] = { name: data.name.trim(), dob: data.dob };
      saveUsers(users);
      mode = "login";
      renderForm();
      setMsg("Registered. Now login with your ID and date of birth.", true);
      return;
    }

    // Login
    const user = users[role][key];
    if (!user) {
      setMsg(`${ROLES[role].idLabel} not found. Please register first.`);
    } else if (user.dob !== data.dob) {
      setMsg("Date of birth does not match.");
    } else {
      onSuccess(user.name);
    }
  });

  $$(".tab").forEach((t) =>
    t.addEventListener("click", () => {
      role = t.dataset.role;
      renderForm();
    })
  );

  $$(".mode").forEach((m) =>
    m.addEventListener("click", () => {
      mode = m.dataset.mode;
      renderForm();
    })
  );

  // ---------- Navbar ----------
  function updateNav() {
    const s = getSession();
    if (s) {
      userChip.hidden = false;
      userChip.textContent = `${ROLES[s.role].label}: ${s.name}`;
      loginBtn.textContent = "Logout";
    } else {
      userChip.hidden = true;
      loginBtn.textContent = "Login";
    }
  }

  loginBtn.addEventListener("click", () => {
    if (getSession()) {
      setSession(null);
      updateNav();
    } else {
      mode = "login";
      openAuth();
    }
  });

  // ---------- Features ----------
  $$(".feature").forEach((card) =>
    card.addEventListener("click", () => {
      const f = FEATURES[card.dataset.feature];
      if (!getSession()) {
        mode = "login";
        openAuth(`Please login to view ${f.title}.`);
        return;
      }
      $("#featureTitle").textContent = f.title;
      const list = $("#featureList");
      list.innerHTML = "";
      f.items.forEach((item) => {
        const li = document.createElement("li");
        const strong = document.createElement("strong");
        const span = document.createElement("span");
        strong.textContent = item.t;
        span.textContent = item.d;
        li.append(strong, span);
        list.append(li);
      });
      featureDialog.showModal();
    })
  );

  // ---------- Dialog closing ----------
  [authDialog, featureDialog].forEach((dlg) => {
    $$("[data-close]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close(); // click on the dark backdrop
    });
  });

  // ---------- Init ----------
  $("#year").textContent = new Date().getFullYear();
  updateNav();
})();
