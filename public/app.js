/* ==========================================================================
   CYBER TAC TOE - SOCIAL MULTIPLAYER PLATFORM CORE ENGINE
   ========================================================================== */

// --- Global Constants & Configurations ---
const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

// Winning line coordinates for SVG rendering on 300x300 viewBox
const LINE_COORDINATES = {
  0: { x1: 15, y1: 50, x2: 285, y2: 50 },    // Row 0
  1: { x1: 15, y1: 150, x2: 285, y2: 150 },  // Row 1
  2: { x1: 15, y1: 250, x2: 285, y2: 250 },  // Row 2
  3: { x1: 50, y1: 15, x2: 50, y2: 285 },    // Col 0
  4: { x1: 150, y1: 15, x2: 150, y2: 285 },  // Col 1
  5: { x1: 250, y1: 15, x2: 250, y2: 285 },  // Col 2
  6: { x1: 20, y1: 20, x2: 280, y2: 280 },   // Diagonal top-left -> bottom-right
  7: { x1: 280, y1: 20, x2: 20, y2: 280 }    // Diagonal top-right -> bottom-left
};

// Default platform project fallback config
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: "AIzaSyBCJS1lB7KB18Mz04XWeGd1t15wmP_TWHA",
  authDomain: "cyber-tac-toe.firebaseapp.com",
  projectId: "cyber-tac-toe",
  storageBucket: "cyber-tac-toe.firebasestorage.app",
  messagingSenderId: "590222577678",
  appId: "1:590222577678:web:61cd9291a1a618ef956c5f",
  measurementId: "G-7C2GJ8WV40"
};

// --- Game State Management ---
let board = Array(9).fill('');
let gameActive = true;
let gameMode = 'ai'; // 'ai', 'pvp', or 'online'
let difficulty = 'medium'; // 'easy', 'medium', 'impossible'
let playerToken = 'X'; // 'X' or 'O'
let aiToken = 'O'; // opposite of playerToken
let currentTurn = 'X'; // 'X' starts by default
let isAiThinking = false;
let scores = { p1: 0, draws: 0, p2: 0 };
let sessionScores = { wins: 0, draws: 0, losses: 0 };
let overallScoresAI = { wins: 0, draws: 0, losses: 0 };
let overallScoresPvP = { wins: 0, draws: 0, losses: 0 };
let soundEnabled = true;

// --- Firebase State Variables ---
let firebaseApp = null;
let db = null;
let auth = null;
let firebaseReady = false;
let currentUser = null; // Holds the authenticated user object

// --- Multiplayer & Matchmaking Variables ---
let activeRoomCode = null;
let playerRole = null; // 'host' or 'guest'
let selectedOnlineToken = 'X'; 
let opponentUid = null; // holds UID of friend we are playing in online mode
let activeLobbyFriendName = ""; // display name of active opponent
let unsubscribeFirestore = null; // Room snapshot listener
let lastReactionId = 0;
let userInitiatedDisconnect = false; // Flag to suppress disconnect alert on manual quit

// --- Social State Synchronized Lists ---
let friendshipsList = []; // Holds current friendships (active and pending)
let scoresSummaryList = []; // Holds head-to-head score summary list
let unsubscribeFriendships = null;
let unsubscribeFriendships1 = null;
let unsubscribeFriendships2 = null;
let unsubscribeScores = null;
let unsubscribeScores1 = null;
let unsubscribeScores2 = null;
let unsubscribeIncomingChallenges = null;
let unsubscribeOutgoingChallenge = null;
let incomingChallengeAlert = null; // holds active incoming challenge challengeId

// --- Web Audio API Synthesizer ---
class CyberSoundEngine {
  constructor() {
    this.audioCtx = null;
  }

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  play(type) {
    if (!soundEnabled) return;
    this.init();
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    try {
      const now = this.audioCtx.currentTime;
      
      switch (type) {
        case 'click': {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(70, now + 0.08);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
          osc.connect(gain);
          gain.connect(this.audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.09);
          break;
        }
        case 'click-ai': {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.exponentialRampToValueAtTime(90, now + 0.1);
          gain.gain.setValueAtTime(0.15, now);
          gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
          osc.connect(gain);
          gain.connect(this.audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.11);
          break;
        }
        case 'start': {
          const notes = [150, 220, 330, 440];
          notes.forEach((freq, idx) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + idx * 0.06);
            gain.gain.setValueAtTime(0.0, now + idx * 0.06);
            gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.06 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.2);
            const filter = this.audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1000, now);
            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now + idx * 0.06);
            osc.stop(now + idx * 0.06 + 0.25);
          });
          break;
        }
        case 'victory': {
          const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
          notes.forEach((freq, idx) => {
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.04);
            gain.gain.setValueAtTime(0, now + idx * 0.04);
            gain.gain.linearRampToValueAtTime(0.06, now + idx * 0.04 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.45);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start(now + idx * 0.04);
            osc.stop(now + idx * 0.04 + 0.5);
          });
          break;
        }
        case 'defeat': {
          const osc = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(180, now);
          osc.frequency.linearRampToValueAtTime(80, now + 0.5);
          const filter = this.audioCtx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(400, now);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.connect(filter);
          filter.connect(gain);
          gain.connect(this.audioCtx.destination);
          osc.start(now);
          osc.stop(now + 0.55);
          break;
        }
        case 'draw': {
          const osc1 = this.audioCtx.createOscillator();
          const osc2 = this.audioCtx.createOscillator();
          const gain = this.audioCtx.createGain();
          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(220, now);
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(277.18, now);
          gain.gain.setValueAtTime(0.1, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(this.audioCtx.destination);
          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + 0.42);
          osc2.stop(now + 0.42);
          break;
        }
      }
    } catch (e) {
      console.warn("AudioContext failed to trigger:", e);
    }
  }
}

const SFX = new CyberSoundEngine();

// --- DOM Reference Selectors ---
const DOM = {
  // Screen views
  authScreen: document.getElementById('auth-screen'),
  mainAppContent: document.getElementById('main-app-content'),
  socialScreen: document.getElementById('social-screen'),
  gameScreen: document.getElementById('game-screen'),
  resultOverlay: document.getElementById('result-overlay'),
  
  // Header Profile Badge
  userAvatar: document.getElementById('user-avatar'),
  userDisplayName: document.getElementById('user-display-name'),
  logoutBtn: document.getElementById('logout-btn'),
  soundToggleBtn: document.getElementById('sound-toggle'),
  soundIconOn: document.querySelector('.sound-icon.sound-on'),
  soundIconOff: document.querySelector('.sound-icon.sound-off'),

  // Google Sign-In Trigger
  googleLoginBtn: document.getElementById('google-login-btn'),
  
  // Social tab navigators
  tabPlayCentral: document.getElementById('tab-play-central'),
  tabFriends: document.getElementById('tab-friends'),
  tabSearch: document.getElementById('tab-search'),
  
  // Panel containers
  panelPlayCentral: document.getElementById('panel-play-central'),
  panelFriends: document.getElementById('panel-friends'),
  panelSearch: document.getElementById('panel-search'),
  
  // Battle Central sub-controls
  startAiBtn: document.getElementById('start-ai-btn'),
  startPvpBtn: document.getElementById('start-pvp-btn'),
  toggleManualLobbyBtn: document.getElementById('toggle-manual-lobby-btn'),
  manualLobbyControls: document.getElementById('manual-lobby-controls'),
  
  // Legacy manual room code buttons
  tabCreate: document.getElementById('tab-create'),
  tabJoin: document.getElementById('tab-join'),
  viewCreate: document.getElementById('view-create'),
  viewJoin: document.getElementById('view-join'),
  createRoomBtn: document.getElementById('create-room-btn'),
  shareControlsContainer: document.getElementById('share-controls-container'),
  hostRoomCode: document.getElementById('host-room-code'),
  copyLinkBtn: document.getElementById('copy-link-btn'),
  hostStatusMsg: document.getElementById('host-status-msg'),
  joinRoomInput: document.getElementById('join-room-input'),
  joinRoomBtn: document.getElementById('join-room-btn'),
  
  // Friends Tab Sub-controls
  incomingRequestsContainer: document.getElementById('incoming-requests-container'),
  incomingRequestsList: document.getElementById('incoming-requests-list'),
  activeFriendsList: document.getElementById('active-friends-list'),
  friendsEmptyMsg: document.getElementById('friends-empty-msg'),
  outgoingRequestsContainer: document.getElementById('outgoing-requests-container'),
  outgoingRequestsList: document.getElementById('outgoing-requests-list'),
  
  // Search Tab Sub-controls
  searchPlayerInput: document.getElementById('search-player-input'),
  searchPlayerBtn: document.getElementById('search-player-btn'),
  searchResultsList: document.getElementById('search-results-list'),
  
  // AI selections (Battle Central card)
  difficultyButtons: document.querySelectorAll('.diff-btn'),
  
  // Game Screen HUD
  scoreP1: document.getElementById('score-p1'),
  scoreP2: document.getElementById('score-p2'),
  scoreDraws: document.getElementById('score-draws'),
  scoreP1Name: document.getElementById('score-p1-name'),
  scoreP2Name: document.getElementById('score-p2-name'),
  scoreP1Card: document.getElementById('score-p1-card'),
  scoreP2Card: document.getElementById('score-p2-card'),
  
  turnBanner: document.getElementById('turn-banner'),
  turnText: document.getElementById('turn-text'),
  thinkingIndicator: document.getElementById('thinking-indicator'),
  
  reactionsPanel: document.getElementById('reactions-panel'),
  reactButtons: document.querySelectorAll('.react-trigger-btn'),
  floatingEmojiCanvas: document.getElementById('floating-emoji-canvas'),
  
  board: document.getElementById('board'),
  cells: document.querySelectorAll('.cell'),
  
  // Winning Line SVG
  boardLineSvg: document.getElementById('board-line-svg'),
  winningLine: document.getElementById('winning-line'),
  
  // Action triggers
  restartBtn: document.getElementById('restart-btn'),
  resetStatsBtn: document.getElementById('reset-stats-btn'),
  menuBtn: document.getElementById('menu-btn'),
  
  // Result Modal Controls
  resultIconContainer: document.getElementById('result-icon-container'),
  resultTitle: document.getElementById('result-title'),
  resultSub: document.getElementById('result-sub'),
  overlayPlayAgain: document.getElementById('overlay-play-again'),
  overlayMenu: document.getElementById('overlay-menu'),
  
  // Match challenges popup alerts
  outgoingChallengeModal: document.getElementById('outgoing-challenge-modal'),
  outgoingChallengeMsg: document.getElementById('outgoing-challenge-msg'),
  cancelChallengeBtn: document.getElementById('cancel-challenge-btn'),
  
  incomingChallengeToast: document.getElementById('incoming-challenge-toast'),
  incomingChallengeMsgText: document.getElementById('incoming-challenge-msg-text'),
  acceptChallengeBtn: document.getElementById('accept-challenge-btn'),
  declineChallengeBtn: document.getElementById('decline-challenge-btn'),
  
  // End session and stats report elements
  endSessionBtn: document.getElementById('end-session-btn'),
  confirmQuitModal: document.getElementById('confirm-quit-modal'),
  quitConfirmBtn: document.getElementById('quit-confirm-btn'),
  quitCancelBtn: document.getElementById('quit-cancel-btn'),
  sessionSummaryModal: document.getElementById('session-summary-modal'),
  summaryModeText: document.getElementById('summary-mode-text'),
  sessionWins: document.getElementById('session-wins'),
  sessionDraws: document.getElementById('session-draws'),
  sessionLosses: document.getElementById('session-losses'),
  overallWins: document.getElementById('overall-wins'),
  overallDraws: document.getElementById('overall-draws'),
  overallLosses: document.getElementById('overall-losses'),
  closeSummaryBtn: document.getElementById('close-summary-btn')
};

