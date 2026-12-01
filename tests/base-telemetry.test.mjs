import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const script = readFileSync(
  new URL("../public/ws-base-telemetry.js", import.meta.url),
  "utf8",
);

test("retired BASE collector performs no network or browser activity", () => {
  let requests = 0;
  const context = {
    fetch: () => {
      requests += 1;
    },
  };

  runInNewContext(script, context);
  assert.equal(requests, 0);
  assert.deepEqual(Object.keys(context), ["fetch"]);
  assert.match(script, /INSIGHT collection is closed/);
});
