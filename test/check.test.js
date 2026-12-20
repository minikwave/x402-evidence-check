import { test } from "node:test";
import assert from "node:assert/strict";
import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from "viem";
import { checkX402Settlement } from "../src/index.js";
import { createServer } from "../server.js";

const payer = "0x" + "1".repeat(40);
const payee = "0x" + "2".repeat(40);
const transactionHash = "0x" + "3".repeat(64);
const input = { transactionHash, expectedPayer: payer, expectedPayee: payee, expectedAmountMinor: "1000000" };
const abi = [parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)")];
const log = {
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  topics: encodeEventTopics({ abi, eventName: "Transfer", args: { from: payer, to: payee } }),
  data: encodeAbiParameters([{ type: "uint256" }], [1000000n]),
};
const receipt = { status: "success", transactionHash, logs: [log] };
const reader = (result) => ({ getTransactionReceipt: async () => result });
const success = reader(receipt);

for (const [name, changes, reason] of [
  ["matching Transfer", {}, "ok"],
  ["one minor unit off", { expectedAmountMinor: "1000001" }, "transfer_mismatch"],
  ["wrong payee", { expectedPayee: payer }, "transfer_mismatch"],
  ["wrong payer", { expectedPayer: payee }, "transfer_mismatch"],
  ["zero", { expectedAmountMinor: "0" }, "invalid_request"],
  ["number", { expectedAmountMinor: 1000000 }, "invalid_request"],
  ["malformed address", { expectedPayer: "0xff" }, "invalid_request"],
  ["sample", { transactionHash: "0x" + "0".repeat(64) }, "demo_placeholder"],
  ["Solana", { network: "solana" }, "unsupported_network"],
  ["wrong chain", { network: "eip155:1" }, "unsupported_network"],
]) test(name, async () => {
  assert.deepEqual(await checkX402Settlement({ ...input, ...changes }, success),
    { verified: reason === "ok", reason });
});

for (const [name, result, reason] of [
  ["missing receipt", null, "pending_or_unknown"],
  ["reverted", { ...receipt, status: "reverted" }, "tx_not_success"],
  ["wrong tx", { ...receipt, transactionHash: "0x" + "f".repeat(64) }, "lookup_failed"],
  ["wrong token", { ...receipt, logs: [{ ...log, address: payer }] }, "transfer_mismatch"],
  ["undecodable", { ...receipt, logs: [{ ...log, data: "0x" }] }, "invalid_receipt"],
  ["removed", { ...receipt, logs: [{ ...log, removed: true }] }, "invalid_receipt"],
]) test(name, async () => {
  assert.deepEqual(await checkX402Settlement(input, reader(result)), { verified: false, reason });
});

for (const [name, reason] of [["TransactionReceiptNotFoundError", "pending_or_unknown"],
  ["TimeoutError", "timeout"], ["HttpRequestError", "lookup_failed"]]) test(name, async () => {
  const fake = { getTransactionReceipt: async () => { throw Object.assign(new Error(), { name }); } };
  assert.deepEqual(await checkX402Settlement(input, fake), { verified: false, reason });
});

test("local HTTP service and sample, success, mismatch, pending and errors", async (t) => {
  let next = receipt;
  const server = createServer({ getTransactionReceipt: async () => next });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  assert.equal((await (await fetch(base + "/health")).json()).status, "ok");
  assert.match(await (await fetch(base)).text(), /Solana/);
  async function check(fields, status, reason) {
    const response = await fetch(base + "/check", {
      method: "POST", body: JSON.stringify({ ...input, ...fields }),
    });
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { verified: reason === "ok", reason });
  }
  await check({}, 200, "ok");
  await check({ expectedAmountMinor: "1000001" }, 200, "transfer_mismatch");
  await check({ network: "solana" }, 400, "unsupported_network");
  await check({ transactionHash: "0x" + "0".repeat(64) }, 200, "demo_placeholder");
  next = null;
  await check({}, 200, "pending_or_unknown");
  next = { ...receipt, logs: null };
  await check({}, 503, "lookup_failed");
});
