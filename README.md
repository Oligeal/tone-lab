# Tone Lab

Interactive 3D musical archive exploring five eras of listening (`1970s`, `1980s`, `1990s`, `2000s`, `Today`), with 50 curated UK albums, interactive WebGL hardware models, curved glass transitions, custom live WebGL2 era surfaces, procedural Cassette Mechanical Detents UI sound effects, and live Spotify playback.

This package is **100% self-contained and zero-build** — Three.js is vendored in `vendor/three/`, there is no `node_modules/` folder, and no API keys or secrets are stored anywhere in the project.

---

## Five Locked Eras

| Era | Hardware (Interactive 3D) | Palette & Live Backdrop | Lead Track |
| --- | --- | --- | --- |
| **1970s** | Sony Matte Walnut Turntable (spin, 33⅓/45/78 rpm) | Warm cream & vermilion (`#f3ebd8` / `#c92a17`) · Kaleido Halftone | *Dreams* — Fleetwood Mac |
| **1980s** | Sony WM-F1 Walkman (open cassette door, FM tuning dial, reels) | Pool blue & hot magenta (`#15c3ff` / `#ea3d85`) · Electric Blue CRT Warp Streaks | *Money for Nothing* — Dire Straits |
| **1990s** | Sony CD Walkman D-EJ011 (open lid, real teal *Definitely Maybe* CD, live ticking LCD, rim buttons) | Urban Hymns (`#183852` / `#ff7b24`) · Stepped Jitter Duotone 7% Blur | *Live Forever* — Oasis |
| **2000s** | Apple iPod Classic 160 GB (interactive Click Wheel, Split Menu ↔ Now Playing) | Navy & hot pink (`#01065a` / `#ff58ad`) · Optical Glass Ripples | *Kids* — MGMT |
| **Today** | Titanium iPhone (dynamic artwork-matched Spotify UI) | Obsidian & paper (`#0d0d0d` / `#f4f4f4`) · Whisper-Subtle Silk Refraction | *Messy* — Lola Young |

---

## Run Locally

Because ES modules require HTTP (not `file://`), start any static server inside this folder:

```bash
# Python 3 (built into macOS/Linux)
python3 -m http.server 4173

# Or Node
npx serve .
```

Then open **http://127.0.0.1:4173/**.

---

## Transfer / Deploy to Another Account

No build command, environment variables, or dependencies are needed:

- **Netlify (Drop or Git):** Drag and drop this folder onto [app.netlify.com/drop](https://app.netlify.com/drop), or connect a repo with **Build command:** *(empty)* and **Publish directory:** `.`
- **Vercel / Cloudflare Pages / GitHub Pages:** Upload or push this folder as a static site with root `.` and no build step.
- **Another Antigravity / Code Workspace:** Unzip this folder and open it directly as your workspace root.

---

## External Runtime Services (Public, No Keys Required)

- **Spotify Embed IFrame API & oEmbed** (`open.spotify.com`) — works for all online visitors with no login or API keys required:
  - Logged-out visitors and browsers blocking cross-site cookies hear clean **30-second Spotify previews**; logged-in Spotify users get full tracks that jump straight to the chorus hook.
  - Uses a single persistent in-viewport Spotify iframe (`loadUri`) so playback and user activation survive track, album, and era switches.
  - On strict browsers (iOS Safari, Firefox, ad-blocked environments) where programmatic autoplay is blocked or the IFrame API times out, an interactive floating Spotify player card automatically appears above the dock (and auto-closes once playback starts), with a direct **Open in Spotify ↗** link.
  - Album artwork is loaded through a concurrency-limited, retrying oEmbed queue cached in `localStorage`.
- **Neue Haas Grotesk Display Pro** (`fonts.cdnfonts.com`) — headline display font with Helvetica Neue / Arial fallbacks.
