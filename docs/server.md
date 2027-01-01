# Server: security headers and CORS

A design can ask the app's server for two things. They are written as One middleware, which runs on `one serve` (and on Workers and Vercel): **not** in a static build, **not** for plain files on a host, and **not** on a phone or desktop app.

```json
{
  "server": {
    "securityHeaders": true,
    "cors": ["https://app.example.com", "http://localhost:5173"]
  }
}
```

- `securityHeaders: true` sets `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and a `Permissions-Policy` that turns off the camera, microphone and location, on every page and API answer (`routes/_middleware.ts`).
- `cors` is the list of other websites that may call the app's API, written as `https://host` with no path and no final `/` (up to 10), or `["*"]` for any website. It answers the preflight request a browser sends before a cross-site POST, and allows the `Idempotency-Key` header the form endpoints use (`routes/api/_middleware.ts`). It is written only when the app has an API: a list or a form.

In the editor, click an empty part of the canvas so nothing is selected: **Server** is in the panel on the right.

## What it does and does not do

Checked on the pinned One with `one serve`: a page and an API answer both carry the headers; a call from a listed website gets `Access-Control-Allow-Origin` with that website and `Vary: Origin`; a call from another website gets no `Access-Control-Allow-Origin` (the browser then refuses it; the server still answers, so this is not authentication); a preflight from a listed website gets 204 with the headers and one from another website gets 403. The same build served as plain files sends none of them.

- There is no Content-Security-Policy: a good one depends on the fonts, images and APIs an app loads, so a generic one would break some apps. One's middleware docs show a starting point.
- CORS here says which websites a browser lets read the API. It does not sign anyone in; use [loader redirects](https://onestack.dev/docs/guides-loader-redirects) or your own check in a `+api.ts` for that.
- The helper that decides the headers is `server/policy.ts`, a plain file with no framework in it.

## Lists: in the app or on the server

Each screen chooses where its lists are drawn on the web. It is a choice, as in other frameworks, and the default is the one every design had before.

```json
{ "frames": [{ "id": "home", "name": "Pantry", "renderLists": "server" }] }
```

| | `client` (default) | `server` |
|---|---|---|
| rows | load page by page once the app runs | the first 50 are in the page itself |
| before the app starts, and with scripts off | the list is empty | the rows are there and each is a link |
| "load more" | yes | no |
| JavaScript for the rows | yes | none: the row code stays on the server |
| phone and desktop apps | paged list | paged list (they have no server) |

In the editor, click an empty part of the canvas with a screen that has a list: **Lists** is in *Web rendering*, beside the screen's own mode.

**What to know**
- The server rows look the same as the paged list: the two pages were compared pixel by pixel and did not differ.
- A server list needs the screen built ahead (`ssg`) or on the server (`ssr`), not in the browser (`spa`), because the rows come from a loader. Setting one while the other is set is refused with that reason.
- It is refused on a Large layout (set it on the screen) and on a screen built from containers, whose lists take their grid from the screen's stylesheet, which server rows do not reach yet.
- A list with more than 50 rows shows the first 50 and the generator warns, because there is no "load more" to reach the rest.
- The rows are drawn by `lists/<Name>Rows.tsx`, a server component: replace its `rows` with a query of your own database or service. It ships as a static list; the row that goes to another screen is a plain link, so moving to it loads that page instead of sliding to it.
- The route is `routes/<route>.web.tsx` (with the screen's mode in its name, for example `index+ssr.web.tsx`). A phone or desktop app does not see it, and a list draws its paged list whenever the route gave it no rows.
- `ssr` and `ssg` both work. With `ssg` the rows are fixed when the app is built; with `ssr` they are read on each visit.

Checked on the pinned One with `one serve`: the page holds the rows with scripts off and with them on, a row link opens its screen, the row's code (a string that only exists in it) is in the server files and in no file sent to the browser, and a Linux window of the same design still shows the paged list.
