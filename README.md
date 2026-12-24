# Check a Base USDC transfer

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE) [![Version: 0.1.0](https://img.shields.io/badge/version-0.1.0-blue.svg)](package.json)

Compare one transaction receipt with the expected sender, recipient and amount using the Base USDC contract. This read-only tool does not initiate payments. It does not establish finality, ledger reconciliation, whether a transfer has already been used for another order, or permission to fulfill an order.

## Local use

```sh
npm ci
npm test
npm start
```

Open http://localhost:3000. The sample button fills in placeholders and never queries an RPC. Tests use synthetic logs and local HTTP only.

## Public demo (synthetic only)

<https://x402-evidence-check-production.up.railway.app> runs the same `node server.js --demo` mode on Railway. The buttons send `{"scenario":"match"}`, `{"scenario":"mismatch"}` or `{"scenario":"pending"}` to `POST /check`. It decodes synthetic logs in memory, makes no RPC call, stores no order data and labels every answer `demo: true`. `GET /health` reports `mode`, `network` and the deployed commit.

## API

POST JSON to `/check`. Use `transactionHash` (32-byte hex), `expectedPayer`, `expectedPayee` (20-byte nonzero hex addresses) and `expectedAmountMinor` (positive decimal string, e.g. `"1000000"` for 1 USDC). The optional `network` defaults to `eip155:8453`, the only supported chain. Solana is unsupported.

| HTTP | reason | Meaning |
| --- | --- | --- |
| 200 | ok | A matching Transfer was found in a successful receipt. Only this outcome has verified=true. |
| 200 | transfer_mismatch | No matching Base USDC log was found. Check the details. |
| 200 | tx_not_success | The transaction reverted. |
| 200 | pending_or_unknown | No receipt yet. Check the same transaction later. |
| 200 | demo_placeholder | Sample only. No RPC was attempted. |
| 400 / 413 | invalid_request, unsupported_network | Correct the request before retrying. |
| 503 | timeout, lookup_failed, invalid_receipt | Inconclusive result. Retry the lookup or review manually. |

Never use an inconclusive response to trigger another payment. A retry means a status lookup on the existing hash. Integrators must enforce order idempotency and ledger reconciliation separately.

## Deployment

Docker and Railway both run `node server.js --demo` on `PORT` (default 3000). The public deployment is <https://x402-evidence-check-production.up.railway.app>. This public mode accepts only a single JSON property on `POST /check`, such as `{"scenario":"match"}`, `{"scenario":"mismatch"}` or `{"scenario":"pending"}`. It rejects transaction details. It decodes synthetic logs in memory, has no payment or remote lookup path and stores no order data. Every successful response is labeled as a demo. Do not consume demo responses as evidence for any order.

`GET /health` reports process readiness, mode, supported network and `RAILWAY_GIT_COMMIT_SHA` where available. Compare the commit to the deployed revision. Health does not test RPC availability. Use `npm start` for the local lookup mode described above.

## Related

- [arc-evidence-check](https://github.com/minikwave/arc-evidence-check) — Arc USDC counterpart (ERC-20 + EIP-7708 emitter pairing, five-state model)

## License

MIT — see [LICENSE](LICENSE).
