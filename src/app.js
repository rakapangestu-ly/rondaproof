'use strict';
const L = window.RondaProof, $ = id => document.getElementById(id);
const HORIZON = 'https://horizon-testnet.stellar.org';
let circle = null, lastStatus = null;
// Verified demo (see testnet-proof.json): real testnet payments, memos RP:DEMO1:R1:M0/M1
const DEMO = { id: 'DEMO1', organizer: 'GBKJFMKJX45CKK6LUWAPRBZ4KJHB2IFAEUP2PEDW7NOKBBF2AKM5TNJR',
               amountXlm: 5, members: ['Member 0 (demo)', 'Member 1 (demo)'] };
function readForm() {
  const c = { id: $('cid').value.trim().toUpperCase(), organizer: $('organizer').value.trim(),
    amountXlm: Number($('amount').value),
    members: $('members').value.split('\n').map(s => s.trim()).filter(Boolean) };
  if (!L.isValidStellarAddress(c.organizer)) throw new Error('Organizer address is not a valid Stellar address (checksum failed).');
  if (!c.members.length || !(c.amountXlm > 0)) throw new Error('Add members and a positive amount.');
  return c;
}
$('create').onclick = () => { try {
  circle = readForm();
  const url = location.href.split('#')[0] + '#' + L.encodeCircle(circle);
  $('share').innerHTML = `Share this link with members: <a href="${url}">${url}</a>`;
  history.replaceState(null, '', url); verify();
} catch (e) { $('share').textContent = '⚠ ' + e.message; } };
$('demo').onclick = () => { circle = DEMO; $('cid').value = DEMO.id; $('organizer').value = DEMO.organizer;
  $('amount').value = DEMO.amountXlm; $('members').value = DEMO.members.join('\n'); verify(); };
async function fetchPaymentsWithMemo(organizer) {
  // Horizon payments endpoint has no memo field; join with transactions for memo.
  const [pays, txs] = await Promise.all([
    fetch(`${HORIZON}/accounts/${organizer}/payments?limit=100&order=desc`).then(r => r.json()),
    fetch(`${HORIZON}/accounts/${organizer}/transactions?limit=100&order=desc`).then(r => r.json())]);
  const memoByHash = {}; (txs._embedded?.records || []).forEach(t => memoByHash[t.hash] = t.memo);
  return (pays._embedded?.records || []).map(p => ({ ...p, memo: memoByHash[p.transaction_hash] }));
}
async function verify() {
  try {
    if (!circle) circle = readForm();
    $('status').textContent = 'Querying Horizon testnet…';
    const payments = await fetchPaymentsWithMemo(circle.organizer);
    lastStatus = L.contributionStatus(circle, Number($('round').value), payments);
    const s = lastStatus;
    $('status').innerHTML =
      `<p><strong>${s.paidCount}/${s.memberCount} paid</strong> · collected ${s.collectedXlm}/${s.expectedXlm} XLM (testnet)
       · this round's recipient: <strong>${s.recipient}</strong>${s.complete ? ' · ✅ round complete' : ''}</p>
       <table><tr><th>Member</th><th>Memo</th><th>Status</th><th>Proof</th><th></th></tr>
       ${s.rows.map(r => `<tr><td>${r.member}</td><td><code>${r.memo}</code></td>
         <td>${r.paid ? '✅ paid' : '⏳ unpaid'}</td>
         <td>${r.txHash ? `<a target="_blank" href="https://stellar.expert/explorer/testnet/tx/${r.txHash}">${r.txHash.slice(0, 10)}…</a>` : '—'}</td>
         <td>${r.paid ? '' : `<button data-pay="${r.memberIndex}">Pay</button>`}</td></tr>`).join('')}</table>`;
    $('csv').hidden = false;
    document.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => showPay(Number(b.dataset.pay)));
  } catch (e) { $('status').textContent = '⚠ ' + e.message; }
}
$('verify').onclick = verify;
function showPay(i) {
  const memo = L.memoFor(circle.id, Number($('round').value), i);
  const uri = L.sep7PayUri({ destination: circle.organizer, amountXlm: circle.amountXlm, memo });
  $('paybox').innerHTML = `<p>${circle.members[i]} pays ${circle.amountXlm} XLM (testnet), memo <code>${memo}</code></p>
    <p><a href="${uri}">${uri}</a></p>
    <button id="demopay">Pay with throwaway demo account (Friendbot)</button> <span id="paymsg"></span>`;
  $('demopay').onclick = () => demoPay(memo);
}
async function demoPay(memo) {
  const msg = $('paymsg'); msg.textContent = 'Loading Stellar SDK…';
  try {
    await loadScript('https://cdn.jsdelivr.net/npm/@stellar/stellar-sdk@13.1.0/dist/stellar-sdk.min.js');
    const S = window.StellarSdk, kp = S.Keypair.random();
    msg.textContent = 'Funding demo account via Friendbot…';
    await fetch('https://friendbot.stellar.org?addr=' + kp.publicKey);
    const server = new S.Horizon.Server(HORIZON);
    const acct = await server.loadAccount(kp.publicKey);
    const tx = new S.TransactionBuilder(acct, { fee: '100', networkPassphrase: S.Networks.TESTNET })
      .addMemo(S.Memo.text(memo))
      .addOperation(S.Operation.payment({ destination: circle.organizer,
        asset: S.Asset.native(), amount: String(circle.amountXlm) }))
      .setTimeout(60).build();
    tx.sign(kp); msg.textContent = 'Submitting…';
    const res = await server.submitTransaction(tx);
    msg.innerHTML = `✅ Paid. <a target="_blank" href="https://stellar.expert/explorer/testnet/tx/${res.hash}">${res.hash.slice(0, 12)}…</a>`;
    setTimeout(verify, 3000);
  } catch (e) { msg.textContent = '⚠ Demo payer failed (network/CDN): ' + e.message + ' — use the SEP-7 URI or scripts/testnet_demo.py instead.'; }
}
function loadScript(src) { return new Promise((res, rej) => {
  const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
$('csv').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([L.toCsv(lastStatus)], { type: 'text/csv' }));
  a.download = `rondaproof-${circle.id}-round${lastStatus.round}.csv`; a.click();
};
if (location.hash.length > 1) { try { circle = L.decodeCircle(location.hash.slice(1));
  $('cid').value = circle.id; $('organizer').value = circle.organizer;
  $('amount').value = circle.amountXlm; $('members').value = circle.members.join('\n'); verify();
} catch (e) { $('status').textContent = '⚠ Bad circle link: ' + e.message; } }