// --- Initializing State and Local Storage Persistence ---
function loadPersistedState() {
  // Load sound settings
  const cachedSound = localStorage.getItem('cybertactoe_sound');
  if (cachedSound !== null) {
    soundEnabled = cachedSound === 'true';
    updateSoundToggleUI();
  }

  // Load historic offline overall stats if they exist
  const cachedAi = localStorage.getItem('cybertactoe_overall_ai');
  if (cachedAi) {
    try { overallScoresAI = JSON.parse(cachedAi); } catch (e) {}
  }
  const cachedPvp = localStorage.getItem('cybertactoe_overall_pvp');
  if (cachedPvp) {
    try { overallScoresPvP = JSON.parse(cachedPvp); } catch (e) {}
  }

  // Load Firebase Config if exists, otherwise load default
  const cachedFirebase = localStorage.getItem('cybertactoe_firebase_config');
  if (cachedFirebase) {
    try {
      const config = JSON.parse(cachedFirebase);
      initializeFirebase(config);
    } catch (e) {
      console.warn("Cached firebase config corrupt, falling back to default", e);
      initializeFirebase(DEFAULT_FIREBASE_CONFIG);
    }
  } else {
    // Automatically connect with default config so user and guest don't have to copy-paste!
    initializeFirebase(DEFAULT_FIREBASE_CONFIG);
  }
}

function updateSoundToggleUI() {
  if (soundEnabled) {
    DOM.soundIconOn.classList.remove('hidden');
    DOM.soundIconOff.classList.add('hidden');
  } else {
    DOM.soundIconOn.classList.add('hidden');
    DOM.soundIconOff.classList.remove('hidden');
  }
}

function updateScoreboardUI() {
  if (!scores) {
    scores = { p1: 0, draws: 0, p2: 0 };
  }
  if (DOM.scoreP1) {
    DOM.scoreP1.textContent = scores.p1 !== undefined ? scores.p1 : 0;
  }
  if (DOM.scoreP2) {
    DOM.scoreP2.textContent = scores.p2 !== undefined ? scores.p2 : 0;
  }
  if (DOM.scoreDraws) {
    DOM.scoreDraws.textContent = scores.draws !== undefined ? scores.draws : 0;
  }
}


// --- Dynamic Vector Rendering Templates ---
const SVG_TEMPLATES = {
  X: `
    <svg viewBox="0 0 100 100" class="x-symbol">
      <line x1="25" y1="25" x2="75" y2="75" stroke="currentColor" stroke-width="12" stroke-linecap="round" />
      <line x1="75" y1="25" x2="25" y2="75" stroke="currentColor" stroke-width="12" stroke-linecap="round" />
    </svg>
  `,
  O: `
    <svg viewBox="0 0 100 100" class="o-symbol">
      <circle cx="50" cy="50" r="25" fill="none" stroke="currentColor" stroke-width="12" />
    </svg>
  `
};

// --- Firebase Initialization Engine (Compat Namespaces) ---
function initializeFirebase(config) {
  try {
    if (typeof firebase === 'undefined') {
      console.warn("Firebase script not loaded globally yet.");
      return;
    }
    
    // Re-use existing app if already initialized to prevent duplicate app crash
    if (firebase.apps && firebase.apps.length > 0) {
      firebaseApp = firebase.app();
    } else {
      firebaseApp = firebase.initializeApp(config);
    }
    
    db = firebase.firestore();
    auth = firebase.auth();
    
    // Enable instant long-polling auto-detection to eliminate the 20-second WebSocket connection timeout
    db.settings({
      experimentalAutoDetectLongPolling: true
    });

    firebaseReady = true;
    console.log("Firebase Connected Successfully via global compat bundle with Latency Optimization.");
    
    // Set up Authentication Observer
    bindAuthEvents();
  } catch (e) {
    console.error("Firebase startup error", e);
    alert("Firebase initialization failed. Verify config formatting.");
  }
}

// --- Authentication & Portal Binding ---
function bindAuthEvents() {
  if (!auth) return;

  // Google Login click handler
  DOM.googleLoginBtn.addEventListener('click', () => {
    SFX.play('click');
    const provider = new firebase.auth.GoogleAuthProvider();
    auth.signInWithPopup(provider)
      .then((result) => {
        SFX.play('victory');
        console.log("Google Auth Success", result.user.displayName);
      })
      .catch((e) => {
        console.error("Google Auth Fail", e);
        alert("Google Sign-In failed: " + e.message);
      });
  });

  // Logout click handler
  DOM.logoutBtn.addEventListener('click', () => {
    SFX.play('defeat');
    auth.signOut();
  });

  // Watch Auth State Changes
  auth.onAuthStateChanged((user) => {
    if (user) {
      currentUser = user;
      
      // Update User badge in Header
      DOM.userDisplayName.textContent = (user.displayName || "Quantum Player").toUpperCase();
      if (user.photoURL) {
        DOM.userAvatar.src = user.photoURL;
      }

      // Hide Auth Screen, Reveal Main Content
      DOM.authScreen.classList.remove('active');
      DOM.mainAppContent.classList.remove('hidden');

      // Update User Presence/Profile document in Firestore
      registerUserProfileInFirestore(user);

      // Start listening to social updates (Friends & Challenges)
      initializeSocialListeners();

      // Auto check join room code if url params present
      checkDeepLinkAutoJoin();
    } else {
      currentUser = null;
      cleanupSocialListeners();
      cleanupOnlineSession();
      
      // Hide main app, show secure Auth gate
      DOM.mainAppContent.classList.add('hidden');
      DOM.authScreen.classList.add('active');
    }
  });
}

