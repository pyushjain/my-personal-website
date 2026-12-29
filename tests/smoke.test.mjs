import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { chromium } from "playwright";

const preview = process.env.PREVIEW_URL ?? "http://127.0.0.1:4173";
const origin = new URL(preview).origin;
const screenshots = process.env.SCREENSHOT_DIR ?? "test-results/screenshots";
const routes = [
  { path: "/", name: "home", heading: /piyush\s*jain/i },
  { path: "/work", name: "work", heading: /solving problems/ },
  { path: "/about", name: "about", heading: /i like building stuff/ },
  { path: "/contact", name: "contact", heading: /let's build together/ },
  { path: "/__smoke_missing__", name: "404", heading: /not found/, status: 404 },
];

let browser;
before(async () => {
  await mkdir(screenshots, { recursive: true });
  browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
});
after(async () => browser?.close());

for (const [device, width, height] of [
  ["desktop", 1440, 900],
  ["mobile", 390, 844],
]) {
  test(`${device}: routes, layout, and navigation`, { timeout: 120_000 }, async (t) => {
    const mobile = device === "mobile";
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    t.after(() => context.close());
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];

    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      const expected404 = message.location().url === origin + routes.at(-1).path
        && /status of 404/.test(message.text());
      if (message.type() === "error" && !expected404) {
        errors.push(message.text());
      }
    });
    page.on("requestfailed", (request) => {
      const failure = request.failure()?.errorText;
      // Chromium cancels speculative requests during navigation.
      if (failure !== "net::ERR_ABORTED") errors.push(`${failure} ${request.url()}`);
    });
    page.on("response", (response) => {
      const expected404 = response.url() === origin + routes.at(-1).path
        && response.status() === 404;
      if (response.status() >= 400 && !expected404) {
        errors.push(`${response.status()} ${response.url()}`);
      }
    });

    // Exercise outbound navigation without depending on third-party availability.
    await context.route((url) => url.protocol === "https:" && url.origin !== origin,
      (route) => route.fulfill({ contentType: "text/html", body: "<title>Outbound link</title>" }));

    for (const { path, name, heading, status = 200 } of routes) {
      assert.equal((await page.goto(new URL(path, preview).href)).status(), status);
      await page.getByRole("heading", { level: 1, name: heading }).waitFor();
      assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(await page.evaluate(() => ({
        viewport: window.innerWidth,
        document: document.documentElement.scrollWidth,
        body: document.body.scrollWidth,
      })), { viewport: width, document: width, body: width }, path);

      if (path === "/") {
        await page.waitForFunction(() => document.querySelector("canvas")?.style.opacity === "1");
      }
      if (path === "/work") {
        const project = (name) => page.getByRole("article")
          .filter({ has: page.getByRole("heading", { name, exact: true }) });
        const rideSaathi = project("ride saathi");
        assert.equal(await rideSaathi.getByRole("link", { name: "repo" }).getAttribute("href"),
          "https://github.com/pyushjain/ride-saathi");
        assert.equal(await rideSaathi.getByRole("link", { name: "website" }).count(), 0);
        const marrai = project("marrai");
        assert.equal(await marrai.getByRole("link", { name: "website" }).getAttribute("href"),
          "https://marrai.pyushjain.dev");
        assert.equal(await marrai.getByRole("link", { name: "repo", exact: true }).getAttribute("href"),
          "https://github.com/pyushjain/marrai");
      }
      if (["/work", "/about", "/contact"].includes(path)) {
        const nav = page.getByRole("navigation", { name: "Primary" });
        assert.equal(await nav.locator('[aria-current="page"]').getAttribute("href"), path);
      }
      await page.screenshot({ path: join(screenshots, `${device}-${name}.png`), fullPage: true });

      const links = page.getByRole("link");
      const linkCount = await links.count();
      for (let index = 0; index < linkCount; index++) {
        const link = links.nth(index);
        const href = await link.getAttribute("href");
        assert.ok(href, `Link missing a destination on ${path}`);
        const target = new URL(href, page.url());
        if (href.startsWith("#")) {
          assert.ok(await page.evaluate((id) => Boolean(document.getElementById(id)), href.slice(1)));
        } else if (target.origin === origin) {
          assert.ok(routes.some(({ path: route }) => target.pathname === route), href);
        } else if (target.protocol === "mailto:") {
          assert.match(href, /^mailto:[^@\s]+@[^@\s]+\.[^@\s]+$/);
        } else {
          assert.equal(target.protocol, "https:", href);
          assert.equal(await link.getAttribute("target"), "_blank", href);
          const popupReady = page.waitForEvent("popup");
          await link.click();
          const popup = await popupReady;
          await popup.waitForURL(target.href, { waitUntil: "domcontentloaded" });
          await popup.close();
        }
      }
    }

    async function follow(link, path) {
      await link.click();
      await page.waitForURL(new URL(path, preview).href);
      const route = routes.find((route) => route.path === path);
      await page.getByRole("heading", { level: 1, name: route.heading }).waitFor();
    }

    const nav = page.getByRole("navigation", { name: "Primary" });
    const home = page.getByRole("link", { name: "piyush jain home" });
    await follow(page.getByRole("link", { name: "go home" }), "/");
    await follow(nav.getByRole("link", { name: "work", exact: true }), "/work");
    await follow(nav.getByRole("link", { name: "about" }), "/about");
    await follow(nav.getByRole("link", { name: "contact" }), "/contact");
    await follow(home, "/");
    await page.getByRole("link", { name: "Scroll to explore" }).click();
    await page.waitForURL("**/#selected-work");
    await page.waitForFunction(() => {
      const heading = document.getElementById("selected-work").getBoundingClientRect();
      return heading.top >= -1 && heading.bottom <= innerHeight;
    });
    await follow(page.getByRole("link", { name: "all work" }), "/work");
    await follow(page.getByRole("link", { name: "let's talk" }), "/contact");
    await follow(home, "/");
    await follow(page.getByRole("link", { name: "View my work" }), "/work");
    await follow(home, "/");
    await follow(page.getByRole("link", { name: "Let's build together" }), "/contact");
    await follow(home, "/");
    await follow(page.getByRole("link", { name: "let's talk" }), "/contact");
    assert.deepEqual(errors, []);
  });
}

