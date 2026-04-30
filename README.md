# LarkClaw Desktop (OpenClaw Wrapper)

A secure native macOS desktop wrapper for OpenClaw that bypasses headless browser bot detection (Cloudflare WAF) when logging into AI models like Claude via OAuth. It also provides a seamless UI for connecting to LarkSuite via QR code.

## 🌟 Why this exists (The "CrawBot" Pattern)

Using CLI tools (`openclaw auth login`) to log into Claude triggers automated headless browser detection, resulting in account bans. This app solves this by wrapping the authentication flow inside a native Apple WebKit window (`WKWebView`). To Claude's security systems, this looks identical to a real user browsing on a Mac, keeping your Pro subscription safe.

## 📦 Installation

1. Download the `LarkClaw-1.0.0-arm64.dmg` from the Releases section (or find it locally in the `dist` folder).
2. Double-click the `.dmg` file.
3. Drag **LarkClaw** into your **Applications** folder.
4. **First Launch:** Since the app is not notarized by Apple, you must bypass Gatekeeper:
   - Go to your Applications folder.
   - **Right-click** on LarkClaw.
   - Select **Open**.

## 🚀 How to Use

1. **Connect Claude:** Click "Login to Claude". A secure window will open. Log into your Claude account. The app will automatically intercept the session token and save it to `~/.openclaw/claude_session.json` for OpenClaw to use.
2. **Connect LarkSuite:** Click "Generate QR Code". The app will spawn the OpenClaw CLI in the background, intercept the setup URL, and display a QR code on your screen. Scan it with your Lark app!