// Update or create user profile on login
async function registerUserProfileInFirestore(user) {
  if (!db) return;
  const userRef = db.collection('users').doc(user.uid);
  try {
    await userRef.set({
      uid: user.uid,
      displayName: user.displayName || "Quantum Player",
      email: user.email,
      photoURL: user.photoURL || "",
      searchName: (user.displayName || "Quantum Player").toLowerCase(),
      status: "online",
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
  } catch (e) {
    console.error("Failed to write user profile doc", e);
  }
}

// --- Setup Screen Configurations & Toggles ---
function bindSetupScreenEvents() {
  // Tab Bar Selector Clicks
  DOM.tabPlayCentral.addEventListener('click', () => switchSocialTab('play-central'));
  DOM.tabFriends.addEventListener('click', () => switchSocialTab('friends'));
  DOM.tabSearch.addEventListener('click', () => switchSocialTab('search'));

  // Battle Central: Local AI Trigger
  DOM.startAiBtn.addEventListener('click', () => {
    gameMode = 'ai';
    SFX.play('start');
    initializeGameUI();
    transitionScreen(DOM.socialScreen, DOM.gameScreen);
  });

  // Battle Central: Local PVP Trigger
  DOM.startPvpBtn.addEventListener('click', () => {
    gameMode = 'pvp';
    playerToken = 'X';
    aiToken = 'O';
    SFX.play('start');
    initializeGameUI();
    transitionScreen(DOM.socialScreen, DOM.gameScreen);
  });

  // Battle Central: Collapsible manual Room Code panel
  DOM.toggleManualLobbyBtn.addEventListener('click', () => {
    SFX.play('click');
    DOM.manualLobbyControls.classList.toggle('collapsed');
  });

  // Legacy manual room code tabs
  DOM.tabCreate.addEventListener('click', () => {
    DOM.tabCreate.classList.add('active');
    DOM.tabJoin.classList.remove('active');
    DOM.viewCreate.classList.add('active');
    DOM.viewJoin.classList.remove('active');
    SFX.play('click');
  });

  DOM.tabJoin.addEventListener('click', () => {
    DOM.tabJoin.classList.add('active');
    DOM.tabCreate.classList.remove('active');
    DOM.viewJoin.classList.add('active');
    DOM.viewCreate.classList.remove('active');
    SFX.play('click');
  });

  // Local AI Difficulty clicks
  DOM.difficultyButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      DOM.difficultyButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      difficulty = btn.dataset.diff;
      SFX.play('click');
    });
  });

  // Sound Toggle Button Clicks
  DOM.soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    localStorage.setItem('cybertactoe_sound', soundEnabled);
    updateSoundToggleUI();
    if (soundEnabled) {
      SFX.play('click');
    }
  });

  // Outgoing Challenge Modal cancel
  DOM.cancelChallengeBtn.addEventListener('click', () => {
    SFX.play('click');
    abortOutgoingChallenge();
  });

  // Legacy Manual Room Creation clicks
  DOM.createRoomBtn.addEventListener('click', () => {
    gameMode = 'online';
    playerRole = 'host';
    playerToken = 'X';
    aiToken = 'O';
    activeLobbyFriendName = "ONLINE OPPONENT";
    opponentUid = null; // anonymous friend by code
    createOnlineRoom();
  });

  DOM.copyLinkBtn.addEventListener('click', () => {
    if (!activeRoomCode) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}?room=${activeRoomCode}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      SFX.play('click-ai');
      DOM.copyLinkBtn.textContent = 'LINK COPIED!';
      setTimeout(() => {
        DOM.copyLinkBtn.textContent = 'COPY LINK';
      }, 2000);
    });
  });

  DOM.joinRoomBtn.addEventListener('click', () => {
    const code = DOM.joinRoomInput.value.trim();
    if (code.length === 6) {
      gameMode = 'online';
      playerRole = 'guest';
      activeLobbyFriendName = "ONLINE HOST";
      opponentUid = null;
      joinOnlineRoom(code);
    }
  });

  // Search Players Button Click
  DOM.searchPlayerBtn.addEventListener('click', () => {
    SFX.play('click');
    executePlayerSearch();
  });
  
  DOM.searchPlayerInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      SFX.play('click');
      executePlayerSearch();
    }
  });

  // Incoming sliding challenge alerts clicks
  DOM.acceptChallengeBtn.addEventListener('click', () => {
    SFX.play('start');
    acceptIncomingChallenge();
  });

  DOM.declineChallengeBtn.addEventListener('click', () => {
    SFX.play('click');
    declineIncomingChallenge();
  });
}

// Tab switcher controller
function switchSocialTab(tabId) {
  SFX.play('click');
  
  // Tabs toggle
  DOM.tabPlayCentral.classList.remove('active');
  DOM.tabFriends.classList.remove('active');
  DOM.tabSearch.classList.remove('active');
  
  // Panels toggle
  DOM.panelPlayCentral.classList.remove('active');
  DOM.panelFriends.classList.remove('active');
  DOM.panelSearch.classList.remove('active');

  if (tabId === 'play-central') {
    DOM.tabPlayCentral.classList.add('active');
    DOM.panelPlayCentral.classList.add('active');
  } else if (tabId === 'friends') {
    DOM.tabFriends.classList.add('active');
    DOM.panelFriends.classList.add('active');
    renderFriendsListUI();
  } else if (tabId === 'search') {
    DOM.tabSearch.classList.add('active');
    DOM.panelSearch.classList.add('active');
  }
}

// --- Screen Transition Controller ---
function transitionScreen(fromScreen, toScreen) {
  if (fromScreen === DOM.socialScreen && toScreen === DOM.gameScreen) {
    sessionScores = { wins: 0, draws: 0, losses: 0 };
  }

  fromScreen.classList.remove('active');
  setTimeout(() => {
    fromScreen.style.display = 'none';
    toScreen.style.display = 'block';
    toScreen.offsetHeight;
    toScreen.classList.add('active');
  }, 350);
}

// --- Initialize Game Elements ---
function initializeGameUI() {
  resetGridBoard();

  // Config HUD Scoreboard
  if (gameMode === 'ai') {
    const diffString = difficulty.toUpperCase();
    DOM.scoreP1Name.textContent = `YOU (${playerToken})`;
    DOM.scoreP2Name.textContent = `BOT-${diffString} (${aiToken})`;
    DOM.reactionsPanel.classList.add('hidden');
  } else if (gameMode === 'pvp') {
    DOM.scoreP1Name.textContent = `PLAYER 1 (X)`;
    DOM.scoreP2Name.textContent = `PLAYER 2 (O)`;
    DOM.reactionsPanel.classList.add('hidden');
  } else if (gameMode === 'online') {
    DOM.reactionsPanel.classList.remove('hidden');
    if (playerRole === 'host') {
      DOM.scoreP1Name.textContent = `YOU (${playerToken})`;
      DOM.scoreP2Name.textContent = `${activeLobbyFriendName.substring(0,10).toUpperCase()} (${aiToken})`;
    } else {
      DOM.scoreP1Name.textContent = `${activeLobbyFriendName.substring(0,10).toUpperCase()} (${aiToken})`;
      DOM.scoreP2Name.textContent = `YOU (${playerToken})`;
    }
  }
  
  currentTurn = 'X';
  isAiThinking = false;
  gameActive = true;
  
  updateTurnIndicator();
  
  if (gameMode === 'ai' && aiToken === 'X') {
    executeAiMoveWithDelay();
  }
}

function updateTurnIndicator() {
  if (currentTurn === 'X') {
    DOM.scoreP1Card.classList.add('active-turn');
    DOM.scoreP2Card.classList.remove('active-turn');
  } else {
    DOM.scoreP2Card.classList.add('active-turn');
    DOM.scoreP1Card.classList.remove('active-turn');
  }

  DOM.turnBanner.className = 'turn-banner';
  
  if (isAiThinking) {
    DOM.turnText.textContent = `COMPUTER ALIGNING`;
    DOM.thinkingIndicator.classList.remove('hidden');
    DOM.turnBanner.classList.add(aiToken === 'X' ? 'x-turn' : 'o-turn');
    return;
  }
  
  DOM.thinkingIndicator.classList.add('hidden');

  if (gameMode === 'ai') {
    if (currentTurn === playerToken) {
      DOM.turnText.textContent = 'YOUR ENGAGEMENT';
      DOM.turnBanner.classList.add(playerToken === 'X' ? 'x-turn' : 'o-turn');
    } else {
      DOM.turnText.textContent = 'COMPUTER PROCESSING';
      DOM.turnBanner.classList.add(aiToken === 'X' ? 'x-turn' : 'o-turn');
    }
  } else if (gameMode === 'pvp') {
    DOM.turnText.textContent = `PLAYER ${currentTurn === 'X' ? '1' : '2'} TURN`;
    DOM.turnBanner.classList.add(currentTurn === 'X' ? 'x-turn' : 'o-turn');
  } else if (gameMode === 'online') {
    if (currentTurn === playerToken) {
      DOM.turnText.textContent = 'YOUR MOVE';
      DOM.turnBanner.classList.add(playerToken === 'X' ? 'x-turn' : 'o-turn');
    } else {
      DOM.turnText.textContent = `${activeLobbyFriendName.toUpperCase()} THINKING`;
      DOM.turnBanner.classList.add(aiToken === 'X' ? 'x-turn' : 'o-turn');
    }
  }
}

// --- Active Game Loop Elements ---

