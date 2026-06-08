/* ==========================================================================
   CYBER UNO - MULTIPLAYER CARD PROTOCOL ENGINE
   ========================================================================== */

// --- UNO Global State Variables ---
let unoRoomCode = null;
let unoPlayerRole = null; // 'host' or 'guest'
let unoPlayersList = []; // Array of UIDs connected
let unoPlayersInfo = {}; // Map of UID -> { displayName, photoURL }
let unoHand = []; // Local player's cards
let unoCardCounts = {}; // Map of UID -> cardCount
let unoActiveTurnIndex = 0;
let unoTurnDirection = 1; // 1 for clockwise, -1 for counter-clockwise
let unoCurrentColor = "";
let unoCurrentValue = "";
let unoDiscardTop = null;
let unoUnsubscribeRoom = null;
let unoUnsubscribeHand = null;
let unoTimerInterval = null;
let unoLocalTimer = 30;
let unoHostTimerCheck = null;
let unoSelectedCardIndex = null;
let unoHasCalledUnoThisTurn = false;

// Card Deck Constants
const UNO_COLORS = ['red', 'blue', 'yellow', 'green'];
const UNO_VALUES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2'];

// --- DOM Cache for UNO ---
const UNODOM = {
  protocolTictactoeBtn: document.getElementById('protocol-tictactoe-btn'),
  protocolUnoBtn: document.getElementById('protocol-uno-btn'),
  tictactoeModesContainer: document.getElementById('tictactoe-modes-container'),
  unoModesContainer: document.getElementById('uno-modes-container'),
  
  createUnoBtn: document.getElementById('create-uno-btn'),
  joinUnoInput: document.getElementById('join-uno-input'),
  joinUnoBtn: document.getElementById('join-uno-btn'),
  
  unoLobbyScreen: document.getElementById('uno-lobby-screen'),
  unoLobbyCode: document.getElementById('uno-lobby-code'),
  unoConnectedCount: document.getElementById('uno-connected-count'),
  unoLobbyPlayersList: document.getElementById('uno-lobby-players-list'),
  unoStartGameBtn: document.getElementById('uno-start-game-btn'),
  unoExitLobbyBtn: document.getElementById('uno-exit-lobby-btn'),
  
  unoGameScreen: document.getElementById('uno-game-screen'),
  unoOpponentsList: document.getElementById('uno-opponents-list'),
  unoDrawPile: document.getElementById('uno-draw-pile'),
  unoDiscardPile: document.getElementById('uno-discard-pile'),
  unoDirectionRing: document.getElementById('uno-direction-ring'),
  unoHudColor: document.getElementById('uno-hud-color'),
  unoHudTimer: document.getElementById('uno-hud-timer'),
  unoTurnBanner: document.getElementById('uno-turn-banner'),
  unoCatchBtn: document.getElementById('uno-catch-btn'),
  unoQuitBtn: document.getElementById('uno-quit-btn'),
  unoCallBtn: document.getElementById('uno-call-btn'),
  unoLocalHand: document.getElementById('uno-local-hand'),
  appHeader: document.querySelector('.app-header')
};

// --- Initialization Entry point ---
document.addEventListener('DOMContentLoaded', () => {
  bindUnoMenuEvents();
});

// Helpers: show/hide UNO game screen (flex layout) and suppress the app header
function showUnoGameScreen() {
  UNODOM.unoGameScreen.style.display = 'flex';
  if (UNODOM.appHeader) UNODOM.appHeader.style.display = 'none';
}
function hideUnoGameScreen() {
  UNODOM.unoGameScreen.style.display = 'none';
  if (UNODOM.appHeader) UNODOM.appHeader.style.display = '';
}

// A. Protocol Menu switcher
function bindUnoMenuEvents() {
  if (UNODOM.protocolTictactoeBtn && UNODOM.protocolUnoBtn) {
    UNODOM.protocolTictactoeBtn.addEventListener('click', () => {
      SFX.play('click');
      UNODOM.protocolTictactoeBtn.classList.add('active');
      UNODOM.protocolUnoBtn.classList.remove('active');
      UNODOM.tictactoeModesContainer.classList.remove('hidden');
      UNODOM.unoModesContainer.classList.add('hidden');
    });

    UNODOM.protocolUnoBtn.addEventListener('click', () => {
      SFX.play('click');
      UNODOM.protocolUnoBtn.classList.add('active');
      UNODOM.protocolTictactoeBtn.classList.remove('active');
      UNODOM.unoModesContainer.classList.remove('hidden');
      UNODOM.tictactoeModesContainer.classList.add('hidden');
    });
  }

  // Lobby triggers
  if (UNODOM.createUnoBtn) {
    UNODOM.createUnoBtn.addEventListener('click', createUnoLobby);
  }
  if (UNODOM.joinUnoBtn) {
    UNODOM.joinUnoBtn.addEventListener('click', () => {
      const code = UNODOM.joinUnoInput.value.trim().toUpperCase();
      if (code.length === 6) {
        joinUnoLobby(code);
      } else {
        alert("Please enter a valid 6-digit room code.");
      }
    });
  }
  if (UNODOM.unoExitLobbyBtn) {
    UNODOM.unoExitLobbyBtn.addEventListener('click', abandonUnoLobby);
  }
  if (UNODOM.unoStartGameBtn) {
    UNODOM.unoStartGameBtn.addEventListener('click', startUnoGame);
  }
  if (UNODOM.unoQuitBtn) {
    UNODOM.unoQuitBtn.addEventListener('click', () => {
      if (confirm("TERMINATE CARD PROTOCOL?\nAre you sure you want to abandon the deck duel?")) {
        abandonUnoGame();
      }
    });
  }
  if (UNODOM.unoDrawPile) {
    UNODOM.unoDrawPile.addEventListener('click', triggerDrawCardAction);
  }
  if (UNODOM.unoCallBtn) {
    UNODOM.unoCallBtn.addEventListener('click', triggerUnoCallAction);
  }
  if (UNODOM.unoCatchBtn) {
    UNODOM.unoCatchBtn.addEventListener('click', triggerUnoCatchAction);
  }

  // Color picker removed — wild card color is chosen automatically
}

