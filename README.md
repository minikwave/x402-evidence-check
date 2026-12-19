# x402 Evidence Check

Check whether a Base USDC transfer actually happened.

After a SoftPay receipt or an x402 PAYMENT-RESPONSE, confirm the on-chain transfer matches the expected payer, payee, and amount.

**What this is**
- An independent verification tool.
- SoftPay owns payment execution. This tool only checks the result.
- SoftAgent can use the result as a public evidence ref.
- No SoftAgent or SoftPay core dependency.

Amount is always a string. Evidence is public refs only.

## Try it now (Demo UI)

```bash
npm install
npm start
```

Open http://localhost:3000  
Fill in a transaction hash and the expected values. The page shows whether the settlement matches.

## API

- `GET /health` — `{ "status": "ok" }`
- `POST /check`
  ```json
  {
    "transactionHash": "0x...",
    "expectedPayer": "0x...",
    "expectedPayee": "0x...",
    "expectedAmountMinor": "5000"
  }
  ```
  Response: `{ "verified": true, "reason": "ok" }` or `{ "verified": false, "reason": "..." }`

## Library usage

```js
import { checkX402Settlement } from "./src/index.js";

const result = await checkX402Settlement({
  transactionHash: "0x...",
  expectedPayer: "0x...",
  expectedPayee: "0x...",
  expectedAmountMinor: "5000",
});
```

## Deploy
Ready for Railway (`railway.toml` + `Dockerfile` included).

See also: [verification-core](https://github.com/minikwave/verification-core) · [blockwave-modules](https://github.com/minikwave/blockwave-modules)
