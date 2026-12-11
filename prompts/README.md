# Prompts Directory

This directory stores the raw, unedited record of AI assistance used while building this project, as required by the assessment rules.

## What to save here

- **Full session exports**, exactly as produced by the AI tool. Do not edit, curate, or summarize them.
- Accepted formats: `.md`, `.txt`, `.json`, or `.jsonl` exports, or a plain-text file containing share links to the sessions.

## How to export

- **Cline (VS Code)**: open the task history, choose the task, and use the export/share option to download the conversation as Markdown or JSON. Save the file here untouched.
- **ChatGPT / Claude / Gemini web**: use the "Share" link and paste it into a file such as `session-links.txt`, one link per line with a short date prefix.
- **Copilot chat or other tools**: use their built-in export, or copy the full transcript into a `.md` or `.txt` file verbatim.

## Naming convention

```
YYYY-MM-DD-topic.<ext>
2026-12-11-initial-full-stack-scaffold.md
2026-12-11-backend-tdd-session.json
2026-12-11-frontend-midnight-velvet-ui.md
```

Add one file per working session so reviewers can follow the chronological build.

## Rules

1. Never edit the exported content — typos, dead ends, and discarded ideas are part of the record.
2. Do not paste secrets, tokens, or credentials into exports; the project keeps those in the gitignored `.env`.
3. If a tool only offers share links, keep the links file here and make sure link sharing is enabled for reviewers.