function bindGameScreenEvents() {
  DOM.cells.forEach(cell => {
    cell.addEventListener('mouseenter', handleCellHoverEnter);
    cell.addEventListener('mouseleave', handleCellHoverLeave);
    cell.addEventListener('click', handleCellClick);
  });

  DOM.restartBtn.addEventListener('click', () => {
    if (gameMode === 'online') {
      triggerOnlineReset();
    } else {
      SFX.play('click');
      resetGridBoard();
      initializeGameUI();
    }
  });

  DOM.resetStatsBtn.addEventListener('click', () => {
    if (gameMode === 'online') {
      triggerOnlineStatsReset();
    } else {
      SFX.play('defeat');
      scores = { p1: 0, draws: 0, p2: 0 };
      persistState();
      updateScoreboardUI();
    }
  });

  DOM.menuBtn.addEventListener('click', () => {
    SFX.play('click');
    DOM.confirmQuitModal.classList.add('active');
  });

  // Overlay Play Again button click
  DOM.overlayPlayAgain.addEventListener('click', () => {
    if (gameMode === 'online') {
      DOM.resultOverlay.classList.remove('active');
      triggerOnlineReset();
    } else {
      SFX.play('start');
      DOM.resultOverlay.classList.remove('active');
      resetGridBoard();
      initializeGameUI();
    }
  });

  DOM.overlayMenu.addEventListener('click', () => {
    DOM.resultOverlay.classList.remove('active');
    DOM.confirmQuitModal.classList.add('active');
  });

  // Reactions click
  DOM.reactButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.emoji;
      SFX.play('click');
      sendEmojiReaction(emoji);
    });
  });

  // --- End Session Workflows ---
  if (DOM.endSessionBtn) {
    DOM.endSessionBtn.addEventListener('click', () => {
      SFX.play('click');
      DOM.confirmQuitModal.classList.add('active');
    });
  }

  if (DOM.quitCancelBtn) {
    DOM.quitCancelBtn.addEventListener('click', () => {
      SFX.play('click');
      DOM.confirmQuitModal.classList.remove('active');
    });
  }

  if (DOM.quitConfirmBtn) {
    DOM.quitConfirmBtn.addEventListener('click', () => {
      SFX.play('defeat');
      DOM.confirmQuitModal.classList.remove('active');

      let modeText = "";
      let oWins = 0, oLosses = 0, oDraws = 0;

      if (gameMode === 'online') {
        modeText = `MODE: ONLINE PLAY (VS ${activeLobbyFriendName.toUpperCase()})`;
        if (currentUser && opponentUid) {
          const friendshipId = currentUser.uid < opponentUid ? `${currentUser.uid}_${opponentUid}` : `${opponentUid}_${currentUser.uid}`;
          const scoreDoc = scoresSummaryList.find(s => s.id === friendshipId);
          if (scoreDoc) {
            const isUser1 = currentUser.uid < opponentUid;
            if (isUser1) {
              oWins = scoreDoc.user1Wins || 0;
              oLosses = scoreDoc.user2Wins || 0;
            } else {
              oWins = scoreDoc.user2Wins || 0;
              oLosses = scoreDoc.user1Wins || 0;
            }
            oDraws = scoreDoc.draws || 0;
          }
        }
        
        userInitiatedDisconnect = true; // suppress generic disconnect alert
        
        // Unsubscribe from Firestore IMMEDIATELY to prevent our own snapshot listener
        // from triggering a "Session was disconnected" alert on document deletion!
        if (unsubscribeFirestore) {
          unsubscribeFirestore();
          unsubscribeFirestore = null;
        }
        
        // Cleanly update status to 'ended' in Firestore to trigger clean end for opponent
        if (activeRoomCode) {
          db.collection('rooms').doc(activeRoomCode).update({ status: 'ended' }).catch(e => console.error(e));
        }
      } else if (gameMode === 'ai') {
        modeText = `MODE: BOT - ${difficulty.toUpperCase()}`;
        oWins = overallScoresAI.wins;
        oLosses = overallScoresAI.losses;
        oDraws = overallScoresAI.draws;
      } else {
        modeText = "MODE: LOCAL PASS & PLAY";
        oWins = overallScoresPvP.wins;
        oLosses = overallScoresPvP.losses;
        oDraws = overallScoresPvP.draws;
      }

      if (DOM.summaryModeText) DOM.summaryModeText.textContent = modeText;

      // Session stats
      if (DOM.sessionWins) DOM.sessionWins.textContent = sessionScores.wins;
      if (DOM.sessionDraws) DOM.sessionDraws.textContent = sessionScores.draws;
      if (DOM.sessionLosses) DOM.sessionLosses.textContent = sessionScores.losses;

      // Overall stats
      if (DOM.overallWins) DOM.overallWins.textContent = oWins;
      if (DOM.overallDraws) DOM.overallDraws.textContent = oDraws;
      if (DOM.overallLosses) DOM.overallLosses.textContent = oLosses;

      // Show summary modal
      if (DOM.sessionSummaryModal) DOM.sessionSummaryModal.classList.add('active');
    });
  }

  if (DOM.closeSummaryBtn) {
    DOM.closeSummaryBtn.addEventListener('click', () => {
      SFX.play('click');
      if (DOM.sessionSummaryModal) DOM.sessionSummaryModal.classList.remove('active');
      
      if (gameMode === 'online') {
        if (playerRole === 'host' && activeRoomCode) {
          db.collection('rooms').doc(activeRoomCode).delete().catch(e => console.error(e));
        }
      }
      
      // Clean up active session and transition back to social lobby
      cleanupOnlineSession();
      transitionScreen(DOM.gameScreen, DOM.socialScreen);
    });
  }
}

function handleCellHoverEnter(e) {
  if (!gameActive || isAiThinking) return;
  const cell = e.target;
  const index = cell.dataset.index;
  
  if (board[index] !== '') return;
  if (gameMode === 'ai' && currentTurn !== playerToken) return;
  if (gameMode === 'online' && currentTurn !== playerToken) return;

  if (currentTurn === 'X') {
    cell.classList.add('hover-preview-x');
  } else {
    cell.classList.add('hover-preview-o');
  }
}

function handleCellHoverLeave(e) {
  const cell = e.target;
  cell.classList.remove('hover-preview-x', 'hover-preview-o');
}

function handleCellClick(e) {
  if (!gameActive || isAiThinking) return;
  const cell = e.target;
  const cellIndex = parseInt(cell.dataset.index);

  if (board[cellIndex] !== '') return;
  if (gameMode === 'ai' && currentTurn !== playerToken) return;
  if (gameMode === 'online' && currentTurn !== playerToken) return;

  SFX.play('click');

  if (gameMode === 'online') {
    executeOnlineMove(cellIndex);
  } else {
    makeMove(cellIndex, currentTurn);
  }
}

// Draw cell elements
function makeMove(index, token) {
  board[index] = token;
  const cell = DOM.cells[index];
  
  cell.classList.add('occupied');
  cell.classList.remove('hover-preview-x', 'hover-preview-o');
  cell.innerHTML = SVG_TEMPLATES[token];
  cell.classList.add(token === 'X' ? 'cell-x' : 'cell-o');
  cell.setAttribute('aria-label', `Cell filled with ${token}`);

  // Check results
  if (checkWin(board, token)) {
    handleEndGame(false, token);
    return;
  }

  if (checkDraw(board)) {
    handleEndGame(true);
    return;
  }

  currentTurn = currentTurn === 'X' ? 'O' : 'X';
  updateTurnIndicator();

  if (gameActive && gameMode === 'ai' && currentTurn === aiToken) {
    executeAiMoveWithDelay();
  }
}

function resetGridBoard() {
  board = Array(9).fill('');
  DOM.cells.forEach(cell => {
    cell.innerHTML = '';
    cell.className = 'cell';
    cell.removeAttribute('aria-label');
  });

  DOM.winningLine.className = '';
  DOM.winningLine.setAttribute('x1', '0');
  DOM.winningLine.setAttribute('y1', '0');
  DOM.winningLine.setAttribute('x2', '0');
  DOM.winningLine.setAttribute('y2', '0');
}

// --- AI Calculations ---
function executeAiMoveWithDelay() {
  isAiThinking = true;
  updateTurnIndicator();
  const delay = Math.floor(Math.random() * 400) + 500;

  setTimeout(() => {
    if (!gameActive) return;
    isAiThinking = false;
    SFX.play('click-ai');
    
    let bestMove;
    if (difficulty === 'easy') {
      bestMove = selectEasyMove();
    } else if (difficulty === 'medium') {
      bestMove = selectMediumMove();
    } else {
      bestMove = selectImpossibleMove();
    }

    makeMove(bestMove, aiToken);
  }, delay);
}

function selectEasyMove() {
  const availableIndices = getAvailableIndices(board);
  const randomIndex = Math.floor(Math.random() * availableIndices.length);
  return availableIndices[randomIndex];
}

function selectMediumMove() {
  if (Math.random() < 0.45) {
    return selectEasyMove();
  }
  return selectImpossibleMove();
}

function selectImpossibleMove() {
  let optimalMove = -1;
  let bestScore = -Infinity;
  const availableMoves = getAvailableIndices(board);

  for (let move of availableMoves) {
    board[move] = aiToken;
    let score = minimax(board, 0, false);
    board[move] = '';
    if (score > bestScore) {
      bestScore = score;
      optimalMove = move;
    }
  }
  return optimalMove;
}

function minimax(tempBoard, depth, isMaximizing) {
  if (checkWin(tempBoard, aiToken)) return 10 - depth;
  if (checkWin(tempBoard, playerToken)) return depth - 10;
  if (checkDraw(tempBoard)) return 0;

  const availableMoves = getAvailableIndices(tempBoard);

  if (isMaximizing) {
    let bestScore = -Infinity;
    for (let move of availableMoves) {
      tempBoard[move] = aiToken;
      let score = minimax(tempBoard, depth + 1, false);
      tempBoard[move] = '';
      bestScore = Math.max(score, bestScore);
    }
    return bestScore;
  } else {
    let bestScore = Infinity;
    for (let move of availableMoves) {
      tempBoard[move] = playerToken;
      let score = minimax(tempBoard, depth + 1, true);
      tempBoard[move] = '';
      bestScore = Math.min(score, bestScore);
    }
    return bestScore;
  }
}

function getAvailableIndices(currentBoard) {
  const indices = [];
  for (let i = 0; i < currentBoard.length; i++) {
    if (currentBoard[i] === '') {
      indices.push(i);
    }
  }
  return indices;
}

function checkWin(currentBoard, player) {
  return WINNING_COMBINATIONS.some(combo => {
    return combo.every(idx => currentBoard[idx] === player);
  });
}

function checkDraw(currentBoard) {
  return currentBoard.every(cell => cell !== '');
}

function getWinningCombination(currentBoard, player) {
  for (let i = 0; i < WINNING_COMBINATIONS.length; i++) {
    const combo = WINNING_COMBINATIONS[i];
    if (combo.every(idx => currentBoard[idx] === player)) {
      return { combo, index: i };
    }
  }
  return null;
}

