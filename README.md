# RondaProof — transparent arisan & group savings on Stellar

**Stellar Hacks: Full Orbit entry** · Solo builder: **Raka Pangestu** (Garut, Indonesia) ·
AI-assisted development, disclosed · Runs on **Stellar testnet** (no real funds)

## The problem
*Arisan* — rotating group savings — is how millions of Indonesians save together:
every member contributes a fixed amount each round, one member takes the pot,
the recipient rotates. It runs on trust and a notebook. Disputes are constant:
"did you pay this round?", "whose turn is it?", "show me the proof."

## What RondaProof does
Turns each contribution into a verifiable Stellar payment:
1. Organizer creates a circle (members, amount, organizer address) → shareable link
   (circle encoded in the URL, no backend, no account).
2. Each member pays with memo `RP:<circle>:R<round>:M<member>` — via any wallet
   using the generated **SEP-0007** `web+stellar:pay` URI, or the zero-setup
   in-browser demo payer (throwaway testnet account + Friendbot).
3. Anyone opens the link and clicks **Verify**: the app queries **Horizon testnet**,
   joins payments with transaction memos, and shows paid/unpaid per member,
   collected vs expected, this round's rotation recipient, and a **tx-hash proof
   link** per payment. One click exports a CSV proof sheet.

## Verified on testnet (real transactions, 2026-12-23)
See `testnet-proof.json` — organizer + 2 members Friendbot-funded, both paid
5 XLM with memos `RP:DEMO1:R1:M0` / `RP:DEMO1:R1:M1`, then re-verified through
Horizon by the same matching logic the app uses (`complete: true, 10/10 XLM`).
- M0: `61458b313ac75c8204d1d5f8f697b32eced453cd33896de6a26552526422a28b`
- M1: `d3622ae453f649d81a7fa46fda534e13e19dee25dbb4e73659ccfc1d900b6149`
- Organizer: `GBKJFMKJX45CKK6LUWAPRBZ4KJHB2IFAEUP2PEDW7NOKBBF2AKM5TNJR`
- Explorer: https://stellar.expert/explorer/testnet/tx/61458b313ac75c8204d1d5f8f697b32eced453cd33896de6a26552526422a28b

## Run it (judges: one command)
```bash
npm start          # python3 -m http.server 8000 → open http://localhost:8000
                   # click "Load verified demo circle" → "Verify contributions on-chain"
npm test           # 5 unit tests (StrKey CRC16, memo, rotation, matching, SEP-7)
```
Reproduce the on-chain proof from scratch (testnet only, secrets ephemeral, never saved):
```bash
pip install stellar-sdk requests && python3 scripts/testnet_demo.py
```

## How Stellar is used
| Piece | Implementation |
|---|---|
| Network | Testnet, passphrase explicit; mainnet switch = config change (not done — no real funds in hackathon) |
| Horizon | `horizon-testnet.stellar.org` payments + transactions join for memo verification |
| Payments | Native XLM payment ops with text memo (≤28 bytes enforced in code) |
| SEP-0007 | `web+stellar:pay?...` URIs for any wallet |
| Friendbot | Funds throwaway demo payer + script accounts |
| Address safety | Full StrKey validation incl. CRC16-XModem checksum before any URI is built |

## Honest limits
Testnet only; native XLM only (no USDC trustlines yet); organizer is custodian of
the pot (no Soroban escrow contract yet — the roadmap item); memo matching assumes
members pay the exact amount (partial payments show as unpaid, by design).
No users/traction claimed — built during the hackathon window.
