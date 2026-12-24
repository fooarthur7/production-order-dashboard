# Task 7: acceptance testing and fixes

2026-12-22 to 2026-12-24. Plan and most checks: Claude Code (Claude Opus 5.6). Fixes and the Firefox and WebKit tests: Codex (gpt-6.3-astra, low). Sign-in review: two new Claude Code reviewers (Claude Fable 5.2).

**Prompts**

> 通过就merge

*Translation: Merge if the checks pass.*

> 同意，开始

*Translation: Agreed, start.* I added that Codex should test a real phone, Safari, Firefox and a screen reader (“真实手机，safari，Firefox，读屏交给codex执行”).

> 改位置

*Translation: Move it.* About the success message that covered the Sign out button on wide screens.

> 不改，写进说明

*Translation: Do not change it, write it in the documentation.* About the Windows Narrator limitation, D11 below.

> 修

*Translation: Fix it.* About D12 below.

**Output**

- Codex could not reach a browser from the command line, a phone or Safari. It tested Firefox and WebKit through Playwright. Claude tested Safari on my Mac after I allowed it, and Windows Narrator.
- A real phone has not been tested.
- The findings, all from the running application:

| No. | Problem | Result |
|---|---|---|
| D1 | `DESIGN.md` described the phone card incorrectly | Corrected |
| D2 | The year in the date field accepted six digits | Fixed |
| D3 | In Windows high-contrast mode the main button had no border | Fixed |
| D4 | The Orders heading showed a focus frame after changing page with the keyboard | Removed, my choice |
| D5 | Possible grey corners on Sort by in WebKit | Not present in Safari |
| D6 | In Safari, changing page with the mouse left the view at the bottom | Fixed, tested again in Safari |
| D7 | Safari draws Sort by with slightly different corners | Not changed |
| D8 | In Firefox, the focus frame of a button near the bottom edge was cut off | Mostly fixed. The last 5 pixels can still be hidden |
| D9 | The success message covered Sign out on wide screens | Moved, my choice |
| D10 | In high-contrast mode the selected filter looked like the others | Fixed |
| D11 | Narrator does not read two form errors automatically | Known limitation, my choice |
| D12 | After visiting another website and signing out, the Back button could bring back a working orders page | Fixed |

**How it was used**

- The first Claude review of sign-in found D12, which two Codex reviews and all earlier checks had missed. Claude reproduced it in Chrome before I decided to fix it.
- Codex wrote a failing test first and then the fix. A second new Claude reviewer passed it. The clock limitation it noted is listed in the main README.
- When my computer was very busy, some sign-in tests ran out of time. I agreed to longer time limits in that test file. No assertion was changed.
- Codex also did two short trial runs. The second tool check failed again, so Playwright was used for the cross-browser test. The browser trial showed that Firefox crashed inside the Codex sandbox, so Firefox was started outside it. The replies are below. The prompts for these two runs were not saved.

## Full records

