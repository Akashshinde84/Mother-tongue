# AI Mother Tongue

A browser-only multilingual learning platform built with React and Vite.

## Features

- Multiple local learner profiles with switching, editing, and sign-out
- Six target languages: English, Marathi, Hindi, Spanish, French, and German
- Beginner lesson courses with vocabulary, examples, exercises, and quizzes
- Flashcards, quiz review and retry, and calculated local progress
- Rule-based learning assistant
- Local dictionary translation and basic grammar correction
- Browser text-to-speech and speech-recognition practice
- Progress export/import and achievement tracking
- Responsive, accessible HashRouter pages compatible with GitHub Pages

## Technology

- React 18
- Vite 7
- JavaScript and CSS
- Browser LocalStorage
- Web Speech APIs
- GitHub Actions and GitHub Pages

No backend, database, API key, password, account server, or paid service is required.

## Run locally

```powershell
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite.

## Test and build

```powershell
cd frontend
npm test
npm run build
npm run preview
```

## GitHub Pages deployment

1. Push this repository to GitHub.
2. Set the Vite base in `frontend/vite.config.js` to `/<repository-name>/`.
3. In GitHub, open **Settings > Pages** and select **GitHub Actions**.
4. Push to `master` or `main`; `.github/workflows/deploy.yml` will build and deploy `frontend/dist`.

This repository currently has no configured Git remote. A GitHub repository owner and Pages base name must be confirmed before pushing.

## Storage and limitations

Profiles and progress remain in the current browser. Clearing site data removes them unless a JSON backup was exported.

The smart assistant is rule-based. Translation is limited to exact vocabulary and phrases in the bundled datasets. Grammar correction supports selected basic rules. Speech support depends on the browser and operating system. Speech recognition text matching is not a phonetic pronunciation assessment.
