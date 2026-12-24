# Final code review and improvements

2026-12-24. Reviews: three new Claude Code reviewers (Claude Fable 5.2). Changes to code and tests: Codex (gpt-6.3-astra, low). Prompts, documents and browser checks: Claude Code (Claude Opus 5.6).

**Prompts**

> 今天就开始

*Translation: Start today.* I had planned the review of all the code for the next day.

I made the later choices in question boxes. The Chinese text is the option I picked:

| Question | My choice |
|---|---|
| Which improvements to make | 补测试, 整理后端, 几处小修 (*add tests, tidy the server, a few small fixes*), which was all of them |
| What Cancel does in New order | 全部清空 (*clear everything*) |
| After “may already have been saved”, Cancel never cleared the form | 第二次就清空 (*clear it the second time*) |
| Pull request and merge | 同意，开 PR (*agreed, open the pull request*), then 同意，通过就合并 (*agreed, merge if the checks pass*) |
| A server test ran out of time while preparing | 放宽 (*allow more time*) |

**Output**

- Two reports, one on the server and one on the client. Both passed. Nothing had to be fixed.
- Eleven points that were worth improving. Claude checked each one before I chose:

| No. | Point | Result |
|---|---|---|
| A1 | The sign-in attempt limit was in `app.ts`, but the architecture document said middleware | Moved |
| A2 | A general `validate` function was in the file for order rules | Moved to its own file |
| A3 | The two repositories used different naming | Made the same |
| A4 | No test noticed when the 15-minute window was changed to 1 minute | Test added |
| A5 | The password hash settings were written twice | Kept once |
| A6 | The README did not mention `trust proxy` | Added |
| B1 | No test noticed a wrong address in the sign-in request | Test added |
| B2 | After Cancel, New order opened again with the old input and errors | Cleared, my choice |
| B3 | The time zone test for due dates could not fail in UTC or Malaysia | Test added |
| B4 | The page had no icon, which caused a 404 in the console | Icon added |
| B5 | A button passed on a value that nobody used | Removed |

**How it was used**

- Codex made the changes in three rounds. Every new test was proved by breaking the matching code on purpose.
- A third new reviewer checked the first round and passed it. It noticed that the form could not be cleared at all after “may already have been saved”, and that one line had no test. I chose the new behaviour, and Codex added it with two tests.
- That second round and the longer time limit were checked by Claude, not by another review.
- Smaller points in the reports were left as they are. For example, a product name made only of invisible characters is accepted, and the API cannot recognise a repeated request after a lost connection. The form warns about the second case.

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Review request for all the code (Chinese)</summary>

**English translation**

Full code review before submission

2026-12-24. Look at the code of the whole repository, not only the latest changes. Two reviewers work at the same time: A reads the server and the repository configuration, B reads the client. Read only.

Background
- This is a job application project in a public repository with no production environment. The assessor will follow the README to run it locally and will read the code. The user must be able to explain every part. It will be submitted before the evening of 2026-12-25.
- The user's words: “when everything is finished, prepare the acceptance information → fill the gaps → full code review → explanation”; on 2026-12-24 “start today”.
- Repository: [repository], branch main, HEAD d258c23.
- Requirements of the task: requirements.md in the same folder. The scoring looks at code quality (modular components, consistent naming, error handling, DRY, SOLID), completeness, scalability, tests, documentation, technical decisions and bonus items.
- Design file: DESIGN.md in the repository. Assumptions and Known limitations in the README are trade-offs the user accepted and are not defects. It is a defect only if the README and the code differ.
- Do not read: task.md, ai-usage-log.md, codex/, any task-\*-review\*.md, or docs/ai-usage/ in the repository. This avoids influence from earlier conclusions.

Scope
- A: all of server/ (including tests), package.json, the direct dependencies in package-lock.json, .github, .env.example, .gitignore, eslint.config.js, tsconfig; what README and docs/architecture.md say about the server.
- B: all of client/ (including tests), index.html, the vite configuration, THIRD_PARTY_NOTICES.md; whether it matches the server API; what README and DESIGN.md say about the client.

How to look
1. Read every source file completely, do not sample. Start from what the user does, follow it to the database and back.
2. Look for real errors: unusual input, concurrency, time zones and dates, errors and retries, late responses, expired sessions, resources that are not released, shutdown, and behaviour with a wrong configuration.
3. Security: SQL, XSS, ways around sign-in, ways around the attempt limit, secrets, logs, dependencies.
4. Code quality: report only what an assessor would really mark down or the user could not explain (repeated logic, mixed responsibilities, dead code, misleading names or comments, too much complexity). At most 8 points each, with the reason why it is worth changing before submission. Do not report pure style.
5. Tests: important behaviour without a test, or tests that still pass when the code is broken. You may break the code on purpose in a temporary copy to prove it.
6. Run what you can run yourself. Say what you ran and what you only concluded from reading the code.

Limits
- Do not change files in the repository; `git status` must be clean before and after. Do not commit, push or install anything from the network.
- To run or break code, put a copy in a folder made with `mktemp -d`: `git archive HEAD | tar x`, and copy node_modules from the repository with `cp -Rc` (no symbolic link, it would lead back to the original repository). Put the database there too (DATABASE_PATH).
- Ports: A uses 3110–3119, B uses 3120–3129. Do not use 3000 or 5173 (the user may be using them) and do not touch server/data in the repository. Stop only processes you started.
- Use browsers only in headless mode with a temporary profile, and do not touch the user's browser. Run tests in separate parts, keep each command to about one minute and do not overload the computer.
- Do not read .env, and do not write passwords, hashes, keys or tokens in the result.

Output (in Chinese)
Start: your model, the files you read, the commands you really ran and the key results.
For each problem: level (must fix / should fix / note only), which requirement it breaks, file and line, how to reproduce it (ran it or concluded it), consequence, smallest change. List uncertain points as “to be confirmed”. If there are none, say so.
End: what you could not check; the conclusion (pass / changes needed / not enough evidence); a few sentences in plain words.

**Original**

#### 提交前完整代码审查

2026-12-24。看整个仓库的代码，不只是最近的改动。两位审查者同时做：A 看后端和仓库配置，B 看前端。只读。

##### 背景
- 这是求职笔试，仓库公开，没有生产环境。评审会照 README 在本机运行，并读代码。用户要能讲清楚每个部分。提交在 2026-12-25 晚上前。
- 用户的话：“都完成后准备验收资讯 → 补缺口 → 完整代码审查 → 讲解”；2026-12-24“今天就开始”。
- 仓库：[repository]，分支 main，HEAD d258c23。
- 题目要求：同目录 requirements.md。评分看：代码质量（模块化组件、命名一致、错误处理、DRY、SOLID）、功能齐全、扩展性、测试、文档、技术决定、加分项。
- 设计文件：仓库 DESIGN.md。README 的 Assumptions 和 Known limitations 是用户接受的取舍，不算缺陷；README 说得和代码不一致才算。
- 不要读：task.md、ai-usage-log.md、codex/、所有 task-\*-review\*.md、仓库的 docs/ai-usage/。避免受以前结论影响。

