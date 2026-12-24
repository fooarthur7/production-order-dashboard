# Planning and repository setup

2026-12-21. Claude Code (Claude Opus 5.5). No application code was written in this phase.

## 1. Collect the requirements

**Prompt.** Only this sentence was saved. The rest of the session was not kept, and I have not tried to recreate it.

> 你帮我做总结并准备一个项目的目录，过后再准备指令，我会在新项目的目录进行新会话，也可以叫新会话重新读取需求，再询问我下一步

*Translation: Summarise this for me and prepare a project folder, then prepare instructions. I will start a new session in the new project folder. The new session can also read the requirements again and then ask me about the next step.*

**Output.** A requirements checklist and an empty project folder.

**How it was used.** The checklist became the basis for every later plan.

## 2. Check the requirements and agree the scope

**Prompt**

> 这是 SuDu AI 的笔试项目（Production Order Dashboard），2026-12-26 前要交。
>
> 请先读：
> 1. [task records]/handoff-2026-12-21.md
> 2. 同目录的 requirements.md 和 task.md
>
> 然后按顺序做：
> 1. 用内置浏览器重新读一次题目原文（链接在 requirements.md，页面要逐段滚到底），和 requirements.md 对照，告诉我有没有遗漏或改动。
> 2. 用大白话总结：要做什么、哪些必须做、哪些是加分项。
> 3. 用提问方式问我 handoff 里列出的待定事项，每题给出你的建议。
> 4. 根据我的回答出计划和完成标准，等我批准后才开始写代码。
>
> 从这条提示词开始，如实记录 AI 使用情况，之后要写进 README 的 AI Usage Log。
> 建立公开 GitHub 仓库、推送默认分支、部署和提交给 SuDu AI，都要先问我。

*Translation: This is the SuDu AI pre-task (Production Order Dashboard), due before 2026-12-26. First read the handoff note, requirements.md and task.md. Then, in order: (1) read the original task again in the built-in browser, scrolling to the end, compare it with requirements.md and tell me what is missing or changed; (2) summarise in plain words what to build, what is required and what is a bonus; (3) ask me about the open points in the handoff note, with your suggestion for each; (4) write a plan and acceptance criteria from my answers, and wait for my approval before writing code. From this prompt on, record AI use truthfully for the AI Usage Log. Ask me before creating the public GitHub repository, pushing the default branch, deploying or submitting to SuDu AI.*

My written answers to its questions:

> 可以去调查看看有什么模板可以使用，或者借鉴别人的设计

*Translation: You can look into which templates we could use, or learn from other designs.*

> 你全权写代码，测试和审查，我就核对结果，把控每个阶段。完成后你就需要解释代码和具体内容 [removed]

*Translation: You write the code, tests and reviews. I check the results and control each stage. When it is finished, explain the code and the details to me [removed].*

> 先做效果图给我看看，这样我看不出什么样子

*Translation: Make mockups for me first. I cannot tell what it will look like from this.*

**Output**

- Six details that the first checklist had missed.
- Three rounds of questions, each with a suggestion.
- A comparison of four templates (Sakai, TailAdmin, Vuestic and shadcn-vue-admin) by license, dependencies and size.
- Three clickable HTML mockups with sample data.
- A plan with acceptance criteria.

**How it was used**

- I did not accept every suggestion. Claude suggested locking completed orders. I chose to let them be reopened.
- Claude suggested building the interface from scratch. I chose to start from a template.
- While drawing the mockups, Claude noticed that a large order could rank above an overdue one. I decided that overdue orders always come first.
- Claude first recommended mockup A, then changed to B after seeing them side by side. I chose B, the white ERP layout.
- I left deployment out of the plan.

## 3. List the rules

**Prompt**

> 先告诉我对方所有的要求和规则和条件，我再看看接下来该如何做，该如何安排任务和整理行程

*Translation: First tell me all of their requirements, rules and conditions. Then I will decide what to do next, how to arrange the tasks and how to plan the time.*

**Output.** The requirements grouped by deadline and submission, required work, AI rules, bonus items, scoring and points left open.

**How it was used.** After reading it I did not approve the first plan. I asked for a full technical plan and a task list instead.

## 4. Technical plan and task list

**Prompt**

> 1. 目前我们的方案是否已经符合对方的要求，规则和条件，例如技术要求，执行规则，架构，方向等等是否已经符合要求
>
> 2. 根据专业软件开发流程来执行的话，首先需要整理好技术要求，架构，前端，后端，SQL等等技术相关的资讯
> 3. 根据每个功能和要求进行任务分配和整理，设置优先级和困难程度，并预设每个任务的完成时间
> 4. 每个任务的流程都必须按照软件开发流程进行，可以读取并参考中央文档的流程，但每一步都需要报告和让我审阅，过后才可以进行下一步
> 5. 项目开始前先准备GitHub项目，整理此项目的文件夹里面的排版，过后在第一个任务开始前上传第一个commit并push到main，过后的任务都是以中央文档的流程执行，都是测试通过后开pr，没有问题才可以merge到main。但是第一个任务开始前还是需要跟我确认流程是否准确，没有问题才进行

*Translation: (1) Does our plan already meet their requirements, rules and conditions, for example on technology, process, architecture and direction? (2) To follow a professional development process, first set out the technical requirements, architecture, frontend, backend, SQL and other technical information. (3) Split the work into tasks by feature and requirement, with priority, difficulty and an estimated time for each. (4) Every task must follow the development process. You may use my shared workflow documents, but report every step and let me review it before the next one. (5) Before the project starts, prepare the GitHub project and tidy the folder layout. Push the first commit to main before the first task. After that, open a pull request only when tests pass and merge to main only when there are no problems. Confirm the process with me before the first task.*

My follow-up messages:

> 如果需要用命令行，需要做什么

*Translation: If we need to use the command line, what has to be done?*

> 另外我需要换一个流程就是，你写方案后，由codex写代码和做测试，过后交给你审查，就不需要双审查，而是另一个执行，你审查

*Translation: I also want to change the process. After you write the plan, Codex writes the code and the tests, then hands them to you for review. We do not need two reviews. One does the work and you review it.*

> 先具体说明流程，我没有问题后才开始任务0

*Translation: First explain the process in detail. Start task 0 only after I have no questions.*

**Output**

- A technical plan: architecture, folders, API, database schema, business rules, scaling and the reasons for each choice. [docs/architecture.md](../architecture.md) is based on it.
- A task list with ten numbered tasks.
- A speed test of the planned SQL with made-up data, and a small trial of Codex in a temporary folder. Neither is part of this repository.
- A description of the process. Each task stops three times for me: plan, result and merge.

**How it was used**

- I changed who does what: Claude plans and reviews, Codex writes the code and tests.
- I chose a GitHub no-reply address for commits and automatic checks with GitHub Actions.
- I approved the technical plan and the task list after the process was explained.

## 5. Task 0: repository setup

**Prompt**

> 没问题，开始

*Translation: No problem, start.*

**Output.** The first nine files: ignore rules, editor settings, `.env.example`, three `package.json` files, a draft README and `docs/README.md`.

**How it was used.** I asked what would happen next before agreeing (“接下来该如何做，先说明”, *explain first what to do next*), then answered “同意” (*agreed*). The files became the first commit without changes.