// B. Lobby Handshake (Create / Join / Exit)
async function createUnoLobby() {
  if (!firebaseReady || !currentUser) {
    alert("Please authenticate using your Google account first.");
    return;
  }
  SFX.play('start');
  const code = generateRoomCode();
  unoRoomCode = code;
  unoPlayerRole = 'host';

  const initialLobbyData = {
    gameType: 'uno',
    status: 'waiting',
    hostUid: currentUser.uid,
    hostName: currentUser.displayName || "Quantum Player",
    players: [currentUser.uid],
    playersInfo: {
      [currentUser.uid]: {
        uid: currentUser.uid,
        displayName: currentUser.displayName || "Quantum Player",
        photoURL: currentUser.photoURL || ""
      }
    },
    cardCounts: {
      [currentUser.uid]: 0
    },
    active_turn_index: 0,
    turn_direction: 1,
    current_color: "",
    current_value: "",
    discard_pile: [],
    pending_action: null,
    timestamp: Date.now()
  };

  UNODOM.createUnoBtn.textContent = 'CONNECTING...';

  try {
    await db.collection('rooms').doc(code).set(initialLobbyData);
    UNODOM.unoLobbyCode.textContent = code;
    UNODOM.unoConnectedCount.textContent = "1";
    
    // Transition Screen
    transitionScreen(DOM.socialScreen, UNODOM.unoLobbyScreen);
    UNODOM.createUnoBtn.textContent = 'CREATE SECURE UNO LOBBY';
    
    listenToUnoLobby(code);
  } catch (e) {
    console.error(e);
    UNODOM.createUnoBtn.textContent = 'CREATE SECURE UNO LOBBY';
    alert("Matchmaking write error. Check your network connection.");
  }
}

async function joinUnoLobby(code) {
  if (!firebaseReady || !currentUser) {
    alert("Please authenticate using your Google account first.");
    return;
  }
  SFX.play('click');
  code = code.trim().toUpperCase();

  try {
    const docRef = db.collection('rooms').doc(code);
    const snap = await docRef.get();

    if (!snap.exists) {
      alert("Room does not exist.");
      return;
    }

    const data = snap.data();
    if (data.gameType !== 'uno') {
      alert("This room is configured for another protocol.");
      return;
    }
    if (data.status !== 'waiting') {
      alert("This lobby battle is already in progress.");
      return;
    }
    if (data.players.includes(currentUser.uid)) {
      // Re-joining
      unoRoomCode = code;
      unoPlayerRole = data.hostUid === currentUser.uid ? 'host' : 'guest';
      transitionScreen(DOM.socialScreen, UNODOM.unoLobbyScreen);
      listenToUnoLobby(code);
      return;
    }
    if (data.players.length >= 5) {
      alert("Lobby is full (maximum 5 combatants allowed).");
      return;
    }

    unoRoomCode = code;
    unoPlayerRole = 'guest';

    const updatedPlayers = [...data.players, currentUser.uid];
    const updatedInfo = { ...data.playersInfo };
    updatedInfo[currentUser.uid] = {
      uid: currentUser.uid,
      displayName: currentUser.displayName || "Quantum Player",
      photoURL: currentUser.photoURL || ""
    };

    const updatedCounts = { ...data.cardCounts };
    updatedCounts[currentUser.uid] = 0;

    await docRef.update({
      players: updatedPlayers,
      playersInfo: updatedInfo,
      cardCounts: updatedCounts
    });

    UNODOM.unoLobbyCode.textContent = code;
    transitionScreen(DOM.socialScreen, UNODOM.unoLobbyScreen);
    listenToUnoLobby(code);
  } catch (e) {
    console.error(e);
    alert("Connection to card lobby failed.");
  }
}

async function abandonUnoLobby() {
  if (!unoRoomCode) return;
  SFX.play('click');

  const code = unoRoomCode;
  cleanupUnoListeners();

  try {
    const docRef = db.collection('rooms').doc(code);
    const snap = await docRef.get();

    if (snap.exists) {
      const data = snap.data();
      if (data.hostUid === currentUser.uid) {
        // Host leaves, cleanly dissolve lobby
        await docRef.delete();
      } else {
        // Guest leaves, remove player presence
        const updatedPlayers = data.players.filter(uid => uid !== currentUser.uid);
        const updatedInfo = { ...data.playersInfo };
        delete updatedInfo[currentUser.uid];
        const updatedCounts = { ...data.cardCounts };
        delete updatedCounts[currentUser.uid];

        await docRef.update({
          players: updatedPlayers,
          playersInfo: updatedInfo,
          cardCounts: updatedCounts
        });
      }
    }
  } catch (e) {
    console.error(e);
  }

  transitionScreen(UNODOM.unoLobbyScreen, DOM.socialScreen);
  unoRoomCode = null;
  unoPlayerRole = null;
}