##### 范围
- A：server/ 全部（含测试）、package.json、package-lock.json 的直接依赖、.github、.env.example、.gitignore、eslint.config.js、tsconfig；README 和 docs/architecture.md 里关于后端的说法。
- B：client/ 全部（含测试）、index.html、vite 配置、THIRD_PARTY_NOTICES.md；和后端接口是否对得上；README、DESIGN.md 里关于前端的说法。

##### 怎么看
1. 每个源文件都完整读一遍，不抽查。从用户操作出发，跟到数据库再回来。
2. 找真正的错误：边界输入、并发、时区和日期、出错和重试、晚到的响应、登录过期、资源没释放、停机、配置写错时的行为。
3. 安全：SQL、XSS、鉴权绕过、限流绕过、密钥、日志、依赖。
4. 代码质量：只报评审会真的扣分或用户讲不清的（重复逻辑、职责混乱、死代码、误导的名字或注释、过度复杂）。每人最多 8 条，写明为什么值得在提交前改。纯风格不报。
5. 测试：关键行为没有测试保护，或测试坏了代码也照样通过的地方。可以在临时副本里故意改坏代码来证明。
6. 自己能跑的就跑，写明哪些是跑出来的，哪些只是读代码推断。

##### 限制
- 不改仓库里的文件，`git status` 前后都要干净。不提交、不推送、不联网装东西。
- 要运行或改坏代码时，在 `mktemp -d` 建的目录里放副本：`git archive HEAD | tar x`，node_modules 用 `cp -Rc` 从仓库复制（不要用软链接，会解析回原仓库）。数据库也放那里（DATABASE_PATH）。
- 端口：A 用 3110–3119，B 用 3120–3129。不要用 3000、5173（用户可能正在用），不要碰仓库的 server/data。只停自己启动的进程。
- 浏览器只用无头模式和临时配置，不碰用户的浏览器。测试分开跑，每条命令控制在一分钟左右，别压垮电脑。
- 不读 .env；不在结果里写密码、哈希、密钥、token。

##### 输出（中文）
开头：你的型号、看过的文件、实际跑的命令和关键结果。
每个问题：级别（必须修 / 应该修 / 只记录）、违反哪条要求、文件和行号、怎么复现（跑过还是推断）、后果、最小修改。把握不高的列“待确认”。没有就说没有。
结尾：没能检查的；结论（通过 / 需要修改 / 证据不足）；几句大白话。

</details>

<details>
<summary>Claude review of the server (Chinese)</summary>

#### 审查者 A 报告：后端和仓库配置

**结论：通过。** 没有发现必须修的问题。下面 3 条“应该修”是代码质量打磨，不阻塞提交，做不做由用户定。

##### 开头

- **型号**：Claude Fable 5.2（claude-fable-5-2）。
- **审查对象**：`[repository]`，分支 main，HEAD `d258c23`。审查前后 `git status` 都是干净的，HEAD 未变。
- **完整读过的文件**：
  - `server/src/` 全部 24 个文件。
  - `server/tests/` 全部 9 个文件。
  - 根目录 `package.json`、`server/package.json`、`package-lock.json`（直接依赖、来源、完整性字段）。
  - `.github/workflows/ci.yml`、`.env.example`、`.gitignore`、`.gitattributes`、`.editorconfig`、`eslint.config.js`、`server/tsconfig.json`、`server/tsconfig.build.json`。
  - `README.md`、`docs/architecture.md`、`docs/README.md`。
  - `client/vite.config.ts` 只看了它怎么读 `PORT`，其他 client 内容没看。
- **按要求没读**：`task.md`、`ai-usage-log.md`、`codex/`、`task-*-review*.md`、`docs/ai-usage/`、`.env`。

###### 实际跑过的（都在临时副本里，库用临时 `DATABASE_PATH`，端口 3110 和 3111）

| 检查 | 结果 |
|---|---|
| server 的 `vitest run` | 8 个文件、140 个测试全过，约 14 秒。和 README 写的 140 一致 |
| server 的 `tsc --noEmit`、`tsc -p tsconfig.build.json` | 都退出 0 |
| 根目录 `npm run lint` | 退出 0 |
| `npm ls --all` | 退出 0，lock 文件和 `package.json` 一致 |
| `npm run db:seed` 三种用法 | 首次 30 条退出 0；再跑拒绝覆盖退出 1；`-- --reset --count 5000` 退出 0。和 README 一致 |
| 启动 `node dist/index.js` 和 `tsx watch`（dev 脚本） | 都能起来，未登录访问返回 401 |
| 配置写错 | 端口被占、`PORT=abc`、时区无效、生产缺 `JWT_SECRET`、密钥太短，都给出一行明确信息并退出 1 |
| 用 curl 打接口 | 登录、列表、新增、改状态；闰年日期（2028-02-29 收，2027 和 2100 的 02-29 拒）；`quantity` 的各种写法；`__proto__`；重复键；无 Content-Type；非对象 JSON；路径大小写、尾斜杠、`%6f` 编码；DELETE 和 PUT 返回 404；7 种畸形 token 全 401；Basic 和 query 里带 token 都 401；超大头 431 |
| 限流 | 换 4 种路径写法并带伪造的 `X-Forwarded-For`，仍是第 11 次起 429，带 `Retry-After` |
| 5000 条时的响应 | 4 种列表请求每次 2–8 毫秒 |
| 查询计划 | 按到期日排序和按状态筛选都走了对应索引，和 `docs/architecture.md` 的说法一致 |
| `npm audit` | `--omit=dev` 0 个漏洞；全量 5 个 moderate，都在开发依赖。和 README 一致 |
| `gh run list`、`gh repo view` | HEAD `d258c23` 的 CI 成功；仓库是 PUBLIC |
| git 历史 | 没提交过 `.env`、数据库或密钥文件；没出现过带值的 `JWT_SECRET=` |
| lock 文件来源 | 499 个包全部来自 registry.npmjs.org；缺 integrity 的 6 个是 tailwind wasm 包里捆绑的依赖，正常 |
| 演示密码 | `seed.ts` 和 README 两处一致，并且实测能登录 |

另外做了 4 个“故意改坏”的实验，结果见“只记录”第 1、2 条。

##### 必须修

没有。

##### 应该修

这 3 条都是代码质量，评审按“模块化、命名一致、DRY、SOLID”打分时可能会问到。它们是仓库现状，不是某次改动引入的。

