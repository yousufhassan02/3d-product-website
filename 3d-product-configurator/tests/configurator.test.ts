import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { createTravel, fitDistance, inkOn, recoil, stepTravel } from '../src/components/configurator/motion.ts';
import type { Transition } from '../src/components/configurator/types.ts';
import { productConfig as config } from '../src/config/product.config.ts';
import { siteConfig as site } from '../src/config/site.config.ts';

const transitions: Transition[] = [
  { type: 'snap', liftMs: 340, snapMs: 420 },
  { type: 'spring', stiffness: 400, damping: 40 },
  { type: 'lerp', timeConstant: 170 },
];

for (const transition of transitions) {
  test(`${transition.type}: arrives, and lands in the same place at 30 and 120 Hz`, () => {
    const at = (hz: number) => {
      const s = createTravel(0);
      for (let i = 0; i < hz / 5; i++) stepTravel(s, 1, transition, 1000 / hz);
      const halfway = s.x;
      for (let i = 0; i < hz * 3; i++) stepTravel(s, 1, transition, 1000 / hz);
      assert.ok(Math.abs(s.x - 1) < 0.01, `ended at ${s.x}`);
      return halfway;
    };
    assert.ok(Math.abs(at(30) - at(120)) < 0.03);
  });

  test(`${transition.type}: turning back mid-flight does not jump`, () => {
    const s = createTravel(0);
    for (let i = 0; i < 6; i++) stepTravel(s, 1, transition, 16);
    const before = s.x;
    stepTravel(s, 0, transition, 16);
    assert.ok(Math.abs(s.x - before) < 0.12, `jumped from ${before} to ${s.x}`);
  });
}

test('the nod after a landing dies out', () => {
  assert.ok(Math.abs(recoil(60)) > 0.01);
  assert.ok(Math.abs(recoil(1e4)) < 1e-6);
});

test('the camera backs away on a narrow stage', () => {
  const half = { x: 0.8, y: 0.3, z: 0.5 };
  assert.ok(fitDistance(half, 20, 0.6, 1.4, 1.1) > fitDistance(half, 20, 1.8, 1.4, 1.1));
});

test('every name in the config is in the model, and every default exists', () => {
  if (!('url' in config.model) || !config.model.url.endsWith('.glb')) return;
  const glb = readFileSync(new URL(`../public${config.model.url}`, import.meta.url));
  const { nodes = [], materials = [] } = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  const nodeNames = nodes.map((n: { name?: string }) => n.name);
  const materialNames = materials.map((m: { name?: string }) => m.name);

  for (const name of [...config.finishes.targets, ...(config.tints?.targets ?? [])]) {
    assert.ok([...nodeNames, ...materialNames].includes(name), `no material or node called ${name}`);
  }
  for (const part of config.parts) {
    for (const name of [...part.nodes.map((n) => n.name), ...(part.reveal ?? [])]) {
      assert.ok(nodeNames.includes(name), `no node called ${name}`);
    }
  }
  assert.ok(config.finishes.options.some((o) => o.id === config.finishes.defaultId));
  if (config.tints) {
    const { options, defaultId, swapPart } = config.tints;
    assert.ok(options.some((o) => o.id === defaultId));
    assert.ok(!swapPart || config.parts.some((p) => p.id === swapPart));
  }
});

test('the website only names finishes, tints, parts and pictures that exist', () => {
  const ids = (list: { id: string }[] = []) => list.map((o) => o.id);
  assert.ok(site.scenes.length > 0);
  for (const { title, finish, tint, detached = [] } of [{ title: 'opening', ...site.opening }, ...site.scenes]) {
    assert.ok(!finish || ids(config.finishes.options).includes(finish), `${title}: no finish called ${finish}`);
    assert.ok(!tint || ids(config.tints?.options).includes(tint), `${title}: no tint called ${tint}`);
    for (const id of detached) assert.ok(ids(config.parts).includes(id), `${title}: no part called ${id}`);
  }
  assert.ok(existsSync(new URL(`../public${site.shareImage.src}`, import.meta.url)), `${site.shareImage.src} is not in /public`);
});

test('every backdrop and the accent are #rrggbb, and dark enough for white text', () => {
  const tints = config.tints?.options.flatMap((t) => t.background ?? []) ?? [];
  for (const color of [config.background, config.accent, site.background, ...tints]) {
    assert.match(color, /^#[0-9a-f]{6}$/i);
    assert.equal(inkOn(color), '#ffffff', `${color} is too light`);
  }
  assert.equal(inkOn('#ffffff'), '#101312');
  assert.equal(inkOn('#101312'), '#ffffff');
});
