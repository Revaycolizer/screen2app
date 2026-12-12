// Native and shared fallback: no viewport observer, the load-more button does the work.
export function Sentinel(_props: { onVisible: () => void }) {
  return null;
}
