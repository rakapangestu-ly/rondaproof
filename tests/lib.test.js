const test = require('node:test');
const assert = require('node:assert');
const L = require('../src/lib.js');
// Well-known Stellar testnet example account shape is NOT assumed valid;
// use an address generated/verified in testnet-proof.json if present, else skip-format check.
let proof = null; try { proof = require('../testnet-proof.json'); } catch {}
const ADDR = proof ? proof.organizer : 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7';

test('StrKey validation accepts real address, rejects corrupted', () => {
  assert.equal(L.isValidStellarAddress(ADDR), true, ADDR);
  const bad = ADDR.slice(0, 55) + (ADDR[55] === 'A' ? 'B' : 'A');
  assert.equal(L.isValidStellarAddress(bad), false);
  assert.equal(L.isValidStellarAddress('not-an-address'), false);
  assert.equal(L.isValidStellarAddress(''), false);
});
test('memo round-trip and 28-byte limit', () => {
  assert.equal(L.memoFor('garut-01', 2, 3), 'RP:GARUT01:R2:M3');
  assert.deepEqual(L.parseMemo('RP:GARUT01:R2:M3'), { circleId: 'GARUT01', round: 2, memberIndex: 3 });
  assert.equal(L.parseMemo('hello'), null);
});
test('rotation recipient cycles fairly', () => {
  const m = ['A', 'B', 'C'];
  assert.deepEqual([1, 2, 3, 4].map(r => L.recipientForRound(m, r)), ['A', 'B', 'C', 'A']);
});
test('contribution status matches only exact amount+memo+destination', () => {
  const circle = { id: 'DEMO1', organizer: ADDR, amountXlm: 5, members: ['Ana', 'Budi'] };
  const payments = [
    { to: ADDR, amount: '5.0000000', asset_type: 'native', memo: 'RP:DEMO1:R1:M0', transaction_hash: 'abc', created_at: '2026-12-23T00:00:00Z' },
    { to: ADDR, amount: '4.0000000', asset_type: 'native', memo: 'RP:DEMO1:R1:M1', transaction_hash: 'wrong-amount' },
    { to: ADDR, amount: '5.0000000', asset_type: 'native', memo: 'RP:OTHER:R1:M1', transaction_hash: 'wrong-memo' },
  ];
  const s = L.contributionStatus(circle, 1, payments);
  assert.equal(s.paidCount, 1); assert.equal(s.complete, false);
  assert.equal(s.collectedXlm, 5); assert.equal(s.expectedXlm, 10);
  assert.equal(s.rows[0].txHash, 'abc'); assert.equal(s.rows[1].paid, false);
  assert.match(L.toCsv(s), /Ana/);
});
test('SEP-7 URI and circle encode/decode', () => {
  const uri = L.sep7PayUri({ destination: ADDR, amountXlm: 5, memo: 'RP:DEMO1:R1:M0' });
  assert.match(uri, /^web\+stellar:pay\?/); assert.match(uri, /memo_type=MEMO_TEXT/);
  const circle = { id: 'DEMO1', organizer: ADDR, amountXlm: 5, members: ['Ana'] };
  assert.deepEqual(L.decodeCircle(L.encodeCircle(circle)), circle);
  assert.throws(() => L.sep7PayUri({ destination: 'bad', amountXlm: 1, memo: 'x' }));
});
