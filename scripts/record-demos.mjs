// Records both demo videos. Needs ffmpeg, and a production build in each app folder first:
//   (cd ../3d-product-configurator && npm install && npm run build)
//   (cd ../skill-demo && npm install && npm run build)
//   npm install && npx playwright install chromium && npm run record      (add "product" or "skill" for just one)
//
// "product" films the template. "skill" plays how-to.html, a replay of a real Claude Code session that was given
// one prompt, and ends on what that session built (kept as it was in ../skill-demo).
//
// The page's clock is frozen and moved on 1/30 s per frame, with a screenshot each time. A live recording
// drops frames whenever the machine is busy; this gives the same smooth video on any machine.
// Pass --live to use Playwright's recordVideo instead. It records in real time at lower quality and stalled
// on the dual-core laptop these demos were made on, so it has not been run from start to finish.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { writeSoundtrack } from './soundtrack.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const media = join(root, 'media');
const FPS = 30, STEP = 1000 / FPS, SIZE = { width: 1280, height: 720 };
const live = process.argv.includes('--live');
mkdirSync(media, { recursive: true });

// The prompt, times and steps of the recorded session. Shortened, but nothing here is made up.
const PROMPT = 'Build a website for a desk lamp with a 3D configurator in it. Let people change the base finish and the shade colour, and lift the shade off.';
const SESSION = [
  ['0:03', 'skill', 'Skill', '3d-product-configurator'],
  ['1:37', '', 'Write', 'src/model/buildLamp.ts'],
  ['1:46', '', 'Write', 'src/config/product.config.ts'],
  ['1:56', '', 'Write', 'src/config/site.config.ts'],
  ['2:09', '', 'Copy', 'the engine and page files into the project'],
  ['3:05', '', 'Build', 'the website for production'],
  ['5:17', '', 'Test', 'controls, keyboard, scrolling and reduced motion'],
  ['8:53', 'say', '', 'The lamp website is built.'],
];

// A colour change lifts the shade and lands it again: half of liftMs, then half of snapMs, in product.config.ts.
const SWAP = [['lift', 0], ['snap', 0.44]];

const demos = {
  product: {
    app: '3d-product-configurator', file: 'demo-product-configurator', port: 4331, gif: true,
    async play(d) {
      await d.wait(1.1);
      await d.scroll('.ps-scenes article:nth-child(2)', 1.0, [['lift', 0.45]]); // the shade comes off
      await d.wait(0.75);
      await d.scroll('.ps-scenes article:nth-child(3)', 1.0, [['snap', 0.91]]); // close-up of the base
      await d.wait(0.75);
      await d.scroll('.ps-scenes article:nth-child(4)', 1.0, [['finish', 0.45]]);
      await d.wait(0.6);
      await d.scroll('#configure', 1.0);
      await d.wait(0.15);
      await d.pick('#configure input[value=cobalt]', 0.85, 0.4, SWAP);
      await d.pick('#configure input[value=plum]', 0.85, 0.3, SWAP);
      await d.pick('#configure input[value=copper]', 0.4, 0.35, [['finish', 0]]);
      await d.pick('#configure [data-part=shade]', 0.7, 0.4, [['lift', 0]]); // off
      await d.pick('#configure [data-part=shade]', 0.65, 0.05, [['snap', 0.46]]); // back on
      await d.move([520, 420], 0.4);
      await d.drag([190, -8], 1.2);
      await d.wait(0.4);
    },
  },
  skill: {
    app: 'skill-demo', file: 'demo-claude-skill-test', port: 4332, path: '/how-to',
    async play(d) {
      const say = (name, ...args) => d.page.evaluate(([n, a]) => window.show[n](...a), [name, args]);
      const lamp = d.page.frameLocator('iframe');
      await d.wait(0.8);
      await d.type('install', 'mkdir -p ~/.claude/skills', 0.4);
      await d.type('install', 'mkdir -p ~/.claude/skills && cp -R 3d-product-configurator ~/.claude/skills/', 0.65, 26);
      await d.wait(0.25);
      await say('caret', 'install', 'start');
      await d.type('start', 'claude', 0.25);
      await d.wait(0.35);
      await say('chat');
      await d.wait(0.3);
      await d.type('prompt', PROMPT, 1.9);
      await d.pick('#send', 0, 0.35);
      await say('sent', PROMPT);
      await d.wait(0.4);
      for (const [clock, ...line] of SESSION) {
        await say('text', 'clock', `Sped up. Real time ${clock}`);
        await say('step', ...line);
        d.sound(line[0] === 'say' ? 'done' : 'step');
        await d.wait(line[0] === 'skill' ? 0.6 : line[0] === 'say' ? 0.8 : 0.34);
      }
      await say('result');
      d.sound('slide');
      await d.wait(0.95);
      await d.scroll('.ps-scenes article:nth-child(2)', 0.95, [['lift', 0.43]], lamp);
      await d.wait(0.55);
      await d.scroll('#configure', 0.95, [], lamp);
      await d.pick(lamp.locator('#configure input[value=cobalt]'), 0.7, 0.3, SWAP);
      await d.pick(lamp.locator('#configure [data-part=shade]'), 0.75, 0.3, [['lift', 0]]);
    },
  },
};

