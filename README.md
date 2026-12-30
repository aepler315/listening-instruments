# Listening Instruments

Single-file browser instruments that turn audio into scenes. Open `index.html` for the hub, then drop any audio file into an instrument or press **Demo**. There is no build step and nothing to install.

- `the-witnessing/` is The One True Representation: seven blendable lenses over one scene, with a memory between listenings. `MANIFESTO.md` in that folder explains the idea.
- `fault-landscape/` combines Whose Fault Was the Chorus (bodies), The Interstice Commons (background) and Causal Vivarium (foreground).
- The other folders each hold one standalone instrument.

## Development: in-game notes to the agent

```
node dev/devserver.mjs        # http://localhost:5173/
```

The dev server injects a developer chat into every page. In any instrument:

- **F1** captures the frame, pauses the game and opens a note window with the screenshot attached.
- **Enter** sends the note; **Esc** closes the window and resumes.

Notes land in `.devnotes/` as `<timestamp>_<scene>.png` plus a matching `.json` (gitignored). In Claude Code, run **`/process-notes`** to fix each new note, record the fix in its JSON, mark it processed and commit it on its own. `git revert <hash>` undoes one fix.

The chat exists only when the pages are served by `dev/devserver.mjs`. The game files never reference it, and the Pages workflow publishes only the hub and the instrument folders. It also fails the deploy if any of them mention the dev chat.