// C. Lobby real-time observer
function listenToUnoLobby(code) {
  if (unoUnsubscribeRoom) unoUnsubscribeRoom();

  unoUnsubscribeRoom = db.collection('rooms').doc(code).onSnapshot((snapshot) => {
    if (!snapshot.exists) {
      alert("Lobby has been dissolved by the Host.");
      cleanupUnoListeners();
      transitionScreen(UNODOM.unoLobbyScreen, DOM.socialScreen);
      unoRoomCode = null;
      unoPlayerRole = null;
      return;
    }

    const data = snapshot.data();
    if (data.status === 'playing') {
      // Game started! Transition straight to board
      cleanupUnoListeners();
      enterUnoGameBoard(data);
      return;
    }

    renderLobbyPlayersUI(data.players, data.playersInfo, data.hostUid);
  }, (err) => {
    console.error("UNO lobby snap error:", err);
  });
}

function renderLobbyPlayersUI(players, info, hostUid) {
  UNODOM.unoLobbyPlayersList.innerHTML = '';
  UNODOM.unoConnectedCount.textContent = players.length;

  players.forEach(uid => {
    const p = info[uid] || { displayName: "Quantum Combatant", photoURL: "" };
    const avatarSrc = p.photoURL || "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y";
    const isHost = uid === hostUid;

    const card = document.createElement('div');
    card.className = 'friend-card';
    card.style.padding = '10px 15px';
    card.innerHTML = `
      <div class="friend-profile-wrap">
        <div class="friend-avatar-wrap">
          <img class="user-avatar" src="${avatarSrc}" alt="Avatar">
          <span class="friend-status-dot online"></span>
        </div>
        <div class="friend-meta">
          <span class="friend-name" style="color: #fff;">${p.displayName.toUpperCase()}</span>
          <span class="friend-scoreboard-summary" style="color: ${isHost ? 'var(--color-x)' : 'var(--color-text-dim)'}; font-size: 0.6rem;">
            ${isHost ? 'AUTHORITATIVE HOST' : 'GRID CLIENT CONNECTED'}
          </span>
        </div>
      </div>
    `;
    UNODOM.unoLobbyPlayersList.appendChild(card);
  });

  // Toggle host Start Game button
  if (unoPlayerRole === 'host') {
    UNODOM.unoStartGameBtn.style.display = 'block';
    if (players.length >= 3 && players.length <= 5) {
      UNODOM.unoStartGameBtn.classList.remove('disabled');
      UNODOM.unoStartGameBtn.style.opacity = '1';
      UNODOM.unoStartGameBtn.style.cursor = 'pointer';
      UNODOM.unoStartGameBtn.removeAttribute('disabled');
    } else {
      UNODOM.unoStartGameBtn.classList.add('disabled');
      UNODOM.unoStartGameBtn.style.opacity = '0.5';
      UNODOM.unoStartGameBtn.style.cursor = 'not-allowed';
      UNODOM.unoStartGameBtn.setAttribute('disabled', 'true');
    }
  } else {
    UNODOM.unoStartGameBtn.style.display = 'none';
  }
}

// D. Authoritative Server logic (Fisher-Yates and CaaS engine)
function buildUnoDeck() {
  const deck = [];
  
  // 1. Number Cards (0-9)
  UNO_COLORS.forEach(color => {
    // One 0 card
    deck.push({ id: `c_${color}_0`, color: color, value: '0', type: 'number' });
    // Two of each 1-9
    for (let v = 1; v <= 9; v++) {
      deck.push({ id: `c_${color}_${v}_a`, color: color, value: v.toString(), type: 'number' });
      deck.push({ id: `c_${color}_${v}_b`, color: color, value: v.toString(), type: 'number' });
    }

    // 2. Action Cards (Skip, Reverse, Draw Two)
    ['skip', 'reverse', 'draw2'].forEach(val => {
      deck.push({ id: `c_${color}_${val}_a`, color: color, value: val, type: 'action' });
      deck.push({ id: `c_${color}_${val}_b`, color: color, value: val, type: 'action' });
    });
  });

  // 3. Wild Cards (4 Wild, 4 Wild Draw Four)
  for (let i = 1; i <= 4; i++) {
    deck.push({ id: `c_wild_${i}`, color: 'wild', value: 'wild', type: 'wild' });
    deck.push({ id: `c_draw4_${i}`, color: 'wild', value: 'draw4', type: 'wild' });
  }

  return deck;
}

// Fisher-Yates Shuffling
function shuffleDeck(deck) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

async function startUnoGame() {
  if (unoPlayerRole !== 'host' || !unoRoomCode) return;
  SFX.play('start');

  try {
    const docRef = db.collection('rooms').doc(unoRoomCode);
    const snap = await docRef.get();
    const data = snap.data();
    
    const players = data.players;
    if (players.length < 3 || players.length > 5) return;

    // 1. Compile deck and partition hands
    let deck = shuffleDeck(buildUnoDeck());
    const initialCardCounts = {};

    // Deal 7 cards to each player subcollection document
    for (let uid of players) {
      const hand = deck.splice(0, 7);
      initialCardCounts[uid] = 7;
      await docRef.collection('private_hands').doc(uid).set({ hand: hand });
    }

    // 2. Discard Pile top card setup (ensure first card is a standard number card for clean starts)
    let firstCardIdx = deck.findIndex(c => c.color !== 'wild' && c.type === 'number');
    if (firstCardIdx === -1) firstCardIdx = 0;
    const firstCard = deck.splice(firstCardIdx, 1)[0];

    // Save remainder deck state securely (only Host-accessible subcollection)
    await docRef.collection('private_deck').doc('state').set({ deck: deck });

    // 3. Update public room state to trigger gameplay transition
    await docRef.update({
      status: 'playing',
      current_color: firstCard.color,
      current_value: firstCard.value,
      discard_pile: [firstCard],
      cardCounts: initialCardCounts,
      active_turn_index: 0,
      turn_direction: 1,
      turn_timestamp: Date.now(),
      pending_action: null
    });

  } catch (e) {
    console.error(e);
    alert("Game compilation failure: " + e.message);
  }
}

