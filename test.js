const assert = require('assert');
const { commit, verifyReveal, settle } = require('./core.js');
(async () => {
  const a = await commit('alice', 120);
  const b = await commit('bob', 200);
  const c = await commit('carol', 200);
  assert.strictEqual(await verifyReveal(a, 120, a.salt), true);
  assert.strictEqual(await verifyReveal(a, 999, a.salt), false, 'tampered amount must fail');
  assert.strictEqual(await verifyReveal(b, 200, 'wrong-salt'), false, 'wrong salt must fail');
  const r = await settle([a, b, c], [
    { bidder: 'alice', amount: 120, salt: a.salt },
    { bidder: 'bob', amount: 200, salt: b.salt },
    { bidder: 'carol', amount: 200, salt: c.salt },
  ]);
  assert.strictEqual(r.winner.bidder, 'bob', 'tie breaks to earliest commitment');
  const r2 = await settle([a, b], [{ bidder: 'alice', amount: 5000, salt: a.salt }]);
  assert.strictEqual(r2.winner, null, 'unverified reveal cannot win');
  assert.strictEqual(r2.rejected, 2);
  console.log('VeilLaunch tests: 6/6 passed');
})();
