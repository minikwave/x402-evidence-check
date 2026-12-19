# Check if a payment went through

This tool tells you whether a USDC payment on Base actually happened.

You give it a transaction and the expected details. It checks the blockchain and says yes or no.

**Who this is for**
- Anyone who needs to confirm a payment without reading code
- Teams using SoftPay or x402 who want an independent check
- Developers who want a small verification library

SoftPay handles the payment. This tool only checks the result.  
It does not change how SoftPay or SoftAgent work.

## Try it in your browser

```bash
npm install
npm start
```

Open http://localhost:3000  
Paste a transaction hash and the expected payer, payee, and amount.  
Or click **Try with sample values**.  
You'll see a clear "Payment confirmed" or "Payment not confirmed".

## What the result means

- **Payment confirmed** — the transfer matches what you expected
- **Payment not confirmed** — something doesn't match (wrong amount, wrong address, or transaction failed)

## For developers

Library and API details are in the code. Amount is always a string. No SoftAgent or SoftPay installation required.

Deployable on Railway.

If zero-knowledge proofs are considered later, see [Where ZK Could Fit](https://github.com/minikwave/blockwave-modules/blob/main/docs/zk-placement.md). ZK is not required for current checks.

See also: [blockwave-modules](https://github.com/minikwave/blockwave-modules)
