# Auto workspace

Measures whether the fork's Auto workspace gives a new worktree to a first prompt that asks for work
in the project, and keeps every other prompt in the current checkout. It runs the real prompt, from
`packages/provider-core/src/server/workspaceChoicePrompt.ts`.

Run from `evals` with a signed-in Personal Codex home. Each case uses one short Text Generation
call at low reasoning effort.

```bash
pnpm auto-workspace --model gpt-6-luna --home "$HOME/.codex-personal" --out runs/auto-workspace
```

Use `--case review` for a single call. Compare the actual and expected answer in `results.json`:
`checkout` or `worktree`. A doubtful prompt expects `worktree`.
Add a synthetic case to `cases.ts` with its source and expected answer, and keep both kinds.