test("keyboard skip link and reduced-motion hero", async (t) => {
  const page = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 320, height: 700 } });
  t.after(() => page.close());
  await page.goto(preview);
  const scene = await page.locator("canvas").evaluate((canvas) => ({
    display: getComputedStyle(canvas).display,
    fallback: getComputedStyle(canvas.parentElement).backgroundImage,
    scroll: getComputedStyle(document.documentElement).scrollBehavior,
  }));
  assert.equal(scene.display, "none");
  assert.match(scene.fallback, /orbit\.webp/);
  assert.equal(scene.scroll, "auto");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
  await page.keyboard.press("Tab");
  assert.equal(await page.locator(":focus").textContent().then((text) => text.trim()), "skip to content");
  await page.keyboard.press("Enter");
  await page.waitForURL("**/#main");
  assert.equal(await page.evaluate(() => document.activeElement.id), "main");
  await page.keyboard.press("Tab");
  assert.match(await page.locator(":focus").textContent(), /View my work/);

  const scrollLabel = page.getByRole("link", { name: "Scroll to explore" });
  assert.ok(await scrollLabel.evaluate((link) => parseFloat(getComputedStyle(link).fontSize) > 0));
  const labelBox = await scrollLabel.boundingBox();
  const locationBox = await page.locator(".horizon p").boundingBox();
  assert.ok(labelBox.x + labelBox.width < locationBox.x);
});

test("metadata and legacy routes", async (t) => {
  const context = await browser.newContext();
  t.after(() => context.close());
  const { request } = context;
  const robots = await request.get(new URL("/robots.txt", preview).href);
  assert.equal(robots.status(), 200);
  assert.match(await robots.text(), /^Sitemap: .+\/sitemap\.xml$/m);
  const sitemap = await request.get(new URL("/sitemap.xml", preview).href);
  assert.equal(sitemap.status(), 200);
  const entries = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)];
  assert.deepEqual(entries.map((entry) => new URL(entry[1]).pathname).sort(),
    routes.filter(({ status }) => !status).map(({ path }) => path).sort());

  for (const [path, location] of [
    ["/work/old-project", "/work"],
    ["/essays", "https://substack.com/@pyushjain"],
    ["/essays/old-post", "https://substack.com/@pyushjain"],
  ]) {
    const response = await request.get(new URL(path, preview).href, { maxRedirects: 0 });
    assert.equal(response.status(), 308);
    assert.equal(response.headers().location, location);
  }
});