Prompts for code and test work are in English. Review requests and reviews are in Chinese, the language I work in. The requests have an English translation. Each record is reproduced in full apart from the [removals](README.md#what-was-removed).

<details>
<summary>Tool check: prompt to Codex</summary>

This is a capability check only. Do not change files, do not install or download anything, do not open any website, and do not read or touch the user's existing browser tabs, windows or signed-in accounts.

A local web app (http://localhost:5173, not running now) must be tested later. Find out what you can really use from this non-interactive session, and test each claim with a harmless call where possible (for example opening about:blank in a new, separate tab or listing the available browser backends):
1. Browser control: which backends (in-app browser, Chrome, other), can you take screenshots, read the accessibility tree, press keys, emulate a phone viewport and touch?
2. Desktop control (computer use): is it available from here?
3. Is there any real Firefox, Safari or WebKit, Android device or emulator, iOS device or cloud device service that you can reach?
4. Can you run a real screen reader (Windows Narrator or NVDA) and capture what it says, or only read the accessibility tree?

Answer in Chinese as a table: item, available yes or no, what you ran, exact result or error. Say "not available" plainly. Do not guess.

</details>

<details>
<summary>Tool check: Codex reply (Chinese)</summary>

**结论：当前会话没有验证成功的浏览器控制后端。** Windows 桌面控制模块可以加载，但实际操作能力尚未验证。不能承诺稍后可以直接进行真实浏览器、手机或读屏测试。

以下结果均来自本次会话的实际检查。

| 检查项目 | 是否可用 | 实际执行 | 准确结果或错误 |
|---|---|---|---|
| 内置浏览器（IAB） | ❌ 不可用 | `cua.createBrowserTab('iab','about:blank',{visible:false})` | `The browser access host is unavailable` |
| Chrome 控制 | ❌ 不可用 | `cua.getBrowser({id:'chrome'})` | `The browser access host is unavailable` |
| Edge 控制 | ❌ 不可用 | `cua.getBrowser({id:'edge'})` | `The browser access host is unavailable` |
| 其他浏览器后端 | ❌ 无法枚举 | `cua.listBrowsers({emit:false})` | `The browser access host is unavailable` |
| 浏览器截图 | ❌ 当前不可用 | 检查 `getScreenshot()` 接口及空白页创建结果 | 接口存在，但无法建立浏览器连接 |
| 浏览器无障碍树（AX） | ❌ 当前不可用 | 检查 `getAXState()` 接口及空白页创建结果 | 接口存在，但没有可读取的测试页面 |
| 浏览器键盘操作 | ❌ 当前不可用 | 检查 `pressKey()` 接口 | 无可操作的测试标签页，未发送按键 |
| 手机视口模拟 | ❌ 当前不可用 | 检查浏览器 API 和项目 Playwright 安装情况 | 未取得可用后端，`node_modules\playwright = False` |
| 触摸屏模拟 | ❌ 当前不可用 | 检查浏览器 API | 未取得可用的触摸模拟接口 |
| Windows 桌面控制模块 | ✅ 可以加载 | `import("@oai/sky")`，读取 `cua.computer.target` | `object`、`windows` |
| Windows 桌面实际操作 | ⚪ 未验证 | `[Environment]::UserInteractive` | `True`，但未读取或操作任何现有窗口，无法证明实际控制成功 |
| Firefox | ❌ 未找到可用实例 | `Get-Command firefox`，检查标准安装路径 | `False`、`False` |
| Safari | ❌ 未找到 | `Get-Command safari` | `False` |
| WebKit | ❌ 未找到可用实例 | 检查项目 Playwright 和本地 `ms-playwright` 缓存 | 项目依赖为 `False`，缓存查询无输出 |
| Android 真机 | ❌ 未找到可用通道 | `Get-Command adb`，检查默认 SDK 路径 | `False`、`False` |
| Android 模拟器 | ❌ 未找到 | `Get-Command emulator`，检查默认 SDK 路径 | `False`、`False` |
| iOS 真机 | ❌ 未找到可用通道 | `Get-Command idevice_id`、`Get-Command appium` | `False`、`False` |
| 云端真机服务 | ❌ 当前不可用 | 搜索本会话已提供的设备控制工具 | `[]`，没有匹配工具 |
| Windows Narrator | ✅ 找到程序，运行未验证 | `Get-Command narrator` | `True` |
| NVDA | ❌ 未找到 | `Get-Command nvda`，检查标准安装路径 | `False`、`False` |
| 系统音频录制接口 | ✅ 接口存在 | `typeof cua.computer.start_audio_recording` | `function` |
| 实际读屏及语音捕获 | ❌ 未验证可用 | 未启动 Narrator，未录制系统声音 | 没有实际读屏语音证据 |

###### 未完成的验证

为遵守你的限制，没有执行以下操作：

- 枚举现有标签页、窗口或应用。
- 启动 Narrator，改变桌面焦点或录制现有系统声音。
- 访问 `localhost:5173` 或任何网站。
- 安装、下载、修改文件或启动项目。

###### 大白话说明

目前浏览器控制工具连不上。桌面控制工具能加载，电脑也有 Narrator，但还不能证明它们能正常配合工作。

**真实读屏测试、无障碍树检查、手机模拟和真机测试是四种不同的能力。本次没有任何一种完成端到端验证。** 后续不能把它们标记为测试通过。

</details>

<details>
<summary>Second tool check: Codex reply (Chinese, prompt not saved)</summary>

| 检查项 | 结果 | 原始错误 |
|---|---|---|
| 浏览器后端列表 | 失败 | `The browser access host is unavailable` |
| 内置浏览器 | 无法新建空白页，未截图 | `The browser access host is unavailable` |
| Chrome | 后端无法确认，未测试 | 同上 |
| 桌面控制 | 成功列出 [programs on my computer] | 无 |
| Firefox | 无专用接口，安装后能否控制未知 | — |
| Playwright | 有定位器支持，未见独立浏览器启动接口 | — |

未安装、下载或修改任何内容。

</details>

<details>
<summary>Browser trial: Codex reply (partly Chinese, prompt not saved)</summary>

FAIL firefox browserContext.newPage: Target crashed  
PASS webkit 27.2 page errors 0  
PASS webkit-iphone 27.2 page errors 0  
退出码：1  
截图：out-codex/firefox.png 不存在。

</details>

<details>
<summary>Firefox and WebKit test: prompt to Codex</summary>

#### Task 7: cross-browser acceptance test (Firefox and WebKit)

You are an independent, read-only tester of the app at http://localhost:5176. The product code is in [repository] (read only: README.md, DESIGN.md, client/src). Work only in the current folder.

Rules: do not change product code, install, download, commit or push. Never print the password; read it from the README at run time as smoke2.mjs does. Do not call WebKit "Safari" and do not call an emulated iPhone a real phone.

Setup already running: the app with a temporary database, and Firefox behind the address in ff.ws. See smoke2.mjs for how to connect to Firefox and launch WebKit. Playwright 1.65.2 is installed. Write your own script(s) as `xb-*.mjs`. Each must finish in about a minute, so split by browser and run them one after another. Use a new browser context per run. Orders created in one run stay in the shared database: use unique product names and compare counts relatively.

Run every item in: Firefox 1440x900, Firefox 375x812, WebKit 1440x900, WebKit iPhone 15 portrait and landscape (touch taps on iPhone).

1. Signed out: /orders goes to sign-in. Wrong password shows an error and keeps the username. Correct password opens the orders.
2. Reload keeps the session. Sign out, then browser Back: no orders are visible. Make this meaningful: build real history first (visit an unknown app path, then /orders), so Back lands inside the app and not on a blank page. Then also try Forward and opening /orders directly. Edge case: leave an unknown path before it has finished loading, go to /orders, sign out and press Back. Real Safari in dev mode stayed on a blank page. This is a production build: does it happen here, and does it also happen with a plain page that is not ours?
3. New order: submit empty and see three field errors with focus on the first one. Fill in and submit: success message, total up by one. Also type the date with the keyboard where the browser allows it.
4. Start, Complete, Reopen one order: status text and summary numbers follow.
5. Filter Pending, sort by Due date, next and previous page: correct rows, filter and sort kept. After a mouse click or tap on Next, the list heading must be in view, not just after keyboard use. Test this with enough orders on page 2 to scroll.
6. Dialog: Escape closes it, focus returns to New order, Tab stays inside.
7. Keyboard only (Firefox 1440): the whole flow, with a visible focus indicator on every stop. Note that WebKit skips buttons with plain Tab by default; report that as browser behaviour.
8. Layout: no horizontal scrolling, nothing cut off or overlapping, toast does not cover a needed button. On iPhone, inputs and selects have a font size of at least 16px (otherwise Safari zooms in).
9. Look at the screenshots yourself. Check the "Sort by" select in WebKit closely: a grey background seems to show outside its rounded corners. Compare with DESIGN.md.
10. Page errors, console errors and failed requests other than the expected 401.
11. Prove the checks work: add one deliberately wrong expectation and show that it is reported as a failure. Keep it out of the results.

If a check fails, repeat it once and work out whether the product, the test or the browser build is the cause. Do not loosen a check to make it pass.

Reply in Chinese: a table (item, browser and size, result PASS / FAIL / NOT TESTED, evidence file), then each product problem with steps, expected, actual, severity and screenshot, then what was not tested and why.

Setup notes: the database has 200 orders. The API allows ten failed sign-ins per 15 minutes, so use at most eight wrong passwords in total. When writing scripts, keep them short and reuse one helper file.

</details>

<details>
<summary>Firefox and WebKit test: Codex report (Chinese)</summary>

#### Task 7 跨浏览器验收报告

**结论：未完全通过。** 五种配置的登录、订单创建、状态流转、筛选和排序均通过。发现 3 项可重复的界面问题，以及 1 项 Firefox 键盘焦点显示问题。

重点关注的退出后返回白屏，在本次生产构建和普通 HTML 对照页面上均未复现。

##### 一、验收结果

测试使用 Firefox 159.0 和 WebKit 27.2。所有证据保存在当前工作目录。

| 验收项目 | 浏览器及尺寸 | 结果 | 证据文件 |
|---|---|---|---|
| 1. 未登录重定向、错误密码、保留用户名、正确登录 | 全部五种 | PASS | `fd.log`、`fm.log`、`wd.log`、`ip.log`、`il.log` |
| 2. 刷新保留登录状态 | 全部五种 | PASS | `fdretry.log`、`fm.log`、`wd.log`、`ip.log`、`il.log` |
| 2. 退出后 Back、Forward、直接访问 | 全部五种 | PASS | `*hist.log` |
| 2. 未加载完成便离开，再退出并 Back | 全部五种 | PASS | `*hist.log`、`*rep.log`、`*final.log` |
| 2. 普通 HTML 页面白屏对照 | 全部五种 | PASS | `*hist.log`、`*histplain.png` |
| 3. 空提交三个错误、首字段焦点 | 全部五种 | PASS | `*form.png`、各主测试日志 |
| 3. 创建成功、成功提示、总数增加一 | 全部五种 | PASS | `*toast.png`、各主测试日志 |
| 3. 键盘输入日期 | 全部五种 | PASS | `fdretry.log`、`fm.log`、`wdrep.log`、`iprep.log`、`ilrep.log` |
| 4. Start、Complete、Reopen 和汇总数量 | 全部五种 | PASS | `fdretry.log`、`fm.log`、`wd.log`、`ip.log`、`il.log` |
| 5. Pending、Due date、翻页数据及条件保持 | 全部五种 | PASS | 各主测试日志 |
| 5. 鼠标翻页后标题可见 | Firefox 1440×900、375×812 | PASS | `fdpages.log`、`fmpages.log` |
| 5. 鼠标翻页后标题可见 | WebKit 1440×900 | **FAIL** | `wdrep.log`、`wdNext.png` |
| 5. 触屏翻页后标题可见 | WebKit iPhone 15 模拟竖屏、横屏 | **FAIL** | `iprep.log`、`ilrep.log` |
| 6. Escape、焦点返回、Tab 限制在弹窗内 | 全部五种 | PASS | 各主测试日志 |
| 7. 全键盘完成业务流程 | Firefox 1440×900 | PASS | `fdkey.log`、`fdkey2.log` |
| 7. 每个焦点位置完整可见 | Firefox 1440×900 | **FAIL** | `fdkey2.log`、`focus.png` |
| 8. 横向溢出 | 全部五种 | PASS | `inspect.png`、各布局检查日志 |
| 8. 成功提示不遮挡退出按钮 | Firefox、WebKit 1440×900 | **FAIL** | `fdfinal.log`、`wdrep.log` |
| 8. 成功提示不遮挡必要按钮 | Firefox 375×812、WebKit 模拟竖横屏 | PASS | `fmfinal.log`、`iprep.log`、`iltabs.log` |
| 8. 输入框及选择框至少 16px | WebKit iPhone 15 模拟竖横屏 | PASS | `ip.log`、`il.log` |
| 9. Sort by 外观符合设计 | Firefox 两种尺寸 | PASS | `fdrepselect.png`、`fmfinalselect.png` |
| 9. Sort by 外观符合设计 | WebKit 三种尺寸 | **FAIL** | `corners.png`、`review.png` |
| 10. 正常操作无意外页面错误、控制台错误及请求失败 | 全部五种 | PASS | 各主测试日志 |
| 11. 故意错误的断言能被发现 | Firefox 1440×900 | PASS | `fdnegative.log` |

五种配置的实际视口如下。

| 文件前缀 | 浏览器 | 视口 |
|---|---|---|
| `fd` | Firefox | 1440×900 |
| `fm` | Firefox | 375×812 |
| `wd` | WebKit | 1440×900 |
| `ip` | WebKit 模拟 iPhone 15 竖屏 | 393×659 |
| `il` | WebKit 模拟 iPhone 15 横屏 | 734×343 |

##### 二、产品问题

###### 1. WebKit 翻页后停留在列表底部

**严重程度：中，建议优先修复。**

**复现步骤**

1. 登录并选择 Pending。
2. 将 Sort by 改为 Due date。
3. 滚动到列表底部。
4. 用鼠标点击或触屏轻触 Next。

**预期**：第二页加载完成后，Orders 标题进入视口。

**实际**：订单数据已经切换，页面仍停在底部。Previous 同样存在问题。延长等待后重复测试仍然失败。

| WebKit 配置 | Next 后标题 Y 坐标 | 使用 Enter 后 |
|---|---:|---:|
| 1440×900 | -605px | 96px |
| 模拟竖屏 | -4900px | 0px |
| 模拟横屏 | -5080px | 0px |

第二页实际有 20 条订单，具备足够的滚动长度。

**原因判断**：`OrdersView.vue` 的 `page()` 在执行滚动之前调用 `canRestore(button)`。WebKit 鼠标或触屏操作后，焦点实测仍在 `MAIN`，因此提前返回，跳过标题聚焦和滚动。

**截图**：桌面 · 模拟竖屏 · 模拟横屏

###### 2. 桌面成功提示遮挡 Sign out

**严重程度：中。**

**复现步骤**

1. 在 1440×900 打开订单页。
2. 创建订单或更新订单状态。
3. 成功提示出现后，直接尝试点击 Sign out。

**预期**：成功提示显示期间仍能直接操作退出按钮。

**实际**：提示固定在右上角，覆盖 Sign out。Firefox 和 WebKit 均重复出现，点击测试发生超时，按钮中心的命中检查也失败。关闭提示后可正常退出。

**原因判断**：提示和退出按钮占用了相同的屏幕区域。

**截图**：Firefox · WebKit

桌面成功提示遮挡退出按钮

###### 3. WebKit 的 Sort by 原生背景与设计不一致

**严重程度：低，视觉问题。**

**复现步骤**

1. 使用 WebKit 打开订单页。
2. 查看 Sort by 的 Priority 或 Due date 选择框。
3. 放大观察边框、背景和四角。

**预期**：按照 `DESIGN.md`，选择框应具有与 Input 一致的外观、40px 高度和 8px 圆角。

**实际**：计算样式显示背景为白色、圆角为 8px，但截图中原生选择框呈浅灰色，圆角边缘存在灰色残留观感。模拟移动设备上更明显。

可以确认原生渲染与设计外观存在差异。现有截图不足以证明每一个角都存在独立的矩形背景溢出。

**原因判断**：WebKit 原生 `select` 绘制行为与项目声明的背景样式之间存在差异。

**截图**：圆角放大对照 · 不同浏览器选择框对照

WebKit 选择框圆角放大

###### 4. Firefox 键盘导航时部分焦点框被视口裁切

**严重程度：低，无障碍体验问题。**

**复现步骤**

1. Firefox 1440×900 登录。
2. 仅使用 Tab 顺序浏览订单操作按钮。
3. 继续到达分页按钮。

**预期**：当前聚焦按钮及蓝色焦点框完整显示。

**实际**：蓝色 3px 焦点框确实存在，但部分按钮底部超出视口。例如 Start 的底部为 908px，Next 的底部为 912px，视口高度只有 900px。两轮键盘流程都观察到了裁切。

这不妨碍键盘完成操作，但焦点显示不完整。现象与 Firefox 自动滚动聚焦元素的行为有关。

**截图**：Next · Start · 局部放大

Firefox 焦点裁切

##### 三、白屏专项验证

**本次未复现白屏，也未发现退出后重新显示订单。**

每种配置均进行了以下测试。

- 正常加载未知路径，进入 `/orders`，退出，再 Back、Forward、直接访问。
- 在未知页面仍处于 `loading` 时提前离开，重复上述操作。
- 使用独立的普通 HTML 页面作为对照，提前离开后再 Back。
- 对未经响应拦截的应用页面，在导航刚提交时立即离开，再检查返回结果。

历史测试共记录 25 次 Back 检查。应用页面返回登录界面，普通 HTML 页面返回其自身内容。

提前离开页面时出现的 `NS_BINDING_ABORTED` 和 `Load request cancelled` 已保留在日志中。它们对应主动取消的页面资源或测试延迟请求。另有一次 Firefox 分页请求在测试脚本主动导航时被取消，独立分页复测通过。

证据：Firefox · WebKit · 模拟竖屏 · 模拟横屏

##### 四、验证可靠性

###### 故意失败的断言

在独立运行中，将实际宽度 1440 错误地断言为 1。

```text
["FAIL","deliberately false width",{"width":1440,"height":900}]
exit 1
```

断言成功捕获错误，进程返回非零退出码。该故意失败未计入产品验收结果。

证据：fdnegative.log

###### 测试准备问题与复测

| 初次异常 | 核实结果 |
|---|---|
| 焦点检查大量失败 | 初版脚本读取了错误的数组下标，修正后重新执行 |
| Complete 后找不到原订单 | 优先级变化导致订单移出当前页，改用交期排序并追踪相同订单编号后通过 |
| Firefox Previous 偶发标题不可见 | 固定等待时间不足，实际翻页最长约 2.7 秒。等待目标页码出现后，两种尺寸各连续四次通过 |
| 模拟横屏退出按钮命中失败 | 按钮当时已滚出视口，返回页顶后连续两次命中并实际退出成功 |

WebKit 通常存在普通 Tab 跳过按钮的默认键盘行为，属于浏览器行为。本次安装的 WebKit 27.2 实测中，登录按钮和弹窗按钮均能通过普通 Tab 到达，因此本次没有记录跳过按钮的产品缺陷。

###### 测试文件

- 共用辅助脚本
- 主业务流程
- 历史导航及普通页面对照
- 重复验证及负向断言
- 分页专项验证
- 键盘及横屏专项验证
- 五种配置截图总览

实际错误密码尝试共 **5 次**，没有超过八次限制。测试使用运行时读取的 README 凭据，没有输出密码。

##### 五、未完成及限制

| 项目 | 结果 | 原因 |
|---|---|---|
| 真实 iPhone、真实 Safari | NOT TESTED | 本次环境提供的是 Playwright WebKit 和设备模拟 |
| 开发模式白屏复现 | NOT TESTED | 指定测试目标是生产构建 |
| 真实移动系统日期选择器、系统键盘及自动缩放 | NOT TESTED | 设备模拟无法完全代表真实系统行为，已验证输入框字号均为 16px |
| 产品修复 | NOT TESTED | 本任务限定独立只读验收 |

未修改产品代码，未安装、下载、提交或推送。测试创建的订单和状态变化保留在指定临时数据库中。

**大白话总结**：订单的主要功能可以正常使用，退出后也没有看到旧订单或白屏。最需要处理的是 WebKit 翻页后用户仍然停在最下面，以及桌面成功提示挡住退出按钮。其余两项主要影响界面细节和键盘使用体验。

</details>

<details>
<summary>Fix prompt, round 1</summary>

Final acceptance testing of this repository (Production Order Dashboard, Vue 3 client and Express server) found the problems below. Fix them with small changes and tests. Read AGENTS or README and DESIGN.md first.

Limits: this repository only; no installs, no network, no commits, no branch changes; do not edit DESIGN.md (the planner does); never print a secret; do not loosen any assertion.

1. Paging with the mouse in Safari (confirmed in real Safari 27.2 and WebKit). client/src/views/OrdersView.vue: after clicking Next or Previous with the mouse, the page stays at the bottom of the list. Safari does not focus a button on click; focus goes to main#content, so canRestore(button) is false and the heading is neither focused nor scrolled into view. The same check is used in retry() and showAll().
   Wanted rule: if the user has not moved focus since the click, move it as today; if they have moved it, leave it alone. One simple way is to remember document.activeElement when the action starts and compare with that, keeping the present handling for an element that was removed from the page. Keep one helper for all three places and update its comment.
   Tests: for Next, Retry and Show all orders, the click arrives while focus is on another element (as in Safari), then the result loads: the target gets focus, and for Next the heading is also scrolled into view. The present "focus moved" cases must stay and pass.

2. Due date year. On computers with a year/month/day format, Chrome lets the user type a six-digit year, so typing a date without separators puts every digit into the year. Add max="9999-12-31" to the date input in OrderFormDialog.vue so the year takes four digits. Test the attribute. Validation stays as it is.

3. Windows high contrast mode removes background colours, so the default and ghost buttons in UiButton.vue look like plain text. Give every variant a border: transparent for default and ghost, unchanged for outline. The height must stay 40px or 44px. Add a small test if it is meaningful; do not test class strings for their own sake.

4. After paging with the keyboard, the "Orders" heading (h2#orders-heading) shows its focus outline over the helper text. The user decided to remove the visible outline for this heading, as already done for main#content. Focus still moves there. All other outlines stay.

5. Firefox at 1440x900: when Tab reaches a button near the bottom of the window (a row button, Next), Firefox scrolls only until most of the button shows, so its lower edge and focus outline are cut off. client/src/assets/main.css sets scroll padding at the top only from 768px. Add scroll padding at the bottom from 768px, using the 4px spacing scale (16px), so the button and its outline are fully visible. The phone rule stays.

Run npm run typecheck, npm run lint, npm test and npm run build. Report the files changed, real results, changed assertions (old and new) and anything not done.

</details>

<details>
<summary>Codex reply, round 1</summary>

##### Result

Implemented all five fixes in five files.

| File | Change |
|---|---|
| `client/src/views/OrdersView.vue` | Shared focus restoration for paging, Retry and Show all orders. Removed the Orders heading outline only. |
| `client/src/components/orders/OrderFormDialog.vue` | Added `max="9999-12-31"` without changing validation. |
| `client/src/components/ui/UiButton.vue` | Added transparent borders to default and ghost buttons, preserving outline borders and existing heights. |
| `client/src/styles/main.css` | Added 16px bottom scroll padding from 768px. Phone rules unchanged. |
| `client/tests/OrdersPage.test.ts` | Added Safari focus regression tests and the date maximum assertion. |

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | **253 passed, 7 failed** |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All **120 client tests passed**. The three new Safari regression tests also failed against the original implementation, confirming they detect the bug.

All seven failures were server seed tests, blocked by `uv_os_get_passwd` returning `ENOMEM` in the Windows sandbox. Automatic approval review rejected the unrestricted rerun.

##### Changed assertions

**No existing assertions were changed, removed or loosened.**

Added assertions covering:

- Next restores heading focus and scrolls exactly once.
- Retry restores summary focus.
- Show all orders restores focus to All.
- The due date input has `max="9999-12-31"`.

Existing moved-focus tests remain intact and pass.

##### Not completed

- Full server test pass due to the environment error.
- Real Safari, Firefox and Windows high-contrast visual verification.
- No button class-string tests were added. Generated CSS was inspected instead.

**In plain language:** the dashboard now remembers where focus was when an action started, so Safari clicks work while deliberate focus changes are respected. The date and visual fixes are also implemented.

No installs, network access, commits, branch changes or `DESIGN.md` edits.

</details>

<details>
<summary>Fix prompt, round 2</summary>

Small follow-up on branch fix/acceptance of this repository. Read DESIGN.md first (the "Notice" row and "Order card header").

Limits: this repository only; no installs, no network, no commits, no branch changes; do not edit DESIGN.md (the planner does); never print a secret; do not loosen any assertion. Keep the change minimal.

1. Notice position. The user decided that the notice must no longer cover "Sign out" on desktop. In client/src/components/ui/UiNotice.vue keep it fixed 16px from the top from 768px, but end it 192px from the right edge (spacing scale 48), left of the username and "Sign out". It must not cover "Sign out", "New order" or, at 768px, the "Menu" button. Its width limit stays, and the phone position at the bottom stays as it is.

2. In Windows high contrast mode the selected status filter looks the same as the others, because only colours mark it. In client/src/components/orders/StatusFilter.vue underline the selected button in forced-colors mode only (Tailwind's forced-colors variant). Normal mode must look exactly as before.

3. Clean-up after the last fix: retry(), showAll() and page() no longer use the click event. Remove the unused event argument from PaginationBar.vue's "page" emit and its type. StatusActions is not part of this.

Run npm run typecheck, npm run lint, npm test and npm run build. In your sandbox seven server seed tests can fail with uv_os_get_passwd ENOMEM; report that, do not work around it. Report the files changed, real results, changed assertions (old and new) and anything not done.

</details>

<details>
<summary>Codex reply, round 2</summary>

##### Result

Changed only three files on `fix/acceptance`.

- `UiNotice.vue` — 16px from the top and 192px from the right on desktop, with 112px left clearance for Menu. Phone positioning and width cap preserved.
- `StatusFilter.vue` — selected filter underlined in forced-colors mode only.
- `PaginationBar.vue` — removed the unused click event from both page emits and their type.

##### Verification

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 253 passed, 7 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

All 120 client tests passed. The seven server seed failures matched the known sandbox `uv_os_get_passwd ENOMEM` issue. No workaround applied.

**Changed assertions:** None. No assertions were removed or weakened.

##### Not completed

Browser-level overlap and Windows high-contrast verification were not performed. The generated CSS was checked.

##### In plain terms

The notice now leaves more room for the header buttons, the selected filter has a visible underline in high contrast, and pagination sends only the page number.

`DESIGN.md` and `StatusActions` remain untouched. No installs, network access, commits or branch changes.

</details>

<details>
<summary>Sign-in review request, round 1 (Chinese)</summary>

**English translation**

Review material: sign-in (task 7, V11)

2026-12-23. Read only, sign-in only. **Do not read** `task-6-review*.md`, `task-7-review.md`, `codex/` or the progress part of `task.md` in this folder, so that earlier conclusions do not influence you.

Requirements
- The original task (bonus item): “basic sign-in (for example JWT) to protect the API”. This is a job application project in a public repository with no production environment. The assessor will follow the README to run it locally and will read the code.
- The plan the user approved: `task-6-plan.md` in the same folder, from the start to “Review and rollback”. “Out of scope” and “Decisions that need your attention” are trade-offs the user agreed to on 2026-12-22 and are not defects. It is a defect only if the README is unclear about them or the code differs from them.
- A later choice by the user: also clear the password when the username is empty.

Acceptance criteria: S1–S14 in `task-6-plan.md`. The GitHub checks in S14 need no check.

Code
- Repository: [repository], branch fix/acceptance, HEAD 6d56f00. Review this version as it is.
- The change that added sign-in: `git show 336f060`
- Changes after that (none in the sign-in files, but some in the shared button and message): `git diff 336f060..6d56f00`
- Design: DESIGN.md in the repository root (“Layout”: Sign-in page and header; “Components”: Sign-in card and Notice)

Evidence
- Screenshots: `screenshots/task-6-round-4/`, `screenshots/task-7-safari-mac/` (1-login-error, 10-after-back)
- This computer, 2026-12-23, Node 24.21.0: typecheck, lint and build pass; 120 client and 140 server tests pass. You may run them again.

How to do it
- You may run tests and start the server yourself. Keep databases and scripts only in a new temporary folder (point DATABASE_PATH there), use port 3103, and stop the processes you started. Leave no files in the repository: `git status` must be the same before and after.
- Do not read .env, and do not write passwords, hashes, keys or tokens in the output.
- Check S1–S13 one by one, then the related categories in the security checklist.
- Think especially about: concurrency and order (an old request that returns after signing out, several 401 answers at once), whether the counter can be avoided or can block the wrong people, behaviour on errors, whether client and server rules agree, and whether the tests can really catch errors.

Output
Report only problems that affect correctness, requirements, security or use. For each write: level (must fix / should fix / note only), which criterion it breaks, file and line, how to reproduce it (say whether you ran it or only read the code), consequence and smallest change. Write “to be confirmed” for uncertain points. If there are none, say so. End with the result for each of S1–S13, the commands you really ran with key output, what you could not check, and the conclusion: pass / changes needed / not enough evidence.

**Original**

#### 审查材料：登录部分（任务 7，V11）

2026-12-23。只读，只审登录。**不要读** 本目录的 `task-6-review*.md`、`task-7-review.md`、`codex/` 和 `task.md` 的进度部分，以免受前面结论影响。

##### 需求
- 题目原文（加分项）：“基本登录验证（例：JWT）保护 API”。这是求职笔试，公开仓库，没有生产环境，评审会照 README 在本机跑起来并读代码。
- 用户批准的方案：同目录 `task-6-plan.md`，从开头到“审查和回退”。里面“不做”和“需要你留意的决定”是用户 2026-12-22 同意的取舍，不算缺陷；README 没写清楚、或代码和它不一致才算。
- 用户后来的选择：没填用户名时，密码也要清空。

##### 完成标准
`task-6-plan.md` 的 S1–S14。S14 的 GitHub 检查不用查。

##### 代码
- 仓库：[repository]，分支 fix/acceptance，HEAD 6d56f00。审查这个版本的现状。
- 登录加入时的改动：`git show 336f060`
- 之后的改动（没有直接改登录文件，但改了共享的按钮和提示条）：`git diff 336f060..6d56f00`
- 设计：仓库根目录 DESIGN.md（“Layout”的 Sign-in page、header，“Components”的 Sign-in card、Notice）

##### 证据
- 截图：`screenshots/task-6-round-4/`、`screenshots/task-7-safari-mac/`（1-login-error、10-after-back）
- 本机 2026-12-23，Node 24.21.0：typecheck、lint、build 通过，测试前端 120、后端 140 通过。可以自己重跑。

##### 怎么做
- 可以跑测试，也可以自己启动服务器实测。只用自己新建的临时目录放数据库和脚本（DATABASE_PATH 指向那里），端口用 3103，用完停掉自己启动的进程。不要在仓库里留下任何文件；`git status` 前后应一样。
- 不要读取 .env，不要在输出里写出密码、哈希、密钥或 token。
- 按 S1–S13 逐条核对，再按 [private review checklist]看相关的类别。
- 重点想一想：并发和先后顺序（退出后才回来的旧请求、同时多个 401）、计数器能不能绕过或误伤、出错时的行为、前后端规则是否一致、测试是否真能抓到错误。

##### 输出
只报影响正确性、需求、安全或使用的问题。每条写：程度（必须修 / 建议修 / 只记录）、违反哪条、文件和行号、怎么复现（写明是实际跑过还是只看代码）、后果、最小修改范围。把握不高的写“待确认”。没有就说没有。最后写 S1–S13 每条的结果、你实际跑过的命令和关键输出、没能查的东西，以及结论：通过 / 需要修改 / 证据不足。

</details>

<details>
<summary>Claude review of sign-in, round 1 (Chinese)</summary>

#### 独立审查：登录部分（任务 7，HEAD 6d56f00，分支 fix/acceptance）

**结论：需要修改。** 有 1 个必须修的问题：S8 在 Chrome 的一条路径上不成立，退出后按“返回”还能看到并操作订单。其余 S1–S7、S9–S13 我实测没有发现问题。

**审查者**：Claude Code 子 agent，模型 Fable 5.2（claude-fable-5-2）。

**看了的材料**：
- `task-7-login-review-request.md`、`task-6-plan.md`（开头到“审查和回退”）、[private review checklist]
- `git show 336f060`、`git diff 336f060..6d56f00`
- 登录范围内的 server 和 client 源码、对应测试、README、`.env.example`、DESIGN.md 的登录部分

没读 `.env`、`task-6-review*.md`、`task-7-review.md`、`codex/` 和 `task.md`。作者的截图我没打开，界面是自己用无头 Chrome 重拍的。

---

##### 问题

###### 1. 必须修：退出后按“返回”，Chrome 里还能看到并操作订单

- **违反**：S8“退出后回登录页，按浏览器‘返回’看不到订单”。
- **是不是这次改动造成的**：是，登录功能在 336f060 引入。
- **位置**：
  - `client/src/stores/session.ts` 44–53 行（`reconcileSession`）
  - `client/src/App.vue` 8–13 行（`pageshow` 处理）
- **复现（实际跑过，无头 Chrome 159，两种走法结果一样）**：
  1. 登录，停在 `/orders`。
  2. 同一个标签页去另一个网站（我用 `http://localhost:3103/external.html`，和 `127.0.0.1:3103` 不同站）。
  3. 从那里点链接或输入地址回到应用，会话还在，直接显示订单。
  4. 点 Sign out，回到登录页。
  5. 按两次“返回”。
- **结果**：
  - 第 1 步的旧页面从浏览器的后退缓存恢复（`pageshow.persisted = true`），20 行订单原样显示。
  - 旧页面里 `sessionStorage` 的 `orders.session` 仍然存在，所以 `reconcileSession` 认为没变化。
  - 点 Pending 筛选，带 `Authorization` 的请求返回 200。
  - 刷新这个页面后仍是登录状态。
- **原因**：中间隔了别的网站后，新旧两个页面在不同的浏览器进程里。新页面删掉的 `sessionStorage` 值，旧页面读不到。服务器不作废 token（方案里已定），所以旧页面内存里的 token 还能用。
- **后果**：共用电脑时，A 退出后，B 按几次“返回”就能看到并修改 A 的订单，最长 8 小时。路径比较窄，必须“登录 → 去别的网站 → 不用返回键回到应用 → 退出 → 返回”。
- **没问题的相邻情况（也实测过）**：
  - 登录后直接退出再按返回或前进：不渲染订单页。
  - 同站内另开一个应用页面再退出再返回：旧页面恢复后第一帧就已经没有订单。
- **现有测试为什么抓不到**：`client/tests/auth.test.ts` 170–182 行在 jsdom 里只有一份 storage，模拟不出两个进程各看各的。
- **最小修改范围**：只动 `session.ts` 的 `save` 和 `reconcileSession`（必要时加 `App.vue` 的监听），再补一条测试。不用动服务器。我在页面里手动试过两个方向，都能堵住这条路径：
  - 退出后往 `localStorage` 写一个标记：旧页面在 `pageshow` 那一刻就能读到。标记可以用 token 里已有的 `jti`，不含密钥。
  - 登录页面开一个 `BroadcastChannel`，退出时发一条消息：旧页面被踢出后退缓存，返回时重新加载到 `/login`。
- **另一个选择**：用户也可以决定不修，改成在 README 的 Security 里写明这个限制。这要用户自己定，不是作者能定的。
- **待确认**：
  - 普通有界面的 Chrome：没测。无头模式是同一个内核，我估计一样。按上面 5 步手动试 1 分钟就能确认。
  - Safari：没测。

###### 2. 只记录：没传完的登录请求会占住名额

- **位置**：`server/src/app.ts` 37 行，限流在解析请求体之前就计数。
- **实测**：同一地址开 10 个只发了一半请求体的连接，这期间正确密码也返回 429；连接一断立刻恢复 200。
- **判断**：不用知道密码就能让同一地址的人暂时登不上。这属于方案第 3 条已接受的“共用一个地址会互相影响”，README 也写了“Requests in progress temporarily occupy a slot”。不算缺陷。

###### 3. 只记录：正式环境没有办法建账号

- **实测**：`NODE_ENV=production` 下 seed 跳过示范账号，服务器能启动，但没有任何账号可登录。
- **判断**：符合方案“不做注册”和第 1 条决定。README 写了 “Production skips account creation”，没写正式账号怎么来。笔试场景不影响。

没有其他影响正确性、需求、安全或使用的问题。

---

##### S1–S13 逐条结果

| 条 | 结果 | 依据（都是实际跑的） |
|---|---|---|
| S1 | 通过 | 35 种坏 token × GET/POST/PATCH 全部 401 `UNAUTHENTICATED`，带 `WWW-Authenticate: Bearer`，没有一个变成 500。覆盖：没有、乱写、过期、别的密钥、错 issuer/audience、`alg: none` 三种写法、HS512、改内容、改签名、缺 exp/iat/sub、头或内容不是 JSON、超长。前后订单表哈希相同。13 种路径写法 × 7 种方法不带 token 只得到 401 或 404。不带 token 的坏 JSON 是 401。 |
| S2 | 通过 | 正确登录 200，带 token 和 `Cache-Control: no-store`。密码错和用户名不存在的响应体、响应头集合完全相同。中位耗时 190 ms 对 199 ms，正确密码 190 ms。 |
| S3 | 通过 | `users` 表只有一行，是 `scrypt$…` 记录。所有响应、seed 输出、服务器日志（含 500 那条）里搜不到密码、哈希、密钥、token。客户端源码没有 `console.*`。会话只存在 `sessionStorage`，内容只有 token 和 username。 |
| S4 | 通过 | 24 次格式错误不计数。9 错 + 4 对 + 第 10 错仍是 401，第 11 次（正确密码）429，`Retry-After: 898`，1 ms 返回。30 个并发错误恰好 10 个 401、20 个 429。中途断开的错误尝试照样计数。改大小写、加斜杠、加 `X-Forwarded-For`、再发 30 次都绕不过。 |
| S5 | 通过 | production 下没密钥、31 字符、40 个空格都退出码 1，只打印 `JWT_SECRET must contain at least 32 characters`，不含值。development 下 31 字符也拒绝。64 字符能启动。没设时能启动并提醒。production 的 seed 建 0 个账号。 |
| S6 | 通过 | 手工建的只有 `orders` 的旧库：启动后多出 `users` 表，订单哈希不变。seed 补上账号、订单不变、退出码 1 并说明原因。改掉哈希后再跑 seed 和 `--reset`，哈希都没被改写。 |
| S7 | 通过 | 未登录打开 `/orders`、`/`、`/nothing/here`、`/orders?x=1` 都到 `/login`，订单外壳从没进过 DOM，没发订单请求。已登录整页打开 `/login` 到 `/orders`，登录表单从没出现。 |
| S8 | **不通过（问题 1）** | 通过的部分：刷新仍登录；退出后存储清空、无残留行；同页面返回和前进不渲染订单；下一次登录在加载期间没有旧行，是 All、priority、第 1 页。不通过的部分：隔了别的网站那条路径。 |
| S9 | 通过 | 重启换密钥后点筛选，回登录页并显示 “Your session has ended. Sign in again.”，存储清空。三个请求同时 401 只跳一次，无脚本错误。旧会话晚到的 401、带假数据的 200、409 都没有踢掉新会话，也没有写回行、统计或提示。New order 对话框开着时过期，登录页可用，无残留遮罩，订单没被创建。 |
| S10 | 通过 | 忙碌时显示 “Signing in...”，两个输入框只读，再提交 4 次只发了 1 个请求。断网、500、502（非 JSON）、真实 429 各有清楚提示。出错后用户名保留、密码清空、焦点在密码框。没填用户名时密码被清空，只标用户名（用户后来的选择）。 |
| S11 | 通过（结构） | 标签和输入框对应，`autocomplete` 是 `username` / `current-password`，Tab 顺序对，Enter 能提交，错误用 `aria-describedby` 关联，`role="alert"`，登录后焦点到 `main#content`。密码管理器和读屏器的真实表现没法在无头环境验证。 |
| S12 | 通过（Chrome） | 登录页和订单页在 1440、768、375、320 都没有横向滚动。卡片最宽 480、边距至少 16、按钮 44px 占满。顶栏元素不重叠，用户名 768 起显示。带错误提示的 320 也不破版。用到的变量在 DESIGN.md 和 `main.css` 都有。 |
| S13 | 通过 | 原有 6 个测试文件的 `expect(` 数量没减少，后端状态码断言分布完全一样，前端只多了 `Authorization` 头。全部测试通过。 |

S14 我顺带跑了类型检查、lint、测试、构建，都通过。README 里的示范密码和 seed 代码一致，照 README 的账号能登录。

---

##### 实际跑过的命令和关键输出

环境：Node 24.21.0，端口 3103。所有临时文件在 `[local path]`。

| 命令 | 结果 |
|---|---|
| `server` 下 `npx vitest run` | 8 个文件，140 通过 |
| `client` 下 `npx vitest run` | 6 个文件，120 通过 |
| `npm run typecheck`、`npx eslint .` | 都是 exit 0 |
| `vite build --outDir <临时目录>`、`tsc -p tsconfig.build.json --outDir <临时目录>` | 都是 exit 0 |
| `scripts/server-checks.mjs`（真实服务器，临时库） | 57/57 通过 |
| `scripts/browser-checks.mjs`、`browser-checks-2.mjs`（无头 Chrome 159） | 49 项通过；另有 6 项失败是我自己断言写错，见下 |
| `scripts/browser-checks-3/4/5.mjs` | 复现问题 1，并试了两个修复方向 |

- 6 项假失败的原因：5 项是我把 vue-router 自己的 `vue-router:scroll` 也算进了 `sessionStorage` 条数；1 项是我看了旧页面留下的标记。改成只查 `orders.session`、并拆开同页面和跨页面后重跑，全部通过，只剩问题 1。
- 问题 1 的关键输出（`browser-checks-5.log`）：`FAIL S8 [links + history.back() x2] … path=/orders rows=20 fromCache=true storedAtEvent=true storedNow=present`
- 脚本、日志、截图留在上面的临时目录，其中 `shots/back-shows-orders.png` 是问题 1 的画面。这个目录重启或清理后会消失。
- 我建的临时数据库和 Chrome 配置目录已删除。

收尾：3103 端口已空，没有我启动的进程残留，`git status --porcelain` 为空，HEAD 仍是 6d56f00。

##### 没能查的

- **Safari 和有界面的 Chrome**：我只用了无头 Chrome。问题 1 在这两个里的表现待确认。
- **真实的密码管理器和读屏器**。
- **`npm run dev` 的 Vite 代理链路**：我用一个临时脚本把构建好的前端和真实 API 放在 3103 同一个端口上，没走 Vite。
- **真正等 8 小时过期**：用重启换密钥和手工签的过期 token 代替。
- **`npm audit --omit=dev` 和 GitHub 检查**：没跑。前者会把依赖清单发到外部服务，后者材料里说不用查。

---

##### 大白话

登录这部分的“门”是结实的：没钥匙进不去，假钥匙全被挡住，猜密码猜 10 次就要等，密码没有被写到不该写的地方，各种出错情况页面都会好好说明。

只有一个漏洞要处理：在 Chrome 里，如果登录后去过别的网站、又回到这个应用再退出，这时连按两次“返回”，之前那个订单页面会原样回来，而且还能用。这等于退出没退干净。改动不大，只在前端一个文件里，退出时多留一个别的页面也看得到的记号就行；或者由你决定不改，在 README 里写明。建议先在普通 Chrome 里照那 5 步手动试一次确认。

</details>

<details>
<summary>Fix prompt, round 3 (D12)</summary>

Security follow-up on branch fix/acceptance of this repository. The user approved this fix on 2026-12-24. Implement it now without asking again. The Claude session that sent this brief owns the records, the independent review and commits: do not start a reviewer.

Limits: this repository only; no installs, no network, no commits, no branch changes; do not edit DESIGN.md or README.md; never print a token, password or secret; do not loosen any existing assertion. Client only, no server change. Keep the change minimal and follow the existing style.

Problem, reproduced in Chrome 159: sign in, leave for another site in the same tab, return to the app through a link (not Back), sign out, then press Back twice. The first /orders document comes back from the back/forward cache with its orders, and its requests still succeed. The two documents live in different browser processes, so the old one still sees its own copy of sessionStorage["orders.session"], and reconcileSession in client/src/stores/session.ts finds nothing changed. localStorage written by the new document is visible to the old one at the moment of pageshow.

Required behaviour:
1. Ending a session (Sign out, or a 401 that ends the current session) records in localStorage that this session ended. Identify it by the token's "jti" claim, never by the token or a part of it. Use one localStorage key per ended session, for example "orders.ended.&lt;jti>" with the token's "exp" as value, so that two tabs signing out at the same time cannot overwrite each other.
2. restore() treats a stored session whose jti is marked as ended as no session. reconcileSession then signs the old document out through its existing path. A normal page load must not revive it either.
3. Markers whose exp has passed are removed when a new marker is written. Only touch keys with this prefix.
4. Everything keeps working when localStorage or sessionStorage throws or is null, and when a token's payload cannot be decoded or has no valid jti or exp: then behave exactly as today. An inability to write the marker must not stop the sign-out itself. Decode base64url correctly; use nothing that needs a secure context, because the app is also opened over plain HTTP on a local network.
5. Signing in again gets a new jti and must work in the same tab. Another tab with a different session must not be affected by this sign-out.

Tests in client/tests: write them first and confirm that the main one fails without the fix. Cover: a cached document whose sessionStorage still holds the ended session goes to /login on pageshow with persisted true, with no order content left and no "session ended" message; restore() on a normal load; a different session is unaffected; signing in again after sign-out works; expired markers are removed and unrelated localStorage keys stay; blocked localStorage and undecodable tokens behave as before; neither the token nor any of its three parts is written to localStorage. Tests must not leak localStorage state into each other.

Run npm run typecheck, npm run lint, npm test and npm run build from the repository root. Server seed tests may fail in your sandbox for sandbox reasons; report that and do not work around it. Report the files changed, the failing output of the new test before the fix, real results, any changed assertion (old and new), and anything not done or not verified.

</details>

<details>
<summary>Codex reply, round 3 (D12)</summary>

Implemented the approved fix on `fix/acceptance`. **All 125 client tests passed.** The root test command failed because the sandbox blocked server tests from listening on localhost.

###### Files changed

- `client/src/stores/session.ts` — Records ended sessions by `jti` and `exp`, rejects marked sessions during restore, and removes expired markers. Storage failures and unreadable claims retain the existing fallback behavior.
- `client/tests/auth.test.ts` — Adds five regression tests covering the requested scenarios, with localStorage cleanup between tests.

###### Regression confirmed before the fix

The new persisted-pageshow test failed against the original implementation.

```text
AssertionError: expected '/orders' to be '/login'

Expected: "/login"
Received: "/orders"

Tests  1 failed | 25 skipped (26)
```

###### Verification

Ran from the repository root using the already-installed Node 24.18.1.

| Command | Result |
|---|---|
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | Client 125 passed. Server 65 passed, 75 failed |
| `npm run build` | Passed |
| `git diff --check` | Passed |

The server failures reported `listen EPERM: operation not permitted 127.0.0.1`. No sandbox workaround attempted.

**Existing assertions changed:** None. No assertions were loosened.

###### Not verified or performed

- Actual Chrome 159 cross-process back/forward cache reproduction remains unverified. The regression test simulates the stale sessionStorage and persisted pageshow conditions.
- Full server test success remains unverified.
- No installs, network access, server changes, commits, branch changes, or independent review. Claude retains ownership of records, review and commits.

###### Plain-language explanation

Signing out now leaves a small expiry-dated record identifying the ended session. When an old cached page returns, it checks that record and redirects to login, even if its own sessionStorage still contains the old login. A fresh login and other sessions remain unaffected.

</details>

<details>
<summary>Sign-in review request, round 2 (Chinese)</summary>

**English translation**

Round 2 review material: only the fix for “orders are still visible with Back after signing out”

2026-12-24. Read only. This is the last round. Look only at what was fixed and what it affects, and do not review all of sign-in again. Do not read `task-7-review.md`, `task-6-review*.md`, `codex/task-7-fix-3-reply.md` or the progress part of `task.md`.

The problem to solve (on 2026-12-24 the user said “Fix it”)
Sign in → go to another website in the same tab → return to the app through a link → Sign out → press Back twice. The old orders page comes back from the browser's back/forward cache, still shows orders, and its requests still succeed. This breaks S8 in `task-6-plan.md`. Round 1 report: problem 1 in `task-7-login-review.md`.

Requirements
“Required behaviour” and the test requirements in `codex/task-7-fix-3.md`. S1–S13 in `task-6-plan.md` must not get worse. “Out of scope” and “Decisions that need your attention” in the plan are trade-offs the user agreed to.

Change
Repository [repository], branch fix/acceptance, HEAD 6d56f00 plus uncommitted changes: `git diff` (client/src/stores/session.ts, client/tests/auth.test.ts).

Evidence
`evidence/task-7-fix-3/`: before.log is the same script run before the fix (fails), after.log is after the fix; login-suite.log repeats the sign-in checks of round 1, with the same 6 failures as in round 1 (that report says the assertions were wrong; judge for yourself whether that is true); check-*.log are the four checks.

How to do it
- Run once what you can run yourself. The script `evidence/task-7-fix-3/fix.mjs <work folder>` needs `scripts/launcher.mjs`, `dist/` (build the client into it and add an `external.html`), `db/`, `tmp/` and `shots/` in the work folder. Set the port with TEST_PORT, this time 3105. Keep temporary files only in a folder you create with `mktemp -d`, and stop the processes you started. Leave and change no files in the repository.
- Think about: the same session copied to two tabs; several tabs signing out at the same time; storage that is disabled, full or damaged; whether the number can be used to pretend to be signed in; whether an old marker can sign out a normal user or stop them from signing in; a wrong computer clock; the order of events when pressing Back right after signing out; whether the tests can really catch the error (you may remove the fix in a temporary copy).
- Do not read .env, and do not print passwords, hashes, keys or tokens.

Output
In Chinese. Report only problems that affect correctness, requirements, security or use, with level (must fix / should fix / note only), location, how to reproduce (ran it or only read the code), consequence and smallest change. If there are none, say so. End with the commands you really ran and key output, what you could not check, and the conclusion: pass / changes needed / not enough evidence.

**Original**

#### 第 2 轮审查材料：只看“退出后按返回还能看到订单”的修正

2026-12-24。只读。这是最后一轮，只看这次修过的地方和它影响到的地方，不重审整个登录。不要读 `task-7-review.md`、`task-6-review*.md`、`codex/task-7-fix-3-reply.md` 和 `task.md` 的进度部分。

##### 要解决的问题（用户 2026-12-24 说“修”）
登录 → 同一标签页去别的网站 → 用链接回到应用 → Sign out → 按两次返回，旧订单页从浏览器的后退缓存恢复，仍显示订单，请求仍成功。违反 `task-6-plan.md` 的 S8。第 1 轮报告：`task-7-login-review.md` 的问题 1。

##### 要求
`codex/task-7-fix-3.md` 的 “Required behaviour” 和测试要求。`task-6-plan.md` 的 S1–S13 不能变差。方案里“不做”和“需要你留意的决定”是用户同意的取舍。

##### 改动
仓库 [repository]，分支 fix/acceptance，HEAD 6d56f00 加上还没提交的改动：`git diff`（client/src/stores/session.ts、client/tests/auth.test.ts）。

##### 证据
`evidence/task-7-fix-3/`：before.log 是修之前用同一脚本跑的（失败），after.log 是修之后；login-suite.log 是第 1 轮的登录检查重跑，其中 6 项失败和第 1 轮相同（那次报告说是断言写错，请自己判断是否属实）；check-*.log 是四项检查。

##### 怎么做
- 能自己跑的跑一次。脚本 `evidence/task-7-fix-3/fix.mjs <工作目录>` 要工作目录里有 `scripts/launcher.mjs`、`dist/`（把前端打包到这里，再放一个 `external.html`）、`db/`、`tmp/`、`shots/`；端口用环境变量 TEST_PORT，这次用 3105。临时文件只放你自己 `mktemp -d` 的目录，用完停掉自己启动的进程。仓库里不留、不改任何文件。
- 想一想：同一登录复制到两个标签页；多个标签页同时退出；存储被禁用、满了、内容坏了；编号能不能被用来冒充登录；旧标记会不会让正常登录的人被踢出去或登不进来；电脑时间不准；退出后马上返回的先后顺序；测试是否真能抓到错误（可以在临时副本里把修正拿掉试）。
- 不读 .env，不输出密码、哈希、密钥、token。

##### 输出
中文。只报影响正确性、需求、安全或使用的问题，写明程度（必须修 / 建议修 / 只记录）、位置、怎么复现（实际跑过还是只看代码）、后果、最小修改。没有就说没有。最后写实际跑过的命令和关键输出、没能查的东西、结论：通过 / 需要修改 / 证据不足。

</details>

<details>
<summary>Claude review of sign-in, round 2 (Chinese)</summary>

#### 第 2 轮独立审查：退出后按返回还能看到订单的修正

**结论：通过。** 没有必须修或建议修的问题。有 5 条只记录，其中第 3 条关系到完成报告能不能写“npm test 通过”。

**审查者**：Claude Code 子 agent，模型 Fable 5.2（claude-fable-5-2）。没参与第 1 轮，也没参与修改。

**看了的材料**
- `task-7-login-review-2-request.md`、`codex/task-7-fix-3.md`、`task-6-plan.md`（S1–S14 和用户同意的取舍）
- `task-7-login-review.md`（第 1 轮报告，看问题 1 和 6 项假失败的说法）
- [private review checklist]
- `evidence/task-7-fix-3/` 全部文件、`evidence/task-7-login-review/` 的脚本和日志
- `git diff`（和 `fix-3.diff` 逐字相同）以及调用它的 `App.vue`、`stores/auth.ts`、`api/http.ts`、`router/index.ts`、`stores/orders.ts`、`server/src/services/auth-service.ts`
- 没读 `.env`、`task-7-review.md`、`task-6-review*.md`、`codex/task-7-fix-3-reply.md`、`task.md`

##### 改动是否落在用户实际操作的地方

是。我在 Chrome 159 里照原路径重放：登录 → 同标签页去别的网站 → 点链接回来 → Sign out → 返回两次。

- **没修的版本**（临时副本里把 `session.ts` 还原成 HEAD 再打包）：旧页面恢复，20 行订单，刷新后仍登录。
- **修好的版本**：旧页面恢复后第一帧就没有订单，停在 `/login`，没有 “session ended” 提示，没有带令牌的请求，刷新后仍是登录页。

##### 问题

没有必须修或建议修的。以下只记录。

###### 1. 浏览器时间比服务器快很多时，这个洞会重新出现
- **位置**：`client/src/stores/session.ts` 第 39 行，用 `Date.now()` 判断标记是否到期。
- **复现（实际跑过）**：把页面时间拨快 9 小时，在第二个页面连续退出两次，再返回两次。第二次退出把第一次的标记当成到期删掉，旧页面恢复出 20 行订单，带令牌的请求返回 200。时间一致时同样的步骤通过。
- **是不是这次造成的**：这是方案第 3 条“到期标记在写新标记时删除”自带的限制，不比修之前差。
- **后果**：只有浏览器时间比服务器快出“令牌剩余寿命”那么多才会发生。评审在本机跑，前后端同一个钟，碰不到。
- **想收紧时的最小修改**：第 39 行改成到期后多留一段时间再删（例如 24 小时），测试里 `orders.ended.old` 的值不用变。做不做由用户定。

###### 2. 同一登录复制到两个标签页，一边退出，另一边不刷新还能用
- **复现（实际跑过）**：标签页 2 拿着同一个会话，标签页 1 退出后，标签页 2 点筛选仍发出带令牌的请求并更新列表。标签页 2 刷新后回登录页，没有过期提示，能重新登录。
- **判断**：原本就有，属于方案决定 4（退出只清本浏览器的 token）。这次改动让“刷新后”变好了，没有放大问题。

###### 3. 后端测试在作者的证据里和我这里都没有全过，和这次改动无关
- **作者证据**：`check-test-server.log` 是 2 失败、138 通过，审查材料里没提这一点。
- **我跑的两次**：1 失败 / 139 通过，3 失败 / 137 通过。失败的都是 `server/tests/auth.test.ts` 里的 scrypt 用例，表现是 5000 ms 超时或 `waitFor` 等不到。
- **原因判断**：当时机器负载 92–141，电脑同时在跑 [other programs]。`git diff HEAD -- server` 为空；第 1 轮在同一份后端代码上是 140 通过、17 秒。
- **后果**：完成报告不能凭这份日志写“npm test 通过”。机器空下来后重跑一次后端测试再写。

###### 4. `login-suite.log` 被截断；6 项失败确实是断言写错
- 证据里的 `login-suite.log` 正好 8000 字节，缺最后一条检查和 SUMMARY。
- 我用修好的版本重跑同一脚本（只改端口）：41/47，脚本异常 0，失败的 6 项和第 1 轮完全相同。
- 其中 5 项用 `sessionStorage.length` 判断，把 vue-router 自己的 `vue-router:scroll` 也算了进去。我直接查 `orders.session`：非法 200 回复后、退出后、401 后都是“没有”。
- 另 1 项读的是旧页面里早先留下的标记。我改在 `pageshow` 后第一帧量：同站多页面退出后返回、返回、前进，三次都没有订单外壳，没有订单请求。

###### 5. localStorage 被禁用或写满时，那个浏览器里原来的洞还在
- 这是方案第 4 条明确接受的行为（“和今天一样”）。
- 实测：`setItem` 抛错、访问 `localStorage` 本身抛错两种情况下，登录、刷新、退出都正常，没有脚本错误。

##### 按材料要求想过的几点

| 点 | 结果 | 依据 |
|---|---|---|
| 编号能不能冒充登录 | 不能 | 服务器不读 `jti`，前端只用标记拒绝会话。localStorage 里只有 `orders.ended.<uuid>` 和 10 位到期秒数（实测） |
| 旧标记会不会误踢或挡住登录 | 不会 | 每次登录是新的随机 `jti`。塞入坏值和过期标记后，登录、刷新、退出都正常；`unrelated` 和 `orders.endedX` 没被动 |
| 下一个人会不会被旧页面连累 | 不会 | 旧页面被踢出后前进两次，下一个人仍登录，刷新后仍登录，能用列表 |
| 多个标签页同时退出 | 正常 | 两个不同会话同时点 Sign out，标记从 7 变 9，两边都到登录页 |
| 退出后马上返回 | 正常 | 同一任务里点 Sign out 并 `history.go(-2)`，共 4 种先后顺序，旧页面都从后退缓存恢复且没有订单 |
| 401 结束会话 | 正常 | 重启服务器换密钥后点筛选：登录页加过期提示，存的会话删掉，标记加 1；再返回两次，旧页面没有订单也没有过期提示 |
| 需要安全上下文的接口 | 没用到 | 源码只用 `atob`、`TextDecoder`、`localStorage`；`crypto.randomUUID` 只在测试里 |
| 测试能不能抓到错 | 能 | 见下表的还原和四种改坏 |
| 原有断言有没有放宽 | 没有 | 测试文件只新增用例，加了 `afterEach` 里的 `localStorage.clear()` |
| 改动范围 | 符合 | 只动 `client/src/stores/session.ts` 和 `client/tests/auth.test.ts`，没动服务器、README、DESIGN.md |

##### 实际跑过的命令和关键输出

环境：Node 24.21.0，Chrome 159.0.8154.113，端口 3105。全部在临时目录 `[local path]` 里的仓库副本上跑，`node_modules` 用符号链接，仓库里没写任何文件。

| 命令 | 结果 |
|---|---|
| `client` 下 `npx vitest run`（修好的副本） | 6 个文件，125 通过 |
| `npx vitest run tests/auth.test.ts`（`session.ts` 还原成 HEAD） | 3 失败 / 23 通过，主用例 “signs out a cached document with a stale sessionStorage copy…” 失败 |
| 同上，四种改坏：去掉 `!hasEnded`、不删到期标记、用 token 片段当键、不做 base64url 替换 | 分别 2、1、3、3 个用例失败 |
| `npm run typecheck`、`npx eslint .` | 都是 exit 0 |
| `vite build`（修好的副本） | exit 0，产物 `index-5pihtNHx.js`，和作者的 `check-build.log` 相同 |
| `server` 下 `npx vitest run`，两次 | 1 失败 / 139 通过；3 失败 / 137 通过（见只记录 3） |
| 作者的 `fix.mjs`，原样，有界面的 Chrome，修好的包 | 9/9 通过 |
| `fix.mjs` 加 `--headless=new`，没修的包 | 2/5，`FAIL D12 … path=/orders rows=20 fromCache=true` |
| 我的 `extra.mjs`（无头，修好的包） | 24/24 通过，另有两行 INFO 对应只记录 1 和 2 |
| 我的 `extra2.mjs`（无头，修好的包） | 4/4 通过；`INFO F2 browser clock 9 h ahead … path=/orders rows=20 … statuses=200` |
| 第 1 轮 `browser-checks.mjs`（只改端口，修好的包） | 41/47，失败的 6 项同第 1 轮 |

收尾：
- 3105 端口已空。
- 我启动的一个 Chrome 辅助进程残留（PID [removed]，用的是我的临时目录），已停掉；现在没有我的进程。
- 临时目录里的 Chrome 配置、数据库和改坏的副本已删，脚本和日志留在 `scripts/`、`logs/`。
- `git status` 仍只有两个已改文件，HEAD 6d56f00，分支 fix/acceptance。
- 作者的 `fix.mjs` 不是无头模式，运行时在这台 Mac 上开过一次 Chrome 窗口，约 1 分钟。

##### 没能查的

- **Safari 和 Firefox**：只测了 Chrome 159。Safari 里原问题是否存在、恢复的旧页面是否读得到新标记，都不知道。读不到时行为退回修之前，不会更差。
- **后端测试全过**：机器负载太高，没拿到（只记录 3）。
- **真正等 8 小时**：令牌过期用重启服务器换密钥代替，时间不准用改写页面里的 `Date.now` 代替。
- **`npm run dev` 的 Vite 代理链路**：用的是打包后的前端加真实 API 同端口。

##### 大白话

原来的毛病是：退出以后连按两次“返回”，旧的订单页还会回来，而且还能用。现在退出时会在浏览器里留一张“这次登录已经结束”的小纸条，旧页面一回来先看纸条，看到就立刻回登录页。我用没修的版本确认毛病确实存在，用修好的版本试了十几种情况，包括马上返回、两个标签页一起退出、浏览器存不了东西、换下一个人登录，都没问题。

要留意的有两件。电脑时间如果比服务器快好几个小时，纸条会被提前扔掉，评审在自己电脑上跑不会遇到。后端测试今晚因为电脑太忙有几条超时，跟这次改动没关系，但要等电脑空了重跑一次，才能在报告里写“测试全过”。

</details>

<details>
<summary>Fix prompt, round 4 (test time limits)</summary>

Tiny test-only change on branch fix/acceptance of this repository. The user approved it on 2026-12-24. Implement it now without asking again; do not start a reviewer.

On a slow or busy computer the scrypt tests in server/tests/auth.test.ts time out: Vitest's default limit is 5 seconds and vi.waitFor's default is 1 second. A request left over from the first failure then breaks the next test.

In server/tests/auth.test.ts only:
1. Set one file-level limit with vi.setConfig({ testTimeout: 60_000 }) and remove the per-test limits in this file (20000 and 30000), which would otherwise override it with a lower value.
2. Give the vi.waitFor call an explicit timeout of 10_000.
Add at most one short comment saying why. Change no assertion, no test logic and no other file. No installs, network, commits or branch changes. Run npm run typecheck and npm run lint and report the real results. Do not run the server tests; the sandbox blocks them.

</details>

<details>
<summary>Codex reply, round 4 (test time limits)</summary>

**Result:** Updated only `server/tests/auth.test.ts` on `fix/acceptance`.

- Set file-level timeout to 60 seconds.
- Removed all four per-test timeout overrides.
- Set `vi.waitFor` timeout to 10 seconds.
- Preserved all assertions and test logic.

**Verification**

| Check | Result |
|---|---|
| `npm run typecheck` | PASS (exit 0) |
| `npm run lint` | PASS (exit 0) |
| `git diff --check` | PASS (exit 0) |

**Not run:** Server tests, as instructed. Runtime behavior remains unverified.

**Impact:** Slow computers now have more time to finish scrypt operations, reducing premature timeouts.

No installs, network access, commits, branch changes, or reviewer started.

</details>
