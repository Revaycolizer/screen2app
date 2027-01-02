// The generator inside the window: its own files are embedded (bin/prepare.ts makes them), so it needs no disk and no server.
import { BINARY, TEXT } from "../../../screen2app/src/assets/embedded.generated.ts";
import { useEmbeddedAssets } from "../../../screen2app/src/assets/source.ts";
import { generate } from "../../../screen2app/src/generate.ts";

useEmbeddedAssets(TEXT, BINARY);
export { generate };
