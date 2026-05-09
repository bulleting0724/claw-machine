---
name: git-commit-writer
description: Write clear professional Git commit titles and commit messages. Use when the user asks for a commit title, commit message, Git commit wording, changelog-friendly commit text, or wants to summarize staged or unstaged changes into a concise commit.
---

# Git Commit Writer

## Required Workflow

Before writing a commit title or message:

1. Inspect the relevant diff or change summary.
2. Identify the primary intent of the change.
3. Choose one commit type.
4. Choose a short scope when it adds clarity.
5. Write a concise title.
6. Write a short message body explaining what changed, why, and how it was validated.

Do not stage files, create commits, or push unless the user explicitly asks for that action.

## Commit Title Format

Use Conventional Commits:

```text
type(scope): summary
```

Allowed types:

- `feat`: User-facing feature.
- `fix`: Bug fix.
- `refactor`: Code restructuring without intended behavior change.
- `docs`: Documentation-only change.
- `style`: Formatting or visual styling change.
- `test`: Test-only change.
- `chore`: Maintenance, cleanup, or repository housekeeping.
- `perf`: Performance improvement.
- `build`: Build, packaging, dependency, or CI change.

Title rules:

- Keep the title under 72 characters when practical.
- Use imperative, present-tense wording.
- Do not end with punctuation.
- Prefer specific summaries over broad words like `update`, `change`, `misc`, or `stuff`.
- Use a scope that matches the affected area, such as `scene`, `prizes`, `rewards`, `physics`, `ui`, `docs`, or `build`.

## Commit Message Format

Output both a title and a message:

```text
Title:
type(scope): summary

Message:
type(scope): summary

- Main change.
- Reason or user-visible impact.
- Validation: checks run, or `Not run`.
```

Message rules:

- Keep the body to 2 to 5 bullets.
- Mention user-visible behavior, core logic changes, and validation.
- Do not list every file unless the file list clarifies ownership.
- Do not include unrelated changes.
- If the diff contains unrelated work, write the message only for the coherent change being committed and call out that unrelated changes should be split.

## Examples

Bug fix:

```text
Title:
fix(rewards): prevent no-aim misses from granting coins

Message:
fix(rewards): prevent no-aim misses from granting coins

- Align low-quality miss feedback with the near-miss reward threshold.
- Prevent rounds that say no points were earned from adding converted coins.
- Validation: node --check reward rules and simulated low-quality miss settlement.
```

Feature:

```text
Title:
feat(prizes): add capybara plush prize set

Message:
feat(prizes): add capybara plush prize set

- Replace the active prize descriptors with capybara plush variants.
- Add matching visuals, materials, collection goals, and labels.
- Validation: node --check scene, assets, i18n, and collection goal modules.
```

Rendering fix:

```text
Title:
fix(scene): connect held prizes to claw tips

Message:
fix(scene): connect held prizes to claw tips

- Add dynamic grip tethers between claw tips and prize contact marks.
- Reduce the visual gap while preserving existing catch and reward logic.
- Validation: node --check scene adapter and machine definitions.
```
