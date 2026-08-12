import test from "node:test";
import assert from "node:assert/strict";

import {
  buildFilters,
  chunkWindow,
  expandTopic,
  FilterError,
  parseAddressList,
  parseTopicList,
  parseWindow,
  toHex,
} from "../src/filter.ts";

test("parses a closed block window", () => {
  assert.deepEqual(parseWindow("18000000-18001000"), {
    fromBlock: 18000000,
    toBlock: 18001000,
  });
});

test("parses a single block", () => {
  assert.deepEqual(parseWindow("42"), { fromBlock: 42, toBlock: 42 });
});

test("rejects a reversed window", () => {
  assert.throws(() => parseWindow("100-90"), FilterError);
});

test("rejects a named block", () => {
  assert.throws(() => parseWindow("latest-100"), FilterError);
});

test("pads short topics", () => {
  assert.equal(expandTopic("0xdd"), "0xdd" + "0".repeat(62));
});

test("keeps full topics", () => {
  const full = "0x" + "ab".repeat(32);
  assert.equal(expandTopic(full), full);
});

test("rejects a topic with odd characters", () => {
  assert.throws(() => expandTopic("0xzz"), FilterError);
});

test("maps star to a wildcard position", () => {
  assert.deepEqual(parseTopicList("*"), [null]);
});

test("splits comma lists into alternatives", () => {
  const topics = parseTopicList("0xdd,0xee");
  assert.equal(topics.length, 2);
  assert.equal(topics[0], "0xdd" + "0".repeat(62));
});

test("validates addresses", () => {
  const address = "0x" + "1f".repeat(20);
  assert.deepEqual(parseAddressList(address), [address]);
  assert.throws(() => parseAddressList("0x1234"), FilterError);
});

test("splits a window into chunks", () => {
  const chunks = chunkWindow({ fromBlock: 10, toBlock: 25 }, 5);
  assert.deepEqual(
    chunks.map((chunk) => [chunk.fromBlock, chunk.toBlock]),
    [[10, 14], [15, 19], [20, 24], [25, 25]],
  );
});

test("rejects a zero chunk size", () => {
  assert.throws(() => chunkWindow({ fromBlock: 1, toBlock: 2 }, 0), FilterError);
});

test("builds hex encoded filters", () => {
  const filters = buildFilters({ fromBlock: 255, toBlock: 300 }, ["0xdd"], [], 30);
  assert.equal(filters.length, 2);
  assert.equal(filters[0].fromBlock, toHex(255));
  assert.equal(filters[0].toBlock, toHex(284));
  assert.equal(filters[0].address, undefined);
  assert.equal(filters[1].toBlock, toHex(300));
});

test("attaches addresses when given", () => {
  const address = "0x" + "2a".repeat(20);
  const filters = buildFilters({ fromBlock: 1, toBlock: 1 }, [], [address], 100);
  assert.deepEqual(filters[0].address, [address]);
});
