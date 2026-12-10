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
// T253 (v0.37~v0.38 core, ≤30 s): ① FieldRoom join + one walk by field:move ② D050 bare-hand herb gather ③ Soenaru 17 WebP (404 0) + 4 NPCs + a talk window.
// One fresh context on the 1280 guest (fresh = the Soenaru files are really fetched). ORVIK_V038=0 skips it; ORVIK_CAPTURE=1 (milestone close) also keeps 3 pictures in OUT/milestone.
if (process.env.ORVIK_V038 !== '0') {
  const t0 = Date.now(), s = { screen: 'v038', fails: [], errors: [], items: {} }, file = `${STATE}/guest_1280.json`, cap = process.env.ORVIK_CAPTURE === '1';
  const item = (k, ok, note = '') => { s.items[k] = ok ? 'PASS' : `FAIL ${note}`.trim(); if (!ok) fail(s, `${k} ${note}`); };
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ...(existsSync(file) ? { storageState: file } : {}) });
  const page = await ctx.newPage(), webp = new Map(), bad = [];
  page.on('pageerror', (e) => s.errors.push(String(e).slice(0, 160)));
  page.on('response', (r) => { const u = r.url(); if (/\/assets\/soenaru\/[^/?]+\.webp/.test(u)) webp.set(u.split('?')[0], r.status()); if (r.status() === 404) bad.push(u.slice(-80)); });
  const W = (fn, ms = 10000) => page.waitForFunction(fn, null, { timeout: ms }).then(() => true).catch(() => false);
  await page.goto(`${WEB}&t=${Date.now()}`, { waitUntil: 'load' }).catch((e) => fail(s, `load: ${e}`));
  if (!(await W(() => window.__orvikWorld?.state().ready, 15000))) fail(s, 'v038: the world did not get ready');
  else {
    if (await page.evaluate(() => window.__orvikWorld.town().open)) { const b = (await page.evaluate(() => window.__orvikWorld.town().buttons))[0]; if (b) await page.mouse.click(b.x + b.w / 2, b.y + b.h / 2); await page.waitForTimeout(300); }
    const mode = res.server?.fieldRoomMode ?? 'off';
    if (mode !== 'stage1_authority') s.items.fieldroom = `SKIP (server mode ${mode})`;
    else {
      item('fieldroom_join', await W(() => window.__orvikField?.().on && window.__orvikField().joined), JSON.stringify(await page.evaluate(() => window.__orvikField?.())));
      const p0 = await page.evaluate(() => ({ ...window.__orvikWorld.state() }));
      await page.keyboard.down('w'); await page.waitForTimeout(1000); await page.keyboard.up('w'); await page.waitForTimeout(300);
      const p1 = await page.evaluate(() => ({ ...window.__orvikWorld.state() }));
      item('fieldroom_move', p1.y < p0.y - 1, `y ${p0.y} → ${p1.y}`);
    }
    // ② one bare-hand herb gather on the same account (one call per run; RATE_LIMITED / TOO_FAST / DEPLETED are told apart from a rule failure)
    const g = await page.evaluate(async (api) => { const t = localStorage.getItem('orvik.deviceToken'); try { const r = await fetch(`${api}/api/v1/orvik/loop/gather`, { method: 'POST', headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ node: 'res_t1_herb' }) }); return { status: r.status, body: await r.json().catch(() => null) }; } catch (e) { return { status: 0, err: String(e) }; } }, API);
    const gc = g.body?.code ?? g.body?.why ?? '';
    if (g.status === 429 || /RATE_LIMITED|TOO_FAST|DEPLETED/i.test(gc)) s.items.herb_gather = `SKIP (${g.status} ${gc}: limiter/cooldown, not a rule failure)`;
    else item('herb_gather', g.status === 200 && g.body?.ok !== false && g.body?.event?.item === 'item_wild_herb', `${g.status} ${JSON.stringify(g.body ?? g.err).slice(0, 140)}`);
    // ③ Soenaru: 17 WebP, 404 0, four NPCs drawn, one talk window with the talk row playing
    const warm = await W(() => window.__orvikNpc?.().filter((n) => /^npc_(appraiser|deokbae|hangyeol|seolhwa)/.test(n?.key ?? '')).length >= 4);
    const map = await page.evaluate(() => window.__orvikWorld.state().map);
    if (map !== 'map_soenaru') s.items.soenaru = `SKIP (hero is on ${map})`;
    else {
      item('soenaru_webp', webp.size === 17 && [...webp.values()].every((c) => c === 200), `${webp.size}/17 files, statuses ${[...new Set(webp.values())]}`);
      item('soenaru_npc4', warm, `npcs ${await page.evaluate(() => (window.__orvikNpc?.() ?? []).map((n) => n?.key).join(','))}`);
      if (cap) { mkdirSync(`${OUT}/milestone`, { recursive: true }); await page.screenshot({ path: `${OUT}/milestone/v038_soenaru_1280.png` }); }
      const dk = await page.evaluate(() => window.__orvikNpc().find((n) => n?.key?.startsWith('npc_deokbae')));
      if (dk) await page.evaluate(([x, y]) => window.__orvikWorld.warp?.(x, y), [dk.x - 0.8, dk.y + 1.2]); // (online warp may be ignored: the talk window works from the shop hook either way)
      await page.evaluate(() => window.__orvikWorld.openTown('shop'));
      item('npc_talk', await W(() => window.__orvikWorld.town().open && window.__orvikNpc().some((a) => a?.key?.startsWith('npc_deokbae') && a.state === 'talk'), 4000), 'shop window / talk row did not start');
    }
    item('no_404', bad.length === 0, bad.join(' | '));
    if (cap) { await page.screenshot({ path: `${OUT}/milestone/v038_talk_1280.png` }); }
  }
  if (s.errors.length) fail(s, `page errors: ${s.errors.length}`);
  s.ms = Date.now() - t0; if (s.ms > 30000) fail(s, `v038 took ${s.ms} ms (>30 s)`);
  await ctx.storageState({ path: file }); await ctx.close();
  res.screens.push(s);
}
await browser.close();
writeFileSync(`${OUT}/result.json`, JSON.stringify(res, null, 2));
console.log(JSON.stringify(res));
process.exit(res.ok ? 0 : 1);
