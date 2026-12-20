import { createPublicClient, decodeEventLog, http, parseAbiItem, toEventSelector } from "viem";
import { base } from "viem/chains";

const transfer = parseAbiItem(
  "event Transfer(address indexed from, address indexed to, uint256 value)"
);
const topic = toEventSelector(transfer);
const usdc = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const client = createPublicClient({
  chain: base, transport: http(undefined, { timeout: 8000, retryCount: 0 }),
});
const fail = reason => ({ verified: false, reason });
const address = value => typeof value === "string" && /^0x[\da-f]{40}$/i.test(value)
  && !/^0x0+$/i.test(value);

export async function checkX402Settlement(input, reader = client) {
  if (!input || typeof input !== "object") return fail("invalid_request");
  const {
    transactionHash, expectedPayer, expectedPayee, expectedAmountMinor, network = "eip155:8453",
  } = input;
  if (network !== "eip155:8453") return fail("unsupported_network");
  if (transactionHash === "0x" + "0".repeat(64)) return fail("demo_placeholder");
  if (typeof transactionHash !== "string" || !/^0x[\da-f]{64}$/i.test(transactionHash)
    || !address(expectedPayer) || !address(expectedPayee)
    || typeof expectedAmountMinor !== "string" || !/^[1-9]\d{0,77}$/.test(expectedAmountMinor)
    || BigInt(expectedAmountMinor) >= 2n ** 256n) return fail("invalid_request");

  let receipt;
  try {
    receipt = await reader.getTransactionReceipt({ hash: transactionHash });
  } catch (error) {
    if (error?.name === "TransactionReceiptNotFoundError") return fail("pending_or_unknown");
    if (error?.name === "TimeoutError" || error?.cause?.name === "TimeoutError") return fail("timeout");
    return fail("lookup_failed");
  }
  if (!receipt || receipt.status === "pending") return fail("pending_or_unknown");
  if (receipt.transactionHash?.toLowerCase() !== transactionHash.toLowerCase()) {
    return fail("lookup_failed");
  }
  if (receipt.status === "reverted") return fail("tx_not_success");
  if (receipt.status !== "success" || !Array.isArray(receipt.logs)) return fail("lookup_failed");

  let matched = false;
  try {
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== usdc || log.topics[0]?.toLowerCase() !== topic) continue;
      if (log.removed || log.topics.length !== 3 || !/^0x[\da-f]{64}$/i.test(log.data)) {
        return fail("invalid_receipt");
      }
      const { args } = decodeEventLog({ abi: [transfer], data: log.data, topics: log.topics });
      if (args.from.toLowerCase() === expectedPayer.toLowerCase()
        && args.to.toLowerCase() === expectedPayee.toLowerCase()
        && args.value.toString() === expectedAmountMinor) matched = true;
    }
  } catch {
    return fail("invalid_receipt");
  }
  return matched ? { verified: true, reason: "ok" } : fail("transfer_mismatch");
}
