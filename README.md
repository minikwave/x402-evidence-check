# x402 Evidence Check

Independent on-chain settlement verification for x402 payments.

After receiving a PAYMENT-RESPONSE or SoftPay receipt, confirm the USDC (or other asset) transfer matches expected payer, payee, and amount.

**Positioning**
- External tool. SoftAgent / SoftPay can consume the result as a public ref.
- SoftPay owns payment execution. This tool only verifies the on-chain result.
- Compatible with SoftPay's x402 exact adapter and CDP facilitator patterns.
- No SoftAgent or SoftPay core dependency.

Amount fields are always strings. Evidence is public refs only.

## Supported networks (current)
- Base (eip155:8453) — USDC via Transfer event
- Solana — sketch only (`src/solana.js`)

## Multi-asset note
The current implementation hardcodes Base USDC.  
To support EURC or other assets, pass the token contract address and filter logs by that address.

## Usage

```js
import { checkX402Settlement } from "./src/index.js";

const result = await checkX402Settlement({
  transactionHash: "0x...",
  expectedPayer: "0x...",
  expectedPayee: "0x...",
  expectedAmountMinor: "5000",
});
console.log(result.verified, result.reason);
```

## Railway deployment
This service can be deployed on Railway (aligned with the Soft* infrastructure principle).

- `railway.toml` and `Dockerfile` are included.
- No Aiven dependency (stateless verification).

See also: [verification-core](https://github.com/minikwave/verification-core) · [blockwave-modules](https://github.com/minikwave/blockwave-modules)
