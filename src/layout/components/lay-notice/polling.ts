export const createNoticePoller = (
  fetchFn: () => Promise<void>,
  interval = 45000
) => {
  let timer: ReturnType<typeof setInterval> | undefined;
  let running = false;

  const start = () => {
    if (running) return;
    running = true;
    void fetchFn();
    timer = setInterval(() => {
      if (!document.hidden) void fetchFn();
    }, interval);
  };

  const stop = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
    running = false;
  };

  return {
    start,
    stop,
    get running() {
      return running;
    }
  };
};
