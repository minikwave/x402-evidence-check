import { createPublicClient, http, parseAbiItem } from "viem";
import { base } from "viem/chains";

const USDC_TRANSFER = parseAbiItem(
  "event Transfer(address indexed from, address indexed to, uint256 value)"
);

export async function checkX402Settlement({
  transactionHash,
  expectedPayer,
  expectedPayee,
  expectedAmountMinor,
  network = "eip155:8453",
}) {
  const client = createPublicClient({ chain: base, transport: http() });
  const receipt = await client.getTransactionReceipt({ hash: transactionHash });

  if (!receipt || receipt.status !== "success") {
    return { verified: false, reason: "tx_not_success" };
  }

  const usdc = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
  const transfers = receipt.logs
    .filter((l) => l.address.toLowerCase() === usdc.toLowerCase())
    .map((l) => {
      try {
        return client.decodeEventLog({ abi: [USDC_TRANSFER], data: l.data, topics: l.topics });
      } catch {
        return null;
      }
    })
    .filter(Boolean);

  const matched = transfers.some(
    (t) =>
      t.args.from.toLowerCase() === expectedPayer.toLowerCase() &&
      t.args.to.toLowerCase() === expectedPayee.toLowerCase() &&
      t.args.value.toString() === expectedAmountMinor
  );

  return {
    verified: matched,
    reason: matched ? "ok" : "transfer_mismatch",
  };
}
