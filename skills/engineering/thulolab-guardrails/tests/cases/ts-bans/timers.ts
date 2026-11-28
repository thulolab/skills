export function wait(callback: () => void) {
  setTimeout(callback, 10);
  setInterval(callback, 10);
  window.setTimeout(callback, 10);
  globalThis.setInterval(callback, 10);
}
