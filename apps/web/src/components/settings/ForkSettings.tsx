import { useGT } from "gt-react";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";

import { AutomaticThreadGroupSettings } from "./AutomaticThreadGroupSettings";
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

/** Edit device preferences and server rules for the fork. */
export function ForkSettings() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const forkUiChanges = useClientSettings((settings) => settings.forkUiChanges);
  const forkFullSnoozedCards = useClientSettings((settings) => settings.forkFullSnoozedCards);
  const forkSidebarShelfDock = useClientSettings((settings) => settings.forkSidebarShelfDock);
  const forkUseH3Wordmark = useClientSettings((settings) => settings.forkUseH3Wordmark);
  const forkWorkingThreadsLeaveGroup = useClientSettings(
    (settings) => settings.forkWorkingThreadsLeaveGroup,
  );

  if (!FORK_SETTINGS_AVAILABLE) return null;

  return (
    <SettingsPageContainer>
      <SettingsSection id="fork-interface" title={gt`Interface`}>
        <SettingsRow
          {...searchableSetting("fork-ui-changes")}
          description={gt`Enable Fork interface tweaks, including tinted sidebar shelves. Saved on this device.`}
          resetAction={
            forkUiChanges !== DEFAULT_CLIENT_SETTINGS.forkUiChanges ? (
              <SettingResetButton
                ariaLabel={gt`Fork UI Changes`}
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
              aria-label={gt`Fork UI Changes`}
              checked={forkUiChanges}
              onCheckedChange={(checked) => persistClientSettingsPatch({ forkUiChanges: checked })}
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-sidebar-shelf-dock")}
          description={gt`Show the Working, Snoozed and Settled shelves as tabs at the bottom of the sidebar. One shelf opens at a time, in a panel above the tabs. Turn off for the original shelves. Saved on this device.`}
          resetAction={
            forkSidebarShelfDock !== DEFAULT_CLIENT_SETTINGS.forkSidebarShelfDock ? (
              <SettingResetButton
                ariaLabel={gt`Shelf dock`}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkSidebarShelfDock: DEFAULT_CLIENT_SETTINGS.forkSidebarShelfDock,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt`Shelf dock`}
              checked={forkSidebarShelfDock}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkSidebarShelfDock: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-full-snoozed-cards")}
          description={gt`Show Snoozed threads as full cards like Active, and threads in a group as two-line rows. Turn off for one-line rows, like Settled. Saved on this device.`}
          resetAction={
            forkFullSnoozedCards !== DEFAULT_CLIENT_SETTINGS.forkFullSnoozedCards ? (
              <SettingResetButton
                ariaLabel={gt`Snoozed cards`}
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
              aria-label={gt`Full cards in Snoozed`}
              checked={forkFullSnoozedCards}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkFullSnoozedCards: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-wordmark")}
          description={gt`Show H3 Code above the sidebar. Turn off to use T3 Code. Saved on this device.`}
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
              aria-label={gt`Use H3 wordmark`}
              checked={forkUseH3Wordmark}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkUseH3Wordmark: checked })
              }
            />
          }
        />
        <SettingsRow
          {...searchableSetting("fork-working-threads-leave-group")}
          description={gt`A working thread in a group moves to the Working section. It returns to its group when it stops. Needs the Working section and thread groups. Saved on this device.`}
          resetAction={
            forkWorkingThreadsLeaveGroup !==
            DEFAULT_CLIENT_SETTINGS.forkWorkingThreadsLeaveGroup ? (
              <SettingResetButton
                ariaLabel={gt`working threads in groups`}
                onClick={() =>
                  persistClientSettingsPatch({
                    forkWorkingThreadsLeaveGroup:
                      DEFAULT_CLIENT_SETTINGS.forkWorkingThreadsLeaveGroup,
                  })
                }
              />
            ) : null
          }
          control={
            <Switch
              aria-label={gt`Working threads leave their group`}
              checked={forkWorkingThreadsLeaveGroup}
              onCheckedChange={(checked) =>
                persistClientSettingsPatch({ forkWorkingThreadsLeaveGroup: checked })
              }
            />
          }
        />
      </SettingsSection>
      <AutomaticThreadGroupSettings />
    </SettingsPageContainer>
  );
}
