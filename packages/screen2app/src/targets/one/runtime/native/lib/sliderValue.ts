// Slider value from a touch: x is the offset inside the track, width the track width; result is a whole number 0..100.
export function sliderValue(x: number, width: number): number {
  if (!Number.isFinite(x) || !Number.isFinite(width) || width <= 0) return 0;
  return Math.round(Math.max(0, Math.min(100, (x / width) * 100)));
}

// The DOM touch (or pointer) event as the slider handler reads it; the element box is measured on every event.
export type SliderEvent = {
  currentTarget: { getBoundingClientRect(): { left: number; width: number } };
  touches?: ArrayLike<{ clientX: number }>;
  clientX?: number;
};

// Handler for the slider div: the first touch's offset inside the element box becomes the value.
export function sliderTouch(set: (value: number) => void): (e: SliderEvent) => void {
  return (e) => {
    const q = e.currentTarget.getBoundingClientRect();
    set(sliderValue((e.touches?.[0]?.clientX ?? e.clientX ?? q.left) - q.left, q.width));
  };
}