// E. Enter game board and configure UI listeners
function enterUnoGameBoard(lobbyData) {
  unoRoomCode = lobbyData.roomId || unoRoomCode;
  
  // Transition views
  // Transition lobby out, game screen in (flex layout, no app header)
  transitionScreen(UNODOM.unoLobbyScreen, UNODOM.unoGameScreen);
  showUnoGameScreen();

  // Setup parallel listeners
  listenToUnoGameRoom(unoRoomCode);
  listenToPrivateHand(unoRoomCode);
}

function listenToUnoGameRoom(code) {
  if (unoUnsubscribeRoom) unoUnsubscribeRoom();

  const docRef = db.collection('rooms').doc(code);

  unoUnsubscribeRoom = docRef.onSnapshot(async (snapshot) => {
    if (!snapshot.exists) {
      alert("Battle session has been terminated.");
      cleanupUnoListeners();
      hideUnoGameScreen();
      transitionScreen(UNODOM.unoGameScreen, DOM.socialScreen);
      return;
    }

    const data = snapshot.data();

    // Cache sync variables
    unoPlayersList = data.players;
    unoPlayersInfo = data.playersInfo;
    unoCardCounts = data.cardCounts;
    unoActiveTurnIndex = data.active_turn_index;
    unoTurnDirection = data.turn_direction;
    unoCurrentColor = data.current_color;
    unoCurrentValue = data.current_value;
    unoDiscardTop = data.discard_pile[data.discard_pile.length - 1];

    // Render table
    renderUnoTableUI();

    // Host authoritative pending action handler & timer checks
    if (unoPlayerRole === 'host') {
      runAuthoritativeHostLoop(docRef, data);
    }
  });
}

function listenToPrivateHand(code) {
  if (unoUnsubscribeHand) unoUnsubscribeHand();

  unoUnsubscribeHand = db.collection('rooms').doc(code)
    .collection('private_hands').doc(currentUser.uid)
    .onSnapshot((snapshot) => {
      if (!snapshot.exists) return;
      const data = snapshot.data();
      unoHand = data.hand || [];
      renderLocalHandUI();
    });
}

