const test = require('node:test');
const assert = require('node:assert/strict');
const { Courant, digest } = require('../src/courant');

test('une remise entière produit une preuve sans conserver le contenu', () => {
  const app = new Courant();
  const sent = app.dispatch({ from: 'Matteo', to: 'Nova', route: 'quai', payload: 'secret' });
  const received = app.acknowledge(sent.id, 'secret');
  assert.equal(received.status, 'delivered');
  assert.equal(received.payloadHash, digest('secret'));
  assert.ok(received.receiptProof);
  assert.equal(JSON.stringify(app.export()).includes('secret'), false);
});

test('une altération est visible', () => {
  const app = new Courant();
  const sent = app.dispatch({ from: 'A', to: 'B', route: 'pont', payload: { n: 1 } });
  assert.equal(app.acknowledge(sent.id, { n: 2 }).status, 'corrupted');
});

test('une absence de remise devient une perte à l’échéance', () => {
  let now = new Date('2042-01-01T10:00:00Z');
  const app = new Courant({ clock: () => now, timeoutMinutes: 60 });
  app.dispatch({ from: 'A', to: 'B', route: 'canal', payload: 'x' });
  now = new Date('2042-01-01T11:00:00Z');
  assert.equal(app.inspect().transmissions[0].status, 'lost');
  assert.equal(app.events.at(-1).type, 'timeout');
});

test('les routes sont agrégées sans révéler les contenus', () => {
  const app = new Courant();
  app.dispatch({ from: 'A', to: 'B', route: 'canal', payload: 'x' });
  app.dispatch({ from: 'A', to: 'B', route: 'canal', payload: 'y' });
  const map = app.map();
  assert.equal(map.routes[0].total, 2);
  assert.equal(map.routes[0].inTransit, 2);
});
