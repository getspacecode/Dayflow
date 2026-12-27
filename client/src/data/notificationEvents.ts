type Listener = () => void;

const listeners = new Set<Listener>();
let timer: ReturnType<typeof setTimeout> | null = null;

export function subscribeNotificationRefresh(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function requestNotificationRefresh(delay = 250) {
  if (delay <= 0) {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    listeners.forEach((listener) => listener());
    return;
  }

  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    listeners.forEach((listener) => listener());
  }, delay);
}
