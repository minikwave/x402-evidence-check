# x402 Evidence Check

Independent on-chain settlement verification for x402 payments.

After receiving a PAYMENT-RESPONSE or SoftPay receipt, confirm the USDC (or other asset) transfer matches expected payer, payee, and amount.

**Positioning**
- External tool. SoftAgent / SoftPay can consume the result as a public ref.
- SoftPay owns payment execution. This tool only verifies the on-chain result.
- Compatible with SoftPay's x402 exact adapter and CDP facilitator patterns.
- No SoftAgent or SoftPay core dependency.

Amount fields are always strings. Evidence is public refs only.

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