// --- End Game Handler ---
function handleEndGame(isDraw, winner = null) {
  gameActive = false;

  // Update session and overall historic metrics
  if (isDraw) {
    sessionScores.draws++;
    if (gameMode === 'ai') {
      overallScoresAI.draws++;
      localStorage.setItem('cybertactoe_overall_ai', JSON.stringify(overallScoresAI));
    } else if (gameMode === 'pvp') {
      overallScoresPvP.draws++;
      localStorage.setItem('cybertactoe_overall_pvp', JSON.stringify(overallScoresPvP));
    }
  } else {
    if (gameMode === 'ai') {
      if (winner === playerToken) {
        sessionScores.wins++;
        overallScoresAI.wins++;
      } else {
        sessionScores.losses++;
        overallScoresAI.losses++;
      }
      localStorage.setItem('cybertactoe_overall_ai', JSON.stringify(overallScoresAI));
    } else if (gameMode === 'pvp') {
      if (winner === 'X') {
        sessionScores.wins++;
        overallScoresPvP.wins++;
      } else {
        sessionScores.losses++;
        overallScoresPvP.losses++;
      }
      localStorage.setItem('cybertactoe_overall_pvp', JSON.stringify(overallScoresPvP));
    } else if (gameMode === 'online') {
      if (winner === playerToken) {
        sessionScores.wins++;
      } else {
        sessionScores.losses++;
      }
    }
  }

  if (isDraw) {
    DOM.resultIconContainer.className = 'trophy-container draw';
    DOM.resultTitle.textContent = 'SYSTEM CONVERGENCE';
    DOM.resultTitle.className = 'result-header text-draw';
    DOM.resultSub.textContent = 'The game grid has settled into an absolute tactical equilibrium.';
    SFX.play('draw');
    revealResultOverlay(700);
    
    // Sync to friends scoreboard document on completions
    if (gameMode === 'online' && opponentUid) {
      recordGameScoreResult('draw');
    }
  } else {
    const winDetails = getWinningCombination(board, winner);
    if (winDetails) {
      winDetails.combo.forEach(idx => {
        DOM.cells[idx].classList.add('winning-cell');
      });
      drawWinningLineOverlay(winDetails.index, winner);
    }

    let isPlayerWin = false;
    
    if (gameMode === 'ai') {
      if (winner === playerToken) {
        scores.p1++;
        isPlayerWin = true;
        SFX.play('victory');
      } else {
        scores.p2++;
        SFX.play('defeat');
      }
      persistState();
      updateScoreboardUI();
    } else if (gameMode === 'pvp') {
      if (winner === 'X') {
        scores.p1++;
      } else {
        scores.p2++;
      }
      isPlayerWin = true;
      SFX.play('victory');
      persistState();
      updateScoreboardUI();
    } else if (gameMode === 'online') {
      if (winner === playerToken) {
        isPlayerWin = true;
        SFX.play('victory');
        if (opponentUid) recordGameScoreResult('win');
      } else {
        SFX.play('defeat');
        if (opponentUid) recordGameScoreResult('loss');
      }
    }

    if (gameMode === 'ai') {
      if (isPlayerWin) {
        DOM.resultIconContainer.className = 'trophy-container victory';
        DOM.resultTitle.textContent = 'VICTORY DETECTED';
        DOM.resultTitle.className = 'result-header text-victory';
        DOM.resultSub.textContent = `Fantastic alignment! You have outsmarted the ${difficulty.toUpperCase()} computer interface.`;
      } else {
        DOM.resultIconContainer.className = 'trophy-container defeat';
        DOM.resultTitle.textContent = 'DEFEAT DETECTED';
        DOM.resultTitle.className = 'result-header text-defeat';
        DOM.resultSub.textContent = `The core algorithms calculated your strategy. Re-align and attempt again.`;
      }
    } else if (gameMode === 'pvp') {
      DOM.resultIconContainer.className = 'trophy-container victory';
      DOM.resultTitle.textContent = `PLAYER ${winner} TRIUMPHS`;
      DOM.resultTitle.className = `result-header ${winner === 'X' ? 'text-victory' : 'text-defeat'}`;
      DOM.resultSub.textContent = `Strategic victory claimed in a local pass-and-play duel!`;
    } else if (gameMode === 'online') {
      if (isPlayerWin) {
        DOM.resultIconContainer.className = 'trophy-container victory';
        DOM.resultTitle.textContent = 'ONLINE GLORY';
        DOM.resultTitle.className = 'result-header text-victory';
        DOM.resultSub.textContent = `Incredible tactics! You have defeated ${activeLobbyFriendName.toUpperCase()}.`;
      } else {
        DOM.resultIconContainer.className = 'trophy-container defeat';
        DOM.resultTitle.textContent = 'QUANTUM DEFEAT';
        DOM.resultTitle.className = 'result-header text-defeat';
        DOM.resultSub.textContent = `${activeLobbyFriendName.toUpperCase()} out-calculated your layout. Re-align next round.`;
      }
    }

    revealResultOverlay(1200);
  }
}

function drawWinningLineOverlay(combinationIndex, winnerToken) {
  const coords = LINE_COORDINATES[combinationIndex];
  if (!coords) return;

  DOM.winningLine.setAttribute('x1', coords.x1.toString());
  DOM.winningLine.setAttribute('y1', coords.y1.toString());
  DOM.winningLine.setAttribute('x2', coords.x2.toString());
  DOM.winningLine.setAttribute('y2', coords.y2.toString());
  DOM.winningLine.style.strokeDashoffset = '1000';
  
  DOM.winningLine.className = '';
  DOM.winningLine.classList.add(winnerToken === 'X' ? 'line-x' : 'line-o', 'draw-line');
}

function revealResultOverlay(delay) {
  setTimeout(() => {
    DOM.resultOverlay.classList.add('active');
  }, delay);
}

function persistState() {
  if (gameMode !== 'online') {
    localStorage.setItem('cybertactoe_scores', JSON.stringify(scores));
  }
}

// ==========================================================================
// 🌐 SOCIAL MULTIPLAYER FEATURES (AUTH, FRIENDS, SEARCH, MATCHMAKING)
// ==========================================================================

// A. Real-Time Listeners initialization upon auth
function initializeSocialListeners() {
  if (!db || !currentUser) return;

  let snapOutDocs = [];
  let snapInDocs = [];

  function mergeAndRenderFriendships() {
    let list = [];
    snapOutDocs.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
    snapInDocs.forEach(doc => {
      if (!list.some(item => item.id === doc.id)) {
        list.push({ id: doc.id, ...doc.data() });
      }
    });
    friendshipsList = list;
    
    // Trigger scores summaries listener updates to sync score cards in real-time
    initializeScoresSummaryListener();
  }

  // Cleanup any active friendship listeners before rebinding
  cleanupFriendshipListeners();

  // 1. Listen for friendships in both directions (user1 and user2) in real-time
  unsubscribeFriendships1 = db.collection('friendships')
    .where('user1', '==', currentUser.uid)
    .onSnapshot((snap) => {
      snapOutDocs = snap.docs;
      mergeAndRenderFriendships();
    }, (error) => {
      console.error("Friendships listener 1 failed:", error);
    });

  unsubscribeFriendships2 = db.collection('friendships')
    .where('user2', '==', currentUser.uid)
    .onSnapshot((snap) => {
      snapInDocs = snap.docs;
      mergeAndRenderFriendships();
    }, (error) => {
      console.error("Friendships listener 2 failed:", error);
    });

  // Assign compound unsubscribe function
  unsubscribeFriendships = () => {
    cleanupFriendshipListeners();
  };

  // 2. Listen for incoming matchmaking challenges
  if (unsubscribeIncomingChallenges) {
    unsubscribeIncomingChallenges();
  }

  unsubscribeIncomingChallenges = db.collection('challenges')
    .where('guestUid', '==', currentUser.uid)
    .where('status', '==', 'pending')
    .onSnapshot((snap) => {
      if (!snap.empty) {
        // Friend challenged us!
        const challenge = snap.docs[0].data();
        const id = snap.docs[0].id;
        
        incomingChallengeAlert = id;
        activeRoomCode = challenge.roomCode;
        activeLobbyFriendName = challenge.hostName;
        opponentUid = challenge.hostUid;

        // Slide the toast down in UI
        DOM.incomingChallengeMsgText.textContent = `${challenge.hostName.toUpperCase()} HAS CHALLENGED YOU TO A GRID DUEL!`;
        DOM.incomingChallengeToast.classList.add('active');
        SFX.play('start');
      } else {
        // Challenge deleted or accepted on other end, hide alert
        DOM.incomingChallengeToast.classList.remove('active');
        incomingChallengeAlert = null;
      }
    }, (error) => {
      console.error("Incoming challenges listener failed:", error);
    });
}

function cleanupFriendshipListeners() {
  if (unsubscribeFriendships1) {
    unsubscribeFriendships1();
    unsubscribeFriendships1 = null;
  }
  if (unsubscribeFriendships2) {
    unsubscribeFriendships2();
    unsubscribeFriendships2 = null;
  }
}

function initializeScoresSummaryListener() {
  if (!db || !currentUser) return;
  
  let scoresOutDocs = [];
  let scoresInDocs = [];

  function mergeAndRenderScores() {
    let scoresList = [];
    scoresOutDocs.forEach(doc => scoresList.push({ id: doc.id, ...doc.data() }));
    scoresInDocs.forEach(doc => {
      if (!scoresList.some(item => item.id === doc.id)) {
        scoresList.push({ id: doc.id, ...doc.data() });
      }
    });
    scoresSummaryList = scoresList;
    
    // Re-render UI list cards
    renderFriendsListUI();
  }

  cleanupScoresListeners();

  // Listen to scoreboard summaries in both directions in real-time
  unsubscribeScores1 = db.collection('scores_summary')
    .where('user1', '==', currentUser.uid)
    .onSnapshot((snap) => {
      scoresOutDocs = snap.docs;
      mergeAndRenderScores();
    }, (error) => {
      console.error("Scores listener 1 failed:", error);
    });

  unsubscribeScores2 = db.collection('scores_summary')
    .where('user2', '==', currentUser.uid)
    .onSnapshot((snap) => {
      scoresInDocs = snap.docs;
      mergeAndRenderScores();
    }, (error) => {
      console.error("Scores listener 2 failed:", error);
    });

  unsubscribeScores = () => {
    cleanupScoresListeners();
  };
}

function cleanupScoresListeners() {
  if (unsubscribeScores1) {
    unsubscribeScores1();
    unsubscribeScores1 = null;
  }
  if (unsubscribeScores2) {
    unsubscribeScores2();
    unsubscribeScores2 = null;
  }
}

function cleanupSocialListeners() {
  if (unsubscribeFriendships) {
    unsubscribeFriendships();
    unsubscribeFriendships = null;
  }
  if (unsubscribeScores) {
    unsubscribeScores();
    unsubscribeScores = null;
  }
  if (unsubscribeIncomingChallenges) {
    unsubscribeIncomingChallenges();
    unsubscribeIncomingChallenges = null;
  }
  cleanupOutgoingChallenge();
}

