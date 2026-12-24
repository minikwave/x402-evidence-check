# Contributing

This is a small, focused library for independent x402 settlement verification.

## Guidelines
- Keep dependencies minimal (viem for EVM).
- Amount is always a string.
- Do not add signing or custody logic.
- Add a fixture when supporting a new network.
- A proprietary payment or agent runtime core must not become a required dependency.
