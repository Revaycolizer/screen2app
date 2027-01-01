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

Checked by building and serving the Pantry design with one screen of each kind: the build wrote static HTML for the `ssg` screens and a 3 KB empty shell for the `spa` one, and none for the `ssr` one, which is built when it is asked for. The `ssg` and `ssr` screens' pages contain the screen, and the `spa` page does not.

## Things to know

- `ssr` needs a server at the address you publish. If you host the build as plain files, use `ssg` or `spa`.
- A Large layout follows its screen's route, so `render` on one is refused; set it on the screen.
- Changing a screen's mode renames its route file. Edits you made by hand to that file are in the old one.
- One wants a dynamic `ssg` route to export `generateStaticParams()`. The apps generated here have no dynamic routes, so there is nothing to check.
- The layout (`_layout.web.tsx`) is not given a mode.
