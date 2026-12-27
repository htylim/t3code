import type { EnvironmentId } from "@t3tools/contracts/baseSchemas";
import {
  deriveProviderInstanceRows,
  planProviderInstanceUpdate,
  type ProviderInstanceRow,
  providerInstanceName,
  settleProviderInstanceSave,
} from "@t3tools/client-runtime/provider-instance-settings";
import {
  isForkUsageDashboardIncluded,
  supportsForkUsageDashboardToggle,
  withForkUsageDashboardIncluded,
} from "@t3tools/shared/forkUsageDashboard";
import { T, useGT, useMessages } from "gt-react";
import { useState } from "react";

import {
  useEnvironmentSettings,
  usePersistEnvironmentProviderInstanceMutation,
} from "../../hooks/useSettings";
import { useEnvironments } from "../../state/environments";
import { EMPTY_SERVER_PROVIDERS } from "../../state/server";
import { Switch } from "../ui/switch";
import { toastManager } from "../ui/toast";
import { ProviderTitleIcon } from "./ProviderInstanceParts";
import { SettingsScopeProvider, useSettingsScope } from "./SettingsScopeContext";
import { EnvironmentScopeMenu } from "./SettingsScopeSentence";
import { SettingsRow, SettingsSection, useSettingsControlLock } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

/** Choose which accounts count in Usage. Each machine keeps its own accounts and choices. */
export function ForkUsageAccountsSettings() {
  const { search, selectScope } = useSettingsScope();
  return (
    <SettingsScopeProvider
      singleEnvironment
      search={{ machine: search.machine }}
      onChange={selectScope}
    >
      <UsageAccountsSection />
    </SettingsScopeProvider>
  );
}

/** Show the selected machine's accounts, or why they cannot be changed. */
function UsageAccountsSection() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const { environments } = useEnvironments();
  const { search, selectScope, target } = useSettingsScope();
  const { reason } = useSettingsControlLock({
    serverScoped: true,
    settingKeys: ["providerInstances"],
  });
  return (
    <SettingsSection
      {...searchableSetting("fork-usage-accounts")}
      headerAction={
        <EnvironmentScopeMenu
          singleEnvironment
          value={search}
          groups={[]}
          environments={environments}
          onChange={selectScope}
        />
      }
      description={gt`Include an account's history in Cost and Tokens. Limits are unchanged. Accounts sharing a history directory count together.`}
    >
      {reason || !target ? (
        <p className="px-3 py-3 text-xs text-muted-foreground sm:px-4">
          {reason ?? <T>Connect this machine to choose its accounts.</T>}
        </p>
      ) : (
        <UsageAccountRows key={target.environmentId} environmentId={target.environmentId} />
      )}
    </SettingsSection>
  );
}

/** List one row for each account whose history T3 Code can tell apart. */
function UsageAccountRows({ environmentId }: { readonly environmentId: EnvironmentId }) {
  const settings = useEnvironmentSettings(environmentId);
  return deriveProviderInstanceRows(settings, EMPTY_SERVER_PROVIDERS)
    .filter((row) => supportsForkUsageDashboardToggle(row.driver))
    .map((row) => (
      <UsageAccountRow key={row.instanceId} environmentId={environmentId} account={row} />
    ));
}

/** Save one account's choice in its provider config and keep the rest of that config. */
function UsageAccountRow({
  environmentId,
  account,
}: {
  readonly environmentId: EnvironmentId;
  readonly account: ProviderInstanceRow;
}) {
  const gt = useGT();
  const m = useMessages();
  const settings = useEnvironmentSettings(environmentId);
  const persistProviderInstance = usePersistEnvironmentProviderInstanceMutation(environmentId);
  const [isSaving, setIsSaving] = useState(false);
  const instance = account.explicitInstance ?? { driver: account.driver };
  const accountName = providerInstanceName(instance);

  /** The server settings stream refreshes the switch and the usage summaries after a save. */
  async function saveIncluded(included: boolean) {
    const { patch, providerInstanceMutation } = planProviderInstanceUpdate({
      settings,
      providers: EMPTY_SERVER_PROVIDERS,
      instanceId: account.instanceId,
      previous: instance,
      next: withForkUsageDashboardIncluded(instance, included),
      canWriteSettings: true,
    });
    setIsSaving(true);
    const save = settleProviderInstanceSave(
      await persistProviderInstance(providerInstanceMutation, patch),
      providerInstanceMutation,
      m,
    );
    setIsSaving(false);
    if (save.saved || save.error === null) return;
    toastManager.add({
      type: "error",
      title: gt`Could not save provider settings`,
      description: save.error,
    });
  }

  return (
    <SettingsRow
      title={
        <span className="flex items-center gap-2">
          <ProviderTitleIcon instance={instance} />
          {accountName}
        </span>
      }
      control={
        <Switch
          aria-label={gt`Include ${{ account: accountName }} in usage dashboard`}
          checked={isForkUsageDashboardIncluded(instance)}
          disabled={isSaving}
          onCheckedChange={(included) => void saveIncluded(included)}
        />
      }
    />
  );
}
