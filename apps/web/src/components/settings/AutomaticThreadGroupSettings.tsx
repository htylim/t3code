import {
  MAX_THREAD_GROUP_PROMPT_LENGTH,
  MAX_THREAD_GROUP_RULES,
  type ServerSettings,
} from "@t3tools/contracts/settings";
import { T, useGT } from "gt-react";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useState } from "react";

import { randomUUID } from "../../lib/utils";
import { useEnvironments } from "../../state/environments";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { SettingsScopeProvider, useSettingsScope } from "./SettingsScopeContext";
import { EnvironmentScopeMenu } from "./SettingsScopeSentence";
import { SettingsSection, useSettingsControlLock } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";
import { useScopedSettings, useUpdateScopedSettings } from "./useScopedSettings";

type RuleDraft = ServerSettings["forkThreadGroupRules"][number] & { readonly key: string };

/** Keep the machine picker local to this section. The other Fork options are device preferences. */
export function AutomaticThreadGroupSettings() {
  const { search, selectScope } = useSettingsScope();
  return (
    <SettingsScopeProvider
      singleEnvironment
      search={{ machine: search.machine }}
      onChange={selectScope}
    >
      <GroupRulesSection />
    </SettingsScopeProvider>
  );
}

/** A server switch discards the previous machine's draft before another save is possible. */
function GroupRulesSection() {
  const gt = useGT();
  const searchableSetting = useSearchableSetting();
  const { environments } = useEnvironments();
  const { search, selectScope, target } = useSettingsScope();
  const { reason } = useSettingsControlLock({
    serverScoped: true,
    settingKeys: ["forkThreadGroupRules"],
  });
  const enabled = useScopedSettings((settings) => settings.threadGroupsEnabled);
  return (
    <SettingsSection
      {...searchableSetting("fork-automatic-thread-groups")}
      headerAction={
        <EnvironmentScopeMenu
          singleEnvironment
          value={search}
          groups={[]}
          environments={environments}
          onChange={selectScope}
        />
      }
      description={gt`The title model checks the first message and project of each new thread. The first matching rule wins. Existing threads stay where they are.`}
    >
      <div className="space-y-3 px-3 py-3 sm:px-4">
        {reason ? (
          <p className="text-xs text-muted-foreground">{reason}</p>
        ) : (
          <>
            {!enabled && (
              <p className="text-xs text-muted-foreground">
                <T>Turn on Thread groups in Labs to use these rules.</T>
              </p>
            )}
            <GroupRulesEditor key={target?.environmentId} />
          </>
        )}
      </div>
    </SettingsSection>
  );
}

/** Save the entire order together so incomplete rules never reach the classifier. */
function GroupRulesEditor() {
  const gt = useGT();
  const saved = useScopedSettings((settings) => settings.forkThreadGroupRules);
  const updateSettings = useUpdateScopedSettings();
  const [draft, setDraft] = useState<readonly RuleDraft[] | null>(null);
  const rules = draft ?? saved.map((rule, index) => ({ ...rule, key: `saved-${index}` }));

  /** Swap adjacent rules without changing their conditions. */
  function move(index: number, offset: number) {
    const next = [...rules];
    next[index] = rules[index + offset]!;
    next[index + offset] = rules[index]!;
    setDraft(next);
  }

  /** Keep the draft available if the server rejects the update. */
  function save() {
    const trimmed = rules.map(({ name, prompt }) => ({ name: name.trim(), prompt: prompt.trim() }));
    setDraft(null);
    updateSettings({ forkThreadGroupRules: trimmed }, { onFailed: () => setDraft(rules) });
  }

  return (
    <>
      {rules.map((rule, index) => (
        <div key={rule.key} className="space-y-2 border-b border-border/60 pb-3">
          <div className="flex items-center gap-2">
            <span className="w-4 shrink-0 text-center text-xs tabular-nums text-muted-foreground">
              {index + 1}
            </span>
            <Input
              aria-label={gt`Group name`}
              placeholder={gt`Group name`}
              maxLength={80}
              value={rule.name}
              onChange={(event) =>
                setDraft(rules.with(index, { ...rule, name: event.target.value }))
              }
            />
            <div className="flex shrink-0 gap-0.5">
              <Button
                variant="ghost-muted"
                size="icon-sm"
                aria-label={gt`Move up`}
                disabled={index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUpIcon />
              </Button>
              <Button
                variant="ghost-muted"
                size="icon-sm"
                aria-label={gt`Move down`}
                disabled={index === rules.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDownIcon />
              </Button>
              <Button
                variant="ghost-destructive"
                size="icon-sm"
                aria-label={gt`Delete rule`}
                onClick={() => setDraft(rules.toSpliced(index, 1))}
              >
                <Trash2Icon />
              </Button>
            </div>
          </div>
          <div className="pl-6">
            <Textarea
              aria-label={gt`Prompt`}
              placeholder={gt`When should a thread join this group?`}
              rows={2}
              maxLength={MAX_THREAD_GROUP_PROMPT_LENGTH}
              value={rule.prompt}
              onChange={(event) =>
                setDraft(rules.with(index, { ...rule, prompt: event.target.value }))
              }
            />
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={rules.length >= MAX_THREAD_GROUP_RULES}
          onClick={() => setDraft([...rules, { key: randomUUID(), name: "", prompt: "" }])}
        >
          <PlusIcon />
          <T>Add rule</T>
        </Button>
        {draft && (
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
              <T>Cancel</T>
            </Button>
            <Button
              size="sm"
              onClick={save}
              disabled={rules.some(({ name, prompt }) => !name.trim() || !prompt.trim())}
            >
              <T>Save changes</T>
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