###### 1. 登录限流的记账逻辑写在 `app.ts` 里，位置和文档不符 [advice on explaining the project removed]

- **位置**：`server/src/app.ts` 第 18–44 行（`MemoryStore`、`release`、`settleError`），以及 `server/src/routes/auth.ts` 第 13、19 行（路由收一个 `release` 回调并自己调用）。
- **违反**：评分项“模块化、职责清楚”。`docs/architecture.md` 第 13 行的图和第 27 行的表把限流归在 Middleware（`server/src/middleware`），实际不在那个目录。
- **后果**：`createApp` 既组装应用，又实现“只按登录结果计数”的规则，而且对中间件顺序有隐含依赖。[advice on explaining the project removed]
- **这段在做什么**（读代码加测试确认）：
  - 每个登录请求先占一个名额。
  - 成功、校验失败、JSON 坏了、429、500 都把名额还回去。
  - 只有密码错不还，所以 10 次密码错后封到窗口结束。
  - 进行中的请求也占名额，所以并发最多做 10 次 scrypt。
- **最小修改**：把第 18–34 行和 `settleError` 搬到 `server/src/middleware/login-attempt-limit.ts`，导出 `{ limit, release, settleError }`；`app.ts` 只留挂载。行为不变，`tests/auth.test.ts` 的 11 个测试能兜住。
- [advice on explaining the project removed]

###### 2. `validate` 放在 `order-schemas.ts`，登录路由却从“订单 schema”里引入它

- **位置**：`server/src/routes/order-schemas.ts` 第 36–51 行；`server/src/routes/auth.ts` 第 4 行。
- **违反**：评分项“命名一致、模块职责”。文件名误导。
- **后果**：不影响运行，只影响评审观感。
- **最小修改**：把 `validate` 移到 `server/src/routes/validate.ts`，改两处 import。

###### 3. 两个 repository 的写法不一致

- **位置**：`server/src/repositories/user-repository.ts` 第 3–5 行；`server/src/services/auth-service.ts` 第 14 行。
- **违反**：评分项“命名一致”。
- **现象**：
  - order repository 用别名把列转成 camelCase（`productName`、`dueDate`），user repository 直接返回 `password_hash`。
  - db 参数类型一个写 `Database.Database`，一个写 `ReturnType<typeof openDatabase>`。
- **后果**：不影响运行。
- **最小修改**：SQL 改成 `password_hash AS passwordHash`，`auth-service.ts` 跟着改一处，参数类型统一成一种。`tests/auth.test.ts` 第 73 行按参数位置取值，不受影响。

##### 只记录（不要求改）

1. **故意改坏后测试仍全过的 4 处**（跑出来的）：
   - `app.ts` 的 `windowMs` 从 15 分钟改成 1 分钟。README 写的“15 分钟”没有测试保护。
   - 去掉 `release` 里“窗口已过期就不还名额”的判断。
   - `require-auth.ts` 的正则去掉 `Bearer` 前缀要求。任何方案名带有效 JWT 都能过；token 本身仍要有效，不算漏洞。
   - `auth-service.ts` 第 9 行 `dummy` 的 scrypt 参数改小（见下一条）。
   - 其余关键行为都有测试直接断言：鉴权先于解析、状态流转、并发冲突、逾期判断、优先级取整、生产不建演示账号、错误不泄露内部信息。
2. **scrypt 参数写了两份**：`server/src/domain/password.ts` 第 3 行和 `server/src/services/auth-service.ts` 第 9 行。现在数值一致，没有问题。以后只改一处的话，不存在的用户名会回得更快，可以被用来探测用户名，而且没有测试会发现。顺手修法是从 `password.ts` 导出一个用同一组参数生成的占位记录。
3. **“逾期”规则有三处**：`server/src/services/order-service.ts` 第 13 行、`server/src/domain/order-priority.ts` 第 4–5 行、`server/src/repositories/order-repository.ts` 第 34 行的 SQL。三处现在一致并各有测试。数量上限 1000000 和名称上限 120 也同时写在 `schema.ts` 和 `order-schemas.ts`，架构文档已说明数据库是有意重复这些规则。
4. **service 的类型来自 `ReturnType<typeof createOrderRepository>`**，没有单独的接口。[advice on explaining the project removed] domain 目录不依赖 Express 和 SQL；service 只在类型上依赖仓储；架构文档已老实写了换数据库要改 repository 并改成异步。
5. **`server/src/index.ts` 没有 SIGTERM/SIGINT 处理**。实测 kill 后进程直接退出，留下 `-wal` 和 `-shm` 文件，下次打开自动恢复，不丢数据。数据库路径写错时（指向目录、父目录建不了）是带堆栈的崩溃退出 1，不像其他配置那样给一行友好信息。
6. **没设 `trust proxy`**。README 说部署时前面要加一个 web 服务器；那样所有人会共用代理的 IP，10 次错误密码会把所有人锁 15 分钟。本项目没有部署，不算缺陷。README“Before real use”里可以加一句。
7. **产品名只含零宽字符（U+200B）能通过校验**，列表里看起来是空白。实测返回 201。孤立代理字符会被存成 U+FFFD，不崩。
8. **`POST /api/orders` 没有幂等键**，网络超时后重试会多建一张订单。表结构只靠 `CREATE TABLE IF NOT EXISTS`，没有迁移机制。`db:seed --count` 没有上限，填极大数字会把进程撑爆。

##### 安全清单核对

- **SQL**：全部参数化。拼进 SQL 的只有按枚举选出的固定片段。
- **XSS**：API 只回 JSON。实测 `<img onerror>` 原样入库并返回，这是对的；页面转义归审查者 B。
- **登录和权限**：`/api/orders` 下所有方法先验 token，再解析请求体（有测试）。只有一个角色，没有“别人的数据”，不存在越权。
- **滥用**：登录有限流，上面已实测。订单接口要登录，请求体上限 100kb。
- **AI、SSRF、上传**：项目里没有这些功能。
- **密钥**：演示密码是有意公开的；README 已注明只供本地演示，生产模式下 seed 不建这个账号（有测试）。`.env` 被忽略，历史里没有密钥。500 错误只进服务端日志，解析失败的请求体不会被打印。
- **依赖和配置**：来源、lock、audit 见上表。没开 CORS，关了 `x-powered-by`，CI 权限只有 `contents: read`。

##### README 和 architecture.md 里关于后端的说法

逐条对过，没有发现和代码不一致的地方。除上表已列的之外，还对过：优先级公式和例子、状态流转、API 表、错误码表、限流描述（10 次、15 分钟、IPv6 按 /56、进行中的请求也计数）、token 8 小时、`.env.example` 的注释。唯一的小出入是“应该修”第 1 条里说的限流代码位置。

##### 待确认

没有。

##### 没能检查的

