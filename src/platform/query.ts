import { hashKey, QueryClient, skipToken, useQuery, type QueryKey } from "@tanstack/react-query";

/**
 * Query defaults for data that comes from Rust over IPC. It never depends on the network, and Rust events
 * keep it current, so nothing refetches on focus, reconnect, or age.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        networkMode: "always",
        staleTime: Number.POSITIVE_INFINITY,
        gcTime: Number.POSITIVE_INFINITY,
        retry: false,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: { networkMode: "always", retry: false },
    },
  });
}

/** How many times each query's data was written outside a fetch: by a Rust event or a command result. */
const writes = new WeakMap<QueryClient, Map<string, number>>();
/** The write count when each event bridge subscribed. */
const subscribed = new WeakMap<QueryClient, Map<string, number>>();

function writeCount(client: QueryClient, key: QueryKey): number {
  return writes.get(client)?.get(hashKey(key)) ?? 0;
}

/** Store a value Rust sent. A fetch that is still running keeps this value instead of its older result. */
export function setBridged<T>(client: QueryClient, key: QueryKey, value: T): void {
  let counts = writes.get(client);
  if (!counts) writes.set(client, (counts = new Map()));
  counts.set(hashKey(key), writeCount(client, key) + 1);
  client.setQueryData(key, value);
}

/** Keep a query current from a Rust event. Returns the unsubscribe function. */
export function bridgeEvent<T>(
  client: QueryClient,
  key: QueryKey,
  subscribe: (callback: (value: T) => void) => () => void,
  onValue?: (value: T) => void,
): () => void {
  let marks = subscribed.get(client);
  if (!marks) subscribed.set(client, (marks = new Map()));
  marks.set(hashKey(key), writeCount(client, key));
  return subscribe((value) => {
    onValue?.(value);
    setBridged(client, key, value);
  });
}

/**
 * Read a snapshot from Rust. When an event or command result arrived meanwhile, that newer value wins.
 * "Meanwhile" starts when the key's event bridge subscribed, so an event that lands before the read begins wins too.
 */
export function fetchBridged<T>(client: QueryClient, key: QueryKey, read: () => Promise<T>): Promise<T> {
  const seen = subscribed.get(client)?.get(hashKey(key)) ?? writeCount(client, key);
  return client.fetchQuery({
    queryKey: key,
    staleTime: 0,
    queryFn: async () => {
      const value = await read();
      return writeCount(client, key) === seen ? value : (client.getQueryData<T>(key) as T);
    },
  });
}

/** The cached value for `key`. Components re-render only when that value changes. */
export function useBridged<T>(key: QueryKey): T | undefined {
  return useQuery<T>({ queryKey: key, queryFn: skipToken }).data;
}