// F. Circular Render Spacing & turn highlights
function renderUnoTableUI() {
  const activeUid = unoPlayersList[unoActiveTurnIndex];
  const isMyTurn = activeUid === currentUser.uid;

  // Active color HUD — use real color values and tint the pill background
  const colorMap = { red: '#c0001e', blue: '#005fa3', yellow: '#c49a00', green: '#1a7a2e', wild: '#555' };
  const realColor = colorMap[unoCurrentColor] || '#fff';
  UNODOM.unoHudColor.textContent = unoCurrentColor ? unoCurrentColor.toUpperCase() : '—';
  UNODOM.unoHudColor.style.color = realColor === '#c49a00' ? '#f0c000' : realColor;
  UNODOM.unoHudColor.style.textShadow = `0 0 8px ${realColor}`;
  if (document.getElementById('uno-color-pill')) {
    document.getElementById('uno-color-pill').style.borderColor = realColor + '88';
    document.getElementById('uno-color-pill').style.background = realColor + '22';
  }

  // Update center info panel
  const swatch = document.getElementById('uno-color-swatch');
  if (swatch) {
    const swatchColor = colorMap[unoCurrentColor] || '#333';
    swatch.style.background = swatchColor;
    swatch.style.boxShadow = unoCurrentColor ? `0 0 14px ${swatchColor}` : 'none';
  }
  const statEl = document.getElementById('uno-center-stat-color');
  if (statEl) {
    statEl.textContent = unoCurrentColor ? unoCurrentColor.toUpperCase() : '—';
    statEl.style.color = realColor === '#c49a00' ? '#f0c000' : realColor;
  }
  const dirEl = document.getElementById('uno-center-direction');
  if (dirEl) {
    dirEl.className = 'uno-center-direction ' + (unoTurnDirection === 1 ? 'clockwise' : 'counter');
  }

  // Draw pile glow if active turn
  if (isMyTurn) {
    UNODOM.unoDrawPile.style.borderColor = 'var(--color-x)';
    UNODOM.unoDrawPile.style.boxShadow = '0 0 20px rgba(0, 242, 254, 0.7)';
  } else {
    UNODOM.unoDrawPile.style.borderColor = 'var(--color-border)';
    UNODOM.unoDrawPile.style.boxShadow = '0 4px 10px rgba(0, 0, 0, 0.5)';
  }

  // Draw Discard Pile face card
  if (unoDiscardTop) {
    UNODOM.unoDiscardPile.innerHTML = `
      <div class="uno-card card-${unoDiscardTop.color}" style="margin: 0; cursor: default; transform: none !important;">
        <span class="uno-card-corner">${unoDiscardTop.value.substring(0, 3).toUpperCase()}</span>
        <span class="uno-card-value">${unoDiscardTop.value === 'draw4' ? '+4' : (unoDiscardTop.value === 'draw2' ? '+2' : unoDiscardTop.value.toUpperCase())}</span>
        <span class="uno-card-corner corner-bottom">${unoDiscardTop.value.substring(0, 3).toUpperCase()}</span>
      </div>
    `;
  }

  // Update direction arrow neon loop
  if (unoTurnDirection === 1) {
    UNODOM.unoDirectionRing.className = 'uno-direction-ring';
    UNODOM.unoDirectionRing.style.border = '2px dashed var(--color-x)';
    UNODOM.unoDirectionRing.style.animation = 'spinClockwise 20s linear infinite';
  } else {
    UNODOM.unoDirectionRing.className = 'uno-direction-ring reverse-dir';
    UNODOM.unoDirectionRing.style.border = '2px dashed var(--color-defeat)';
    UNODOM.unoDirectionRing.style.animation = 'spinCounterClockwise 20s linear infinite';
  }

  // Render Opponents dynamic positioning
  UNODOM.unoOpponentsList.innerHTML = '';
  
  // Arrange players relative to current player (at index 0 logically)
  const myIndex = unoPlayersList.indexOf(currentUser.uid);
  const reorderedList = [];
  
  for (let i = 1; i < unoPlayersList.length; i++) {
    const idx = (myIndex + i) % unoPlayersList.length;
    reorderedList.push(unoPlayersList[idx]);
  }

  // Spacing layouts: Map layout positions depending on opponent count
  let positions = [];
  if (reorderedList.length === 2) {
    positions = ['opp-pos-left', 'opp-pos-right'];
  } else if (reorderedList.length === 3) {
    positions = ['opp-pos-left', 'opp-pos-top-center', 'opp-pos-right'];
  } else if (reorderedList.length === 4) {
    positions = ['opp-pos-left', 'opp-pos-top-left', 'opp-pos-top-right', 'opp-pos-right'];
  }

  reorderedList.forEach((uid, index) => {
    const info = unoPlayersInfo[uid] || { displayName: "Quantum Combatant", photoURL: "" };
    const cardCount = unoCardCounts[uid] || 0;
    const avatarSrc = info.photoURL || "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y";
    const isActive = uid === activeUid;
    const posClass = positions[index] || 'opp-pos-top-center';

    const hub = document.createElement('div');
    hub.className = `uno-opponent-hub ${posClass}`;
    hub.innerHTML = `
      <div class="uno-opponent-card ${isActive ? 'active-turn' : ''}">
        <div class="uno-opp-avatar-wrap">
          <img class="user-avatar" src="${avatarSrc}" alt="Avatar" style="width: 42px; height: 42px; border-radius: 50%; border: 1px solid var(--color-border);">
          <span class="uno-opp-card-indicator">${cardCount}</span>
        </div>
        <div class="uno-opp-meta">
          <span class="uno-opp-name">${info.displayName.substring(0, 10).toUpperCase()}</span>
          <span class="uno-opp-status">${isActive ? 'TRANSMITTING' : 'LISTENING'}</span>
        </div>
      </div>
    `;
    UNODOM.unoOpponentsList.appendChild(hub);
  });

  // Catch button toggles (show only if an opponent has exactly 1 card and it is not my turn)
  let catchVisible = false;
  unoPlayersList.forEach(uid => {
    if (uid !== currentUser.uid && unoCardCounts[uid] === 1) {
      catchVisible = true;
    }
  });
  if (catchVisible) {
    UNODOM.unoCatchBtn.classList.remove('hidden');
  } else {
    UNODOM.unoCatchBtn.classList.add('hidden');
  }

  // --- TURN BANNER ---
  const banner = UNODOM.unoTurnBanner;
  if (banner) {
    if (isMyTurn) {
      banner.textContent = '⚡ YOUR TURN';
      banner.className = 'your-turn';
    } else {
      const activeName = unoPlayersInfo[activeUid]
        ? unoPlayersInfo[activeUid].displayName.split(' ')[0].toUpperCase()
        : 'OPPONENT';
      banner.textContent = `${activeName}'S TURN`;
      banner.className = 'waiting-turn';
    }
  }

  // Render turn order strip
  renderTurnOrderStrip();

  // Turn active timer triggers
  resetClientLocalTimer();

  // CRITICAL FIX: re-render local hand whenever turn state changes
  renderLocalHandUI();
}

function renderTurnOrderStrip() {
  const strip = document.getElementById('uno-turn-order');
  if (!strip || !unoPlayersList.length) return;

  const isReverse = unoTurnDirection === -1;
  const arrowChar = isReverse ? '←' : '→';
  strip.innerHTML = '';

  unoPlayersList.forEach((uid, index) => {
    const info = unoPlayersInfo[uid] || { displayName: `PLAYER ${index + 1}` };
    const name = info.displayName.split(' ')[0].toUpperCase();
    const isActive = index === unoActiveTurnIndex;

    const nameEl = document.createElement('span');
    nameEl.className = 'uno-turn-order-name' + (isActive ? ' active' : '');
    nameEl.textContent = name;
    strip.appendChild(nameEl);

    // Render loop arrow between players and at the end wrapping back to start
    const arrowEl = document.createElement('span');
    let arrowActive = false;

    if (index < unoPlayersList.length - 1) {
      if (!isReverse && index === unoActiveTurnIndex) {
        arrowActive = true;
      } else if (isReverse && (index + 1) === unoActiveTurnIndex) {
        arrowActive = true;
      }
    } else {
      // Final wrap-around arrow
      if (!isReverse && index === unoActiveTurnIndex) {
        arrowActive = true;
      } else if (isReverse && unoActiveTurnIndex === 0) {
        arrowActive = true;
      }
    }

    arrowEl.className = 'uno-turn-order-arrow' + (arrowActive ? ' active' : '');
    arrowEl.textContent = arrowChar;
    strip.appendChild(arrowEl);
  });
}

