# Automatic thread groups

Run from `evals` with a signed-in Personal Codex home. Each case uses one short Text Generation
call at low reasoning effort. The six synthetic cases cover the fork's two example rules, priority,
no match and prompt injection.

```bash
pnpm thread-groups --model gpt-6-luna --home "$HOME/.codex-personal" --out runs/groups
```

Use `--case intent` for a single call. Compare the actual and expected rule in `results.json`.
Add a synthetic case to `cases.ts` with its source and expected rule number or `none`.