// B. Search other players prefix logic
function executePlayerSearch() {
  const query = DOM.searchPlayerInput.value.trim().toLowerCase();
  if (!query) return;

  DOM.searchResultsList.innerHTML = '<p class="search-result-info-text">QUERYING SECURE NODES...</p>';

  db.collection('users')
    .where('searchName', '>=', query)
    .where('searchName', '<=', query + '\uf8ff')
    .limit(8)
    .get()
    .then((snap) => {
      DOM.searchResultsList.innerHTML = '';
      
      let count = 0;
      snap.forEach(doc => {
        const u = doc.data();
        
        // Exclude our own profile from search results
        if (u.uid === currentUser.uid) return;

        count++;
        createSearchResultCardUI(u);
      });

      if (count === 0) {
        DOM.searchResultsList.innerHTML = '<p class="search-result-info-text">NO COMPATIBLE PLAYERS FOUND.</p>';
      }
    })
    .catch((err) => {
      console.error(err);
      DOM.searchResultsList.innerHTML = '<p class="search-result-info-text">SEARCH ERROR: Check Firestore connectivity.</p>';
    });
}

// Create Player search result cards UI
function createSearchResultCardUI(user) {
  const card = document.createElement('div');
  card.className = 'friend-card';

  // Safeguard display name
  const cleanDisplayName = user.displayName || "Quantum Player";

  // Check relationship status
  const friendshipId = currentUser.uid < user.uid ? `${currentUser.uid}_${user.uid}` : `${user.uid}_${currentUser.uid}`;
  const existingFriendship = friendshipsList.find(f => f.id === friendshipId);
  
  let actionBtnHtml = '';
  
  if (existingFriendship) {
    if (existingFriendship.status === 'friends') {
      actionBtnHtml = `<button class="friend-btn pending-btn" disabled>FRIEND</button>`;
    } else {
      // Pending
      actionBtnHtml = `<button class="friend-btn pending-btn" disabled>PENDING</button>`;
    }
  } else {
    // None, allow adding
    actionBtnHtml = `<button class="friend-btn battle-btn add-friend-action" data-uid="${user.uid}" data-name="${cleanDisplayName}" data-photo="${user.photoURL || ''}">ADD FRIEND</button>`;
  }

  const avatarSrc = user.photoURL || `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%237928ca'/></svg>`;

  card.innerHTML = `
    <div class="friend-profile-wrap">
      <div class="friend-avatar-wrap">
        <img class="user-avatar" src="${avatarSrc}" alt="Avatar">
      </div>
      <div class="friend-meta">
        <span class="friend-name">${cleanDisplayName.toUpperCase()}</span>
      </div>
    </div>
    <div class="friend-actions">
      ${actionBtnHtml}
    </div>
  `;

  // Bind trigger click
  const addBtn = card.querySelector('.add-friend-action');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      SFX.play('click');
      sendFriendRequest(user.uid, cleanDisplayName, user.photoURL);
      addBtn.textContent = 'PENDING';
      addBtn.className = 'friend-btn pending-btn';
      addBtn.disabled = true;
    });
  }

  DOM.searchResultsList.appendChild(card);
}

// C. Friend Requests & Operations
async function sendFriendRequest(targetUid, targetName, targetPhoto) {
  if (!currentUser || !db) return;

  const friendshipId = currentUser.uid < targetUid ? `${currentUser.uid}_${targetUid}` : `${targetUid}_${currentUser.uid}`;
  
  const status = currentUser.uid < targetUid ? 'pending_1_to_2' : 'pending_2_to_1';
  
  const hostNameClean = currentUser.displayName || "Quantum Player";
  const guestNameClean = targetName || "Quantum Player";

  const requestData = {
    user1: currentUser.uid < targetUid ? currentUser.uid : targetUid,
    user2: currentUser.uid < targetUid ? targetUid : currentUser.uid,
    status: status,
    user1Name: currentUser.uid < targetUid ? hostNameClean : guestNameClean,
    user2Name: currentUser.uid < targetUid ? guestNameClean : hostNameClean,
    user1Photo: (currentUser.uid < targetUid ? currentUser.photoURL : targetPhoto) || "",
    user2Photo: (currentUser.uid < targetUid ? targetPhoto : currentUser.photoURL) || "",
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    await db.collection('friendships').doc(friendshipId).set(requestData);
  } catch (e) {
    console.error("Failed to send request", e);
  }
}

async function acceptFriendRequest(friendshipId) {
  if (!db) return;
  const friendship = friendshipsList.find(f => f.id === friendshipId);
  if (!friendship) return;

  try {
    await db.collection('friendships').doc(friendshipId).update({
      status: 'friends'
    });

    // Create empty scoreboard summaries between friends
    await db.collection('scores_summary').doc(friendshipId).set({
      user1: friendship.user1,
      user2: friendship.user2,
      user1Wins: 0,
      user2Wins: 0,
      draws: 0
    });
    
    SFX.play('victory');
  } catch (e) {
    console.error("Failed to accept friendship", e);
  }
}

async function declineOrRemoveFriendship(friendshipId) {
  if (!db) return;
  try {
    await db.collection('friendships').doc(friendshipId).delete();
    await db.collection('scores_summary').doc(friendshipId).delete();
    SFX.play('click');
  } catch (e) {
    console.error("Failed to delete friendship", e);
  }
}

// D. Sync List Rendering inside Friends panel
function renderFriendsListUI() {
  if (!currentUser) return;

  DOM.incomingRequestsList.innerHTML = '';
  DOM.activeFriendsList.innerHTML = '';
  DOM.outgoingRequestsList.innerHTML = '';

  let incomingCount = 0;
  let activeCount = 0;
  let outgoingCount = 0;

  friendshipsList.forEach(f => {
    const isUser1 = f.user1 === currentUser.uid;
    const opponentName = isUser1 ? f.user2Name : f.user1Name;
    const opponentPhoto = isUser1 ? f.user2Photo : f.user1Photo;
    const opponentId = isUser1 ? f.user2 : f.user1;

    const avatarSrc = opponentPhoto || `data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%23150d2a'/></svg>`;

    // 1. Active Friends list rendering (with SCOREBOARD metrics)
    if (f.status === 'friends') {
      activeCount++;
      const card = document.createElement('div');
      card.className = 'friend-card';

      // Find per-friend head-to-head score metrics
      const scoreDoc = scoresSummaryList.find(s => s.id === f.id);
      let wins = 0;
      let losses = 0;
      let draws = 0;

      if (scoreDoc) {
        if (isUser1) {
          wins = scoreDoc.user1Wins || 0;
          losses = scoreDoc.user2Wins || 0;
        } else {
          wins = scoreDoc.user2Wins || 0;
          losses = scoreDoc.user1Wins || 0;
        }
        draws = scoreDoc.draws || 0;
      }

      card.innerHTML = `
        <div class="friend-profile-wrap">
          <div class="friend-avatar-wrap">
            <img class="user-avatar" src="${avatarSrc}" alt="Avatar">
            <span class="friend-status-dot online"></span>
          </div>
          <div class="friend-meta">
            <span class="friend-name">${opponentName.toUpperCase()}</span>
            <span class="friend-scoreboard-summary">
              H2H: <span class="score-win">W: ${wins}</span> | <span class="score-loss">L: ${losses}</span> | <span class="score-draw">D: ${draws}</span>
            </span>
          </div>
        </div>
        <div class="friend-actions">
          <button class="friend-btn battle-btn challenge-action-btn" data-uid="${opponentId}" data-name="${opponentName}">INVITE</button>
          <button class="friend-btn decline-btn delete-friend-btn" data-fid="${f.id}" title="Remove Friend">×</button>
        </div>
      `;

      // Match Invitation Click bindings
      card.querySelector('.challenge-action-btn').addEventListener('click', () => {
        SFX.play('click');
        sendMatchChallengeInvite(opponentId, opponentName);
      });

      // Remove Friend click bindings
      card.querySelector('.delete-friend-btn').addEventListener('click', () => {
        if (confirm(`Remove ${opponentName} from friends?`)) {
          declineOrRemoveFriendship(f.id);
        }
      });

      DOM.activeFriendsList.appendChild(card);
    }
    
    // 2. Incoming handshakes requests
    else if (
      (f.status === 'pending_1_to_2' && !isUser1) || 
      (f.status === 'pending_2_to_1' && isUser1)
    ) {
      incomingCount++;
      const card = document.createElement('div');
      card.className = 'friend-card';

      card.innerHTML = `
        <div class="friend-profile-wrap">
          <div class="friend-avatar-wrap">
            <img class="user-avatar" src="${avatarSrc}" alt="Avatar">
          </div>
          <div class="friend-meta">
            <span class="friend-name">${opponentName.toUpperCase()}</span>
            <span class="friend-scoreboard-summary">Wants to be friends!</span>
          </div>
        </div>
        <div class="friend-actions">
          <button class="friend-btn accept-btn accept-request-btn" data-fid="${f.id}">ACCEPT</button>
          <button class="friend-btn decline-btn decline-request-btn" data-fid="${f.id}">DECLINE</button>
        </div>
      `;

      card.querySelector('.accept-request-btn').addEventListener('click', () => {
        acceptFriendRequest(f.id);
      });

      card.querySelector('.decline-request-btn').addEventListener('click', () => {
        declineOrRemoveFriendship(f.id);
      });

      DOM.incomingRequestsList.appendChild(card);
    }
    
    // 3. Outgoing pending requests
    else {
      outgoingCount++;
      const card = document.createElement('div');
      card.className = 'friend-card';

      card.innerHTML = `
        <div class="friend-profile-wrap">
          <div class="friend-avatar-wrap">
            <img class="user-avatar" src="${avatarSrc}" alt="Avatar">
          </div>
          <div class="friend-meta">
            <span class="friend-name">${opponentName.toUpperCase()}</span>
            <span class="friend-scoreboard-summary">Waiting for handshake...</span>
          </div>
        </div>
        <div class="friend-actions">
          <button class="friend-btn decline-btn cancel-request-btn" data-fid="${f.id}">CANCEL</button>
        </div>
      `;

      card.querySelector('.cancel-request-btn').addEventListener('click', () => {
        declineOrRemoveFriendship(f.id);
      });

      DOM.outgoingRequestsList.appendChild(card);
    }
  });

  // Toggle Visibility containers based on counts
  if (incomingCount > 0) {
    DOM.incomingRequestsContainer.classList.remove('hidden');
  } else {
    DOM.incomingRequestsContainer.classList.add('hidden');
  }

  if (outgoingCount > 0) {
    DOM.outgoingRequestsContainer.classList.remove('hidden');
  } else {
    DOM.outgoingRequestsContainer.classList.add('hidden');
  }

  if (activeCount > 0) {
    DOM.friendsEmptyMsg.classList.add('hidden');
  } else {
    DOM.friendsEmptyMsg.classList.remove('hidden');
  }
}