function renderLocalHandUI() {
  UNODOM.unoLocalHand.innerHTML = '';
  const activeUid = unoPlayersList[unoActiveTurnIndex];
  const isMyTurn = activeUid === currentUser.uid;

  unoHand.forEach((card, idx) => {
    const isPlayable = isMyTurn && checkCardPlayable(card);
    const cardEl = document.createElement('button');
    
    cardEl.className = `uno-card card-${card.color} ${isPlayable ? 'playable' : 'unplayable'}`;
    
    // Spread style adjustments
    const angle = (idx - (unoHand.length - 1) / 2) * 2.5;
    const yOffset = Math.abs(idx - (unoHand.length - 1) / 2) * 1.5;
    cardEl.style.transform = `rotate(${angle}deg) translateY(${yOffset}px)`;
    
    cardEl.innerHTML = `
      <span class="uno-card-corner">${card.value.substring(0, 3).toUpperCase()}</span>
      <span class="uno-card-value">${card.value === 'draw4' ? '+4' : (card.value === 'draw2' ? '+2' : card.value.toUpperCase())}</span>
      <span class="uno-card-corner corner-bottom">${card.value.substring(0, 3).toUpperCase()}</span>
    `;

    if (isPlayable) {
      cardEl.addEventListener('click', () => {
        SFX.play('click');
        triggerPlayCardAction(idx);
      });
    }

    UNODOM.unoLocalHand.appendChild(cardEl);
  });

  // Time sensitive UNO button triggers
  if (unoHand.length === 1 && !unoHasCalledUnoThisTurn) {
    UNODOM.unoCallBtn.classList.remove('hidden');
  } else {
    UNODOM.unoCallBtn.classList.add('hidden');
  }
}

function checkCardPlayable(card) {
  if (!unoDiscardTop) return true;
  // Wild cards always playable
  if (card.color === 'wild') return true;
  // Color or Value matches discard pile top card
  if (card.color === unoCurrentColor) return true;
  if (card.value === unoCurrentValue) return true;
  return false;
}

// G. Turn timer, alerts, and dispatches
function resetClientLocalTimer() {
  clearInterval(unoTimerInterval);
  unoLocalTimer = 30;
  UNODOM.unoHudTimer.textContent = `30`;
  UNODOM.unoHudTimer.style.color = ``;

  unoTimerInterval = setInterval(() => {
    unoLocalTimer--;
    if (unoLocalTimer <= 10) {
      UNODOM.unoHudTimer.style.color = `var(--color-defeat)`;
    } else {
      UNODOM.unoHudTimer.style.color = ``;
    }
    UNODOM.unoHudTimer.textContent = `${unoLocalTimer}`;

    if (unoLocalTimer <= 0) {
      clearInterval(unoTimerInterval);
    }
  }, 1000);
}

// Player operations dispatches (writes pending_action)
async function triggerPlayCardAction(cardIdx) {
  const card = unoHand[cardIdx];

  // For wild cards, auto-pick the color the player holds the most of;
  // fall back to a random color if they have no colored cards.
  let chosenColor = card.color;
  if (card.color === 'wild') {
    const colorTally = { red: 0, blue: 0, yellow: 0, green: 0 };
    unoHand.forEach((c, i) => {
      if (i !== cardIdx && colorTally[c.color] !== undefined) {
        colorTally[c.color]++;
      }
    });
    const bestColor = Object.entries(colorTally).sort((a, b) => b[1] - a[1])[0];
    chosenColor = bestColor[1] > 0 ? bestColor[0] : UNO_COLORS[Math.floor(Math.random() * UNO_COLORS.length)];
  }

  await dispatchUnoAction({
    type: 'play',
    uid: currentUser.uid,
    cardIndex: cardIdx,
    chosenColor: chosenColor
  });
}

async function triggerDrawCardAction() {
  const activeUid = unoPlayersList[unoActiveTurnIndex];
  if (activeUid !== currentUser.uid) return;
  SFX.play('click');

  await dispatchUnoAction({
    type: 'draw',
    uid: currentUser.uid
  });
}

async function triggerUnoCallAction() {
  SFX.play('victory');
  unoHasCalledUnoThisTurn = true;
  UNODOM.unoCallBtn.classList.add('hidden');
  
  await dispatchUnoAction({
    type: 'uno',
    uid: currentUser.uid
  });
}

async function triggerUnoCatchAction() {
  SFX.play('click-ai');
  
  // Find opponent with 1 card who has not called uno in room state
  let targetUid = null;
  unoPlayersList.forEach(uid => {
    if (uid !== currentUser.uid && unoCardCounts[uid] === 1) {
      targetUid = uid;
    }
  });

  if (targetUid) {
    await dispatchUnoAction({
      type: 'catch',
      uid: currentUser.uid,
      targetUid: targetUid
    });
  }
}

