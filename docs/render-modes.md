# How the web version renders

Each screen of the web build is rendered in one of three ways. Only the web uses this: the Android and Linux apps draw on the device and are not affected.

| mode | what it means | use it for |
|---|---|---|
| `ssg` (the default) | built ahead, when you build the app, and can be served as plain files | most screens |
| `ssr` | built on the server on each visit, so a server has to be running (`one serve`), not just files | screens that should never be out of date |
| `spa` | the browser builds it: the page starts as an empty shell and the screen appears a moment later | screens that only make sense once loaded, behind a sign-in |

```json
{
  "renderMode": "ssr",
  "frames": [
    { "id": "home", "name": "Pantry", "render": "spa" }
  ]
}
```

`renderMode` sets the app's mode (it goes into `one.config.ts`), and `render` on a screen overrides it. A screen that sets neither is `ssg`. In the editor, click an empty part of the canvas so nothing is selected: **Web rendering** is in the panel on the right, with the app's mode and this screen's.

## What it changes in the app

A screen that differs from the app's mode gets a suffix on its route file, for example `routes/add+ssr.tsx`. The address does not change (`/add`), and the file is still the one-line re-export of the screen. A design that sets no mode generates exactly the files it did before.

Checked by building and serving the Pantry design with one screen of each kind: the build wrote static HTML for the `ssg` screens and a 3 KB empty shell for the `spa` one, and none for the `ssr` one, which is built when it is asked for. The `ssg` and `ssr` pages contain the screen, and the `spa` page does not.

## Hosting

Served by `one serve`, every screen works. Hosted as plain files (the build's `dist/assets` folder on a static host, tried with clean URLs on):

| mode | as plain files |
|---|---|
| `ssg` | works |
| `spa` | works (the shell loads, then the screen) |
| `ssr` | **fails**: there is no file for it, so its address gives a 404 |

So a design with an `ssr` screen needs a server, and the editor's note says so. A screen's data is live only in `ssr`: a loader that reads the clock gave a new value on every request there, and the same value on every request in an `ssg` screen (fixed when the app was built).

Where a screen's lists are drawn, in the app or on the server, is a separate choice: see [server.md](server.md#lists-in-the-app-or-on-the-server).

## Things to know

- A Large layout follows its screen's route, so `render` on one is refused; set it on the screen.
- A hand edit in a route file follows the file when the screen's mode changes: `screen2app merge` treats `routes/add.tsx` and `routes/add+ssr.tsx` as one file, so the edit moves to the new name with no conflict and the old file is removed.
- The apps generated here have no dynamic routes. If you add one by hand (`routes/item/[id].tsx`) and it is `ssg`, One refuses to build until the file exports `generateStaticParams()` (its message: "dynamic SSG route ./item/[id]+ssg.tsx requires generateStaticParams"). With it, each listed address is built and any other is a 404. An `ssr` or `spa` dynamic route needs none.
- The layout (`_layout.web.tsx`) is not given a mode.
