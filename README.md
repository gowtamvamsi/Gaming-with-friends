# Gaming with Friends 🎮

Welcome to **Gaming with Friends** — a browser-based, high-fidelity multiplayer gaming platform featuring real-time online games including **Cyber Tic Tac Toe** and a 3-to-5 player simultaneous **Cyber UNO** card protocol.

The web application is styled with a premium **Deep Amber + Obsidian Dark** aesthetic and features immersive micro-animations, neon-glowing trace outlines, particle effects, and responsive layout structures.

## 🚀 Live Site
Play live here: **[cyber-tac-toe.web.app](https://cyber-tac-toe.web.app)**

---

## ✨ Features

### 🕹️ Cyber Tic Tac Toe
* **Smart Core AI:** Alternate difficulty frequencies (**Easy**, **Medium**, and **Impossible**) powered by adaptive decision trees.
* **Local PvP:** Side-by-side battle allowing local players to alternate inputs on the same device.
* **Direct Tunnel Invites:** Create secure peer-to-peer rooms via direct codes bypassing standard matchmaking.
* **Dynamic Scoreboards & Reactions:** Transmit real-time emoji reactions (🔥, ⚡, 😎, 😮, 😭, 👑) during gameplay.

### 🃏 Cyber UNO (3 to 5 Players)
* **Real-time Synchronization:** Online card play synchronized across up to 5 concurrent combatants via Firestore state snapshots.
* **Dynamic HUD & Timers:** Visual turn cues, direct arrows showing current direction (clockwise/counter-clockwise), and countdown timers.
* **Wild & Action Cards:** Play Special action cards (Skip, Reverse, Draw Two, Wild, and Draw Four) with automatic color-matching resolution.
* **UNO & Catch Calls:** Real-time triggers to call "UNO!" or catch opponents failing to declare theirs.

---

## 🎨 Design System & Aesthetics
The portal is designed to feel like an interactive cybernetic terminal using modern web tokens:
* **Scanline Overlay:** A repeated, infinite scrolling retro monitor scanning effect.
* **Lava-Lamp Background Blobs:** Drifting glowing gradients blending across the obsidian background.
* **Upward Rising Embers:** High-performance drifting background particles.
* **Magnetic Spring Buttons:** CTA buttons that pull toward the user's cursor on hover using spring physics (automatically disabled on touch screens for accessibility).
* **Interactive Glitch Title:** CYBER brand header text with periodic split RGB glitch cycles.

---

## 🛠️ Technology Stack
1. **Frontend Core:** React 18, HTML5 semantic structure, and custom styling with HSL CSS variables.
2. **Animation Engine:** Framer Motion for transition sequences, staggered boot lists, and interactive physics.
3. **Backend Logic & Database:** Google Firebase (Authentication, Cloud Firestore, and Hosting).
4. **Build System:** Vite.

---

## 🔌 Architecture: React-to-Vanilla Co-existence Bridge
To maintain the performance of the original lightweight gameplay engines (`app.js` and `uno.js`) while upgrading the lobby and social portal to React:
* **Static Placeholder DOM Tree:** Hidden tags in the static source resolve early initialization queries on script load.
* **Dynamic Ref-Cache Binding:** Upon mounting, a React lifecycle hook mutates the global `DOM` reference object to point to the newly rendered components.
* **Handshake Event Dispatch:** Re-triggers event bindings dynamically when screen transitions occur.

---

## 📦 Local Development

1. **Clone the repository:**
   ```bash
   git clone https://github.com/gowtamvamsi/Gaming-with-friends.git
   cd Gaming-with-friends
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run dev server:**
   ```bash
   npm run dev
   ```

4. **Production Build:**
   ```bash
   npm run build
   ```