async function dispatchUnoAction(action) {
  if (!unoRoomCode) return;
  const docRef = db.collection('rooms').doc(unoRoomCode);
  try {
    await docRef.update({
      pending_action: action
    });
  } catch (e) {
    console.error(e);
  }
}

// H. Authoritative CaaS engine core loop (Host-Only operations)
async function runAuthoritativeHostLoop(docRef, roomData) {
  // If turn timestamp changed or timer tick
  const now = Date.now();
  const turnTime = roomData.turn_timestamp || now;
  const elapsed = Math.floor((now - turnTime) / 1000);

  // Turn Timeout (30s) checks
  if (elapsed >= 30) {
    // Active player goes idle! Force draw and pass turn automatically
    const activeUid = roomData.players[roomData.active_turn_index];
    console.log("CaaS Timer: Active player goes idle. Executing forced timeout loop for UID:", activeUid);
    
    // Clear timestamp first to prevent double-execution
    await docRef.update({ turn_timestamp: Date.now() });
    
    // Execute forced draw and pass
    await executeAuthoritativeAction(docRef, roomData, {
      type: 'timeout',
      uid: activeUid
    });
    return;
  }

  // Handle pending action logs
  if (roomData.pending_action) {
    const action = roomData.pending_action;
    // Clear log first to prevent duplicate execution
    await docRef.update({ pending_action: null });
    
    await executeAuthoritativeAction(docRef, roomData, action);
  }
}

