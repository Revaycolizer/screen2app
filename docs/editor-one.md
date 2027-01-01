# The editor as a One app

`packages/editor/one` is the design editor as a One app. It uses the same code as `bun run editor`
(`packages/editor/src/client`), so the screens, parts, shortcuts and look are the same.

| Where | How | Looks like the browser editor |
| --- | --- | --- |
| Web | `bash scripts/one.sh dev` in `packages/editor/one` | Yes: the same pixels in every step of the test run |
| Linux window | `bash scripts/one.sh build --target linux`, then run `.one/native/linux/run` | The screens, canvas, parts and panels are drawn |

The web build reads and saves the design through One's own server (`routes/api`). It uses the same
handler as `bun run editor`, so saving, export and Ask AI are the same. Start it with
`SCREEN2APP_FILE=design.json`.

A Linux window has no server of its own. It talks to the editor on this computer:

```
bun run editor design.json --port 4860
```

## Files that differ by platform

One picks `name.web.ts` on the web and `name.ts` everywhere else. The browser editor bundles
with Bun, which does not know that rule, so `src/server/webSuffix.ts` applies it there.

| File | Web | Linux window |
| --- | --- | --- |
| `apiBase` | the page's own server | the editor on this computer (port 4860) |
| `useFontLinks` | links the design's fonts into the page | nothing (no page) |
| `treeDnd` | drag and drop in the layers tree | none (no HTML5 drag and drop) |
| `boot` | applies the stored theme before the first paint | nothing |

## Not done yet

The window size, touch input, and Android are not covered. See issue 51.
