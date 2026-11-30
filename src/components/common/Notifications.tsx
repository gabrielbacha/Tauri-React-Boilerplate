import { useEffect, type ReactNode } from "react";

import { ToastStack, ToastStackProvider, useToastStack } from "@/components/arc/toast-stack/toast-stack";
import { connectNotifications } from "@/utils/notify";

function Connect(): null {
  const { toast } = useToastStack();
  useEffect(() => connectNotifications(toast), [toast]);
  return null;
}

/** The app's one toast stack, fed by `notify`. */
export function Notifications({ children }: { children: ReactNode }) {
  return (
    <ToastStackProvider>
      <Connect />
      {children}
      {/* Arc's Alt+T shortcut bypasses the command registry and blocks typing Option+T on macOS. */}
      <ToastStack hotkey={false} />
    </ToastStackProvider>
  );
}
