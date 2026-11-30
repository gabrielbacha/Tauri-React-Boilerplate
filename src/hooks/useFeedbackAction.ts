import { useCallback } from "react";

import { useAsyncAction, type ActionResult } from "@/hooks/useAsyncAction";
import { notify } from "@/utils/notify";

interface FeedbackAction {
  run: (id: string, action: () => Promise<unknown>, success?: string) => Promise<ActionResult<unknown>>;
  pending: string | null;
  busy: boolean;
}

export function useFeedbackAction(): FeedbackAction {
  const { runAction, pendingId } = useAsyncAction();
  const run = useCallback(
    async (id: string, action: () => Promise<unknown>, success?: string): Promise<ActionResult<unknown>> => {
      return runAction(id, action, {
        onSuccess: () => {
          if (success) notify.success(success);
        },
        onError: (error) => notify.error(error.message),
      });
    },
    [runAction],
  );
  return { run, pending: pendingId, busy: pendingId !== null };
}