async function executeAuthoritativeAction(docRef, roomData, action) {
  const players = roomData.players;
  let activeTurnIndex = roomData.active_turn_index;
  let turnDirection = roomData.turn_direction;
  let nextColor = roomData.current_color;
  let nextValue = roomData.current_value;
  let discardPile = roomData.discard_pile;
  let cardCounts = { ...roomData.cardCounts };

  try {
    // 1. If it is a simple 'uno' action, execute it instantly in a single write and return!
    if (action.type === 'uno') {
      const playerUid = action.uid;
      const updatedFlags = roomData.calledUnoFlags ? { ...roomData.calledUnoFlags } : {};
      updatedFlags[playerUid] = true;
      await docRef.update({ calledUnoFlags: updatedFlags });
      return;
    }

    // 2. Parallelize initial reads based on action type
    let deck = [];
    let playerHand = [];
    const playerUid = action.uid;

    if (action.type === 'play' || action.type === 'draw' || action.type === 'timeout') {
      const [deckDoc, handDoc] = await Promise.all([
        docRef.collection('private_deck').doc('state').get(),
        docRef.collection('private_hands').doc(playerUid).get()
      ]);
      deck = deckDoc.data()?.deck || [];
      playerHand = handDoc.data()?.hand || [];
    } else if (action.type === 'catch') {
      const targetUid = action.targetUid;
      const [deckDoc, victimHandDoc] = await Promise.all([
        docRef.collection('private_deck').doc('state').get(),
        docRef.collection('private_hands').doc(targetUid).get()
      ]);
      deck = deckDoc.data()?.deck || [];
      playerHand = victimHandDoc.data()?.hand || [];
    }

    // 3. Initialize batch write
    const batch = db.batch();
    const roomRef = docRef;
    const deckRef = docRef.collection('private_deck').doc('state');

    if (action.type === 'play') {
      const cardIdx = action.cardIndex;
      const chosenColor = action.chosenColor;
      const hand = [...playerHand];
      const playedCard = hand.splice(cardIdx, 1)[0];

      // Security check: Verify card played matches hand contents
      if (!playedCard) return;

      // Enforce Action Logic
      discardPile.push(playedCard);
      nextColor = playedCard.color === 'wild' ? chosenColor : playedCard.color;
      nextValue = playedCard.value;
      cardCounts[playerUid] = hand.length;

      // Write updated hand to batch
      batch.set(docRef.collection('private_hands').doc(playerUid), { hand: hand });

      // Check win condition
      if (hand.length === 0) {
        batch.update(roomRef, {
          status: 'won',
          winner: playerUid,
          current_color: nextColor,
          current_value: nextValue,
          discard_pile: discardPile,
          cardCounts: cardCounts
        });
        batch.set(deckRef, { deck: deck });
        await batch.commit();
        alert(`BATTLE VICTORY CLAIMED! Player ${playerUid} has played all cards!`);
        return;
      }

      let nextTurnSkip = false;
      let nextTurnDrawCount = 0;

      if (playedCard.value === 'reverse') {
        turnDirection = turnDirection * -1;
      } else if (playedCard.value === 'skip') {
        nextTurnSkip = true;
      } else if (playedCard.value === 'draw2') {
        nextTurnDrawCount = 2;
        nextTurnSkip = true;
      } else if (playedCard.value === 'draw4') {
        nextTurnDrawCount = 4;
        nextTurnSkip = true;
      }

      // Advance turn pointer
      activeTurnIndex = (activeTurnIndex + turnDirection + players.length) % players.length;

      // Handle drawing victims
      if (nextTurnDrawCount > 0) {
        const victimUid = players[activeTurnIndex];
        const victimHandDoc = await docRef.collection('private_hands').doc(victimUid).get();
        let victimHand = victimHandDoc.data()?.hand || [];

        // Pop cards from deck
        if (deck.length < nextTurnDrawCount) {
          deck = shuffleDeck(buildUnoDeck());
        }
        const drawnCards = deck.splice(0, nextTurnDrawCount);
        victimHand = [...victimHand, ...drawnCards];
        cardCounts[victimUid] = victimHand.length;

        // Write victim hand to batch
        batch.set(docRef.collection('private_hands').doc(victimUid), { hand: victimHand });
      }

      if (nextTurnSkip) {
        activeTurnIndex = (activeTurnIndex + turnDirection + players.length) % players.length;
      }

      // Update room document in batch
      batch.update(roomRef, {
        current_color: nextColor,
        current_value: nextValue,
        discard_pile: discardPile,
        cardCounts: cardCounts,
        active_turn_index: activeTurnIndex,
        turn_direction: turnDirection,
        turn_timestamp: Date.now()
      });

      // Save updated private deck in batch
      batch.set(deckRef, { deck: deck });

    } else if (action.type === 'draw') {
      const hand = [...playerHand];

      // Pop a card from deck
      if (deck.length < 1) {
        deck = shuffleDeck(buildUnoDeck());
      }
      const drawnCard = deck.splice(0, 1)[0];
      hand.push(drawnCard);
      cardCounts[playerUid] = hand.length;

      // Write player hand to batch
      batch.set(docRef.collection('private_hands').doc(playerUid), { hand: hand });

      // Check if drawn card is playable. If not playable, advance turn!
      const isPlayable = checkCardPlayableAuthoritative(drawnCard, nextColor, nextValue);
      if (!isPlayable) {
        activeTurnIndex = (activeTurnIndex + turnDirection + players.length) % players.length;
      }

      // Reset called_uno flag in batch if present
      const updateData = {
        cardCounts: cardCounts,
        active_turn_index: activeTurnIndex,
        turn_timestamp: Date.now()
      };
      if (roomData.calledUnoFlags && roomData.calledUnoFlags[playerUid]) {
        const updatedFlags = { ...roomData.calledUnoFlags };
        delete updatedFlags[playerUid];
        updateData.calledUnoFlags = updatedFlags;
      }

      // Update room document in batch
      batch.update(roomRef, updateData);

      // Save updated private deck in batch
      batch.set(deckRef, { deck: deck });

    } else if (action.type === 'timeout') {
      const hand = [...playerHand];

      if (deck.length < 1) {
        deck = shuffleDeck(buildUnoDeck());
      }
      const drawnCard = deck.splice(0, 1)[0];
      hand.push(drawnCard);
      cardCounts[playerUid] = hand.length;

      // Write hand to batch
      batch.set(docRef.collection('private_hands').doc(playerUid), { hand: hand });

      // Automatically advance turn
      activeTurnIndex = (activeTurnIndex + turnDirection + players.length) % players.length;

      // Update room doc in batch
      batch.update(roomRef, {
        cardCounts: cardCounts,
        active_turn_index: activeTurnIndex,
        turn_timestamp: Date.now()
      });

      // Save deck in batch
      batch.set(deckRef, { deck: deck });

    } else if (action.type === 'catch') {
      const targetUid = action.targetUid;
      const hasCalledUno = roomData.calledUnoFlags && roomData.calledUnoFlags[targetUid];
      
      // If target has exactly 1 card and has NOT called UNO, catch them!
      if (cardCounts[targetUid] === 1 && !hasCalledUno) {
        let victimHand = [...playerHand];

        // Force victim to draw 2 cards penalty
        if (deck.length < 2) {
          deck = shuffleDeck(buildUnoDeck());
        }
        const drawnCards = deck.splice(0, 2);
        victimHand = [...victimHand, ...drawnCards];
        cardCounts[targetUid] = victimHand.length;

        // Write victim hand to batch
        batch.set(docRef.collection('private_hands').doc(targetUid), { hand: victimHand });
        
        // Update room doc in batch
        batch.update(roomRef, { cardCounts: cardCounts });

        // Save deck in batch
        batch.set(deckRef, { deck: deck });
        
        // Commit first to reflect state quickly, then alert
        await batch.commit();
        const targetName = roomData.playersInfo[targetUid]?.displayName || "Opponent";
        alert(`GRID EXPOSURE! Player ${targetName} caught without calling UNO! +2 Penalty Cards dealt!`);
        return;
      } else {
        return;
      }
    }

    // Commit all batched operations in a single fast network call!
    await batch.commit();

  } catch (e) {
    console.error("CaaS Engine error:", e);
  }
}

function checkCardPlayableAuthoritative(card, currentColor, currentValue) {
  if (card.color === 'wild') return true;
  if (card.color === currentColor) return true;
  if (card.value === currentValue) return true;
  return false;
}

// I. Cleanup listeners and quit session
function cleanupUnoListeners() {
  if (unoUnsubscribeRoom) {
    unoUnsubscribeRoom();
    unoUnsubscribeRoom = null;
  }
  if (unoUnsubscribeHand) {
    unoUnsubscribeHand();
    unoUnsubscribeHand = null;
  }
  clearInterval(unoTimerInterval);
}

async function abandonUnoGame() {
  if (!unoRoomCode) return;
  SFX.play('defeat');

  const code = unoRoomCode;
  cleanupUnoListeners();

  try {
    // Delete the room document completely to trigger disconnect in all opponents
    await db.collection('rooms').doc(code).delete();
  } catch (e) {
    console.error(e);
  }

  hideUnoGameScreen();
  transitionScreen(UNODOM.unoGameScreen, DOM.socialScreen);
  unoRoomCode = null;
  unoPlayerRole = null;
  unoHand = [];
}
