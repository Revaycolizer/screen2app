/** Ctrl + wheel zoom exists in the browser (useWheelZoom.web.ts). A window gets no Ctrl state on wheel events and the pinch gesture did not fire, so the window zooms with the buttons and Ctrl+=, Ctrl+-. */
export function useWheelZoom(_zoom: number, _onZoom: (z: number) => void) {
  return (_el: unknown): undefined => undefined;
}
