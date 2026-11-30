import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { AppFolders, LaunchAtLogin, UpdateInfo, UpdateState } from "@/shared/desktop-api";
import { errorMessage } from "@/shared/errors";
import { notify } from "@/utils/notify";

const LAUNCH_AT_LOGIN_KEY = ["desktop", "launchAtLogin"] as const;

/** The login item, read from the system each time a settings view opens: it can change outside the app. */
export function useLaunchAtLogin() {
  const client = useQueryClient();
  const query = useQuery<LaunchAtLogin>({
    queryKey: LAUNCH_AT_LOGIN_KEY,
    queryFn: () => window.desktop.startup.getLaunchAtLogin(),
    staleTime: 0,
    refetchOnMount: "always",
  });
  const mutation = useMutation({
    mutationFn: (enabled: boolean) => window.desktop.startup.setLaunchAtLogin(enabled),
    // The switch moves at once; a refusal puts it back.
    onMutate: (enabled) => {
      const previous = client.getQueryData<LaunchAtLogin>(LAUNCH_AT_LOGIN_KEY);
      if (previous) client.setQueryData(LAUNCH_AT_LOGIN_KEY, { ...previous, enabled });
      return previous;
    },
    onSuccess: (value) => client.setQueryData(LAUNCH_AT_LOGIN_KEY, value),
    onError: (error, _enabled, previous) => {
      if (previous) client.setQueryData(LAUNCH_AT_LOGIN_KEY, previous);
      notify.error(errorMessage(error, "Unable to change Open at login. Try again."));
    },
  });
  return { state: query.data, loading: query.isPending, saving: mutation.isPending, set: mutation.mutate };
}

/** Where the app keeps its data. The paths never change while the app runs. */
export function useAppFolders(): AppFolders | undefined {
  return useQuery<AppFolders>({
    queryKey: ["desktop", "folders"],
    queryFn: () => window.desktop.diagnostics.getFolders(),
  }).data;
}

/** Whether this build can update and when it last checked. Read again whenever the update state changes. */
export function useUpdateInfo(state: UpdateState): UpdateInfo | undefined {
  return useQuery<UpdateInfo>({
    queryKey: ["desktop", "updateInfo", state.status],
    queryFn: () => window.desktop.updates.getInfo(),
    staleTime: 0,
    placeholderData: (previous) => previous,
  }).data;
}
