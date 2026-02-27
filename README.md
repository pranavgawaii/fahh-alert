# FahhAlert 🔊

Makes VS Code go FAHHHH when you write bad code.

## Badges

![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-blue)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-brightgreen)

## Features

- Smart debounce so you only get one FAHHH for a burst of errors
- Error-only trigger (warnings won't summon the meme)
- Volume control (0.0 to 1.0)
- Toggle command for instant silence

## Installation

1. Clone or download this repo.
2. Run `npm install`.
3. Run `npm run compile`.
4. Press `F5` in VS Code to launch the Extension Development Host.

## Settings

| Setting | Type | Default | Description |
| --- | --- | --- | --- |
| `fahhAlert.enabled` | boolean | `true` | Enable or disable FahhAlert sound |
| `fahhAlert.volume` | number | `1.0` | Volume of the Fahh sound (0.0 = silent, 1.0 = full) |

## Commands

- `FahhAlert: Toggle Sound On/Off`
- `FahhAlert: Set Volume`

## How It Works

- A hidden webview plays the `fahh.mp3` file on demand.
- The extension counts only errors across open documents.
- When the error count increases, it goes FAHHH.

## Why?

Because silence is overrated and your linter has a personality.

---

MIT License
