import { useQuery } from "@tanstack/react-query";

import type { DiagnosticsSnapshot } from "@/shared/desktop-api";

export const DIAGNOSTICS_KEY = ["desktop", "diagnostics"] as const;

/**
 * The diagnostics snapshot, cached across views. A view that opens again shows the last snapshot at once
 * and refreshes it, instead of flashing a loading state on every visit.
 */
export function useDiagnostics(enabled = true) {
  return useQuery<DiagnosticsSnapshot>({
    queryKey: DIAGNOSTICS_KEY,
    queryFn: () => window.desktop.diagnostics.get(),
    enabled,
    staleTime: 0,
    refetchOnMount: "always",
  });
}
