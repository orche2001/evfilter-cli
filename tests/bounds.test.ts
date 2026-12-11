import test from "node:test";
import assert from "node:assert/strict";

import { buildFilters, chunkWindow, FilterError, toHex } from "../src/filter.ts";

test("single block window yields one filter", () => {
  const filters = buildFilters({ fromBlock: 7, toBlock: 7 }, [], [], 100);
  assert.equal(filters.length, 1);
  assert.equal(filters[0].fromBlock, "0x7");
  assert.equal(filters[0].toBlock, "0x7");
});

test("chunk size larger than the window is fine", () => {
  const chunks = chunkWindow({ fromBlock: 100, toBlock: 120 }, 5000);
  assert.deepEqual(chunks, [{ fromBlock: 100, toBlock: 120 }]);
});

test("chunk size above the cap is rejected", () => {
  assert.throws(() => chunkWindow({ fromBlock: 1, toBlock: 5 }, 20000), FilterError);
});

test("hex helper keeps lowercase digits", () => {
  assert.equal(toHex(48879), "0xbeef");
});
