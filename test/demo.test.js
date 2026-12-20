import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "../server.js";

test("hosted demo accepts only the three fixture selectors, never a real lookup", async t => {
  let calls = 0;
  const service = createServer({ getTransactionReceipt: async () => { calls++; } }, {demo:true});
  await new Promise(resolve => service.listen(0, "127.0.0.1", resolve));
  t.after(() => service.close());
  const base = "http://127.0.0.1:" + service.address().port;
  const html = await (await fetch(base)).text();
  assert.match(html, /Simulation only/);
  assert.doesNotMatch(html, /<input|<form|<textarea/i);
  const health = await (await fetch(base + "/health")).json();
  assert.equal(health.mode, "demo");
  const check = data => fetch(base + "/check", {method:"POST", body:JSON.stringify(data)});
  for (const [scenario, reason] of [["match", "ok"],["mismatch","transfer_mismatch"],["pending","pending_or_unknown"]]) {
    const res = await check({scenario});
    assert.equal(res.status,200);
    const json = await res.json();
    assert.equal(json.demo,true);
    assert.equal(json.reason,reason);
    assert.equal(json.sampleMatched,scenario === "match");
    assert.equal(json.verified,undefined);
  }
  for (const data of [{}, null, {scenario:"live"}, {scenario:"match", transactionHash:"dummy"}]) {
    assert.equal((await check(data)).status,400);
  }
  assert.equal((await check({foo:"a".repeat(200)})).status,413);
  assert.equal(calls,0);
});
