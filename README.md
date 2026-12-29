# My Website

A Simple Website, for my self.

## Browser smoke tests

Run `npm ci` and `npx playwright install chromium --only-shell` once.

1. Run `npm run build` and start the preview with `npm run start -- --hostname 127.0.0.1 --port 4173`.
2. In another terminal, run `npm run test:smoke`.

Set `PREVIEW_URL` to use another running preview. Screenshots go to
`test-results/screenshots/` by default. Set `SCREENSHOT_DIR` to override it.
