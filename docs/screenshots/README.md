# Application screenshots

`landing-desktop.png` (1440 × 1000) and `landing-mobile.png` (390 × 844) capture the public landing page of the actual production frontend. They contain no accounts, progress fixtures, private records, or provider output. The application illustration is its existing SVG/React artwork, not an externally generated mockup.

Reproduce from `frontend/`, with dependencies installed:

```powershell
npm run build
npm run preview -- --host 127.0.0.1 --port 4179 --strictPort
```

In another terminal, also from `frontend/`:

```powershell
node scripts/capture-portfolio.mjs
```

The script uses locally installed Microsoft Edge by default. To use Playwright-managed Chromium, install it with `npx playwright install chromium` and set `$env:PLAYWRIGHT_CHANNEL = 'chromium'`. The script refuses API access, uses fresh anonymous browser contexts and closes its browser afterward. Stop the preview with Ctrl+C when finished.
