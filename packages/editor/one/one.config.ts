// The editor as a One app: the same client code (../src/client) on the web, in a Linux window and on Android.
export default {
  app: { name: "screen2app editor" },
  web: { defaultRenderMode: "spa" },
  react: { compiler: false },
  native: { app: { android: { applicationId: "dev.screen2app.editor", permissions: ["INTERNET"] } } },
}
