/** Wait for a settled theme and its images, bounded from the page's first render. */
export function createSplashImageGate(
  reveal: () => void,
  preload: (urls: string[]) => Promise<void>,
  startDeadline: (expire: () => void) => () => void,
) {
  let expired = false;
  let settled = false;
  let disposed = false;
  let revealed = false;
  let generation = 0;
  const show = () => {
    if (!disposed && settled && !revealed) {
      revealed = true;
      reveal();
    }
  };
  const cancelDeadline = startDeadline(() => {
    expired = true;
    show();
  });
  return {
    setTheme(urls: string[]) {
      settled = true;
      const request = ++generation;
      if (expired || urls.length === 0) {
        show();
      } else {
        void preload(urls).then(() => {
          if (request === generation) show();
        });
      }
    },
    dispose() {
      disposed = true;
      cancelDeadline();
    },
  };
}
