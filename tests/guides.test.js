// Cake Factory – Sweet Automation · © 2026 Brakeco Games
// The "Show me how" lines must really work, loops are detected, and rejections
// say which half is wrong.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core/Game.js';
import { ORDER_DEFS } from '../src/gameplay/OrderDefs.js';
import { diagnoseMismatch } from '../src/gameplay/Diagnose.js';
import { parseCakeKey } from '../src/cakes/CakeSerializer.js';
import { DIR } from '../src/simulation/Grid.js';
import { SIM } from '../src/core/Config.js';

const { E, S, N } = DIR;

/** Fresh game at `orderId`, empty floor, plenty of money. */
function setup(orderId) {
  const g = new Game();
  g.tutorial.skip();
  g.orders.index = ORDER_DEFS.findIndex((o) => o.id === orderId);
  g.economy.money = 9000;
  for (const e of [...g.sim.entities.values()]) g.removeEntity(e.id);
  const fails = [];
  g.bus.on('actionFailed', (r) => fails.push(r));
  return { g, fails };
}
const oven = (g, x, y, f) => g.configureMachine(g.buildMachine('oven', x, y, E).entity.id, 'flavor', f);
function runToCompletion(g, maxSeconds = 120) {
  const rej = [];
  g.bus.on('delivered', (ev) => { if (!ev.accepted) rej.push(ev.reason); });
  const start = g.orders.index;
  for (let t = 0; t < maxSeconds * SIM.TICK_RATE && g.orders.index === start; t++) g.fixedUpdate();
  return { done: g.orders.index > start, rej };
}

// The same layouts the guides in src/ui/Guides.js draw.
const LINES = {
  o4_half_moon(g) {
    oven(g, 2, 6, 'vanilla'); g.buildBeltPath([{ x: 3, y: 6, dir: E }]); g.buildMachine('cutter', 4, 6, E);
    g.buildMachine('trash', 5, 7, 0); g.buildBeltPath([{ x: 5, y: 6, dir: E }, { x: 6, y: 6, dir: E }]); g.buildMachine('delivery', 7, 5, 0);
  },
  o3_half_and_half(g) {
    oven(g, 2, 6, 'vanilla'); g.buildBeltPath([{ x: 3, y: 6, dir: E }]); g.buildMachine('cutter', 4, 6, E);
    g.buildBeltPath([{ x: 5, y: 6, dir: E }, { x: 6, y: 6, dir: S }, { x: 6, y: 7, dir: E }]); g.buildMachine('trash', 5, 7, 0);
    oven(g, 2, 9, 'chocolate'); g.buildBeltPath([{ x: 3, y: 9, dir: E }]); g.buildMachine('cutter', 4, 9, E);
    g.buildMachine('trash', 5, 9, 0);
    g.buildBeltPath([{ x: 5, y: 10, dir: E }, { x: 6, y: 10, dir: N }, { x: 6, y: 9, dir: N }, { x: 6, y: 8, dir: E }]);
    g.buildMachine('combiner', 7, 7, E); g.buildBeltPath([{ x: 8, y: 7, dir: E }]); g.buildMachine('delivery', 9, 7, 0);
  },
  o6_sunrise(g) {
    oven(g, 2, 6, 'chocolate'); g.buildBeltPath([{ x: 3, y: 6, dir: E }]); g.buildMachine('cutter', 4, 6, E);
    g.buildMachine('trash', 5, 7, 0); g.buildBeltPath([{ x: 5, y: 6, dir: E }]); g.buildMachine('rotator', 6, 6, E);
    g.buildBeltPath([{ x: 7, y: 6, dir: S }, { x: 7, y: 7, dir: E }]);
    oven(g, 2, 9, 'vanilla'); g.buildBeltPath([{ x: 3, y: 9, dir: E }]); g.buildMachine('cutter', 4, 9, E);
    g.buildMachine('trash', 5, 9, 0); g.buildBeltPath([{ x: 5, y: 10, dir: E }]); g.buildMachine('rotator', 6, 10, E);
    g.buildBeltPath([{ x: 7, y: 10, dir: N }, { x: 7, y: 9, dir: N }, { x: 7, y: 8, dir: E }]);
    g.buildMachine('combiner', 8, 7, E); g.buildBeltPath([{ x: 9, y: 7, dir: E }]); g.buildMachine('delivery', 10, 7, 0);
  },
};

for (const [id, build] of Object.entries(LINES)) {
  test(`guide line for ${id} completes the order without a single rejection`, () => {
    const { g, fails } = setup(id);
    build(g);
    assert.deepEqual(fails, [], 'every part could be built');
    const { done, rej } = runToCompletion(g);
    assert.ok(done, `${id} completed`);
    assert.deepEqual(rej, []);
  });
}

test('every guide in the UI has a tested line', async () => {
  // Guides.js draws SVG with DOM-free string code, so it can be imported here.
  const { GUIDES } = await import('../src/ui/Guides.js');
  for (const id of Object.keys(GUIDES)) assert.ok(LINES[id], `no tested line for guide ${id}`);
});

test('belt loops are detected (leftover halves would circle forever)', () => {
  const { g } = setup('o3_half_and_half');
  assert.equal(g.sim.beltLoopCount(), 0);
  // A straight line is not a loop.
  g.buildBeltPath([3, 4, 5, 6].map((x) => ({ x, y: 3, dir: E })));
  assert.equal(g.sim.beltLoopCount(), 0);
  // A 3×3 ring is: 8 belts.
  g.buildBeltPath([
    { x: 10, y: 10, dir: E }, { x: 11, y: 10, dir: E }, { x: 12, y: 10, dir: S }, { x: 12, y: 11, dir: S },
    { x: 12, y: 12, dir: DIR.W }, { x: 11, y: 12, dir: DIR.W }, { x: 10, y: 12, dir: N }, { x: 10, y: 11, dir: N },
  ]);
  assert.equal(g.sim.beltLoopCount(), 8);
});

test('two halves of the same flavor glued together: the reason names the wrong half and the trash bin', () => {
  const k = (f) => `${f}:_:_`;
  const want = parseCakeKey([k('vanilla'), k('chocolate'), k('chocolate'), k('vanilla')].join(','));
  const vv = parseCakeKey(Array(4).fill(k('vanilla')).join(','));
  const msg = diagnoseMismatch(vv, want);
  assert.match(msg, /right half is Vanilla, it must be Chocolate/);
  assert.match(msg, /R-exit half of the cutter fed by the chocolate oven/);
  assert.match(msg, /Trash Bin/);
});

test('brown frosting on vanilla is not chocolate cake: the reason says the flavor comes from the oven', () => {
  const want = parseCakeKey(['vanilla:_:_', 'chocolate:_:_', 'chocolate:_:_', 'vanilla:_:_'].join(','));
  const frosted = parseCakeKey(['vanilla:_:_', 'vanilla:brown:_', 'vanilla:brown:_', 'vanilla:_:_'].join(','));
  const msg = diagnoseMismatch(frosted, want);
  assert.match(msg, /vanilla cake with brown frosting – frosting does not change the flavor/);
  assert.match(msg, /Oven set to Chocolate/);
});
