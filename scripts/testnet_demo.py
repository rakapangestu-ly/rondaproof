#!/usr/bin/env python3
"""Real Stellar TESTNET demo: Friendbot-fund organizer + 2 members, members
pay the round contribution with RondaProof memos, verify via Horizon.
Writes ../testnet-proof.json with PUBLIC addresses + tx hashes only.
Secrets are ephemeral, never printed or saved. No mainnet, no real funds.
Requires: pip install stellar-sdk requests"""
import json, os, sys, time
import requests
from stellar_sdk import Asset, Keypair, Network, Server, TransactionBuilder

HORIZON = "https://horizon-testnet.stellar.org"
server = Server(HORIZON)

def fund(kp):
    for attempt in range(4):
        try:
            r = requests.get("https://friendbot.stellar.org", params={"addr": kp.public_key}, timeout=60)
            if r.status_code == 200: return r.json()["hash"]
            # already funded on a retry
            chk = requests.get(f"{HORIZON}/accounts/{kp.public_key}", timeout=30)
            if chk.status_code == 200: return "already-funded"
        except requests.RequestException:
            pass
        time.sleep(3 * (attempt + 1))
    raise RuntimeError("Friendbot funding failed after retries")

def pay(src_kp, dest, amount, memo):
    last = None
    for attempt in range(4):
        try:
            acct = server.load_account(src_kp.public_key)
            tx = (TransactionBuilder(acct, Network.TESTNET_NETWORK_PASSPHRASE, base_fee=100)
                  .add_text_memo(memo)
                  .append_payment_op(dest, Asset.native(), str(amount))
                  .set_timeout(120).build())
            tx.sign(src_kp)
            return server.submit_transaction(tx)["hash"]
        except Exception as e:  # transient Horizon timeout: rebuild with fresh sequence
            last = e; time.sleep(4 * (attempt + 1))
    raise last

def main():
    circle_id, amount = "DEMO1", "5"
    organizer, members = Keypair.random(), [Keypair.random(), Keypair.random()]
    proof = {"network": "Stellar testnet", "horizon": HORIZON, "circle_id": circle_id,
             "amount_xlm_per_member": amount, "organizer": organizer.public_key,
             "members": [m.public_key for m in members], "friendbot_hashes": {}, "contributions": []}
    proof["friendbot_hashes"]["organizer"] = fund(organizer)
    for i, m in enumerate(members):
        proof["friendbot_hashes"][f"member{i}"] = fund(m)
    for i, m in enumerate(members):
        memo = f"RP:{circle_id}:R1:M{i}"
        h = pay(m, organizer.public_key, amount, memo)
        proof["contributions"].append({"member_index": i, "memo": memo, "tx_hash": h,
            "explorer": f"https://stellar.expert/explorer/testnet/tx/{h}"})
        print(f"member{i} paid {amount} XLM memo={memo} tx={h}")
    time.sleep(3)
    r = requests.get(f"{HORIZON}/accounts/{organizer.public_key}/payments",
                     params={"limit": 20, "order": "desc"}, timeout=30); r.raise_for_status()
    seen = {p.get("transaction_hash") for p in r.json()["_embedded"]["records"]}
    proof["verified_via_horizon"] = all(c["tx_hash"] in seen for c in proof["contributions"])
    out = os.path.join(os.path.dirname(__file__), "..", "testnet-proof.json")
    json.dump(proof, open(out, "w"), indent=2)
    print(json.dumps(proof, indent=2))
    if not proof["verified_via_horizon"]: sys.exit("Horizon verification failed")

if __name__ == "__main__":
    main()
