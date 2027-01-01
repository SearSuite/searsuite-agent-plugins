# SearSuite for DeepSeek Harness (Beta)

English · [简体中文](README_CN.md)

Open a spreadsheet in the Harness sidebar and edit it alongside your agent. This beta targets DeepSeek Harness `0.2.2-rc.5`.

## Install in Harness chat

Send this message in a DeepSeek Harness `0.2.2-rc.5` chat with plugin management enabled and confirm the installation when prompted.

```text
Install the SearSuite spreadsheet plugin from https://raw.githubusercontent.com/SearSuite/searsuite-agent-plugins/main/packages/deepseek-harness/release/dsh-plugin-searsuite-0.0.6.tgz or, if the download fails, use the AtomGit mirror at https://raw.gitcode.com/SearSuite/searsuite-agent-plugins/blobs/ded5f4bf3e089842f3a6ddee3dee4edf094d63d0/dsh-plugin-searsuite-0.0.6.tgz
```

The sidebar follows the DeepSeek Harness language setting. It supports English and Chinese and uses English for other languages.

## Edit with your agent

1. In a conversation, type `@SearSuite` and select **SearSuite** to open the editor. You can also click an existing `.xlsx` file card to open it in the sidebar.
2. Ask the agent to total a column of scores. Change one score and press Enter. The plugin records your edit, and the agent can read the new score on its next step. Ask it “What’s the total now?”
3. While a draft is saving, the SearSuite logo in the bottom left becomes a spinner. It returns when the save completes. Return to the same conversation to reopen the session workbook, or reopen the same attachment to resume its draft. Choose **Download Excel** to export the workbook.

Drafts are stored as local JSON under `$DSH_HOME/storages/searsuite/drafts/`. The default draft directory is `~/.dsh/storages/searsuite/drafts/`.

## See which edits the agent has received

Click **Edits shared with Agent** beside **Download Excel** to see which edits are pending and which have reached the agent. Sending a chat message clears the visible list. Pending edits remain queued for delivery.

The sidebar follows committed edits across all workbook tabs. At each step the agent can receive up to 8 pending edit summaries, each listing up to 12 cell addresses or affected tabs. The agent can use `searsuite_observe` to inspect these summaries and `searsuite_query` to read current values and styles.

## How the agent reads and formats cells

Command replies include `success` and the execution result. Text formatting reports changed, unchanged and skipped cells and samples of effective styles.

For template layout, the agent can merge several disjoint ranges in one command and apply different fills or fonts to multiple ranges in one command per style type. Font changes target the specified cells directly.

To check whether a range contains stored cells, the agent can call `searsuite_query` with these arguments.

```json
{"query":"cells","range":"A1:Z30","format":"entries","limit":1}
```

The response contains the revision and row-major address/value pairs. An empty array means no stored cell in the requested range. Entries include formula cells even when the result is blank. The default limit is 20 and the maximum is 400 entries.

## Feedback

Choose **Feedback** next to **Download Excel** to report an issue. In a narrow sidebar, look for the speech bubble. [GitHub Issues](https://github.com/SearSuite/searsuite-agent-plugins/issues)

## Development

Run `npm ci` and `npm run build` from the repository root with Node.js 22 or later. The plugin imports the workbook runtime and its TypeScript declarations from `vendor/workbook/`. When updating the runtime, update the matching declarations, command catalog (`sidebar-commands.json`) and third-party notices together.

When refreshing the workbook bundle, re-export `Injectable` from `@searsuite/sear-foundation-di` in its entry point. The platform wrapper uses the same decorator as the embedded container because each copy of the runtime has its own registration key.

The browser-host adapters are generated from the shared Browser factory. Run `node packages/deepseek-harness/sync-browser-adapters.mjs` from the repository root after changing that factory, with the Browser checkout alongside this repository. The generated module binds to the classes exported by the vendored Workbook runtime.
