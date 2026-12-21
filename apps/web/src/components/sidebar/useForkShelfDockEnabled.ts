import { useClientSettings } from "~/hooks/useSettings";

/**
 * Read the device preference that shows the shelves as a dock of tabs. All dock code reads the
 * preference through this hook, so the sidebar tests set the dock on or off with one mock of
 * this module.
 */
export function useForkShelfDockEnabled(): boolean {
  return useClientSettings((settings) => settings.forkSidebarShelfDock);
}
