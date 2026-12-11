# Antigravity Skin Studio

> Unofficial community skin studio & 3D spherical 4-state status orbs for Antigravity.  
> 100% original zero-dependency Node.js + SVG/CSS project (MIT License).

## ✨ Highlights

- **Full-Bleed Wallpaper Skin Center + Frosted Glass UI**: 7 original, royalty-free 16:9 wallpapers (`Snow Gold`, `Aurora Coast`, `Mist Forest`, `Healing Meadow`, `Coastal GT`, `Chinese Ink Landscape`, `Cyber Neon`) + 4 classic eye-comfort solid themes.
- **Custom Local Wallpaper Upload**: Pick any local JPG/PNG/WebP image; automatically compressed and saved locally in `~/.antigravity-skin-studio/`.
- **Real-Time Blur, Glass Opacity & Text Contrast Sliders**: Tune background blur (`0–18px`), frosted panel veil (`25%–90%`), and `Auto / Light / Dark` text mode on the fly.
- **3D Spherical 4-State Status Orbs**:
  - **Working**: Smooth head sway, gaze tracking, blinking, and color halo.
  - **Needs Attention (Bell / Approval)**: 2D-simulated **3D spherical Y-axis orbit** (foreshortened eyes orbiting around the sphere with back-hemisphere highlight sheen).
  - **Completed & Unread**: Lively bouncy double-hop.
  - **Idle / Read**: Calm glossy 3D orb.

## 🚀 Quick Start

1. Launch Antigravity with local remote debugging enabled (e.g. `--remote-debugging-port=58321`).
2. Run:

```bash
node bin/cli.js --port 58321
```

3. Click **Skin Studio** above **Settings** in the bottom-left sidebar.

## ⚖️ Disclaimer & Copyright Notice

- Independent, unofficial community project; **not affiliated with or endorsed by Google**.
- All code and bundled wallpapers are 100% original and contain no third-party plugin code or trademarked characters/logos.
- 100% local execution (`127.0.0.1` loopback with per-session random auth token); zero telemetry or external network requests.
