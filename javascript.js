// ─── CONFIG ─────────────────────────────────────────────
const BASE_URL = "/api";
  // ─── STATE ──────────────────────────────────────────────
  // Always read from localStorage so state survives page refresh
  function getUser() {
    try { return JSON.parse(localStorage.getItem("fh_user")); } catch { return null; }
  }
  function getToken() {
    return localStorage.getItem("fh_token");
  }
  function saveSession(user, token) {
    localStorage.setItem("fh_user", JSON.stringify(user));
    localStorage.setItem("fh_token", token);
  }
  function clearSession() {
    localStorage.removeItem("fh_user");
    localStorage.removeItem("fh_token");
  }

  // ─── NAV SCROLL ─────────────────────────────────────────
  window.addEventListener('scroll', () => {
    document.getElementById('navbar').style.padding = window.scrollY > 60 ? '14px 5%' : '20px 5%';
  });

  // ─── MOBILE NAV ─────────────────────────────────────────
  function toggleMobileNav() {
    document.getElementById('mobileNav').classList.toggle('open');
  }

  // ─── AUTH MODAL ─────────────────────────────────────────
  function openModal(tab = 'signup') {
    document.getElementById('authModal').classList.add('open');
    switchModalTab(tab);
  }
  function closeModal() {
    document.getElementById('authModal').classList.remove('open');
    clearFormErrors();
  }
  function closeModalOutside(e) {
    if (e.target === document.getElementById('authModal')) closeModal();
  }
  function switchModalTab(tab) {
    const isSignup = tab === 'signup';
    document.getElementById('signupForm').style.display = isSignup ? 'block' : 'none';
    document.getElementById('loginForm').style.display  = isSignup ? 'none'  : 'block';
    document.getElementById('signupTab').classList.toggle('active', isSignup);
    document.getElementById('loginTab').classList.toggle('active', !isSignup);
    document.getElementById('modalTitle').textContent = isSignup ? 'Get Started' : 'Welcome Back';
    document.getElementById('modalSub').textContent   = isSignup ? 'Join 2,400+ golfers making an impact.' : 'Sign in to your account.';
    clearFormErrors();
  }
  function clearFormErrors() {
    document.querySelectorAll('.form-error').forEach(el => el.classList.remove('visible'));
  }

  // ─── UPDATE NAV FOR LOGGED-IN STATE ─────────────────────
  function updateNavUI() {
    const user = getUser();
    const nameEl      = document.getElementById('navUserName');
    const logoutBtn   = document.getElementById('navLogoutBtn');
    const getStarted  = document.getElementById('navGetStarted');
    const dashWelcome = document.getElementById('dashWelcome');

    if (user) {
      nameEl.textContent  = user.name.split(' ')[0];
      nameEl.style.display    = 'inline';
      logoutBtn.style.display = 'inline';
      getStarted.style.display = 'none';
      if (dashWelcome) dashWelcome.textContent = `Welcome back, ${user.name.split(' ')[0]}`;
    } else {
      nameEl.style.display    = 'none';
      logoutBtn.style.display = 'none';
      getStarted.style.display = 'inline';
    }
  }

  function logout() {
    clearSession();
    updateNavUI();
    showScoreLoginPrompt();
    // Reset draw match display
    document.getElementById('matchResult').textContent = 'Log in to see your match';
    document.getElementById('matchDesc').textContent = '';
    showToast('👋 Logged Out', 'See you on the fairway.');
  }

  // ─── SIGNUP ─────────────────────────────────────────────
  async function handleSignup() {
    clearFormErrors();

    const firstName = document.getElementById('signupFirstName').value.trim();
    const lastName  = document.getElementById('signupLastName').value.trim();
    const email     = document.getElementById('signupEmail').value.trim();
    const password  = document.getElementById('signupPassword').value;

    // Basic client-side validation
    let valid = true;
    if (!email || !/\S+@\S+\.\S+/.test(email)) {
      document.getElementById('signupEmailErr').classList.add('visible');
      valid = false;
    }
    if (!password || password.length < 8) {
      document.getElementById('signupPassErr').classList.add('visible');
      valid = false;
    }
    if (!valid) return;

    const btn = document.getElementById('signupSubmitBtn');
    btn.innerHTML = '<span class="spinner"></span> Creating account…';
    btn.classList.add('btn-loading');

    try {
      const res = await fetch(`${BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: `${firstName} ${lastName}`.trim(), email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        // Show backend error message
        const errEl = document.getElementById('signupGeneralErr');
        errEl.textContent = data.message || data.error || 'Signup failed. Please try again.';
        errEl.classList.add('visible');
        return;
      }

      showToast('🎉 Welcome!', data.message || 'Account created. Please log in.');
      closeModal();
      // Auto-switch to login after signup
      setTimeout(() => openModal('login'), 400);

    } catch (err) {
      showToast('⚠️ Error', 'Could not reach the server. Is your backend running?', '⚠️', true);
    } finally {
      btn.innerHTML = 'Create Account';
      btn.classList.remove('btn-loading');
    }
  }

  // ─── LOGIN ──────────────────────────────────────────────
  async function handleLogin() {
    clearFormErrors();

    const email    = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value;

    const btn = document.getElementById('loginSubmitBtn');
    btn.innerHTML = '<span class="spinner"></span> Signing in…';
    btn.classList.add('btn-loading');

    try {
      const res = await fetch(`${BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (!res.ok) {
        const errEl = document.getElementById('loginErr');
        errEl.textContent = data.message || 'Invalid email or password.';
        errEl.classList.add('visible');
        return;
      }

      // ✅ Save token + user — matches your backend response shape:
      // { token, user: { id, name, email } }
      saveSession(data.user, data.token);
      updateNavUI();
      closeModal();
      showToast('✦ Welcome back!', `Good to see you, ${data.user.name.split(' ')[0]}.`);

      // Load their scores now that we have their ID
      loadScores();
      loadDrawAndMatch();

    } catch (err) {
      showToast('⚠️ Error', 'Could not reach the server. Is your backend running?', '⚠️', true);
    } finally {
      btn.innerHTML = 'Log In';
      btn.classList.remove('btn-loading');
    }
  }

  // ─── SCORES ─────────────────────────────────────────────
  function showScoreLoginPrompt() {
    document.getElementById('scoreLoginPrompt').style.display = 'block';
    document.getElementById('scoreInputArea').style.display = 'none';
    // restore placeholder rows
    document.getElementById('scoreList').innerHTML = `
      <div class="score-history-item"><span class="score-dt">24 Mar 2026</span><span class="score-num">32</span><span class="score-rank">Draw Ready</span></div>
      <div class="score-history-item"><span class="score-dt">17 Mar 2026</span><span class="score-num">28</span><span class="score-rank">Draw Ready</span></div>
      <div class="score-history-item"><span class="score-dt">09 Mar 2026</span><span class="score-num">35</span><span class="score-rank">Draw Ready</span></div>
      <div class="score-history-item"><span class="score-dt">02 Mar 2026</span><span class="score-num">30</span><span class="score-rank">Draw Ready</span></div>
      <div class="score-history-item"><span class="score-dt">22 Feb 2026</span><span class="score-num">27</span><span class="score-rank">Draw Ready</span></div>
    `;
  }

  async function loadScores() {
    const user = getUser();
    if (!user) { showScoreLoginPrompt(); return; }

    // Show input area when logged in
    document.getElementById('scoreLoginPrompt').style.display = 'none';
    document.getElementById('scoreInputArea').style.display = 'block';

    try {
      // GET /api/score/:user_id
      const res = await fetch(`${BASE_URL}/score/${user.id}`);
      const data = await res.json();

      if (!res.ok) {
        showToast('⚠️ Scores', 'Could not load scores.', '⚠️', true);
        return;
      }

      const list = document.getElementById('scoreList');

      if (!data || data.length === 0) {
        list.innerHTML = `<div style="opacity:0.5;font-size:0.88rem;padding:12px 0">No scores yet. Add your first round!</div>`;
        updateDashboardScores(0);
        return;
      }

      // Backend returns scores ordered by date DESC (latest first)
      // Fields: id, user_id, score, date
      list.innerHTML = data.map((s, i) => {
        const formattedDate = formatDate(s.date);
        const label = i === 0 ? 'Latest' : 'Draw Ready';
        return `
          <div class="score-history-item">
            <span class="score-dt">${formattedDate}</span>
            <span class="score-num">${s.score}</span>
            <span class="score-rank">${label}</span>
          </div>
        `;
      }).join('');

      updateDashboardScores(data.length);

    } catch (err) {
      showToast('⚠️ Network', 'Could not connect to server.', '⚠️', true);
    }
  }

  async function addScore() {
    const user = getUser();
    if (!user) { openModal('login'); return; }

    const scoreVal = parseInt(document.getElementById('scoreInput').value);
    const dateVal  = document.getElementById('scoreDateInput').value;

    if (!scoreVal || scoreVal < 1 || scoreVal > 45) {
      showToast('⚠️ Invalid Score', 'Score must be between 1 and 45.', '⚠️', true);
      return;
    }
    if (!dateVal) {
      showToast('⚠️ Date Required', 'Please select a round date.', '⚠️', true);
      return;
    }

    const btn = document.getElementById('addScoreBtn');
    btn.innerHTML = '<span class="spinner"></span> Saving…';
    btn.classList.add('btn-loading');

    try {
      // POST /api/score/add  — body: { user_id, score, date }
      const res = await fetch(`${BASE_URL}/score/add`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, score: scoreVal, date: dateVal })
      });

      const data = await res.json();

      if (!res.ok) {
        showToast('⚠️ Error', data.message || 'Could not save score.', '⚠️', true);
        return;
      }

      showToast('⛳ Score Added!', data.message || 'Score saved successfully.');
      document.getElementById('scoreInput').value = '';
      document.getElementById('scoreDateInput').valueAsDate = new Date();
      loadScores(); // refresh list

    } catch (err) {
      showToast('⚠️ Network', 'Could not connect to server.', '⚠️', true);
    } finally {
      btn.innerHTML = 'Add Score ✦';
      btn.classList.remove('btn-loading');
    }
  }

  function updateDashboardScores(count) {
    const valEl    = document.getElementById('dashScoreCount');
    const statusEl = document.getElementById('dashScoreStatus');
    if (valEl) valEl.textContent = `${count}/5`;
    if (statusEl) statusEl.textContent = count >= 5 ? 'Draw-eligible ✓' : `${5 - count} more to be eligible`;
  }

  // ─── DRAW ────────────────────────────────────────────────
  async function loadDrawAndMatch() {
    try {
      // GET /api/draw/latest
      const res = await fetch(`${BASE_URL}/draw/latest`);
      const data = await res.json();

      if (!res.ok || !data) return;

      // result_numbers is stored as comma-separated string: "12,28,35,7,41"
      const nums = data.result_numbers.split(',').map(n => parseInt(n.trim()));

      document.getElementById('b1').textContent = nums[0] ?? '—';
      document.getElementById('b2').textContent = nums[1] ?? '—';
      document.getElementById('b3').textContent = nums[2] ?? '—';
      document.getElementById('b4').textContent = nums[3] ?? '—';
      document.getElementById('b5').textContent = nums[4] ?? '—';

      // Format draw date
      if (data.date) {
        document.getElementById('drawTitle').textContent = `Draw — ${formatDate(data.date)}`;
      }

      // If user is logged in, calculate their match
      const user = getUser();
      if (user) {
        const scoreRes = await fetch(`${BASE_URL}/score/${user.id}`);
        const scores   = await scoreRes.json();

        if (scoreRes.ok && scores && scores.length > 0) {
          const userNums = scores.map(s => parseInt(s.score));
          const matchCount = nums.filter(n => userNums.includes(n)).length;
          showMatchResult(matchCount);
        }
      }

    } catch (err) {
      // silently fail — draw section degrades gracefully
    }
  }

  function showMatchResult(count) {
    const resultEl = document.getElementById('matchResult');
    const descEl   = document.getElementById('matchDesc');
    if (count >= 5) {
      resultEl.textContent = '5 / 5 Matched 🏆';
      descEl.textContent = 'JACKPOT — You win 40% of the prize pool!';
    } else if (count === 4) {
      resultEl.textContent = '4 / 5 Matched 🎉';
      descEl.textContent = 'Excellent! You win 35% of the prize pool.';
    } else if (count === 3) {
      resultEl.textContent = '3 / 5 Matched ✦';
      descEl.textContent = 'You win 25% of the prize pool!';
    } else if (count > 0) {
      resultEl.textContent = `${count} / 5 Matched`;
      descEl.textContent = 'Match 3 or more to win.';
    } else {
      resultEl.textContent = '0 / 5 Matched';
      descEl.textContent = 'No match this draw. Better luck next month!';
    }
  }

  function simulateDraw() {
    // Visual-only simulation (frontend)
    const nums = [];
    while (nums.length < 5) {
      const n = Math.floor(Math.random() * 45) + 1;
      if (!nums.includes(n)) nums.push(n);
    }
    ['b1','b2','b3','b4','b5'].forEach((id, i) => {
      const el = document.getElementById(id);
      el.style.transform = 'scale(0)';
      setTimeout(() => {
        el.textContent = nums[i];
        el.style.transform = 'scale(1)';
      }, i * 120);
    });
  }

  // ─── ADMIN — RUN ACTUAL DRAW via backend ─────────────────
  async function publishDraw() {
    try {
      const res  = await fetch(`${BASE_URL}/draw/run`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) { showToast('⚠️ Draw Error', data.message || 'Draw failed.', '⚠️', true); return; }
      showToast('🚀 Draw Published!', `Numbers: ${data.result.join(', ')}`);
      loadDrawAndMatch();
    } catch (err) {
      showToast('⚠️ Network', 'Could not reach the server.', '⚠️', true);
    }
  }

  function runSimulation() {
    const nums = [];
    while (nums.length < 5) {
      const n = Math.floor(Math.random() * 45) + 1;
      if (!nums.includes(n)) nums.push(n);
    }
    ['sim1','sim2','sim3','sim4','sim5'].forEach((id, i) => {
      document.getElementById(id).textContent = nums[i];
    });
    document.getElementById('simResult').style.display = 'block';
    document.getElementById('simInfo').textContent = `Simulated draw — ${nums.join(', ')}`;
    showToast('▶ Simulated', `Draft numbers: ${nums.join(', ')}`);
  }

  function resetDraw() {
    ['sim1','sim2','sim3','sim4','sim5'].forEach(id => {
      document.getElementById(id).textContent = '—';
    });
    document.getElementById('simResult').style.display = 'none';
    showToast('↺ Reset', 'Simulation cleared.');
  }

  // ─── CHARITY ─────────────────────────────────────────────
  function selectCharity(name) {
    const user = getUser();
    if (!user) { openModal('login'); return; }
    showToast('💚 Charity Selected', `You're now supporting ${name}!`);
  }

  function filterCharities(query) {
    const q = query.toLowerCase();
    document.querySelectorAll('#charityGrid .charity-card').forEach(card => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? 'block' : 'none';
    });
  }

  function filterCategory(cat, btn) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.querySelectorAll('#charityGrid .charity-card').forEach(card => {
      card.style.display = (cat === 'all' || card.dataset.category === cat) ? 'block' : 'none';
    });
  }

  // ─── ADMIN TABS ──────────────────────────────────────────
  function switchAdminTab(id, el) {
    document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
    el.classList.add('active');
    document.getElementById(`tab-${id}`).classList.add('active');
  }

  function setMode(el) {
    document.querySelectorAll('.mode-opt').forEach(o => o.classList.remove('active'));
    el.classList.add('active');
  }

  function approveWinner(btn) {
    const row = btn.closest('tr');
    row.querySelector('.tag').className = 'tag tag-active';
    row.querySelector('.tag').textContent = 'Approved';
    showToast('✅ Approved', 'Winner approved and notified.');
    btn.remove();
  }

  // ─── TOAST ───────────────────────────────────────────────
  let toastTimer;
  function showToast(title, msg, icon = '✦', isError = false) {
    const t = document.getElementById('toast');
    document.getElementById('toastTitle').textContent = title;
    document.getElementById('toastMsg').textContent   = msg;
    document.getElementById('toastIcon').textContent  = icon;
    t.classList.toggle('toast-error', isError);
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }

  // ─── HELPERS ─────────────────────────────────────────────
  function formatDate(dateStr) {
    // dateStr can be "2026-03-24" or full ISO
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  // ─── INIT ────────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', () => {
    // Set today's date as default for score input
    document.getElementById('scoreDateInput').valueAsDate = new Date();

    // Restore UI from localStorage session
    updateNavUI();
    loadScores();
    loadDrawAndMatch();
  });