- `npm ci` 全新安装没跑（不联网装东西）。CI 在 Ubuntu 的 Node 22 和 24 上跑过并成功；本机只验证了 Node 24.21。
- 没在 Windows 上跑。
- `docs/ai-usage/` 按要求没读，所以没核对里面是否残留私人路径或敏感内容，也没核对 README 的 AI Usage Log 和原始记录是否一致。这次两位审查者都不覆盖这一块。
- client 内部实现、前后端接口字段是否对得上，归审查者 B。
- README 里“真实浏览器检查”和“5000 条 60 次测速”的原始数据不在仓库里，无法复核。我自己测的单次请求 2–8 毫秒，和它不矛盾。

##### 结论

**通过**（后端和仓库配置范围）。

##### 大白话

- 我把后端每个文件都读了一遍，又在一份临时拷贝里真的跑了一遍：140 个测试全过，照 README 的步骤能装数据、能启动、能登录、能建单和改状态，乱填的输入都被挡住，密码连错 10 次会被锁。
- 没找到会让评审跑不起来、算错或者有安全漏洞的地方，README 说的和代码做的也对得上。
- 剩下 3 个建议是“代码摆放更整齐”：限流那段搬到它该在的文件夹、一个通用函数换个文件、两处命名统一。不改也能交。
- 限流那段是后端最绕的一块。[advice on explaining the project removed]
- 还有一块这次没人看：公开的 `docs/ai-usage/` 里有没有残留私人信息，提交前值得单独看一眼。

</details>

<details>
<summary>Claude review of the client (Chinese)</summary>

#### 审查报告 B（前端）— 提交前完整代码审查

**结论：通过。** 没有发现必须修的问题。有 1 条建议在提交前补的测试、1 条要用户定的交互取舍、5 条只记录。产品代码不需要改就可以提交。

##### 开头

- **型号**：Claude Fable 5.2（claude-fable-5-2）。只读审查，没有参与这次开发。
- **对象**：`[repository]`，分支 main，HEAD d258c23。审查前后 `git status` 都是干净的，HEAD 没变，没碰 `server/data`，没读 `.env`。
- **完整读过的文件**：
  - `client/` 全部源码：`index.html`、`package.json`、`vite.config.ts`、`tsconfig.json`、`src/` 下 `main.ts`、`App.vue`、`env.d.ts`、`api/`、`lib/`、`router/`、`stores/`、`types/`、`views/`、`components/`（layout 3 个、orders 7 个、ui 8 个）、`styles/main.css`。
  - `client/tests/` 全部 7 个文件。
  - `THIRD_PARTY_NOTICES.md`、`README.md`、`DESIGN.md`、`docs/architecture.md`。
  - `server/src` 全部文件，只用来核对接口契约。
  - 按要求没读 task.md、ai-usage-log、codex/、review 文件、`docs/ai-usage/`。
- **运行环境**：全部在临时副本里跑（`git archive HEAD | tar x`，node_modules 用 `cp -Rc`）。Node 24.21.0。API 用 3120 端口，Vite 用 3121，无头 Chrome 159 用 3125 和临时配置目录。

###### 实际跑过的命令和结果

| 检查 | 结果 |
|---|---|
| `npx vitest run`（client） | 125 个全过，约 5 秒 |
| 同上，TZ 设为 America/Los_Angeles、Pacific/Kiritimati、UTC | 各 125 个全过 |
| `npx vue-tsc --noEmit` | 通过 |
| `npx eslint client` | 通过 |
| `npx vite build` | 通过；JS 206 KB（gzip 73 KB），CSS 21.6 KB，字体已打包 |
| 构建产物里搜演示密码、`JWT_SECRET`、`scrypt` | 都是 0 处 |
| 起真实 API 和 Vite，用 curl 经代理核对契约 | 登录、列表、新增、改状态、400/401/404/409 的返回字段都和 `client/src/types/order.ts`、`client/src/api/orders.ts` 的检查一致 |
| 故意改坏代码（23 处，每处单独跑全部测试） | 18 处被测试抓到，5 处没抓到（见问题 1、只记录 1；另一处是等价改动，不算） |

###### 无头 Chrome 里实际走过的流程（都正常）

- **登录**：未登录访问 `/` 跳到 `/login`；空提交和错密码都有提示，密码被清空，焦点正确；登录后焦点落在主内容。
- **列表**：20 行，7 栏，汇总数字和分页文字正确；按到期日排序是升序，按优先级排序是降序。
- **新增**：空表单三条错误；商品名填 `<script>` 和 `<img onerror>` 后只显示成文字，没有弹窗，表格里没有生成对应元素。
- **改状态**：Start、Complete、Reopen 都生效；汇总和焦点跟着更新；行离开筛选后焦点回到标题。
- **冲突**：用另一个 token 先改掉订单，再点页面上的旧按钮，出现 409 提示，行刷新成真实状态。
- **筛选和翻页**：连点四个筛选只显示最后一个的结果；翻到最后一页 Next 变为不可用。
- **键盘**：Tab 第一站是 Skip to content；只用键盘能建单；对话框里 Tab 8 次焦点不出框；Esc 关闭后焦点回到触发按钮。
- **窄屏 320**：没有横向滚动；表格变成卡片；抽屉能开能关。
- **登出**：sessionStorage 清空，localStorage 只留一条 `orders.ended.<jti>`；后退和直接访问 `/orders` 都回到登录页。
- **API 停掉**：筛选、改状态、新增各有提示；已有的行保留；筛选按钮回到原来的选项。
- **会话失效**（重启 API 换签名密钥）：点 Retry 跳到登录页并显示 “Your session has ended”。对话框开着时失效也一样，没有残留遮罩，页面可以用真实鼠标点击，重新登录正常。
- **设备时区落后工厂**（模拟洛杉矶）：表单允许选设备的“今天”，服务器拒绝，错误显示在到期日栏位下。这和 README 的 Assumptions 一致。
- 整个过程控制台没有 Vue 警告和页面异常，只有 favicon 404，以及故意触发的 401 和 5xx。

##### 安全清单核对

| 类别 | 结果 |
|---|---|
| 用户输入显示在页面 | 没有 `v-html` 或 `innerHTML`，全部用插值；实测注入内容只显示成文字。`[data-order="${id}"]` 里的 id 先经过 `isOrder` 的整数检查 |
| 登录和权限 | 路由守卫挡住所有非登录页；服务端 `/api/orders` 不带 token 返回 401（实测）。token 只加在 `/api/orders` 请求上，登录请求不带（有测试，改坏能抓到） |
| 密钥和个人数据 | 前端产物里没有密钥；`.env` 没入库；Vite 没把 `.env` 暴露给页面；localStorage 只存 jti 和过期时间，不存 token（有测试） |
| 依赖和配置 | 没有 CORS `*`；开发时走同源代理；没有调试开关带进产物。`npm audit` 要联网，没跑 |
| 滥用 | 页面能显示 429 的提示；限流本身是后端范围，归审查者 A |
| SSRF、AI 功能、上传 | 前端没有涉及 |

