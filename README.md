<div align="center">

# ⛩️ 始動 ── Shidō

*An ultra-minimalist, container-free browser startpage powered by an animated ASCII background canvas, Tokyo Night aesthetics, and LocalStorage bookmark management.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-dayaaish.github.io%2Fshido-7aa2f7?style=flat-square&logo=githubpages&logoColor=white)](https://dayaaish.github.io/shido)
[![Theme](https://img.shields.io/badge/Theme-Tokyo%20Night%20%2F%20Catppuccin-bb9af7?style=flat-square)]()
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)]()

</div>

---

## ✨ Features

* 🌊 **Live ASCII Art Background:** Powered by `<ascii-art>` (`ascii-magic.com`) rendering the animated *Sea Torii Sunset* piece in halftone dot matrix style.
* ⛩️ **Container-Free Minimalism:** Zero bloated cards or borders. Floating monospaced typography with a dark vignette backdrop for optimal legibility.
* ⚡ **Dynamic LocalStorage Manager:** Interactive GUI settings panel (`⚙`) to add, categorize, and delete bookmarks directly from the UI without touching the source code.
* 🕒 **Digital Clock & Date:** Real-time Japanese/Indonesian locale digital clock styled with `JetBrains Mono`.
* 📦 **Zero-Build Single File:** Lightweight HTML/CSS/JS engine with instant load times.

---

## 🗂️ Project Structure

```text
shido/
├── index.html          # Core single-file startpage (UI + ASCII Canvas Engine)
├── manifest.json       # Optional Web Extension manifest for Chrome/Firefox
└── README.md           # Project documentation
