import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

import { MultiplayerClient } from '../src/net/MultiplayerClient.js';

const tick = () => new Promise(r => setImmediate(r));

/** Cliente com Socket.io e /health de mentira: o servidor está acordado e o teste decide o que ele responde. */
function setup(t) {
  const sockets = [];
  globalThis.location = { search: '?server=http://servidor.test', hostname: 'jogo.test' };
  globalThis.window = {
    io: () => {
      const handlers = {};
      const s = {
        closed: false, sent: [],
        on(ev, fn) { (handlers[ev] ??= []).push(fn); },
        once(ev, fn) { this.on(ev, fn); },
        emit(ev) { this.sent.push(ev); },
        close() { this.closed = true; s.fire('disconnect'); },
        fire(ev, data) { for (const fn of handlers[ev] ?? []) fn(data); },
      };
      sockets.push(s);
      return s;
    },
  };
  mock.method(globalThis, 'fetch', async () => ({ ok: true }));
  mock.timers.enable({ apis: ['setTimeout'] });
  t.after(() => { mock.timers.reset(); mock.restoreAll(); delete globalThis.window; delete globalThis.location; });
  const net = new MultiplayerClient({ getItem: () => null, setItem() {}, removeItem() {} });
  const start = () => {
    const call = { state: 'pendente' };
    net.connect('Ana').then(() => { call.state = 'ok'; }, (err) => { call.state = err.message; });
    return call;
  };
  return { net, sockets, start };
}

test('conexão: servidor que não responde ao hello vira erro, sem esperar para sempre', async (t) => {
  const { sockets, start } = setup(t);
  const call = start();
  await tick();
  sockets[0].fire('connect');
  assert.deepEqual(sockets[0].sent, ['hello']);
  mock.timers.tick(19000);
  await tick();
  assert.equal(call.state, 'pendente');
  mock.timers.tick(2000);
  await tick();
  assert.equal(call.state, 'Servidor não respondeu');
  assert.ok(sockets[0].closed);
});

test('conexão: avisa que acordou e está conectando (o contador não fica na tela)', async (t) => {
  const { net, start } = setup(t);
  let connecting = 0;
  net.on('connecting', () => connecting++);
  start();
  await tick();
  assert.equal(connecting, 1);
});

test('conexão: com o welcome, o limite não derruba ninguém depois', async (t) => {
  const { sockets, start } = setup(t);
  const call = start();
  await tick();
  sockets[0].fire('connect');
  sockets[0].fire('welcome', { profile: { nickname: 'Ana' }, catalog: {} });
  await tick();
  assert.equal(call.state, 'ok');
  mock.timers.tick(60000);
  assert.equal(sockets[0].closed, false);
});

test('conexão: erro na primeira tentativa deixa o Socket.io tentar de novo', async (t) => {
  const { sockets, start } = setup(t);
  const call = start();
  await tick();
  sockets[0].fire('connect_error', new Error('sem rede'));
  await tick();
  assert.equal(call.state, 'sem rede');
  mock.timers.tick(60000);
  assert.equal(sockets[0].closed, false);
});

test('conexão: tentar de novo não é derrubado pelo limite da tentativa antiga', async (t) => {
  const { sockets, start } = setup(t);
  const first = start();
  await tick();
  mock.timers.tick(15000);
  const second = start();
  await tick();
  mock.timers.tick(6000); // passa do limite da 1ª, não da 2ª
  await tick();
  assert.equal(first.state, 'pendente');
  assert.equal(second.state, 'pendente');
  assert.equal(sockets[1].closed, false);
});
