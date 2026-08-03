import {
  buildFilters,
  FilterError,
  parseAddressList,
  parseTopicList,
  parseWindow,
} from "./filter.ts";
import type { BlockWindow, LogFilter, TopicFilter } from "./filter.ts";

const HELP = [
  "usage: evfilter <from>-<to> [options]",
  "",
  "options:",
  "  --topic <list>     one topic position, comma separated, * for wildcard",
  "  --address <list>   emitter address, comma separated",
  "  --chunk <n>        blocks per filter (default 1000, max 10000)",
  "  --json             print the filter array as JSON",
  "  -h, --help         show this text",
  "",
].join("\n");

export type CliOptions = {
  window: BlockWindow;
  topics: TopicFilter[];
  addresses: string[];
  chunkSize: number;
  json: boolean;
};

class HelpRequested extends Error {
  constructor() {
    super("help");
    this.name = "HelpRequested";
  }
}

export function parseArgs(argv: string[]): CliOptions {
  const positional: string[] = [];
  const topics: TopicFilter[] = [];
  const addresses: string[] = [];
  let chunkSize = 1000;
  let json = false;
  let index = 0;

  while (index < argv.length) {
    const arg = argv[index];
    if (arg === "-h" || arg === "--help") {
      throw new HelpRequested();
    }
    if (arg === "--json") {
      json = true;
      index += 1;
      continue;
    }
    if (arg === "--topic" || arg === "--address" || arg === "--chunk") {
      const value = argv[index + 1];
      if (value === undefined) {
        throw new FilterError(`${arg} needs a value`);
      }
      if (arg === "--topic") {
        const parts = parseTopicList(value);
        topics.push(parts.length === 1 ? parts[0] : parts);
      } else if (arg === "--address") {
        addresses.push(...parseAddressList(value));
      } else {
        const size = Number(value);
        if (!Number.isInteger(size)) {
          throw new FilterError(`chunk size is not an integer: ${value}`);
        }
        chunkSize = size;
      }
      index += 2;
      continue;
    }
    if (arg.startsWith("-") && arg !== "-") {
      throw new FilterError(`unknown flag: ${arg}`);
    }
    positional.push(arg);
    index += 1;
  }

  if (positional.length !== 1) {
    throw new FilterError("expected exactly one block window");
  }

  return {
    window: parseWindow(positional[0]),
    topics,
    addresses,
    chunkSize,
    json,
  };
}

function renderLine(filter: LogFilter): string {
  const topics = JSON.stringify(filter.topics);
  const address = filter.address === undefined ? "*" : filter.address.join(",");
  return `${filter.fromBlock}..${filter.toBlock} topics=${topics} address=${address}`;
}

export function main(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    const filters = buildFilters(
      options.window,
      options.topics,
      options.addresses,
      options.chunkSize,
    );
    const output = options.json
      ? `${JSON.stringify(filters, null, 2)}\n`
      : `${filters.map(renderLine).join("\n")}\n`;
    process.stdout.write(output);
    return 0;
  } catch (error) {
    if (error instanceof HelpRequested) {
      process.stdout.write(HELP);
      return 0;
    }
    if (error instanceof FilterError) {
      process.stderr.write(`evfilter: ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

if (process.argv[1] !== undefined && process.argv[1].endsWith("cli.ts")) {
  process.exitCode = main(process.argv.slice(2));
}
