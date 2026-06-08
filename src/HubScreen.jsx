import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, AnimatePresence, useMotionValue, useSpring } from 'framer-motion';

// --- Magnetic Button Component ---
const MagneticButton = ({ children, className, id, onClick, disabled }) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springConfig = { damping: 15, elasticity: 0.8, stiffness: 150 };
  const springX = useSpring(x, springConfig);
  const springY = useSpring(y, springConfig);
  const [isTouch, setIsTouch] = useState(false);

  const handleMouseMove = (e) => {
    if (isTouch || disabled) return;
    const { clientX, clientY, currentTarget } = e;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const distanceX = clientX - centerX;
    const distanceY = clientY - centerY;
    // Pull force factor
    x.set(distanceX * 0.35);
    y.set(distanceY * 0.35);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.button
      id={id}
      className={className}
      onClick={onClick}
      disabled={disabled}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={() => setIsTouch(true)}
      style={{ x: springX, y: springY }}
    >
      {children}
    </motion.button>
  );
};

// --- Glitch Text Component ---
const GlitchText = ({ text }) => {
  const [isGlitching, setIsGlitching] = useState(false);

  useEffect(() => {
    const triggerGlitch = () => {
      setIsGlitching(true);
      setTimeout(() => setIsGlitching(false), 750);
    };

    // Cycle every 8 to 14 seconds
    const interval = setInterval(triggerGlitch, 8000 + Math.random() * 6000);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className={`glitch-text ${isGlitching ? 'glitch-active' : ''}`} data-text={text}>
      {text}
    </span>
  );
};

// --- Hub Screen Component ---
export default function HubScreen() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('play-central');
  const [activeProtocol, setActiveProtocol] = useState('ttt');
  const [lobbyType, setLobbyType] = useState('create');
  const [activeDiff, setActiveDiff] = useState('medium');
  const [soundOn, setSoundOn] = useState(true);
  const [performanceEnabled, setPerformanceEnabled] = useState(true);

  // Monitor hardware capabilities for performance modes
  useEffect(() => {
    const lowEnd = 
      (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (lowEnd) {
      setPerformanceEnabled(false);
    }
  }, []);

  // 1. Google Authentication Synchronization Bridge
  useEffect(() => {
    const syncAuth = setInterval(() => {
      if (window.auth) {
        clearInterval(syncAuth);
        const unsubscribe = window.auth.onAuthStateChanged((u) => {
          setUser(u);
          // Sync sound state
          if (window.soundEnabled !== undefined) {
            setSoundOn(window.soundEnabled);
          }
        });
        return () => unsubscribe();
      }
    }, 100);

    return () => clearInterval(syncAuth);
  }, []);

  // 2. React-to-Vanilla Selector and Bindings Bridge
  useLayoutEffect(() => {
    // Only execute if global DOM and UNODOM configurations are present
    if (!window.DOM || !window.UNODOM) return;

    // Mutate and refresh DOM Cache properties to map new React nodes
    const DOM = window.DOM;
    const UNODOM = window.UNODOM;

    // Screen selectors
    DOM.authScreen = document.getElementById('auth-screen');
    DOM.socialScreen = document.getElementById('social-screen');
    
    // Header elements
    DOM.userAvatar = document.getElementById('user-avatar');
    DOM.userDisplayName = document.getElementById('user-display-name');
    DOM.logoutBtn = document.getElementById('logout-btn');
    DOM.soundToggleBtn = document.getElementById('sound-toggle');
    DOM.soundIconOn = document.querySelector('.sound-icon.sound-on');
    DOM.soundIconOff = document.querySelector('.sound-icon.sound-off');

    // Google Login
    DOM.googleLoginBtn = document.getElementById('google-login-btn');

    // Tab buttons & Panels
    DOM.tabPlayCentral = document.getElementById('tab-play-central');
    DOM.tabFriends = document.getElementById('tab-friends');
    DOM.tabSearch = document.getElementById('tab-search');
    DOM.panelPlayCentral = document.getElementById('panel-play-central');
    DOM.panelFriends = document.getElementById('panel-friends');
    DOM.panelSearch = document.getElementById('panel-search');

    // Play Central Buttons
    DOM.startAiBtn = document.getElementById('start-ai-btn');
    DOM.startPvpBtn = document.getElementById('start-pvp-btn');
    DOM.toggleManualLobbyBtn = document.getElementById('toggle-manual-lobby-btn');
    DOM.manualLobbyControls = document.getElementById('manual-lobby-controls');
    
    // Manual lobbies (Tic Tac Toe)
    DOM.tabCreate = document.getElementById('tab-create');
    DOM.tabJoin = document.getElementById('tab-join');
    DOM.viewCreate = document.getElementById('view-create');
    DOM.viewJoin = document.getElementById('view-join');
    DOM.createRoomBtn = document.getElementById('create-room-btn');
    DOM.shareControlsContainer = document.getElementById('share-controls-container');
    DOM.hostRoomCode = document.getElementById('host-room-code');
    DOM.copyLinkBtn = document.getElementById('copy-link-btn');
    DOM.hostStatusMsg = document.getElementById('host-status-msg');
    DOM.joinRoomInput = document.getElementById('join-room-input');
    DOM.joinRoomBtn = document.getElementById('join-room-btn');

    // Friends Dashboard
    DOM.incomingRequestsContainer = document.getElementById('incoming-requests-container');
    DOM.incomingRequestsList = document.getElementById('incoming-requests-list');
    DOM.activeFriendsList = document.getElementById('active-friends-list');
    DOM.friendsEmptyMsg = document.getElementById('friends-empty-msg');
    DOM.outgoingRequestsContainer = document.getElementById('outgoing-requests-container');
    DOM.outgoingRequestsList = document.getElementById('outgoing-requests-list');

    // Search dashboard
    DOM.searchPlayerInput = document.getElementById('search-player-input');
    DOM.searchPlayerBtn = document.getElementById('search-player-btn');
    DOM.searchResultsList = document.getElementById('search-results-list');
    DOM.difficultyButtons = document.querySelectorAll('.diff-btn');

    // UNO Elements cache
    UNODOM.protocolTictactoeBtn = document.getElementById('protocol-tictactoe-btn');
    UNODOM.protocolUnoBtn = document.getElementById('protocol-uno-btn');
    UNODOM.tictactoeModesContainer = document.getElementById('tictactoe-modes-container');
    UNODOM.unoModesContainer = document.getElementById('uno-modes-container');
    
    UNODOM.createUnoBtn = document.getElementById('create-uno-btn');
    UNODOM.joinUnoInput = document.getElementById('join-uno-input');
    UNODOM.joinUnoBtn = document.getElementById('join-uno-btn');
    UNODOM.unoExitLobbyBtn = document.getElementById('uno-exit-lobby-btn');
    UNODOM.unoLobbyCode = document.getElementById('uno-lobby-code');
    UNODOM.unoConnectedCount = document.getElementById('uno-connected-count');
    UNODOM.unoLobbyPlayersList = document.getElementById('uno-lobby-players-list');
    UNODOM.unoStartGameBtn = document.getElementById('uno-start-game-btn');
    UNODOM.appHeader = document.querySelector('header');

    // Safely remove the initial static placeholders to keep DOM completely clean
    const placeholders = document.getElementById('static-placeholders');
    if (placeholders) {
      placeholders.remove();
      console.log("Cleaned static placeholders from document tree.");
    }

    // Re-bind listeners & render active social structures
    if (window.bindSetupScreenEvents) window.bindSetupScreenEvents();
    if (window.bindUnoMenuEvents) window.bindUnoMenuEvents();
    if (window.renderFriendsListUI) window.renderFriendsListUI();
  }, [user, activeTab, activeProtocol, lobbyType, activeDiff]);

  // Clean trigger for Google Login
  const handleGoogleLogin = () => {
    const loginBtn = document.querySelector('#static-placeholders #google-login-btn') || document.getElementById('google-login-btn');
    if (loginBtn) {
      loginBtn.click();
    }
  };

  // Clean trigger for Logout
  const handleLogout = () => {
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.click();
    }
  };

  // Clean trigger for Sound toggler
  const handleSoundToggle = () => {
    const soundBtn = document.getElementById('sound-toggle');
    if (soundBtn) {
      soundBtn.click();
      setSoundOn(!soundOn);
    }
  };

  return (
    <>
      {/* Scrollable retro scanline filter and ambient lights */}
      <div className="scanline-overlay"></div>

      {performanceEnabled && (
        <div className="ambient-bg">
          <div className="blob blob-1"></div>
          <div className="blob blob-2"></div>
          <div className="blob blob-3"></div>
        </div>
      )}

      {/* Floating Ember Particles Layer */}
      {performanceEnabled && (
        <div className="ember-particles-layer">
          {Array.from({ length: 25 }).map((_, i) => {
            const size = Math.random() * 4 + 2;
            const duration = Math.random() * 8 + 6;
            const delay = Math.random() * -10;
            const left = Math.random() * 100;
            return (
              <motion.span
                key={i}
                className="ember-particle"
                style={{
                  width: size,
                  height: size,
                  left: `${left}%`,
                }}
                animate={{
                  y: ['100vh', '-10vh'],
                  x: [0, Math.random() * 40 - 20],
                  opacity: [0, 0.7, 0],
                }}
                transition={{
                  duration: duration,
                  delay: delay,
                  repeat: Infinity,
                  ease: 'linear',
                }}
              />
            );
          })}
        </div>
      )}

      <AnimatePresence mode="wait">
        {!user ? (
          // Secure Gateway Screen
          <motion.section
            key="auth-screen"
            id="auth-screen"
            className="screen active"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.05 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="auth-gate-wrapper">
              {/* Outer Glowing Ring */}
              <div className="auth-glow-ring"></div>
              
              <div className="auth-card glass-card">
                <div className="logo-section">
                  <div className="cyber-logo-icon">▲</div>
                  <h1 className="cyber-brand-title">
                    <GlitchText text="CYBER" /> <span className="amber-gradient-text">TAC TOE</span>
                  </h1>
                  <p className="cyber-sub-logo">QUANTUM PROTOCOL 1.0.6</p>
                </div>

                <div className="boot-terminal-log">
                  <div className="terminal-line"><span className="term-cyan">SYSTEM:</span> Initializing central node handshake...</div>
                  <div className="terminal-line"><span className="term-cyan">SYSTEM:</span> Secure TLS tunneling established.</div>
                  <div className="terminal-line"><span className="term-amber">WARNING:</span> Game boards require identity authorization.</div>
                </div>

                <div className="auth-cta-container">
                  <MagneticButton
                    id="google-login-btn"
                    className="primary-btn glow-btn cyber-btn"
                    onClick={handleGoogleLogin}
                  >
                    <span className="btn-glow-span"></span>
                    <span className="btn-label-text">AUTHORIZE WITH GOOGLE</span>
                  </MagneticButton>
                </div>
              </div>
            </div>
          </motion.section>
        ) : (
          // Authenticated Dashboard Central
          <motion.div
            key="dashboard"
            className="dashboard-wrapper"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Header identity bar */}
            <header className="glass-card">
              <div className="header-brand">
                <span className="logo-spark">▲</span>
                <span className="brand-name">CYBER CENTRAL</span>
              </div>

              <div className="user-profile-widget">
                <div className="user-badge-meta">
                  <span id="user-display-name" className="user-name">
                    {user.displayName ? user.displayName.toUpperCase() : "QUANTUM COMBATANT"}
                  </span>
                  <span className="node-status-badge">NODE: ONLINE</span>
                </div>
                <div className="avatar-frame">
                  <img
                    id="user-avatar"
                    className="user-avatar"
                    src={user.photoURL || "https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y"}
                    alt="Avatar"
                  />
                  <div className="avatar-status-dot"></div>
                </div>

                {/* Header Actions */}
                <div className="header-actions">
                  <button
                    id="sound-toggle"
                    className="icon-action-btn sound-toggle"
                    onClick={handleSoundToggle}
                    title={soundOn ? 'Mute SFX Synth' : 'Enable SFX Synth'}
                  >
                    <span className={`sound-icon sound-on ${soundOn ? '' : 'hidden'}`}>🔊</span>
                    <span className={`sound-icon sound-off ${soundOn ? 'hidden' : ''}`}>🔇</span>
                  </button>
                  <button
                    id="logout-btn"
                    className="icon-action-btn logout-action"
                    onClick={handleLogout}
                    title="Disconnect Node Session"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </header>

            {/* Social Central Panels Dashboard */}
            <section className="screen active" id="social-screen">
              <div className="dashboard-grid">
                
                {/* ═══════════════ LEFT PANEL: NAVIGATION TABS ═══════════════ */}
                <div className="dashboard-nav-card glass-card">
                  <div className="nav-card-glow-line"></div>
                  <h3 className="card-headline">DASHBOARD NAVIGATION</h3>
                  <div className="tab-menu-stack">
                    <button
                      id="tab-play-central"
                      className={`tab-menu-btn ${activeTab === 'play-central' ? 'active' : ''}`}
                      onClick={() => setActiveTab('play-central')}
                    >
                      <span className="nav-btn-icon">⚡</span> PLAY CENTRAL
                    </button>
                    <button
                      id="tab-friends"
                      className={`tab-menu-btn ${activeTab === 'friends' ? 'active' : ''}`}
                      onClick={() => setActiveTab('friends')}
                    >
                      <span className="nav-btn-icon">👥</span> FRIEND COMBATANTS
                    </button>
                    <button
                      id="tab-search"
                      className={`tab-menu-btn ${activeTab === 'search' ? 'active' : ''}`}
                      onClick={() => setActiveTab('search')}
                    >
                      <span className="nav-btn-icon">🔍</span> NEURAL SEARCH
                    </button>
                  </div>
                </div>

                {/* ═══════════════ RIGHT PANEL: DYNAMIC VIEW AREA ═══════════════ */}
                <div className="dashboard-content-card glass-card">
                  
                  {/* PLAY CENTRAL TAB */}
                  <div
                    id="panel-play-central"
                    className={`tab-panel ${activeTab === 'play-central' ? 'active' : ''}`}
                  >
                    <h2 className="panel-header-title">CHOOSE GAME PROTOCOL</h2>
                    
                    {/* Dual-Protocol Switcher pill */}
                    <div className="protocol-selector-pill">
                      <button
                        id="protocol-tictactoe-btn"
                        className={`protocol-btn ${activeProtocol === 'ttt' ? 'active' : ''}`}
                        onClick={() => setActiveProtocol('ttt')}
                      >
                        CYBER TIC TAC TOE
                      </button>
                      <button
                        id="protocol-uno-btn"
                        className={`protocol-btn ${activeProtocol === 'uno' ? 'active' : ''}`}
                        onClick={() => setActiveProtocol('uno')}
                      >
                        CYBER UNO (3-5P)
                      </button>
                    </div>

                    {/* TIC TAC TOE SUB-PANEL */}
                    <div
                      id="tictactoe-modes-container"
                      className={`${activeProtocol === 'ttt' ? '' : 'hidden'}`}
                    >
                      <div className="game-modes-grid">
                        
                        {/* Mode A: Local AI Core */}
                        <div className="mode-panel-card">
                          <h3 className="mode-title-tag">ENGAGE ARTIFICIAL NETWORKS</h3>
                          <p className="mode-desc-text">Test your tactical loops against an unbeatable or responsive Smart Core.</p>
                          
                          {/* Difficulty selections */}
                          <div className="difficulty-selections">
                            <span className="diff-lbl">SMART CORE FREQUENCY:</span>
                            <div className="diff-btn-stack">
                              <button
                                className={`diff-btn ${activeDiff === 'easy' ? 'active' : ''}`}
                                data-diff="easy"
                                onClick={() => setActiveDiff('easy')}
                              >
                                EASY
                              </button>
                              <button
                                className={`diff-btn ${activeDiff === 'medium' ? 'active' : ''}`}
                                data-diff="medium"
                                onClick={() => setActiveDiff('medium')}
                              >
                                MEDIUM
                              </button>
                              <button
                                className={`diff-btn ${activeDiff === 'impossible' ? 'active' : ''}`}
                                data-diff="impossible"
                                onClick={() => setActiveDiff('impossible')}
                              >
                                IMPOSSIBLE
                              </button>
                            </div>
                          </div>

                          <MagneticButton
                            id="start-ai-btn"
                            className="primary-btn glow-btn full-btn mode-action-btn"
                          >
                            LAUNCH BOT SYSTEM
                          </MagneticButton>
                        </div>

                        {/* Mode B: Local Human PVP */}
                        <div className="mode-panel-card">
                          <h3 className="mode-title-tag">DUEL PHYSICAL COMBATANT</h3>
                          <p className="mode-desc-text">Local side-by-side battle. Share this screen and alternate inputs manually.</p>
                          <MagneticButton
                            id="start-pvp-btn"
                            className="secondary-btn full-btn mode-action-btn"
                          >
                            LOCAL PVP BATTLE
                          </MagneticButton>
                        </div>

                      </div>

                      {/* Manual lobby toggler */}
                      <div className="manual-tunnel-wrap">
                        <button id="toggle-manual-lobby-btn" className="manual-tunnel-trigger">
                          <span>⚙ MANUAL DIRECT CODES TUNNEL</span>
                          <span className="tunnel-arrow">▼</span>
                        </button>

                        <div id="manual-lobby-controls" className="manual-lobby-content collapsed">
                          <div className="lobby-stack-tabs">
                            <button
                              id="tab-create"
                              className={`lobby-sub-tab ${lobbyType === 'create' ? 'active' : ''}`}
                              onClick={() => setLobbyType('create')}
                            >
                              INITIALIZE TUNNEL
                            </button>
                            <button
                              id="tab-join"
                              className={`lobby-sub-tab ${lobbyType === 'join' ? 'active' : ''}`}
                              onClick={() => setLobbyType('join')}
                            >
                              CONNECT TO TUNNEL
                            </button>
                          </div>

                          <div className="lobby-tab-views">
                            
                            {/* Initialize Tunnel View */}
                            <div
                              id="view-create"
                              className={`lobby-view-panel ${lobbyType === 'create' ? 'active' : ''}`}
                            >
                              <p className="tunnel-notice">Create a direct peer-to-peer room. Handshakes bypass standard server search.</p>
                              <button id="create-room-btn" className="primary-btn full-btn">
                                COMPILER DEPLOY ROOM
                              </button>
                              
                              <div
                                id="share-controls-container"
                                className="share-controls hidden"
                              >
                                <div className="room-code-badge">
                                  <span className="badge-lbl">TUNNEL CODE:</span>
                                  <span id="host-room-code" className="badge-val">------</span>
                                </div>
                                <button id="copy-link-btn" className="secondary-btn">
                                  COPY LINK
                                </button>
                                <p id="host-status-msg" className="host-status-text">Awaiting connector handshake...</p>
                              </div>
                            </div>

                            {/* Connect to Tunnel View */}
                            <div
                              id="view-join"
                              className={`lobby-view-panel ${lobbyType === 'join' ? 'active' : ''}`}
                            >
                              <p className="tunnel-notice">Enter the 6-digit secure room code compiled by the host.</p>
                              <div className="input-btn-combo">
                                <input
                                  id="join-room-input"
                                  className="cyber-input"
                                  type="text"
                                  maxLength="6"
                                  placeholder="ROOM CODE"
                                />
                                <button id="join-room-btn" className="primary-btn glow-btn">
                                  ENGAGE
                                </button>
                              </div>
                            </div>

                          </div>
                        </div>
                      </div>
                    </div>

                    {/* UNO SUB-PANEL */}
                    <div
                      id="uno-modes-container"
                      className={`${activeProtocol === 'uno' ? '' : 'hidden'}`}
                    >
                      <div className="uno-setup-card">
                        <div className="uno-deck-glow-pill">DECK BATTLE PROTOCOL</div>
                        <p className="uno-panel-desc">
                          Compete in a high-fidelity real-time UNO card game. Matches automatically support 3 to 5 players using robust multi-client hooks.
                        </p>

                        <div className="uno-actions-vertical">
                          <div className="uno-create-block">
                            <h4 className="uno-block-lbl">DEPLOY SECURE HOST SEED</h4>
                            <button
                              id="create-uno-btn"
                              className="primary-btn glow-btn full-btn uno-cta"
                            >
                              CREATE SECURE UNO LOBBY
                            </button>
                          </div>

                          <div className="uno-divider-line">
                            <span>OR HANDSHAKE NODE</span>
                          </div>

                          <div className="uno-join-block">
                            <h4 className="uno-block-lbl">CONNECT TO DECK TUNNEL</h4>
                            <div className="input-btn-combo">
                              <input
                                id="join-uno-input"
                                className="cyber-input"
                                type="text"
                                maxLength="6"
                                placeholder="ENTER 6-DIGIT CODE"
                                style={{ letterSpacing: '2px', textAlign: 'center' }}
                              />
                              <button
                                id="join-uno-btn"
                                className="primary-btn glow-btn uno-join-action"
                              >
                                ENGAGE DUEL
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* FRIEND COMBATANTS TAB */}
                  <div
                    id="panel-friends"
                    className={`tab-panel ${activeTab === 'friends' ? 'active' : ''}`}
                  >
                    <h2 className="panel-header-title">FRIEND NETWORK NODES</h2>

                    {/* Active requests lists */}
                    <div className="friends-list-wrapper">
                      
                      {/* Incoming Handshake Invites */}
                      <div id="incoming-requests-container" className="incoming-requests-box hidden-box">
                        <h4 className="sub-section-title text-victory">INCOMING COMBAT HANDSHAKES</h4>
                        <div id="incoming-requests-list" className="requests-stack">
                          {/* Injected dynamically by app.js */}
                        </div>
                      </div>

                      {/* Active Friends List */}
                      <div className="active-friends-box">
                        <h4 className="sub-section-title">ACTIVE TUNNELED PEERS</h4>
                        <div id="friends-empty-msg" className="friends-empty-text">
                          NO ACTIVE NEURAL CONNECTIONS DETECTED. GO TO SEARCH TO CONFIGURE NODES.
                        </div>
                        <div id="active-friends-list" className="friends-stack-grid">
                          {/* Injected dynamically by app.js */}
                        </div>
                      </div>

                      {/* Outgoing Requests */}
                      <div id="outgoing-requests-container" className="outgoing-requests-box hidden-box">
                        <h4 className="sub-section-title text-dim">PENDING OUTGOING AUTHORIZATIONS</h4>
                        <div id="outgoing-requests-list" className="requests-stack">
                          {/* Injected dynamically by app.js */}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* NEURAL SEARCH TAB */}
                  <div
                    id="panel-search"
                    className={`tab-panel ${activeTab === 'search' ? 'active' : ''}`}
                  >
                    <h2 className="panel-header-title">QUERY NETWORK REGISTRY</h2>
                    <p className="search-desc-notice">Search user display names across the database and establish permanent social bridges.</p>
                    
                    <div className="input-btn-combo search-bar-combo">
                      <input
                        id="search-player-input"
                        className="cyber-input"
                        type="text"
                        placeholder="ENTER USER TARGET REGISTER..."
                      />
                      <button id="search-player-btn" className="primary-btn glow-btn">
                        QUERY REGISTRY
                      </button>
                    </div>

                    <div className="search-results-wrapper">
                      <h4 className="sub-section-title">QUERY RESULTS</h4>
                      <div id="search-results-list" className="friends-stack-grid">
                        {/* Injected dynamically by app.js */}
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
