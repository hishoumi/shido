<div align="center">

# ⛩️ 始動 ── Shidō

*An ultra-minimalist, container-free browser startpage powered by an animated ASCII background canvas, Tokyo Night aesthetics, and LocalStorage bookmark management.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-dayaaish.github.io%2Fshido-7aa2f7?style=flat-square&logo=githubpages&logoColor=white)](https://dayaaish.github.io/shido)
[![Theme](https://img.shields.io/badge/Theme-Tokyo%20Night%20%2F%20Catppuccin-bb9af7?style=flat-square)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()

</div>

---

## ✨ Features

* 🌊 **Live ASCII Art Background:** Powered by `<ascii-art>` rendering the animated *Sea Torii Sunset* piece in halftone dot matrix style.
* ⛩️ **Container-Free Minimalism:** Zero bloated cards or borders. Floating monospaced typography with a dark vignette backdrop for optimal legibility.
* ⚡ **Dynamic LocalStorage Manager:** Interactive GUI settings panel (`⚙`) to add, categorize, and delete bookmarks directly from the UI without touching the source code.
* 🕒 **Digital Clock & Date:** Real-time Japanese/Indonesian locale digital clock styled with `JetBrains Mono`.
* 📦 **Zero-Build Engine:** Lightweight HTML/CSS/JS structure with zero heavy build steps or bundlers.

---

## 🗂️ Project Structure

```text
shido/
├── ascii/
│   ├── lib/
│   │   └── kit.js              # ASCII rendering engine helper
│   ├── pieces/
│   │   └── sea-torii-sunset.js # ASCII scene frame data
│   ├── LICENSE
│   └── NOTICE
├── fonts/                      # Embedded woff2 monospace & pixel fonts
├── icons/                      # Browser extension & web application icons
├── app.js                      # Core UI logic & LocalStorage interactions
├── art.js                      # ASCII canvas initializations
├── index.html                  # Main markup
├── manifest.json               # Optional Web Extension manifest for Chrome/Firefox
├── styles.css                  # Tokyo Night color palette & styling
└── package.json
