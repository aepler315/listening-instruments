---
description: Process new in-game developer notes from .devnotes/ (fix, record, commit one by one)
argument-hint: "[optional note id or filename to process only that note]"
allowed-tools: Read, Edit, Write, Glob, Grep, Bash(git status:*), Bash(git diff:*), Bash(git add:*), Bash(git commit:*), Bash(git rev-parse:*), Bash(git log:*), Bash(node dev/check.mjs:*)
---

Process the developer notes I sent from inside the game (F1 chat). Each note is a pair in `.devnotes/`:
`<id>.json` (note text, scene = instrument folder, game state, recent errors, visible HUD text) and `<id>.png` (screenshot of the game canvases at that moment; DOM panels are NOT in the image, their text is in `dom_text`).

Project facts: every instrument is a single self-contained `<scene>/index.html` (vanilla JS, canvas). The hub is `index.html`. No build step. `dev/` is dev tooling and must never be referenced by game files.

$ARGUMENTS

## Procedure

1. List `.devnotes/*.json`. Select notes whose `"status"` is `"new"` (if an argument was given, only that note). Sort oldest first by `id`. Never touch notes with any other status. That rule is how a note is never handled twice. If there are none, say so and stop.
2. Run `git status --porcelain`. Remember which files were already modified before you started; never stage those unless your fix touches them, and if a fix needs a file that already has my uncommitted edits, stop and ask instead of mixing them into the commit.
3. For each selected note, one at a time:
   a. Read the JSON and look at the screenshot PNG (Read the image file). Use `scene`, `state`, `errors`, `dom_text` to locate the problem.
   b. Find the responsible code in `<scene>/index.html` (or the hub). Make the smallest fix that solves what the note describes. Match the file's existing style. Do not reformat unrelated code.
   c. Verify: `node dev/check.mjs <every html/js file you changed>` must pass.
   d. Commit only the files you changed for this note (`git add <files>`; `.devnotes/` is gitignored, don't force-add it). Commit message format:
      ```
      devnote(<scene>): <short imperative summary of the fix>

      Note: "<the note text, verbatim>"

      Fix: <1-3 sentences on what you changed and why>
      Devnote-Id: <id>
      ```
   e. Update the note JSON (keep all existing fields): `"status": "processed"`, `"fix_summary"`, `"files_changed"` (array), `"commit"` (`git rev-parse --short HEAD`), `"processed_at"` (ISO time).
   f. If the note is unclear or the problem can't be found or reproduced from the evidence, do NOT guess-edit code: set `"status": "needs-info"` and add `"agent_question"` explaining what you need. Make no commit for it. (I can reset it to `"new"` after answering.)
4. Finish with a short table: note id → status → one-line summary → commit hash.
