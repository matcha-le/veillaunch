// VeilLaunch core: commit-reveal sealed-bid auction logic (no wallet, no funds).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('crypto'));
  else root.VeilCore = factory(null);
})(typeof self !== 'undefined' ? self : this, function (nodeCrypto) {
  async function sha256Hex(text) {
    if (nodeCrypto) return nodeCrypto.createHash('sha256').update(text).digest('hex');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function randomSalt() {
    if (nodeCrypto) return nodeCrypto.randomBytes(16).toString('hex');
    return [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  // Commitment binds bidder + amount + salt; amount stays hidden until reveal.
  async function commit(bidder, amount, salt) {
    if (!bidder || !(amount > 0)) throw new Error('bidder and positive amount required');
    salt = salt || randomSalt();
    const hash = await sha256Hex(`veillaunch:v1:${bidder}:${amount}:${salt}`);
    return { bidder, hash, salt, amount };
  }
  async function verifyReveal(commitment, amount, salt) {
    const hash = await sha256Hex(`veillaunch:v1:${commitment.bidder}:${amount}:${salt}`);
    return hash === commitment.hash;
  }
  // Winner = highest verified reveal; ties break by earliest commitment.
  async function settle(commitments, reveals) {
    const verified = [];
    for (let i = 0; i < commitments.length; i++) {
      const r = reveals.find(x => x.bidder === commitments[i].bidder);
      if (!r) continue;
      if (await verifyReveal(commitments[i], r.amount, r.salt))
        verified.push({ bidder: r.bidder, amount: r.amount, order: i });
    }
    verified.sort((a, b) => b.amount - a.amount || a.order - b.order);
    return { winner: verified[0] || null, verified, rejected: commitments.length - verified.length };
  }
  return { sha256Hex, randomSalt, commit, verifyReveal, settle };
});
