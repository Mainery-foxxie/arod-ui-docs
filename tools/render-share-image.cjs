// Development-only renderer. The deployed site serves the resulting PNG.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

async function main() {
  const root = path.resolve(__dirname, "..", "public");
  const three = path.dirname(require.resolve("three"));
  const files = new Map([
    ["/three.js", path.join(three, "three.module.js")],
    ["/three.core.js", path.join(three, "three.core.js")],
    ["/RoomEnvironment.js", path.join(three, "../examples/jsm/environments/RoomEnvironment.js")],
  ]);
  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    const file = files.get(pathname) || path.resolve(root, `.${pathname === "/" ? "/index.html" : pathname}`);
    if (!files.has(pathname) && !file.startsWith(root + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    fs.readFile(file, (error, bytes) => {
      if (error) { response.writeHead(404).end(); return; }
      const mime = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml" };
      response.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
      response.end(bytes);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const executablePath = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find((file) => file && fs.existsSync(file));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 3 });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(origin, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator(".demo-title").innerText(), "AROD UI");
    await page.addStyleTag({ content: ".demo-window { transform: none; box-shadow: none; } .demo-content { scrollbar-width: none; }" });
    const texture = await page.locator(".demo-window").screenshot({ animations: "disabled" });
    const fontLinks = await page.locator('link[href*="fonts.googleapis.com/css"]').evaluateAll((nodes) => nodes.map((node) => node.outerHTML).join(""));
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8">${fontLinks}
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; width: 1200px; height: 630px; overflow: hidden; color: #392631; background: #f7e8ef; font-family: "Nunito Sans", sans-serif; }
        .copy { position: absolute; left: 76px; top: 64px; width: 510px; }
        .logo { width: 78px; height: 78px; object-fit: contain; }
        h1 { margin: 55px 0 22px; font: 600 100px/1.1 "Lora", serif; letter-spacing: -4px; }
        p { margin: 0; font-size: 27px; line-height: 1.45; color: #70505f; }
        .footer { position: absolute; left: 78px; bottom: 57px; display: grid; gap: 10px; }
        .footer strong { font-size: 19px; font-weight: 800; }
        .footer span { font-size: 17px; color: #805b6d; }
        canvas { position: absolute; right: 0; top: 0; width: 650px; height: 630px; }
      </style>
      <script type="importmap">{"imports":{"three":"${origin}/three.js"}}</script>
      </head><body>
        <div class="copy"><img class="logo" src="${origin}/logo.png" alt=""><h1>arod UI</h1><p>A Luau library for Roblox<br>windows, controls, and themes.</p></div>
        <div class="footer"><strong>Documentation &amp; examples</strong><span>arod-ui-docslol.vercel.app</span></div>
      </body></html>`, { waitUntil: "load" });

    await page.evaluate(async ({ origin, texture }) => {
      const THREE = await import(`${origin}/three.js`);
      const { RoomEnvironment } = await import(`${origin}/RoomEnvironment.js`);
      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(650, 630);
      renderer.setPixelRatio(3);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.VSMShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      document.body.append(renderer.domElement);
      const scene = new THREE.Scene();
      const room = new RoomEnvironment();
      const environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.04);
      scene.environment = environment.texture;
      scene.environmentIntensity = 1.3;
      const camera = new THREE.PerspectiveCamera(34, 650 / 630, 0.1, 100);
      camera.position.set(0, 0.1, 12);
      camera.lookAt(0, 0, 0);
      const key = new THREE.DirectionalLight(0xfff5ef, 4);
      key.position.set(-3, 8, 12);
      key.castShadow = true;
      key.shadow.mapSize.set(512, 512);
      Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      key.shadow.normalBias = 0.03;
      key.shadow.radius = 8;
      key.shadow.blurSamples = 16;
      scene.add(key);
      const fill = new THREE.DirectionalLight(0xffd6e6, 2);
      fill.position.set(5, 1, 4);
      scene.add(fill);

      function roundedRect(width, height, radius) {
        const x = -width / 2, y = -height / 2;
        const shape = new THREE.Shape();
        shape.moveTo(x + radius, y);
        shape.lineTo(x + width - radius, y);
        shape.quadraticCurveTo(x + width, y, x + width, y + radius);
        shape.lineTo(x + width, y + height - radius);
        shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        shape.lineTo(x + radius, y + height);
        shape.quadraticCurveTo(x, y + height, x, y + height - radius);
        shape.lineTo(x, y + radius);
        shape.quadraticCurveTo(x, y, x + radius, y);
        return shape;
      }

      const window = new THREE.Group();
      window.position.set(0.15, 0.08, 0);
      window.rotation.set(0.07, -0.26, 0.025);
      scene.add(window);
      function shell(width, height, depth, radius, color, z, metalness) {
        const geometry = new THREE.ExtrudeGeometry(roundedRect(width, height, radius), {
          depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 24, steps: 1,
        });
        const material = new THREE.MeshStandardMaterial({ color, metalness, roughness: 0.3 });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.z = z;
        mesh.castShadow = true;
        window.add(mesh);
      }
      shell(3.07, 5.51, 0.16, 0.18, 0x503a48, -0.16, 0.55);
      shell(3.04, 5.48, 0.05, 0.17, 0xc98ba5, 0.025, 0.65);
      shell(2.95, 5.39, 0.05, 0.145, 0x201c25, 0.09, 0.3);

      const width = 2.83, height = 5.377;
      const face = new THREE.ShapeGeometry(roundedRect(width, height, 0.11), 32);
      const positions = face.getAttribute("position"), uv = face.getAttribute("uv");
      for (let index = 0; index < positions.count; index++) {
        uv.setXY(index, positions.getX(index) / width + 0.5, positions.getY(index) / height + 0.5);
      }
      const image = await new THREE.TextureLoader().loadAsync(`data:image/png;base64,${texture}`);
      image.colorSpace = THREE.SRGBColorSpace;
      image.anisotropy = renderer.capabilities.getMaxAnisotropy();
      const screen = new THREE.Mesh(face, new THREE.MeshBasicMaterial({ map: image, toneMapped: false }));
      screen.position.z = 0.18;
      window.add(screen);

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ color: 0x583243, opacity: 0.2 }));
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.85;
      floor.receiveShadow = true;
      scene.add(floor);
      renderer.render(scene, camera);
      if (renderer.info.render.triangles < 100) throw new Error("The 3D window did not render");
    }, { origin, texture: texture.toString("base64") });
    await page.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, [], "the image render has no browser errors");
    const output = path.join(root, "og-image.png");
    const png = await page.screenshot({ path: output, scale: "css", animations: "disabled" });
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    console.log(`Rendered 1200x630 share image from the real arod preview: ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
