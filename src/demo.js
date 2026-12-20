import { encodeAbiParameters, encodeEventTopics, parseAbiItem } from "viem";
import { checkX402Settlement } from "./index.js";

// Public examples contain no order references, live input or network reads.
const payer = "0x" + "1".repeat(40);
const payee = "0x" + "2".repeat(40);
const transactionHash = "0x" + "a".repeat(64);
const abi = [parseAbiItem("event Transfer(address indexed from, address indexed to, uint256 value)")];
const log = {
  address: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  topics: encodeEventTopics({abi, eventName: "Transfer", args: {from: payer, to: payee}}),
  data: encodeAbiParameters([{type: "uint256"}], [1000000n]),
};
const sample = {status: "success", transactionHash, logs: [log]};

export async function runDemo(body) {
  if (!body || typeof body !== "object" || Object.keys(body).length !== 1 ||
      !["match", "mismatch", "pending"].includes(body.scenario)) {
    return { demo: true, verified: false, reason: "invalid_request" };
  }
  const {scenario} = body;
  const expectedAmountMinor = scenario === "mismatch" ? "1000001" : "1000000";
  const pending = scenario === "pending";
  const check = await checkX402Settlement({
    transactionHash, expectedPayer:payer, expectedPayee:payee, expectedAmountMinor,
  }, {getTransactionReceipt:async () => pending ? null : sample});

  // Do not emit a top-level verified=true which an external integrator could mistake for settlement.
  return {demo: true, scenario, reason: check.reason, sampleMatched: check.verified,
    expectedAmountMinor, observedAmountMinor: pending ? null : "1000000"};
}
