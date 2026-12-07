#!/usr/bin/env node
// NAS live check (D020 + OWNER 12-07 "A안"): the real public page against the real NAS server, three screens.
// Runs inside mcr.microsoft.com/playwright on the NAS. Prints one JSON summary on stdout; screenshots to OUT.
// The same guest is kept per screen (state files) so the database does not fill with test guests.
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';

const WEB = process.env.ORVIK_WEB ?? 'https://eodnsrl1-create.github.io/orvik-web/orvik.html?world=1';
const API = process.env.ORVIK_API ?? 'https://dnsrl.taild67872.ts.net:10000';
const OUT = process.env.OUT ?? '/w/out', STATE = process.env.STATE ?? '/w/state';
mkdirSync(OUT, { recursive: true }); mkdirSync(STATE, { recursive: true });
const res = { at: new Date().toISOString(), web: null, server: null, screens: [], ok: true };
const fail = (s, msg) => { s.fails.push(msg); res.ok = false; };

try { res.server = await (await fetch(`${API}/healthz`)).json(); } catch (e) { res.server = { error: String(e) }; res.ok = false; }
try { res.web = await (await fetch(WEB.replace(/orvik\.html.*$/, 'deploy.json') + `?t=${Date.now()}`)).json(); } catch (e) { res.web = { error: String(e) }; } // informational

const browser = await chromium.launch();
for (const v of [{ w: 1280, h: 720, dsf: 1 }, { w: 821, h: 462, dsf: 2 }, { w: 360, h: 600, dsf: 3 }]) {
  const s = { screen: `${v.w}x${v.h}`, fails: [], errors: [] }, file = `${STATE}/guest_${v.w}.json`;
  const ctx = await browser.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.dsf, hasTouch: v.w < 1000, ...(existsSync(file) ? { storageState: file } : {}) });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => s.errors.push(String(e).slice(0, 160)));
  const W = (fn, ms = 25000) => page.waitForFunction(fn, null, { timeout: ms }).then(() => true).catch(() => false);
  await page.goto(`${WEB}&t=${Date.now()}`, { waitUntil: 'load' }).catch((e) => fail(s, `load: ${e}`));
  if (!(await W(() => window.__orvikWorld?.state().ready))) fail(s, 'the world did not get ready');
  else {
    const net = await page.evaluate(() => window.__orvikWorld.net());
    s.online = net.online; s.why = net.why;
    if (!net.online) fail(s, `offline (red coordinate): ${net.why || 'unreachable'}`);
    await page.waitForTimeout(800);
    const town = await page.evaluate(() => window.__orvikWorld.town());
    const hero = await page.evaluate(() => window.__orvikWorld.hero());
    if (hero.started === false) {
      const opened = town.open || (await W(() => window.__orvikWorld.town().open && window.__orvikWorld.town().buttons.length > 0, 8000));
      const tb = opened ? await page.evaluate(() => window.__orvikWorld.town()) : null;
      if (!tb) fail(s, 'a new guest got no starting window');
      else { const b = tb.buttons[0]; await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); if (!(await W(() => window.__orvikWorld.hero().started === true, 8000))) fail(s, 'the starting choice did not reach the server'); }
    }
    const h2 = await page.evaluate(() => window.__orvikWorld.hero());
    s.hero = { started: h2.started, hp: h2.hp, tools: h2.tools, weapon: h2.weapon?.item ?? null, skills: Object.values(h2.skills).reduce((a, b) => a + b, 0) };
    await page.screenshot({ path: `${OUT}/live_${v.w}.png` });
  }
  if (s.errors.length) fail(s, `page errors: ${s.errors.length}`);
  await ctx.storageState({ path: file });
  await ctx.close();
  res.screens.push(s);
}
await browser.close();
writeFileSync(`${OUT}/result.json`, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res));
process.exit(res.ok ? 0 : 1);
