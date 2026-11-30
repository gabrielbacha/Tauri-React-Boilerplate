import type { ToastOptions } from "@/components/arc/toast-stack/toast-stack";

type Show = (options: ToastOptions) => unknown;

let show: Show | null = null;
const waiting: ToastOptions[] = [];

/** Called by `Notifications` when its toast stack mounts. Toasts sent earlier wait and show then. */
export function connectNotifications(next: Show): () => void {
  show = next;
  for (const options of waiting.splice(0)) next(options);
  return () => {
    if (show === next) show = null;
  };
}

function send(type: "success" | "info" | "error", title: string): void {
  // Errors stay until dismissed: they say what to do next, and a timer could take them away mid-read.
  const options: ToastOptions = type === "error" ? { type, title, duration: Infinity } : { type, title };
  if (show) show(options);
  else waiting.push(options);
}

/** Short, non-blocking results of what someone just did. Callable from hooks, callbacks, and non-React code. */
export const notify = {
  success: (message: string): void => send("success", message),
  info: (message: string): void => send("info", message),
  error: (message: string): void => send("error", message),
};