// E. Real-Time Push Matchmaking Match Challenges
async function sendMatchChallengeInvite(targetUid, friendName) {
  if (!db || !currentUser) return;

  const challengeId = `${currentUser.uid}_${targetUid}`;
  const code = generateRoomCode();

  const cleanFriendName = friendName || "Quantum Player";

  activeRoomCode = code;
  activeLobbyFriendName = cleanFriendName;
  opponentUid = targetUid;

  DOM.outgoingChallengeMsg.textContent = `Challenging ${cleanFriendName.toUpperCase()} to a cyber grid battle. Awaiting connection handshake...`;
  DOM.outgoingChallengeModal.classList.add('active');

  // Create the lobby room document immediately in Firestore
  // This completely resolves the race condition, guaranteeing the room document
  // exists by the time the guest accepts the invitation alert.
  const initialRoomData = {
    board: Array(9).fill(''),
    currentTurn: 'X',
    hostToken: 'X',
    guestToken: 'O',
    hostActive: true,
    guestActive: false, // guest not joined yet
    status: 'waiting',
    winner: null,
    winningLineIndex: null,
    scores: { p1: 0, draws: 0, p2: 0 },
    lastReaction: { emoji: '', sender: '', id: 0 },
    timestamp: Date.now()
  };

  const challengeData = {
    hostUid: currentUser.uid,
    guestUid: targetUid,
    hostName: currentUser.displayName || "Quantum Player",
    status: 'pending',
    roomCode: code,
    timestamp: firebase.firestore.FieldValue.serverTimestamp()
  };

  try {
    // Write both docs to Firestore
    await db.collection('rooms').doc(code).set(initialRoomData);
    await db.collection('challenges').doc(challengeId).set(challengeData);
    
    // Listen to this challenge document
    listenToOutgoingChallenge(challengeId);
  } catch (e) {
    console.error(e);
    DOM.outgoingChallengeModal.classList.remove('active');
    alert("Matchmaking write error. Check security rules configurations.");
  }
}

function listenToOutgoingChallenge(challengeId) {
  cleanupOutgoingChallenge();

  unsubscribeOutgoingChallenge = db.collection('challenges').doc(challengeId)
    .onSnapshot((snap) => {
      if (!snap.exists) return;
      const data = snap.data();

      if (data.status === 'accepted') {
        // Friend accepted challenge! We just transition straight onto the board
        // as the room document already exists and guest has set guestActive: true.
        gameMode = 'online';
        playerRole = 'host';
        playerToken = 'X';
        aiToken = 'O';

        // Hide waiting overlay
        DOM.outgoingChallengeModal.classList.remove('active');
        cleanupOutgoingChallenge();

        // Connect room snapshot & initialize UI
        listenToRoom(activeRoomCode);
        initializeGameUI();
        transitionScreen(DOM.socialScreen, DOM.gameScreen);

        // Delete matchmaking doc as it is resolved
        db.collection('challenges').doc(challengeId).delete();
      } 
      
      else if (data.status === 'declined') {
        alert("CHALLENGE DECLINED: Your friend is not available.");
        DOM.outgoingChallengeModal.classList.remove('active');
        cleanupOutgoingChallenge();
        
        // Clean up both challenge doc and the empty lobby room doc
        db.collection('challenges').doc(challengeId).delete();
        db.collection('rooms').doc(activeRoomCode).delete();
      }
    });
}

function cleanupOutgoingChallenge() {
  if (unsubscribeOutgoingChallenge) {
    unsubscribeOutgoingChallenge();
    unsubscribeOutgoingChallenge = null;
  }
}

async function abortOutgoingChallenge() {
  if (!currentUser || !opponentUid) return;
  const challengeId = `${currentUser.uid}_${opponentUid}`;
  const code = activeRoomCode; // Cache the code before cleanup clears it
  DOM.outgoingChallengeModal.classList.remove('active');
  cleanupOutgoingChallenge();
  
  try {
    await db.collection('challenges').doc(challengeId).delete();
    if (code) {
      await db.collection('rooms').doc(code).delete();
    }
  } catch (e) {
    console.error(e);
  }
}

// Incoming Challenge Alerts accepting
async function acceptIncomingChallenge() {
  if (!db || !incomingChallengeAlert || !activeRoomCode) return;

  const challengeId = incomingChallengeAlert;
  const code = activeRoomCode;
  
  // Set guest configurations
  gameMode = 'online';
  playerRole = 'guest';
  playerToken = 'O';
  aiToken = 'X';

  try {
    // 1. Mark guest presence and status as playing in the room document first
    const roomRef = db.collection('rooms').doc(code);
    await roomRef.update({
      guestActive: true,
      status: 'playing'
    });

    // 2. Accept challenge in Firestore (so host's listener fires and transitions)
    await db.collection('challenges').doc(challengeId).update({
      status: 'accepted'
    });

    // Hide incoming toast dialog alert
    DOM.incomingChallengeToast.classList.remove('active');
    
    // Connect room snapshot & initialize UI
    listenToRoom(code);
    initializeGameUI();
    transitionScreen(DOM.socialScreen, DOM.gameScreen);
  } catch (e) {
    console.error(e);
    alert("Connection to battle room failed. The host may have aborted the session.");
    DOM.incomingChallengeToast.classList.remove('active');
  }
}

async function declineIncomingChallenge() {
  if (!db || !incomingChallengeAlert) return;
  const challengeId = incomingChallengeAlert;
  DOM.incomingChallengeToast.classList.remove('active');

  try {
    await db.collection('challenges').doc(challengeId).update({
      status: 'declined'
    });
  } catch (e) {
    console.error(e);
  }
}

// F. Head-to-Head persistent score update upon round completion
async function recordGameScoreResult(type) {
  if (!db || !currentUser || !opponentUid) return;

  const friendshipId = currentUser.uid < opponentUid ? `${currentUser.uid}_${opponentUid}` : `${opponentUid}_${currentUser.uid}`;
  const scoresRef = db.collection('scores_summary').doc(friendshipId);

  const isUser1 = currentUser.uid < opponentUid;

  try {
    if (type === 'win') {
      if (isUser1) {
        await scoresRef.update({
          user1Wins: firebase.firestore.FieldValue.increment(1)
        });
      } else {
        await scoresRef.update({
          user2Wins: firebase.firestore.FieldValue.increment(1)
        });
      }
    } else if (type === 'loss') {
      if (isUser1) {
        await scoresRef.update({
          user2Wins: firebase.firestore.FieldValue.increment(1)
        });
      } else {
        await scoresRef.update({
          user1Wins: firebase.firestore.FieldValue.increment(1)
        });
      }
    } else if (type === 'draw') {
      await scoresRef.update({
        draws: firebase.firestore.FieldValue.increment(1)
      });
    }
  } catch (e) {
    console.error("Failed to update scoreboard summary doc", e);
  }
}

// ==========================================================================
// 🌐 REAL-TIME ONLINE LOBBY ENGINES (MANUAL BY CODE FALLBACK)
// ==========================================================================

async function createOnlineRoom() {
  if (!firebaseReady) return;
  const code = generateRoomCode();
  activeRoomCode = code;
  
  const roomRef = db.collection('rooms').doc(code);
  
  const initialData = {
    board: Array(9).fill(''),
    currentTurn: 'X',
    hostToken: playerToken,
    guestToken: aiToken,
    hostActive: true,
    guestActive: false,
    status: 'waiting',
    winner: null,
    winningLineIndex: null,
    scores: { p1: 0, draws: 0, p2: 0 },
    lastReaction: { emoji: '', sender: '', id: 0 },
    timestamp: Date.now()
  };
  
  DOM.createRoomBtn.textContent = 'CONNECTING...';
  
  try {
    await roomRef.set(initialData);
    DOM.hostRoomCode.textContent = code;
    DOM.shareControlsContainer.classList.remove('hidden');
    DOM.createRoomBtn.classList.add('hidden');
    DOM.hostStatusMsg.textContent = 'AWAITING CODE CONNECTION...';
    listenToRoom(code);
  } catch (e) {
    console.error(e);
    DOM.createRoomBtn.textContent = 'CREATE ROOM';
  }
}

async function joinOnlineRoom(code) {
  if (!firebaseReady) return;
  code = code.trim().toUpperCase();
  if (code.length !== 6) return;
  
  try {
    const docRef = db.collection('rooms').doc(code);
    const docSnap = await docRef.get();
    
    if (!docSnap.exists) {
      alert("Room does not exist.");
      return;
    }
    
    const data = docSnap.data();
    if (data.guestActive) {
      alert("Room is already full.");
      return;
    }
    
    activeRoomCode = code;
    playerToken = data.guestToken;
    aiToken = data.hostToken;
    
    await docRef.update({
      guestActive: true,
      status: 'playing'
    });
    
    listenToRoom(code);
  } catch (e) {
    console.error(e);
  }
}

