/* RondaProof pure logic — shared by browser app and Node tests.
   No network, no secrets. Stellar testnet only in this build. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RondaProof = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function crc16xmodem(bytes) {
    let crc = 0x0000;
    for (const b of bytes) {
      crc ^= b << 8;
      for (let i = 0; i < 8; i++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
      crc &= 0xffff;
    }
    return crc;
  }
  function base32Decode(s) {
    let bits = 0, value = 0; const out = [];
    for (const ch of s) {
      const idx = B32.indexOf(ch); if (idx < 0) return null;
      value = (value << 5) | idx; bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 0xff); bits -= 8; }
    }
    return Uint8Array.from(out);
  }
  /* Stellar StrKey account id: 'G' + base32(version byte 0x30 || 32B key || CRC16 LE) = 56 chars */
  function isValidStellarAddress(addr) {
    if (typeof addr !== 'string' || !/^G[A-Z2-7]{55}$/.test(addr)) return false;
    const raw = base32Decode(addr); if (!raw || raw.length !== 35) return false;
    if (raw[0] !== 0x30) return false;
    const payload = raw.slice(0, 33);
    const expected = crc16xmodem(payload);
    const actual = raw[33] | (raw[34] << 8);
    return expected === actual;
  }
  function memoFor(circleId, round, memberIndex) {
    const id = String(circleId).replace(/[^A-Za-z0-9]/g, '').slice(0, 10).toUpperCase();
    if (!id) throw new Error('circleId required');
    const memo = `RP:${id}:R${round}:M${memberIndex}`;
    if (new TextEncoder().encode(memo).length > 28) throw new Error('memo exceeds Stellar 28-byte limit');
    return memo;
  }
  function parseMemo(memo) {
    const m = /^RP:([A-Z0-9]{1,10}):R(\d+):M(\d+)$/.exec(String(memo || ''));
    return m ? { circleId: m[1], round: Number(m[2]), memberIndex: Number(m[3]) } : null;
  }
  function rotationOrder(members, round) {
    if (!members.length) return [];
    const start = ((round - 1) % members.length + members.length) % members.length;
    return members.map((_, i) => members[(start + i) % members.length]);
  }
  function recipientForRound(members, round) { return rotationOrder(members, round)[0] || null; }
  /* payments: Horizon-shaped records {to, amount, asset_type, memo, transaction_hash, created_at} */
  function contributionStatus(circle, round, payments) {
    const rows = circle.members.map((member, i) => {
      const memo = memoFor(circle.id, round, i);
      const hit = (payments || []).find(p =>
        p.to === circle.organizer && p.asset_type === 'native' &&
        Math.abs(Number(p.amount) - Number(circle.amountXlm)) < 1e-7 && p.memo === memo);
      return { member, memberIndex: i, memo, paid: !!hit,
               txHash: hit ? hit.transaction_hash : null,
               paidAt: hit ? (hit.created_at || null) : null };
    });
    const paidCount = rows.filter(r => r.paid).length;
    return { round, rows, paidCount, memberCount: rows.length,
             complete: paidCount === rows.length && rows.length > 0,
             collectedXlm: paidCount * Number(circle.amountXlm),
             expectedXlm: rows.length * Number(circle.amountXlm),
             recipient: recipientForRound(circle.members, round) };
  }
  function sep7PayUri({ destination, amountXlm, memo, message }) {
    if (!isValidStellarAddress(destination)) throw new Error('invalid Stellar address');
    const q = new URLSearchParams({ destination, amount: String(amountXlm),
      memo, memo_type: 'MEMO_TEXT', msg: message || 'RondaProof contribution (testnet)' });
    return `web+stellar:pay?${q.toString()}`;
  }
  function encodeCircle(circle) {
    const json = JSON.stringify(circle);
    if (typeof Buffer !== 'undefined') return Buffer.from(json, 'utf8').toString('base64url');
    return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decodeCircle(s) {
    const json = typeof Buffer !== 'undefined'
      ? Buffer.from(s, 'base64url').toString('utf8')
      : decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
    const c = JSON.parse(json);
    if (!c.id || !isValidStellarAddress(c.organizer) || !Array.isArray(c.members) || !(Number(c.amountXlm) > 0))
      throw new Error('invalid circle payload');
    return c;
  }
  function toCsv(status) {
    const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return ['round,member,member_index,memo,paid,tx_hash,paid_at',
      ...status.rows.map(r => [status.round, esc(r.member), r.memberIndex, r.memo, r.paid, r.txHash || '', r.paidAt || ''].join(','))].join('\n');
  }
  return { crc16xmodem, isValidStellarAddress, memoFor, parseMemo, rotationOrder,
           recipientForRound, contributionStatus, sep7PayUri, encodeCircle, decodeCircle, toCsv };
});
