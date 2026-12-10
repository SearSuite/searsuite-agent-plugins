// Harness projects these schemas into the model's tool list.
const revision = {
  type: 'string',
  required: true,
  description: 'Exact active sheet revision returned by the last query or command.',
} as const
const range = { type: 'string', description: 'Inclusive A1 range, e.g. B2 or A1:D6.' } as const
const cell = {
  oneOf: [{ type: 'string' }, { type: 'number' }, { type: 'boolean' }, { type: 'null' }],
} as const

const scope = {
  type: 'string',
  enum: ['sheet', 'workbook'],
  description: 'The active Sheet or its owning Workbook.',
} as const

// Each tuple gives Harness the tool name, the instructions shown to the model, and the accepted arguments.
// For example, searsuite_command accepts paste with range "A1" and rows [["Name"]].
export const agentTools = [
  [
    'searsuite_commands',
    'Discover every registered native command on the live workbook and active sheet. Omit ' +
      'filters for all IDs, search by keyword, or pass an exact id for the native input ' +
      'contract. Returns sheet IDs for workbook operations. Native coordinates are zero-based ' +
      '[row, column].',
    {
      scope,
      search: {
        type: 'string',
        description:
          'Case-insensitive substring of a command ID, capability, parameter name or usage note. ' +
          'Returns matching IDs.',
      },
      id: {
        type: 'string',
        description: 'Exact command ID. Returns its full contract and overrides search.',
      },
    },
  ],
  [
    'searsuite_run_command',
    'Execute a native SearSuite command by its exact registered scope and id. Use the input ' +
      'contract in the system command reference. Supply JSON input matching that contract; ' +
      'omit input for void. Select a target cell before starting an edit session. For ' +
      'formatting or merging multiple targets, group the ranges in the array for that command ' +
      'ID. Each entry has its own target and settings. For range.setCellTextStyle supply ' +
      'styles with explicit coordinates and attrs.',
    {
      scope: { ...scope, required: true },
      id: {
        type: 'string',
        required: true,
        description: 'Exact command ID in the selected scope, e.g. range.setCellTextStyle.',
      },
      input: {
        type: 'json',
        description:
          'The JSON argument itself, using the shape for this ID. Pass a bare number, string or ' +
          'array when indicated. Omit for void.',
      },
      revision,
    },
  ],
  [
    'searsuite_query',
    'Query the active sheet. cells reads the requested range (default: current selection). ' +
      'Use entries with limit 1 to check a large range for stored data. selection returns ' +
      'selection, editing state and dimensions. style reads the composed style of a single ' +
      'cell.',
    {
      query: { type: 'string', required: true, enum: ['cells', 'selection', 'style'] },
      range,
      format: {
        type: 'string',
        enum: ['rows', 'entries'],
        description:
          'cells only. rows (default) returns a rectangle of up to 400 cells. entries returns ' +
          'stored [address, value] pairs in row-major order, including formula sources and ' +
          'results. Skips unpopulated cells, formatting and spill-only positions.',
      },
      limit: {
        type: 'number',
        description:
          'entries only. Maximum pairs to return, integer 1–400 (default 20). A full result may ' +
          'have further entries.',
      },
    },
  ],
  [
    'searsuite_command',
    'Run a SearSuite command in the visible editor. This shortcut takes one target. For ' +
      'multiple layout targets use the batch input of searsuite_run_command. For paste supply ' +
      'rows and either a starting cell or an exact target rectangle. Use merge for a title ' +
      'across cells (e.g. A1:H1), and unmerge with the exact merged range. Use rowHeight or ' +
      'columnWidth with pixels for layout.',
    {
      command: {
        type: 'string',
        required: true,
        enum: ['paste', 'clear', 'select', 'fill', 'merge', 'unmerge', 'rowHeight', 'columnWidth'],
      },
      range: {
        ...range,
        required: true,
        description:
          'For paste use a starting cell such as B2, or a rectangle with the same height and ' +
          'maximum row width as rows (e.g. B2:C3 for two rows by two columns). For clear, select, ' +
          'fill, merge or unmerge give the A1 target range. rowHeight accepts rows such as 1 or ' +
          '2:4. columnWidth accepts columns such as B or C:E.',
      },
      rows: {
        type: 'array',
        items: { type: 'array', items: cell },
        description:
          'paste only. Up to 400 cells (height times maximum row width) and 32,000 UTF-16 code ' +
          'units of cell text per call. Each row starts at the left edge. Short rows leave ' +
          'omitted cells untouched. [] skips one row. null clears a cell. Strings beginning with ' +
          '= are formulas. Example: [["Name","Score"],["Alex",8]].',
      },
      pixels: {
        type: 'number',
        description:
          'Required for rowHeight and columnWidth. Positive size in pixels, e.g. 36 for a title ' +
          'row or 180 for a comments column.',
      },
      color: {
        oneOf: [{ type: 'string' }, { type: 'null' }],
        description: 'fill only. Hex color such as #d8eee5, or null to remove the fill.',
      },
      revision,
    },
  ],
  [
    'searsuite_observe',
    'Get a snapshot of the sidebar subscriptions: active worksheet, committed revision, ' +
      'latest workbook commit, up to eight recent human commits, active selection and editing ' +
      'state. Sheet commits identify modules and sampled cell addresses. Workbook commits ' +
      'identify affected tabs and the transaction. Human edits are also reported on the next ' +
      'agent step.',
    {},
  ],
] as const
