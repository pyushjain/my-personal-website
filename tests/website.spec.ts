import { expect, test as base, type Locator, type Page } from "@playwright/test";
import { featuredProjects, projects } from "../src/content/projects";
import { site, socials } from "../src/content/site";

const missingPath = "/smoke-missing-page";
const pages = [
  { path: "/", heading: /software\s*developer/i, screenshot: "home", status: 200 },
  { path: "/work", heading: /solving problems/i, screenshot: "work", status: 200 },
  { path: "/about", heading: /i like building stuff/i, screenshot: "about", status: 200 },
  { path: "/contact", heading: /let’s build together/i, screenshot: "contact", status: 200 },
  { path: missingPath, heading: /not found/i, screenshot: "404", status: 404 },
];

const test = base.extend<{ watchBrowser: void }>({
  watchBrowser: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      const { url } = message.location();
      // Chromium logs the intentional 404 for this document request.
      if (url.endsWith(missingPath) &&
          /^Failed to load resource: the server responded with a status of 404\b/.test(message.text())) {
        return;
      }
      errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("requestfailed", (request) => {
      const failure = request.failure()?.errorText;
      if (failure !== "net::ERR_ABORTED") errors.push(`${request.url()}: ${failure}`);
    });
    page.on("response", (response) => {
      const path = new URL(response.url()).pathname;
      if (response.status() >= 400 && !(path === missingPath && response.status() === 404)) {
        errors.push(`${response.url()}: HTTP ${response.status()}`);
      }
    });
    await use();
    expect(errors).toEqual([]);
  }, { auto: true }],
});

async function expectNoOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport);
}

async function expectExternalLink(link: Locator, href: string) {
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute("href", href);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /\bnoopener\b/);
}

for (const { path, heading, screenshot, status } of pages) {
  test(`renders ${path} with a usable layout`, async ({ page }, testInfo) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(status);
    await expect(page.getByRole("main").getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    await expectNoOverflow(page);

    for (const link of await page.getByRole("link").all()) {
      if (await link.getAttribute("href") === "#main") continue;
      await expect(link).toBeVisible();
      const bounds = await link.boundingBox();
      expect(bounds).not.toBeNull();
      if (!bounds) continue;
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize()!.width + 1);
    }

    await page.screenshot({
      path: testInfo.outputPath(`${screenshot}.png`),
      fullPage: true,
      scale: "css",
    });
    if (status === 404) {
      await page.getByRole("link", { name: "go home" }).click();
      await expect(page).toHaveURL("/");
    }
  });
}

test("primary navigation, brand and home/work calls to action", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  const home = page.getByRole("banner").getByRole("link", { name: site.name, exact: false });
  const main = page.getByRole("main");

  for (const path of ["/work", "/about", "/contact"]) {
    await nav.getByRole("link", { name: new RegExp(path.slice(1), "i") }).click();
    await expect(page).toHaveURL(path);
  }
  await home.click();
  await expect(page).toHaveURL("/");

  for (const [label, path] of [
    [/view my work/i, "/work"],
    [/all work/i, "/work"],
    [/let’s build together/i, "/contact"],
    [/let’s talk/i, "/contact"],
  ] as const) {
    await main.getByRole("link", { name: label }).click();
    await expect(page).toHaveURL(path);
    await home.click();
    await expect(page).toHaveURL("/");
  }
  await nav.getByRole("link", { name: /work/i }).click();
  await main.getByRole("link", { name: /let’s talk/i }).click();
  await expect(page).toHaveURL("/contact");
});

test("writing opens a new tab and outbound links expose their destinations", async ({ page, context }) => {
  // Verify the actual popup navigation without depending on Substack availability.
  await context.route(socials.substack, (route) => route.fulfill({ body: "Writing destination" }));
  await page.goto("/");
  const writing = page.getByRole("navigation").getByRole("link", { name: /writing/i });
  await expectExternalLink(writing, socials.substack);
  const [popup] = await Promise.all([page.waitForEvent("popup"), writing.click()]);
  await expect(popup).toHaveURL(socials.substack);
  await popup.close();

  const main = page.getByRole("main");
  const footer = page.getByRole("contentinfo");
  for (const [label, href] of Object.entries(socials)) {
    const link = footer.getByRole("link", { name: label, exact: true });
    if (label === "email") await expect(link).toHaveAttribute("href", href);
    else await expectExternalLink(link, href);
  }

  await page.goto("/about");
  const aboutLinks = main.getByRole("list");
  for (const [label, href] of Object.entries(socials)) {
    const link = aboutLinks.getByRole("link", { name: label, exact: true });
    if (label === "email") await expect(link).toHaveAttribute("href", href);
    else await expectExternalLink(link, href);
  }
  await expectExternalLink(main.getByRole("paragraph").getByRole("link", { name: "Substack" }), socials.substack);

  await page.goto("/contact");
  await expect(main.getByRole("link", { name: `email ${site.email}` })).toHaveAttribute("href", socials.email);
  await expectExternalLink(main.getByRole("link", { name: /github/i }), socials.github);
  await expectExternalLink(main.getByRole("link", { name: /linkedin/i }), socials.linkedin);

  for (const { path, entries, level } of [
    { path: "/", entries: featuredProjects, level: 3 },
    { path: "/work", entries: projects, level: 2 },
  ]) {
    await page.goto(path);
    const cards = main.getByRole("article");
    await expect(cards).toHaveCount(entries.length);
    for (const [index, project] of entries.entries()) {
      const card = cards.nth(index);
      await expect(card.getByRole("heading", { level })).toHaveText(project.title);
      for (const { label, href } of project.links ?? []) {
        await expectExternalLink(card.getByRole("link", { name: label, exact: false }), href);
      }
    }
  }
});

test("keeps project summaries clear of the links column at the desktop breakpoint", async ({ page }) => {
  await page.setViewportSize({ width: 901, height: 900 });
  for (const path of ["/", "/work"]) {
    await page.goto(path);
    await expectNoOverflow(page);
    for (const card of await page.locator(".project").filter({ has: page.getByRole("list") }).all()) {
      const gap = await card.evaluate((element) => {
        const summary = element.querySelector(".summary")!;
        const links = element.querySelector("ul")!;
        const text = document.createRange();
        text.selectNodeContents(summary);
        return links.getBoundingClientRect().left - text.getBoundingClientRect().right;
      });
      expect(gap).toBeGreaterThanOrEqual(8);
    }
  }
});

test("keyboard skip link and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const skip = page.getByRole("link", { name: /skip to content/i });
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS("position", "absolute");
  await expect(skip).toHaveCSS("transition-duration", "0s");
  const bounds = await skip.boundingBox();
  expect(bounds?.width).toBeGreaterThan(50);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: /view my work/i })).toBeFocused();
});

test("metadata and legacy redirects", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain(`Sitemap: ${site.url}/sitemap.xml`);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  for (const { path } of pages.filter(({ status }) => status === 200)) {
    expect(xml).toContain(`<loc>${site.url}${path}</loc>`);
  }

  for (const [path, destination] of [
    ["/essays", socials.substack],
    ["/essays/legacy-entry", socials.substack],
    ["/work/legacy-project", "/work"],
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status()).toBe(308);
    expect(response.headers().location).toBe(destination);
  }
});