token 放在 sessionStorage、多标签登出、服务器不能撤销 token，README 都已写明，按用户接受的取舍处理，不算问题。

##### 问题

###### 1. 应该修（只加测试）：登录请求的地址、内容和请求头没有任何测试保护

- **违反的要求**：评分项“测试”，属于关键行为没有测试保护。登录是加分项，但它挡在所有页面前面。
- **是不是原有问题**：是现有代码的状态，不是某次改坏造成的。
- **位置**：`client/src/stores/auth.ts:8-11`（请求）；`client/tests/auth.test.ts:59-63`（只检查调用次数和没有 Authorization 头）。
- **复现（跑过）**：在临时副本里分别做三处改动，125 个前端测试每次都全过：
  - 把 `'/api/auth/login'` 改成 `'/api/auth/signin'`；
  - 把请求内容改成 `{ user, pass }`；
  - 删掉 `Content-Type` 头。
- **对比**：订单的三个请求在 `client/tests/orders.test.ts` 里是逐字断言的，改坏立刻被抓到。
- **后果**：以后有人改动登录请求，测试全绿但真实登录失败，评审照 README 运行时第一步就进不去。现在的代码本身是对的，浏览器里实测登录成功。
- **最小修改**：在 `client/tests/auth.test.ts` 那条 “guards unknown pages…” 测试里加一条断言，检查 `fetchMock.mock.calls[0]` 的地址是 `/api/auth/login`、方法是 POST、带 `Content-Type: application/json`、内容是 `{ username: 'manager', password: <填入的值> }`。不用改产品代码。

##### 待确认

###### 2. New order 点 Cancel 后再打开，旧输入和旧的红色错误都还在

- **位置**：`client/src/components/orders/OrderFormDialog.vue:27-31`（`setOpen`）和 `:84`（Cancel 按钮）。
- **复现（跑过，无头 Chrome）**：
  1. 点 New order，商品名填 “Half typed”，数量填 0，点 Create order，出现两条错误。
  2. 点 Cancel。
  3. 再点 New order：三个值和两条红色错误原样出现，栏位仍标为无效。
- **看起来部分是有意的**：`client/tests/OrdersPage.test.ts:303-306` 明确断言，在“结果未知”的失败后点 Cancel 再打开，输入要保留，方便用户先看列表再重试。
- **拿不准的地方**：普通的 Cancel 是否也该保留，DESIGN.md 和 README 都没写。评审随手点一下 Cancel 再打开，可能把它当成“取消没清空”。
- **如果要改，最小范围**：只在 `setOpen` 里处理，两种做法选一种：
  - 打开时清掉 `errors` 和 `message`，保留草稿；
  - Cancel 时，如果当前不是“可能已保存”的提示，就把草稿和错误一起清掉。
- 这是产品取舍，要用户定。[advice on explaining the project removed]

##### 只记录（不必在提交前改）

1. **到期日显示的时区保护在本机和 CI 上是空的。**
   - 位置：`client/src/lib/order-format.ts:2-4`，测试在 `client/tests/OrdersPage.test.ts:74`。
   - 跑过：删掉 `timeZone: 'UTC'` 后，测试在 Asia/Kuala_Lumpur 下照样全过，只有 TZ=America/Los_Angeles 才失败。按同样的道理，在 UTC 的 CI 上也会过（这一点是推断，没单独跑）。
   - 现在的代码是对的：洛杉矶时区下实测仍显示 14 Dec 2026。
   - 要补的话，给这条测试固定一个西半球时区。

2. **`index.html` 没有 favicon。**
   - 位置：`client/index.html:3-7`。
   - 跑过：开发时控制台有一条 `favicon.ico 404`，评审开 DevTools 会看到。
   - 加一行 `<link rel="icon" href="data:,">` 就没有了。

3. **事件参数没人用。**
   - 位置：`StatusActions.vue:7,21` 和 `OrderTable.vue:9,59` 一路往上传 `event: MouseEvent`；`OrdersView.vue:102` 的 `change(order, status)` 不接。
   - 读代码推断。属于小的死代码。

4. **同一个 `session` 有两个导入来源。**
   - 位置：`App.vue:5`、`router/index.ts:3`、`AppHeader.vue:5` 从 `@/stores/auth` 取（`auth.ts:4` 转出口）；`stores/orders.ts:3`、`api/http.ts:1` 从 `@/stores/session` 取。
   - 不影响运行。评审看“命名一致”时可能会问。

5. [advice on explaining the project removed]
   - `client/src/stores/orders.ts:26-98`：`latest`、`pending`、`finish`、`background` 四个变量合起来做“只认最新一次请求、几处调用共用一个结果、区分导航失败和后台刷新失败”。
   - `client/src/views/OrdersView.vue:57-126`：焦点恢复（`canRestore` 和 `change` 里的临时 watch）。
   - 逻辑我逐条推过，也用改坏代码验证过有测试守着（丢掉 `request !== latest` 的判断会让 6 个测试失败）。不是缺陷，但对一个 4 到 6 小时的题目偏重。[advice on explaining the project removed]
   - 另外，校验规则在 `client/src/lib/order-validation.ts` 和 `server/src/routes/order-schemas.ts` 各有一份，订单类型前后端也各一份。README 已说明“页面先快速检查，服务器说了算”。[advice on explaining the project removed]

##### README、DESIGN.md、architecture.md 里关于前端的说法

逐条对过，没有发现和代码不一致的地方：

- 列表栏位、默认按优先级排序、汇总数字统计全部订单。
- 前端 125 个测试。
- 多标签登出的限制、设备日期和工厂日期的假设。
- “视图不直接调 API”、“页面只显示服务器给的状态按钮”。
- 提示条位置（上 16px、右 192px、左至少 112px）、1280px 起标题和筛选同一行、320px 不横向滚动、抽屉 Esc 关闭并还原焦点、翻页后焦点到 Orders 标题。
- 主题里定义的颜色和尺寸都有对应的类生成，没有引用不存在的颜色。

##### 没能检查的

- Safari、Firefox、Edge、真实手机、屏幕阅读器、200% 缩放。我只用了无头 Chrome 159。README 里“在真实浏览器里做过”的那张表无法独立核实。
- 浏览器缓存页面后退（bfcache）那条路径没在真实浏览器里走，只看了单元测试，改坏相关代码能被抓到。
- `npm audit`、TailAdmin 的许可证原文、提交号和版权年份（“Copyright (c) 2026 TailAdmin”）都要联网，没核对。Outfit 的版权行和 node_modules 里的 LICENSE 一致。
- DESIGN.md 里的对比度数字没有重算。
- 后端测试、限流、JWT、数据库属于审查者 A，我只核对了接口形状。

