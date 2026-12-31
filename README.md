# Cyber Hero Level Up

Cyber Hero Level Up is an open-source cybersecurity awareness game for teams,
classrooms, and training events. It turns everyday security topics into a
mobile-first RPG quiz experience with heroes, bosses, skill cards and a
personalized award at the end of each run.

[Play 我持續升級 on your phone](https://cyber-hero-level-up.web.app/play?v=incident-0.2.1) · [Join a battle](https://cyber-hero-level-up.web.app/online/) · [Release notes](docs/RELEASE-0.2.1.md)

The public PWA offers ten stages without sign-up. Select a hero or open the boss guide to preview both sides of a fight. Every three consecutive wins upgrade your gear. Misses break the streak and leave visible damage. Retry missed stages to keep earned gear and repair it.

Tap the speaker to preview the new upgrade sound or adjust music and effects independently. After a correct answer, wait for the skill card, then tap the replay icon to see the attack again. Tap the final medal to replay the award ceremony.

<img src="docs/pulse-battle.jpg" alt="First encounter with the phishing boss" width="195"> <img src="docs/pulse-armor.jpg" alt="Golden armor after six straight wins" width="195"> <img src="docs/pulse-finale.jpg" alt="Shatter the final boss's seal" width="195"> <img src="docs/pulse-restored.jpg" alt="The mage receives a phoenix medal after practice" width="195">

## Battle spaces

Open [the admin console](https://cyber-hero-level-up.web.app/admin) with an authorized Google account to create a timed challenge. Share its six-digit code or QR. Players enter their own employee ID for the organizer and a nickname for the room. The ID is self-reported. Use the original browser to resume. The server records the first answer to each question. Practice never changes official scores.

For a local test, follow the [emulator guide](docs/03-BATTLE-SPACES-PLAN.md). The Vite dev server alone does not provide the online API.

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
- Two heroes, four equipment tiers, ten opponents and 112 pre-rendered poses
- Six original music cues and a bank of 15 sounds for combat, gear and rewards
- Ten illustrated medals covering five outcomes for each hero
- Single-screen battles, optional explanations and reduced-motion support
- Boss, attack, defeated, damage-stage, and skill-card assets
- Easy, normal, and hard difficulty modes
- Traditional Chinese, English, Thai, and Indonesian content files
- Offline play, a boss guide and practice for missed questions
- Separate optional event code for Firestore scoring, ranking and admin export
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

The production build generates an offline trial and a separate online client. Select trial while connected to download all ten stages. Return to the home screen and check for the offline-ready indicator before disconnecting. The initial home visit only caches the shell.

## Battle setup

Install backend dependencies with `npm ci --prefix functions`. See the [emulator guide](docs/03-BATTLE-SPACES-PLAN.md) for the local demo. Production uses Google sign-in with server-side administrator checks. Keep the owner email in a private project-specific Functions environment file. The browser uses Firebase Hosting configuration.

## Project Structure

```text
src/
  App.jsx                         Anonymous ten-stage PWA and shared screens
  Spaces.jsx                      Player entry, timed runs and administrator console
  components/HomeMagic.jsx        Animated home screen
  components/SkillCard.jsx        In-battle card viewer
  hooks/useQuest.js               Shared run, practice and battle logic
  data/equipment.js               Streaks, tiers and damage
  components/PhaserBattle.jsx     Battle animation scene
  data/                           Localized game content and adapters
  components/Rewards.jsx          Medal ceremony and skill card collection
  hooks/useGameAudio.js           Audio preferences and mobile lifecycle
  hooks/gameMixer.js              Web Audio playback and volume controls
  data/combatSounds.js            Score selection and layered effect cues
  battleApi.js                    Online session and requests
functions/                        Server scoring, bank versions and retention
docs/
  00-PM_SPEC.md                   Product specification
  01-ROADMAP.md                   Development roadmap
  RELEASE-0.2.0.md                Incident sources, checks and dependency diagram
  20-FIREBASE_SCHEMA.md           Firestore schema and security notes
  21-FIREBASE_OPERATIONS.md       Firebase setup and operations
  30-CONTENT_ART_GUIDE.md         Content and art direction
  40-FRONTEND_NOTES.md            Frontend implementation notes
assets/
  generated/                      Generated hero, boss, and card assets
public/
  audio/                          Original music and sound bank
  medals.webp                     Award art for both heroes
  manifest.webmanifest            PWA manifest
src/worker.js                     Vite generates dist/sw.js with the ten-stage offline asset list
```

## Content Model

Choose the 2026 incident pack or classic pack on the animated home screen. Tap an earned skill card to inspect the art and explanation. Organizers select a fixed pack for each room. Classic rooms created before version 0.2.0 continue to use their original answers.

Localized content lives in:

- `src/data/incidents.js` (four languages, with the shared key in `functions/banks.mjs`)

- `src/data/content.zh-TW.json`
- `src/data/content.en.json`
- `src/data/content.th.json`
- `src/data/content.id.json`

`src/data/gameContent.js` adapts these files into the gameplay data used by the
React and Phaser layers.

## Security and Privacy Notes

The official API uses Google authentication for administrators and a private browser cookie for players. A nickname, random tag, score and duration appear on the room leaderboard for seven days after closing. Use fictitious data in tests. Employee IDs are not proof of identity. The scheduled job removes expired rooms after 90 days. Organizers must protect their own exported files.

The legacy event workflow has separate collections. See the [battle space guide](docs/03-BATTLE-SPACES-PLAN.md) for the current data model.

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
