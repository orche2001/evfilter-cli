export type BlockWindow = {
  fromBlock: number;
  toBlock: number;
};

export type TopicFilter = string | string[] | null;

export type LogFilter = {
  fromBlock: string;
  toBlock: string;
  address?: string[];
  topics: TopicFilter[];
};

const TOPIC_RE = /^0x[0-9a-f]{1,64}$/;
const ADDRESS_RE = /^0x[0-9a-f]{40}$/;
const MAX_CHUNK = 10000;

export class FilterError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FilterError";
  }
}

export function parseWindow(raw: string): BlockWindow {
  const text = raw.trim();
  if (text.length === 0) {
    throw new FilterError("block window is empty");
  }
  const dash = text.indexOf("-");
  if (dash === -1) {
    const block = parseBlock(text);
    return { fromBlock: block, toBlock: block };
  }
  const fromBlock = parseBlock(text.slice(0, dash));
  const toBlock = parseBlock(text.slice(dash + 1));
  if (toBlock < fromBlock) {
    throw new FilterError(`window ends before it starts: ${text}`);
  }
  return { fromBlock, toBlock };
}

function parseBlock(raw: string): number {
  const text = raw.trim();
  if (!/^\d+$/.test(text)) {
    throw new FilterError(`not a block number: ${raw}`);
  }
  const value = Number(text);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new FilterError(`block out of range: ${raw}`);
  }
  return value;
}

export function expandTopic(raw: string): string {
  const text = raw.trim().toLowerCase();
  if (!TOPIC_RE.test(text)) {
    throw new FilterError(`not a topic: ${raw}`);
  }
  return "0x" + text.slice(2).padEnd(64, "0");
}

export function parseTopicList(raw: string): TopicFilter[] {
  return raw.split(",").map((part) => {
    const text = part.trim();
    if (text === "*") {
      return null;
    }
    if (text.length === 0) {
      throw new FilterError("empty topic in list");
    }
    return expandTopic(text);
  });
}

export function parseAddressList(raw: string): string[] {
  return raw.split(",").map((part) => {
    const text = part.trim().toLowerCase();
    if (!ADDRESS_RE.test(text)) {
      throw new FilterError(`not an address: ${part.trim()}`);
    }
    return text;
  });
}

export function chunkWindow(window: BlockWindow, chunkSize: number): BlockWindow[] {
  if (!Number.isInteger(chunkSize) || chunkSize < 1 || chunkSize > MAX_CHUNK) {
    throw new FilterError(`chunk size must be 1..${MAX_CHUNK}`);
  }
  const chunks: BlockWindow[] = [];
  for (let start = window.fromBlock; start <= window.toBlock; start += chunkSize) {
    chunks.push({ fromBlock: start, toBlock: Math.min(start + chunkSize - 1, window.toBlock) });
  }
  return chunks;
}

export function toHex(block: number): string {
  return "0x" + block.toString(16);
}

export function buildFilters(
  window: BlockWindow,
  topics: TopicFilter[],
  addresses: string[],
  chunkSize: number,
): LogFilter[] {
  return chunkWindow(window, chunkSize).map((chunk) => {
    const filter: LogFilter = {
      fromBlock: toHex(chunk.fromBlock),
      toBlock: toHex(chunk.toBlock),
      topics,
    };
    if (addresses.length > 0) {
      filter.address = addresses;
    }
    return filter;
  });
}
