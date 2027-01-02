/** Windows opens one app window and ignores _desktop.ts, so useWindow throws there ("requires a desktop window") and the editor drew nothing; there is no title to set */
export function useWindowTitle(_title: string, _dirty: boolean) {}
