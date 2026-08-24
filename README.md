# evfilter-cli

Build `eth_getLogs` filter ranges from a block window and a topic list.
The CLI splits the window into node-friendly chunks, pads short topics to a
full 32 bytes, and prints either a readable summary or the raw filter array.

## Quick start

```sh
git clone https://github.com/orche2001/evfilter-cli
cd evfilter-cli
node --experimental-strip-types src/cli.ts 18000000-18001000 --topic 0xdd --chunk 500
```

```text
0x112a880..0x112a9cb topics=["0xdd00000000000000000000000000000000000000000000000000000000000000"] address=*
0x112a9cc..0x112ab17 topics=["0xdd00000000000000000000000000000000000000000000000000000000000000"] address=*
```

## Flags

| flag | value | default | notes |
| --- | --- | --- | --- |
| `--topic` | comma list, `*` for wildcard | none | repeatable, one position per flag |
| `--address` | comma list of `0x` addresses | none | repeatable, case insensitive |
| `--chunk` | integer 1..10000 | `1000` | blocks per filter |
| `--json` | none | off | prints the filter array |
| `-h`, `--help` | none | off | usage text |

The positional argument is the window: `18000000-18001000` or a single block.

## Output

`--json` prints an array you can hand straight to `eth_getLogs`:

```json
[
  {
    "fromBlock": "0x112a880",
    "toBlock": "0x112a9cb",
    "topics": ["0xdd00000000000000000000000000000000000000000000000000000000000000"]
  }
]
```

Without `--json` each filter becomes one line with hex bounds, the topic list
and the address set (`*` when no address filter is set).

## Exit codes

- `0` filters printed
- `2` bad window, bad topic, bad address or unknown flag

## Tests

```sh
node --experimental-strip-types --test tests/
```
