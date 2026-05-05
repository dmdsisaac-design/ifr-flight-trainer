# ✈️ IFR Flight Trainer

A comprehensive browser-based IFR (Instrument Flight Rules) training application.

## Features

- 🎛 **Cockpit** — Realistic SVG six-pack instruments + navigation panel
- 📡 **Scenarios** — 8 flight scenarios (holding, approaches, cross-country, diversions)
- 📻 **Radio** — Interactive ATC communications with scoring
- 📚 **Training** — 7 ground school lessons with 35 quiz questions
- 🌦️ **Weather** — METAR decoder, weather simulator, Go/No-Go trainer
- 📊 **Progress** — Flight logbook, stats, and achievement badges

## Tech Stack

- React 18 + TypeScript
- Tailwind CSS + DaisyUI
- Vite (build tool)
- localStorage for persistence

## Local Development

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
```

Output goes to `dist/` folder.

## Deploy to Netlify

This repo includes a `netlify.toml` — just connect it to Netlify and it auto-deploys on every push.

## License

MIT
