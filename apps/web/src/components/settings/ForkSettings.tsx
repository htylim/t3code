import { useGT } from "gt-react";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";

import { WorkspaceColorSettings } from "./WorkspaceColorSettings";
import { FORK_SETTINGS_AVAILABLE } from "./forkSettingsAvailability";
import { useClientSettings, persistClientSettingsPatch } from "../../hooks/useSettings";
import { Switch } from "../ui/switch";
import { useSearchableSetting } from "./settingsSearch";
import {
  SettingResetButton,
  SettingsPageContainer,
  SettingsRow,
  SettingsSection,
} from "./settingsLayout";

/** Edit the fork preferences saved on this device. */
export function ForkSettings() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const forkUiChanges = useClientSettings((settings) => settings.forkUiChanges);
  const forkGroupSidebarWorkspaces = useClientSettings(
    (settings) => settings.forkGroupSidebarWorkspaces,
  );
  const forkFullSnoozedCards = useClientSettings((settings) => settings.forkFullSnoozedCards);
  const forkShowIndefiniteSnoozeMark = useClientSettings(
    (settings) => settings.forkShowIndefiniteSnoozeMark,
  );
  const forkUseH3WorkspacePicker = useClientSettings(
    (settings) => settings.forkUseH3WorkspacePicker,
  );
  const forkUseH3Wordmark = useClientSettings((settings) => settings.forkUseH3Wordmark);

  if (!FORK_SETTINGS_AVAILABLE) return null;

  return (
    <SettingsPageContainer>
      <SettingsSection id="fork-interface" title={gt("Interface")}>
        <SettingsRow
          {...searchableSetting("fork-workspace-picker")}
          description={gt(
            "Use named worktrees, colors, and workspace management. Turn off to use the original T3 workspace picker. Saved on this device.",
          )}
          resetAction={
            forkUseH3WorkspacePicker !== DEFAULT_CLIENT_SETTINGS.forkUseH3WorkspacePicker ? (
              <SettingResetButton
                ariaLabel={gt("workspace picker")}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkUseH3WorkspacePicker: DEFAULT_CLIENT_SETTINGS.forkUseH3WorkspacePicker,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Enable H3 Workspace picker")}
              checked={forkUseH3WorkspacePicker}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkUseH3WorkspacePicker: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-ui-changes")}
          description={gt(
            "Enable Fork interface tweaks, including tinted sidebar shelves. Saved on this device.",
          )}
          resetAction={
            forkUiChanges !== DEFAULT_CLIENT_SETTINGS.forkUiChanges ? (
              <SettingResetButton
                ariaLabel={gt("Fork UI Changes")}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkUiChanges: DEFAULT_CLIENT_SETTINGS.forkUiChanges,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Fork UI Changes")}
              checked={forkUiChanges}
              onCheckedChange={(checked) => persistClientSettingsPatch({ forkUiChanges: checked })}
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-group-sidebar-workspaces")}
          description={gt(
            "Combine threads in the same project and workspace into one card in the current sidebar. Applies within each section except Settled. Saved on this device.",
          )}
          resetAction={
            forkGroupSidebarWorkspaces !== DEFAULT_CLIENT_SETTINGS.forkGroupSidebarWorkspaces ? (
              <SettingResetButton
                ariaLabel={gt("workspace grouping")}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkGroupSidebarWorkspaces: DEFAULT_CLIENT_SETTINGS.forkGroupSidebarWorkspaces,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Group threads by workspace")}
              checked={forkGroupSidebarWorkspaces}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkGroupSidebarWorkspaces: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-full-snoozed-cards")}
          description={gt(
            "Show Snoozed threads as full cards, grouped by workspace like Active. Turn off for one compact row per thread, like Settled. Saved on this device.",
          )}
          resetAction={
            forkFullSnoozedCards !== DEFAULT_CLIENT_SETTINGS.forkFullSnoozedCards ? (
              <SettingResetButton
                ariaLabel={gt("Snoozed cards")}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkFullSnoozedCards: DEFAULT_CLIENT_SETTINGS.forkFullSnoozedCards,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Full cards in Snoozed")}
              checked={forkFullSnoozedCards}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkFullSnoozedCards: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-indefinite-snooze-mark")}
          description={gt(
            "Show ∞ where a wake time would be on threads snoozed until woken, such as postponed threads. Turn off to show nothing there. Saved on this device.",
          )}
          resetAction={
            forkShowIndefiniteSnoozeMark !==
            DEFAULT_CLIENT_SETTINGS.forkShowIndefiniteSnoozeMark ? (
              <SettingResetButton
                ariaLabel={gt("indefinite snooze mark")}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkShowIndefiniteSnoozeMark:
                      DEFAULT_CLIENT_SETTINGS.forkShowIndefiniteSnoozeMark,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Show ∞ on postponed threads")}
              checked={forkShowIndefiniteSnoozeMark}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkShowIndefiniteSnoozeMark: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-wordmark")}
          description={gt(
            "Show H3 Code above the sidebar. Turn off to use T3 Code. Saved on this device.",
          )}
          resetAction={
            forkUseH3Wordmark !== DEFAULT_CLIENT_SETTINGS.forkUseH3Wordmark ? (
              <SettingResetButton
                ariaLabel="wordmark"
                onClick={() =>
                  persistClientSettingsPatch({
                    forkUseH3Wordmark: DEFAULT_CLIENT_SETTINGS.forkUseH3Wordmark,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt("Use H3 wordmark")}
              checked={forkUseH3Wordmark}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkUseH3Wordmark: checked })
              }
            />
          }
        />
      </SettingsSection>
      <WorkspaceColorSettings />
    </SettingsPageContainer>
  );
}
