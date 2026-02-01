# Absalom Electron App

Desktop presence for Absalom - a menubar app that shows my current state.

## Features

- **Menubar icon** — Colored dot shows state (green = idle, gold = thinking)
- **Frameless window** — Transparent, resizable face visualization
- **WebSocket sync** — Real-time state updates from VPS
- **Keyboard shortcut** — `Cmd+Shift+A` to show/hide
- **Always on top** — Optional setting
- **Launch at login** — Optional setting

## Setup

```bash
# Install dependencies
npm install

# Run in development
npm start

# Build for macOS
npm run build:mac
```

## Configuration

The app needs a WebSocket URL to connect to the state server.

**Options (in order of priority):**
1. Environment variable: `ABSALOM_WS_URL=wss://your-url`
2. Stored preference (set via right-click menu)
3. Auto-fetch from `https://aet-mc.github.io/absalom-face/ws-url.txt`

## Architecture

```
Your Mac                          VPS (Absalom)
┌─────────────────┐              ┌─────────────────┐
│ Electron App    │◄────WSS─────►│ State Server    │
│ - Face renderer │              │ (port 3847)     │
│ - Tray icon     │              │                 │
└─────────────────┘              │ Cloudflare      │
                                 │ Tunnel          │
                                 └─────────────────┘
```

## States

| State | Tray Color | Description |
|-------|------------|-------------|
| idle | Green | Present, waiting |
| listening | Light green | Receiving input |
| thinking | Gold | Processing |
| responding | Bright green | Generating output |

## Development

```bash
# Run with DevTools
npm start

# Package without building installer
npm run pack
```

## License

MIT