const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.error || r.status) throw new Error(`${cmd} failed: ${r.error?.message ?? `exit ${r.status}`}`);
};

async function serve(app, port) {
  const cwd = join(root, app);
  const args = existsSync(join(cwd, 'node_modules/next'))
    ? ['node_modules/next/dist/bin/next', 'start', '-p', String(port)]
    : ['node_modules/vite/bin/vite.js', 'preview', '--port', String(port), '--strictPort'];
  const server = spawn(process.execPath, args, { cwd, stdio: 'ignore' });
  for (let i = 0; i < 60; i++) {
    if (server.exitCode !== null) throw new Error(`${app} did not start. Run "npm install && npm run build" in it first.`);
    try { if ((await fetch(`http://localhost:${port}`)).ok) return server; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  server.kill();
  throw new Error(`${app} did not answer on port ${port}.`);
}

const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10); // the speed curve of a hand movement

/** Mouse and time control. Every action takes a number of seconds of video. */
function director(page, frame, sound) {
  let at = [760, 660];
  const cursor = (down) => page.evaluate(([x, y, d]) => window.demoCursor(x, y, d), [...at, down]);
  const glide = async (to, seconds, down = false) => {
    const from = at, n = Math.max(1, Math.round(seconds * FPS));
    for (let i = 1; i <= n; i++) {
      const k = smooth(i / n);
      at = [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
      await page.mouse.move(...at);
      await cursor(down);
      await frame();
    }
  };
  const wait = async (seconds) => { for (let i = 0; i < Math.round(seconds * FPS); i++) await frame(); };
  return {
    page,
    wait,
    sound,
    /** Types text into an element of how-to.html. `from` skips letters that are already there. */
    async type(id, text, seconds, from = 0) {
      const n = Math.round(seconds * FPS);
      for (let i = 1; i <= n; i++) {
        await page.evaluate(([el, t]) => window.show.text(el, t), [id, text.slice(0, from + Math.round((i / n) * (text.length - from)))]);
        if (i % 2) sound('key');
        await frame();
      }
    },
    cursor,
    /** Scrolls until an element is at the top of the screen. `sounds` are [name, seconds after the start]. */
    async scroll(selector, seconds, sounds = [], where = page) {
      for (const [kind, delay] of sounds) sound(kind, delay);
      const el = where.locator(selector).first();
      const [from, to] = await el.evaluate((e) => [scrollY, scrollY + e.getBoundingClientRect().top]);
      const n = Math.round(seconds * FPS);
      for (let i = 1; i <= n; i++) {
        await el.evaluate((e, top) => scrollTo({ top, behavior: 'instant' }), from + (to - from) * smooth(i / n));
        await frame();
      }
    },
    move: (to, seconds) => glide(to, seconds),
    async drag([dx, dy], seconds) {
      await page.mouse.down();
      await glide([at[0] + dx, at[1] + dy], seconds, true);
      await page.mouse.up();
      await cursor(false);
    },
    /** Moves to a control, clicks it and holds so the result can be seen. `sounds` are [name, seconds after the click]. */
    async pick(target, hold, travel = 0.45, sounds = []) {
      const box = await (typeof target === 'string' ? page.locator(target) : target).boundingBox();
      await glide([box.x + box.width / 2, box.y + box.height / 2], travel);
      sound('click');
      await page.mouse.down(); await cursor(true); await frame(); await frame();
      await page.mouse.up(); await cursor(false);
      for (const [kind, delay] of sounds) sound(kind, delay);
      await wait(hold);
    },
  };
}

// Playwright draws no cursor, so the page gets one.
const addCursor = () => {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:26px;height:26px';
  el.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26" style="transform-origin:4px 3px"><path d="M4 3l0 17 4.6-4 3 6.8 3.4-1.5-3-6.7 6.2-.5z" fill="#fff" stroke="#101312" stroke-width="1.6" stroke-linejoin="round"/></svg>';
  document.body.append(el);
  window.demoCursor = (x, y, down) => {
    el.style.transform = `translate(${x - 4}px,${y - 3}px)`;
    el.firstChild.style.transform = `scale(${down ? 0.82 : 1})`;
  };
};

// CSS transitions and Web Animations run on the browser's own clock, so they are moved on by hand.
const stepAnimations = (ms) => {
  window.demoSeen ??= new WeakSet();
  for (const a of document.getAnimations()) {
    if (!window.demoSeen.has(a)) { window.demoSeen.add(a); a.pause(); a.currentTime = 0; continue; }
    const next = a.currentTime + ms;
    if (next >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = next;
  }
};

async function record({ app, file, port, gif, play, path = '/' }) {
  const work = mkdtempSync(join(tmpdir(), 'demo-'));
  const server = await serve(app, port);
  const browser = await chromium.launch({
    channel: 'chromium', // the full browser: the headless shell has no GPU
    args: ['--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])],
  });
  try {
    const url = `http://localhost:${port}${path}`;
    const context = await browser.newContext({
      viewport: SIZE,
      deviceScaleFactor: live ? 1 : 1.5, // 1280x720 layout, 1920x1080 picture
      ...(live && { recordVideo: { dir: work, size: SIZE } }),
    });
    const page = await context.newPage();
    const opened = Date.now();
    page.on('pageerror', (e) => { throw e; });
    await page.route('**/how-to', (route) => route.fulfill({ path: join(root, 'scripts/how-to.html'), contentType: 'text/html' }));
    await page.route('**/how-to.woff2', (route) => route.fulfill({ path: join(root, 'scripts/node_modules/@fontsource-variable/familjen-grotesk/files/familjen-grotesk-latin-wght-normal.woff2') }));
    // 3D views load when they come near the screen. This brings each one in turn into view until its model shows,
    // in the page or in the frame inside it, and then goes back to the top.
    const busy = async () => (await Promise.all(page.frames().map((f) => f.evaluate(() => {
      if (document.querySelector('iframe')) return false; // the how-to page itself: its frame is checked on its own
      const stages = [...document.querySelectorAll('.pc-stage, .ps-stage')];
      const waiting = stages.find((el) => !el.querySelector('canvas') || el.querySelector('.pc-status'));
      scrollTo({ top: waiting ? waiting.getBoundingClientRect().top + scrollY : 0, behavior: 'instant' });
      return Boolean(waiting) || !stages.length || scrollY > 0;
    })))).some(Boolean);
    const events = [];
    let count = 0, skip = 0, frame;

    if (live) {
      await page.goto(url);
      while (await busy()) await page.waitForTimeout(50);
      skip = (Date.now() - opened) / 1000;
      frame = () => { count++; return page.waitForTimeout(STEP); };
    } else {
      await page.clock.install();
      await page.goto(url);
      await page.clock.pauseAt(Date.now() + 10000); // well ahead: a busy machine can take seconds to get here
      for (let i = 0; await busy(); i++) {
        if (i > 600) throw new Error(`${app}: the model never appeared.`);
        await page.clock.runFor(STEP);
        await new Promise((r) => setTimeout(r, 50));
      }
      await page.clock.runFor(2500); // let the story settle on its first scene again
      frame = async () => {
        await page.clock.runFor(STEP);
        await Promise.all(page.frames().map((f) => f.evaluate(stepAnimations, STEP)));
        await page.screenshot({ path: join(work, `${String(count++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 96 });
      };
    }

    await page.evaluate(addCursor);
    const d = director(page, frame, (kind, delay = 0) => events.push({ t: count / FPS + delay, kind }));
    await d.cursor(false);
    const began = Date.now();
    await play(d);
    const seconds = live ? (Date.now() - began) / 1000 : count / FPS;
    await context.close();

    const input = live ? ['-ss', String(skip), '-i', await page.video().path()] : ['-framerate', String(FPS), '-i', join(work, '%05d.jpg')];
    const mp4 = join(media, `${file}.mp4`), wav = join(work, 'sound.wav');
    writeSoundtrack(wav, seconds, events);
    run('ffmpeg', ['-v', 'error', '-y', ...input, '-i', wav, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-r', String(FPS), '-movflags', '+faststart', mp4]);
    if (gif) {
      // The backdrop moves in every frame, so the size has to come from the settings: GitHub stops at 10 MB.
      run('ffmpeg', ['-v', 'error', '-y', '-i', mp4, '-vf',
        'fps=12,scale=600:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
        join(media, `${file}.gif`)]);
    }
    console.log(`${file}: ${seconds.toFixed(1)} s, ${count} frames`);
  } finally {
    await browser.close();
    server.kill();
    rmSync(work, { recursive: true, force: true });
  }
}

const wanted = Object.keys(demos).filter((k) => process.argv.includes(k));
for (const key of wanted.length ? wanted : Object.keys(demos)) await record(demos[key]);
