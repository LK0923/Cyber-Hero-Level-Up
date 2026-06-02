# Cyber Hero Level Up

Cyber Hero Level Up is an open-source cybersecurity awareness game for teams,
classrooms, and training events. It turns everyday security topics into a
mobile-first RPG quiz experience with heroes, bosses, skill cards, scoring, and
a leaderboard.

The project is currently deployed as **我持續升級**:

https://cyber-hero-level-up.web.app

## Why This Exists

Security awareness training often becomes passive reading or one-way lectures.
This project provides a reusable game template that lets organizations teach
practical security habits through short, playable scenarios.

The current game covers:

- Phishing email checks
- Weak and reused passwords
- Unknown USB devices
- Social engineering and verification codes
- Ransomware response
- QR code scams
- Security updates
- Permission misuse
- Cloud sharing risks
- Incident response after credential exposure

## Features

- 10-level cybersecurity quiz game loop
- Mobile-first React interface
- Phaser-powered battle animations
- Male and female hero flows with matching art
- Boss, attack, defeated, damage-stage, and skill-card assets
- Easy, normal, and hard difficulty modes
- Traditional Chinese, English, Thai, and Indonesian content files
- Firebase Firestore leaderboard and player-run storage
- LocalStorage fallback for offline development
- Admin export flow for completed runs
- PWA manifest, service worker, and Firebase Hosting configuration
- Documentation for roadmap, Firebase schema, operations, content, and art

## Tech Stack

- React 19
- Vite 7
- Phaser 3
- Firebase Web SDK
- Firestore
- Firebase Hosting
- Node.js test runner
- ESLint

## Getting Started

Install dependencies:

```bash
npm install
```

Run the local development server:

```bash
npm run dev
```

Build the production bundle:

```bash
npm run build
```

Run lint checks:

```bash
npm run lint
```

Run tests:

```bash
npm test
```

## Firebase Setup

The app can run without Firebase credentials by using the built-in localStorage
fallback. To connect Firebase, copy the example environment file and fill in
your project values:

```bash
cp .env.example .env.local
```

Required variables:

```text
VITE_FIREBASE_API_KEY
VITE_FIREBASE_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID
VITE_FIREBASE_APP_ID
```

For local emulator development:

```text
VITE_USE_FIREBASE_EMULATOR=true
VITE_FIRESTORE_EMULATOR_HOST=127.0.0.1
VITE_FIRESTORE_EMULATOR_PORT=8080
```

Recommended emulator command:

```bash
npx firebase-tools emulators:start --only firestore,auth
```

See [docs/21-FIREBASE_OPERATIONS.md](docs/21-FIREBASE_OPERATIONS.md) for the
full operations guide.

## Project Structure

```text
src/
  App.jsx                         Main game flow and UI state
  components/PhaserBattle.jsx     Battle animation scene
  data/                           Localized game content and adapters
  hooks/useGameAudio.js           Web Audio sound system
  services/                       Firebase and game persistence services
docs/
  00-PM_SPEC.md                   Product specification
  01-ROADMAP.md                   Development roadmap
  20-FIREBASE_SCHEMA.md           Firestore schema and security notes
  21-FIREBASE_OPERATIONS.md       Firebase setup and operations
  30-CONTENT_ART_GUIDE.md         Content and art direction
  40-FRONTEND_NOTES.md            Frontend implementation notes
assets/
  generated/                      Generated hero, boss, and card assets
public/
  manifest.webmanifest            PWA manifest
  sw.js                           Service worker
```

## Content Model

Localized cybersecurity content lives in:

- `src/data/content.zh-TW.json`
- `src/data/content.en.json`
- `src/data/content.th.json`
- `src/data/content.id.json`

`src/data/gameContent.js` adapts these files into the gameplay data used by the
React and Phaser layers.

## Security and Privacy Notes

This project is an educational game template, not a production-grade identity
or assessment platform by default. The Firebase rules and data model are built
for a low-cost MVP event workflow:

- Public leaderboard entries do not expose real names.
- Detailed player runs are intended for authenticated admins only.
- Anonymous player writes are format-checked by Firestore rules.
- Stronger production deployments should consider Cloud Functions, App Check,
  rate limits, and additional anti-abuse controls.

See [docs/20-FIREBASE_SCHEMA.md](docs/20-FIREBASE_SCHEMA.md) for details.

## Maintainer Workflow

Useful checks before opening a pull request or deploying:

```bash
npm run lint
npm test
npm run build
```

Current development notes and release history are tracked in:

- [docs/PROGRESS.md](docs/PROGRESS.md)
- [docs/DEV_LOG.md](docs/DEV_LOG.md)

## Contributing

Contributions are welcome, especially in these areas:

- Additional cybersecurity scenarios
- Better multilingual translations
- Classroom or enterprise training adaptations
- Firebase security hardening
- Accessibility and mobile UI improvements
- Asset optimization and loading performance

Before contributing, please run lint, tests, and a production build.

## License

This project is released under the MIT License. See [LICENSE](LICENSE).
