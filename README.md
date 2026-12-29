# My Website

A Simple Website, for my self.

## Browser smoke tests

```sh
npm ci
npx playwright install chromium --only-shell
npm run test:smoke
```

The suite builds and starts the site on port 4189 and saves full-page desktop and
mobile screenshots under `test-results/`. Set `PLAYWRIGHT_BASE_URL` to test an
already running instance.
