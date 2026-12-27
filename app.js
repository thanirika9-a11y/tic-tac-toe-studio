(() => {
  'use strict';

  const STORAGE_KEYS = {
    USERS: 'ttt_studio_users_v1',
    SESSION: 'ttt_studio_session_v1',
    HISTORY_PREFIX: 'ttt_studio_history_'
  };

  const WIN_LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6]             // diagonals
  ];

  // State
  let currentUser = null;
  let board = Array(9).fill('');
  let currentPlayer = 'X';
  let gameOver = false;
  let moveCount = 0;
  let aiThinking = false;
  let sessionScores = { X: 0, O: 0, D: 0 };

  // DOM Elements
  const authView = document.getElementById('auth-view');
  const dashboardView = document.getElementById('dashboard-view');
  const toastContainer = document.getElementById('toast-container');

  // Auth Tabs & Forms
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  const demoFillBtn = document.getElementById('demo-fill-btn');

  // Dashboard Navigation
  const sidebar = document.getElementById('sidebar');
  const openSidebarBtn = document.getElementById('open-sidebar-btn');
  const closeSidebarBtn = document.getElementById('close-sidebar-btn');
  const navItems = document.querySelectorAll('.nav-item');
  const sections = {
    play: document.getElementById('section-play'),
    history: document.getElementById('section-history')
  };
  const pageTitle = document.getElementById('page-title');
  const pageSubtitle = document.getElementById('page-subtitle');
  const quickPlayBtn = document.getElementById('quick-play-btn');
  const logoutBtn = document.getElementById('logout-btn');

  // User Info
  const userAvatar = document.getElementById('user-avatar');
  const userDisplayName = document.getElementById('user-display-name');
  const userDisplayEmail = document.getElementById('user-display-email');

  // History
  const historyTableBody = document.getElementById('history-table-body');
  const clearHistoryBtn = document.getElementById('clear-history-btn');

  // Arena Controls
  const gameModeSelect = document.getElementById('game-mode-select');
  const difficultyGroup = document.getElementById('difficulty-group');
  const aiDifficultySelect = document.getElementById('ai-difficulty-select');
  const playerOGroup = document.getElementById('player-o-group');
  const playerONameInput = document.getElementById('player-o-name');
  const modeBadge = document.getElementById('mode-badge');
  const labelX = document.getElementById('label-x');
  const labelO = document.getElementById('label-o');
  const sessionXEl = document.getElementById('session-x');
  const sessionDEl = document.getElementById('session-d');
  const sessionOEl = document.getElementById('session-o');
  const resetRoundBtn = document.getElementById('reset-round-btn');
  const resetSessionBtn = document.getElementById('reset-session-btn');

  // Board
  const turnBanner = document.getElementById('turn-banner');
  const cells = Array.from(document.querySelectorAll('.cell'));
  const moveCounterEl = document.getElementById('move-counter');
  const gameStatusNote = document.getElementById('game-status-note');

  // Helpers
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function getUsers() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    } catch {
      return [];
    }
  }

  function saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  function seedDemoUser() {
    const users = getUsers();
    const demoEmail = 'demo@tictactoe.dev';
    if (!users.some(u => u.email === demoEmail)) {
      users.push({
        id: 'demo-user-1',
        name: 'Demo Player',
        email: demoEmail,
        password: 'Password1'
      });
      saveUsers(users);
    }
  }

  function getSession() {
    try {
      return (
        JSON.parse(localStorage.getItem(STORAGE_KEYS.SESSION)) ||
        JSON.parse(sessionStorage.getItem(STORAGE_KEYS.SESSION))
      );
    } catch {
      return null;
    }
  }

  function setSession(user, remember) {
    const payload = JSON.stringify({ id: user.id, name: user.name, email: user.email });
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
    if (remember) {
      localStorage.setItem(STORAGE_KEYS.SESSION, payload);
    } else {
      sessionStorage.setItem(STORAGE_KEYS.SESSION, payload);
    }
  }

  function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    sessionStorage.removeItem(STORAGE_KEYS.SESSION);
  }

  function getHistory() {
    if (!currentUser) return [];
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.HISTORY_PREFIX + currentUser.id)) || [];
    } catch {
      return [];
    }
  }

  function saveHistory(records) {
    if (!currentUser) return;
    localStorage.setItem(STORAGE_KEYS.HISTORY_PREFIX + currentUser.id, JSON.stringify(records));
  }

  // Validation Helpers
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function setFieldError(inputId, errorId, message) {
    const input = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (message) {
      input.classList.add('invalid');
      errorEl.textContent = message;
      return false;
    }
    input.classList.remove('invalid');
    errorEl.textContent = '';
    return true;
  }

  function clearAllAuthErrors() {
    document.querySelectorAll('.field-error').forEach(el => { el.textContent = ''; });
    document.querySelectorAll('input.invalid').forEach(el => el.classList.remove('invalid'));
    document.getElementById('login-form-error').classList.add('hidden');
    document.getElementById('register-form-error').classList.add('hidden');
  }

  // Auth Tab Switching
  function switchAuthTab(mode) {
    clearAllAuthErrors();
    if (mode === 'login') {
      tabLogin.classList.add('active');
      tabLogin.setAttribute('aria-selected', 'true');
      tabRegister.classList.remove('active');
      tabRegister.setAttribute('aria-selected', 'false');
      loginForm.classList.remove('hidden');
      registerForm.classList.add('hidden');
    } else {
      tabRegister.classList.add('active');
      tabRegister.setAttribute('aria-selected', 'true');
      tabLogin.classList.remove('active');
      tabLogin.setAttribute('aria-selected', 'false');
      registerForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
    }
  }

  tabLogin.addEventListener('click', () => switchAuthTab('login'));
  tabRegister.addEventListener('click', () => switchAuthTab('register'));

  // Show/Hide Password
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      const isPassword = target.type === 'password';
      target.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Hide' : 'Show';
    });
  });

  // Demo Fill
  demoFillBtn.addEventListener('click', () => {
    seedDemoUser();
    document.getElementById('login-email').value = 'demo@tictactoe.dev';
    document.getElementById('login-password').value = 'Password1';
    clearAllAuthErrors();
    showToast('Demo credentials filled. Click Sign In!', 'info');
  });

  // Login Submit
  loginForm.addEventListener('submit', e => {
    e.preventDefault();
    clearAllAuthErrors();

    const email = document.getElementById('login-email').value.trim().toLowerCase();
    const password = document.getElementById('login-password').value;
    const remember = document.getElementById('remember-me').checked;
    const bannerErr = document.getElementById('login-form-error');

    let valid = true;
    if (!email) {
      valid = setFieldError('login-email', 'login-email-error', 'Email is required.') && valid;
    } else if (!EMAIL_REGEX.test(email)) {
      valid = setFieldError('login-email', 'login-email-error', 'Enter a valid email address.') && valid;
    }

    if (!password) {
      valid = setFieldError('login-password', 'login-password-error', 'Password is required.') && valid;
    } else if (password.length < 6) {
      valid = setFieldError('login-password', 'login-password-error', 'Password must be at least 6 characters.') && valid;
    }

    if (!valid) return;

    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
      bannerErr.textContent = 'Invalid email or password. Try the Demo Account or create a new profile.';
      bannerErr.classList.remove('hidden');
      return;
    }

    setSession(user, remember);
    enterDashboard(user);
    showToast(`Welcome back, ${user.name}!`, 'success');
  });

  // Register Submit
  registerForm.addEventListener('submit', e => {
    e.preventDefault();
    clearAllAuthErrors();

    const name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim().toLowerCase();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    const bannerErr = document.getElementById('register-form-error');

    let valid = true;
    if (name.length < 2) {
      valid = setFieldError('reg-name', 'reg-name-error', 'Name must be at least 2 characters.') && valid;
    }
    if (!EMAIL_REGEX.test(email)) {
      valid = setFieldError('reg-email', 'reg-email-error', 'Enter a valid email address.') && valid;
    }
    if (password.length < 6 || !/\d/.test(password)) {
      valid = setFieldError('reg-password', 'reg-password-error', 'Use 6+ characters including at least 1 number.') && valid;
    }
    if (confirm !== password) {
      valid = setFieldError('reg-confirm', 'reg-confirm-error', 'Passwords do not match.') && valid;
    }

    if (!valid) return;

    const users = getUsers();
    if (users.some(u => u.email === email)) {
      bannerErr.textContent = 'An account with this email already exists.';
      bannerErr.classList.remove('hidden');
      return;
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      name,
      email,
      password
    };
    users.push(newUser);
    saveUsers(users);
    setSession(newUser, true);
    enterDashboard(newUser);
    showToast('Account created successfully!', 'success');
  });

  // Enter / Exit Dashboard
  function enterDashboard(user) {
    currentUser = user;
    userAvatar.textContent = user.name.charAt(0).toUpperCase();
    userDisplayName.textContent = user.name;
    userDisplayEmail.textContent = user.email;
    labelX.textContent = `${user.name.split(' ')[0]} (X)`;

    authView.classList.add('hidden');
    dashboardView.classList.remove('hidden');
    switchSection('play');
    renderDashboardStats();
    updateArenaModeUI();
    resetRound();
  }

  logoutBtn.addEventListener('click', () => {
    clearSession();
    currentUser = null;
    sessionScores = { X: 0, O: 0, D: 0 };
    dashboardView.classList.add('hidden');
    authView.classList.remove('hidden');
    loginForm.reset();
    showToast('Signed out safely.', 'info');
  });

  // Navigation
  const SECTION_META = {
    play: {
      title: 'Play Arena',
      subtitle: ''
    },
    history: {
      title: 'Match History',
      subtitle: 'Review your past rounds, opponents, and outcomes.'
    }
  };

  function switchSection(key) {
    Object.keys(sections).forEach(k => {
      sections[k].classList.toggle('hidden', k !== key);
    });
    navItems.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.section === key);
    });
    pageTitle.textContent = SECTION_META[key].title;
    pageSubtitle.textContent = SECTION_META[key].subtitle;
    pageSubtitle.classList.toggle('hidden', !SECTION_META[key].subtitle);
    sidebar.classList.remove('open');
  }

  navItems.forEach(btn => {
    btn.addEventListener('click', () => switchSection(btn.dataset.section));
  });

  quickPlayBtn.addEventListener('click', () => {
    switchSection('play');
    resetRound();
  });

  openSidebarBtn.addEventListener('click', () => sidebar.classList.add('open'));
  closeSidebarBtn.addEventListener('click', () => sidebar.classList.remove('open'));

  // History Rendering
  function renderDashboardStats() {
    const history = getHistory();

    // History table
    if (history.length === 0) {
      historyTableBody.innerHTML = '<tr><td colspan="5" class="empty-cell">No matches recorded yet.</td></tr>';
    } else {
      historyTableBody.innerHTML = history.map(m => {
        const cls = m.result.toLowerCase();
        return `
          <tr>
            <td>${escapeHtml(m.date)}</td>
            <td>${escapeHtml(m.mode)}</td>
            <td>${escapeHtml(m.opponent)}</td>
            <td><span class="result-pill ${cls}">${escapeHtml(m.result)}</span></td>
            <td>${m.moves} / 9</td>
          </tr>
        `;
      }).join('');
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  clearHistoryBtn.addEventListener('click', () => {
    saveHistory([]);
    renderDashboardStats();
    showToast('Match history cleared.', 'info');
  });

  // Arena Mode Controls
  function updateArenaModeUI() {
    const isAI = gameModeSelect.value === 'ai';
    difficultyGroup.classList.toggle('hidden', !isAI);
    playerOGroup.classList.toggle('hidden', isAI);
    modeBadge.textContent = isAI ? 'vs AI' : '2-Player';
    labelO.textContent = isAI
      ? `AI (${aiDifficultySelect.value.toUpperCase()})`
      : `${(playerONameInput.value.trim() || 'Player O')} (O)`;
  }

  gameModeSelect.addEventListener('change', () => {
    updateArenaModeUI();
    resetRound();
  });

  aiDifficultySelect.addEventListener('change', () => {
    updateArenaModeUI();
    resetRound();
  });

  playerONameInput.addEventListener('input', updateArenaModeUI);

  // Tic Tac Toe Core Logic
  function checkWinner(grid) {
    for (const line of WIN_LINES) {
      const [a, b, c] = line;
      if (grid[a] && grid[a] === grid[b] && grid[a] === grid[c]) {
        return { winner: grid[a], line };
      }
    }
    if (grid.every(cell => cell !== '')) {
      return { winner: 'DRAW', line: [] };
    }
    return null;
  }

  function updateSessionUI() {
    sessionXEl.textContent = sessionScores.X;
    sessionDEl.textContent = sessionScores.D;
    sessionOEl.textContent = sessionScores.O;
  }

  function resetRound() {
    board = Array(9).fill('');
    currentPlayer = 'X';
    gameOver = false;
    moveCount = 0;
    aiThinking = false;

    cells.forEach(cell => {
      cell.textContent = '';
      cell.disabled = false;
      cell.className = 'cell';
    });

    turnBanner.className = 'turn-banner';
    turnBanner.textContent = `${currentUser ? currentUser.name.split(' ')[0] : 'Player'} (X)'s Turn`;
    moveCounterEl.textContent = 'Moves: 0 / 9';
    gameStatusNote.textContent = 'Click any empty square to place your mark.';
  }

  resetRoundBtn.addEventListener('click', resetRound);
  resetSessionBtn.addEventListener('click', () => {
    sessionScores = { X: 0, O: 0, D: 0 };
    updateSessionUI();
    resetRound();
    showToast('Session scoreboard reset.', 'info');
  });

  function handleCellClick(index) {
    // Constraints: ignore if cell occupied, game over, or AI is thinking
    if (gameOver || aiThinking || board[index] !== '') return;

    placeMark(index, currentPlayer);
    if (gameOver) return;

    if (gameModeSelect.value === 'ai' && currentPlayer === 'O') {
      aiThinking = true;
      turnBanner.textContent = 'AI (O) is thinking...';
      setTimeout(() => {
        const aiMove = chooseAIMove(board, aiDifficultySelect.value);
        aiThinking = false;
        if (aiMove !== -1 && !gameOver) {
          placeMark(aiMove, 'O');
        }
      }, 280);
    }
  }

  function placeMark(index, player) {
    board[index] = player;
    moveCount += 1;

    const cell = cells[index];
    cell.textContent = player;
    cell.classList.add(player.toLowerCase());
    cell.disabled = true;

    moveCounterEl.textContent = `Moves: ${moveCount} / 9`;

    const outcome = checkWinner(board);
    if (outcome) {
      finishGame(outcome);
      return;
    }

    currentPlayer = player === 'X' ? 'O' : 'X';
    const isAI = gameModeSelect.value === 'ai';
    if (currentPlayer === 'X') {
      turnBanner.textContent = `${currentUser ? currentUser.name.split(' ')[0] : 'Player'} (X)'s Turn`;
    } else {
      turnBanner.textContent = isAI
        ? 'AI (O)\'s Turn'
        : `${playerONameInput.value.trim() || 'Player O'} (O)'s Turn`;
    }
  }

  function finishGame(outcome) {
    gameOver = true;
    cells.forEach(c => { c.disabled = true; });

    const isAI = gameModeSelect.value === 'ai';
    const opponentName = isAI
      ? `AI (${aiDifficultySelect.value.charAt(0).toUpperCase() + aiDifficultySelect.value.slice(1)})`
      : (playerONameInput.value.trim() || 'Guest Player');

    let resultForUser = 'Draw';

    if (outcome.winner === 'DRAW') {
      sessionScores.D += 1;
      turnBanner.className = 'turn-banner draw';
      turnBanner.textContent = 'Round Ended in a Draw!';
      gameStatusNote.textContent = 'All 9 cells filled with no 3-in-a-row.';
      resultForUser = 'Draw';
    } else {
      outcome.line.forEach(idx => cells[idx].classList.add('win-cell'));
      turnBanner.className = 'turn-banner win';

      if (outcome.winner === 'X') {
        sessionScores.X += 1;
        turnBanner.textContent = `${currentUser ? currentUser.name.split(' ')[0] : 'Player X'} (X) Wins!`;
        resultForUser = 'Win';
      } else {
        sessionScores.O += 1;
        turnBanner.textContent = `${opponentName} (O) Wins!`;
        resultForUser = 'Loss';
      }
      gameStatusNote.textContent = 'Winning 3-in-a-row highlighted.';
    }

    updateSessionUI();

    const record = {
      date: new Date().toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }),
      mode: isAI ? 'vs AI' : '2-Player',
      opponent: opponentName,
      result: resultForUser,
      moves: moveCount
    };

    const history = getHistory();
    history.unshift(record);
    saveHistory(history.slice(0, 50));
    renderDashboardStats();
  }

  cells.forEach(cell => {
    cell.addEventListener('click', () => {
      handleCellClick(Number(cell.dataset.index));
    });
  });

  // AI Algorithms
  function getEmptyIndices(grid) {
    const empty = [];
    for (let i = 0; i < grid.length; i++) {
      if (grid[i] === '') empty.push(i);
    }
    return empty;
  }

  function findWinningMove(grid, player) {
    for (const idx of getEmptyIndices(grid)) {
      grid[idx] = player;
      const res = checkWinner(grid);
      grid[idx] = '';
      if (res && res.winner === player) return idx;
    }
    return -1;
  }

  function chooseAIMove(grid, difficulty) {
    const empty = getEmptyIndices(grid);
    if (empty.length === 0) return -1;

    if (difficulty === 'easy') {
      return empty[Math.floor(Math.random() * empty.length)];
    }

    if (difficulty === 'medium') {
      const winMove = findWinningMove(grid, 'O');
      if (winMove !== -1) return winMove;
      const blockMove = findWinningMove(grid, 'X');
      if (blockMove !== -1) return blockMove;
      if (grid[4] === '') return 4;
      return empty[Math.floor(Math.random() * empty.length)];
    }

    // Hard: Minimax
    let bestScore = -Infinity;
    let bestMove = empty[0];
    for (const idx of empty) {
      grid[idx] = 'O';
      const score = minimax(grid, 0, false);
      grid[idx] = '';
      if (score > bestScore) {
        bestScore = score;
        bestMove = idx;
      }
    }
    return bestMove;
  }

  function minimax(grid, depth, isMaximizing) {
    const outcome = checkWinner(grid);
    if (outcome) {
      if (outcome.winner === 'O') return 10 - depth;
      if (outcome.winner === 'X') return depth - 10;
      return 0;
    }

    const empty = getEmptyIndices(grid);
    if (isMaximizing) {
      let best = -Infinity;
      for (const idx of empty) {
        grid[idx] = 'O';
        best = Math.max(best, minimax(grid, depth + 1, false));
        grid[idx] = '';
      }
      return best;
    } else {
      let best = Infinity;
      for (const idx of empty) {
        grid[idx] = 'X';
        best = Math.min(best, minimax(grid, depth + 1, true));
        grid[idx] = '';
      }
      return best;
    }
  }

  // Boot
  seedDemoUser();
  const existingSession = getSession();
  if (existingSession) {
    enterDashboard(existingSession);
  }
})();
