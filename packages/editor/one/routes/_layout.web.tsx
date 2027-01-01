import { Slot } from "one";
import "../styles.ts";

export default function RootLayout() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>screen2app editor</title>
      </head>
      <body>
        <div id="root"><Slot /></div>
      </body>
    </html>
  );
}
