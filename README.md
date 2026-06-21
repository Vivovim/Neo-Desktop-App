# Neo Desktop

An Electron shell for `https://neo.ctopher.me` that keeps the neon green visual language from the reference terminal project without the terminal interface.

## What it does

- Opens as a fullscreen desktop app
- Centers a browser surface sized to `1814 x 2028` logical pixels
- Scales that browser surface down only when the display is smaller
- Preserves the animated green box visual field from the reference app
- Adds a green control panel for `pulse`, `grid`, `speed`, `density`, `clear`, reload, and home actions

## Development

1. Install dependencies:

```bash
npm install
```

2. Start the app:

```bash
npm start
```

## Project structure

- `main.js`: Electron app lifecycle and secure window setup
- `preload.js`: Renderer-safe config bridge
- `src/index.html`: App shell, webview surface, and control layout
- `src/style.css`: Neon visual styling and fullscreen layout
- `src/visual-engine.js`: Animated green box renderer
- `src/renderer.js`: Scaling, controls, and webview lifecycle
