import { defineDesktop } from "one/desktop";
import { COMMANDS, MENU } from "../client/windowCommands.ts";

// The editor is a wide tool: open it large enough for the screens, canvas and properties side by side.
export default defineDesktop({
  windows: { main: { route: "/", title: "screen2app editor", size: [1600, 960] } },
  commands: COMMANDS,
  menu: MENU,
});
