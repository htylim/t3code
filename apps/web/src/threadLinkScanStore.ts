import { create } from "zustand";

import type { ThreadMessageLinks } from "./components/chat/ThreadDetailsLinks.logic";

/** The state of reading the links of the messages a thread has not loaded. */
export type ThreadLinkScan =
  | { readonly status: "scanning" }
  | { readonly status: "failed" }
  | {
      readonly status: "scanned";
      /** The links of every message the full transcript held, in timeline order. */
      readonly messages: ReadonlyArray<ThreadMessageLinks>;
    };

interface ThreadLinkScanStore {
  readonly scanByThreadKey: Readonly<Record<string, ThreadLinkScan>>;
  readonly setScan: (threadKey: string, scan: ThreadLinkScan) => void;
}

/**
 * Keeps each thread's scan for the app session.
 *
 * A scan downloads the whole thread once, so it must outlive the thread details card, which
 * unmounts every time it closes. Only the extracted links are kept, never the transcript.
 */
export const useThreadLinkScanStore = create<ThreadLinkScanStore>()((set) => ({
  scanByThreadKey: {},
  setScan: (threadKey, scan) =>
    set((state) => ({ scanByThreadKey: { ...state.scanByThreadKey, [threadKey]: scan } })),
}));
