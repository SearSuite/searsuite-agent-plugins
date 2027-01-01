# SearSuite for DeepSeek Harness（Beta）

[English](README.md) · 简体中文

在 DeepSeek Harness 侧栏打开表格，就能和当前会话的 Agent 一起编辑。这版 Beta 适用于 DeepSeek Harness `0.2.2-rc.5`。

## 在 Harness 聊天框里安装

在 DeepSeek Harness `0.2.2-rc.5` 中打开支持插件管理的会话，发送下面这句话，并按提示确认安装。

```text
请帮我安装 SearSuite 表格插件，下载地址为 https://raw.githubusercontent.com/SearSuite/searsuite-agent-plugins/main/packages/deepseek-harness/release/dsh-plugin-searsuite-0.0.6.tgz ，若下载失败请使用 AtomGit 镜像 https://raw.gitcode.com/SearSuite/searsuite-agent-plugins/blobs/ded5f4bf3e089842f3a6ddee3dee4edf094d63d0/dsh-plugin-searsuite-0.0.6.tgz
```

侧栏跟随 Harness 的语言设置，支持中文和英文，其他语言使用英文。

## 和 Agent 一起编辑

1. 在聊天框输入 `@SearSuite` 并选中 **SearSuite**，或点击会话里的 `.xlsx` 文件卡片，在侧栏打开表格。
2. 试着让 Agent 汇总一列分数，再亲手改一个分数并按回车。插件会记录这次修改，Agent 在下一步就能读到新分数。你可以接着问它「现在总分是多少？」
3. 保存时，左下角的 SearSuite 图标会短暂变成转动的图标。回到同一会话可以继续编辑，附件草稿则通过重新打开原附件恢复。点击 **下载 Excel** 可以导出当前工作簿。

草稿以 JSON 格式保存在本机的 `$DSH_HOME/storages/searsuite/drafts/`，默认目录是 `~/.dsh/storages/searsuite/drafts/`。

## 查看 Agent 收到的修改

点击 **下载 Excel** 旁边的 **与 Agent 共享的修改**，可以看到哪些修改待发送、哪些已告知 Agent。你发送聊天消息后，可见列表会清空，尚待送达的修改会继续排队。

插件订阅整个工作簿中已提交的编辑。Agent 每一步最多收到 8 条待发送摘要，每条最多列出 12 个单元格地址或受影响的工作表。Agent 可以通过 `searsuite_observe` 查看摘要，通过 `searsuite_query` 读取当前值和样式。

## Agent 如何读取和设置表格

命令回执包含 `success` 和执行结果。例如，字体命令会报告修改了多少格、多少格已是目标样式、跳过了多少格，以及部分单元格的最终样式。

制作模板时，Agent 可以一次合并多个互不相交的区域，也可以用一条底色命令给不同区域设置不同颜色。字体命令同样支持批量操作，直接作用于指定单元格。

要检查一个区域是否已有数据，可以用 `searsuite_query` 传入以下参数。

```json
{"query":"cells","range":"A1:Z30","format":"entries","limit":1}
```

查询返回版本号，并按从上到下、每行从左到右的顺序列出地址和值。空数组表示区域内没有已存储的单元格。即使公式计算结果为空，公式单元格也会列出。`limit` 默认是 20，最多可返回 400 条。

## 反馈问题

点击 **下载 Excel** 旁的 **反馈** 可以报告问题。侧栏较窄时，入口会显示为对话气泡图标。[GitHub Issues](https://github.com/SearSuite/searsuite-agent-plugins/issues)

## 本地开发

使用 Node.js 22 或更高版本，在仓库根目录运行 `npm ci` 和 `npm run build`。插件从 `vendor/workbook/` 加载工作簿运行时和 TypeScript 类型声明。更新运行时时，请同步更新配套的类型声明、命令目录（`sidebar-commands.json`）和第三方许可声明。

重新打包工作簿时，请在入口从 `@searsuite/sear-foundation-di` 重新导出 `Injectable`。每份运行时都有独立的注入标记，借用宿主平台的包装类需要使用内置容器同一份装饰器。

浏览器宿主适配器来自共享的 Browser 工厂。该工厂改动后，将 Browser 仓库与本仓库放在同级目录，并在本仓库根目录运行 `node packages/deepseek-harness/sync-browser-adapters.mjs`。生成的模块使用已有的 Workbook 运行时导出。
