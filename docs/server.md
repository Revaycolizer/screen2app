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

## Server components: not done

One can render a loader's JSX on the server with `renderJSX`, shipping no JavaScript for it, with `'use client'` files for interactive parts. It works on the pinned One: a route whose loader rendered five rows gave them in the page's HTML, the server-only code was in no file sent to the browser, and the app still builds and checks for Linux and Android.

A generated list does not use it, and is not a small change. The kit's list row keeps state and takes click handlers, so it is a client component and cannot run on the server. A server-rendered list would need its own read-only row that matches the kit's look, would apply to the web only (a phone has no server, so it keeps the paged list), and would show the first page with no "load more". It is left for when a design needs a public, read-only list that loads with the page.
