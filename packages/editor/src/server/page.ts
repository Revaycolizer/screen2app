export const page = (title: string) => `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title.replace(/[<&>"]/g, "")}</title>
<link rel="stylesheet" href="/client.css">
<div id="root"></div>
<script src="/client.js"></script>
`;
