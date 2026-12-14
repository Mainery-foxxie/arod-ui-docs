const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

function loadPlaywright() {
  try {
    return require("playwright");
  } catch {
    const cache = path.join(process.env.LOCALAPPDATA || "", "npm-cache", "_npx");
    if (fs.existsSync(cache)) {
      for (const entry of fs.readdirSync(cache)) {
        try {
          return require(path.join(cache, entry, "node_modules", "playwright"));
        } catch {}
      }
    }
    throw new Error("Browser checks require Playwright. Install it for development or set NODE_PATH.");
  }
}

function startServer(root) {
  const mime = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".svg": "image/svg+xml",
  };
  const server = http.createServer((request, response) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    } catch {
      response.writeHead(400).end("Bad request");
      return;
    }
    const file = path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!file.startsWith(path.resolve(root) + path.sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    fs.readFile(file, (error, data) => {
      if (error) {
        response.writeHead(404).end("Not found");
        return;
      }
      response.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
      response.end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => {
    resolve({ server, origin: `http://127.0.0.1:${server.address().port}` });
  }));
}

async function main() {
  const { chromium } = loadPlaywright();
  const intro = "Build Roblox menus in Luau";
  const introId = "Buat menu Roblox dengan Luau";
  const vercelConfig = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "vercel.json"), "utf8"));
  assert.equal(vercelConfig.outputDirectory, "public", "Vercel publishes the static site directory");
  assert.equal(fs.existsSync(path.join(__dirname, "..", vercelConfig.outputDirectory, "index.html")), true, "the Vercel output directory contains the site entry point");
  const roots = [
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ];
  const executablePath = roots.find(fs.existsSync);
  const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const { server, origin } = await startServer(path.join(__dirname, "..", "public"));
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const discordApi = "https://discord.com/api/v10/invites/A5fmd9nBbD?with_counts=true";
  const discordFixture = { guild: { id: "1525943679133552811" }, approximate_member_count: 1324, approximate_presence_count: 76 };
  let discordPayload = discordFixture;
  let discordHttpStatus = 200;
  let discordRequests = 0;
  await page.route(discordApi, (route) => {
    discordRequests += 1;
    return route.fulfill({ status: discordHttpStatus, json: discordPayload });
  });
  try {
    const plain = await browser.newPage({ javaScriptEnabled: false });
    await plain.goto(origin, { waitUntil: "domcontentloaded" });
    const initialArticle = await plain.locator("#article").innerText();
    for (const topic of [/Roblox/, /Luau/, /themes/i, /folders/i, /global search/i, /file APIs/i]) {
      assert.match(initialArticle, topic, "the introduction explains the library before scripts run");
    }
    assert.doesNotMatch(initialArticle, /loading the docs/i);
    await plain.close();
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: intro }).waitFor();

    const mainCount = await page.getByRole("main").count();
    assert.equal(mainCount, 1, "the page has one main landmark");
    assert.ok(await page.getByRole("navigation", { name: "Documentation", exact: true }).isVisible());
    assert.equal(await page.locator(".nav-link[aria-current='page']").evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].every((width) => parseFloat(width) >= 1);
    }), true, "the current navigation item uses a full outline rather than a side tab");

    const community = page.locator(".community-section");
    assert.equal(await community.isVisible(), false, "ordinary articles do not show the Discord panel");
    assert.equal(discordRequests, 0, "ordinary articles do not request Discord member counts");
    await page.locator('[data-page-link="discord-support"]').click();
    await page.getByRole("heading", { name: "Discord support", exact: true }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Join our Discord", exact: true }).count(), 1, "readers can join the bug-report community");
    assert.equal(await community.locator(".community-join").getAttribute("href"), "https://discord.gg/A5fmd9nBbD", "the community action opens the supplied invite");
    await page.waitForFunction(() => document.querySelector('[data-discord-count="members"]')?.textContent === "1,324");
    assert.ok(parseFloat(await community.locator(".community-counts-note").evaluate((node) => getComputedStyle(node).fontSize)) >= 14, "the member-count status text remains readable");
    assert.equal(await community.locator('[data-discord-count="online"]').innerText(), "76", "public presence counts are displayed");
    assert.equal(await community.locator('[data-discord-count="offline"]').innerText(), "1,248", "offline members exclude the online count");
    assert.equal(await community.locator(".community-icon").evaluate((image) => image.complete && image.naturalWidth > 0), true, "the verified server icon loads from the site");
    await page.locator('[data-page-link="getting-started"]').click();
    await page.getByRole("heading", { name: intro, exact: true }).waitFor();
    assert.equal(await community.isVisible(), false, "leaving support removes the Discord panel from the article");

    const languageButton = page.locator(".language-toggle");
    assert.equal(await languageButton.count(), 1, "readers can switch the documentation language");
    const originalCode = await page.locator(".language-luau").first().textContent();
    assert.equal(await page.locator(".code-line-numbers").count(), 1, "the loader snippet has its own line-number gutter");
    assert.equal(await page.locator(".code-line-numbers").first().textContent(), "1", "single-line snippets start at line one");
    await languageButton.click();
    assert.equal(await page.locator("html").getAttribute("lang"), "id", "Indonesian sets the document language");
    assert.equal(await page.locator("main h1").innerText(), introId, "the introduction is translated");
    assert.match(await page.locator(".page-description").innerText(), /pencarian global/, "article prose is translated");
    assert.equal(await page.locator('[data-page-link="getting-started"]').innerText(), "Mulai di sini", "the sidebar keeps its short label");
    assert.equal(await page.locator('[data-page-link="windows"]').innerText(), "Jendela", "navigation is translated");
    assert.equal(await page.locator(".language-luau").first().textContent(), originalCode, "language changes preserve Luau exactly");
    await page.locator('[data-page-link="discord-support"]').click();
    await page.getByRole("heading", { name: "Bantuan Discord", exact: true }).waitFor();
    assert.equal(await community.locator("h2").innerText(), "Butuh bantuan atau menemukan bug?", "the Discord help section is translated");
    assert.equal(await community.locator('[data-discord-count="members"]').innerText(), "1.324", "Discord counts follow Indonesian number formatting");
    assert.equal(await community.getByRole("button", { name: "Salin undangan", exact: true }).count(), 1, "invite copying is named in the selected language");
    assert.equal(discordRequests, 1, "returning to support reuses counts for this visit");
    await page.locator('[data-page-link="getting-started"]').click();
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("lang"), "id", "the language survives reload");
    await page.locator('[data-page-link="sliders"]').click();
    assert.match(await page.locator(".reference-table").innerText(), /Batas bawah/, "reference descriptions are translated");
    await languageButton.click();
    await page.goto(origin, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("main h1").innerText(), intro, "readers can return to English");

    const landingHero = page.locator(".landing-hero");
    assert.equal(await landingHero.count(), 1, "the landing page has one dedicated hero");
    assert.equal(await page.locator(".landing-hero#overview").count(), 1, "the overview anchor remains stable on the landing hero");
    assert.equal(await landingHero.locator("h1").innerText(), intro, "the landing hero keeps the page heading");
    assert.equal(await landingHero.locator(".demo-preview").count(), 1, "the landing hero reuses the interactive product preview");
    const desktopHero = await landingHero.evaluate((hero) => {
      const copy = hero.querySelector(".landing-copy").getBoundingClientRect();
      const preview = hero.querySelector(".demo-preview").getBoundingClientRect();
      return { sideBySide: copy.left < preview.left && copy.right <= preview.left + 1, textAlign: getComputedStyle(hero.querySelector(".landing-copy")).textAlign };
    });
    assert.deepEqual(desktopHero, { sideBySide: true, textAlign: "start" }, "the desktop landing hero is left-aligned beside the product");
    const preview = landingHero.locator(".demo-window");
    const pose = (panel = preview) => panel.evaluate(async (node) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.allSettled(node.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(node).transform;
    });
    const resting = await pose();
    assert.notEqual(resting, "none", "the wide motion-enabled desktop preview carries the raised perspective");
    await preview.locator(".demo-section-title").first().hover();
    assert.notEqual(await pose(), resting, "pointing at the panel changes its 3D angle");
    await page.mouse.move(0, 0);
    assert.equal(await pose(), resting, "the preview settles back after the pointer leaves");

    const grip = preview.getByRole("button", { name: /Tilt preview/ });
    await grip.hover();
    const initialAngle = await pose();
    const gripBox = await grip.boundingBox();
    await page.mouse.down();
    await page.mouse.move(gripBox.x + gripBox.width + 100, gripBox.y + 65, { steps: 5 });
    assert.notEqual(await pose(), initialAngle, "dragging past the title keeps turning the preview");
    await page.mouse.up();
    assert.equal(await pose(), resting, "releasing the title resets the angle");
    await page.keyboard.down("ArrowRight");
    assert.notEqual(await pose(), resting, "the focused title accepts arrow keys");
    await page.keyboard.up("ArrowRight");
    assert.equal(await pose(), resting, "releasing the key restores the resting angle");
    const shortcutsAvailable = await grip.evaluate((node) => ["altKey", "ctrlKey", "metaKey", "shiftKey"].every((modifier) =>
      node.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", [modifier]: true, bubbles: true, cancelable: true }))));
    assert.ok(shortcutsAvailable, "the title leaves modified arrow shortcuts to the browser");
    assert.equal(await pose(), resting, "modified arrows do not tilt the window");

    const speed = preview.locator("#demo-speed");
    await speed.hover();
    await page.mouse.down();
    const grabbed = await preview.evaluate((node) => getComputedStyle(node).transform);
    assert.equal(await pose(), grabbed, "grabbing the slider mid-turn freezes the current angle");
    await page.mouse.up();
    await grip.focus();
    await speed.hover();
    const trackAngle = await pose();
    const track = await speed.boundingBox();
    await page.mouse.down();
    await page.mouse.move(track.x + track.width - 4, track.y + track.height / 2, { steps: 6 });
    assert.equal(await pose(), trackAngle, "the track stays still while adjusting speed");
    await page.mouse.up();
    const speedInput = preview.locator("[data-demo-speed]");
    assert.equal(await speedInput.inputValue(), "100", "the speed field follows the thumb to the end");
    await speedInput.click();
    await page.keyboard.type("52");
    await page.keyboard.press("Enter");
    assert.equal(await speed.inputValue(), "52", "typing replaces the displayed speed and Enter moves the slider");
    assert.equal(await page.locator(".demo-status").innerText(), "Walk speed: 52.");
    await speedInput.fill("85");
    await speedInput.press("Escape");
    assert.equal(await speedInput.inputValue(), "52", "Escape cancels a speed edit");
    for (const [entry, expected] of [["", "52"], ["8", "16"], ["150", "100"]]) {
      await speedInput.fill(entry);
      await speedInput.press("Tab");
      assert.equal(await speed.inputValue(), expected, `leaving the speed field with '${entry}' keeps the slider in range`);
      assert.equal(await speedInput.inputValue(), expected, "the field shows the applied speed");
    }
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await preview.locator(".demo-section-title").first().hover();
    assert.equal(await pose(), "none", "pointer motion cannot re-enable tilt with reduced motion");
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: "no-preference" });

    const phone = await browser.newPage({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true });
    await phone.goto(origin, { waitUntil: "domcontentloaded" });
    await phone.evaluate(() => document.fonts.ready);
    // Scrolling must work in Android browsers without scroll-driven CSS animations.
    await phone.addStyleTag({ content: ".demo-stage { animation: none !important; }" });
    const touch = await phone.context().newCDPSession(phone);
    const phoneControls = phone.locator("#demo-controls");
    const phoneGrip = phone.getByRole("button", { name: /Tilt preview/ });
    assert.equal(await phoneGrip.evaluate((node) => getComputedStyle(node, "::after").content), "none", "the draggable title has no decorative grip dots");
    const swipeUp = async (target) => {
      const start = await target.evaluate(async (node) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const rect = node.getBoundingClientRect();
        return { x: rect.left + rect.width / 2, y: rect.top + 18, page: scrollY, list: document.querySelector("#demo-controls").scrollTop };
      });
      for (const dy of [0, 30, 65, 105]) {
        await touch.send("Input.dispatchTouchEvent", { type: dy ? "touchMove" : "touchStart", touchPoints: [{ x: start.x, y: start.y - dy }] });
      }
      await phone.waitForFunction(({ page, list }) => scrollY !== page || document.querySelector("#demo-controls").scrollTop !== list || document.querySelector('[data-tilt="drag"]'), start, { timeout: 2000 });
      await touch.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
      return phoneControls.evaluate((node, before) => ({ page: scrollY > before.page, list: node.scrollTop > before.list }), start);
    };
    for (const target of [phoneGrip, phoneControls]) {
      await target.evaluate((node) => scrollBy(0, node.getBoundingClientRect().top - innerHeight + 48));
      assert.deepEqual(await swipeUp(target), { page: true, list: false }, `a swipe on the exposed ${target === phoneGrip ? "title" : "controls"} brings the preview into view`);
    }
    await phoneControls.evaluate((node) => node.scrollIntoView({ block: "center" }));
    assert.deepEqual(await swipeUp(phoneControls), { page: false, list: true }, "a swipe inside the visible preview scrolls its controls");
    await phoneControls.evaluate((node) => { node.scrollTop = 0; });
    assert.ok((await phoneGrip.boundingBox()).height >= 44, "the title has a finger-sized tilt target");
    const titlebar = phone.locator(".demo-titlebar");
    const [toggleBox, closeBox] = await titlebar.locator(".demo-title-action").evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().toJSON()));
    assert.equal((await titlebar.boundingBox()).height, 36, "touch targets do not enlarge the original title bar");
    assert.deepEqual([toggleBox.width, toggleBox.height, closeBox.width, closeBox.height, closeBox.left - toggleBox.right],
      [24, 24, 24, 24, 4], "the compact title buttons keep their original spacing");
    const split = (toggleBox.right + closeBox.left) / 2;
    const middle = toggleBox.top + toggleBox.height / 2;
    await phone.touchscreen.tap(split - 1, middle);
    assert.equal(await titlebar.locator("[aria-expanded=false] use").getAttribute("href"), "#icon-plus", "a tap just left of the gap center collapses the window");
    await phone.touchscreen.tap(split - 43, middle - 21);
    assert.equal(await titlebar.locator("[aria-expanded=true] use").getAttribute("href"), "#icon-minus", "the enlarged touch area reopens the window");
    await phone.touchscreen.tap(split + 1, middle);
    assert.ok(await titlebar.isHidden(), "a tap just right of the gap center closes the window");
    await phone.locator(".demo-reopen").tap();
    const phoneSpeed = phone.locator("#demo-speed");
    await phoneSpeed.focus();
    await phoneSpeed.evaluate((slider) => {
      const list = slider.closest(".demo-content");
      const rect = slider.getBoundingClientRect();
      // Leave the focused track partly behind the title after a touch interaction.
      list.scrollTop += rect.top + rect.height / 2 - list.getBoundingClientRect().top + 2;
    });
    for (const viewport of [{ width: 780, height: 360 }, { width: 360, height: 780 }]) {
      await phone.setViewportSize(viewport);
      assert.ok(await phoneSpeed.evaluate(async (node) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const rect = node.getBoundingClientRect();
        return node === document.activeElement && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) === node;
      }), `the focused slider stays reachable after rotation to ${viewport.width}px`);
    }
    const scrolledPastSpeed = await phoneControls.evaluate((list) => {
      list.scrollTop = list.clientHeight;
      return list.scrollTop;
    });
    await phone.setViewportSize({ width: 780, height: 360 });
    assert.equal(await phoneControls.evaluate(async (list) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return list.scrollTop;
    }), scrolledPastSpeed, "rotation preserves the reading position after scrolling past a touch-focused control");
    await phoneControls.evaluate((list) => { list.scrollTop = 0; });
    await phone.evaluate(() => { document.documentElement.style.fontSize = "200%"; return document.fonts.ready; });
    assert.ok(await phoneGrip.evaluate((node) => {
      node.scrollIntoView({ block: "center" });
      const rect = node.getBoundingClientRect();
      return document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)?.closest("button") === node;
    }), "the site header does not intercept the preview title in landscape with enlarged text");
    await phone.setViewportSize({ width: 320, height: 568 });
    await phoneControls.evaluate((node) => scrollBy(0, node.getBoundingClientRect().top - innerHeight + 48));
    assert.deepEqual(await swipeUp(phoneControls), { page: true, list: false }, "a wrapped title does not trap a swipe on the first row at 200% text");
    await phone.setViewportSize({ width: 320, height: 900 });
    await phoneGrip.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const handle = await phoneGrip.boundingBox();
    const finger = { x: handle.x + handle.width / 2, y: handle.y + handle.height / 2 };
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [finger] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: finger.x + 115, y: finger.y - 115 }] });
    assert.notEqual(await pose(phone.locator(".demo-window")), "none", "a touch drag turns the preview");
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 320, "a full tilt at 200% text keeps the page within the screen");
    await touch.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await phone.waitForFunction(() => getComputedStyle(document.querySelector(".demo-window")).transform === "none");
    await phone.locator("#demo-sprint").tap();
    assert.equal(await phone.locator("#demo-sprint").isChecked(), true, "a cancelled tilt leaves touch controls usable");
    await phoneSpeed.fill("67");
    await phoneSpeed.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const range = await phoneSpeed.boundingBox();
    const point = (fraction) => ({ x: range.x + range.width * fraction, y: range.y + range.height / 2 });
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [point(0.6)] });
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point(0.15)] });
    const duringDrag = await phone.locator(".demo-status").innerText();
    await touch.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    const currentSpeed = await phoneSpeed.inputValue();
    assert.notEqual(currentSpeed, "67", "the touch gesture changes the speed before cancellation");
    assert.equal(await phone.locator("[data-demo-speed]").inputValue(), currentSpeed, "the speed field follows the cancelled drag");
    assert.equal(await phone.locator(".demo-status").innerText(), `Walk speed: ${currentSpeed}.`, "cancelling a drag reports the current speed");
    assert.doesNotMatch(duringDrag, /67/, "the previous speed clears as the thumb moves");
    for (const lang of ["en", "id"]) {
      if (lang === "id") await phone.locator(".language-toggle").tap();
      const overlaps = await phone.locator(".demo-title, .demo-control-label, .demo-select-heading").evaluateAll((labels) =>
        labels.filter((label) => label.scrollWidth > label.clientWidth + 1).map((label) => label.textContent));
      assert.deepEqual(overlaps, [], `${lang} labels fit beside or above controls at 200% text`);
    }
    const phoneTools = phone.locator(".demo-tools");
    await phoneControls.evaluate((node) => scrollBy(0, node.getBoundingClientRect().top - innerHeight + 48));
    assert.deepEqual(await swipeUp(phoneControls), { page: true, list: false }, "switching language keeps the first swipe on the page");
    await phoneControls.evaluate((node) => node.scrollIntoView({ block: "center" }));
    const phoneNumber = phone.getByRole("spinbutton", { name: /kecepatan berjalan/i });
    await phoneNumber.tap();
    await phone.keyboard.type("73");
    await phone.locator(".demo-section-title").first().tap();
    assert.equal(await phoneSpeed.inputValue(), "73", "tapping outside applies a typed speed on mobile");
    assert.equal(await phone.locator(".demo-status").innerText(), "Kecepatan berjalan: 73.");
    await phoneTools.locator("summary").tap();
    await phoneTools.getByText("Lentera", { exact: true }).tap();
    await phoneTools.getByText("Peta", { exact: true }).tap();
    assert.match(await phoneTools.locator("summary").innerText(), /Lentera, Peta/, "two taps select two tools in order in Indonesian");
    assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth), 320, "expanded tools fit on a narrow phone at 200% text");
    await phone.locator(".demo-folder > summary").tap();
    await phone.getByText("Kontrol tambahan", { exact: true }).tap();
    assert.equal(await phone.getByRole("switch", { name: "Kontrol tambahan", checked: true }).count(), 1, "tapping the Indonesian folder label turns its switch on");
    await phone.locator("#demo-config-name").fill("mn");
    await phone.locator("[data-demo-create]").tap();
    const phoneConfigs = phone.locator(".demo-config-list");
    await phoneConfigs.locator("summary").tap();
    await phoneConfigs.getByRole("button", { name: "mn", exact: true }).waitFor();
    assert.equal(await phoneConfigs.getByRole("button").count(), 3, "a saved row has separate pick, rename and delete buttons");
    assert.ok(await phoneConfigs.locator("fieldset").evaluate((list) => list.scrollWidth <= list.clientWidth &&
      [...list.querySelectorAll("button")].every((button) => button.offsetHeight >= 44 && button.offsetWidth >= 44)), "the actions fit at 200% and remain tappable");
    await phoneConfigs.getByRole("button", { name: "Ganti nama mn" }).tap();
    await phoneConfigs.getByRole("textbox").fill("Malam");
    await phoneConfigs.getByRole("button", { name: "Simpan nama" }).tap();
    assert.match(await phoneConfigs.locator("summary").innerText(), /Malam/, "tapping the check saves the new name");
    await phoneConfigs.getByRole("button", { name: "Hapus Malam" }).tap();
    await phoneConfigs.getByText("Hapus?", { exact: true }).tap();
    assert.ok(await phoneConfigs.getByText(/Belum ada konfigurasi\./).isVisible(), "confirming the last deletion restores the empty list");
    await phone.close();

    await page.setViewportSize({ width: 360, height: 800 });
    const mobileHero = await landingHero.evaluate((hero) => {
      const copy = hero.querySelector(".landing-copy").getBoundingClientRect();
      const preview = hero.querySelector(".demo-preview").getBoundingClientRect();
      return { stacked: preview.top >= copy.bottom - 1, overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    assert.deepEqual(mobileHero, { stacked: true, overflow: false }, "the landing hero stacks cleanly on mobile");
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%"));
    for (const width of [753, 768, 800, 900]) {
      await page.setViewportSize({ width, height: 1000 });
      const enlarged = await landingHero.evaluate((hero) => {
        const copy = hero.querySelector(".landing-copy").getBoundingClientRect();
        const preview = hero.querySelector(".demo-preview").getBoundingClientRect();
        const controls = hero.querySelector(".demo-content");
        return {
          pageFits: document.documentElement.scrollWidth <= innerWidth,
          stacked: preview.top >= copy.bottom - 1,
          controlsFit: controls.scrollWidth <= controls.clientWidth + 1,
        };
      });
      assert.deepEqual(enlarged, { pageFits: true, stacked: true, controlsFit: true }, `tablet hero fits at ${width}px with 200% text`);
    }
    await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${origin}#windows`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator(".landing-hero").count(), 0, "non-landing pages do not receive the landing hero");
    await page.goto(origin, { waitUntil: "domcontentloaded" });

    const faviconLinks = await page.locator('link[rel="icon"]').evaluateAll((links) => links.map((link) => ({ href: link.getAttribute("href"), type: link.getAttribute("type") })));
    assert.ok(faviconLinks.some((link) => link.href === "./favicon.svg" && link.type === "image/svg+xml"), "the SVG favicon remains available");
    assert.ok(faviconLinks.some((link) => link.href === "./favicon.png" && link.type === "image/png"), "a raster favicon fallback is declared");
    const faviconImages = await page.evaluate((links) => Promise.all(links.map((href) => new Promise((resolve) => { const image = new Image(); image.onload = () => resolve({ href, width: image.naturalWidth, height: image.naturalHeight }); image.onerror = () => resolve({ href, width: 0, height: 0 }); image.src = href; }))), faviconLinks.map((link) => link.href));
    assert.ok(faviconImages.some((image) => image.href.endsWith("/favicon.png") && image.width > 0 && image.height > 0), "the raster favicon loads");
    assert.equal(await page.locator('meta[property="og:title"]').getAttribute("content"), `${intro} | arod UI`, "the share title identifies the library and language");
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), "https://arod-ui-docslol.vercel.app/", "Open Graph URL is canonical");
    assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute("content"), "summary_large_image", "Twitter uses the large share card");
    const shareImageUrl = new URL(await page.locator('meta[property="og:image"]').getAttribute("content"));
    assert.equal(shareImageUrl.origin, "https://arod-ui-docslol.vercel.app", "the share image is hosted on production");
    assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute("content"), shareImageUrl.href, "Open Graph and Twitter use the same share image");
    const ogImage = await page.evaluate((src) => new Promise((resolve) => { const image = new Image(); image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight }); image.onerror = () => resolve({ width: 0, height: 0 }); image.src = src; }), `${shareImageUrl.pathname}${shareImageUrl.search}`);
    assert.deepEqual(ogImage, { width: 1200, height: 630 }, "the Open Graph image has share-card dimensions");

    for (const stored of ["unknown", "{broken"]) {
      await page.evaluate((value) => localStorage.setItem("arod-ui-language", value), stored);
      await page.reload({ waitUntil: "domcontentloaded" });
      assert.equal(await page.locator("html").getAttribute("lang"), "en", "invalid language storage falls back to English");
    }
    await page.evaluate(() => localStorage.removeItem("arod-ui-language"));

    assert.equal(await page.locator("html").getAttribute("data-theme"), "midnight", "Midnight is the initial docs theme");
    assert.equal(await page.locator(".brand-logo").evaluate((node) => node.complete && node.naturalWidth === 223), true, "the supplied SVG loads as the site logo");
    const themeButton = page.locator(".theme-toggle");
    await themeButton.click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "sakura", "the theme control selects Sakura");
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme), "light", "native controls follow the selected theme");
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("data-theme"), "sakura", "a saved Sakura choice overrides the Midnight default");
    await themeButton.click();
    await page.evaluate(() => localStorage.setItem("arod-ui-theme", "unknown"));
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("data-theme"), "midnight", "invalid theme storage recovers to Midnight");
    await page.evaluate(() => localStorage.removeItem("arod-ui-theme"));

    const notice = page.locator(".storage-notice");
    assert.equal(await notice.isVisible(), true, "the preference notice is available without blocking the docs");
    await page.locator('.article-footer a[href="#cookie-policy"]').click();
    await page.getByRole("heading", { name: "Cookie policy", exact: true }).waitFor();
    assert.match(await page.locator("#article").innerText(), /Google Fonts/);
    assert.match(await page.locator("#article").innerText(), /localStorage/);
    await languageButton.click();
    assert.equal(await page.locator("main h1").innerText(), "Kebijakan cookie", "the policy is translated");
    await languageButton.click();
    await page.locator(".notice-dismiss").click();
    assert.equal(await notice.isVisible(), false, "the notice can be dismissed");
    await page.reload({ waitUntil: "domcontentloaded" });
    assert.equal(await notice.isVisible(), false, "notice dismissal survives reload");
    assert.equal(await page.evaluate(() => document.cookie), "", "the app sets no cookies");
    await page.goto(origin, { waitUntil: "domcontentloaded" });

    const showcase = page.locator(".demo-window");
    assert.equal(await showcase.count(), 1, "the introduction has a single complete showcase window");
    const allSwitches = showcase.locator(".demo-switch");
    assert.equal(await allSwitches.count(), 3, "Sprint, Extra controls and Auto load share the switch control");
    assert.deepEqual(await allSwitches.evaluateAll((nodes) => nodes.map((node) => [node.type, node.offsetWidth, node.offsetHeight])), Array(3).fill(["checkbox", 32, 18]), "all switches use the same native pill geometry");
    assert.equal(await showcase.locator(".demo-section-title").first().evaluate((node) => {
      const style = getComputedStyle(node);
      return [style.borderTopWidth, style.borderRightWidth, style.borderBottomWidth, style.borderLeftWidth].every((width) => parseFloat(width) >= 1);
    }), true, "showcase section headings use full outlines rather than side tabs");
    for (const group of ["Player", "Inputs", "Advanced", "Configs", "Theme"]) {
      assert.match(await showcase.innerText(), new RegExp(group, "i"), `the showcase includes ${group}`);
    }
    const previewGeometry = await showcase.evaluate((node) => ({ width: node.offsetWidth, height: node.offsetHeight, scrollable: node.querySelector(".demo-content").scrollHeight > node.querySelector(".demo-content").clientHeight }));
    assert.ok(Math.abs(previewGeometry.width - 200) <= 2 && Math.abs(previewGeometry.height - 380) <= 2, "the preview follows the live 200 by 380 window instead of a wide form");
    assert.equal(previewGeometry.scrollable, true, "the controls scroll inside the compact window");
    assert.equal(await showcase.locator(".demo-title").innerText(), "AROD UI", "the title matches the live window");
    assert.equal(await showcase.locator(".demo-title-mark use").getAttribute("href"), "#icon-shield", "the preview uses the library's shield icon");
    assert.equal(await showcase.locator("[data-demo-toggle]").isChecked(), false, "Sprint begins off as in the supplied script");
    assert.equal(await showcase.locator("#demo-speed").inputValue(), "16", "speed begins at the script's registered default");
    const team = showcase.locator(".demo-team");
    const tools = showcase.locator(".demo-tools");
    const theme = showcase.locator(".demo-theme");
    const configPicker = showcase.locator(".demo-config-list");
    assert.equal(await team.locator(".demo-arrow").evaluate((node) => getComputedStyle(node).rotate), "90deg", "a closed dropdown uses its drawn chevron");
    const choose = async (picker, name) => {
      await picker.locator("summary").click();
      await picker.getByRole("button", { name, exact: true }).click();
      assert.equal(await picker.evaluate((el) => el.open), false, `${name} closes its picker`);
    };
    assert.match(await team.locator("summary").innerText(), /Select\.\.\./, "Team starts with no preselected option");
    assert.equal(await tools.evaluate((el) => el.open), false, "Tools starts compact");
    const beforeOpen = await tools.evaluate((el) => el.offsetTop);
    await team.locator("summary").press("Enter");
    await team.evaluate((el) => Promise.allSettled(el.getAnimations({ subtree: true }).map((a) => a.finished)));
    assert.deepEqual(await team.getByRole("button").allTextContents(), ["Rose", "Mint", "Sky"], "Team shows the original choices in the window");
    assert.equal(await team.locator(".demo-arrow").evaluate((node) => getComputedStyle(node).rotate), "270deg", "an open dropdown reverses its chevron");
    assert.ok(await tools.evaluate((el) => el.offsetTop) >= beforeOpen + 88, "the open Team list pushes Tools down inside the preview");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    assert.match(await team.locator("summary").innerText(), /Rose/, "keyboard selection updates the Team header");
    assert.equal(await team.locator("summary").evaluate((el) => el === document.activeElement && !el.parentElement.open), true, "a single pick restores focus to its closed header");
    await team.locator(".demo-arrow").evaluate((node) => Promise.allSettled(node.getAnimations().map((animation) => animation.finished)));
    assert.equal(await team.locator(".demo-arrow").evaluate((node) => getComputedStyle(node).rotate), "90deg", "a selected dropdown returns to its closed chevron");
    await page.keyboard.press("Tab");
    assert.equal(await tools.locator("summary").evaluate((el) => el === document.activeElement), true, "Tab skips options while Team is closing");
    assert.match(await configPicker.locator("summary").innerText(), /no configs yet/i, "the config manager starts empty");
    assert.equal(await showcase.locator(".demo-config-list > summary").count(), 1, "the empty Configs picker can expand like the live reference");
    await showcase.locator(".demo-config-list > summary").press("Enter");
    await showcase.locator(".demo-config-empty").waitFor({ state: "visible" });
    assert.match(await showcase.locator(".demo-config-empty").innerText(), /no configs yet.*name one above.*create/is, "opening an empty Configs picker explains how to create one");
    assert.equal(await showcase.locator(".demo-config-empty").isVisible(), true, "the empty Configs guidance is visible inside the expanded picker");
    await showcase.locator(".demo-config-list > summary").press("Enter");
    await showcase.locator(".demo-config-empty").waitFor({ state: "hidden" });
    await showcase.locator("[data-demo-load]").click();
    assert.match(await page.locator("[data-demo-status]").innerText(), /pick a config/i, "loading an empty config list gives a useful message");
    await showcase.locator("[data-demo-save]").click();
    assert.match(await page.locator("[data-demo-status]").innerText(), /pick a config/i, "saving an empty config list does not create an unnamed config");
    await showcase.locator("#demo-search").fill("configs");
    await showcase.locator(".demo-search-results button").first().click();
    assert.equal(await showcase.locator(".demo-config-list > summary").evaluate((node) => node === document.activeElement), true, "searching an empty config list focuses its expandable summary");
    await showcase.getByRole("button", { name: "Clear control search", exact: true }).click();
    assert.equal(await showcase.locator(".demo-search").evaluate((node) => {
      const input = node.querySelector("input");
      const textStart = input.getBoundingClientRect().left + parseFloat(getComputedStyle(input).paddingInlineStart);
      return textStart > node.querySelector(":scope > .demo-icon").getBoundingClientRect().right;
    }), true, "inline search text leaves room for its search icon");
    assert.deepEqual(await showcase.evaluate((node) => {
      const label = document.createRange();
      label.selectNodeContents(node.querySelector('label[for="demo-name"]').lastChild);
      const input = node.querySelector("#demo-name").getBoundingClientRect();
      return { selectedTools: node.querySelectorAll("#demo-tools :checked").length, nameOverlaps: label.getBoundingClientRect().right > input.left };
    }), { selectedTools: 0, nameOverlaps: false }, "the compact preview keeps the name label readable and starts Tools empty");
    const showcaseBackground = await showcase.evaluate((node) => getComputedStyle(node).backgroundColor);
    await themeButton.click();
    await choose(theme, "Sakura");
    assert.equal(await showcase.evaluate((node) => getComputedStyle(node).backgroundColor), "rgb(255, 246, 250)", "Sakura changes the entire preview base to the real registered palette");
    assert.deepEqual(await showcase.locator(".demo-control").first().evaluate((node) => ({ surface: getComputedStyle(node).backgroundColor, text: getComputedStyle(node).color })), { surface: "rgb(255, 250, 252)", text: "rgb(69, 31, 49)" }, "Sakura recolors the control cards and text together");
    await team.locator("summary").press("Enter");
    await tools.locator("summary").press("Enter");
    await page.mouse.move(0, 0);
    assert.deepEqual(await showcase.locator(".demo-dropdown[open]").evaluateAll((groups) => groups.map((group) => {
      const header = group.querySelector("summary");
      const list = group.querySelector("fieldset");
      return [header.offsetHeight, list.offsetHeight, getComputedStyle(header).backgroundColor, getComputedStyle(list).backgroundColor];
    })), Array(2).fill([44, 88, "rgb(255, 250, 252)", "rgb(250, 230, 239)"]), "Team and Tools can stay open together with distinct Sakura headers and lists");
    await tools.locator("summary").press("Enter");
    await team.locator("summary").press("Enter");
    const contrastProblems = [];
    for (const preset of ["Crimson", "Ocean", "Emerald", "Violet", "Sunset", "Rose", "Colorful", "Rainbow", "Sakura"]) {
      await choose(theme, preset);
      assert.equal(await showcase.getAttribute("data-preview-theme"), preset, "the Theme choice applies to the preview");
      await showcase.getByRole("button", { name: "Close preview", exact: true }).hover();
      const ratios = await showcase.evaluate((node) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        function luminance(color) {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
            .map((value) => value / 255)
            .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
            .reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0);
        }
        function ratio(foreground, background) {
          const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
          return (lighter + 0.05) / (darker + 0.05);
        }
        const result = {};
        for (const [name, selector] of [["section", ".demo-section-title"], ["speed", ".demo-slider-value"], ["folder", ".demo-config-folder > summary"], ["counter", ".demo-badge"]]) {
          const style = getComputedStyle(node.querySelector(selector));
          result[name] = ratio(style.color, style.backgroundColor);
        }
        const close = node.querySelector('button[aria-label="Close preview"]');
        result.hoverIcon = ratio(getComputedStyle(close.querySelector("svg")).color, getComputedStyle(close).backgroundColor);
        for (const [name, selector] of [["sprint", "#demo-sprint"], ["extra", "#demo-extra"], ["autoload", "#demo-autoload"]]) {
          const control = node.querySelector(selector);
          const transition = control.style.transition;
          control.style.transition = "none";
          control.checked = true;
          const style = getComputedStyle(control);
          const knobColor = style.backgroundImage.match(/(?:rgba?\([^)]*\)|color\([^)]*\)|#[\da-f]{3,8})/i)[0];
          result[name] = ratio(knobColor, style.backgroundColor);
          control.checked = false;
          control.style.transition = transition;
        }
        return result;
      });
      for (const [name, ratio] of Object.entries(ratios)) {
        if (ratio < (["hoverIcon", "sprint", "extra", "autoload"].includes(name) ? 3 : 4.5)) contrastProblems.push(`${preset} ${name}: ${ratio.toFixed(2)}:1`);
      }
    }
    assert.deepEqual(contrastProblems, [], "every preview palette keeps small accent text and hovered title icons readable");
    await showcase.locator(".demo-content").evaluate((node) => { node.scrollTop = 0; });
    await page.mouse.move(0, 0);
    await showcase.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-preview-sakura.png"), animations: "disabled" });
    await choose(theme, "Rose");
    await showcase.locator(".demo-content").evaluate((node) => { node.scrollTop = 0; });
    assert.equal(await showcase.evaluate((node) => getComputedStyle(node).backgroundColor), showcaseBackground, "the product preview retains its dark palette across docs themes");
    await themeButton.click();
    await showcase.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-preview-rose.png"), animations: "disabled" });

    const navigationProblems = [];
    await page.goto(`${origin}#themes`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Themes", exact: true }).waitFor();
    await page.locator(".skip-link").focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement === document.querySelector("main h1") || document.querySelector("main h1")?.textContent !== "Themes");
    if (await page.locator("main h1").innerText() !== "Themes") navigationProblems.push("skip link replaces the article");
    if (await page.evaluate(() => location.hash) !== "#themes") navigationProblems.push("skip link changes the article route");
    await page.goto(`${origin}#themes`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Themes", exact: true }).waitFor();
    await page.locator(".back-to-top").click();
    await page.waitForFunction(() => document.activeElement === document.querySelector("main h1") || document.querySelector("main h1")?.textContent !== "Themes");
    if (await page.locator("main h1").innerText() !== "Themes") navigationProblems.push("back-to-top replaces the article");
    await page.goto(`${origin}#full-example`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Full example", exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const previousScroll = await page.evaluate(() => {
      window.scrollTo({ top: 475, behavior: "instant" });
      return window.scrollY;
    });
    await page.locator('[data-page-link="themes"]').click();
    await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Themes");
    if (await page.locator("main h1").evaluate((node) => node.getBoundingClientRect().top < document.querySelector(".topbar").getBoundingClientRect().bottom)) navigationProblems.push("page navigation keeps its heading offscreen");
    if (!await page.locator("main h1").evaluate((node) => node === document.activeElement)) navigationProblems.push("page navigation does not focus its heading");
    await page.goBack();
    await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Full example");
    await page.waitForFunction((expected) => Math.abs(window.scrollY - expected) < 2, previousScroll, { timeout: 3000 }).catch(async () => {
      navigationProblems.push(`browser Back restores scroll to ${await page.evaluate(() => window.scrollY)} instead of ${previousScroll}`);
    });
    await page.goForward();
    await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Themes");
    await page.setViewportSize({ width: 360, height: 800 });
    await page.waitForFunction(() => document.querySelector("#documentation-navigation").hasAttribute("popover"));
    if (await page.locator(".menu-button").getAttribute("aria-expanded") !== "false") navigationProblems.push("desktop-to-mobile resize leaves the closed menu expanded");
    assert.deepEqual(navigationProblems, [], "navigation preserves the article and presents its destination correctly");
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.locator('[data-section-link="sakura-theme"]').click();
    await page.waitForFunction(() => document.activeElement === document.querySelector("#sakura-theme h2"));
    assert.equal(await page.evaluate(() => location.hash), "#themes/sakura-theme", "section navigation retains its explicit route");
    await page.goto(`${origin}#themes/missing`, { waitUntil: "domcontentloaded" });
    assert.match(await page.locator('#article > .note[role="status"]').innerText(), /Showing Themes/, "missing-section feedback names the article that is actually shown");

    const reviewProblems = [];
    await page.goto(`${origin}#full-example/complete-script`, { waitUntil: "domcontentloaded" });
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Full example", exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    const sectionScroll = await page.evaluate(() => {
      window.scrollTo({ top: 600, behavior: "instant" });
      return window.scrollY;
    });
    await page.locator('[data-page-link="themes"]').click();
    await page.getByRole("heading", { name: "Themes", exact: true }).waitFor();
    await page.goBack();
    await page.getByRole("heading", { name: "Full example", exact: true }).waitFor();
    await page.waitForFunction((expected) => Math.abs(scrollY - expected) < 2, sectionScroll, { timeout: 1500 }).catch(async () => reviewProblems.push(`Back restores a section route to ${await page.evaluate(() => scrollY)} instead of ${sectionScroll}`));

    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%"));
    for (const [language, title] of [["en", "Themes"], ["id", "Tema"]]) {
      if (await page.locator("html").getAttribute("lang") !== language) await languageButton.click();
      await page.locator(".menu-button").click();
      await page.locator('[data-page-link="full-example"]').click();
      await page.locator(".menu-button").click();
      await page.locator('[data-page-link="themes"]').click();
      await page.getByRole("heading", { name: title, exact: true }).waitFor();
      if (!await page.locator("main h1").evaluate((heading) => heading === document.activeElement && heading.getBoundingClientRect().top >= document.querySelector(".topbar").getBoundingClientRect().bottom)) reviewProblems.push(`${language}: the enlarged sticky header covers the focused heading`);
    }
    await page.evaluate(() => {
      document.documentElement.style.removeProperty("font-size");
      Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("Clipboard denied"); } } });
    });
    await page.goto(`${origin}#discord-support`, { waitUntil: "domcontentloaded" });
    await community.waitFor({ state: "visible" });
    for (const language of ["en", "id"]) {
      if (await page.locator("html").getAttribute("lang") !== language) await languageButton.click();
      await community.locator(".community-copy").click();
      await page.waitForFunction(() => document.querySelector(".community-copy[data-failed]"));
      if (!await community.locator(".copy-feedback").evaluate((message) => {
        const bounds = message.getBoundingClientRect();
        return bounds.left >= 0 && bounds.right <= document.documentElement.clientWidth;
      })) reviewProblems.push(`${language}: the mobile invite recovery message is clipped`);
    }
    if (await page.locator("html").getAttribute("lang") !== "en") await languageButton.click();
    await page.setViewportSize({ width: 1440, height: 1000 });
    assert.deepEqual(reviewProblems, [], "reviewed history, enlarged-heading, and mobile recovery behavior");
    await page.goto(origin, { waitUntil: "domcontentloaded" });

    const links = page.locator("[data-page-link]");
    const count = await links.count();
    const codeByPage = new Map();
    assert.ok(count >= 12, `at least 12 API pages are available; found ${count}`);
    for (let index = 0; index < count; index += 1) {
      const title = await links.nth(index).getAttribute("data-page-link") === "getting-started" ? intro : await links.nth(index).innerText();
      await links.nth(index).click();
      await page.waitForFunction((expected) => document.querySelector("main h1")?.textContent === expected, title);
      assert.equal(await page.locator("main h1").innerText(), title, `navigation opens ${title}`);
      assert.equal(await community.isVisible(), await links.nth(index).getAttribute("data-page-link") === "discord-support", "only the support route displays Discord content");
      codeByPage.set(await links.nth(index).getAttribute("data-page-link"), await page.locator(".language-luau").allTextContents());
    }

    await languageButton.click();
    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index);
      const id = await link.getAttribute("data-page-link");
      const title = id === "getting-started" ? introId : await link.innerText();
      await link.click();
      await page.waitForFunction((expected) => document.querySelector("main h1")?.textContent === expected, title);
      assert.deepEqual(await page.locator(".language-luau").allTextContents(), codeByPage.get(id), `Indonesian leaves ${id} code unchanged`);
      assert.doesNotMatch(await page.locator("#article").innerText(), /\[object Object\]/, `${id} renders localized values as text`);
      assert.equal(await community.isVisible(), id === "discord-support", "support-only visibility also applies in Indonesian");
    }
    await languageButton.click();

    await page.goto(`${origin}#toggles/toggle-method`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("#toggle-method").count(), 1, "deep links render section targets");
    await page.goto(`${origin}#unknown-page/missing`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("main h1").innerText(), intro, "unknown routes recover to the introduction");
    await page.evaluate(() => { location.hash = "#%"; });
    await page.getByRole("heading", { name: intro }).waitFor();

    await page.goto(`${origin}#discord-support`, { waitUntil: "domcontentloaded" });
    for (const response of [
      { payload: { ...discordFixture, guild: { id: "another-server" } }, status: 200 },
      { payload: { ...discordFixture, approximate_member_count: "1324" }, status: 200 },
      { payload: { ...discordFixture, approximate_presence_count: 2000 }, status: 200 },
      { payload: { message: "Service unavailable" }, status: 503 },
    ]) {
      discordPayload = response.payload;
      discordHttpStatus = response.status;
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.querySelector(".community-counts-note")?.textContent.includes("unavailable"));
      assert.deepEqual(await community.locator("[data-discord-count]").allTextContents(), ["—", "—", "—"], "invalid or unavailable Discord data never becomes fabricated member counts");
      assert.equal(await community.locator(".community-join").getAttribute("href"), "https://discord.gg/A5fmd9nBbD", "the invite stays usable when member counts fail");
    }
    discordPayload = { ...discordFixture, approximate_member_count: 0, approximate_presence_count: 0 };
    discordHttpStatus = 200;
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('[data-discord-count="members"]')?.textContent === "0");
    assert.deepEqual(await community.locator("[data-discord-count]").allTextContents(), ["0", "0", "0"], "zero member counts remain valid");
    discordPayload = discordFixture;
    await page.reload({ waitUntil: "domcontentloaded" });

    await page.goto(origin, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: intro }).waitFor();
    const desktop = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.equal(desktop.scroll, desktop.width, "desktop has no page-wide horizontal scrolling");
    await page.screenshot({ path: path.join(require("node:os").tmpdir(), "arod-docs-desktop.png"), fullPage: true, animations: "disabled" });

    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate(() => document.documentElement.style.setProperty("font-size", "200%"));
    assert.equal(await pose(), "none", "the preview settles flat after switching to a narrow layout");
    const mobile = await page.evaluate(() => ({
      width: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.equal(mobile.scroll, mobile.width, "narrow 200% text layout does not overflow the page");
    assert.deepEqual(await page.locator(".demo-window").evaluate((figure) => {
      const bounds = figure.getBoundingClientRect();
      return [...figure.querySelectorAll("button, input, select")].filter((node) => {
        if (!node.getClientRects().length) return false;
        const rect = node.getBoundingClientRect();
        return rect.left < bounds.left || rect.right > bounds.right;
      }).map((node) => node.id || node.className);
    }), [], "showcase controls stay inside their window at 200% text size");
    assert.equal(await page.locator("#demo-config-name").evaluate((node) => node.scrollHeight <= node.clientHeight + 1), true, "the empty config-name hint stays readable at 200% text size");
    await page.evaluate(() => document.documentElement.style.removeProperty("font-size"));
    await page.screenshot({ path: path.join(require("node:os").tmpdir(), "arod-docs-mobile.png"), fullPage: true, animations: "disabled" });

    assert.deepEqual(errors, [], "the site runs without uncaught JavaScript errors");
    if (!process.argv.includes("--core")) {
      const searchDialog = page.locator("#search-dialog");
      await page.keyboard.press("Control+k");
      assert.equal(await searchDialog.evaluate((node) => node.open), true, "Ctrl+K opens the search dialog");
      assert.match(await searchDialog.evaluate((node) => getComputedStyle(node).transitionProperty), /opacity/, "search has a native fade transition");
      const search = page.getByRole("searchbox", { name: "Find a method or control" });
      await search.fill("maxPick");
      assert.match(await page.locator("#search-status").innerText(), /result/i, "search reports matches");
      assert.match(await page.locator("#search-results").innerText(), /Dropdowns/, "maxPick finds dropdown documentation");
      await page.locator("[data-search-result]").first().click();
      await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Dropdowns");
      assert.equal(await searchDialog.evaluate((node) => node.open), false, "choosing a result closes search");

      const focusWasOnHeading = await page.locator("main h1").evaluate((node) => node === document.activeElement);
      await page.keyboard.press("Control+k");
      await search.fill("");
      assert.match(await page.locator("#search-status").innerText(), /type to search/i, "empty search explains how to start");
      await search.fill("<img src=x onerror=alert(1)>");
      assert.equal(await page.locator("[data-search-result]").count(), 0, "literal HTML search input is not rendered as markup");
      assert.equal(await page.locator("#search-results img").count(), 0, "search input cannot inject an image");
      assert.match(await page.locator("#search-status").innerText(), /no results/i, "unmatched search explains the result");
      await search.press("Escape");
      await page.waitForFunction(() => !document.querySelector("#search-dialog").open);
      assert.equal(await searchDialog.evaluate((node) => node.open), false, "Escape closes search");
      assert.equal(await page.locator("main h1").evaluate((node) => node === document.activeElement), focusWasOnHeading, "closing search restores the previous focus target");

      await languageButton.click();
      await page.keyboard.press("Control+k");
      await page.locator("#doc-search").fill("batas bawah");
      assert.match(await page.locator("#search-results").innerText(), /Slider/, "search indexes Indonesian reference prose");
      assert.match(await page.locator("#search-status").innerText(), /hasil/);
      await page.locator("#doc-search").fill("<img src=x onerror=alert(1)>");
      assert.match(await page.locator("#search-status").innerText(), /Tidak ada hasil/);
      assert.equal(await page.locator("#search-results img").count(), 0, "Indonesian search keeps hostile input inert");
      await page.locator("#doc-search").press("Escape");
      await page.waitForFunction(() => !document.querySelector("#search-dialog").open);
      await languageButton.click();

      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.goto(`${origin}#quick-start/your-first-window`, { waitUntil: "domcontentloaded" });
      const numberedWindow = page.locator("#your-first-window .code-frame");
      assert.equal(await numberedWindow.locator(".code-line-numbers").textContent(), "1\n2\n3\n4\n5\n6\n7", "line numbers include the blank line in the seven-line window example");
      assert.equal(await numberedWindow.locator(".code-line-numbers").getAttribute("aria-hidden"), "true", "decorative line numbers do not interrupt screen-reader code reading");
      await page.setViewportSize({ width: 360, height: 800 });
      await numberedWindow.locator("pre").evaluate((pre) => { pre.scrollLeft = 500; });
      assert.equal(await numberedWindow.locator(".code-line-numbers").evaluate((gutter) => {
        const pre = gutter.closest("pre").getBoundingClientRect();
        const bounds = gutter.getBoundingClientRect();
        return bounds.left >= pre.left && bounds.right <= pre.right;
      }), true, "the line-number gutter stays visible when narrow code scrolls horizontally");
      const gutterClip = await numberedWindow.locator("pre").evaluate((pre) => {
        window.scrollBy(0, pre.getBoundingClientRect().top - document.querySelector(".topbar").getBoundingClientRect().bottom - 12);
        const bounds = pre.getBoundingClientRect();
        const gutter = pre.querySelector(".code-line-numbers").getBoundingClientRect();
        return { x: Math.ceil(bounds.left), y: Math.ceil(gutter.top), width: Math.floor(gutter.right) - Math.ceil(bounds.left), height: Math.floor(gutter.bottom) - Math.ceil(gutter.top) };
      });
      const visibleGutter = await page.screenshot({ clip: gutterClip, animations: "disabled" });
      await numberedWindow.locator("code").evaluate((code) => { code.style.visibility = "hidden"; });
      const gutterWithoutCode = await page.screenshot({ clip: gutterClip, animations: "disabled" });
      await numberedWindow.locator("code").evaluate((code) => { code.style.removeProperty("visibility"); });
      assert.equal(visibleGutter.equals(gutterWithoutCode), true, "scrolled code cannot show through or to the left of the line-number gutter");
      await page.setViewportSize({ width: 1440, height: 1000 });
      await numberedWindow.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-numbered-code.png"), animations: "disabled" });
      const copyButton = numberedWindow.locator(".copy-button");
      const expectedCode = await numberedWindow.locator(".language-luau").innerText();
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin });
      await copyButton.click();
      await page.waitForFunction(() => document.querySelector("#your-first-window .copy-button[data-copied]"));
      assert.equal((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n"), expectedCode.trim(), "copy preserves the code without line numbers, allowing platform line endings");
      await page.locator('[data-page-link="discord-support"]').click();
      await community.locator(".community-copy").click();
      await page.waitForFunction(() => document.querySelector(".community-copy[data-copied]"));
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), "https://discord.gg/A5fmd9nBbD", "copy invite writes the complete join URL");

      await page.goto(`${origin}#quick-start/your-first-window`, { waitUntil: "domcontentloaded" });
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: async () => { throw new Error("Clipboard permission denied"); } },
      }));
      await page.locator(".copy-button").first().click();
      await page.waitForFunction(() => document.querySelector(".copy-feedback")?.textContent.startsWith("Copy failed"));
      assert.equal(await page.evaluate(() => getSelection()?.toString().trim() === document.querySelector(".language-luau")?.textContent.trim()), true, "failed copy selects code so it can be copied manually");
      await page.locator('[data-page-link="discord-support"]').click();
      await community.locator(".community-copy").click();
      await page.waitForFunction(() => document.querySelector(".community-copy[data-failed]"));
      assert.equal(await page.evaluate(() => getSelection()?.toString()), "discord.gg/A5fmd9nBbD", "clipboard denial selects the visible invite for manual copying");
      assert.match(await community.locator(".copy-feedback").innerText(), /invite selected/i, "failed invite copying provides visible, announced feedback");

      await page.setViewportSize({ width: 360, height: 800 });
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      const navPopover = page.locator("#documentation-navigation");
      const menuButton = page.locator(".menu-button");
      await page.waitForFunction(() => document.querySelector("#documentation-navigation").hasAttribute("popover"));
      await menuButton.click();
      await page.waitForFunction(() => document.querySelector("#documentation-navigation").matches(":popover-open"));
      assert.equal(await menuButton.getAttribute("aria-expanded"), "true", "mobile menu announces its open state");
      await page.locator("[data-page-link='getting-started']").press("Escape");
      await page.waitForFunction(() => !document.querySelector("#documentation-navigation").matches(":popover-open"));
      assert.equal(await menuButton.getAttribute("aria-expanded"), "false", "Escape closes mobile navigation");
      assert.equal(await menuButton.evaluate((node) => node === document.activeElement), true, "closing mobile navigation restores focus");
      await menuButton.click();
      await page.locator("[data-page-link='themes']").click();
      await page.waitForFunction(() => document.querySelector("main h1")?.textContent === "Themes");
      assert.equal(await navPopover.evaluate((node) => node.matches(":popover-open")), false, "mobile navigation closes after choosing a page");

      await page.goto(origin, { waitUntil: "domcontentloaded" });
      const previewToggle = page.locator("[data-demo-toggle]");
      await previewToggle.click();
      assert.equal(await previewToggle.isChecked(), true, "preview switch updates its accessible state");
      assert.match(await page.locator("[data-demo-status]").innerText(), /on/i, "preview announces the updated switch");
      const previewSlider = page.getByRole("slider", { name: "Walk speed" });
      await previewSlider.press("ArrowRight");
      assert.equal(await speedInput.inputValue(), "17", "preview slider responds to the keyboard");
      await speedInput.fill("52");
      await speedInput.press("Enter");
      await choose(team, "Mint");
      assert.match(await page.locator("[data-demo-status]").innerText(), /Mint/, "preview select reports the chosen option");
      await page.locator("[data-demo-action]").click();
      assert.match(await page.locator("[data-demo-status]").innerText(), /Action 1/, "preview button responds to a click");
      await page.locator("#demo-name").fill("Explorer");
      await page.locator("#demo-name").press("Tab");
      assert.match(await page.locator("[data-demo-status]").innerText(), /Explorer/, "preview text input reports its value");
      await page.locator(".demo-keybind").click();
      await page.keyboard.press("g");
      assert.match(await page.locator(".demo-keybind").innerText(), /G/, "preview keybind accepts a replacement key");
      await tools.locator("summary").click();
      const tool = (name) => tools.getByRole("checkbox", { name });
      await tool("Lantern").click();
      await tool("Compass").press("Space");
      await tool("Map").click();
      assert.equal(await tool("Map").isChecked(), false, "an extra pick cannot replace either selected tool");
      assert.match(await tools.locator("summary").innerText(), /Lantern, Compass/, "Tools stays open and preserves selection order");
      assert.match(await page.locator(".demo-status").innerText(), /deselect/i, "the limit explains how to change a pick");
      await tool("Lantern").click();
      await tool("Map").click();
      assert.equal(await tools.locator(".demo-badge").innerText(), "2/2");
      await page.keyboard.press("Escape");
      assert.equal(await tools.locator("summary").evaluate((el) => el === document.activeElement && !el.parentElement.open), true, "Escape closes Tools and returns focus");
      await page.locator(".demo-folder summary").click();
      assert.equal(await page.locator(".demo-folder").getAttribute("open"), "", "preview Advanced folder expands");
      await page.locator(".demo-folder > summary .demo-arrow").evaluate((node) => Promise.allSettled(node.getAnimations().map((animation) => animation.finished)));
      assert.ok(await page.locator(".demo-folder > summary .demo-arrow").evaluate((node) => parseFloat(getComputedStyle(node).width) >= 10), "the folder arrow is a visible SVG icon");
      assert.equal(await page.locator(".demo-folder > summary .demo-arrow").evaluate((node) => getComputedStyle(node).rotate), "90deg", "the open folder arrow points down");
      const extra = showcase.getByRole("switch", { name: "Extra controls", exact: true });
      assert.equal(await extra.isChecked(), false, "Extra controls starts off");
      await extra.press("Space");
      assert.ok(await extra.isChecked(), "Space turns on the folder switch");
      assert.deepEqual(await allSwitches.evaluateAll((nodes) => nodes.map((node) => node.checked)), [true, true, false], "each switch has an independent state");
      assert.equal(await showcase.getByRole("button", { name: "Run folder action", exact: true }).count(), 1, "the arrow is separate from the action's accessible name");
      await page.locator("#demo-config-name").fill("Evening");
      await page.locator("[data-demo-create]").click();
      assert.match(await configPicker.locator("summary").innerText(), /Evening/, "preview config creation selects the new config");
      await page.getByRole("button", { name: "Refresh configs", exact: true }).click();
      assert.match(await configPicker.locator("summary").innerText(), /Evening/, "refreshing the list preserves the selected config");
      const autoLoad = page.getByRole("switch", { name: "Auto load config", exact: true });
      await autoLoad.press("Space");
      assert.equal(await autoLoad.isChecked(), true, "the Auto load switch keeps native keyboard behavior");
      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.emulateMedia({ forcedColors: "active" });
      assert.equal(await showcase.evaluate((node) => getComputedStyle(node).transform), "none", "forced colors removes the preview's decorative 3D transform");
      await showcase.getByRole("button", { name: "Close preview" }).focus();
      assert.equal(await showcase.getByRole("button", { name: "Close preview" }).evaluate((node) => getComputedStyle(node).outlineStyle), "solid", "preview controls keep a visible focus outline in forced colors");
      await autoLoad.evaluate((node) => { node.checked = false; });
      const switchOff = await autoLoad.screenshot({ animations: "disabled" });
      await autoLoad.evaluate((node) => { node.checked = true; });
      const switchOn = await autoLoad.screenshot({ animations: "disabled" });
      assert.notDeepEqual(switchOff, switchOn, "forced colors keeps the switch's on and off states visually distinct");
      await page.emulateMedia({ forcedColors: "none" });
      await page.locator("[data-demo-save]").click();
      assert.match(await page.locator("[data-demo-status]").innerText(), /saved for this preview/i, "the Save button receives its click in the tilted window");
      await extra.click();
      assert.equal(await extra.isChecked(), false, "the switch turns off independently of the saved config");
      await showcase.getByRole("button", { name: "Clear tools", exact: true }).click();
      assert.match(await tools.locator("summary").innerText(), /0\/2/, "Clear tools resets the count");
      await choose(team, "Sky");
      await page.locator("#demo-config-name").fill("Morning");
      await page.locator("[data-demo-create]").click();
      await choose(configPicker, "Evening");
      assert.match(await team.locator("summary").innerText(), /Sky/, "picking a config does not load it");
      const configAction = (name) => configPicker.getByRole("button", { name, exact: true });
      const editor = configPicker.getByRole("textbox");
      await configPicker.locator("summary").press("Enter");
      await configAction("Rename Evening").press("Enter");
      assert.equal(await editor.inputValue(), "Evening");
      await editor.fill("Morning.json");
      await editor.press("Enter");
      assert.equal(await editor.getAttribute("aria-invalid"), "true", "a duplicate name cannot replace an existing config");
      await editor.press("Escape");
      assert.ok(await configAction("Rename Evening").evaluate((button) => button === document.activeElement), "Escape cancels the edit and returns to its pencil");
      await configAction("Rename Evening").click();
      await editor.fill(" Night.json");
      await editor.press("Enter");
      assert.equal(await configPicker.locator("[aria-current]").innerText(), "Night", "selection follows the renamed row after sorting");
      await configAction("Delete Morning").click();
      await configPicker.getByText("Delete?", { exact: true }).waitFor();
      await configAction("Delete Morning").waitFor({ timeout: 4500 });
      assert.ok(await configAction("Morning").isVisible(), "the first X expires without deleting the config");
      await configAction("Delete Morning").press("Enter");
      await page.keyboard.press("Enter");
      assert.equal(await configAction("Morning").count(), 0, "a second press confirms deletion");
      assert.equal(await configPicker.locator("[aria-current]").innerText(), "Night", "deleting another config leaves the selection alone");
      await configPicker.locator("summary").press("Escape");
      await page.locator("#demo-speed").fill("60");
      await page.locator("[data-demo-load]").click();
      assert.equal(await previewSlider.inputValue(), "52", "loading a config restores the typed speed");
      assert.equal(await speedInput.inputValue(), "52", "the number field follows the restored slider");
      assert.match(await team.locator("summary").innerText(), /Mint/, "loading restores the Team selection");
      assert.match(await tools.locator("summary").innerText(), /Compass, Map/, "loading restores Tools in pick order");
      assert.ok(await extra.isChecked(), "loading restores the folder switch");
      await choose(theme, "Ocean");
      assert.match(await page.locator("[data-demo-status]").innerText(), /Ocean/, "preview theme picker changes its own accent");
      await theme.locator("summary").click();
      await showcase.locator(".demo-config-folder > summary").click();
      await showcase.locator(".demo-config-folder > summary").click();
      assert.equal(await theme.evaluate((el) => el.open), false, "closing Configs folds its dropdowns");
      await page.locator(".demo-folder summary").click();
      await page.locator("#demo-search").fill("zzzzzz");
      assert.match(await page.locator(".demo-search-note").innerText(), /nothing found/i, "unmatched control search gives useful feedback");
      await page.locator("#demo-search").fill("run");
      assert.doesNotMatch(await page.locator("#demo-search").evaluate((node) => (node.getAttribute("aria-describedby") || "").split(/\s+/).map((id) => document.getElementById(id)?.textContent || "").join(" ")), /nothing found/i, "matching results replace any stale no-results description");
      const folderResult = page.locator(".demo-search-results button").filter({ hasText: "Run folder action" });
      assert.match(await folderResult.innerText(), /arod UI.*Advanced/s, "search results name the owning window and folder");
      const priorStatus = await page.locator("[data-demo-status]").innerText();
      await folderResult.click();
      assert.equal(await page.locator(".demo-folder button").evaluate((node) => node === document.activeElement), true, "choosing a result opens its folder and focuses the action");
      assert.equal(await page.locator("[data-demo-status]").innerText(), priorStatus, "finding an action does not run it");
      await page.getByRole("button", { name: "Clear control search", exact: true }).click();
      assert.equal(await page.locator("#demo-search").inputValue(), "", "the inline clear button resets the search input");
      assert.equal(await page.locator(".demo-search-results button").count(), 0, "clearing search removes stale results");
      assert.match(await page.locator(".demo-search-note").innerText(), /type to search/i, "empty search shows the reference hint");
      await page.locator("#demo-search").fill("walk");
      assert.match(await page.locator(".demo-search-results").innerText(), /Walk speed/, "preview search finds a control inside its one window");
      await page.locator(".demo-search-results button").first().click();
      assert.equal(await page.locator("#demo-speed").evaluate((node) => node === document.activeElement), true, "preview search focuses its selected control");
      await page.getByRole("button", { name: "Collapse preview", exact: true }).click();
      assert.equal(await page.locator("#demo-controls").isVisible(), false, "the single preview can collapse");
      await page.getByRole("button", { name: "Expand preview", exact: true }).click();
      assert.equal(await page.locator("#demo-controls").isVisible(), true, "the collapsed preview can reopen");
      await page.getByRole("button", { name: "Close preview", exact: true }).click();
      assert.equal(await showcase.isVisible(), false, "the close action dismisses the preview window");
      await page.getByRole("button", { name: "Show preview", exact: true }).click();
      assert.equal(await showcase.isVisible(), true, "readers can restore the single dismissed preview");

      await page.setViewportSize({ width: 1440, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      assert.deepEqual(await page.evaluate(() => ({
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        noPreference: matchMedia("(prefers-reduced-motion: no-preference)").matches,
        forcedColorsNone: matchMedia("(forced-colors: none)").matches,
        articleWidth: document.querySelector(".article-column").getBoundingClientRect().width,
      })), { reduced: true, noPreference: false, forcedColorsNone: true, articleWidth: 768 }, "the preview test enables reduced motion at a wide viewport");
      assert.equal(await showcase.evaluate((node) => getComputedStyle(node).transform), "none", "reduced motion removes the preview's decorative 3D transform");
      await page.keyboard.press("Control+k");
      assert.ok(await searchDialog.evaluate((node) => parseFloat(getComputedStyle(node).transitionDuration) <= 0.1), "reduced motion shortens search transitions");
      await page.locator("#doc-search").press("Escape");
      await page.waitForFunction(() => !document.querySelector("#search-dialog").open);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.setViewportSize({ width: 1440, height: 1000 });
      await languageButton.click();
      await page.screenshot({ path: path.join(require("node:os").tmpdir(), "arod-docs-midnight-id.png"), fullPage: true, animations: "disabled" });
      await page.locator('[data-page-link="discord-support"]').click();
      await community.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-community-desktop-id.png"), animations: "disabled" });
      await languageButton.click();
      await community.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-community-desktop.png"), animations: "disabled" });
      await page.setViewportSize({ width: 360, height: 800 });
      await community.screenshot({ path: path.join(require("node:os").tmpdir(), "opencode", "arod-community-mobile.png"), animations: "disabled" });

      const blockedContext = await browser.newContext({ viewport: { width: 360, height: 800 }, colorScheme: "light", hasTouch: true });
      await blockedContext.addInitScript(() => {
        Object.defineProperty(Storage.prototype, "getItem", { value() { throw new DOMException("Storage blocked", "SecurityError"); } });
        Object.defineProperty(Storage.prototype, "setItem", { value() { throw new DOMException("Storage blocked", "SecurityError"); } });
        delete HTMLElement.prototype.popover;
        delete window.CommandEvent;
      });
      const blockedPage = await blockedContext.newPage();
      blockedPage.on("pageerror", (error) => errors.push(error.message));
      await blockedPage.route("https://fonts.googleapis.com/**", (route) => route.abort());
      await blockedPage.route(discordApi, (route) => route.abort());
      await blockedPage.goto(origin, { waitUntil: "domcontentloaded" });
      assert.equal(await blockedPage.locator("html").getAttribute("data-theme"), "midnight", "Midnight remains the explicit default even with a light OS and blocked storage");
      await blockedPage.locator(".theme-toggle").click();
      await blockedPage.locator(".language-toggle").click();
      assert.equal(await blockedPage.locator("html").getAttribute("data-theme"), "sakura", "theme switching works with storage blocked");
      assert.equal(await blockedPage.locator("main h1").innerText(), introId, "translation works with storage and fonts blocked");
      assert.equal(await blockedPage.locator(".community-section").isVisible(), false, "ordinary pages also omit Discord when optional services are blocked");
      await blockedPage.goto(`${origin}#discord-support`, { waitUntil: "domcontentloaded" });
      await blockedPage.locator(".community-section").waitFor({ state: "visible" });
      await blockedPage.waitForFunction(() => document.querySelector(".community-counts-note")?.textContent.includes("tidak tersedia"));
      assert.equal(await blockedPage.locator(".community-join").getAttribute("href"), "https://discord.gg/A5fmd9nBbD", "Discord remains reachable when its API and other optional services are blocked");
      await blockedPage.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw new Error("Clipboard denied"); } } }));
      await blockedPage.locator(".community-copy").click();
      await blockedPage.waitForFunction(() => document.querySelector(".community-copy[data-failed]"));
      assert.equal(await blockedPage.evaluate(() => getSelection()?.toString()), "discord.gg/A5fmd9nBbD", "the copy-command fallback supports manual invite copying");
      await blockedPage.locator(".notice-dismiss").click();
      assert.equal(await blockedPage.locator(".storage-notice").isVisible(), false, "notice dismissal works without persistence");
      await blockedPage.locator(".menu-button").click();
      assert.equal(await blockedPage.locator("#documentation-navigation").isVisible(), true, "the menu works without native popover support");
      await blockedPage.locator('[data-page-link="themes"]').click();
      await blockedPage.waitForFunction(() => document.querySelector("main h1")?.textContent === "Tema");
      assert.equal(await blockedPage.locator(".menu-button").getAttribute("aria-expanded"), "false", "choosing a page closes the fallback menu's accessible state");
      assert.equal(await blockedPage.locator("main h1").evaluate((node) => node === document.activeElement), true, "fallback navigation focuses the destination");
      await blockedPage.locator(".menu-button").click();
      await blockedPage.keyboard.press("Escape");
      await blockedPage.locator("#documentation-navigation").waitFor({ state: "hidden" });
      assert.equal(await blockedPage.locator("#documentation-navigation").isVisible(), false, "Escape closes the navigation fallback");
      await blockedPage.setViewportSize({ width: 640, height: 320 });
      await blockedPage.evaluate(() => { document.documentElement.style.fontSize = "200%"; scrollTo(0, 0); });
      await blockedPage.locator(".menu-button").tap();
      await blockedPage.locator('[data-page-link="getting-started"]').tap({ timeout: 3000 });
      await blockedPage.getByRole("heading", { level: 1, name: introId, exact: true }).waitFor();
      await blockedContext.close();

      assert.deepEqual(errors, [], "interactions run without uncaught JavaScript errors");

      const localPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
      const localErrors = [];
      localPage.on("pageerror", (error) => localErrors.push(error.message));
      await localPage.route(discordApi, (route) => route.abort());
      await localPage.goto(pathToFileURL(path.join(__dirname, "..", "public", "index.html")).href, { waitUntil: "domcontentloaded" });
      await localPage.getByRole("heading", { name: intro }).waitFor();
      assert.ok(await localPage.locator("[data-page-link]").count() >= 16, "the documentation scripts also load from local files");
      assert.equal(await localPage.locator(".brand-logo").evaluate((node) => node.complete && node.naturalWidth === 223 && parseFloat(getComputedStyle(node).width) < 40), true, "the relative logo and stylesheet load locally");
      await localPage.locator(".language-toggle").click();
      assert.equal(await localPage.locator("main h1").innerText(), introId, "local-file language switching works");
      await localPage.locator(".theme-toggle").click();
      assert.equal(await localPage.locator("html").getAttribute("data-theme"), "sakura", "local-file theme switching works");
      await localPage.locator(".language-toggle").click();
      await localPage.goto(`${pathToFileURL(path.join(__dirname, "..", "public", "index.html")).href}#full-example/complete-script`, { waitUntil: "domcontentloaded" });
      await localPage.reload({ waitUntil: "domcontentloaded" });
      await localPage.getByRole("heading", { name: "Full example", exact: true }).waitFor();
      await localPage.evaluate(() => document.fonts.ready);
      const localScroll = await localPage.evaluate(() => { window.scrollTo({ top: 600, behavior: "instant" }); return scrollY; });
      await localPage.locator('[data-page-link="themes"]').click();
      await localPage.getByRole("heading", { name: "Themes", exact: true }).waitFor();
      await localPage.goBack();
      await localPage.getByRole("heading", { name: "Full example", exact: true }).waitFor();
      await localPage.waitForFunction((expected) => Math.abs(scrollY - expected) < 2, localScroll, { timeout: 3000 });
      assert.deepEqual(localErrors, [], "local-file navigation runs without uncaught JavaScript errors");
      await localPage.close();
    }
    console.log(`Browser checks passed: ${count} bilingual pages, unchanged Luau, themes, policy, routes, responsive layout,${process.argv.includes("--core") ? "" : " search, clipboard, navigation, showcase, blocked-storage and local-file fallbacks,"} console.`);
  } finally {
    await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