##### 留下的东西

- 临时目录：`[local path]`，里面是代码副本、临时数据库和构建产物。
- 脚本：`[local path]`。
- 截图：`[local path]`。
- 我启动的 API、Vite、无头 Chrome 都已停掉，3120、3121、3125 端口已空。没有动用户自己的进程和浏览器。
- 我的脚本有两次超时，原因是无头 Chrome 多出一个标签页，脚本连错了页，和被审代码无关，修正后重跑通过。

##### 大白话

前端我从头到尾读了一遍，又在一个真的浏览器里把登录、看列表、建订单、改状态、筛选、翻页、手机宽度、断网、登录过期都走了一遍，没有发现会让评审用不了或看到错误结果的地方。往商品名里塞恶意代码只会显示成普通文字。

我还故意把代码改坏了 23 处来考测试，大部分都被抓到了。漏掉的主要是“登录请求发到哪、发什么”这一项，建议补一条测试，几行就够，不用动产品代码。

另外有一件事要你自己定：新建订单点了 Cancel 再打开，上次填的内容和红字还在。这是想要的效果，还是应该清空？其余几条不改也能交。[advice on explaining the project removed]

</details>

<details>
<summary>Improvements, round 1: prompt to Codex</summary>

Branch fix/review-findings of the production order dashboard. The user approved this work on 2026-12-24 after a full code review. Implement it now without asking again; do not start a reviewer. Read README.md, DESIGN.md, server/src and client/src first.

Keep all behaviour the same except item 5. Do not change or relax any existing assertion. Keep the code as small and plain as the code around it.

Server
1. Move the sign-in attempt limit out of server/src/app.ts into server/src/middleware/ (one new file): the store, the limiter, release and the error handler that settles the count. createApp should only assemble the parts. Keep the order of the middleware and the comment that explains why it settles by login outcome.
2. Move validate from server/src/routes/order-schemas.ts to its own file in server/src/routes/ and update the imports.
3. user-repository: return passwordHash (alias in SQL) like order-repository does with its columns, and use the same way to type the db parameter in both repositories.
4. The scrypt parameters are written twice (domain/password.ts and the dummy record in services/auth-service.ts). Keep one source, so that an unknown username always costs the same as a known one.