function listenToRoom(code) {
  if (unsubscribeFirestore) {
    unsubscribeFirestore();
  }
  
  const docRef = db.collection('rooms').doc(code);
  
  unsubscribeFirestore = docRef.onSnapshot((snapshot) => {
    if (!snapshot.exists) {
      if (userInitiatedDisconnect) return;
      alert("Session was disconnected.");
      cleanupOnlineSession();
      transitionScreen(DOM.gameScreen, DOM.socialScreen);
      return;
    }
    
    const data = snapshot.data();
    handleRoomUpdate(data);
  }, (err) => {
    console.error("Firestore onSnapshot error:", err);
  });
}

function handleRoomUpdate(data) {
  if (data.status === 'ended') {
    // Opponent ended the session cleanly! Show statistics modal instead of generic disconnect alert.
    userInitiatedDisconnect = true; // suppress generic disconnect alert
    if (unsubscribeFirestore) {
      unsubscribeFirestore();
      unsubscribeFirestore = null;
    }

    let modeText = `MODE: ONLINE PLAY (VS ${activeLobbyFriendName.toUpperCase()})`;
    let oWins = 0, oLosses = 0, oDraws = 0;

    if (currentUser && opponentUid) {
      const friendshipId = currentUser.uid < opponentUid ? `${currentUser.uid}_${opponentUid}` : `${opponentUid}_${currentUser.uid}`;
      const scoreDoc = scoresSummaryList.find(s => s.id === friendshipId);
      if (scoreDoc) {
        const isUser1 = currentUser.uid < opponentUid;
        if (isUser1) {
          oWins = scoreDoc.user1Wins || 0;
          oLosses = scoreDoc.user2Wins || 0;
        } else {
          oWins = scoreDoc.user2Wins || 0;
          oLosses = scoreDoc.user1Wins || 0;
        }
        oDraws = scoreDoc.draws || 0;
      }
    }

    if (DOM.summaryModeText) DOM.summaryModeText.textContent = modeText;

    // Session stats
    if (DOM.sessionWins) DOM.sessionWins.textContent = sessionScores.wins;
    if (DOM.sessionDraws) DOM.sessionDraws.textContent = sessionScores.draws;
    if (DOM.sessionLosses) DOM.sessionLosses.textContent = sessionScores.losses;

    // Overall stats
    if (DOM.overallWins) DOM.overallWins.textContent = oWins;
    if (DOM.overallDraws) DOM.overallDraws.textContent = oDraws;
    if (DOM.overallLosses) DOM.overallLosses.textContent = oLosses;

    // Show summary modal
    if (DOM.sessionSummaryModal) DOM.sessionSummaryModal.classList.add('active');
    
    // Clean up room code
    activeRoomCode = null;
    return;
  }

  // transition check
  const isSocialActive = DOM.socialScreen.classList.contains('active');
  
  if (data.guestActive && data.hostActive && isSocialActive) {
    SFX.play('start');
    if (playerRole === 'host') {
      playerToken = data.hostToken;
      aiToken = data.guestToken;
    } else {
      playerToken = data.guestToken;
      aiToken = data.hostToken;
    }
    initializeGameUI();
    transitionScreen(DOM.socialScreen, DOM.gameScreen);
  }
  
  scores = data.scores;
  updateScoreboardUI();
  
  // cells sync
  for (let i = 0; i < 9; i++) {
    if (data.board[i] !== board[i]) {
      const token = data.board[i];
      if (token === '') {
        board[i] = '';
        DOM.cells[i].innerHTML = '';
        DOM.cells[i].className = 'cell';
        DOM.cells[i].removeAttribute('aria-label');
      } else {
        board[i] = token;
        const cell = DOM.cells[i];
        cell.classList.add('occupied');
        cell.classList.remove('hover-preview-x', 'hover-preview-o');
        cell.innerHTML = SVG_TEMPLATES[token];
        cell.classList.add(token === 'X' ? 'cell-x' : 'cell-o');
        cell.setAttribute('aria-label', `Cell filled with ${token}`);
        
        if (token === playerToken) {
          SFX.play('click');
        } else {
          SFX.play('click-ai');
        }
      }
    }
  }
  
  currentTurn = data.currentTurn;
  updateTurnIndicator();
  
  if (data.status === 'playing' && !gameActive) {
    gameActive = true;
    DOM.resultOverlay.classList.remove('active');
    resetGridBoard();
    updateTurnIndicator();
  }
  
  if (data.status === 'won' && gameActive) {
    gameActive = false;
    const winDetails = getWinningCombination(board, data.winner);
    if (winDetails) {
      winDetails.combo.forEach(idx => {
        DOM.cells[idx].classList.add('winning-cell');
      });
      drawWinningLineOverlay(winDetails.index, data.winner);
    }
    handleEndGame(false, data.winner);
  }
  
  if (data.status === 'draw' && gameActive) {
    gameActive = false;
    handleEndGame(true);
  }
  
  if (data.lastReaction && data.lastReaction.id !== lastReactionId) {
    if (data.lastReaction.sender !== playerRole) {
      spawnFloatingEmojiUI(data.lastReaction.emoji);
    }
    lastReactionId = data.lastReaction.id;
  }
}

async function executeOnlineMove(cellIndex) {
  if (!activeRoomCode || currentTurn !== playerToken || !gameActive) return;
  
  const docRef = db.collection('rooms').doc(activeRoomCode);
  const nextBoard = [...board];
  nextBoard[cellIndex] = playerToken;
  
  const nextTurn = playerToken === 'X' ? 'O' : 'X';
  let status = 'playing';
  let winner = null;
  let winIndex = null;
  
  if (checkWin(nextBoard, playerToken)) {
    status = 'won';
    winner = playerToken;
    const winDetails = getWinningCombination(nextBoard, playerToken);
    winIndex = winDetails ? winDetails.index : null;
  } else if (checkDraw(nextBoard)) {
    status = 'draw';
  }
  
  const updates = {
    board: nextBoard,
    currentTurn: nextTurn,
    status: status,
    winner: winner,
    winningLineIndex: winIndex
  };
  
  if (status === 'won') {
    const updatedScores = { ...scores };
    if (playerRole === 'host') {
      updatedScores.p1++;
    } else {
      updatedScores.p2++;
    }
    updates.scores = updatedScores;
  } else if (status === 'draw') {
    const updatedScores = { ...scores };
    updatedScores.draws++;
    updates.scores = updatedScores;
  }
  
  try {
    await docRef.update(updates);
  } catch (e) {
    console.error(e);
    alert("Network sync failure: " + e.message + "\nVerify Firestore rules allow writes to /rooms.");
  }
}

async function triggerOnlineReset() {
  if (!activeRoomCode) return;
  const docRef = db.collection('rooms').doc(activeRoomCode);
  try {
    await docRef.update({
      board: Array(9).fill(''),
      currentTurn: 'X',
      status: 'playing',
      winner: null,
      winningLineIndex: null
    });
  } catch (e) {
    console.error(e);
  }
}

async function triggerOnlineStatsReset() {
  if (!activeRoomCode) return;
  const docRef = db.collection('rooms').doc(activeRoomCode);
  try {
    await docRef.update({
      scores: { p1: 0, draws: 0, p2: 0 }
    });
    SFX.play('defeat');
  } catch (e) {
    console.error(e);
  }
}

async function sendEmojiReaction(emoji) {
  if (!activeRoomCode) return;
  const docRef = db.collection('rooms').doc(activeRoomCode);
  try {
    await docRef.update({
      lastReaction: {
        emoji: emoji,
        sender: playerRole,
        id: Date.now()
      }
    });
    spawnFloatingEmojiUI(emoji);
  } catch (e) {
    console.error(e);
  }
}

function spawnFloatingEmojiUI(emoji) {
  const bubble = document.createElement('div');
  bubble.className = 'emoji-floating-bubble';
  bubble.textContent = emoji;
  const randomLeft = Math.floor(Math.random() * 60) + 20;
  bubble.style.left = `${randomLeft}%`;
  DOM.floatingEmojiCanvas.appendChild(bubble);
  setTimeout(() => {
    bubble.remove();
  }, 1800);
}

function cleanupOnlineSession() {
  if (unsubscribeFirestore) {
    unsubscribeFirestore();
    unsubscribeFirestore = null;
  }
  userInitiatedDisconnect = false;
  DOM.hostRoomCode.textContent = '------';
  DOM.shareControlsContainer.classList.add('hidden');
  DOM.createRoomBtn.classList.remove('hidden');
  DOM.joinRoomInput.value = '';
  activeRoomCode = null;
  playerRole = null;
  opponentUid = null;
  activeLobbyFriendName = "";
}

async function checkDeepLinkAutoJoin() {
  const urlParams = new URLSearchParams(window.location.search);
  const room = urlParams.get('room') || urlParams.get('join');
  
  if (room && room.trim().length === 6 && firebaseReady) {
    const cleanRoom = room.trim().toUpperCase();
    try {
      const snap = await db.collection('rooms').doc(cleanRoom).get();
      if (snap.exists) {
        const data = snap.data();
        if (data.gameType === 'uno') {
          joinUnoLobby(cleanRoom);
        } else {
          gameMode = 'online';
          playerRole = 'guest';
          activeLobbyFriendName = "ONLINE HOST";
          opponentUid = null;
          joinOnlineRoom(cleanRoom);
        }
      }
    } catch(e) {
      console.error(e);
    }
  }
}

// --- Room Code Generator ---
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// --- Core Entry Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  bindSetupScreenEvents();
  bindGameScreenEvents();
  loadPersistedState();
});
