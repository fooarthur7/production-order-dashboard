# AI usage records

These files hold the longer prompts and outputs behind the [AI Usage Log](../../README.md#ai-usage-log) in the main README.

| File | Covers |
|---|---|
| [planning.md](planning.md) | Requirements, scope, technical plan, workflow and repository setup |
| [task-1.md](task-1.md) | Database, sample data and CI |
| [task-2.md](task-2.md) | Orders API |
| [task-3.md](task-3.md) | Web client shell and design rules |
| [task-4.md](task-4.md) | Orders page |
| [task-5.md](task-5.md) | Priority score and sorting |
| [task-6.md](task-6.md) | Sign-in |
| [task-7.md](task-7.md) | Acceptance testing and fixes |
| [task-8.md](task-8.md) | Documentation |
| [final-review.md](final-review.md) | Review of all the code before submission, and the improvements after it |

The last checks before submission and the iPhone check are described only in the main README.

## Who did what

| Who | Work |
|---|---|
| Me | Scope and product decisions. I approved each plan before work started, and each result, pull request and merge |
| Claude Code (Claude Opus 5.5, then Claude Opus 5.6) | Requirements notes, plans, `DESIGN.md`, prompts for Codex, test runs, browser checks, documentation and one style line after the iPhone check |
| Claude Code reviewer (Claude Fable 5.2, new session each time) | Independent reviews in tasks 1 to 3, of sign-in in task 7, of all the code and the improvements before submission, and of the last AI records |
| OpenAI Codex (gpt-6.3-astra) | All application code and automated tests, except that style line. Medium reasoning effort in tasks 1 to 4, low from task 5 |
| OpenAI Codex (gpt-6.3-astra, high effort, new read-only process each time) | Independent reviews in tasks 4 to 6 and of the task 8 documents |
| ChatGPT Skydive | One run through the main steps in Safari on a Mac |

## Choices in question boxes

Claude often asked me with a list of options and marked one as recommended. Many of the choices quoted here were the recommended ones. The mark is left out of the quotes. I made the decision each time.

## What was removed

The records are copied from my working notes by a script. These parts were removed or replaced with a label in square brackets:

- paths on my computers, process numbers and session numbers
- names of other programs on my computers
- one personal request that is not about this project's content, marked “[removed]” in planning.md
- names of files in my private workflow and quotes from them (my own prompts still mention “shared workflow documents”, and reviews mention a limit of two rounds)
- lists of private topics to search for, marked “[list of private topics removed]” in task-8.md
- advice for me on how to explain the project, marked “[advice on explaining the project removed]” in final-review.md. Every finding is still there
- links to local logs and screenshots, which now appear as plain text

The plans, screenshots, test logs and scripts themselves are not published. Reviews refer to them by file name and by criterion number, such as P1 or S8. The first session, which only collected the requirements, was not saved apart from one sentence.