Client
5. OrderFormDialog: closing the form with Cancel or Escape discards the input, field errors and message, so the next New order starts empty. Exception, as today: after a failure with an unknown result ("may already have been saved") the input stays, so the user can check the list and try again. While saving, the dialog still cannot be closed.
6. StatusActions and OrderTable pass a MouseEvent up that nobody uses. Remove that argument. Keep the double-click protection.
7. Add a small icon: client/public/favicon.svg (a brand-500 #465fff rounded square with white list lines, no text) and link it in client/index.html.

Tests (each must fail when the matching code is broken; prove it by breaking the code temporarily and restoring it, and report what you broke)
8. client/tests/auth.test.ts: the sign-in request uses /api/auth/login, POST, Content-Type application/json and exactly { username, password }.
9. server/tests/auth.test.ts: the attempt window is 15 minutes (for example through the Retry-After value of the blocked response).
10. Client: a due date is shown as the same calendar day in every time zone. The test must fail without timeZone: 'UTC' in client/src/lib/order-format.ts, even when the computer itself runs in UTC or Asia/Kuala_Lumpur.
11. Client: item 5, for Cancel after a validation error and for Escape. The existing unknown-result test already covers the exception.

Do not edit README.md, DESIGN.md or docs/. No installs, network, commits, pushes or branch changes. Run npm run typecheck, npm run lint, npm run build and the client tests, and report the real results. Server tests may be blocked by the sandbox; if so, say so and do not work around it. Finish with the list of changed files and any deviation.

</details>

<details>
<summary>Improvements, round 1: Codex reply</summary>

Implemented all 11 items on `fix/review-findings`. Existing assertions are unchanged.

###### Verification

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed |
| `npm test -w client` | **129/129 passed** |
| `git diff --check` | Passed |
| Server authentication test | Blocked by sandbox |

###### Regression test proof

| Temporary break | Result |
|---|---|
| Added an extra field to the sign-in request | Test failed as expected |
| Changed the attempt window from 15 to 14 minutes | Blocked by `listen EPERM` |
| Removed `timeZone: 'UTC'` | Test failed, displaying 31 Dec 2025 instead of 1 Jan 2026 |
| Disabled form reset on dismissal | Both Cancel and Escape tests failed |

All temporary changes were restored. The existing unknown-result and saving-protection tests passed.

###### Changed files

**Server**
- `server/src/app.ts`
- `server/src/middleware/login-limit.ts` — new
- `server/src/routes/validate.ts` — new
- `server/src/routes/order-schemas.ts`
- `server/src/routes/auth.ts`
- `server/src/routes/orders.ts`
- `server/src/repositories/user-repository.ts`
- `server/src/domain/password.ts`
- `server/src/services/auth-service.ts`
- `server/tests/auth.test.ts`

**Client**
- `client/index.html`
- `client/public/favicon.svg` — new
- `client/src/components/orders/OrderFormDialog.vue`
- `client/src/components/orders/OrderTable.vue`
- `client/src/components/orders/StatusActions.vue`
- `client/tests/auth.test.ts`
- `client/tests/OrdersPage.test.ts`
- `client/tests/order-format.test.ts` — new

###### Deviations and remaining verification

The server window assertion uses `RateLimit-Policy` to check exactly 900 seconds. Its regression proof remains unverified because the sandbox denied listening on localhost. No workaround was attempted. Browser visual verification was not performed.

No documentation changes, installations, network access, commits, pushes, branch changes or reviewer launches.

</details>

<details>
<summary>Review request for round 1 (Chinese)</summary>

**English translation**

Independent review: improvements after the code review (medium task, round 1)

2026-12-24. Read only. You did not take part in this change.

Material
- Change: [local path], branch fix/review-findings, not committed, base main d258c23. Use `git diff` and `git ls-files -o --exclude-standard` to see all changes.
- What the user asked for (choices in a question box): add tests, tidy the server, a few small fixes; Cancel in New order should “clear everything”. The option said “Cancel means giving up, the next time it opens as an empty form”, and that the “may already have been saved” case keeps the content as before.
- Acceptance criteria F1–F9: review-fixes-plan.md in the same folder. Treating Escape like Cancel was the author's decision and is written in DESIGN.md.
- Evidence: evidence/review-fixes/ (for the FAIL “Back after sign-out” in browser.log, use back.log to judge whether it was a mistake of the script), screenshots in screenshots/review-fixes/; screenshots from before the change in screenshots/task-7-fix-2/.
- Do not read task.md, ai-usage-log.md, codex/, full-review*.md or other review reports.

Please check
1. F1–F9 one by one. Whether moving the server code really left the behaviour the same (order of middleware, counting of attempts, lost connections, concurrency, errors).
2. Clearing the form with Cancel and Escape: while saving, opening and closing several times after “may already have been saved”, after a successful save, field errors, focus, and whether there are new problems with screen reader messages.
3. Whether the new tests really catch the matching errors; whether any old assertion was relaxed.
4. Whether the new sentences in README and DESIGN.md are true (including the test numbers and trust proxy).

How: run what you can run yourself. Break code or write files only in a copy made with `mktemp -d`, and copy node_modules with `cp -Rc`. Use ports 3130–3139, not 3000 or 5173. Stop only processes you started. `git status` of the original folder must be the same before and after. Do not read .env and do not output passwords, hashes or tokens. Keep check commands to about one minute.

Report only problems that affect correctness, requirements, data, security or use: level (must fix / should fix / note only), position, how to reproduce it (ran it or concluded it), consequence, smallest change. If there are none, say so. Start with the model, the material and the commands you really ran. Conclusion: pass / changes needed / not enough evidence. End with a few sentences in plain words. In Chinese, within 100 lines.

**Original**

#### 独立审查：代码审查后的改进（中任务，第 1 轮）

2026-12-24。只读。你没有参与这次改动。

材料
- 改动：[local path] ，分支 fix/review-findings，没有提交，基线 main d258c23。用 `git diff` 和 `git ls-files -o --exclude-standard` 看全部改动。
- 用户的要求（提问框选择）：补测试、整理后端、几处小修；New order 按 Cancel“全部清空”，选项说明是“Cancel 就是放弃，下次打开是空白表单”，并说明“可能已经保存”的情况照旧保留内容。
- 完成标准 F1–F9：同目录 review-fixes-plan.md。Esc 和 Cancel 同样处理是作者的决定，已写进 DESIGN.md。
- 证据：evidence/review-fixes/（browser.log 里“Back after sign-out”的 FAIL 请结合 back.log 判断是不是脚本误判）、截图 screenshots/review-fixes/；改前截图 screenshots/task-7-fix-2/。
- 不要读 task.md、ai-usage-log.md、codex/、full-review*.md 和其他审查报告。

请查
1. 逐条核对 F1–F9。后端搬动是否真的行为不变（中间件顺序、限流计数、断线、并发、错误）。
2. Cancel 和 Esc 的清空：保存中、“可能已经保存”之后多次开关、保存成功后、字段错误、焦点、读屏提示有没有新问题。
3. 新测试是否真能抓到对应错误；旧断言有没有被放宽。
4. README 和 DESIGN.md 新写的话是否属实（含测试数字、trust proxy）。

做法：能跑的自己跑。改坏代码或写文件只在 `mktemp -d` 建的副本里做，node_modules 用 `cp -Rc`。端口用 3130–3139，不要用 3000、5173。只停自己启动的进程。原目录的 git status 前后要一样。不读 .env，不输出密码、哈希、token。检查命令控制在一分钟左右。

只报影响正确性、需求、数据、安全或使用的问题：级别（必须修 / 应该修 / 只记录）、位置、怎么复现（跑过还是推断）、后果、最小修改。没有就说没有。开头写型号、材料、实际跑的命令；结论：通过 / 需要修改 / 证据不足；最后几句大白话。中文，100 行以内。

</details>

<details>
<summary>Claude review of round 1 (Chinese)</summary>

#### 独立审查报告：代码审查后的改进（中任务，第 1 轮）

审查者：Claude Code 子 agent，型号 claude-fable-5-2。只读，没有参与改动。

##### 结论：通过

没有必须修的问题。有 1 条可选的测试补充、2 条只记录、2 项我没验证到的。

##### 看了哪些材料
- 改动：[local path] （分支 fix/review-findings，基线 d258c23）的完整 `git diff` 和 4 个未跟踪文件
- [local path] 下的 review-fixes-review-request.md、review-fixes-plan.md、evidence/review-fixes/ 全部日志和脚本、screenshots/review-fixes/ 的 2、3、4 号截图
- 按要求没读 task.md、ai-usage-log.md、codex/、full-review*.md 和其他审查报告

##### 实际跑的命令（都在 mktemp 建的副本里，已删除）
- `npm test`：客户端 129 通过，服务端 140 通过；`npm run typecheck`、`npm run lint`、`npm run build` 都通过
- 改坏代码后跑对应测试（每次改完恢复，共 17 种改法，见下）
- 构建后启动 API（3130）和 `vite preview`（3131），用无头 Chrome（调试端口 3139）自己写脚本实测，18 项全过
- `curl` 连发 12 次错密码，每次带不同的 `X-Forwarded-For`
- 我启动的 3 个进程已停，3130–3139 无监听。原目录 `git status --short` 前后 md5 一致（335f1b98…），HEAD 仍是 d258c23

##### F1–F9 逐条

| 条 | 结果 | 依据 |
|---|---|---|
| F1 | 通过 | 改地址、方法、Content-Type、内容字段、内容格式，共 5 种，新测试每次都失败 |
| F2 | 通过 | 改成 1 分钟，测试失败（`10;w=60` 对 `10;w=900`）。次数改成 11、错密码也释放计数，各有 4 个旧测试失败 |
| F3 | 通过 | 本机默认、UTC、Asia/Kuala_Lumpur、America/Los_Angeles 四种时区：正确代码都过；去掉 `timeZone` 新测试都失败。旧的表格测试只在洛杉矶时区失败，说明新测试确实补了缺口 |
| F4 | 通过 | /…/wt2/server/src/middleware/login-limit.ts 和原 app.ts 里的代码逐行相同，中间件注册顺序没变。服务端测试只加了 1 行断言，没有删改 |
| F5 | 通过 | validate 在 routes/validate.ts，两个调用方都已改引用；两个 repository 都用 `Database.Database` 和驼峰别名；scrypt 参数只剩 domain/password.ts 一份，假哈希字符串和原来相同 |
| F6 | 通过 | 见下一节 |
| F7 | 通过 | `/favicon.svg` 返回 200 image/svg+xml，dist 里有；首屏无失败请求、无控制台错误。Chrome 里双击 Start 只发 1 次 PATCH |
| F8 | 通过 | 见“文档”一节 |
| F9 | 通过 | 四项检查我自己重跑通过；测试文件的 diff 只有新增行，没有放宽旧断言 |

##### Cancel 和 Esc（F6）
真实 Chrome 和 jsdom 两边都测了，结果一致：
- 字段报错后 Cancel、输入后 Esc、数字框输到一半（`1e`）后 Cancel：再打开都是空白，没有红字，焦点在第一格；关闭后焦点回到 New order 按钮
- 保存中按 Esc 和 Cancel：弹窗不关，内容不动
- “可能已经保存”之后按 Esc、Cancel、Esc 连关三次：内容和提示每次都在
- 之后重试成功：只多 1 张订单，再打开是空白；之后再输入再 Cancel，照常清空
- “可能已经保存”后重试被服务器明确拒绝（400），或本地校验不过：之后 Cancel 会清空
- 读屏：清空和关闭同时发生，`role=alert` 变空后随弹窗卸载，没有新增播报；没有发现新问题

改坏验证：去掉清空草稿、去掉清空错误、去掉清空提示、去掉“保留”标记、保存中也允许关，这 5 种都有测试失败。

##### 文档（F8）
- README 的 269、129、140 和实际测试数一致；“four things”对应 4 条
- trust proxy 那句属实：app 没有设置 trust proxy，我连发 12 次错密码、每次不同的 `X-Forwarded-For`，仍算同一个地址，第 11 次起返回 429，`Retry-After` 约 880 秒
- “只在 Chrome 里重复了受影响的步骤”和证据脚本一致
- DESIGN.md 新写的 Cancel/Escape 一句和代码行为一致

##### browser.log 里 “Back after sign-out” 的 FAIL
是脚本误判。我自己在 Chrome 里重做：登录、退出、连按 3 次返回，每次都停在 `about:blank`（打开应用之前的页面），没有订单行，没有登录框。脚本要求地址是 `/login`，所以报 FAIL。这次改动也没有碰路由和会话代码。

##### 问题清单

**应该修（可选，不阻塞）：缺一个测试守住“保留”标记的复位**
- 是不是这次造成的：是，这次新加的状态
- 位置：/…/wt2/client/src/components/orders/OrderFormDialog.vue 第 45 行 `keepDraft = false`
- 复现（跑过）：删掉这一行，客户端 129 个测试仍全过
- 后果：现在的代码是对的。但以后有人误删这行，页面上只要出现过一次“可能已经保存”，Cancel 就再也不清空，测试不会报警
- 最小修改：在 client/tests/OrdersPage.test.ts 加一个用例：出现“可能已经保存”→ 重试成功 → 再输入 → Cancel → 再打开是空白

**只记录 1：“可能已经保存”之后没有一键清空的办法**
- 不是这次造成的，也没被放大（改动前 Cancel 从来不清空）
- 现象（跑过）：出现这条提示后，无论 Cancel 或 Esc 多少次，内容和红字都留着，直到下一次按 Create order。用户查完列表发现已经保存，想填另一张单，只能手动改三格或刷新页面
- 这符合用户选的“照旧保留内容”和 DESIGN.md 的写法，不需要现在改；要不要改是用户的取舍

**只记录 2：4 个新文件还没被 git 跟踪**
- client/public/favicon.svg、client/tests/order-format.test.ts、server/src/middleware/login-limit.ts、server/src/routes/validate.ts
- 提交时漏掉任何一个，app.ts 和两个路由的引用就会断，CI 会失败。提交前确认 4 个都加进去

##### 没验证到的
- F3 的时区测试我只在 macOS、Node 24 上验证了“改坏会失败”。CI 的 Linux 和 Node 22 没跑。正确代码在任何环境都会通过，所以不会让 CI 误报，最多是守护力度没确认
- Safari、Firefox 没测。README 已如实写明

##### 大白话说明
这次改的东西我都自己重新跑了一遍：测试全过，把代码故意改坏后新测试也都能报错，说明这些测试不是摆设。我还开了真的 Chrome 试了 Cancel 和 Esc：平时关掉就清空，保存到一半关不掉，“可能已经保存”时内容会留着，和你选的一样。后端只是把代码搬了个位置，内容一字没变，限流照旧是 10 次、15 分钟。证据里那条 FAIL 是检查脚本自己判断错了，页面本身没问题。可以进下一步；建议顺手补一个小测试，提交时别漏掉 4 个新文件。

</details>

<details>
<summary>Improvements, round 2: prompt to Codex</summary>

Small follow-up on branch fix/review-findings (uncommitted changes are yours to build on). The user approved it on 2026-12-24. Implement it now; do not start a reviewer.

Only client/src/components/orders/OrderFormDialog.vue and client/tests/OrdersPage.test.ts:
1. After a failure with an unknown result, the first Cancel or Escape keeps the input and the message, as now. If the user opens the form again and closes it without submitting, that second close clears everything.
2. Add tests, without changing existing assertions:
   a. unknown result, close, reopen (input and message kept), close, reopen: empty, no message.
   b. unknown result, then a retry in the same open form that the server rejects with a 400, then Cancel, reopen: empty. This must fail if the line in submit() that resets the keep flag is removed.
Prove both tests by breaking the code temporarily and restoring it. Keep it minimal. No docs, installs, network, commits or branch changes. Run npm run typecheck, npm run lint and the client tests, and report the real results.

</details>

<details>
<summary>Improvements, round 2: Codex reply</summary>

Implemented on `fix/review-findings`. Only the two requested files changed. Existing assertions are untouched.

**Behavior**
- First Cancel or Escape after an unknown result preserves input and warning.
- Second close without submitting clears both.
- A retry rejected with HTTP 400 clears the draft on Cancel.

**Verification**

| Check | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test --workspace client` | 131/131 passed |
| `git diff --check` on both files | Passed |

**Regression proof:** Both new tests failed as expected when their respective reset logic was temporarily removed, including the reset in `submit()`. Both passed after restoration.

No outstanding requested work. No reviewer, documentation changes, installs, network access, commits, or branch changes.

</details>

<details>
<summary>Improvements, round 3 (test time limit): prompt to Codex</summary>

One small change on branch fix/review-findings, approved by the user on 2026-12-24. Implement it now; do not start a reviewer.

Only server/tests/orders.test.ts: its beforeEach signs in with a real scrypt hash and reached the default 10-second hook limit once on a very busy computer. Add `vi.setConfig({ hookTimeout: 60_000 })` after the imports, before the first beforeEach, in the same style as server/tests/seed.test.ts. Do not change any test, assertion or other file. No docs, installs, network, commits or branch changes. Run npm run typecheck and npm run lint and report the real results. Server tests cannot listen on a port in your sandbox, so do not run them.

</details>

<details>
<summary>Improvements, round 3 (test time limit): Codex reply</summary>

**Done** on `fix/review-findings`.

- Added `vi.setConfig({ hookTimeout: 60_000 })` after the imports in `server/tests/orders.test.ts`.
- `npm run typecheck` — passed (exit 0).
- `npm run lint` — passed (exit 0).
- `git diff --check` — passed.

Only the requested file changed. Tests and assertions remain untouched. Server tests were skipped as instructed. No reviewer, commits or branch changes.

</details>
