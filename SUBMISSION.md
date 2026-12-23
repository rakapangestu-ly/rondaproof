# Stellar Hacks: Full Orbit — DoraHacks submission copy (ready to paste)
Deadline: 29 Dec 2026 20:00 UTC = 30 Dec 2026 03:00 WIB · Profile: hacker7797757

## Project name
RondaProof — Transparent Arisan & Group Savings on Stellar

## Tagline / short description
Arisan (rotating group savings) runs on trust and notebooks. RondaProof makes every
contribution a verifiable Stellar payment: memo-tagged, checked live via Horizon,
with tx-hash proof for every member — no backend, no spreadsheet disputes.

## Description (paste)
Millions of Indonesians save through arisan: fixed contributions each round, one
member takes the pot, the recipient rotates. The weak point is proof — who paid,
who hasn't, whose turn is it?

RondaProof: (1) organizer creates a circle (members, amount, organizer address) and
shares one link — the circle is encoded in the URL, zero backend; (2) each member
pays on Stellar with memo RP:<circle>:R<round>:M<member>, via a SEP-0007
web+stellar:pay URI in any wallet or the built-in zero-setup demo payer (throwaway
testnet account funded by Friendbot); (3) anyone clicks Verify — the app queries
Horizon, joins payments with transaction memos, and renders paid/unpaid per member,
collected vs expected, the round's rotation recipient, per-payment tx-hash explorer
links, and a CSV proof export.

Built solo by Raka Pangestu (Garut, Indonesia) during the hackathon, AI-assisted
(disclosed). Testnet only, no real funds. Honest limits: native XLM only,
organizer custodies the pot (Soroban escrow is the roadmap), exact-amount matching
by design. No traction claimed.

## Links / verification (fill repo URL after push)
- GitHub repo: https://github.com/rakapangestu-ly/rondaproof  ← CREATE + PUSH FIRST (see steps)
- Network: Stellar testnet · Horizon: https://horizon-testnet.stellar.org
- Organizer account: GBKJFMKJX45CKK6LUWAPRBZ4KJHB2IFAEUP2PEDW7NOKBBF2AKM5TNJR
- Contribution tx 1 (memo RP:DEMO1:R1:M0): 61458b313ac75c8204d1d5f8f697b32eced453cd33896de6a26552526422a28b
- Contribution tx 2 (memo RP:DEMO1:R1:M1): d3622ae453f649d81a7fa46fda534e13e19dee25dbb4e73659ccfc1d900b6149
- Explorer: https://stellar.expert/explorer/testnet/tx/61458b313ac75c8204d1d5f8f697b32eced453cd33896de6a26552526422a28b
- Run: `npm start` → http://localhost:8000 → "Load verified demo circle" → Verify. Tests: `npm test` (5 passing).

## Browser steps (parent agent)
1. GitHub (rakapangestu-ly): create PUBLIC repo `rondaproof`, push this folder
   (exclude nothing except secrets — there are none; testnet-proof.json is public data).
   Verify README renders, repo public. Optional: enable GitHub Pages for live demo link.
2. DoraHacks: open https://dorahacks.io/hackathon/stellar-hacks-full-orbit (confirm exact
   URL/deadline/rules on page), sign in as hacker7797757, confirm registered.
3. Submit project / BUIDL: paste copy above, repo URL, tx hashes; tags if offered:
   Payments / Social / Consumer. Demo video optional — skip unless Raka wants one.
4. Submit BEFORE 30 Dec 03:00 WIB; screenshot confirmation + submission URL; verify
   project page publicly shows repo + description.
5. If placed top 10: winner ID/selfie + W-8BEN within 14 days = Raka tap only then.

## Blockers / Raka tap
- GitHub push + DoraHacks submit need logged-in browser (parent). No payment/KYC now.
- If repo name taken, use `rondaproof-stellar` and update copy.
