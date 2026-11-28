# AI Mother Tongue

A browser-only multilingual learning platform built with React and Vite.

## Features

- Multiple local learner profiles with switching, editing, and sign-out
- Six target languages: English, Marathi, Hindi, Spanish, French, and German
- Beginner lesson courses with vocabulary, examples, exercises, and quizzes
- Flashcards, quiz review and retry, and calculated local progress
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

Repository: [Akashshinde84/Mother-tongue](https://github.com/Akashshinde84/Mother-tongue).

1. In GitHub, open **Settings > Pages** and select **GitHub Actions** as the source.
2. Under **Settings > Environments > github-pages**, allow the `master` branch in the deployment branch rules.
3. Push to `master`; `.github/workflows/deploy.yml` runs tests, builds the app, and deploys `frontend/dist`.

The Vite base path is configured for `/Mother-tongue/`. GitHub Actions workflow runs are visible in the repository's **Actions** tab.

## Storage and limitations

Profiles and progress remain in the current browser. Clearing site data removes them unless a JSON backup was exported.

Translation is limited to exact vocabulary and phrases in the bundled datasets. Grammar correction supports selected basic rules. Speech support depends on the browser and operating system. Speech recognition text matching is not a phonetic pronunciation assessment.
