/** Machine-readable context attached to framework errors. */
type SearErrorDetails = Readonly<Record<string, unknown>>;

/** Stable workbook identifier used by host-level workbook registries. */
type WorkbookId = string;
/** Stable sheet identifier used inside workbook metadata and cross-sheet references. */
type WorkbookSheetId = string;
/**
 * Workbook-level sheet metadata.
 *
 * The containing `WorkbookDocumentState.sheets` array is the only source of sheet order;
 * descriptors intentionally do not carry a separate order field.
 */
interface WorkbookSheetDescriptor {
    /** Stable sheet id used by workbook state, collaboration envelopes, and formula dependencies. */
    readonly id: WorkbookSheetId;
    /** Unique user-facing sheet name used when displaying formula references. */
    readonly name: string;
    /** Optional UI tab color owned by the workbook host. */
    readonly color?: string;
    /** Whether the sheet is hidden from normal tab navigation. */
    readonly hidden?: boolean;
    /** Extension-owned serializable metadata that does not affect core workbook semantics. */
    readonly metadata?: Readonly<Record<string, unknown>>;
}
/** Map from workbook sheet id to the host-selected sheet state payload. */
type WorkbookSheetStateMap<SheetState = unknown> = Readonly<Record<WorkbookSheetId, SheetState>>;
/**
 * Workbook state containing sheet metadata plus per-sheet state payloads.
 *
 * `SheetState` is generic so this package stays independent from sheet, render,
 * formula, and assembly packages.
 */
interface WorkbookDocumentState<SheetState = unknown> {
    /** Stable workbook id used by persistence and collaboration rooms. */
    readonly id: WorkbookId;
    /** Ordered sheet descriptors; array order is the persisted tab order. */
    readonly sheets: readonly WorkbookSheetDescriptor[];
    /** Per-sheet state payloads keyed by stable sheet id. */
    readonly sheetStates: WorkbookSheetStateMap<SheetState>;
    /** Extension-owned serializable metadata that does not affect core workbook semantics. */
    readonly metadata?: Readonly<Record<string, unknown>>;
}
/** Input accepted by `createWorkbookDocumentState`. */
interface CreateWorkbookDocumentStateInput<SheetState = unknown> {
    /** Stable workbook id used by persistence and collaboration rooms. */
    readonly id: WorkbookId;
    /** Ordered sheet descriptors. */
    readonly sheets: readonly WorkbookSheetDescriptor[];
    /** Per-sheet state payloads keyed by sheet id. */
    readonly sheetStates: WorkbookSheetStateMap<SheetState>;
    /** Extension-owned serializable metadata copied onto the workbook state. */
    readonly metadata?: Readonly<Record<string, unknown>>;
}
/** Input accepted by `addWorkbookSheet`. */
interface AddWorkbookSheetInput<SheetState = unknown> {
    /** Descriptor for the sheet being inserted. */
    readonly sheet: WorkbookSheetDescriptor;
    /** Initial state payload for the inserted sheet. */
    readonly sheetState: SheetState;
    /** Optional insertion index; defaults to appending after the current last sheet. */
    readonly index?: number;
}
/** Qualified cell reference used by workbook-level formulas and dependency graphs. */
interface WorkbookCellReference {
    /** Stable sheet id containing the referenced cell. */
    readonly sheetId: WorkbookSheetId;
    /** Zero-based row index. */
    readonly row: number;
    /** Zero-based column index. */
    readonly col: number;
}
/** Qualified rectangular range reference used by workbook-level formulas. */
interface WorkbookRangeReference {
    /** Stable sheet id containing the referenced range. */
    readonly sheetId: WorkbookSheetId;
    /** Zero-based top-left coordinate. */
    readonly start: readonly [number, number];
    /** Zero-based bottom-right coordinate. */
    readonly end: readonly [number, number];
}
/** Parsed workbook formula reference bound to a stable sheet id. */
interface ParsedWorkbookFormulaReference {
    /** Stable sheet id resolved from the user-facing formula sheet name. */
    readonly sheetId: WorkbookSheetId;
    /** Normalized workbook range. Single-cell references use the same start and end coordinate. */
    readonly range: WorkbookRangeReference;
}
/** Qualified whole-column range reference used by workbook-level formulas. */
interface WorkbookColumnRangeReference {
    /** Stable sheet id containing the referenced columns. */
    readonly sheetId: WorkbookSheetId;
    /** Zero-based start column index. */
    readonly startCol: number;
    /** Zero-based end column index. */
    readonly endCol: number;
}
/** Qualified whole-row range reference used by workbook-level formulas. */
interface WorkbookRowRangeReference {
    /** Stable sheet id containing the referenced rows. */
    readonly sheetId: WorkbookSheetId;
    /** Zero-based start row index. */
    readonly startRow: number;
    /** Zero-based end row index. */
    readonly endRow: number;
}
/** Any workbook-qualified formula reference supported by the workbook protocol. */
type WorkbookFormulaReference = WorkbookCellReference | WorkbookRangeReference | WorkbookColumnRangeReference | WorkbookRowRangeReference;

/** Creates a validated workbook state using array order as the sheet tab order. */
declare function createWorkbookDocumentState<SheetState = unknown>(input: CreateWorkbookDocumentStateInput<SheetState>): WorkbookDocumentState<SheetState>;

/** Key object identifying an owner of editor state or transactions. */
interface OwnerKey {
    /** String label for the owner. Registries may use the key object's identity. */
    readonly key: string;
}

/** Stable lifecycle phases emitted by Sheet, Doc, and Workbook command buses. */
declare const CommandExecutionPhase: {
    readonly Started: "started";
    readonly Completed: "completed";
    readonly Failed: "failed";
};
/** Public string union for command lifecycle event phases. */
type CommandExecutionPhase = (typeof CommandExecutionPhase)[keyof typeof CommandExecutionPhase];

declare const commandDefinitionTypes: unique symbol;
/** Immutable command identity carrying its scope, input, and result types. */
interface CommandDefinition<Scope extends string, Input, Result> {
    /** Stable command id owned by the feature that defines it. */
    readonly id: string;
    /** Compile-time types that distinguish commands even when their ids and payloads match. */
    readonly [commandDefinitionTypes]: {
        readonly scope: Scope;
        readonly input: Input;
        readonly result: Result;
    };
}

/** Common lifecycle event emitted by editor command buses. */
interface CommandExecutionEvent {
    /** Stable id of the command being executed. */
    readonly id: string;
    /** Phase represented by the event. */
    readonly phase: CommandExecutionPhase;
    /** Original thrown value when command execution fails. */
    readonly error?: unknown;
}

/** Shared storage contract for a compressed sparse row matrix. */
interface CSRMatrixData<T> {
    /** Values stored by the sparse matrix. */
    data: T[];
    /** Offsets to the start of each matrix row in the stored value array. */
    indices: number[];
    /** Column coordinates of the stored values. */
    indptr: number[];
}

/** Availability of undo and redo actions for an editor. */
interface HistoryStatus {
    /** Whether an undo action is available. */
    readonly canUndo: boolean;
    /** Whether a redo action is available. */
    readonly canRedo: boolean;
}

interface SpreadsheetFormatLocale {
    readonly locale: string;
    readonly datePattern: string;
    readonly timePattern: string;
    readonly dateTimePattern: string;
    readonly decimalSeparator?: string;
    readonly groupSeparator?: string;
}

/**
 * The JSON protocol shared by standalone and embedded rich documents.
 *
 * @packageDocumentation
 */

/** Persisted rich-document node schema shared by document runtime, commands, and OT. */
interface NodeSchema {
    /** Stable structural identity for layout, retained render nodes, and collaboration mapping. */
    id?: string | undefined;
    /** Domain node type identifier. */
    type: string;
    /** Node attributes for styles, formatting, and feature-owned metadata. */
    attrs?: Record<string, any>;
    /** Child rich-document nodes. */
    content?: Schema[];
    /** Optional text content for leaf text nodes. */
    text?: string;
}
/** Persisted text-bearing rich-document node schema. */
interface TextSchema extends NodeSchema {
    text: string;
}
/** Persisted rich-document schema node. */
type Schema = NodeSchema | TextSchema;

/** Built-in text leaf node. */
declare class TextNode extends RichDocNode {
    /** Persisted schema type owned by the text input document feature. */
    static readonly nodeType = "text";
    /** Text content carried by this leaf node. */
    text?: string;
    /** Creates a text node from a generic node schema. */
    constructor(schema: NodeSchema);
    /** Creates a text node from a text-bearing schema. */
    constructor(schema: TextSchema);
}

/**
 * Base value for a rich-document node in layout and persisted document state.
 *
 * Concrete node types supply schema creation through `DocNodeRegistry`. Each
 * node carries a type, attributes, and child content; an optional stable id
 * connects the persisted structure to retained layout and collaboration
 * positions. Use the registry to create nodes from schema data.
 */
declare abstract class RichDocNode {
    /** Stable structural identity for layout, retained render nodes, and collaboration mapping. */
    id: string | undefined;
    /** Domain node type identifier. */
    type: string;
    /** Node attributes such as text styles or block metadata. */
    attrs: Record<string, any>;
    /** Child rich-document nodes. */
    content: RichDocNode[] | TextNode[];
    protected constructor(type: string);
    /** Creates a concrete rich-document node from persisted schema. */
    static create(_schema: Schema): RichDocNode;
    protected initialize(schema: Schema): void;
}

/** Domain-neutral inline style bag carried by measured rich-text chars. */
type RichTextInlineStyle = Readonly<Record<string, unknown>>;
/** Input supplied when an inline-style contribution reads document attrs. */
interface RichTextInlineStyleReadInput {
    readonly node: TextNode;
    readonly attrs: Record<string, unknown>;
}
/** Input supplied when an inline-style contribution mutates persisted text-node attrs. */
interface RichTextInlineStyleMutationInput {
    readonly attrs: Record<string, unknown>;
    readonly value: unknown | null;
}
/** Plugin-owned mutation for one persisted inline text-style concern. */
interface RichTextInlineStyleMutation {
    /** Stable style key used by commands to resolve this mutation. */
    readonly styleKey: string;
    /** Optional primary-modifier shortcut for toggling a boolean style. */
    readonly toggleShortcut?: {
        readonly key: string;
        readonly shift?: boolean;
    };
    /** Whether a value is valid when projected to whole-cell typography. */
    acceptsTypographyValue?(value: unknown): boolean;
    /** Applies the normalized style value to a text node's persisted attrs. */
    apply(input: RichTextInlineStyleMutationInput): Record<string, unknown>;
}
/** Plugin-owned contribution for one inline text style concern. */
interface RichTextInlineStyleContribution {
    /** Stable contribution key used for duplicate detection and unregister. */
    readonly key: string;
    /** Reads this contribution's style slice from a text node. */
    read?(input: RichTextInlineStyleReadInput): RichTextInlineStyle | undefined;
    /** Persisted inline text-style mutations owned by this contribution. */
    mutations?: readonly RichTextInlineStyleMutation[];
}
/** Ordered registry for plugin-owned rich-text inline style readers and mutations. */
declare class RichTextInlineStyleRegistry {
    #private;
    /** DI token for resolving the inline style registry. */
    static readonly symbol: unique symbol;
    enforceWriteBoundary(assertWrite: () => void): void;
    /** Registers one plugin-owned inline style contribution. */
    register(contribution: RichTextInlineStyleContribution): () => void;
    /** Reads all registered style slices from a text node. */
    readTextNodeStyle(node: TextNode): RichTextInlineStyle | undefined;
    /** Compares two style bags using stable key/value serialization. */
    sameStyle(styleA: RichTextInlineStyle | undefined, styleB: RichTextInlineStyle | undefined): boolean;
    /** Resolves a plugin-owned persisted inline style mutation by style key. */
    requireMutation(styleKey: string): RichTextInlineStyleMutation;
    /** Resolves a plugin-owned persisted inline style mutation by style key when registered. */
    getMutation(styleKey: string): RichTextInlineStyleMutation | undefined;
    /** Lists the immutable definitions for composing a separate editor-local registry. */
    getContributions(): readonly RichTextInlineStyleContribution[];
    /** Resolves the style whose registered shortcut matches a normalized primary-modifier input. */
    findToggleShortcut(key: string, shift: boolean): string | undefined;
    /** Projects only typography values accepted by their style owners. */
    readTypography(attrs: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>>;
    /** Returns all registered persisted inline-style mutation keys in registration order. */
    getMutationKeys(): readonly string[];
}

/** A block-local box surrounding laid-out rich text, independent of a drawing backend. */
interface RichTextBlockBox {
    /** Optional content container path for navigation within this layout box. */
    readonly contentPath?: readonly number[];
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly backgroundColor?: string;
    readonly borderColor?: string;
    readonly borderWidth?: number;
    /** Interprets borderWidth in host-view units when enabled, independent of document zoom. */
    readonly borderWidthInViewUnits?: boolean;
    /** Omitted edges are enabled; adjacent boxes can assign a shared edge to one owner. */
    readonly borderEdges?: {
        readonly top?: boolean;
        readonly right?: boolean;
        readonly bottom?: boolean;
        readonly left?: boolean;
    };
}
/** Measured inline character/token used by rich-text line wrapping. */
type RichTextChar = {
    char: string;
    width: number;
    height: number;
    fontAscent: number;
    fontDescent?: number;
    fontLineGap?: number;
    style?: RichTextInlineStyle;
    /** Direct child index of the source text node within its paragraph. */
    textNodeIndex?: number;
    /** Character offset within the source text node. */
    textNodeOffset?: number;
    /** Measured interval between paragraph tab stops, before line-relative placement. */
    tabStopWidth?: number;
    /** A registered inline atom that ends the visual line without ending its paragraph. */
    lineBreak?: boolean;
    /** Resolved Unicode embedding level; odd levels advance right to left. */
    bidiLevel?: number;
    /** Base embedding level of the containing paragraph. */
    bidiParagraphLevel?: number;
    /** Visual left edge within the wrapped line, independent from source order. */
    visualX?: number;
};

/** One measured text fragment supplied by a presentation or host. */
interface LayoutLine {
    textNodePath: number[];
    charStartOffset: number;
    chars: RichTextChar[];
    x: number;
    y: number;
    height: number;
    fontAscent: number;
    /** Measured descent, when supplied by the layout owner. */
    fontDescent?: number;
    cursorXOffsets?: number[];
    /** Atomic fragments paint layout but do not expose editable text caret stops. */
    editable?: boolean;
}
/** Horizontal viewport of a compound document block with intrinsic content geometry. */
interface DocBlockHorizontalViewport {
    readonly width: number;
    readonly contentWidth: number;
    readonly contentHeight: number;
    readonly offsetX: number;
}
/** Derived navigation data; independent of a renderer or measurement service. */
interface LayoutSnapshot {
    lines: LayoutLine[];
    /** Shared block layout records; box X is document-local and box Y is relative to rect.y. */
    blocks?: readonly {
        readonly index?: number;
        readonly rect: {
            readonly y: number;
        };
        readonly boxes?: readonly RichTextBlockBox[];
        readonly horizontalViewport?: DocBlockHorizontalViewport;
    }[];
}

/** Persisted cell payload stored in the sheet matrix. */
interface CellMatrixElement {
    /** Cell type identifier owned by the cell type catalog. */
    type: string;
    /** Raw value whose shape is owned by the cell type. */
    value?: unknown;
    /** Formula source text for formula cells; calculated results live in formula plugin state. */
    formula?: string;
    /** Array evaluation mode used when the formula was entered. */
    formulaEvaluationMode?: 'dynamic' | 'legacy';
}

/** Cell formatting changes input interpretation and display only, never the raw value for display purposes. */
type CellFormat = {
    readonly kind: 'general';
} | {
    readonly kind: 'text';
} | {
    readonly kind: 'excelCode';
    readonly code: string;
} | {
    readonly kind: 'number';
    readonly locale?: string;
    readonly minimumFractionDigits?: number;
    readonly maximumFractionDigits?: number;
    readonly useGrouping?: boolean;
} | {
    readonly kind: 'percent';
    readonly locale?: string;
    readonly minimumFractionDigits?: number;
    readonly maximumFractionDigits?: number;
} | {
    readonly kind: 'currency';
    readonly currency: string;
    readonly locale?: string;
    readonly minimumFractionDigits?: number;
    readonly maximumFractionDigits?: number;
} | {
    readonly kind: 'date';
    readonly pattern?: string;
} | {
    readonly kind: 'time';
    readonly pattern?: string;
} | {
    readonly kind: 'dateTime';
    readonly pattern?: string;
};
/** Provides sheet-local defaults for number and date/time display formatting. */
interface ICellFormatLocaleProvider {
    getCellFormatLocale(): SpreadsheetFormatLocale;
}
/** DI token for resolving the current sheet's cell-format locale provider. */
declare namespace ICellFormatLocaleProvider {
    const symbol: unique symbol;
}

/** Input available when the cell editor commits one edited cell. */
interface CellCommitContext {
    row: number;
    col: number;
    plainText: string;
    richText: RichDocNode[];
    previous: CellMatrixElement | null;
    /** Explicit format read from the Sheet cell-format state owner. */
    format?: CellFormat | null;
    /** Locale used to interpret the formatted editor text. */
    formatLocale?: SpreadsheetFormatLocale;
}
/** Contract for deciding how editor input becomes persisted cell data. */
interface CellCommitStrategyDefinition {
    readonly key: string;
    readonly priority: number;
    matches(context: CellCommitContext): boolean;
    commit(context: CellCommitContext): CellMatrixElement | null;
    inferFormat?(context: CellCommitContext): CellFormat | null;
}

/** Horizontal alignment values supported by the built-in Sheet alignment feature. */
declare enum SheetHorizontalAlignment {
    Left = "left",
    Center = "center",
    Right = "right"
}

/** Vertical alignment values supported by the built-in Sheet alignment feature. */
declare enum SheetVerticalAlignment {
    Top = "top",
    Center = "center",
    Bottom = "bottom"
}

/**
 * Extensible value-type registry. Hosts and plugins can add or replace input
 * classifiers without coupling their domain types to the cell editor.
 */
declare class CellCommitStrategyRegistry {
    #private;
    /** DI token for resolving CellCommitStrategyRegistry. */
    static readonly symbol: unique symbol;
    /**
     * Registers or replaces a strategy. The returned disposer restores the
     * replaced strategy when this registration remains active.
     */
    register(strategy: CellCommitStrategyDefinition): () => void;
    /** Unregisters the value. */
    unregister(key: string): boolean;
    /** Returns the value. */
    get(key: string): CellCommitStrategyDefinition | undefined;
    /** Returns the all. */
    getAll(): readonly CellCommitStrategyDefinition[];
    /** Selects a matching strategy and commits the supplied edit input. */
    commit(context: CellCommitContext): CellMatrixElement | null;
    /** Commits a value and returns any format inferred by its owning strategy. */
    commitWithFormat(context: CellCommitContext): {
        cell: CellMatrixElement | null;
        format: CellFormat | null;
    };
}

/** Editor-local default alignment semantics for persisted cell types. */
declare class CellDefaultAlignmentRegistry {
    #private;
    static readonly symbol: unique symbol;
    /** Registers a type's default alignment and restores the previous value on disposal. */
    register(type: string, alignment: SheetHorizontalAlignment): () => void;
    /** Reads the registered default or leaves the cell's ordinary default in effect. */
    read(type: string): SheetHorizontalAlignment | null;
}

/** Context used by a cell type when a native clipboard cell is pasted elsewhere. */
interface CellClipboardDecodeContext {
    readonly rowDelta: number;
    readonly columnDelta: number;
}
/** JSON-safe representation owned by the cell type that produced it. */
interface CellClipboardCellPayload {
    readonly type: string;
    readonly data: unknown;
}
/** Clipboard behavior contributed by one persisted cell type. */
interface CellClipboardCodecDefinition {
    readonly cellType: string;
    encode(cell: CellMatrixElement): unknown;
    decode(data: unknown, context: CellClipboardDecodeContext): CellMatrixElement | null;
    toPlainText(cell: CellMatrixElement): string;
    rebase?(cell: CellMatrixElement, context: CellClipboardDecodeContext): CellMatrixElement;
    decodePlainText?(text: string): CellMatrixElement | null;
}
/** Editor-local registry for cell-type-owned clipboard behavior. */
declare class CellClipboardCodecRegistry {
    #private;
    static readonly symbol: unique symbol;
    register(codec: CellClipboardCodecDefinition): () => void;
    get(cellType: string): CellClipboardCodecDefinition | undefined;
    encode(cell: CellMatrixElement): CellClipboardCellPayload;
    decode(payload: CellClipboardCellPayload, context: CellClipboardDecodeContext): CellMatrixElement | null;
    toPlainText(cell: CellMatrixElement): string;
    decodePlainText(text: string): CellMatrixElement | null;
}

/** Type-owned format projection that never substitutes source values for target values. */
interface CellFormatTransferCodec {
    readonly cellType: string;
    capture(cell: CellMatrixElement): Readonly<Record<string, unknown>>;
    apply(cell: CellMatrixElement, format: Readonly<Record<string, unknown>>): CellMatrixElement;
    /** Applies text styles to content when the cell type owns a rich document. */
    applyTextStyle?(cell: CellMatrixElement, attrs: Readonly<Record<string, unknown>>): {
        readonly cell: CellMatrixElement;
        readonly style: Readonly<Record<string, unknown>>;
    } | undefined;
}

/** Editor-local cell-format codecs; unregistered types preserve their payload verbatim. */
declare class CellFormatTransferRegistry {
    #private;
    static readonly symbol: unique symbol;
    register(codec: CellFormatTransferCodec): () => void;
    capture(cell: CellMatrixElement | null): Readonly<Record<string, unknown>>;
    apply(cell: CellMatrixElement | null, format: Readonly<Record<string, unknown>>): CellMatrixElement | null;
    /** Lets a cell type handle a text-style command through its registered codec. */
    applyTextStyle(cell: CellMatrixElement, attrs: Readonly<Record<string, unknown>>): {
        readonly cell: CellMatrixElement;
        readonly style: Readonly<Record<string, unknown>>;
    } | undefined;
    destroy(): void;
}

/** Cell typography and wrapping. Font size is measured in logical pixels (96 per inch). */
interface SheetCellTextStyle {
    readonly fontFamily?: string;
    readonly fontSize?: number;
    readonly bold?: boolean;
    readonly italic?: boolean;
    readonly underline?: boolean;
    readonly strikethrough?: boolean;
    readonly color?: string;
    readonly wrap?: boolean;
    readonly indent?: number;
}
/** Queryable cell appearance, independent of nodes, coordinates, layout, and drawing APIs. */
interface SheetCellStyle {
    readonly textStyle?: SheetCellTextStyle | undefined;
    /** Optional cell background color, independent of drawing geometry. */
    readonly fill?: string | undefined;
    /** Optional foreground color of displayed cell text. */
    readonly textColor?: string | undefined;
    /** Optional semantic outline color. */
    readonly stroke?: string | undefined;
    /** Optional number or display format interpreted by cell-type providers. */
    readonly format?: unknown;
    /** Horizontal text alignment used by semantic display projections. */
    readonly horizontalAlign?: SheetHorizontalAlignment | undefined;
    /** Vertical text alignment used by semantic display projections. */
    readonly verticalAlign?: SheetVerticalAlignment | undefined;
}
/** Semantic style query shared by filters, automation, and views. */
interface SheetCellStyleReader {
    /** Reads the composed semantic style for one cell without exposing drawing types. */
    read(row: number, column: number): Readonly<SheetCellStyle>;
}
/** A feature-owned contribution with exclusive ownership of its base properties. */
interface SheetCellStyleSource {
    /** Stable identifier used for registration, priority ties and disposal. */
    readonly id: string;
    /** Semantic style properties this contribution is authorized to supply. */
    readonly properties: readonly (keyof SheetCellStyle)[];
    /** Reads the composed semantic style for one cell without exposing drawing types. */
    read(row: number, column: number): Readonly<SheetCellStyle>;
}
interface SheetCellStyleOverride extends SheetCellStyleSource {
    /** Deterministic rule priority; later matching priorities override earlier values. */
    readonly priority: number;
}
/** One conditional appearance produced by a feature's rule evaluation. */
interface SheetCellStyleMatch {
    /** Stable identifier used for registration, priority ties and disposal. */
    readonly id: string;
    /** Deterministic rule priority; later matching priorities override earlier values. */
    readonly priority: number;
    /** Semantic style properties this contribution is authorized to supply. */
    readonly properties: Readonly<SheetCellStyle>;
}
interface SheetCellStyleRuleSource {
    /** Stable identifier used for registration, priority ties and disposal. */
    readonly id: string;
    /** Semantic style properties this contribution is authorized to supply. */
    readonly properties: readonly (keyof SheetCellStyle)[];
    /** Reads the composed semantic style for one cell without exposing drawing types. */
    read(row: number, column: number): readonly SheetCellStyleMatch[];
}
/** Theme-independent defaults used by semantic style projections. */
interface SheetCellStyleDefaults {
    /** Reads the composed semantic style for one cell without exposing drawing types. */
    read(): Readonly<SheetCellStyle>;
}

/** Composes semantic cell appearance before consumers choose a presentation. */
declare class SheetCellStyleRegistry implements SheetCellStyleReader {
    #private;
    /** Dependency injection token for this editor-local implementation. */
    static readonly symbol: unique symbol;
    /** Registers an editor-local contribution and returns its owned disposer. */
    register(source: SheetCellStyleSource): () => void;
    /** Adds an ordered semantic style override without replacing its base owner. */
    registerOverride(source: SheetCellStyleOverride): () => void;
    /** Adds evaluated semantic style rules, ordered by priority and stable identity. */
    registerConditional(source: SheetCellStyleRuleSource): () => void;
    /** Reads the composed semantic style for one cell without exposing drawing types. */
    read(row: number, column: number): SheetCellStyle;
    /** Releases all contributions and derived caches owned by this registry. */
    destroy(): void;
}

declare const CellVisualIconShape: {
    readonly Up: "up";
    readonly Right: "right";
    readonly Down: "down";
    readonly Circle: "circle";
    readonly Diamond: "diamond";
    readonly Triangle: "triangle";
    readonly Flag: "flag";
    readonly Star: "star";
    readonly Bar: "bar";
    readonly Check: "check";
    readonly Cross: "cross";
};
type CellVisualIconShape = (typeof CellVisualIconShape)[keyof typeof CellVisualIconShape];

/** Listener invoked after a state object mutates. */
type Listener = () => void;
/** Minimal operation shape accepted by generic domain states. */
interface StateOperation {
    /** Path locating the operation target inside the state object. */
    p: (string | number)[];
}
/**
 * Observable base contract for domain state containers.
 *
 * State implementations expose cell-like reads, OT dispatch, and change
 * notifications while owning their concrete storage strategy.
 *
 * @template T - Value type stored by the state object.
 */
declare abstract class SearState<T> {
    /** Registered listeners notified after successful mutations. */
    protected listeners: Listener[];
    /**
     * Registers a listener for future state changes.
     * @param listener - Callback invoked after notifyListeners().
     */
    addListener(listener: Listener): void;
    /**
     * Removes a previously registered listener.
     * @param listener - Callback to detach from this state object.
     */
    removeListener(listener: Listener): void;
    /** Notifies all registered listeners that this state object changed. */
    protected notifyListeners(): void;
    /**
     * Reads one value from the state using a row/column style address.
     * @param row - Row or first path coordinate.
     * @param col - Column or second path coordinate.
     * @returns Stored value, null when no value is present.
     */
    abstract getItem(row: number | string, col: number | string): T | null;
    /**
     * Applies OT operations to this state object.
     * @param operations - Operations owned by the concrete state implementation.
     * @returns The current state instance for chaining.
     */
    abstract dispatch(operations: StateOperation[]): this;
    /** Stable state name used when registering state in plugin/core maps. */
    abstract name: string;
}

/** One successful state publication, optionally accompanied by composition-owned effects. */
interface StateKernelCommit<Owner, Transaction, Effect = never> {
    /** Monotonically increasing revision of successfully published state. */
    readonly revision: number;
    readonly changes: ReadonlyMap<Owner, readonly Transaction[]>;
    readonly effect: Effect | undefined;
}

/** State ownership and reduction without any scene, input, or drawing contract. */
declare abstract class StatePlugin<State, Transaction> {
    #private;
    /** Adopts initial state; the composition root subsequently installs its write boundary. */
    constructor(state: State);
    /** Reads this owner's currently committed value. */
    getState(): State;
    /** Reserves state replacement for successful kernel publication. */
    enforceStateWriteBoundary(commitToken: object): void;
    /** Reports whether a kernel has adopted this owner. */
    hasStateWriteBoundary(): boolean;
    /** Publishes a prepared state using the composition root's exclusive token. */
    setState(state: State, commitToken?: object): void;
    /** Reduces a detached prospective state; null means this transaction did not change it. */
    abstract apply(state: State, transaction: Transaction): State | null;
}

/** Named owner identity; registry membership uses object identity, not just the label. */
type StateOwnerKey = OwnerKey;

/** Selector used to publish one registered state field into a named data view. */
type DataEngineViewFieldSelector<StateType = unknown> = {
    /** Reads a field from the current plugin-owned state. */
    select(state: StateType): unknown;
}['select'];
/** Field metadata associated with one DataEngine state registration. */
interface DataEngineViewFieldRegistration<StateType = unknown> {
    /** Named read model that receives the selected field. */
    readonly viewKey: string;
    /** Field name written into the named view. */
    readonly fieldKey: string;
    /** Reads the field value from the current owner state. */
    readonly select: DataEngineViewFieldSelector<StateType>;
    /** When false, missing owner state or void field values do not make the containing view unavailable. */
    readonly required?: boolean;
}
/** Metadata associated with one DataEngine state registration. */
interface DataEngineRegistrationOptions<StateType = unknown> {
    /** Field selectors contributed by the registered state to named data views. */
    readonly dataView?: ReadonlyArray<DataEngineViewFieldRegistration<StateType>>;
}
/**
 * Base registry for plugin-owned data engines.
 *
 * Concrete engines can register custom data types by plugin key while exposing
 * their own initialization and read APIs.
 */
declare abstract class DataEngine {
    #private;
    /** DI token for resolving the abstract data engine singleton. */
    static readonly symbol: unique symbol;
    /** Initializes engine-owned registries or projections. */
    abstract initialize(): void;
    /** Restricts registered state and view changes to the owning runtime after setup. */
    enforceWriteBoundary(token: object): void;
    /**
     * Registers a plugin-owned data value.
     * @param key - Plugin key owning the data.
     * @param value - Data value to store.
     */
    registerDataType<StateType = unknown>(key: StateOwnerKey, value: StateType, options?: DataEngineRegistrationOptions<StateType>, token?: object): void;
    /**
     * Replaces a plugin-owned data value.
     * @param key - Plugin key owning the data.
     * @param value - New data value.
     */
    replaceDataType(key: StateOwnerKey, value: unknown, token?: object): void;
    /**
     * Reports whether a plugin state has been registered with this engine.
     * @param key - Plugin key to inspect.
     * @returns True when the key owns a DataEngine-visible state value.
     */
    hasDataType(key: StateOwnerKey): boolean;
    /**
     * Retrieves a plugin-owned data value.
     * @param key - Plugin key to read.
     * @returns Registered value, or void 0 when absent.
     */
    getDataType<T = unknown>(key: StateOwnerKey): T | undefined;
    /**
     * Reads registration metadata for a plugin-owned data value.
     * @param key - Plugin key to inspect.
     * @returns Registration metadata, or void 0 when the key is not registered.
     */
    getDataTypeOptions(key: StateOwnerKey): DataEngineRegistrationOptions | undefined;
    /**
     * Resolves a transport-safe plugin-key string to the registered key object.
     *
     * StateOwnerKey construction intentionally creates a unique identity, so remote
     * transports must resolve the received string back to this registry's
     * existing key before creating a transaction for PluginManager.
     * @param key - Stable key string carried by a transport message.
     * @returns Registered StateOwnerKey, or void 0 when no state owner has that key.
     */
    getRegisteredDataTypeKey(key: string): StateOwnerKey | undefined;
    /**
     * Registers one field selector for a named data view.
     * @param ownerKey - Plugin key whose current state feeds the selector.
     * @param field - Named view field selector.
     * @throws DataViewFieldDuplicateError when another owner already registered the same field in the same view.
     */
    registerDataViewField<StateType = unknown>(ownerKey: StateOwnerKey, field: DataEngineViewFieldRegistration<StateType>, token?: object): void;
    /**
     * Reads one field from a named data view without materializing the whole view.
     * @param viewKey - Named data view containing the field.
     * @param fieldKey - Field to read.
     * @returns Field value, or void 0 when the field is unregistered or unavailable.
     */
    readDataViewField<FieldType = unknown>(viewKey: string, fieldKey: string): FieldType | undefined;
    /**
     * Lists fields registered for one named data view.
     * @param viewKey - Named data view to inspect.
     * @returns Field names in registration order.
     */
    getDataViewFieldKeys(viewKey: string): string[];
}

/** Address of a value inside an OT-managed tree, list, or matrix-like structure. */
type OTOperationPath = (string | number)[];
/** Minimal operation contract shared by every domain OT implementation. */
interface OTOperation {
    /** Path locating the operation target inside the snapshot. */
    p: OTOperationPath;
}
/** Tie-break direction used when two concurrent operations target the same position. */
declare enum OTTransformPriority {
    LEFT = "left",
    RIGHT = "right"
}

/** Compact command keys persisted in matrix OT payloads. */
declare enum MatrixOTActionName {
    RowInsert = "ri",
    RowDelete = "rd",
    RowMove = "rm",
    ColInsert = "ci",
    ColDelete = "cd",
    ColMove = "cm",
    UpdateCell = "uc",
    ResizeRow = "rr",
    ResizeCol = "rc"
}

/** Numeric path used by matrix operations; row and column positions are encoded by index. */
type MatrixOTOperationPath = number[];

/** Deletes one column and carries the deleted column payload for inversion. */
interface DeleteColOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.ColDelete]: (T | null)[];
}

/** Deletes one row and carries the deleted row payload for inversion. */
interface DeleteRowOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.RowDelete]: (T | null)[];
}

/** Inserts one column at the target column index. */
interface InsertColOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.ColInsert]: (T | null)[];
}

/** Inserts one row at the target row index. */
interface InsertRowOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.RowInsert]: (T | null)[];
}

/** Exchanges the column at the path index with the column index encoded by cm. */
interface MoveColOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.ColMove]: MatrixOTOperationPath;
}

/** Exchanges the row at the path index with the row index encoded by rm. */
interface MoveRowOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.RowMove]: MatrixOTOperationPath;
}

/** Updates one column dimension in a dimension matrix. */
interface ResizeColOTOperation extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.ResizeCol]: {
        value: number | null;
        prev: number | null;
    };
}

/** Updates one row dimension in a dimension matrix. */
interface ResizeRowOTOperation extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.ResizeRow]: {
        value: number | null;
        prev: number | null;
    };
}

/** Distinguishes ordinary replacement from relocation that preserves independently owned cell state. */
declare const MatrixCellUpdateIntent: {
    readonly Relocation: "relocation";
};
type MatrixCellUpdateIntent = (typeof MatrixCellUpdateIntent)[keyof typeof MatrixCellUpdateIntent];

/** Updates a single cell and carries both forward and previous values. */
interface UpdateCellOTOperation<T> extends OTOperation {
    p: MatrixOTOperationPath;
    [MatrixOTActionName.UpdateCell]: {
        value: T | null;
        prev: T | null;
        intent?: MatrixCellUpdateIntent;
    };
}

/** Every operation understood by MatrixOT and matrix-backed sheet state. */
type MatrixOTOperation<T> = InsertRowOTOperation<T> | DeleteRowOTOperation<T> | UpdateCellOTOperation<T> | MoveRowOTOperation<T> | InsertColOTOperation<T> | DeleteColOTOperation<T> | MoveColOTOperation<T> | ResizeRowOTOperation | ResizeColOTOperation;

/**
 * A tuple representing a two-dimensional point in grid coordinates.
 *
 * The first item is the row index and the second item is the column index.
 */
type Point = [number, number];
/**
 * Describes a rectangle in sheet coordinates.
 *
 * The rectangle is stored as two corner points: the top-left point followed by
 * the bottom-right point. The class provides helpers for iteration, structural
 * updates after row or column mutations, and serialization.
 */
declare class Rect {
    #private;
    /**
     * Returns the shared empty rectangle sentinel.
     */
    static get Empty(): [Point, Point];
    /**
     * Creates a rectangle from two corner points.
     *
     * @param rect The rectangle bounds as `[[startRow, startCol], [endRow, endCol]]`.
     */
    constructor(rect?: [Point, Point]);
    /**
     * Returns the current rectangle representation.
     */
    get shape(): [Point, Point];
    /**
     * Returns one of the stored corner points.
     *
     * @param index `0` for the start point, `1` for the end point.
     */
    getPoint(index: 0 | 1): Point;
    /** Creates an independent copy of this value and its mutable data. */
    clone(): Rect;
    /** Prevents changes through methods or coordinates retained from a committed state. */
    lockMutations(): void;
    /**
     * Iterates through every cell coordinate covered by the rectangle.
     *
     * @param callbackfn Called once for each `(rowIndex, colIndex)` pair.
     */
    forEach(callbackfn: (rowIndex: number, colIndex: number) => void): void;
    /**
     * Expands or shifts the rectangle after a row insertion.
     *
     * If the insertion happens before the rectangle, both bounds move down.
     * If it happens inside the rectangle, only the ending bound expands.
     *
     * @param rowIndex The inserted row index.
     */
    addRow(rowIndex: number): this;
    /**
     * Shrinks or shifts the rectangle after a row removal.
     *
     * If the removed row is before the rectangle, both bounds move up.
     * If it is inside the rectangle, only the ending bound contracts.
     *
     * @param rowIndex The removed row index.
     */
    removeRow(rowIndex: number): this;
    /**
     * Expands or shifts the rectangle after a column insertion.
     *
     * @param colIndex The inserted column index.
     */
    addCol(colIndex: number): this;
    /**
     * Shrinks or shifts the rectangle after a column removal.
     *
     * @param colIndex The removed column index.
     */
    removeCol(colIndex: number): this;
    /**
     * Replaces the rectangle with a new set of bounds.
     *
     * @param rect The new rectangle coordinates.
     */
    update(rect: [Point, Point]): Rect;
    /**
     * Serializes the rectangle to a plain object.
     */
    toJSON(): {
        rect: [Point, Point];
    };
    /**
     * Checks whether `rectA` fully contains `rectB`.
     *
     * @param rectA The outer candidate rectangle.
     * @param rectB The inner candidate rectangle.
     */
    static contains(rectA: Rect, rectB: Rect): boolean;
    /**
     * Computes the smallest rectangle that encloses all provided rectangles.
     *
     * @param rects The rectangles to merge into a bounding box.
     */
    static findBoundingRectangle(rects: Rect[]): Rect;
}

/**
 * Plain-object shape of a rectangle in pixel or layout coordinates.
 */
interface PositionRectProps {
    x: number;
    y: number;
    width: number;
    height: number;
}
/**
 * Represents a rectangle in absolute position space.
 *
 * Unlike `Rect`, which models a grid range, this class stores an origin and a
 * size. It is typically used for layout calculations, collision checks, and
 * hit-testing in rendered space.
 *
 * @typeParam T Optional key type associated with the rectangle.
 */
declare class PositionRect<T = `#${string}`> {
    /** The rectangle width measured from `x`. */
    readonly width: number;
    /** The rectangle height measured from `y`. */
    readonly height: number;
    /** Horizontal origin of the rectangle. */
    x: number;
    /** Vertical origin of the rectangle. */
    y: number;
    /** Optional external identifier associated with this rectangle. */
    key: T | undefined;
    /**
     * Creates the smallest rectangle that covers both inputs.
     *
     * @param rect1 The first rectangle.
     * @param rect2 The second rectangle.
     */
    static merge<U>(rect1: PositionRect<U>, rect2: PositionRect<U>): PositionRect<U>;
    /**
     * Creates a positioned rectangle from its origin and size.
     *
     * @param x Horizontal origin.
     * @param y Vertical origin.
     * @param width Rectangle width.
     * @param height Rectangle height.
     */
    constructor(x: number, y: number, width: number, height: number);
    /**
     * Returns the rectangle origin as `[x, y]`.
     */
    getPosition(): [number, number];
    /**
     * Returns the rectangle size as `[width, height]`.
     */
    getSize(): [number, number];
    /**
     * Moves the rectangle without changing its size.
     *
     * @param newX New horizontal origin.
     * @param newY New vertical origin.
     */
    updatePosition(newX: number, newY: number): void;
    /**
     * Returns rectangle bounds as `[left, right, top, bottom]`.
     */
    getBounds(): [number, number, number, number];
    /**
     * Checks whether a point lies inside the rectangle, including its edges.
     *
     * @param x Horizontal coordinate to test.
     * @param y Vertical coordinate to test.
     */
    inRect(x: number, y: number): boolean;
    /**
     * Returns `true` when the two rectangles overlap with a non-zero area.
     *
     * Edge-touching rectangles are treated as non-intersecting.
     *
     * @param positionRect1 The first rectangle.
     * @param positionRect2 The second rectangle.
     */
    static intersection<U>(positionRect1: PositionRect<U>, positionRect2: PositionRect<U>): boolean;
    /**
     * Checks whether the first rectangle extends further than the second on at
     * least one major axis.
     *
     * This helper is useful when choosing a dominant rectangle during merge or
     * overlap resolution logic.
     *
     * @param positionRect1 The first rectangle.
     * @param positionRect2 The second rectangle.
     */
    static hasDominantAxisSpan<U>(positionRect1: PositionRect<U>, positionRect2: PositionRect<U>): boolean;
    /**
     * Serializes the rectangle and its optional key to a plain object.
     */
    toJSON(): {
        x: number;
        y: number;
        width: number;
        height: number;
        key: T | undefined;
    };
}

/** Compact command keys persisted in rectangle OT payloads. */
declare enum RectOTActionName {
    UpdateRect = "ur"
}
/** Replaces a rectangle's two corner points. */
interface UpdateRectOTOperation extends OTOperation {
    /** Target rectangle path or matrix coordinate path. */
    p: MatrixOTOperationPath;
    /** New rectangle range as [startPoint, endPoint]. */
    [RectOTActionName.UpdateRect]: [Point, Point];
}

/** Compact operation keys persisted in rich-document OT payloads. */
declare enum RichDocOTActionName {
    NodeInsert = "ni",
    NodeDelete = "nd",
    NodeMove = "nm",
    StringInsert = "si",
    StringDelete = "sd",
    UpdateAttrs = "ua"
}
/** Path into a rich-document tree; numeric segments address content arrays and string segments address attrs. */
type RichDocOTOperationPath = OTOperationPath;
/** Inserts a node into a parent content array. */
interface InsertNodeOTOperation extends OTOperation {
    /** Target insertion path. */
    p: RichDocOTOperationPath;
    /** Node payload inserted at the target path. */
    [RichDocOTActionName.NodeInsert]: NodeSchema;
}
/** Deletes a node and carries the removed payload for inversion. */
interface DeleteNodeOTOperation extends OTOperation {
    /** Target node path. */
    p: RichDocOTOperationPath;
    /** Deleted node payload. */
    [RichDocOTActionName.NodeDelete]: NodeSchema;
}
/** Replaces one node in a content array while retaining both sides for OT inversion. */
interface ReplaceNodeOTOperation extends OTOperation {
    /** Target node path. */
    p: RichDocOTOperationPath;
    /** Node payload removed from the target path. */
    [RichDocOTActionName.NodeDelete]: NodeSchema;
    /** Node payload inserted at the target path. */
    [RichDocOTActionName.NodeInsert]: NodeSchema;
}
/** Moves a node within its parent content array. */
interface MoveNodeOTOperation extends OTOperation {
    /** Source node path. */
    p: RichDocOTOperationPath;
    /** Destination sibling index. */
    [RichDocOTActionName.NodeMove]: [number];
}
/** Inserts text into a leaf text node. */
interface InsertStringOTOperation extends OTOperation {
    /** Path ending in the string offset. */
    p: RichDocOTOperationPath;
    /** String inserted at the offset. */
    [RichDocOTActionName.StringInsert]: string;
}
/** Deletes text from a leaf text node and carries the removed string. */
interface DeleteStringOTOperation extends OTOperation {
    /** Path ending in the string offset. */
    p: RichDocOTOperationPath;
    /** Deleted string payload. */
    [RichDocOTActionName.StringDelete]: string;
}
/** Updates one node attribute and carries both previous and next values. */
interface UpdateAttrsOTOperation extends OTOperation {
    /** Path ending in the attribute key. */
    p: RichDocOTOperationPath;
    /** New attribute value and previous attribute value. */
    [RichDocOTActionName.UpdateAttrs]: {
        value: unknown;
        prev: unknown;
    };
}
/** Every operation understood by RichDocOT. */
type RichDocOTOperation = InsertNodeOTOperation | DeleteNodeOTOperation | ReplaceNodeOTOperation | MoveNodeOTOperation | InsertStringOTOperation | DeleteStringOTOperation | UpdateAttrsOTOperation;

/** JSON-compatible values accepted by collaboration transports. */
type OTEncodedValue = null | boolean | number | string | readonly OTEncodedValue[] | {
    readonly [key: string]: OTEncodedValue;
};
/** Stable, versioned operation family shared by history and collaboration. */
interface TransactionOTDefinition<OperationType extends OTOperation = OTOperation> {
    readonly id: string;
    readonly version: number;
    isOperation(operation: OTOperation): operation is OperationType;
    encode(operations: readonly OperationType[]): OTEncodedValue;
    decode(payload: unknown): OperationType[];
    invert?(operations: readonly OperationType[]): OperationType[];
}
/** Pair transformation result preserving both concurrent branches. */
interface OTTransformPair<Left extends OTOperation = OTOperation, Right extends OTOperation = OTOperation> {
    readonly left: Left[];
    readonly right: Right[];
}
/** Domain-specific transformation relation between two operation families. */
interface OTTransformRelation<Left extends OTOperation = OTOperation, Right extends OTOperation = OTOperation> {
    readonly left: TransactionOTDefinition<Left>;
    readonly right: TransactionOTDefinition<Right>;
    transformPair(left: readonly Left[], right: readonly Right[], priority: OTTransformPriority): OTTransformPair<Left, Right>;
}

/**
 * Operational-transformation primitives for matrices, rectangles, and rich documents.
 *
 * @packageDocumentation
 */

/** Built-in operation union. Third-party callers use OTOperation as their open base contract. */
type Operation = MatrixOTOperation<unknown> | UpdateRectOTOperation | RichDocOTOperation;

/**
 * SparseMatrix - Abstract Base Class for Sparse Matrix Data Structures
 *
 * An abstract class that defines the interface and common functionality for sparse matrix implementations.
 * A sparse matrix is a matrix where most elements are zero/empty, and only non-zero elements are stored,
 * resulting in significant memory savings for sparse data.
 *
 * Core Responsibilities:
 * - Define the interface for matrix operations (getItem, forEach, etc.)
 * - Manage matrix dimensions (rows and columns)
 * - Provide change notification through SearState
 * - Track and dispatch operational transformation operations
 *
 * Key Concepts:
 * - The matrix is 2-dimensional (ndim = 2)
 * - Elements can be retrieved, set, and removed
 * - Element access returns null for missing values or the default value if set
 * - Matrices are observable (changes trigger notifications)
 *
 * Concrete implementations (e.g., CSRMatrix) should override abstract methods
 * and optimize storage for their specific sparse structure.
 *
 * @template T - The type of elements stored in the matrix (e.g., number, string, object)
 * @extends SearState<T> - Provides observable state management and change notifications
 *
 * @example
 * // Direct instantiation is not possible since this is abstract
 * // Use CSRMatrix or another concrete implementation:
 * const matrix = new CSRMatrix<number>({}, [10, 10]);
 */
declare abstract class SparseMatrix<T> extends SearState<T> {
    /**
     * Identifier for this matrix instance.
     * Default value is 'SparseMatrix', but implementations should override this.
     * Used for state management and debugging.
     */
    readonly name: string;
    /**
     * Number of dimensions in the matrix.
     * For a standard sparse matrix, this is always 2 (rows and columns).
     * Kept as a property for potential future extensions (e.g., 3D arrays).
     */
    readonly ndim: number;
    /**
     * Default value returned for unset/missing elements.
     * If not set (undefined), null is returned for missing elements.
     * Allows treating sparse matrices with a consistent fallback value.
     */
    protected defaultValue: T | undefined;
    /**
     * Number of rows in the matrix.
     * Must be non-negative and updated when rows are added or removed.
     */
    protected numRows: number;
    /**
     * Number of columns in the matrix.
     * Must be non-negative and updated when columns are added or removed.
     */
    protected numCols: number;
    /**
     * Initializes a new instance of the SparseMatrix class.
     *
     * @param {number} numRows - The initial number of rows (defaults to 0)
     * @param {number} numCols - The initial number of columns (defaults to 0)
     *
     * @example
     * // Create a 5x10 matrix
     * const matrix = new CSRMatrix(5, 10);
     */
    constructor(numRows?: number, numCols?: number);
    /**
     * Gets the shape (dimensions) of the matrix as a tuple [rows, columns].
     *
     * @returns {[number, number]} A tuple containing [numRows, numCols]
     *
     * @example
     * const [rows, cols] = matrix.shape;
     * console.log(`Matrix is ${rows}x${cols}`);
     */
    get shape(): number[];
    /**
     * Validates that the given row and column indices are within matrix bounds.
     *
     * Throws an error if either index is negative or >= its corresponding dimension.
     * This is a defensive programming practice used throughout the matrix operations.
     *
     * @param {number} row - The row index to validate
     * @param {number} col - The column index to validate
     * @throws {Error} Throws 'Index out of bounds' if validation fails
     *
     * @protected
     */
    protected isOutOfBounds(row: number, col: number): void;
    /**
     * Validates that the given row and column indices are valid (non-negative).
     *
     * Allows indices beyond current bounds (useful for expanding the matrix on insertion).
     * Only checks that indices are not negative.
     *
     * @param {number} row - The row index to validate
     * @param {number} col - The column index to validate
     * @throws {Error} Throws if row or column is negative
     *
     * @protected
     */
    protected isVaildPosition(row: number, col: number): void;
    /**
     * Sets the default value that will be returned for missing/unset elements.
     *
     * By default, getItem returns null for missing values. If a default value is set,
     * missing values will return this default instead of null.
     *
     * @param {T} value - The default value to return for missing elements
     *
     * @example
     * matrix.setDefaultValue(0); // Return 0 for missing cells
     * const value = matrix.getItem(5, 5); // Returns 0 if not set
     */
    setDefaultValue(value: T): void;
    /** Stateful implementations override this when committed instances reject writes. */
    protected assertMutable(): void;
    /** Returns the configured fallback used for absent sparse entries, if one exists. */
    getDefaultValue(): T | undefined;
    /**
     * Iterates over every element in the matrix and applies a callback function.
     *
     * This method iterates through all rows and columns, calling the callback for each position.
     * For a sparse matrix, this might iterate many times over empty/null values.
     * Consider using specialized iterators for better performance on large sparse matrices.
     *
     * @param {(value: T | null, row: number, col: number) => void} callback - The function to execute for each element
     *                                                                          - value: The element at [row, col]
     *                                                                          - row: The row index
     *                                                                          - col: The column index
     *
     * Time Complexity: O(rows * cols)
     *
     * @example
     * let sum = 0;
     * matrix.forEach((value, row, col) => {
     *   if (value !== null) sum += value;
     * });
     */
    forEach(callback: (value: T | null, row: number, col: number) => void): void;
    /**
     * Iterates only values physically stored by the sparse matrix.
     *
     * Unlike {@link forEach}, this must not visit implicit empty cells or a
     * configured default value. Sparse implementations should override it so
     * startup indexes can be built without probing every column, rather than
     * O(rows × columns).
     */
    forEachStored(callback: (value: T, row: number, col: number) => void): void;
    /** Iterates stored values in one row. Sparse implementations should override this. */
    forEachStoredInRow(row: number, callback: (value: T, col: number) => void): void;
    /**
     * Applies a set of operational transformation (OT) operations to the matrix.
     *
     * This is used for collaborative editing or undo/redo mechanisms.
     * The base implementation does nothing; subclasses should override to handle operations.
     *
     * @param {OTOperation[]} operations - Array of OT operations to apply
     * @returns {this} The matrix instance for method chaining
     *
     * @example
     * const ops = [{ cmd: 'insert_row', ... }];
     * matrix.dispatch(ops);
     */
    dispatch(operations: OTOperation[]): this;
    /**
     * Converts the sparse matrix to a dense 2D array representation.
     *
     * The resulting array includes all elements (including null/empty values).
     * This is useful for serialization, debugging, or interfacing with code that expects dense arrays.
     *
     * Warning: For very large matrices with few non-zero elements, this can consume significant memory.
     *
     * @abstract - Must be implemented by subclasses
     * @returns {T[][]} A 2D array representation of the matrix
     *
     * Time Complexity: O(rows * cols) - must create all elements
     */
    abstract toArray(): T[][];
    /**
     * Retrieves a specific element from the matrix at the given position.
     *
     * Abstract method - must be implemented by subclasses.
     * Should return null or the default value if no element is stored at that position.
     *
     * @abstract
     * @param {number} row - The row index
     * @param {number} col - The column index
     * @returns {(T | null)} The element at the specified position
     *
     * @throws {Error} If indices are out of bounds (implementation-dependent)
     */
    getItem(row: number, col: number): T | null;
    /**
     * Retrieves a specific row from the matrix.
     *
     * Abstract method - must be implemented by subclasses for efficiency.
     * A naive implementation would use getItem for each column, but sparse implementations
     * can optimize this significantly.
     *
     * @abstract
     * @param {number} rowIndex - The index of the row to retrieve
     * @returns {T[]} The row as an array
     * @throws {Error} Unless a subclass provides row lookup.
     */
    getRow(rowIndex: number): void;
    /**
     * Retrieves a specific column from the matrix.
     *
     * Abstract method - must be implemented by subclasses for efficiency.
     * Similar to getRow but returns a single column instead.
     *
     * @abstract
     * @param {number} colIndex - The index of the column to retrieve
     * @returns {T[]} The column as an array
     * @throws {Error} Unless a subclass provides column lookup.
     */
    getCol(colIndex: number): void;
    /**
     * Computes the dot product with another sparse matrix.
     *
     * The dot product (scalar product) of two matrices is a standard linear algebra operation.
     * For efficiency, implementations should take advantage of the sparse structure.
     *
     * @abstract
     * @template U - The type of elements in the other matrix
     * @param {SparseMatrix<U>} other - The other matrix to compute the dot product with
     * @returns {SparseMatrix<U>} The resulting matrix from the dot product
     * @throws {Error} Unless a subclass provides dot-product semantics.
     */
    dot<U>(other: SparseMatrix<U>): void;
    /**
     * Multiplies this matrix with another sparse matrix (matrix multiplication).
     *
     * Standard matrix multiplication: result[i][j] = sum(this[i][k] * other[k][j])
     * For efficiency, implementations should take advantage of the sparse structure.
     *
     * @abstract
     * @template U - The type of elements in the other matrix
     * @param {SparseMatrix<U>} other - The matrix to multiply with
     * @returns {SparseMatrix<U>} The resulting matrix from the multiplication
     * @throws {Error} Unless a subclass provides multiplication semantics.
     */
    multiply<U>(other: SparseMatrix<U>): void;
    /**
     * Transposes the matrix (swaps rows and columns).
     *
     * The transpose operation creates a new matrix where rows become columns and vice versa.
     * Sparse structure should be preserved in the result.
     *
     * @abstract
     * @returns {SparseMatrix<T>} The transposed matrix
     * @throws {Error} Unless a subclass provides transpose semantics.
     */
    transpose(): void;
    /**
     * Sums the elements of the matrix along the specified axis.
     *
     * @abstract
     * @param {null | 0 | 1} axis - The axis to sum along:
     *                              - null: Sum all elements (single value)
     *                              - 0: Sum along rows (column sums, returns row vector)
     *                              - 1: Sum along columns (row sums, returns column vector)
     * @returns {T} The sum result (varies based on axis parameter)
     * @throws {Error} Unless a subclass provides summation semantics.
     */
    sum(axis: null | 0 | 1): void;
    /**
     * Gets the number of non-zero elements in the matrix.
     *
     * For sparse matrices, this is significantly more efficient than counting all elements.
     * Useful for analyzing matrix sparsity and choosing appropriate algorithms.
     *
     * @abstract
     * @returns {number} The count of non-zero elements
     * @throws {Error} Unless a subclass provides sparse non-zero counting.
     *
     * @example
     * const nonZeroCount = matrix.nnz;
     * const sparsity = 1 - (nonZeroCount / (matrix.shape[0] * matrix.shape[1]));
     */
    get nnz(): void;
}

/**
 * Sparse two-dimensional storage for Sheet values.
 *
 * A row pointer identifies each row's stored entries, so empty cells do not
 * occupy a value slot. `getItem` returns the configured default or `null` for
 * an absent entry. Use `forEachStored` when a reader needs only populated
 * cells rather than visiting every coordinate in a large Sheet.
 *
 * Committed matrices can be locked against direct writes. Transaction staging
 * works on a separate mutable copy and replaces the committed value afterward.
 * @template T - The type of elements stored in the matrix.
 * @extends SparseMatrix<T>
 */
declare class CSRMatrix<T> extends SparseMatrix<T> {
    /** The name of the matrix state. */
    name: string;
    /** The non-zero data elements of the matrix. */
    protected data: T[];
    /** The offsets to the start of each matrix row in the stored value array. */
    protected indices: number[];
    /** The column coordinates of the stored values. */
    protected indptr: number[];
    /** Prevents writes to a committed matrix while leaving clones mutable for transaction staging. */
    lockMutations(): void;
    protected assertMutable(): void;
    /**
     * Constructs a CSRMatrix instance.
     * @param {Object} data - The data for the matrix.
     * @param {T[]} data.data - The non-zero data elements.
     * @param {number[]} data.indices - The offsets to the start of each matrix row.
     * @param {number[]} data.indptr - The column coordinates of the stored values.
     * @param {[number, number]} shape - The shape of the matrix as [numRows, numCols].
     */
    constructor(data?: CSRMatrixData<T>, shape?: [number, number]);
    /** Builds an independent matrix in row order, applying each subclass's ordinary value validation. */
    static fromRowEntries<M extends CSRMatrix<unknown>>(this: new (data: undefined, shape: [number, number]) => M, shape: [number, number], entries: Iterable<readonly [number, number, Parameters<M['addItem']>[2]]>): M;
    /** Returns detached CSR storage without expanding the matrix to dense values. */
    toCSRData(): CSRMatrixData<T>;
    /** Creates an independent copy of this value and its mutable data. */
    clone(): this;
    /** Copies visible sparse state without invoking subclass constructors or clone hooks. */
    cloneForStaging(cloneValue?: <Value>(value: Value) => Value): this;
    /** Copies a matrix for immediate commit, retaining shared styles and reusing validated immutable cells. */
    cloneForCommit(cloneValue: <V>(value: V) => V): this;
    /** Detaches subclass-private slots while sharing already frozen sparse storage. */
    cloneCommittedView(detachExtra?: (value: unknown) => unknown): this;
    /** Copies stored values for a detached snapshot without probing empty cells. */
    cloneDetached(cloneValue: (value: T) => T): this;
    /**
     * Converts a dense array to a CSRMatrix.
     * @param {(T | null)[][]} denseArray - The dense array to convert.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     */
    fromDense(denseArray: (T | null)[][]): this;
    /**
     * Retrieves an item from the matrix at the specified row and column.
     * @param {number} row - The row index.
     * @param {number} col - The column index.
     * @returns {(T | null)} The item at the specified position or null if not present.
     */
    getItem(row: number, col: number): T | null;
    /**
     * Visits the entries encoded in CSR storage without probing empty cells.
     *
     * This is the appropriate traversal for startup indexes and import-time
     * processors. Its complexity is O(rows + number of stored entries), instead
     * of O(rows × columns).
     */
    forEachStored(callback: (value: T, row: number, col: number) => void): void;
    /** Reads stored values in one column as a dense snapshot with null gaps. */
    readStoredColumn(columnIndex: number): (T | null)[];
    /** Visits the CSR segment for one row in O(stored entries in that row). */
    forEachStoredInRow(row: number, callback: (value: T, col: number) => void): void;
    /** Visits stored entries in an inclusive rectangle, skipping empty CSR rows and out-of-range columns. */
    forEachStoredInRange(startRow: number, startColumn: number, endRow: number, endColumn: number, callback: (value: T, row: number, column: number) => void): void;
    /** Tests stored entries in row-major order and stops at the first matching entry. */
    someStoredInRange(startRow: number, startColumn: number, endRow: number, endColumn: number, predicate: (value: T, row: number, column: number) => boolean): boolean;
    /** Merges a row-ordered fill or its reverse undo with sparse storage in one pass. */
    tryApplyCellUpdates(updates: readonly UpdateCellOTOperation<T>[]): boolean;
    /**
     * Adds an item to the matrix at the specified row and column.
     * @param {number} row - The row index.
     * @param {number} col - The column index.
     * @param {T} value - The value to add.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     */
    addItem(row: number, col: number, value: T): this;
    /**
     * Removes an item from the matrix at the specified row and column.
     * @param {number} row - The row index.
     * @param {number} col - The column index.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     */
    removeItem(row: number, col: number): this | undefined;
    /**
     * Adds a row to the matrix at the specified index.
     * @param {number} targetIndex - The index at which to add the row.
     * @param {(T | null)[]} row - The row to add.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     * @throws Will throw an error if the length of the row does not match the number of columns.
     */
    addRow(targetIndex: number, row: (T | null)[]): this;
    /**
     * Deletes rows from the matrix starting at the specified index.
     * @param {number} targetIndex - The index at which to start deleting rows.
     * @param {number} numDeleteRows - The number of rows to delete.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     * @throws Will throw an error if the number of rows to delete is out of bounds.
     */
    deleteRows(targetIndex: number, numDeleteRows?: number): this;
    /**
     * Swaps two rows in the matrix.
     * @param {number} targetIndex - The index of the target row.
     * @param {number} sourceIndex - The index of the source row.
     * @returns {CSRMatrix<T>} The current instance for chaining.
     */
    swapRow(targetIndex: number, sourceIndex: number): this;
    /**
     * Adds a new column to the matrix at the specified index.
     *
     * @param {number} targetIndex - The index where the new column should be inserted.
     * @param {(T | null)[]} col - An array representing the column to be added. The length of this array must match the number of rows in the matrix.
     * @returns {this} The updated matrix instance.
     * @throws {Error} If the length of the column does not match the number of rows in the matrix.
     */
    addColumn(targetIndex: number, col: (T | null)[]): this;
    /**
     * Deletes one or more columns from the matrix starting at the specified index.
     *
     * @param {number} targetIndex - The index of the first column to be deleted.
     * @param {number} [numDeleteColumns=1] - The number of columns to delete. Defaults to 1.
     * @returns {this} The updated matrix instance.
     * @throws {Error} If the range of columns to be deleted exceeds the current number of columns.
     */
    deleteColumns(targetIndex: number, numDeleteColumns?: number): this;
    /**
     * Swaps two columns in the matrix at the specified indices.
     *
     * @param {number} targetIndex - The index of the first column to be swapped.
     * @param {number} sourceIndex - The index of the second column to be swapped.
     * @returns {this} The updated matrix instance.
     */
    swapColumn(targetIndex: number, sourceIndex: number): this;
    /**
     * Converts the matrix to a 2D array representation.
     *
     * @returns {T[][]} A 2D array representing the matrix, with each element initialized to `null` if not set.
     */
    toArray(): T[][];
    /**
     * Applies a set of matrix operations to the current matrix.
     *
     * @param {MatrixOTOperation<T>[]} operations - An array of operations to be applied to the matrix.
     * @returns {this} The updated matrix instance.
     */
    dispatch(operations: MatrixOTOperation<T>[]): this;
}

/**
 * DimensionsCSRMatrix - Dimension-Aware Sparse Matrix Implementation
 *
 * Extends CSRMatrix to add dimension tracking capabilities, specifically designed for handling
 * row and column sizing information (e.g., row heights and column widths in a spreadsheet).
 *
 * Key Features:
 * - Caches cumulative dimension values for efficient lookups
 * - Provides boundary calculations based on dimension coordinates
 * - Binary search for efficient index-to-dimension and dimension-to-index conversions
 * - Automatic cache invalidation on matrix modifications
 *
 * Use Cases:
 * - Tracking row heights in a spreadsheet
 * - Tracking column widths in a spreadsheet
 * - Managing element sizes in responsive layouts
 * - Dimension-based collision detection in rendering engines
 *
 * @extends CSRMatrix<number> - Works specifically with numeric dimensions
 *
 * @example
 * // Create a matrix to track row heights
 * const rowHeights = new DimensionsCSRMatrix(
 *   { data: [30, 25, 40], indices: [0, 0, 0], indptr: [0, 1, 2, 3] },
 *   [3, 1]
 * );
 *
 * // Get cumulative position for efficient rendering
 * const top = rowHeights.getDimensionLeftBoundaryByIndex(2); // Sum of first 2 rows
 */
declare class DimensionsCSRMatrix extends CSRMatrix<number> {
    /**
     * Constructs a DimensionsCSRMatrix instance.
     *
     * @param args - Same parameters as CSRMatrix constructor
     */
    constructor(...args: ConstructorParameters<typeof CSRMatrix<number>>);
    /**
     * Sets the dimension fallback and removes matching entries so only overrides remain stored.
     * @param value - Default row height or column width returned for absent entries.
     */
    setDefaultValue(value: number): void;
    /**
     * Stores a non-default dimension override, or removes the sparse entry when restoring the default.
     * @param row - Matrix row receiving the dimension value.
     * @param col - Matrix column receiving the dimension value.
     * @param value - Requested dimension size.
     * @returns This matrix after the sparse update.
     */
    addItem(row: number, col: number, value: number): this;
    /** Inserts a row while omitting values equal to the configured default dimension. */
    addRow(targetIndex: number, row: (number | null)[]): this;
    /** Inserts a column while omitting values equal to the configured default dimension. */
    addColumn(targetIndex: number, column: (number | null)[]): this;
    /**
     * Computes and returns the cumulative dimension map.
     *
     * The dimensions map stores the cumulative sum of all dimension values up to each column.
     * For example, if dimensions are [10, 20, 30], the map is [10, 30, 60].
     * This allows O(1) lookups of boundaries without recalculating sums.
     *
     * Result is cached until the matrix is modified. Cache is automatically invalidated
     * when rows/columns are added, deleted, or modified.
     *
     * @returns {number[]} Array where element i contains the sum of dimensions 0..i
     *
     * Time Complexity: O(rows * cols) on first call or after modification, O(1) for cached result
     *
     * @example
     * const matrix = new DimensionsCSRMatrix(...);
     * const map = matrix.getDimensionsMap(); // [10, 30, 60]
     */
    getDimensionsMap(): number[];
    /**
     * Gets the left boundary (start position) of a dimension at the specified column index.
     *
     * For a column at index i, returns the cumulative sum of all dimensions 0..i-1.
     * For column 0, always returns 0 (no preceding dimensions).
     *
     * Useful for determining where an element starts on a axis.
     *
     * @param {number} colIndex - The column index (0-based)
     * @returns {number} The left/start boundary position of this column
     * @throws Error if colIndex is out of bounds
     *
     * Time Complexity: O(1) after getDimensionsMap() is called once
     *
     * @example
     * // If column widths are [100, 150, 200]
     * const left = matrix.getDimensionLeftBoundaryByIndex(2); // Returns 250 (100 + 150)
     */
    getDimensionLeftBoundaryByIndex(colIndex: number): number;
    /**
     * Gets the right boundary (end position) of a dimension at the specified column index.
     *
     * For a column at index i, returns the cumulative sum of all dimensions 0..i.
     * This represents the end position of the element.
     *
     * Useful for determining where an element ends on a axis.
     *
     * @param {number} colIndex - The column index (0-based)
     * @returns {number} The right/end boundary position of this column
     * @throws Error if colIndex is out of bounds
     *
     * Time Complexity: O(1) after getDimensionsMap() is called once
     *
     * @example
     * // If column widths are [100, 150, 200]
     * const right = matrix.getDimensionRightBoundaryByIndex(1); // Returns 250 (100 + 150)
     */
    getDimensionRightBoundaryByIndex(colIndex: number): number;
    /**
     * Finds the column index where a given cumulative dimension coordinate falls.
     *
     * Uses binary search to efficiently locate which column contains the given dimension value.
     * This is the inverse operation of getDimensionLeftBoundaryByIndex.
     *
     * Useful for: finding which cell/column is at a specific position (e.g., mouse click location).
     *
     * @param {number} dimension - The cumulative dimension value to search for
     * @returns {number} The column index where this dimension falls
     * @throws Error if the dimension value is outside the valid range
     *
     * Time Complexity: O(log cols)
     *
     * @example
     * // If column widths are [100, 150, 200] with cumulative [100, 250, 450]
     * const col = matrix.getLeftBoundaryColIndexByDimension(200); // Returns 1 (in column 1)
     */
    getLeftBoundaryColIndexByDimension(dimension: number): number;
    /**
     * Finds the column index at a given cumulative dimension coordinate using binary search.
     *
     * Returns the rightmost column index where the cumulative dimension is <= the input value.
     * This method finds the exact column boundary for a given position.
     *
     * Useful for: precise collision detection, element positioning in grids.
     *
     * @param {number} dimension - The cumulative dimension value to search for
     * @returns {number} The column index at this dimension coordinate
     * @throws Error if the dimension value is outside the valid range
     *
     * Time Complexity: O(log cols)
     *
     * @example
     * // If column widths are [100, 150, 200] with cumulative [100, 250, 450]
     * const col = matrix.getRightBoundaryColIndexByDimension(250); // Returns 1 (column 1 ends at 250)
     */
    getRightBoundaryColIndexByDimension(dimension: number): number;
}

/** Specialized subclass of DimensionsCSRMatrix for tracking column widths. */
declare class ColumnShapeDimensionsCSRMatrix extends DimensionsCSRMatrix {
    /** Stable matrix name used in diagnostics and serialized metadata. */
    name: string;
}

/** Specialized subclass of DimensionsCSRMatrix for tracking row heights. */
declare class RowShapeDimensionsCSRMatrix extends DimensionsCSRMatrix {
    /** Stable matrix name used in diagnostics and serialized metadata. */
    name: string;
}

/**
 * ISheetState - Interface defining the complete state of a spreadsheet-like data structure
 *
 * Represents the full state of a sheet/table with both data and layout information.
 * This interface combines three matrices:
 * 1. The actual cell data (sheetData)
 * 2. Row dimension information (row heights for rendering)
 * 3. Column dimension information (column widths for rendering)
 *
 * Used primarily in spreadsheet applications where you need to manage both
 * cell content and the visual layout (dimensions) of rows and columns.
 *
 * @template T - The type of elements stored in the sheet cells
 *
 * @example
 * const state: ISheetState<string> = {
 *   sheetData: new CSRMatrix<string>(...),
 *   rowSizes: new RowShapeDimensionsCSRMatrix(...),
 *   columnSizes: new ColumnShapeDimensionsCSRMatrix(...)
 * };
 */
interface ISheetState<T> {
    /**
     * The main data matrix containing all cell values in the sheet.
     * Uses CSR format for efficient storage of sparse data.
     * Access: sheetData.getItem(row, col) to get a specific cell value
     */
    sheetData: CSRMatrix<T>;
    /**
     * Matrix storing row dimension values (typically row heights in pixels).
     * Single column matrix with numRows entries, one height per row.
     * Use getDimensionLeftBoundaryByIndex/getDimensionRightBoundaryByIndex for layout calculations.
     *
     * Example: RowShapeDimensionsCSRMatrix with values [30, 25, 40] means
     *   - Row 0 has height 30, positioned at y: 0-30
     *   - Row 1 has height 25, positioned at y: 30-55
     *   - Row 2 has height 40, positioned at y: 55-95
     */
    rowSizes: RowShapeDimensionsCSRMatrix;
    /**
     * Matrix storing column dimension values (typically column widths in pixels).
     * Single row matrix with numCols entries, one width per column.
     * Use getDimensionLeftBoundaryByIndex/getDimensionRightBoundaryByIndex for layout calculations.
     *
     * Example: ColumnShapeDimensionsCSRMatrix with values [100, 150, 200] means
     *   - Column 0 has width 100, positioned at x: 0-100
     *   - Column 1 has width 150, positioned at x: 100-250
     *   - Column 2 has width 200, positioned at x: 250-450
     */
    columnSizes: ColumnShapeDimensionsCSRMatrix;
}

/** Rectangular rule stored at its top-left anchor. */
interface RangeRule {
    readonly endRow: number;
    readonly endColumn: number;
}
/** Persisted rule and its anchor. */
interface PositionedRangeRule<Rule> {
    readonly row: number;
    readonly column: number;
    readonly rule: Rule;
}
/** Sparse anchor matrix with shared range indexing and feature-owned rule validation. */
declare abstract class RangeRuleMatrix<Rule extends RangeRule> extends CSRMatrix<Rule[] | null> {
    protected abstract validateRule(rule: Rule, row: number, column: number, shape: number[]): void;
    protected abstract copyRule(rule: Rule): Rule;
    protected constructor(data: Readonly<CSRMatrixData<Rule[] | null>>, shape: [number, number]);
    /** Validates and copies the rules at a single anchor. */
    setItem(row: number, column: number, rules: Rule[] | null): this;
    addItem(row: number, column: number, rules: Rule[] | null): this;
    getItem(row: number, column: number): Rule[] | null;
    forEachStored(callback: (rules: Rule[] | null, row: number, column: number) => void): void;
    clone(): this;
    /** Returns detached rules in anchor order. */
    getRules(): PositionedRangeRule<Rule>[];
    /** Finds rules covering the specified logical cell. */
    findRules(row: number, column: number): PositionedRangeRule<Rule>[];
    /** Replaces the stored anchor groups with a new rule snapshot. */
    replaceRules(entries: readonly PositionedRangeRule<Rule>[]): void;
}

/** Sparse matrix containing explicit per-cell number formats. */
declare class CellFormatMatrix extends CSRMatrix<CellFormat | null> {
    constructor(data?: Readonly<CSRMatrixData<CellFormat | null>>, shape?: [number, number]);
    /** Stores a validated format, or removes the sparse entry for null. */
    setItem(row: number, column: number, format: CellFormat | null): this;
    /** Stores a format through the CSR API. */
    addItem(row: number, column: number, format: CellFormat | null): this;
}

/** Platform-neutral toolbar lifecycle contract. */
declare abstract class SearToolbar {
    /** DI token for resolving SearToolbar. */
    static readonly symbol: symbol;
    /** Attaches this adapter to its host surface. */
    abstract mount(target: unknown): void;
    /** Releases resources owned by SearToolbar. */
    abstract destroy(): void;
}

/**
 * Stable unique key assigned to one plugin instance.
 *
 * Plugin managers use this key to store state, render nodes, and diagnostics
 * without requiring plugin classes to be singleton values.
 */
declare class PluginKey implements OwnerKey {
    /** Unique plugin key string. */
    readonly key: string;
    /**
     * Constructs a key using the provided base name.
     * @param key - Human-readable plugin key prefix.
     */
    constructor(key?: string);
}

/**
 * Transaction contracts for pipelines and operation ownership.
 *
 * @packageDocumentation
 */

declare const transactionFactoryToken: unique symbol;
/** Stable owner key accepted by a transaction. */
type TransactionPluginKey = OwnerKey;
/** Transaction public API. */
declare class Transaction<OperationType extends OTOperation = Operation> {
    /** Stable plugin key for Transaction. */
    readonly pluginKey: TransactionPluginKey;
    /** Operations carried by Transaction. */
    readonly operations: OperationType[];
    /** Metadata attached to Transaction. */
    readonly meta: Record<string, unknown>;
    /** @internal Transactions are constructed only by createTransaction(). */
    constructor(pluginKey: TransactionPluginKey, factoryToken: typeof transactionFactoryToken);
    /** Updates the meta. */
    setMeta(key: string, value: unknown): this;
    /** Returns the meta. */
    getMeta<T>(key: string): T | undefined;
    /** Adds the operation. */
    addOperation(operations: OperationType[]): void;
}

/** Ordered lifecycle phases in which local state may be restored. */
declare const SessionStateRestorePhase: {
    readonly BeforeInitialize: "beforeInitialize";
    readonly AfterInitialize: "afterInitialize";
};
/** A supported local-state restoration phase. */
type SessionStateRestorePhase = (typeof SessionStateRestorePhase)[keyof typeof SessionStateRestorePhase];
/** Typed identity owned and exported by one local-state contributor. */
interface SessionStateDefinition<State> {
    /** Stable, globally unique id used in the in-memory session snapshot. */
    readonly id: string;
    /** Compile-time state carrier; never populated at runtime. */
    readonly stateType?: State;
}
/** Captures and restores one detached local session value. */
interface SessionStateAdapter<State> {
    /** Lifecycle phase in which restore() may safely update the owning feature. */
    readonly restorePhase: SessionStateRestorePhase;
    /** Contributors in the same phase that must restore before this one when they are registered. */
    readonly restoreAfter?: readonly SessionStateDefinition<unknown>[];
    /** Returns plain data or a supported built-in value; custom class instances are not session snapshots. */
    capture(): State | undefined;
    /** Restores local state during the declared lifecycle phase. */
    restore(state: State): void;
}
/** Opaque in-memory snapshot keyed by contributor-owned definition ids. */
type SessionStateSnapshot = Readonly<Record<string, unknown>>;

/** Editor-local coordinator for all built-in and plugin-contributed session state. */
declare class SessionStateRegistry {
    #private;
    /** DI token for resolving the editor-local registry. */
    static readonly symbol: unique symbol;
    /** Closes initialization-only restore operations for an assembled editor. */
    sealRestoration(lifecycleToken: object): void;
    /** Registers one state owner and returns an idempotent disposer. */
    register<State>(definition: SessionStateDefinition<State>, adapter: SessionStateAdapter<State>): () => void;
    /** Loads a complete snapshot before lifecycle restoration begins. */
    loadSnapshot(snapshot: SessionStateSnapshot): void;
    /** Restores every registered contributor assigned to one ordered lifecycle phase. */
    restorePhase(phase: SessionStateRestorePhase): void;
    /** Captures every registered contributor while preserving state whose owner is not loaded. */
    capture(): SessionStateSnapshot;
    /** Returns sorted ids for currently registered contributors. */
    getRegisteredStateIds(): readonly string[];
    /** Returns restore phases already completed by this editor lifecycle. */
    getCompletedRestorePhases(): readonly SessionStateRestorePhase[];
    /** Rejects a retained contributor restore callback after editor initialization. */
    assertRestorationOpen(): void;
    /** Clears contributors and retained state owned by this registry instance. */
    clear(lifecycleToken?: object): void;
}

/** Immutable identity and initial state used to construct a plugin instance. */
interface PluginSpec<T> {
    /** Stable key under which the plugin registers state and configuration. */
    key: PluginKey;
    /** Initial state owned by the plugin. */
    state: T;
}
/** Controls whether a plugin state registration is exposed through DataEngine and collaboration. */
type PluginDataViewFieldSelector<PluginStateType = unknown> = {
    /** Reads a data view field from the current plugin-owned state. */
    select(state: PluginStateType): unknown;
}['select'];
/** Describes one plugin-owned field exposed to a named DataEngine read-only view. */
interface PluginDataViewFieldRegistration<PluginStateType = unknown> {
    /** Named data view that receives this field, such as a sheet-level read model. */
    readonly viewKey: string;
    /** Field name written into the named view. Duplicate names in one view are rejected by DataEngine. */
    readonly fieldKey: string;
    /** Reads the field value from the current plugin-owned state whenever the view is requested. */
    readonly select: PluginDataViewFieldSelector<PluginStateType>;
    /** When false, a missing state or void field does not make the containing view unavailable. */
    readonly required?: boolean;
}
/** Controls whether a plugin state registration is exposed through DataEngine and data views. */
interface PluginDataEngineRegistrationOptions<PluginStateType = unknown> {
    /** When false, the manager owns the plugin without registering its state in DataEngine. */
    readonly enabled?: boolean;
    /** Field selectors contributed by this state to named read-only data views. */
    readonly dataView?: ReadonlyArray<PluginDataViewFieldRegistration<PluginStateType>>;
}
/** State registration returned by plugins during editor initialization. */
interface PluginStateRegistration<PluginStateType = unknown> {
    /** Plugin key that owns the registered state. */
    readonly key: PluginKey;
    /** State value to register for that plugin key. */
    readonly state: PluginStateType;
    /** DataEngine exposure metadata for this state registration. */
    readonly dataEngine?: PluginDataEngineRegistrationOptions<PluginStateType>;
}
/**
 * Converts one plugin-owned transaction into history operations and rebases
 * retained history over transactions that committed later.
 */
interface PluginTransactionHistoryAdapter {
    /** Creates the transaction that reverses the supplied committed transaction. */
    invert(transaction: Transaction): Transaction | null;
    /** Rebases a retained transaction over a transaction that committed later. */
    transform(transaction: Transaction, other: Transaction): Transaction | null;
}
/** Transaction algebra and collaboration metadata contributed by one state owner. */
interface PluginTransactionOTContribution<OperationType extends OTOperation = OTOperation> {
    /** Stable wire identity independent from process-local PluginKey suffixes. */
    readonly ownerId: string;
    /** Versioned operation family used by history and collaboration. */
    readonly definition: TransactionOTDefinition<OperationType>;
    /** Explicit relations needed by third-party operation families. */
    readonly relations?: readonly OTTransformRelation[];
    /** Whether committed transactions owned by this plugin may cross a collaboration transport. */
    readonly collaborative?: boolean;
}
/** JSON-export codec shape supplied by a plugin-owned document-state module. */
interface PluginDocumentStateCodec<TDocumentState extends object = object> {
    readonly key: string;
    serialize(state: TDocumentState): unknown | undefined;
    deserialize(payload: unknown, path: string): Partial<TDocumentState>;
}
/** Document-state export contribution owned by one plugin state owner. */
interface PluginDocumentStateContribution<TOwnerState = unknown, TDocumentState extends object = object> {
    readonly key: string;
    capture(ownerState: TOwnerState): Partial<TDocumentState> | undefined;
    readonly codec: PluginDocumentStateCodec<TDocumentState>;
}
/** Default configuration contributed by one plugin during editor setup. */
interface PluginConfigRegistration<ConfigType extends object = Record<string, unknown>> {
    /** Plugin key that owns this configuration unit. */
    readonly key: PluginKey;
    /** Plain configuration values consumed and wrapped by ConfigEngine. */
    readonly config: ConfigType;
}
/**
 * Base contract implemented by sheet and document plugins.
 *
 * Plugins own state, transaction algebra, persistence and neutral data projections.
 * Presentation and native input are contributed by independent view extensions.
 */
declare abstract class Plugin<PluginStateType> extends StatePlugin<PluginStateType, Transaction> {
    #private;
    /** Stable identity for state ownership and neutral data projections. */
    pluginKey: PluginKey;
    /**
     * Declares which Sheet OT action names this plugin is interested in.
     * The engine will only call `apply` when a transaction contains
     * at least one operation matching these action names, unless the transaction
     * is owned by this plugin.
     *
     * - `['uc', 'rr', 'rc']` — only called for UpdateCell, ResizeRow, ResizeCol
     * - `['*']` — called for any transaction (wildcard)
     * - `[]` — only called for this plugin's own transactions
     */
    interestedIn: string[];
    /** Optional history behavior for transactions owned by this plugin. */
    readonly transactionHistory?: PluginTransactionHistoryAdapter;
    /** Shared transaction algebra used by history and collaboration. */
    readonly transactionOT?: PluginTransactionOTContribution;
    /** Document-state export modules owned by this plugin state. */
    readonly documentState?: PluginDocumentStateContribution<PluginStateType> | readonly PluginDocumentStateContribution<PluginStateType>[];
    /** Creates a plugin with its stable identity and initial state. */
    constructor({ key, state }: PluginSpec<PluginStateType>);
    /** Returns the stable key that identifies this plugin instance. */
    get key(): PluginKey;
    /** Binds one plugin instance's session adapters to one editor-local registry. */
    protected registerOwnedSessionState(registry: SessionStateRegistry, register: () => void): void;
    /** Installs the editor's command check for plugin-owned runtime sessions. */
    enforceRuntimeWriteBoundary(assertWrite: () => void): void;
    /** Guards methods that can be invoked through a retained prototype reference. */
    protected assertRuntimeWriteAllowed(): void;
    /** Fixes transaction and export metadata after the editor takes ownership. */
    sealRuntimeMetadata(): void;
    /** Pins transaction and data-initialization hooks after plugin startup. */
    sealRuntimeMethods(): void;
    /** Optionally locks a committed plugin-owned local state value against retained handles. */
    lockCommittedState?(state: PluginStateType): void;
    /** Closes runtime-owned extension writes after every plugin has initialized and started. */
    sealRuntimeWrites?(): void;
    /**
     * Purely plans owner-targeted prerequisites before another owner's explicit transaction.
     * Sheet runtimes stage these once, atomically with the original transaction, and retain
     * them in the command pipeline for history and collaboration. Never mutate input state.
     */
    projectTransaction?(state: PluginStateType, transaction: Transaction): readonly Transaction[];
    /** Applies a transaction to plugin-owned state and returns the next state. */
    abstract apply(pluginState: PluginStateType, transaction: Transaction): PluginStateType | null;
    /**
     * Runs only after every step in the enclosing pipeline has succeeded and all
     * staged plugin state has been committed. Use it for derived caches,
     * notifications, persistence, and transport; never perform those effects in
     * {@link apply}, because a later pipeline step may still fail.
     * @param transaction - A committed transaction from the completed pipeline.
     */
    onTransactionCommitted?(transaction: Transaction, batch?: readonly Transaction[]): void;
    /**
     * Receives one non-empty cell during the shared Sheet state initialization scan.
     * The scan runs once after every plugin state has been registered, so
     * plugins can build derived indexes without independently traversing the
     * whole sheet.
     */
    onInitialDataCell?(cell: unknown, row: number, col: number): void;
    /** Called after the final cell of the shared startup scan is delivered. */
    onInitialDataComplete?(): void;
    /** Registers default configuration values owned by this plugin. */
    registerConfig?(): PluginConfigRegistration[];
    /** Registers one or more plugin-owned state records with the host manager. */
    abstract registerState(): PluginStateRegistration<PluginStateType> | Array<PluginStateRegistration>;
}

/** Plugin capability for registering typed commands against one host command bus. */
interface PluginCommandExtension<CommandBus> {
    /** Registers every stable command id owned by this plugin. */
    registerCommands?(commands: CommandBus): void;
}
/** Plugin capability for registering typed, side-effect-free queries. */
interface PluginQueryExtension<QueryRegistry> {
    registerQueries?(queries: QueryRegistry): void;
}
/** Plugin capability for registering typed observations against one host observation registry. */
interface PluginObservationExtension<ObservationRegistry> {
    /** Registers every typed state and event observation source owned by this plugin. */
    registerObservations?(observations: ObservationRegistry): void;
}
/** Plugin capability for registering editor-local session capture and restore behavior. */
interface PluginSessionStateExtension<SessionStateRegistry> {
    /** Registers every local session value owned by this plugin. */
    registerSessionState?(registry: SessionStateRegistry): void;
}
/** Plugin capability for publishing typed editor-owned services to plugins and hosts. */
interface PluginRuntimeCapabilityExtension<RuntimeCapabilityRegistry> {
    /** Registers every runtime capability owned by this plugin. */
    registerCapabilities?(registry: RuntimeCapabilityRegistry): void;
}
/** Minimal host-extension contract shared by Sheet, Doc, and Workbook plugin types. */
type PluginExtension<CommandBus, ObservationRegistry = never, SessionStateRegistry = never, RuntimeCapabilityRegistry = never, QueryRegistry = never> = PluginCommandExtension<CommandBus> & ([QueryRegistry] extends [never] ? object : PluginQueryExtension<QueryRegistry>) & ([ObservationRegistry] extends [never] ? object : PluginObservationExtension<ObservationRegistry>) & ([SessionStateRegistry] extends [never] ? object : PluginSessionStateExtension<SessionStateRegistry>) & ([RuntimeCapabilityRegistry] extends [never] ? object : PluginRuntimeCapabilityExtension<RuntimeCapabilityRegistry>);

/**
 * Platform abstraction that narrows browser-specific APIs into injectable capabilities.
 *
 * Each platform (browser, Node, mini app, React Native, etc.) provides its own
 * implementation. Application code injects Platform through DI instead of
 * calling global APIs directly.
 *
 */
type PlatformFrameRequestCallback = (time: number) => void;
/** Event-routing options supported by host adapters. */
interface PlatformEventListenerOptions {
    /** Receives propagated events before target handlers can consume them. */
    readonly capture?: boolean;
}
interface PlatformViewOffset {
    readonly x: number;
    readonly y: number;
}
/**
 * Host services used by editor code without depending on one runtime's globals.
 *
 * An assembly receives a concrete implementation for frame scheduling,
 * clocks, events, view coordinates, resize observation, and diagnostics.
 * Web and non-Web hosts can provide these operations through the same
 * contract; visual rendering is configured separately.
 */
declare abstract class Platform {
    /** DI token for resolving Platform. */
    static readonly symbol: symbol;
    /** Schedules a callback for the next host animation frame. */
    abstract requestAnimationFrame(callback: PlatformFrameRequestCallback): number;
    /** Cancels a previously scheduled host animation frame. */
    abstract cancelAnimationFrame(handle: number): void;
    /** Updates the timeout. */
    abstract setTimeout(callback: () => void, ms: number): number;
    /** Cancels a one-shot host timer. */
    abstract clearTimeout(handle: number): void;
    /** Updates the interval. */
    abstract setInterval(callback: () => void, ms: number): number;
    /** Cancels a repeating host timer. */
    abstract clearInterval(handle: number): void;
    /** Returns the host's monotonic time in milliseconds. */
    abstract now(): number;
    /** Returns the host wall-clock time as Unix milliseconds. */
    abstract currentDateTime(): number;
    /** Schedules a callback in the host microtask queue. */
    abstract queueMicrotask(callback: () => void): void;
    /** Reports a non-fatal platform warning. */
    abstract warn(message: string, ...details: unknown[]): void;
    /** Creates a process- or session-unique identifier for runtime protocols. */
    abstract createId(prefix?: string): string;
    /** Converts text to lowercase without consulting the host's locale. */
    toLowerCase(value: string): string;
    /** Adds a platform event listener and returns its disposer. */
    abstract addEventListener(target: unknown, type: string, listener: (event: unknown) => void, options?: PlatformEventListenerOptions): () => void;
    /** Observes the CSS-pixel size of a platform render target. */
    abstract observeResize(target: unknown, callback: (size: {
        width: number;
        height: number;
    }) => void): () => void;
    /** Reads a render target's offset in host view coordinates. */
    abstract readViewOffset(target: unknown): PlatformViewOffset;
}

/** Parses XML into an opaque document understood by the paired XPath engine. */
declare abstract class XmlDocumentParser {
    static readonly symbol: symbol;
    abstract parse(xml: string): unknown;
}

/** Result values in document order; selected nodes contribute their string values. */
interface XmlXPathEvaluation {
    readonly values: readonly string[];
}
/** Explicit prefix bindings used by an XPath expression. */
interface XmlXPathOptions {
    readonly namespaces?: Readonly<Record<string, string>>;
}

/** Queries documents produced by the paired XML parser. */
declare abstract class XmlXPathEngine {
    static readonly symbol: symbol;
    abstract evaluate(document: unknown, xpath: string, options: XmlXPathOptions): XmlXPathEvaluation;
}

/** Fully consumed response; platform-native response objects never escape an adapter. */
interface WebServiceResponse {
    readonly status: number;
    readonly ok: boolean;
    readonly text: string;
}
/** Host-neutral request cancellation. */
interface WebServiceCancellation {
    readonly cancelled: boolean;
    subscribe(listener: () => void): () => void;
}
interface WebServiceRequestOptions {
    readonly headers?: Readonly<Record<string, string>>;
    readonly cancellation?: WebServiceCancellation;
}

/** Platform-neutral asynchronous HTTP boundary for service-backed formulas. */
declare abstract class WebServiceClient {
    /** DI token for resolving the editor-local web-service adapter. */
    static readonly symbol: symbol;
    /** Performs one request; callers own caching, cancellation, and invalidation. */
    abstract request(url: string, options?: WebServiceRequestOptions): Promise<WebServiceResponse>;
}

/** Platform-neutral XML/XPath execution boundary used by formula adapters. */
declare class XmlXPathEvaluator {
    #private;
    /** DI token for resolving the editor-local XML/XPath adapter. */
    static readonly symbol: symbol;
    constructor(parser: XmlDocumentParser, engine: XmlXPathEngine);
    /** Evaluates an XPath expression against one XML document. */
    evaluate(xml: string, xpath: string, options?: XmlXPathOptions): XmlXPathEvaluation;
}

/** Host-neutral request to save an in-memory file. */
interface FileDownloadRequest {
    /** Suggested file name. */ readonly name: string;
    /** File media type. */ readonly mediaType: string;
    /** Text or binary file contents. */ readonly data: string | Uint8Array;
}
/** Replaceable host capability for saving generated files. */
declare abstract class FileDownload {
    /** Token for host composition roots that register the capability through DI. */
    static readonly symbol: unique symbol;
    /** Initiates one host file save. */ abstract download(request: FileDownloadRequest): void;
    /** Releases pending host resources, idempotently. */ abstract destroy(): void;
}

/** Document-state export contribution bound to the plugin instance that owns the source state. */
interface RegisteredPluginDocumentStateContribution {
    readonly plugin: Plugin<unknown>;
    readonly contribution: PluginDocumentStateContribution<unknown>;
}
/** Ordered registry that owns plugin instances for one core/editor runtime. */
declare class PluginManager {
    #private;
    /** DI token for resolving the runtime plugin manager. */
    static readonly symbol: symbol;
    /** Creates a PluginManager bound to the host diagnostics channel when available. */
    constructor(platform?: Platform);
    /** Gives the owning runtime exclusive registry write access after assembly. */
    enforceWriteBoundary(token: object): void;
    /** Returns all registered plugins in insertion order. */
    getAllPlugins(): Plugin<any>[];
    /** Removes all registered plugins during host teardown. */
    clearPlugins(token?: object): void;
    /** Registers a plugin under its key and rejects duplicate ownership. */
    registerPlugin<T>(plugin: Plugin<T>, token?: object): void;
    /** Unregisters a plugin and clears the manager-owned state reference. */
    unregisterPlugin(pluginOrKey: Plugin<any> | PluginKey | string, token?: object): void;
    /** Returns the state owned by a registered plugin key, if present. */
    getPluginState<T>(key: PluginKey): T | undefined;
    /** Returns the history adapter contributed by a transaction's state owner. */
    getTransactionHistoryAdapter(transaction: Transaction): PluginTransactionHistoryAdapter | undefined;
    /** Returns the shared transaction OT contribution for one local transaction owner. */
    getTransactionOTContribution(transaction: Transaction): PluginTransactionOTContribution<OTOperation> | undefined;
    /** Lists collaborative transaction owners registered in this runtime. */
    getCollaborativeTransactionPlugins(): readonly Plugin<any>[];
    /** Lists document-state export contributions registered by plugin state owners. */
    getDocumentStateContributions(): readonly RegisteredPluginDocumentStateContribution[];
    /** Resolves a stable collaboration owner to its editor-local plugin instance. */
    getCollaborativeTransactionPlugin(ownerId: string): Plugin<any> | undefined;
    /** Inverts a transaction through its owner's registered OT definition. */
    invertTransaction(transaction: Transaction): Transaction | null;
    /** Rebases a retained transaction over another committed transaction through the shared registry. */
    transformTransaction(transaction: Transaction, other: Transaction): Transaction | null;
    /** Visits state owners in registration order. */
    forEach(callbackfn: (plugin: Plugin<any>) => void): void;
}

/** Typed token used to publish an editor-owned runtime service to plugins and hosts. */
interface RuntimeCapability<T> {
    readonly id: string;
    readonly symbol: symbol;
    /** Phantom member preserving the capability value type. */
    readonly type?: T;
}
/** Read-only capability view exposed by an editor facade. */
interface RuntimeCapabilityReader {
    get<T>(capability: RuntimeCapability<T>): T | undefined;
    require<T>(capability: RuntimeCapability<T>): T;
    has(capability: RuntimeCapability<unknown>): boolean;
    getRegisteredCapabilityIds(): readonly string[];
}
/** Editor-local registry shared by Sheet, Doc and Workbook assemblies. */
declare class RuntimeCapabilityRegistry implements RuntimeCapabilityReader {
    #private;
    constructor(owner?: string);
    /** Requires editor command dispatch for capability changes after assembly. */
    enforceWriteBoundary(assertWrite: () => void): void;
    /** Registers one value and returns an idempotent disposer for that registration. */
    register<T>(capability: RuntimeCapability<T>, value: T): () => void;
    get<T>(capability: RuntimeCapability<T>): T | undefined;
    require<T>(capability: RuntimeCapability<T>): T;
    has(capability: RuntimeCapability<unknown>): boolean;
    getRegisteredCapabilityIds(): readonly string[];
    /** Permanently closes the registry and releases all published values. */
    destroy(): void;
}

/** Platform-neutral lifecycle for a Sheet formula input surface. */
declare abstract class SearFormulaBar {
    static readonly symbol: symbol;
    abstract mount(target: unknown): void;
    abstract destroy(): void;
}

/** Zero-based inclusive bounds of a cell range. */
interface SheetMoveRange {
    readonly start: readonly [number, number];
    readonly end: readonly [number, number];
}
/** Normalized source and destination of a same-sheet cell move. */
interface SheetRangeMoveContext {
    readonly source: SheetMoveRange;
    readonly destination: SheetMoveRange;
}
/** Operations produced by one state owner without mutating its live state. */
interface SheetRangeMovePlan {
    readonly target: PluginKey;
    readonly operations: readonly Operation[];
}
/** A state owner's participation in range moves, independent of storage representation. */
interface SheetRangeMoveContribution {
    /** Unique registration identity, conventionally `<owner>.rangeMove`; not a document field or operation target. */
    readonly id: string;
    /** Reads owner-specific invariants without mutation; rejected constraints throw a SearError. */
    validate?(context: SheetRangeMoveContext): void;
    /** Reports whether destination data outside the source would be replaced. */
    hasConflict?(context: SheetRangeMoveContext): boolean;
    /** Reads current state and produces an isolated operation plan. */
    plan(context: SheetRangeMoveContext): readonly SheetRangeMovePlan[];
    /** Rewrites plans after every state owner has contributed, for derived references. */
    transformPlans?(context: SheetRangeMoveContext, plans: readonly SheetRangeMovePlan[]): readonly SheetRangeMovePlan[];
}

/** Canonical outcomes shared by move preview and execution. */
declare const SheetRangeMoveStatus: {
    readonly Allowed: "allowed";
    readonly RequiresConfirmation: "requiresConfirmation";
    readonly Blocked: "blocked";
};
/** A move assessment contains no operations and never mutates document state. */
type SheetRangeMoveAnalysis = {
    readonly status: typeof SheetRangeMoveStatus.Allowed | typeof SheetRangeMoveStatus.RequiresConfirmation;
    readonly context: SheetRangeMoveContext;
} | {
    readonly status: typeof SheetRangeMoveStatus.Blocked;
    readonly context: SheetRangeMoveContext;
    readonly issue: {
        readonly ownerId: string;
        readonly code: string;
        readonly message: string;
        readonly details: SearErrorDetails;
    };
};

/** Editor-local range-move planning extension point shared by state owners. */
declare class SheetRangeMoveRegistry {
    #private;
    static readonly symbol: unique symbol;
    /** Registers one owner and returns an idempotent disposer. */
    register(contribution: SheetRangeMoveContribution): () => void;
    /** Validates all owners before testing destination conflicts. */
    hasConflict(context: SheetRangeMoveContext): boolean;
    /** Assesses all owner constraints without planning or publishing any mutation. */
    analyze(context: SheetRangeMoveContext): SheetRangeMoveAnalysis;
    /** Plans all owners against the same pre-move state. */
    plan(context: SheetRangeMoveContext): readonly SheetRangeMovePlan[];
    /** Releases all editor-owned registrations. */
    destroy(): void;
}

/** One original-state row or column structure edit owned by a matrix plugin. */
interface SheetStructureMoveContext {
    readonly target: PluginKey;
    readonly operations: readonly Operation[];
}
/** Owner-local validation and dependent edits compiled before a structure edit is staged. */
interface SheetStructureMoveContribution {
    readonly id: string;
    validate?(context: SheetStructureMoveContext): void;
    transformOperations?(context: SheetStructureMoveContext): readonly Operation[];
}

/** Editor-local preflight and operation planning for complete-axis structure edits. */
declare class SheetStructureMoveRegistry {
    #private;
    static readonly symbol: unique symbol;
    /** Registers one contribution with order-independent, idempotent disposal. */
    register(contribution: SheetStructureMoveContribution): () => void;
    /** Validates the original intent before compiling dependent operation updates. */
    plan(context: SheetStructureMoveContext): readonly Operation[];
    /** Releases editor-owned contributions. */
    destroy(): void;
}

/** Editor-local composition of state-owner format transfers. */
declare class SheetFormatTransferRegistry {
    #private;
    static readonly symbol: unique symbol;
    register(owner: SheetFormatTransferContribution): () => void;
    capture(source: SheetFormatRange): SheetFormatTransferSnapshot;
    singleCellFillStep(row: number, column: number): number | null;
    usedExtent(lastRow: number, lastColumn: number): readonly [number, number] | null;
    capturePortable(source: SheetFormatRange): readonly SheetPortableFormatTransfer[];
    planPortable(captured: readonly SheetPortableFormatTransfer[], destination: SheetFormatRange): readonly SheetFormatTransferPlan[];
    /** Plans all format owners against the same unchanged pre-clear state. */
    clear(range: SheetFormatRange): readonly SheetFormatTransferPlan[];
    destroy(): void;
}

/** Inclusive range shared by format-transfer owners and hosts. */
type SheetFormatRange = SheetMoveRange;
/** One owner's isolated plan; only the owner interprets its operations. */
interface SheetFormatTransferPlan {
    readonly target: PluginKey;
    readonly operations: readonly Operation[];
}
/** Serializable owner snapshot for a transient clipboard payload. */
interface SheetPortableFormatTransfer {
    readonly id: string;
    readonly portable: unknown;
}
/** Captured format data, independent of subsequent source changes. */
interface SheetFormatTransferSnapshot {
    /** Captured owner data that can be planned against another Sheet instance. */
    readonly portable?: unknown;
    plan(destination: SheetFormatRange, targetRegistry?: SheetFormatTransferRegistry): readonly SheetFormatTransferPlan[];
}
/** Optional state-owner contribution to format painting. */
interface SheetFormatTransferContribution {
    readonly id: string;
    capture?(source: SheetFormatRange): SheetFormatTransferSnapshot;
    /** Optional numeric step for filling one cell whose format gives it sequence meaning. */
    singleCellFillStep?(row: number, column: number): number | null;
    /** Farthest explicitly formatted row and column within sheet bounds. */
    usedExtent?(lastRow: number, lastColumn: number): readonly [number, number] | null;
    /** Plans a captured source pattern using this owner's current target state. */
    planCaptured?(portable: unknown, destination: SheetFormatRange): readonly SheetFormatTransferPlan[];
    /** Plans removal of this owner's explicit formats without changing cell content. */
    clear?(range: SheetFormatRange): readonly SheetFormatTransferPlan[];
}

/** Editor-local transfer channel for persisted cell metadata other than formats. */
declare class SheetClipboardTransferRegistry {
    #private;
    static readonly symbol: unique symbol;
    register(owner: SheetClipboardTransferContribution): () => void;
    capturePortable(source: SheetMoveRange): readonly SheetPortableClipboardTransfer[];
    planPortable(requests: readonly SheetClipboardTransferRequest[]): readonly SheetClipboardTransferPlan[];
    clear(range: SheetMoveRange): readonly SheetClipboardTransferPlan[];
    destroy(): void;
}

/** Owner data captured for a transient structured clipboard payload. */
interface SheetPortableClipboardTransfer {
    readonly id: string;
    readonly portable: unknown;
}
/** Operations planned by the state owner against the destination Sheet. */
interface SheetClipboardTransferPlan {
    readonly target: PluginKey;
    readonly operations: readonly Operation[];
}
/** One owner's captured data and the absolute range for one pasted tile. */
interface SheetClipboardCapturedInstance {
    readonly portable: unknown;
    readonly destination: SheetMoveRange;
}
/** One pasted tile containing captures from any number of owners. */
interface SheetClipboardTransferRequest {
    readonly captured: readonly SheetPortableClipboardTransfer[];
    readonly destination: SheetMoveRange;
}
interface SheetClipboardTransferContribution {
    readonly id: string;
    capture(source: SheetMoveRange): unknown;
    planCaptured(instances: readonly SheetClipboardCapturedInstance[]): readonly SheetClipboardTransferPlan[];
    clear?(range: SheetMoveRange): readonly SheetClipboardTransferPlan[];
}

/** Reduces one local interaction signal into the per-sheet interaction state. */
interface SheetInteractionReducer {
    readonly type: string;
    reduce(state: Readonly<SheetInteractionState>, signal: SheetInteractionSignal): SheetInteractionState;
}
/** Extensible dispatch table for local interaction-state transitions. */
declare class SheetInteractionReducerRegistry {
    #private;
    /** DI token for resolving SheetInteractionReducerRegistry. */
    static readonly symbol: unique symbol;
    /** Registers the value. */
    register(reducer: SheetInteractionReducer): () => void;
    /** Returns the value. */
    get(type: string): SheetInteractionReducer | undefined;
}

/**
 * A local interaction event. Event names and payloads are owned by the
 * feature that publishes and reduces them; Core only routes the event.
 */
interface SheetInteractionSignal {
    type: string;
    [key: string]: unknown;
}
/** Public contract for SheetEditSession. */
interface SheetEditSession$1 {
    target: readonly [number, number];
    editor: string;
}
/** Public contract for SheetInteractionState. */
interface SheetInteractionState {
    selection: {
        anchor: readonly [number, number];
        focus: readonly [number, number];
        source: string;
    } | null;
    /** Increments for every explicit selection transition. */
    selectionRevision: number;
    /** The selection revision consumed when the current/last edit session began. */
    suppressedSelectionRevision: number | null;
    editSession: SheetEditSession$1 | null;
}
/**
 * Per-sheet, local-only interaction state. It deliberately does not use OT:
 * these transitions are view/session concerns and must never be synchronized.
 */
declare class SheetInteractionStore {
    #private;
    /** DI token for resolving SheetInteractionStore. */
    static readonly symbol: unique symbol;
    /** Creates a SheetInteractionStore instance. */
    constructor(reducers: SheetInteractionReducerRegistry, platform?: Platform);
    /** Requires an editor command for every assembled interaction-state commit. */
    enforceCommandBoundary(isCommandExecuting: () => boolean, runWithoutMutationAuthority?: <Value>(callback: () => Value) => Value): void;
    /** Returns the state. */
    getState(): Readonly<SheetInteractionState>;
    /** Applies a transaction to SheetInteractionStore state. */
    apply(signal: SheetInteractionSignal): void;
    /**
     * Reduces a signal without publishing it or changing the stored state.
     * Pipeline execution uses this to stage interaction transitions until every
     * other step has succeeded.
     * @param state - Interaction state visible before the signal.
     * @param signal - Local interaction transition to reduce.
     * @returns The prospective interaction state.
     */
    reduce(state: Readonly<SheetInteractionState>, signal: SheetInteractionSignal): SheetInteractionState;
    /**
     * Publishes a previously staged interaction state after pipeline commit.
     * @param state - Final interaction state to make visible.
     * @param signals - Ordered signals to deliver to subscribers.
     */
    commit(state: SheetInteractionState, signals: readonly SheetInteractionSignal[]): void;
    /** Subscribes to state changes and returns an idempotent disposer. */
    subscribe(listener: (state: Readonly<SheetInteractionState>, signal: SheetInteractionSignal) => void): () => void;
}

/** Observer hooks emitted while a pipeline executes. */
interface PipelineLifecycle {
    /** Pipeline begins execution. */
    onStart?(pipeline: Pipeline): void;
    /** A single step is about to execute. Receives auto-derived detail. */
    onStepStart?(step: PipelineStep, pipeline: Pipeline, detail: string): void;
    /** A single step has finished executing. */
    onStepComplete?(step: PipelineStep, pipeline: Pipeline): void;
    /** Pipeline finished after every staged step and postcommit action. */
    onComplete?(pipeline: Pipeline): void;
}
/** Built-in pipeline step kinds understood by SearCoreSheet. */
declare enum PipelineStepKind {
    /** Stage a Transaction for atomic commit after every pipeline step succeeds. */
    Transaction = "transaction",
    /** Publishes a changed projection without changing owned state. */
    Invalidate = "invalidate",
    /** Update local sheet interaction state; never synchronized through OT. */
    Interaction = "interaction",
    /** Run a command-owned local action; never synchronized through OT. */
    LocalAction = "local-action",
    /** Prepare a local resource and return its rollback for failed staging. */
    PreparedAction = "prepared-action",
    /** Publish a command-owned local state change only after staging succeeds. */
    PostCommit = "post-commit"
}
/** One ordered unit of work inside a pipeline. */
interface PipelineStep {
    /** Human-readable step name used by diagnostics. */
    name: string;
    /** Built-in or extension-provided executor key. */
    kind: PipelineStepKind | string;
    /** Transaction payload for transaction steps. */
    transaction?: Transaction;
    /** Identity of a changed data or session projection. */
    projectionKey?: PluginKey;
    /** Local interaction transition for interaction steps. */
    interaction?: SheetInteractionSignal;
    /** Command-owned action for local-action steps. */
    localAction?: () => void;
    /** Local preparation that returns its rollback action. */
    prepare?: () => () => void;
    /** Deferred local state publication after document and interaction commits. */
    postCommit?: () => void;
    /** Extension-owned payload for a custom step executor. */
    data?: unknown;
}
/**
 * An observable, ordered conduit for state changes and projection notifications.
 *
 * The Pipeline is **not** a batch-optimisation — it is a monitoring and
 * debugging tool.  Every operation (transaction dispatch, projection-only
 * refresh, editor input, cell selection…) should be pushed through a
 * Pipeline so that the full lifecycle is logged and traceable.
 *
 * Lifecycle hooks (PipelineLifecycle) can be registered via `use()`.
 * The execution engine calls these hooks at each stage, keeping the
 * Pipeline itself decoupled from any specific logging or metrics logic.
 *
 * Usage:
 * ```ts
 * // A single-transaction dispatch (selection, collab, etc.)
 * const p = Pipeline.fromTransaction('select-cell', tx);
 * searCore.executePipeline(p);
 *
 * // A multi-step operation (edit-exit-and-select)
 * const p = new Pipeline(featurePipelineName);
 * p.add(featureCommitStepName, cellValueTx);
 * p.add(featureCleanupStepName, cleanupTx);
 * p.invalidate(featureRefreshStepName, selectionPluginKey);
 * searCore.executePipeline(p);
 * ```
 */
declare class Pipeline {
    #private;
    readonly name: string;
    /** Ordered steps that will be executed by the pipeline executor. */
    readonly steps: PipelineStep[];
    /** Creates a named pipeline for diagnostics and command results. */
    constructor(name: string);
    /** Register a lifecycle hook (middleware).  Hooks fire in registration order. */
    use(hook: PipelineLifecycle): this;
    /** Append a transaction step. */
    addTransaction(stepName: string, transaction: Transaction): this;
    /** Append a transaction step (shorthand). */
    add(stepName: string, transaction: Transaction): this;
    /** Publishes an invalidated projection after the pipeline commits. */
    invalidate(stepName: string, pluginKey: PluginKey): this;
    /** Append a local interaction-state transition. */
    addInteraction(stepName: string, interaction: SheetInteractionSignal): this;
    /** Append a command-owned local action step. */
    addLocalAction(stepName: string, localAction: () => void): this;
    /** Prepare an editor-local resource that is released if later staging fails. */
    addPreparedAction(stepName: string, prepare: () => () => void): this;
    /** Append a local state publication deferred until all steps have staged successfully. */
    addPostCommit(stepName: string, postCommit: () => void): this;
    /** Add a step handled by an executor registered by the host or an extension. */
    addCustom(stepName: string, kind: string, data?: unknown): this;
    /** Notify all hooks that the pipeline is starting. */
    emitStart(): void;
    /** Notify all hooks that a step is starting. Provides auto-derived detail. */
    emitStepStart(step: PipelineStep): void;
    /** Notify all hooks that a step has completed. */
    emitStepComplete(step: PipelineStep): void;
    /** Notify all hooks that the pipeline has completed. */
    emitComplete(): void;
    /** Creates a pipeline containing one transaction step. */
    static fromTransaction(name: string, transaction: Transaction): Pipeline;
    /** Creates a pipeline containing one projection invalidation. */
    static fromInvalidation(name: string, pluginKey: PluginKey): Pipeline;
}

/** Effects an executor may request without taking ownership of frame flushing. */
interface PipelineStepExecutionContext {
    executeTransaction(step: PipelineStep): void;
    invalidateProjection(step: PipelineStep): void;
    applyInteraction(step: PipelineStep): void;
    runLocalAction(step: PipelineStep): void;
    prepareLocalAction?(step: PipelineStep): void;
    schedulePostCommit(step: PipelineStep): void;
}
/** Handles one extensible Pipeline step kind. */
interface PipelineStepExecutor {
    readonly kind: string;
    execute(context: PipelineStepExecutionContext, step: PipelineStep): void;
}
/**
 * Per-container registry of Pipeline step executors.
 *
 * The sheet core owns frame flushing; executors only perform their local work
 * through PipelineStepExecutionContext. This keeps custom steps extensible
 * without allowing them to bypass dirty-region or render-frame boundaries.
 */
declare class PipelineStepExecutorRegistry {
    #private;
    /** DI token for resolving PipelineStepExecutorRegistry. */
    static readonly symbol: unique symbol;
    /** Registers the value. */
    register(executor: PipelineStepExecutor): () => void;
    /** Returns the value. */
    get(kind: string): PipelineStepExecutor | undefined;
}

/** A bounded description of the work that passed the pipeline commit boundary. */
interface CommandExecutionResult<Success extends boolean | undefined = true> {
    readonly success: Success;
    readonly execution: {
        readonly command: string;
        readonly operationCount: number;
        readonly steps: readonly {
            readonly name: string;
            readonly kind: string;
            readonly owner?: string;
            readonly operationCount?: number;
            readonly sample?: readonly {
                readonly path: readonly (string | number)[];
                readonly actions: readonly string[];
                readonly value?: string | number | boolean | null;
            }[];
        }[];
        readonly effects: readonly string[];
    };
}

/**
 * The active Sheet editor's execution boundary for a command result.
 *
 * A command produces a pipeline and optional local effects. The dispatcher
 * passes them to this context after the command has returned.
 */
interface SheetCommandContext {
    /** Applies the command-produced pipeline through the owning kernel transaction boundary. */
    executePipeline(pipeline: Pipeline): void;
    /** Applies a local UI/runtime effect after pipeline execution. */
    applyEffect(effect: SheetCommandEffect): void;
}
/**
 * Executable unit created from a feature-owned typed command definition.
 *
 * Its `execute` method prepares a result; the dispatcher applies that result
 * through the editor context. The command does not commit state itself.
 */
interface SheetCommand<Result extends SheetCommandResult = SheetCommandResult> {
    /** Stable, domain-owned command identifier for observability and automation. */
    readonly id: string;
    /** Runs command logic and returns a pipeline-backed result. */
    execute(context: SheetCommandContext): Result;
}
/** Local runtime effects that commands can request outside OT state. */
type SheetCommandEffect = {
    /** Scrolls the active selection into view. */
    readonly kind: 'ensure-selection-visible';
    /** Anchor cell coordinate of the selection to reveal. */
    readonly anchor: readonly [number, number];
    /** Focus cell coordinate of the selection to reveal. */
    readonly focus: readonly [number, number];
} | {
    /** Moves keyboard focus to the editor surface. */
    readonly kind: 'focus-editor';
};
/**
 * Work produced by a Sheet command for the editor to apply.
 *
 * The pipeline carries the state and render work. Effects are local runtime
 * actions such as focusing the editor or revealing the selection; they run
 * only after the pipeline call succeeds.
 */
interface SheetCommandResult {
    /** Pipeline containing transaction, render, interaction and local-action steps. */
    readonly pipeline: Pipeline;
    /** Optional local effects requested after pipeline execution. */
    readonly effects?: readonly SheetCommandEffect[];
    /** Optional asynchronous completion of a command-owned external effect. */
    readonly completion?: Promise<unknown>;
    /** Optional identifier for combining two committed commands into one undo entry. */
    readonly historyGroup?: {
        readonly id: string;
        readonly phase: 'begin' | 'end';
    };
}

/** Stable sheet command identifier carrying its input and result contract. */
type SheetCommandDefinition<Input, Result extends SheetCommandResult = SheetCommandResult> = CommandDefinition<'sheet', Input, Result>;
/** Extracts the input contract from a typed command definition. */
type SheetCommandInput<Definition> = Definition extends SheetCommandDefinition<infer Input, SheetCommandResult> ? Input : never;
/** Extracts the result contract from a typed command definition. */
type SheetCommandDefinitionResult<Definition> = Definition extends SheetCommandDefinition<unknown, infer Result> ? Result : never;

/** Factory installed by a feature plugin to create a command from typed input. */
type SheetCommandFactory<Definition extends SheetCommandDefinition<unknown, SheetCommandResult>> = (input: SheetCommandInput<Definition>) => SheetCommand<SheetCommandDefinitionResult<Definition>>;
/** Observer invoked when command execution starts, completes or fails. */
type SheetCommandListener = (event: SheetCommandEvent) => void;
/** Lifecycle event emitted by the command bus for diagnostics and host UI. */
interface SheetCommandEvent extends CommandExecutionEvent {
    /** Result returned by a completed command. */
    readonly result?: SheetCommandResult & CommandExecutionResult<boolean | undefined>;
}
/**
 * The only supported execution entry point for sheet user and program actions.
 * Hosts bind it to one editor instance after the Core has been created.
 */
declare class SheetCommandBus {
    #private;
    static readonly symbol: unique symbol;
    /** Creates the editor-local command bus. */
    constructor(platform?: Platform);
    bind(context: SheetCommandContext): void;
    enforceRegistrationBoundary(assertWrite: () => void): void;
    isExecuting(): boolean;
    runWithoutMutationAuthority<Value>(callback: () => Value): Value;
    /** Executes a command through its owning editor dispatcher. */
    run<Definition extends SheetCommandDefinition<unknown, SheetCommandResult>>(definition: Definition, input: SheetCommandInput<Definition>): SheetCommandDefinitionResult<Definition> & CommandExecutionResult<boolean | undefined>;
    register<Definition extends SheetCommandDefinition<unknown, SheetCommandResult>>(definition: Definition, factory: SheetCommandFactory<Definition>): () => void;
    subscribe(listener: SheetCommandListener): () => void;
    has(definition: SheetCommandDefinition<unknown, SheetCommandResult> | string): boolean;
    getRegisteredCommands(): readonly SheetCommandDefinition<unknown, SheetCommandResult>[];
    getRegisteredCommandIds(): readonly string[];
    destroy(): void;
}

/** A zero-based sheet cell coordinate expressed as `[row, column]`. */
type SheetCellPoint = readonly [number, number];
/** Normalized rectangular sheet range bounds expressed as inclusive cell coordinates. */
interface SheetRangeBounds {
    /** Inclusive top-left cell coordinate. */
    readonly start: SheetCellPoint;
    /** Inclusive bottom-right cell coordinate. */
    readonly end: SheetCellPoint;
}
/** Common range input accepted by explicit range commands. */
interface SheetRangeInput {
    /** One corner of the target range. */
    readonly anchor: SheetCellPoint;
    /** Opposite corner of the target range. */
    readonly focus: SheetCellPoint;
}
/** Public input for clearing persisted contents in a range. */
interface SheetClearRangeContentsInput extends SheetRangeInput {
}

/** Clears persisted cell contents in an explicit rectangular range. */
declare const ClearRangeContentsCommand: SheetCommandDefinition<SheetClearRangeContentsInput, SheetCommandResult>;

/** A stable query identifier carrying its input and result contract. */
interface SheetQueryDefinition<Input, Result> {
    readonly id: string;
    /** Reader queries return a live, read-only projection instead of a data snapshot. */
    readonly resultMode?: 'reader';
    readonly __input?: Input;
    readonly __result?: Result;
}

/** A stable query identifier carrying its input and result contract. */
interface QueryDefinition<Input, Result> {
    readonly id: string;
    /** Reader queries return a live, read-only projection instead of a data snapshot. */
    readonly resultMode?: 'reader' | 'immutable';
    readonly __input?: Input;
    readonly __result?: Result;
}
type QueryInput<Definition> = Definition extends QueryDefinition<infer Input, unknown> ? Input : never;
type QueryResult<Definition> = Definition extends QueryDefinition<unknown, infer Result> ? Result : never;

type QueryHandler<Input, Result> = (input: Input) => Result;
/** Editor-local registry for typed, side-effect-free queries. */
declare class QueryRegistry {
    #private;
    static readonly symbol: symbol;
    /** Requires editor command dispatch for registration changes after assembly. */
    enforceWriteBoundary(assertWrite: () => void): void;
    register<Definition extends QueryDefinition<unknown, unknown>>(definition: Definition, handler: QueryHandler<QueryInput<Definition>, QueryResult<Definition>>): () => void;
    run<Definition extends QueryDefinition<unknown, unknown>>(definition: Definition, input: QueryInput<Definition>): QueryResult<Definition>;
    has(definition: QueryDefinition<unknown, unknown> | string): boolean;
    getRegisteredQueryIds(): readonly string[];
    destroy(): void;
}

/** Sheet-local typed query registry with detached read results. */
declare class SheetQueryRegistry extends QueryRegistry {
    static readonly symbol: symbol;
}

/** Mutable configuration unit registered by a plugin or assembly module. */
declare class ConfigUnit<T extends object = Record<string, unknown>> {
    [key: string]: unknown;
    /** Creates a config unit by copying the provided initial values. */
    constructor(initialConfig?: T);
}

/** Stable configuration owner key accepted from plugins or assembly modules. */
type ConfigKey = string | {
    readonly key: string;
};
/** Host-provided overrides for one editor-owned configuration object. */
type EditorDefaultConfigOverrides<TConfig extends object = any> = Partial<TConfig> & Record<string, unknown>;
/** Registry and merger for one editor-owned configuration scope. */
declare class ConfigEngine<TConfig extends object = any> {
    #private;
    /** DI token for resolving the shared configuration engine. */
    static readonly symbol: symbol;
    /** Creates the engine for one composition-root-owned default configuration object. */
    constructor(defaults?: TConfig, initialConfig?: EditorDefaultConfigOverrides<TConfig>);
    /** Seals retained configuration handles after editor initialization. */
    enforceCommandBoundary(isCommandExecuting: () => boolean): void;
    /** Returns this editor's defaults merged with its host/runtime overrides. */
    getDefaultConfig(): TConfig;
    /** Merges host/runtime default overrides into future default-config reads. */
    updateDefaultConfigOverrides(overrides: EditorDefaultConfigOverrides<TConfig>): void;
    /**
     * Register plugin config
     * @param pluginKey Stable key that owns the configuration.
     * @param pluginConfig Plugin config
     */
    registerConfig<T extends object>(pluginKey: ConfigKey, pluginConfig: T): void;
    /**
     * Get merged config of all plugins
     * @returns Merged config
     */
    getCombinedConfig<T extends object = Record<string, unknown>>(): ConfigUnit<T> & T;
    /**
     * Get config of specified plugin
     * @param pluginKey Stable key whose configuration should be returned.
     * @returns Plugin configuration
     */
    getConfig<T extends object>(pluginKey: ConfigKey): (ConfigUnit<T> & T) | undefined;
}

/** Persisted data required to derive a cell's plain-text representation. */
interface CellDisplayData {
    type: string | symbol;
    value?: unknown;
    formula?: string;
    format?: unknown;
}
/**
 * Read-only data available while deriving display text.
 *
 * This deliberately does not reuse a render-cell context: measurement, copy,
 * and search need the same cell semantics without taking a render dependency.
 */
interface CellDisplayContext {
    row?: number;
    col?: number;
    formulaResultProvider?: FormulaResultReader;
    cellFormatLocale?: SpreadsheetFormatLocale;
}
/** Minimal formula-result capability required by formula display text. */
interface FormulaResultReader {
    getFormulaResult(row: number, col: number): unknown;
}
/** Public contract for CellDisplayTextProvider. */
interface CellDisplayTextProvider {
    readonly cellType: string | symbol;
    getDisplayText(cell: CellDisplayData, context: CellDisplayContext): string;
}
/** Maps persisted cell types to their display-text semantics without creating render Cells. */
declare class CellDisplayTextRegistry {
    #private;
    /** DI token for resolving CellDisplayTextRegistry. */
    static readonly symbol: unique symbol;
    /** Creates a CellDisplayTextRegistry instance. */
    constructor(platform: Platform);
    /** Registers the value. */
    register(provider: CellDisplayTextProvider): () => void;
    /** Returns the display text. */
    getDisplayText(cell: CellDisplayData, context: CellDisplayContext): string;
}

/** A persisted spreadsheet cell type and all behaviours associated with it. */
declare abstract class CellTypeDefinition {
    /** Persisted cell type identifier stored on sheet cell data. */
    abstract readonly type: string;
    /** Optional default horizontal alignment for this persisted type. */
    readonly defaultHorizontalAlignment?: SheetHorizontalAlignment;
    /** Creates commit strategies associated with this cell type. */
    createCommitStrategies(): readonly CellCommitStrategyDefinition[];
    /** Creates the display-text provider associated with this cell type. */
    createDisplayTextProvider(): CellDisplayTextProvider | undefined;
    /** Creates clipboard behavior owned by this persisted cell type. */
    createClipboardCodec(): CellClipboardCodecDefinition | undefined;
    /** Optional format-transfer behavior owned by this cell type. */
    createFormatTransferCodec(): CellFormatTransferCodec | undefined;
    /** Validates persisted data before it reaches a renderer-specific Cell. */
    isStoredValue(_cell: {
        value?: unknown;
        formula?: unknown;
    }): boolean;
}

/*! *****************************************************************************
Copyright (C) Microsoft. All rights reserved.
Licensed under the Apache License, Version 2.0 (the "License"); you may not use
this file except in compliance with the License. You may obtain a copy of the
License at http://www.apache.org/licenses/LICENSE-2.0

THIS CODE IS PROVIDED ON AN *AS IS* BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
KIND, EITHER EXPRESS OR IMPLIED, INCLUDING WITHOUT LIMITATION ANY IMPLIED
WARRANTIES OR CONDITIONS OF TITLE, FITNESS FOR A PARTICULAR PURPOSE,
MERCHANTABLITY OR NON-INFRINGEMENT.

See the Apache Version 2.0 License for specific language governing permissions
and limitations under the License.
***************************************************************************** */



declare global {
    namespace Reflect {
        /**
          * Applies a set of decorators to a target object.
          * @param decorators An array of decorators.
          * @param target The target object.
          * @returns The result of applying the provided decorators.
          * @remarks Decorators are applied in reverse order of their positions in the array.
          * @example
          *
          *     class Example { }
          *
          *     // constructor
          *     Example = Reflect.decorate(decoratorsArray, Example);
          *
          */
        function decorate(decorators: ClassDecorator[], target: Function): Function;
        /**
          * Applies a set of decorators to a property of a target object.
          * @param decorators An array of decorators.
          * @param target The target object.
          * @param propertyKey The property key to decorate.
          * @param attributes A property descriptor.
          * @remarks Decorators are applied in reverse order.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod() { }
          *         method() { }
          *     }
          *
          *     // property (on constructor)
          *     Reflect.decorate(decoratorsArray, Example, "staticProperty");
          *
          *     // property (on prototype)
          *     Reflect.decorate(decoratorsArray, Example.prototype, "property");
          *
          *     // method (on constructor)
          *     Object.defineProperty(Example, "staticMethod",
          *         Reflect.decorate(decoratorsArray, Example, "staticMethod",
          *             Object.getOwnPropertyDescriptor(Example, "staticMethod")));
          *
          *     // method (on prototype)
          *     Object.defineProperty(Example.prototype, "method",
          *         Reflect.decorate(decoratorsArray, Example.prototype, "method",
          *             Object.getOwnPropertyDescriptor(Example.prototype, "method")));
          *
          */
        function decorate(decorators: (PropertyDecorator | MethodDecorator)[], target: Object, propertyKey: string | symbol, attributes?: PropertyDescriptor): PropertyDescriptor;
        /**
          * A default metadata decorator factory that can be used on a class, class member, or parameter.
          * @param metadataKey The key for the metadata entry.
          * @param metadataValue The value for the metadata entry.
          * @returns A decorator function.
          * @remarks
          * If `metadataKey` is already defined for the target and target key, the
          * metadataValue for that key will be overwritten.
          * @example
          *
          *     // constructor
          *     @Reflect.metadata(key, value)
          *     class Example {
          *     }
          *
          *     // property (on constructor, TypeScript only)
          *     class Example {
          *         @Reflect.metadata(key, value)
          *         static staticProperty;
          *     }
          *
          *     // property (on prototype, TypeScript only)
          *     class Example {
          *         @Reflect.metadata(key, value)
          *         property;
          *     }
          *
          *     // method (on constructor)
          *     class Example {
          *         @Reflect.metadata(key, value)
          *         static staticMethod() { }
          *     }
          *
          *     // method (on prototype)
          *     class Example {
          *         @Reflect.metadata(key, value)
          *         method() { }
          *     }
          *
          */
        function metadata(metadataKey: any, metadataValue: any): {
            (target: Function): void;
            (target: Object, propertyKey: string | symbol): void;
        };
        /**
          * Define a unique metadata entry on the target.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param metadataValue A value that contains attached metadata.
          * @param target The target object on which to define metadata.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     Reflect.defineMetadata("custom:annotation", options, Example);
          *
          *     // decorator factory as metadata-producing annotation.
          *     function MyAnnotation(options): ClassDecorator {
          *         return target => Reflect.defineMetadata("custom:annotation", options, target);
          *     }
          *
          */
        function defineMetadata(metadataKey: any, metadataValue: any, target: Object): void;
        /**
          * Define a unique metadata entry on the target.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param metadataValue A value that contains attached metadata.
          * @param target The target object on which to define metadata.
          * @param propertyKey The property key for the target.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     Reflect.defineMetadata("custom:annotation", Number, Example, "staticProperty");
          *
          *     // property (on prototype)
          *     Reflect.defineMetadata("custom:annotation", Number, Example.prototype, "property");
          *
          *     // method (on constructor)
          *     Reflect.defineMetadata("custom:annotation", Number, Example, "staticMethod");
          *
          *     // method (on prototype)
          *     Reflect.defineMetadata("custom:annotation", Number, Example.prototype, "method");
          *
          *     // decorator factory as metadata-producing annotation.
          *     function MyAnnotation(options): PropertyDecorator {
          *         return (target, key) => Reflect.defineMetadata("custom:annotation", options, target, key);
          *     }
          *
          */
        function defineMetadata(metadataKey: any, metadataValue: any, target: Object, propertyKey: string | symbol): void;
        /**
          * Gets a value indicating whether the target object or its prototype chain has the provided metadata key defined.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @returns `true` if the metadata key was defined on the target object or its prototype chain; otherwise, `false`.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.hasMetadata("custom:annotation", Example);
          *
          */
        function hasMetadata(metadataKey: any, target: Object): boolean;
        /**
          * Gets a value indicating whether the target object or its prototype chain has the provided metadata key defined.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns `true` if the metadata key was defined on the target object or its prototype chain; otherwise, `false`.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.hasMetadata("custom:annotation", Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.hasMetadata("custom:annotation", Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.hasMetadata("custom:annotation", Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.hasMetadata("custom:annotation", Example.prototype, "method");
          *
          */
        function hasMetadata(metadataKey: any, target: Object, propertyKey: string | symbol): boolean;
        /**
          * Gets a value indicating whether the target object has the provided metadata key defined.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @returns `true` if the metadata key was defined on the target object; otherwise, `false`.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.hasOwnMetadata("custom:annotation", Example);
          *
          */
        function hasOwnMetadata(metadataKey: any, target: Object): boolean;
        /**
          * Gets a value indicating whether the target object has the provided metadata key defined.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns `true` if the metadata key was defined on the target object; otherwise, `false`.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.hasOwnMetadata("custom:annotation", Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.hasOwnMetadata("custom:annotation", Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.hasOwnMetadata("custom:annotation", Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.hasOwnMetadata("custom:annotation", Example.prototype, "method");
          *
          */
        function hasOwnMetadata(metadataKey: any, target: Object, propertyKey: string | symbol): boolean;
        /**
          * Gets the metadata value for the provided metadata key on the target object or its prototype chain.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @returns The metadata value for the metadata key if found; otherwise, `undefined`.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.getMetadata("custom:annotation", Example);
          *
          */
        function getMetadata(metadataKey: any, target: Object): any;
        /**
          * Gets the metadata value for the provided metadata key on the target object or its prototype chain.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns The metadata value for the metadata key if found; otherwise, `undefined`.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.getMetadata("custom:annotation", Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.getMetadata("custom:annotation", Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.getMetadata("custom:annotation", Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.getMetadata("custom:annotation", Example.prototype, "method");
          *
          */
        function getMetadata(metadataKey: any, target: Object, propertyKey: string | symbol): any;
        /**
          * Gets the metadata value for the provided metadata key on the target object.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @returns The metadata value for the metadata key if found; otherwise, `undefined`.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.getOwnMetadata("custom:annotation", Example);
          *
          */
        function getOwnMetadata(metadataKey: any, target: Object): any;
        /**
          * Gets the metadata value for the provided metadata key on the target object.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns The metadata value for the metadata key if found; otherwise, `undefined`.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.getOwnMetadata("custom:annotation", Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.getOwnMetadata("custom:annotation", Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.getOwnMetadata("custom:annotation", Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.getOwnMetadata("custom:annotation", Example.prototype, "method");
          *
          */
        function getOwnMetadata(metadataKey: any, target: Object, propertyKey: string | symbol): any;
        /**
          * Gets the metadata keys defined on the target object or its prototype chain.
          * @param target The target object on which the metadata is defined.
          * @returns An array of unique metadata keys.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.getMetadataKeys(Example);
          *
          */
        function getMetadataKeys(target: Object): any[];
        /**
          * Gets the metadata keys defined on the target object or its prototype chain.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns An array of unique metadata keys.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.getMetadataKeys(Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.getMetadataKeys(Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.getMetadataKeys(Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.getMetadataKeys(Example.prototype, "method");
          *
          */
        function getMetadataKeys(target: Object, propertyKey: string | symbol): any[];
        /**
          * Gets the unique metadata keys defined on the target object.
          * @param target The target object on which the metadata is defined.
          * @returns An array of unique metadata keys.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.getOwnMetadataKeys(Example);
          *
          */
        function getOwnMetadataKeys(target: Object): any[];
        /**
          * Gets the unique metadata keys defined on the target object.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns An array of unique metadata keys.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.getOwnMetadataKeys(Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.getOwnMetadataKeys(Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.getOwnMetadataKeys(Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.getOwnMetadataKeys(Example.prototype, "method");
          *
          */
        function getOwnMetadataKeys(target: Object, propertyKey: string | symbol): any[];
        /**
          * Deletes the metadata entry from the target object with the provided key.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @returns `true` if the metadata entry was found and deleted; otherwise, false.
          * @example
          *
          *     class Example {
          *     }
          *
          *     // constructor
          *     result = Reflect.deleteMetadata("custom:annotation", Example);
          *
          */
        function deleteMetadata(metadataKey: any, target: Object): boolean;
        /**
          * Deletes the metadata entry from the target object with the provided key.
          * @param metadataKey A key used to store and retrieve metadata.
          * @param target The target object on which the metadata is defined.
          * @param propertyKey The property key for the target.
          * @returns `true` if the metadata entry was found and deleted; otherwise, false.
          * @example
          *
          *     class Example {
          *         // property declarations are not part of ES6, though they are valid in TypeScript:
          *         // static staticProperty;
          *         // property;
          *
          *         static staticMethod(p) { }
          *         method(p) { }
          *     }
          *
          *     // property (on constructor)
          *     result = Reflect.deleteMetadata("custom:annotation", Example, "staticProperty");
          *
          *     // property (on prototype)
          *     result = Reflect.deleteMetadata("custom:annotation", Example.prototype, "property");
          *
          *     // method (on constructor)
          *     result = Reflect.deleteMetadata("custom:annotation", Example, "staticMethod");
          *
          *     // method (on prototype)
          *     result = Reflect.deleteMetadata("custom:annotation", Example.prototype, "method");
          *
          */
        function deleteMetadata(metadataKey: any, target: Object, propertyKey: string | symbol): boolean;
    }
}

/** Enumerates Scope values. */
declare enum Scope {
    Singleton = 0,
    Prototype = 1
}
type Constructor<T> = new (...args: never[]) => T;
type Identifier<T> = string | symbol | Constructor<T>;
type FactoryFunction<T> = () => T;
/**
 * Editor-scoped registry for constructing and resolving dependencies.
 *
 * A composition root binds tokens to classes, factories, or existing
 * instances, then resolves the services required by one editor. Singleton
 * bindings are cached within this container; prototype bindings create a new
 * value on each resolution. `reset` releases owned instances, while borrowed
 * instances remain the responsibility of their parent owner.
 */
declare class Container$1 {
    #private;
    /** Registered dependency tokens owned by this container. */
    readonly types: Map<any, any>;
    /** Adds the dependency. */
    addDependency(parent: symbol, dependency: symbol | string): void;
    /** Registers the types. */
    registerTypes(module: symbol, types: {
        [key: string]: symbol;
    }): void;
    /** Registers the value. */
    register<T>(identifier: Identifier<T>, clazz: Constructor<T>, scope?: Scope): void;
    /** Registers the factory. */
    registerFactory<T>(identifier: Identifier<T>, factory: FactoryFunction<T>, scope?: Scope): void;
    /** Registers the instance. */
    registerInstance<T>(identifier: Identifier<T>, instance: T): void;
    /** Binds a parent-owned instance without acquiring its teardown responsibility. */
    registerBorrowedInstance<T>(identifier: Identifier<T>, instance: T): void;
    /** Returns whether a singleton has already been materialized for an identifier. */
    hasSingleton(identifier: string | symbol): boolean;
    /** Returns whether this container has an explicit local binding for an identifier. */
    hasBinding(identifier: string | symbol): boolean;
    /** Resolves a dependency from this container and its parent scope. */
    resolve<T>(identifier: string | symbol): T;
    /** Creates the lazy. */
    createLazy<T>(identifier: string): () => T;
    /** Releases created resources and removes every registration from this container. */
    reset(): void;
    /** @deprecated Use reset() when rebuilding an application or test harness. */
    dispose(): void;
    /** @deprecated Use reset() when rebuilding an application or test harness. */
    destroy(): void;
    /** Returns the dependency graph text. */
    getDependencyGraphText(): void;
    /** Returns the dependency. */
    getDependency(): void;
}

/**
 * Editor-local catalog of persisted cell types and their semantic capabilities.
 *
 * Registering a definition installs all of its capabilities atomically into
 * the specialised registries; disposing it restores the definition it replaced.
 */
declare class CellTypeCatalog {
    #private;
    private readonly alignments?;
    /** DI token for resolving the workbook cell type catalog. */
    static readonly symbol: unique symbol;
    /** Registers implementation registries without exposing them from the package entry point. */
    static install(container: Container$1): void;
    /** Creates a catalog over the commit, display-text, clipboard and format registries. */
    constructor(commitStrategies: CellCommitStrategyRegistry, displayTexts: CellDisplayTextRegistry, clipboardCodecs: CellClipboardCodecRegistry, formatCodecs?: CellFormatTransferRegistry, alignments?: CellDefaultAlignmentRegistry | undefined);
    /** Registers a definition atomically and returns a disposer that restores the previous definition. */
    register(definition: CellTypeDefinition): () => void;
    /** Unregisters a definition by type key. */
    unregister(type: string | symbol): boolean;
    /** Returns the registered definition for a type key. */
    get(type: string | symbol): CellTypeDefinition | undefined;
    /** Returns all registered definitions in insertion order. */
    getAll(): readonly CellTypeDefinition[];
    /** Resolves display text through the registered provider for a persisted cell type. */
    getDisplayText(cell: CellDisplayData, context: CellDisplayContext): string;
}

/** Data engine specialization for sheet matrix state. */
declare class SheetDataEngine extends DataEngine {
    /** Initializes sheet data projections. */
    initialize(): void;
}

/** SheetMatrix public API. */
declare class SheetMatrix extends CSRMatrix<CellMatrixElement> {
    /** Copies stored cell payloads as well as sparse indexes. */
    clone(): this;
}

/** Read-only live cell-data projection exposed by SheetDataPlugin. */
interface SheetCellDataReader {
    readonly shape: readonly number[];
    getItem(row: number, column: number): CellMatrixElement | null;
    /** Summarizes stored values in an inclusive range. Only finite numbers contribute to the sum and numeric count. */
    summarizeRange?(startRow: number, startColumn: number, endRow: number, endColumn: number): {
        readonly sum: number;
        readonly numericCount: number;
        readonly nonEmptyCount: number;
    };
    /** Tests isolated stored cells in row-major order until the predicate returns true. */
    someStoredInRange?(startRow: number, startColumn: number, endRow: number, endColumn: number, predicate: (cell: CellMatrixElement, row: number, column: number) => boolean): boolean;
    forEachStoredInRange?(startRow: number, startColumn: number, endRow: number, endColumn: number, visit: (cell: CellMatrixElement, row: number, column: number) => void): void;
}

/** Structural query contract kept independent from the assembly query implementation. */
interface ReadSheetCellDataQueryDefinition {
    readonly id: string;
    readonly resultMode: 'reader';
    readonly __input?: void;
    readonly __result?: SheetCellDataReader;
}
/** Reads the mounted editor's live cell matrix without creating a document snapshot. */
declare const ReadSheetCellDataQuery: ReadSheetCellDataQueryDefinition;

/** Explicit invalidation of derived Sheet projections after a successful command. */
interface SheetProjectionInvalidation {
    /** Neutral derived projections invalidated by this commit. */
    readonly projections: readonly StateOwnerKey[];
    /** Whether the commit changed editor-local interaction state. */
    readonly interactionChanged: boolean;
}

/** Numeric key encoding one cell coordinate. */
type CellKey = number;

/** Canonical Excel-compatible formula error code values. */
declare const FormulaErrorCode: {
    readonly Reference: "#REF!";
    readonly DivisionByZero: "#DIV/0!";
    readonly Name: "#NAME?";
    readonly Value: "#VALUE!";
    readonly NotAvailable: "#N/A";
    readonly NullIntersection: "#NULL!";
    readonly Spill: "#SPILL!";
    readonly Calculation: "#CALC!";
    readonly Number: "#NUM!";
    readonly GettingData: "#GETTING_DATA";
};
/** Type contract carried by the canonical FormulaErrorCode value. */
type FormulaErrorCode = (typeof FormulaErrorCode)[keyof typeof FormulaErrorCode];

/** Standard Excel-compatible error code. */
type ErrorCode = FormulaErrorCode;

/** Serializable formula error value. */
interface FormulaError {
    kind: 'error';
    code: ErrorCode;
}

/** Text value carrying an explicit numeric coercion policy. */
interface FormulaText {
    kind: 'text';
    value: string;
    numericCoercion: 'allow' | 'deny';
}

/** Canonical states of a host-managed formula service cache. */
declare const FormulaServiceCacheStatus: {
    readonly Ready: "ready";
    readonly Pending: "pending";
    readonly Unavailable: "unavailable";
};

/** Synchronous cache result; asynchronous work stays outside formula evaluation. */
type FormulaServiceCacheResult<T> = {
    readonly status: typeof FormulaServiceCacheStatus.Ready;
    readonly value: T;
} | {
    readonly status: typeof FormulaServiceCacheStatus.Pending | typeof FormulaServiceCacheStatus.Unavailable;
};

/** Synchronous result exposed by a host-managed language-service cache. */
type FormulaLanguageServiceResult = FormulaServiceCacheResult<string>;

/** Synchronous cache view for host-managed language services. */
interface FormulaLanguageService {
    readonly defaultTargetLanguage?: string;
    detectLanguage(text: string): FormulaLanguageServiceResult;
    translate(text: string, sourceLanguage: string | undefined, targetLanguage: string): FormulaLanguageServiceResult;
    subscribeInvalidation?(listener: () => void): () => void;
}

/** Reads persisted phonetic text without coupling formulas to a cell schema. */
interface FormulaPhoneticReader {
    getCellPhonetic(row: number, col: number): string | undefined;
    getWorkbookCellPhonetic?(sheetName: string, row: number, col: number): string | undefined;
}

/** Supported binary formula operators. */
type BinaryOp = ':' | '+' | '-' | '*' | '/' | '^' | '&' | '=' | '<>' | '<' | '>' | '<=' | '>=';

/** Supported unary formula operators. */
type UnaryOp = '-' | '+' | '%' | '@' | 'NOT';

/** Stable discriminants used by formula AST nodes. */
declare const FormulaNodeKind: {
    readonly Number: "number";
    readonly String: "string";
    readonly Boolean: "boolean";
    readonly Error: "error";
    readonly Name: "name";
    readonly Tuple: "tuple";
    readonly Intersection: "intersection";
    readonly Cell: "cell";
    readonly Range: "range";
    readonly WorkbookCell: "workbookCell";
    readonly Spill: "spill";
    readonly WorkbookRange: "workbookRange";
    readonly ColumnRange: "columnRange";
    readonly RowRange: "rowRange";
    readonly Array: "array";
    readonly Missing: "missing";
    readonly Call: "call";
    readonly Invoke: "invoke";
    readonly Binary: "binary";
    readonly Unary: "unary";
};
/** Type contract carried by the canonical FormulaNodeKind value. */
type FormulaNodeKind = (typeof FormulaNodeKind)[keyof typeof FormulaNodeKind];

/** Serializable formula abstract syntax tree. */
type FormulaAST = {
    kind: typeof FormulaNodeKind.Number;
    value: number;
    rawLiteral?: string;
} | {
    kind: typeof FormulaNodeKind.String;
    value: string;
} | {
    kind: typeof FormulaNodeKind.Boolean;
    value: boolean;
} | {
    kind: typeof FormulaNodeKind.Error;
    code: FormulaErrorCode;
} | {
    kind: typeof FormulaNodeKind.Name;
    name: string;
} | {
    kind: typeof FormulaNodeKind.Tuple;
    items: FormulaAST[];
} | {
    kind: typeof FormulaNodeKind.Intersection;
    left: FormulaAST;
    right: FormulaAST;
} | {
    kind: typeof FormulaNodeKind.Array;
    rows: FormulaAST[][];
} | {
    kind: typeof FormulaNodeKind.Missing;
} | {
    kind: typeof FormulaNodeKind.Cell;
    row: number;
    col: number;
    absRow: boolean;
    absCol: boolean;
} | {
    kind: typeof FormulaNodeKind.Spill;
    reference: Extract<FormulaAST, {
        kind: typeof FormulaNodeKind.Cell | typeof FormulaNodeKind.WorkbookCell;
    }>;
} | {
    kind: typeof FormulaNodeKind.Range;
    start: [number, number];
    end: [number, number];
    absStartRow: boolean;
    absStartCol: boolean;
    absEndRow: boolean;
    absEndCol: boolean;
} | {
    kind: typeof FormulaNodeKind.WorkbookCell;
    sheetName: string;
    row: number;
    col: number;
    absRow: boolean;
    absCol: boolean;
} | {
    kind: typeof FormulaNodeKind.WorkbookRange;
    wholeColumns?: true;
    sheetName: string;
    start: [number, number];
    end: [number, number];
    absStartRow: boolean;
    absStartCol: boolean;
    absEndRow: boolean;
    absEndCol: boolean;
} | {
    kind: typeof FormulaNodeKind.ColumnRange;
    startCol: number;
    endCol: number;
    absStartCol: boolean;
    absEndCol: boolean;
} | {
    kind: typeof FormulaNodeKind.RowRange;
    startRow: number;
    endRow: number;
    absStartRow: boolean;
    absEndRow: boolean;
} | {
    kind: typeof FormulaNodeKind.Call;
    name: string;
    args: FormulaAST[];
} | {
    kind: typeof FormulaNodeKind.Invoke;
    callee: FormulaAST;
    args: FormulaAST[];
} | {
    kind: typeof FormulaNodeKind.Binary;
    op: BinaryOp;
    left: FormulaAST;
    right: FormulaAST;
} | {
    kind: typeof FormulaNodeKind.Unary;
    op: UnaryOp;
    operand: FormulaAST;
};

/** CUBE member or tuple identity with its display caption. */
interface FormulaCubeMemberValue {
    readonly kind: 'cube-member';
    readonly connection: string;
    readonly expression: string;
    readonly caption: string;
}

/** CUBE set identity with its display caption. */
interface FormulaCubeSetValue {
    readonly kind: 'cube-set';
    readonly connection: string;
    readonly expression: string;
    readonly caption: string;
    readonly count?: number;
}

/** Stable source kinds for resolved formula ranges. */
declare const FormulaRangeSourceKind: {
    readonly CurrentSheet: "currentSheet";
    readonly WorkbookSheet: "workbookSheet";
};
/** Type contract carried by the canonical FormulaRangeSourceKind value. */
type FormulaRangeSourceKind = (typeof FormulaRangeSourceKind)[keyof typeof FormulaRangeSourceKind];

/** Source owner for a resolved formula range. */
type FormulaRangeSource = {
    kind: typeof FormulaRangeSourceKind.CurrentSheet;
} | {
    kind: typeof FormulaRangeSourceKind.WorkbookSheet;
    sheetName: string;
};

/** Concrete finite range resolved against sheet bounds. */
interface ResolvedFormulaRange {
    readonly source: FormulaRangeSource;
    readonly startRow: number;
    readonly startCol: number;
    readonly endRow: number;
    readonly endCol: number;
}

/** Reference identity returned by reference-preserving functions. */
interface FormulaReferenceValue {
    readonly kind: 'reference';
    readonly reference: ResolvedFormulaRange;
}

/** Tuple expression preserving the identity of its items. */
interface FormulaTupleValue {
    readonly kind: 'tuple';
    readonly items: readonly FormulaValue[];
}

/** Scalar, collection, error, or reference result produced by formulas. */
type FormulaValue = null | number | string | boolean | FormulaText | FormulaError | FormulaReferenceValue | FormulaTupleValue | FormulaCubeMemberValue | FormulaCubeSetValue | FormulaValue[];

/** A function argument that intentionally retains reference identity. */
interface FormulaReferenceArgument {
    readonly kind: 'reference';
    readonly reference: ResolvedFormulaRange;
}

/** Function argument preserving lazy reference and expression semantics. */
type FormulaArg = {
    kind: 'value';
    value: FormulaValue;
    sourceKind?: FormulaNodeKind;
    sourceAst?: FormulaAST;
} | {
    kind: 'expression';
    ast: FormulaAST;
} | {
    kind: 'missing';
} | {
    kind: typeof FormulaNodeKind.Cell;
    row: number;
    col: number;
} | {
    kind: typeof FormulaNodeKind.Range;
    start: [number, number];
    end: [number, number];
} | {
    kind: typeof FormulaNodeKind.WorkbookCell;
    sheetName: string;
    row: number;
    col: number;
} | {
    kind: typeof FormulaNodeKind.WorkbookRange;
    sheetName: string;
    start: [number, number];
    end: [number, number];
} | {
    kind: typeof FormulaNodeKind.ColumnRange;
    startCol: number;
    endCol: number;
} | {
    kind: typeof FormulaNodeKind.RowRange;
    startRow: number;
    endRow: number;
} | FormulaReferenceArgument;

/** One range cell with optional visibility and source metadata. */
interface FormulaRangeCell {
    readonly row: number;
    readonly col: number;
    readonly value: FormulaValue;
    readonly hidden?: boolean;
    readonly filtered?: boolean;
    readonly source?: 'empty' | 'value' | 'formula';
    readonly formulaName?: string;
}

/** Options passed to locale-aware formula date/time parsers. */
interface FormulaDateTimeParseOptions {
    readonly currentDateTime?: number;
}

/** Parsed Excel-compatible date/time serial and source components. */
interface FormulaDateTimeParseResult {
    readonly serial: number;
    readonly hasDate: boolean;
    readonly hasTime: boolean;
}

/** Locale-specific AM/PM token. */
interface FormulaDateTimeMeridiemSymbol {
    readonly text: string;
    readonly period: 'am' | 'pm';
}

/** Locale-specific month-name token. */
interface FormulaDateTimeMonthSymbol {
    readonly text: string;
    readonly month: number;
}

/** Locale-specific date-unit tokens. */
interface FormulaDateTimeUnitSymbols {
    readonly year?: readonly string[];
    readonly month?: readonly string[];
    readonly day?: readonly string[];
}

/** Locale-specific symbols consumed by the shared date/time parser. */
interface FormulaDateTimeSymbols {
    readonly months?: readonly FormulaDateTimeMonthSymbol[];
    readonly meridiems?: readonly FormulaDateTimeMeridiemSymbol[];
    readonly units?: FormulaDateTimeUnitSymbols;
}

/** Locale-specific date/time parsing and formatting used by formulas. */
interface FormulaDateTimeLocale {
    readonly locale: string;
    readonly symbols?: FormulaDateTimeSymbols;
    parseDateTime(value: unknown, options?: FormulaDateTimeParseOptions): FormulaDateTimeParseResult | null;
    formatDateTime(serial: number, pattern?: string): string;
}

/** Workbook date serial systems supported by formula evaluation. */
declare const FormulaDateSystem: {
    readonly Excel1900: 1900;
    readonly Excel1904: 1904;
};
type FormulaDateSystem = typeof FormulaDateSystem[keyof typeof FormulaDateSystem];

/** Locale-specific byte and width transforms for legacy text functions. */
interface FormulaTextLocale {
    readonly locale: string;
    readonly currencySymbol?: string;
    formatCurrency?(number: number, decimals: number): string;
    byteLength(text: string): number;
    sliceByBytes(text: string, startByte: number, byteLength: number): string;
    findByBytes(text: string, search: string, startByte: number, caseSensitive: boolean): number;
    replaceByBytes(text: string, startByte: number, byteLength: number, replacement: string): string;
    toHalfWidth?(text: string): string;
    toFullWidth?(text: string): string;
    toJis?(text: string): string;
    compareText?(left: string, right: string): number;
    characterFromCode?(code: number): string | undefined;
    characterCode?(text: string): number;
    calculationModeLabel?(mode: 'Automatic' | 'Manual'): string;
}

/** Value transition for one formula-visible cell. */
interface CellChange {
    key: CellKey;
    row: number;
    col: number;
    oldVal: FormulaValue;
    newVal: FormulaValue;
}

/** Typed identity for one synchronous service view consumed by formulas. */
interface FormulaExternalServiceDefinition<T> {
    readonly id: string;
    readonly type?: T;
    readonly subscribeInvalidation?: (service: T, listener: () => void) => () => void;
}

/** Read-only external-service view exposed during formula evaluation. */
interface FormulaExternalServiceReader {
    get<T>(definition: FormulaExternalServiceDefinition<T>): T | undefined;
}

/** Host-neutral execution budget for formula evaluation. */
interface FormulaEvaluationBudget {
    readonly maxSteps: number;
    consumeStep(): boolean;
}

/** Lexical scope for formula-local names. */
interface FormulaEvaluationScope {
    readonly parent?: FormulaEvaluationScope;
    get(name: string): FormulaValue | undefined;
    set(name: string, value: FormulaValue): void;
}

/** Origin of a persisted cell, kept distinct from its calculated value. */
type FormulaCellSource = 'empty' | 'value' | 'formula';

/** Platform-neutral identity of one cell visible to formula evaluation. */
interface FormulaMetadataCellReference {
    readonly row: number;
    readonly col: number;
    readonly sheetName?: string;
}

/** Read-only cell facts consumed by information formulas. */
interface FormulaCellMetadata {
    readonly reference: FormulaMetadataCellReference;
    readonly source: FormulaCellSource;
    readonly value: FormulaValue;
    readonly formula?: string;
    readonly numberFormat?: string;
    readonly labelPrefix?: string;
    readonly locked?: boolean;
    readonly width?: number;
}

/** Optional host facts exposed without leaking platform-native APIs. */
interface FormulaEnvironmentMetadata {
    readonly operatingSystem?: string;
    readonly version?: string;
    readonly system?: string;
    readonly calculationMode?: 'Automatic' | 'Manual';
    readonly directory?: string;
}

/** Stable workbook sheet identity and one-based display position. */
interface FormulaSheetMetadata {
    readonly id: string;
    readonly name: string;
    readonly index: number;
    readonly visible?: boolean;
}

/** Read-only workbook facts consumed by information formulas. */
interface FormulaWorkbookMetadata {
    readonly currentSheetId?: string;
    readonly currentSheetName?: string;
    readonly sheets: readonly FormulaSheetMetadata[];
}

/** Host-owned, synchronous metadata projection consumed during formula evaluation. */
interface FormulaMetadataReader {
    readCell(reference: FormulaMetadataCellReference): FormulaCellMetadata | undefined;
    readWorkbook?(): FormulaWorkbookMetadata | undefined;
    readEnvironment?(): FormulaEnvironmentMetadata | undefined;
    readVisibleOrigin?(): FormulaMetadataCellReference | undefined;
}

/** Position of the formula currently being evaluated. */
interface FormulaCellPosition {
    readonly row: number;
    readonly col: number;
    readonly sheetId?: string;
    readonly sheetName?: string;
}

/** Callback used to publish dynamic formula dependency edges. */
type FormulaDynamicDependencyRegistrar = (reference: ResolvedFormulaRange) => void;

/** Reference notation accepted by a reference resolver. */
type FormulaReferenceStyle = 'A1' | 'R1C1';

/** Options used when resolving text, names, or dynamic references. */
interface FormulaReferenceResolutionOptions {
    readonly style?: FormulaReferenceStyle;
    readonly currentCell?: FormulaCellPosition;
}

/** Host-owned resolver for names and text references. */
interface FormulaReferenceResolver {
    resolve(referenceText: string, options?: FormulaReferenceResolutionOptions): ResolvedFormulaRange | FormulaError;
}

/** Host-neutral hyperlink result projected by a formula renderer. */
interface FormulaHyperlinkResult {
    readonly kind: 'hyperlink';
    readonly target: string;
    readonly label: string;
}

/** Host-neutral image resource returned by an image loader. */
interface FormulaImageResource {
    readonly assetId: string;
    readonly source: string;
    readonly intrinsicWidth?: number;
    readonly intrinsicHeight?: number;
}

/** Host-neutral image result projected by a formula renderer. */
interface FormulaImageResult {
    readonly kind: 'image';
    readonly resource: FormulaImageResource;
    readonly altText?: string;
    readonly sizing?: number;
    readonly height?: number;
    readonly width?: number;
}

/** Host-neutral result projected by a formula cell renderer. */
type FormulaRichResult = FormulaHyperlinkResult | FormulaImageResult;

/**
 * Aggregation cache interface.
 *
 * Provides incremental computation support for aggregate functions such as
 * SUM and COUNT over large ranges.
 *
 * How it works:
 * - The first SUM(A1:Z100000) scan traverses the full range and caches the result.
 * - Later cell changes apply incremental updates: newSum = oldSum - oldVal + newVal.
 * - Complexity drops from O(N) to O(1).
 *
 * Default implementation: AggregationCache (sear-formula-engine-ts)
 * Replaceable implementation: WasmAggregationCache (future sear-formula-engine-wasm)
 */

/** Public contract for IAggregationCache. */
interface IAggregationCache {
    /** Binds cache writes to the owning editor command dispatch after initialization. */
    enforceCommandBoundary(isCommandExecuting: () => boolean): void;
    /**
     * Gets the SUM for a range.
     *
     * Cache hit returns directly in O(1). Cache miss requires a full O(N) scan
     * on the first call.
     *
     * Called by FormulaEvaluator while evaluating SUM, not exposed directly to users.
     *
     * @param startRow Start row (0-based).
     * @param startCol Start column (0-based).
     * @param endRow End row (0-based).
     * @param endCol End column (0-based).
     */
    getSum(startRow: number, startCol: number, endRow: number, endCol: number): number;
    /** Stores a successfully calculated SUM for a rectangular range. */
    setSum(startRow: number, startCol: number, endRow: number, endCol: number, sum: number): void;
    /** Stores a successfully calculated COUNT for a rectangular range. */
    setCount(startRow: number, startCol: number, endRow: number, endCol: number, count: number): void;
    /**
     * Gets the COUNT for a range, meaning the number of numeric cells.
     *
     * Uses the same cache and incremental strategy as getSum.
     */
    getCount(startRow: number, startCol: number, endRow: number, endCol: number): number;
    /**
     * Notifies the cache that one cell value changed.
     *
     * Finds every cached range covering the cell and updates incrementally:
     * - newSum = oldSum - oldVal + newVal
     * - FormulaError oldVal/newVal values are treated as non-numeric and do not affect sum.
     *
     * @param row Changed row (0-based).
     * @param col Changed column (0-based).
     * @param oldVal Previous value.
     * @param newVal New value.
     */
    onCellChanged(row: number, col: number, oldVal: FormulaValue, newVal: FormulaValue): void;
    /**
     * Notifies the cache that rows or columns were inserted or deleted.
     *
     * Structural changes invalidate all range caches because range coordinates
     * have changed, so the cache must be cleared.
     */
    onStructureChanged(): void;
    /** Clears all caches. */
    clear(): void;
}
declare namespace IAggregationCache {
    const symbol: unique symbol;
}

/** Read-only provider for the formula source text shown while editing. */
interface IFormulaSourceProvider {
    /**
     * Gets the formula source that should be presented to the user for one cell.
     *
     * Providers may return undefined when they do not own the queried cell. The
     * default sheet formula provider returns the persisted formula text, while
     * workbook-aware providers can return display text formatted from stable
     * workbook bindings and the current sheet names.
     */
    getFormulaSource(row: number, col: number): string | undefined;
}
declare namespace IFormulaSourceProvider {
    /** DI token for resolving IFormulaSourceProvider. */
    const symbol: unique symbol;
}

/** Host-provided services and data readers used during formula evaluation. */
interface EvalContext {
    arrayFormulaMode?: 'dynamic' | 'legacy';
    currentCell?: FormulaCellPosition;
    /** True only while evaluating the outermost function call in a formula cell. */
    rootFormulaCall?: boolean;
    /** Captures a rich result for the outermost formula call. */
    publishRichResult?(result: FormulaRichResult | undefined): void;
    forFormulaCell?(cell: FormulaCellPosition): EvalContext;
    referenceResolver?: FormulaReferenceResolver;
    readReference?(reference: ResolvedFormulaRange): FormulaValue;
    registerDynamicDependency?: FormulaDynamicDependencyRegistrar;
    formulaSource?: IFormulaSourceProvider;
    scope?: FormulaEvaluationScope;
    budget?: FormulaEvaluationBudget;
    metadata?: FormulaMetadataReader;
    xmlXPath?: XmlXPathEvaluator;
    externalServices?: FormulaExternalServiceReader;
    aggregationCache?: IAggregationCache;
    isCellInBounds(row: number, col: number): boolean;
    getSheetShape?(): [rowCount: number, colCount: number];
    getCellValue(row: number, col: number): FormulaValue;
    /** Reads the complete result at a dynamic-array anchor for the postfix # operator. */
    getSpillValue?(row: number, col: number, sheetName?: string): FormulaValue | undefined;
    /** Returns the referenced sheet dimensions for whole-column expressions. */
    getWorkbookSheetShape?(sheetName: string): readonly [number, number] | undefined;
    getWorkbookCellValue?(sheetName: string, row: number, col: number): FormulaValue;
    evaluateFormula?(ast: FormulaAST, scope?: FormulaEvaluationScope): FormulaValue;
    iterateRange(startRow: number, startCol: number, endRow: number, endCol: number): Iterable<FormulaValue>;
    iterateRangeCells?(startRow: number, startCol: number, endRow: number, endCol: number): Iterable<FormulaRangeCell>;
    iterateWorkbookRange?(sheetName: string, startRow: number, startCol: number, endRow: number, endCol: number): Iterable<FormulaValue>;
    iterateWorkbookRangeCells?(sheetName: string, startRow: number, startCol: number, endRow: number, endCol: number): Iterable<FormulaRangeCell>;
    evaluateArrayFormula?(ast: FormulaAST, scope?: FormulaEvaluationScope): FormulaValue;
    isCellOccupied?(row: number, col: number): boolean;
    random?(): number;
    currentDateTime?(): number;
    dateSystem?: FormulaDateSystem;
    dateTimeLocale?: FormulaDateTimeLocale;
    textLocale?: FormulaTextLocale;
    phoneticReader?: FormulaPhoneticReader;
    languageService?: FormulaLanguageService;
}

/** Coarse argument kinds stable across formula-engine implementations. */
type FormulaFunctionArgumentKind = 'any' | 'number' | 'text' | 'boolean' | 'cell' | 'range' | 'array' | 'reference' | 'function' | 'rich';

/** One function parameter exposed to formula-authoring tools. */
interface FormulaFunctionParameterDescriptor {
    readonly name: string;
    readonly description: string;
    readonly optional?: boolean;
    readonly repeating?: boolean;
    readonly accepts?: readonly FormulaFunctionArgumentKind[];
}

/** Versioned presentation-neutral formula function metadata. */
interface FormulaFunctionDescriptor {
    readonly version: 1;
    readonly summary: string;
    readonly category: string;
    readonly example: string;
    readonly parameters: readonly FormulaFunctionParameterDescriptor[];
    /** Authoritative lower argument bound. Omit when a signature is illustrative only. */
    readonly minArguments?: number;
    /** Authoritative upper argument bound. Omit for variadic or illustrative signatures. */
    readonly maxArguments?: number;
    readonly returnKind?: 'scalar' | 'array' | 'scalar-or-array';
    readonly externalServices?: readonly string[];
}

/** Runtime contract implemented by built-in and third-party formula functions. */
interface FormulaFunction {
    name: string;
    descriptor?: FormulaFunctionDescriptor;
    /** Default display format when this function is the formula's outermost call. */
    defaultCellFormat?: CellFormat;
    volatile?: boolean;
    /** Re-evaluate when the first visible cell changes. */
    volatileOnViewport?: boolean;
    lazy?: boolean;
    /** Pass reference coordinates to the function even when outside the host's materialized sheet shape. */
    allowReferencesOutsideHostShape?: boolean;
    namedConstants?: Readonly<Record<string, FormulaValue>>;
    evaluate(args: FormulaArg[], context: EvalContext): FormulaValue;
    incrementalUpdate?(prevResult: FormulaValue, changedCells: CellChange[], args: FormulaAST[], context: EvalContext): FormulaValue;
}

/** Formula dependency preserving cell and range reference semantics. */
type Dependency = {
    kind: typeof FormulaNodeKind.Cell;
    row: number;
    col: number;
} | {
    kind: typeof FormulaNodeKind.Range;
    start: [number, number];
    end: [number, number];
} | {
    kind: typeof FormulaNodeKind.WorkbookCell;
    sheetName: string;
    row: number;
    col: number;
} | {
    kind: typeof FormulaNodeKind.WorkbookRange;
    sheetName: string;
    start: [number, number];
    end: [number, number];
} | {
    kind: typeof FormulaNodeKind.ColumnRange;
    startCol: number;
    endCol: number;
} | {
    kind: typeof FormulaNodeKind.RowRange;
    startRow: number;
    endRow: number;
};

/**
 * Read-only provider for calculated formula results.
 *
 * Rendering and other consumers use this interface to read per-client derived
 * formula values without depending on a concrete formula plugin implementation.
 */
interface IFormulaResultProvider {
    /**
     * Gets the calculated result for a formula anchor or one of its dynamic-array spill cells.
     * @param row - Row index (0-based).
     * @param col - Column index (0-based).
     * @returns FormulaValue, or undefined when not calculated or not a formula cell.
     */
    getFormulaResult(row: number, col: number): FormulaValue | undefined;
    /** Derived format for a numeric formula result; explicit cell formatting takes precedence. */
    getFormulaResultFormat?(row: number, col: number): CellFormat | undefined;
    /**
     * Visits calculated result coordinates in an inclusive range. Providers that
     * project results into cells without persisted data must implement this so
     * range consumers can discover those cells without probing empty positions.
     */
    forEachFormulaResultInRange?(startRow: number, startColumn: number, endRow: number, endColumn: number, visit: (row: number, column: number) => void): void;
}
declare namespace IFormulaResultProvider {
    /** DI token for resolving IFormulaResultProvider. */
    const symbol: unique symbol;
}

/** Read-only provider for non-text visual results produced by formula cells. */
interface IFormulaRichResultProvider {
    getFormulaRichResult(row: number, col: number): FormulaRichResult | undefined;
}
declare namespace IFormulaRichResultProvider {
    const symbol: unique symbol;
}

/** Read-only formula status snapshot for one sheet cell. */
interface FormulaCellStatus {
    readonly row: number;
    readonly col: number;
    readonly isFormulaCell: boolean;
    readonly formula: string | undefined;
    readonly result: FormulaValue | undefined;
    readonly errorCode: ErrorCode | undefined;
    readonly dirty: boolean;
    readonly dependencies: readonly Dependency[];
    readonly dependents: readonly CellKey[];
}

/** Editor-local locale provider consumed by formula evaluation hosts. */
interface IFormulaLocaleProvider {
    /** Returns the current date/time locale strategy for formula functions. */
    getDateTimeLocale(): FormulaDateTimeLocale;
    /** Returns the current text byte/width locale strategy for formula functions. */
    getTextLocale?(): FormulaTextLocale;
}
declare namespace IFormulaLocaleProvider {
    /** DI token for resolving IFormulaLocaleProvider. */
    const symbol: unique symbol;
}

/** Optional editor-local providers for metadata- and service-backed text formulas. */
interface IFormulaTextServiceProvider {
    enforceCommandBoundary?(isCommandExecuting: () => boolean, dispatchRemoval: (id: number) => void): void;
    unregisterRegistration?(id: number): boolean;
    getPhoneticReader?(): FormulaPhoneticReader | undefined;
    getLanguageService?(): FormulaLanguageService | undefined;
    registerPhoneticReader?(reader: FormulaPhoneticReader): () => void;
    registerLanguageService?(service: FormulaLanguageService): () => void;
    subscribeInvalidation?(listener: () => void): () => void;
}
declare namespace IFormulaTextServiceProvider {
    /** DI token for host adapters that supply text-formula services. */
    const symbol: unique symbol;
}

/** Editor-owned registry used by hosts to publish services and cache invalidation. */
interface IFormulaExternalServiceProvider extends FormulaExternalServiceReader {
    enforceCommandBoundary(isCommandExecuting: () => boolean, dispatchRemoval: (id: number) => void): void;
    enforceTeardownBoundary(ownerToken: object): void;
    unregisterRegistration(id: number): boolean;
    register<T>(definition: FormulaExternalServiceDefinition<T>, service: T): () => void;
    invalidate<T>(definition: FormulaExternalServiceDefinition<T>): void;
    subscribeInvalidation(listener: (serviceIds: readonly string[]) => void): () => void;
    destroy(ownerToken?: object): void;
}
declare namespace IFormulaExternalServiceProvider {
    const symbol: symbol;
}

/**
 * Function registry interface.
 *
 * Manages all available formula functions such as SUM, AVERAGE, and IF.
 * Formula evaluation looks up the corresponding FormulaFunction by name.
 *
 * Default implementation: FunctionRegistry (sear-formula-engine-ts)
 */

/** Public contract for IFunctionRegistry. */
interface IFunctionRegistry {
    /** Requires post-initialization writes to occur during the owning editor's command dispatch. */
    enforceCommandBoundary(isCommandExecuting: () => boolean, dispatchRemoval: (id: number) => void): void;
    /** Removes one tokenized registration; disposal may dispatch an owner command. */
    unregisterRegistration(id: number): boolean;
    /**
     * Registers a formula function.
     *
     * @param fn Function definition; name is stored in uppercase automatically.
     */
    register(fn: FormulaFunction): () => void;
    /**
     * Registers a group of formula functions and publishes one combined change notification.
     *
     * @param functions Function definitions in registration precedence order.
     */
    registerMany(functions: readonly FormulaFunction[]): () => void;
    /**
     * Gets a function definition by name.
     *
     * @param name Function name, case-insensitive.
     * @returns Function definition, or undefined when it is not registered.
     */
    get(name: string): FormulaFunction | undefined;
    /**
     * Checks whether a function has been registered.
     *
     * @param name Function name, case-insensitive.
     */
    has(name: string): boolean;
    /**
     * Lists all registered function names.
     *
     * @returns Function names in uppercase.
     */
    list(): string[];
    /** Subscribes to registrations and removals that can change formula results. */
    subscribe(listener: (functionNames: readonly string[]) => void): () => void;
}
declare namespace IFunctionRegistry {
    const symbol: unique symbol;
}

/** Distinguishes snapshot-backed state observations from event-only streams. */
declare const ObservationKind: {
    /** Stream with no current snapshot; subscribers receive only future events. */
    readonly Event: "event";
    /** Stream with a readable current snapshot plus future changes. */
    readonly State: "state";
};
/** Supported observation delivery models. */
type ObservationKind = (typeof ObservationKind)[keyof typeof ObservationKind];
/** Typed identity imported by publishers and consumers of one observation. */
interface ObservationDefinition<Value> {
    /** Stable globally unique id used for registration diagnostics. */
    readonly id: string;
    /** Delivery model that determines whether a current snapshot is available. */
    readonly kind: ObservationKind;
    /** Compile-time value carrier; never populated at runtime. */
    readonly valueType?: Value;
    /** Optional projection that prepares a value for observation subscribers. */
    detachValue?(value: Value): Value;
}
/** Definition for an event-only observation stream. */
interface EventObservationDefinition<Value> extends ObservationDefinition<Value> {
    /** Event observations have no current snapshot. */
    readonly kind: typeof ObservationKind.Event;
}
/** Definition for an observation stream backed by a current state snapshot. */
interface StateObservationDefinition<Value> extends ObservationDefinition<Value> {
    /** State observations expose a current snapshot. */
    readonly kind: typeof ObservationKind.State;
}
/** Produces future values for an event or state observation. */
interface ObservationSource<Value> {
    /** Registers a listener for future values and returns an idempotent disposer. */
    subscribe(listener: (value: Value) => void): () => void;
}
/** Produces a current snapshot plus future values for a state observation. */
interface StateObservationSource<Value> extends ObservationSource<Value> {
    /** Returns the current immutable state snapshot. */
    getSnapshot(): Value;
}

type ObservationListenerScope = <Value>(callback: () => Value) => Value;
/** Editor-local typed observation registry exposed to plugins and third-party hosts. */
declare class ObservationRegistry {
    #private;
    /** DI token for resolving the registry owned by one editor instance. */
    static readonly symbol: unique symbol;
    /** Creates a registry that reports isolated host listener failures through the platform. */
    constructor(platform?: Platform);
    /** Requires editor command dispatch for source registration changes after assembly. */
    enforceWriteBoundary(assertWrite: () => void, runListener?: ObservationListenerScope, detachValue?: (value: unknown, definition: ObservationDefinition<unknown>) => unknown): void;
    /** Registers an event-only source and returns an idempotent registration disposer. */
    register<Value>(definition: EventObservationDefinition<Value>, source: ObservationSource<Value>): () => void;
    /** Registers a state source and returns an idempotent registration disposer. */
    register<Value>(definition: StateObservationDefinition<Value>, source: StateObservationSource<Value>): () => void;
    /** Subscribes to a typed observation and returns an idempotent disposer. */
    subscribe<Value>(definition: ObservationDefinition<Value>, listener: (value: Value) => void): () => void;
    /** Returns the current snapshot for a state observation without subscribing. */
    getSnapshot<Value>(definition: StateObservationDefinition<Value>): Value;
    /** Returns whether an observation id is registered in this editor instance. */
    has(definition: ObservationDefinition<unknown> | string): boolean;
    /** Returns a stable snapshot of registered observation definitions sorted by id. */
    getRegisteredObservations(): readonly ObservationDefinition<unknown>[];
    /** Disposes every active host subscription and removes all registered sources. */
    destroy(): void;
}

/** Read-only view of editor-local runtime capabilities exposed to hosts. */
type SheetRuntimeCapabilityReader = RuntimeCapabilityReader;
/**
 * Registry for typed sheet runtime extension values.
 *
 * Third-party plugins use this registry to publish and consume capabilities
 * without mutating the runtime facade shape directly.
 */
declare class SheetRuntimeExtensionRegistry extends RuntimeCapabilityRegistry {
    constructor();
}

/** Neutral registration contract; concrete provider ordering belongs to the selected implementation. */
type SheetFormulaProviderRegistry<Provider> = Provider & {
    /** Registers an editor-local contribution and returns its owned disposer. */
    register(registration: {
        readonly provider: Provider /** Deterministic rule priority; later matching priorities override earlier values. */;
        readonly priority?: number;
    }): () => void;
};
/** State, command, query and service contracts available while an owner is configured. */
interface SheetPluginSetupRuntime {
    /** Editor-local registry of typed capabilities, without global mutable registrations. */
    readonly extensions: SheetRuntimeExtensionRegistry;
    /** Host-provided timing, scheduling and diagnostic operations. */
    readonly platform: Platform;
    /** Editor-local defaults and configuration contributions. */
    readonly config: ConfigEngine;
    /** Typed state and event subscriptions; listeners receive no mutation authority. */
    readonly observations: ObservationRegistry;
    /** Read-only typed queries over the latest committed state. */
    readonly queries: SheetQueryRegistry;
    /** Capture and restoration registry for detachable local state. */
    readonly session: SessionStateRegistry;
    /** Business state owners registered in this editor instance. */
    readonly plugins: PluginManager;
    /** Sparse Sheet state and neutral data-field projections. */
    readonly data: SheetDataEngine;
    /** Semantic cell appearance shared by automation, filtering and views. */
    readonly styles: SheetCellStyleReader;
    /** Semantic cell types, validation, display text and clipboard behavior. */
    readonly cells: {
        readonly catalog: CellTypeCatalog;
    };
    /** Formula functions, sources, results and external data capabilities. */
    readonly formula: {
        /** Editor-local formula function registry. */
        readonly functions: IFunctionRegistry;
        /** Metadata and cached external text services used by formula evaluation. */
        readonly textServices: IFormulaTextServiceProvider;
        /** Asynchronous external data services used by formula evaluation. */
        readonly externalServices: IFormulaExternalServiceProvider;
        /** Read-only calculated cell values supplied by registered providers. */
        readonly results: SheetFormulaProviderRegistry<IFormulaResultProvider>;
        /** Read-only rich or structured formula results. */
        readonly richResults: SheetFormulaProviderRegistry<IFormulaRichResultProvider>;
        /** Persisted formula-source projections used by editing and evaluation. */
        readonly sources: SheetFormulaProviderRegistry<IFormulaSourceProvider>;
        /** Host-provided XML parsing and XPath evaluation capability. */
        readonly xmlXPath: XmlXPathEvaluator;
        /** Host-provided asynchronous web-service transport. */
        readonly webService: WebServiceClient;
    };
    /** Local interaction state and its command-owned reducers. */
    readonly interaction: {
        /** The committed local interaction state store. */
        readonly store: SheetInteractionStore;
        /** Editor-local reducers for typed interaction actions. */
        readonly reducers: SheetInteractionReducerRegistry;
        /** Registered executors for staged command pipeline steps. */
        readonly pipelineSteps: PipelineStepExecutorRegistry;
    };
}
/** Neutral runtime available after the command dispatcher has been bound. */
interface SheetPluginRuntime extends SheetPluginSetupRuntime {
    /** The owning typed dispatcher through which state mutations are executed. */
    readonly commands: SheetCommandBus;
}
/** Service registration performed by a plugin's composition root. */
interface SheetPluginServiceContext {
    /** Editor-local dependency container available only during composition. */ readonly container: Container$1;
}
/** Configuration context containing neutral services only. */
interface SheetPluginSetupContext {
    /** Editor-local dependency container available only during composition. */
    readonly container: Container$1;
    /** Capabilities owned by the currently assembled editor instance. */
    readonly runtime: SheetPluginSetupRuntime;
}
/** Initialized context containing a bound dispatcher without exposing its executor. */
interface SheetPluginRuntimeContext extends SheetPluginSetupContext {
    /** Capabilities owned by the currently assembled editor instance. */
    readonly runtime: SheetPluginRuntime;
}
/** Sheet business extension independent of Core, input adapters and presentation. */
declare abstract class SheetPlugin<State> extends Plugin<State> implements PluginExtension<SheetCommandBus, ObservationRegistry, SessionStateRegistry, SheetRuntimeExtensionRegistry, SheetQueryRegistry> {
    /** Registers editor-local dependencies before this contribution is constructed. */
    static registerServices?(context: SheetPluginServiceContext): void;
    /** True for state changes that leave the underlying Sheet content scene unchanged. */
    readonly interactionOnly?: boolean;
    /** Captures a reader of cells where formula arrays cannot spill. */
    createFormulaSpillObstacleReader?(): (row: number, column: number) => boolean;
    /** Contributes semantic cell styles without supplying drawing nodes or native input. */
    registerCellStyles?(registry: SheetCellStyleRegistry, defaults: SheetCellStyleDefaults): void;
    /** Registers typed commands; subsequent mutations run through the owning command bus. */
    registerCommands?(commands: SheetCommandBus): void;
    /** Registers read-only projections without granting mutation authority to callers. */
    registerQueries?(queries: SheetQueryRegistry): void;
    /** Contributes atomic projections for cell-range moves. */
    registerRangeMoves?(registry: SheetRangeMoveRegistry): void;
    /** Contributes projections for row and column structural changes. */
    registerStructureMoves?(registry: SheetStructureMoveRegistry): void;
    /** Contributes feature-owned formatting to copy, clear and paste operations. */
    registerFormatTransfers?(registry: SheetFormatTransferRegistry): void;
    /** Contributes feature-owned cell data to clipboard transfers. */
    registerClipboardTransfers?(registry: SheetClipboardTransferRegistry): void;
    /** Registers state or event sources whose subscriptions are owned by this editor. */
    registerObservations?(observations: ObservationRegistry): void;
    /** Registers detachable local session state separately from durable document content. */
    registerSessionState?(registry: SessionStateRegistry): void;
    /** Publishes editor-local typed capabilities for other extensions. */
    registerCapabilities?(registry: SheetRuntimeExtensionRegistry): void;
    /** Connects editor-local capabilities during assembly before startup. */
    configure?(context: SheetPluginSetupContext): void;
    /** Completes setup after command, query and observation registrations are available. */
    initialize?(context: SheetPluginRuntimeContext): void;
    /** Starts lifecycle-owned subscriptions after initialization succeeds. */
    start?(context: SheetPluginRuntimeContext): void;
    /** Releases state-owner subscriptions during editor teardown. */
    onEditorDestroy?(context: SheetPluginRuntimeContext): void;
}
/** Injectable state-plugin implementation selected by an assembly. */
interface SheetPluginImplementation<TPlugin extends SheetPlugin<unknown>> {
    new (...args: never[]): TPlugin;
    /** Dependency injection token for this editor-local implementation. */
    readonly symbol: symbol;
    /** Registers editor-local dependencies before this contribution is constructed. */
    registerServices?(context: SheetPluginServiceContext): void;
}

/** Reads composed semantic appearance without constructing a view. */
declare const ReadSheetCellStyleQuery: SheetQueryDefinition<readonly [number, number], Readonly<SheetCellStyle>>;

/** The command, query and subscription protocol of an independently owned Sheet. */
interface SheetCommandClient {
    readonly commands: SheetCommandBus;
    readonly queries: SheetQueryRegistry;
    readonly observations: ObservationRegistry;
}

/** Host-facing Sheet business client, independent of its presentation and assembly. */
interface SheetEditor extends SheetCommandClient {
    /** Reads explicitly published editor-owned capabilities. */
    readonly services: SheetRuntimeCapabilityReader;
    /** Releases the runtime and all owned subscriptions. */
    destroy(): void;
}

/** Per-cell format settings used when worksheet protection is enabled. */
interface SheetCellProtection {
    readonly locked: boolean;
    readonly hidden: boolean;
}

/**
 * Sparse horizontal-alignment matrix whose absent cells resolve to left alignment.
 *
 * Only non-left values are persisted. This keeps alignment state proportional
 * to user overrides, while retaining a stable left-aligned default for every
 * cell in the declared sheet shape. Explicit default values in serialized
 * input are compacted while materializing the sparse matrix.
 */
declare class AlignmentMatrix extends CSRMatrix<string> {
    /** Default horizontal alignment returned for cells without an explicit override. */
    static readonly defaultAlignment = SheetHorizontalAlignment.Left;
    /**
     * Creates an alignment matrix and compacts explicit left-alignment entries.
     * @param data - Optional serialized CSR entries from persisted state.
     * @param shape - Declared row and column count; empty cells resolve to left alignment.
     */
    constructor(data?: CSRMatrixData<string>, shape?: [number, number]);
    /**
     * Stores an explicit non-default override, or removes the entry when left alignment is requested.
     * @param row - Zero-based row receiving the override.
     * @param col - Zero-based column receiving the override.
     * @param value - Requested horizontal alignment.
     * @returns This matrix after the sparse update.
     */
    addItem(row: number, col: number, value: string): this;
}

/** Sparse vertical-alignment matrix whose absent cells resolve to centered alignment. */
declare class VerticalAlignmentMatrix extends CSRMatrix<string> {
    /** Default vertical alignment returned for cells without an explicit override. */
    static readonly defaultAlignment = SheetVerticalAlignment.Center;
    /** Creates a matrix and compacts explicit default-alignment entries. */
    constructor(data?: CSRMatrixData<string>, shape?: [number, number]);
    /** Stores an explicit non-default override, or removes it for centered alignment. */
    addItem(row: number, col: number, value: string): this;
}

/** Type contract for HexColor. */
type HexColor = `#${string}`;

/** A persisted cell fill color represented as a CSS-compatible hexadecimal color. */
type SheetCellFill = HexColor;
/** Sparse cell-fill matrix. An absent cell has no fill. */
declare class CellFillMatrix extends CSRMatrix<SheetCellFill | null> {
    /** Creates a sparse cell-fill matrix from serialized CSR data. */
    constructor(data?: Readonly<CSRMatrixData<string | null>>, shape?: [number, number]);
    /** Stores a fill color. Null is represented by removing the sparse entry. */
    setItem(row: number, col: number, value: SheetCellFill | null): this;
    /** Stores a fill color through the CSR API, removing the entry for null. */
    addItem(row: number, col: number, value: SheetCellFill | null): this;
}

/** Public command for setting or clearing cell fill in a range. */
declare const SetRangeCellFillCommand: SheetCommandDefinition<SheetSetRangeCellFillInput, SheetCommandResult>;
/** Public input for setting or clearing cell fill in a range. */
type SheetCellFillRangeEdit = SheetRangeInput & {
    readonly fill: SheetCellFill | null;
};
/** An ordered batch of independently styled ranges. */
interface SheetSetRangeCellFillInput {
    readonly fills: readonly SheetCellFillRangeEdit[];
}

declare const CellHighlightKind: {
    readonly Value: "value";
    readonly Text: "text";
    readonly Duplicate: "duplicate";
    readonly Unique: "unique";
    readonly Empty: "empty";
    readonly NotEmpty: "notEmpty";
    readonly Error: "error";
    readonly NotError: "notError";
    readonly Top: "top";
    readonly Bottom: "bottom";
    readonly AboveAverage: "aboveAverage";
    readonly BelowAverage: "belowAverage";
};
type CellHighlightKind = (typeof CellHighlightKind)[keyof typeof CellHighlightKind];
declare const CellHighlightValueOperator: {
    readonly Between: "between";
    readonly NotBetween: "notBetween";
    readonly Equal: "equal";
    readonly NotEqual: "notEqual";
    readonly Greater: "greater";
    readonly GreaterOrEqual: "greaterOrEqual";
    readonly Less: "less";
    readonly LessOrEqual: "lessOrEqual";
};
type CellHighlightValueOperator = (typeof CellHighlightValueOperator)[keyof typeof CellHighlightValueOperator];
declare const CellHighlightTextOperator: {
    readonly StartsWith: "startsWith";
    readonly EndsWith: "endsWith";
    readonly Contains: "contains";
    readonly NotContains: "notContains";
};
type CellHighlightTextOperator = (typeof CellHighlightTextOperator)[keyof typeof CellHighlightTextOperator];
declare const CellHighlightStyle: {
    readonly RedFill: "redFill";
    readonly YellowFill: "yellowFill";
    readonly GreenFill: "greenFill";
    readonly RedBorder: "redBorder";
    readonly RedText: "redText";
};
type CellHighlightStyle = (typeof CellHighlightStyle)[keyof typeof CellHighlightStyle];
interface CellHighlightCondition {
    readonly kind: CellHighlightKind;
    readonly operator?: CellHighlightValueOperator | CellHighlightTextOperator;
    readonly value?: string;
    readonly secondValue?: string;
    readonly count?: number;
    readonly percent?: boolean;
    readonly includeEqual?: boolean;
}
/** One conditional rule stored at its range's top-left matrix cell. */
interface CellHighlightRule {
    /** Optional formula predicate, relative to the first area of a multi-range rule. */
    readonly predicate?: {
        readonly formula: string;
        readonly origin: readonly [number, number];
    };
    readonly appearance?: {
        readonly fill?: string;
        readonly textColor?: string;
        readonly stroke?: string;
    };
    readonly stopIfTrue?: boolean;
    readonly id: string;
    readonly priority: number;
    readonly endRow: number;
    readonly endColumn: number;
    readonly condition: CellHighlightCondition;
    readonly style: CellHighlightStyle;
}

/** Sparse range anchors owned by the CellHighlightRule feature. */
declare class CellHighlightMatrix extends RangeRuleMatrix<CellHighlightRule> {
    constructor(data?: Readonly<CSRMatrixData<CellHighlightRule[] | null>>, shape?: [number, number]);
    protected validateRule(rule: CellHighlightRule, row: number, column: number, shape: number[]): void;
    protected copyRule(rule: CellHighlightRule): CellHighlightRule;
}

/** Supported validation value families. */
declare const DataValidationKind: {
    readonly Dropdown: "dropdown";
    readonly Number: "number";
    readonly Date: "date";
    readonly Text: "text";
    readonly Person: "person";
    readonly Checkbox: "checkbox";
    readonly Progress: "progress";
    readonly Rating: "rating";
    readonly Document: "document";
    readonly Link: "link";
    readonly Image: "image";
    readonly Attachment: "attachment";
    readonly IdentityCard: "identityCard";
    readonly Phone: "phone";
    readonly Formula: "formula";
};
/** One supported validation value family. */
type DataValidationKind = (typeof DataValidationKind)[keyof typeof DataValidationKind];
/** Comparison operators shared by numeric, date, and text validation. */
declare const DataValidationOperator: {
    readonly Equal: "equal";
    readonly NotEqual: "notEqual";
    readonly Greater: "greater";
    readonly GreaterOrEqual: "greaterOrEqual";
    readonly Less: "less";
    readonly LessOrEqual: "lessOrEqual";
    readonly Between: "between";
    readonly NotBetween: "notBetween";
    readonly StartsWith: "startsWith";
    readonly EndsWith: "endsWith";
    readonly Contains: "contains";
    readonly NotContains: "notContains";
};
/** One comparison operator for a validation condition. */
type DataValidationOperator = (typeof DataValidationOperator)[keyof typeof DataValidationOperator];
/** Whether text validation compares content or character count. */
declare const DataValidationTextMode: {
    readonly Content: "content";
    readonly Length: "length";
};
/** Text comparison mode stored with a rule. */
type DataValidationTextMode = (typeof DataValidationTextMode)[keyof typeof DataValidationTextMode];
/** Action to take when an entered value does not satisfy a rule. */
declare const DataValidationInputPolicy: {
    readonly Reject: "reject";
    readonly Warn: "warn";
};
/** Invalid input policy stored with a rule. */
type DataValidationInputPolicy = (typeof DataValidationInputPolicy)[keyof typeof DataValidationInputPolicy];
/** Selection modes for dropdown validation. */
declare const DataValidationDropdownMode: {
    readonly Single: "single";
    readonly Multiple: "multiple";
};
/** Dropdown selection mode stored with a rule. */
type DataValidationDropdownMode = (typeof DataValidationDropdownMode)[keyof typeof DataValidationDropdownMode];
/** One displayable dropdown choice and its optional color. */
interface DataValidationOption {
    readonly label: string;
    readonly color?: string;
}
/** Type-specific settings used to evaluate a cell value. */
interface DataValidationCondition {
    readonly kind: DataValidationKind;
    readonly operator?: DataValidationOperator;
    readonly value?: string;
    readonly secondValue?: string;
    readonly integerOnly?: boolean;
    readonly textMode?: DataValidationTextMode;
    readonly dropdownMode?: DataValidationDropdownMode;
    readonly options?: readonly DataValidationOption[];
    readonly sourceRange?: {
        readonly start: readonly [number, number];
        readonly end: readonly [number, number];
    };
    readonly showDropdownArrow?: boolean;
    readonly formula?: string;
}
/** One independently editable rule stored at the top-left cell of its range. */
interface DataValidationRule {
    readonly id: string;
    readonly endRow: number;
    readonly endColumn: number;
    readonly condition: DataValidationCondition;
    readonly inputPolicy: DataValidationInputPolicy;
    readonly errorMessage?: string;
    readonly inputMessage?: string;
}

/** Sparse range anchors owned by the DataValidationRule feature. */
declare class DataValidationMatrix extends RangeRuleMatrix<DataValidationRule> {
    constructor(data?: Readonly<CSRMatrixData<DataValidationRule[] | null>>, shape?: [number, number]);
    protected validateRule(rule: DataValidationRule, row: number, column: number, shape: number[]): void;
    protected copyRule(rule: DataValidationRule): DataValidationRule;
}

/** Persisted filter modes owned by this plugin. */
declare const SheetFilterKind: {
    readonly Values: "values";
    readonly Condition: "condition";
    readonly Color: "color";
};
/** Supported filter rule kinds. */
type SheetFilterKind = (typeof SheetFilterKind)[keyof typeof SheetFilterKind];
/** Value categories supported by condition filters. */
declare const SheetFilterCategory: {
    readonly Number: "number";
    readonly Text: "text";
    readonly Date: "date";
};
/** A condition filter's value category. */
type SheetFilterCategory = (typeof SheetFilterCategory)[keyof typeof SheetFilterCategory];
/** Operators available to condition filters. */
declare const SheetFilterOperator: {
    readonly Equal: "equal";
    readonly NotEqual: "notEqual";
    readonly Greater: "greater";
    readonly GreaterEqual: "greaterEqual";
    readonly Less: "less";
    readonly LessEqual: "lessEqual";
    readonly Between: "between";
    readonly NotBetween: "notBetween";
    readonly StartsWith: "startsWith";
    readonly NotStartsWith: "notStartsWith";
    readonly EndsWith: "endsWith";
    readonly NotEndsWith: "notEndsWith";
    readonly Contains: "contains";
    readonly NotContains: "notContains";
};
/** A comparison operator supported by the filter plugin. */
type SheetFilterOperator = (typeof SheetFilterOperator)[keyof typeof SheetFilterOperator];
/** Cell visual properties available to color filters. */
declare const SheetFilterColorProperty: {
    readonly Fill: "fill";
    readonly Text: "textColor";
};
/** A cell visual property used by a color filter. */
type SheetFilterColorProperty = (typeof SheetFilterColorProperty)[keyof typeof SheetFilterColorProperty];
/** Serializable rule used to decide whether a row remains visible. */
type SheetFilterPredicate = {
    readonly kind: typeof SheetFilterKind.Values;
    readonly values: readonly string[];
    readonly excluded?: boolean;
} | {
    readonly kind: typeof SheetFilterKind.Condition;
    readonly category: SheetFilterCategory;
    readonly operator: SheetFilterOperator;
    readonly value: string;
    readonly secondValue?: string;
} | {
    readonly kind: typeof SheetFilterKind.Color;
    readonly property: SheetFilterColorProperty;
    readonly color: string | null;
};
/** A rule attached to one column within a filter range. */
interface SheetFilterColumnRule {
    /** Zero-based sheet column index. */
    readonly column: number;
    /** Predicate applied to values in the column. */
    readonly predicate: SheetFilterPredicate;
}
/** Document or private-session filter configuration for one sheet range. */
interface SheetFilterDefinition {
    /** Inclusive sheet coordinates covered by the filter. */
    readonly range: {
        readonly start: readonly [number, number];
        readonly end: readonly [number, number];
    };
    /** Active column predicates. */
    readonly rules: readonly SheetFilterColumnRule[];
    /** Whether the first row is always visible as a header. */
    readonly firstRowIsHeader: boolean;
    /** Whether this definition belongs to the current editor session. */
    readonly privateView: boolean;
}

/** One sparse anchor holds the current range and its column rules. */
declare class SheetFilterMatrix extends CSRMatrix<SheetFilterDefinition | null> {
    constructor(data?: CSRMatrixData<SheetFilterDefinition | null>);
    getItem(row: number, column: number): SheetFilterDefinition | null;
    addItem(row: number, column: number, value: SheetFilterDefinition | null): this;
    clone(): this;
}

/** Persisted line styles, shared by commands, rendering and hosts. */
declare const SheetBorderLineStyle: {
    readonly Thin: "thin";
    readonly Medium: "medium";
    readonly Thick: "thick";
    readonly Dashed: "dashed";
    readonly Dotted: "dotted";
    readonly DashDot: "dashDot";
    readonly DashDotDot: "dashDotDot";
    readonly Hair: "hair";
    readonly MediumDashed: "mediumDashed";
    readonly MediumDashDot: "mediumDashDot";
    readonly MediumDashDotDot: "mediumDashDotDot";
    readonly Double: "double";
    readonly SlantedDashDot: "slantedDashDot";
};
/** Border line style input contract. */
type SheetBorderLineStyle = (typeof SheetBorderLineStyle)[keyof typeof SheetBorderLineStyle];
/** Canonical edge names stored in a cell border record. */
declare const SheetBorderSide: {
    readonly Top: "top";
    readonly Bottom: "bottom";
    readonly Left: "left";
    readonly Right: "right";
};
/** Cell border edge contract. */
type SheetBorderSide = (typeof SheetBorderSide)[keyof typeof SheetBorderSide];
/** One explicit persisted border stroke. */
interface SheetBorderStroke {
    readonly color: string;
    readonly style: SheetBorderLineStyle;
}
/** Explicit edges belonging to one cell; omitted edges have no custom border. */
type SheetCellBorder = Readonly<Partial<Record<SheetBorderSide, SheetBorderStroke>>>;

/** Feature-owned sparse matrix; empty edge records are represented by absence. */
declare class CellBorderMatrix extends CSRMatrix<SheetCellBorder | null> {
    constructor(data?: Readonly<CSRMatrixData<SheetCellBorder | null>>, shape?: [number, number]);
    /** Stores an isolated edge record or clears its sparse entry. */
    setItem(row: number, column: number, value: SheetCellBorder | null): this;
    addItem(row: number, column: number, value: SheetCellBorder | null): this;
    getItem(row: number, column: number): SheetCellBorder | null;
}

/** A persisted duplicate-highlight color represented as a hexadecimal color. */
type SheetDuplicateHighlight = HexColor;
/** Sparse duplicate-highlight matrix. An absent cell has no duplicate marker. */
declare class DuplicateMatrix extends CSRMatrix<SheetDuplicateHighlight | null> {
    /** Creates a sparse duplicate-highlight matrix from serialized CSR data. */
    constructor(data?: Readonly<CSRMatrixData<string | null>>, shape?: [number, number]);
    /** Stores a duplicate highlight. Null is represented by removing the sparse entry. */
    setItem(row: number, col: number, value: SheetDuplicateHighlight | null): this;
    /** Stores a duplicate highlight through the CSR API, removing the entry for null. */
    addItem(row: number, col: number, value: SheetDuplicateHighlight | null): this;
}

/** Sparse one-by-row-count matrix whose stored `true` values identify fixed rows. */
declare class FixedRowMatrix extends CSRMatrix<boolean | null> {
    constructor(data?: Readonly<CSRMatrixData<boolean | null>>, shape?: [number, number]);
    /** Stores true sparsely; false and null clear the row's fixed state. */
    setItem(row: number, column: number, value: boolean | null): this;
    addItem(row: number, column: number, value: boolean | null): this;
}

/** One row with the frozen row and column counts at columns zero and one. */
declare class SheetFreezeMatrix extends CSRMatrix<number | null> {
    /** Creates or restores a freeze matrix. */
    constructor(data?: Readonly<CSRMatrixData<number | null>>, shape?: [number, number]);
    /** Sets a boundary count, removing empty values from sparse storage. */
    setItem(row: number, column: number, value: number | null): this;
    /** Adds a boundary count through the same sparse normalization. */
    addItem(row: number, column: number, value: number | null): this;
}

/** Sparse value stored only at the top-left cell of a merged range. */
interface SheetCellMerge {
    readonly endRow: number;
    readonly endColumn: number;
}
/** Sparse matrix containing one end coordinate at every merged-range anchor. */
declare class CellMergeMatrix extends CSRMatrix<SheetCellMerge | null> {
    constructor(data?: Readonly<CSRMatrixData<SheetCellMerge | null>>, shape?: [number, number]);
    /** Stores or clears a merged range anchored at the supplied cell. */
    setItem(row: number, column: number, value: SheetCellMerge | null): this;
    addItem(row: number, column: number, value: SheetCellMerge | null): this;
    /** Returns an isolated value so callers cannot mutate persisted matrix state. */
    getItem(row: number, column: number): SheetCellMerge | null;
    /** Visits actual anchors only, locating their rows through CSR pointer binary search. */
    forEachStored(callback: (value: SheetCellMerge | null, row: number, col: number) => void): void;
    /** Deep-clones stored merge values. */
    clone(): this;
    /** Returns all merged ranges in matrix traversal order. */
    getRanges(): Rect[];
    /** Finds the merged range containing one sheet cell. */
    findRange(row: number, column: number): Rect | null;
    /** Rebuilds sparse entries from normalized ranges while preserving matrix shape. */
    replaceRanges(ranges: readonly Rect[]): this;
}

interface SheetMergeDiscardedCell {
    readonly row: number;
    readonly column: number;
    readonly value: unknown;
}
interface SheetMergeAnalysis {
    readonly start: readonly [number, number];
    readonly end: readonly [number, number];
    readonly retainedCell: SheetMergeDiscardedCell | null;
    readonly discardedCells: readonly SheetMergeDiscardedCell[];
}
/** A single rectangle and its optional content-loss confirmation. */
interface SheetMergeRangeInput extends SheetRangeInput {
    readonly confirmation?: SheetMergeAnalysis;
}
/** Rectangles to merge independently in one command. */
interface SheetMergeInput {
    readonly ranges: readonly SheetMergeRangeInput[];
}

/** Merge the disjoint rectangles in ranges together as one undoable edit. */
declare const MergeCellsCommand: SheetCommandDefinition<SheetMergeInput, SheetCommandResult>;
declare const UnmergeCellsCommand: SheetCommandDefinition<SheetRangeInput, SheetCommandResult>;

/** Document data owned by one sheet and eligible for future ExportPlugin serialization. */
interface SheetDocumentState extends ISheetState<CellMatrixElement> {
    sheetData: SheetMatrix;
    cellAlignments: AlignmentMatrix;
    /** Sparse vertical cell alignment state. */
    cellVerticalAlignments: VerticalAlignmentMatrix;
    /** Sparse cell fill state. */
    cellFills: CellFillMatrix;
    /** Sparse conditional highlight rules anchored at their range starts. */
    cellHighlights: CellHighlightMatrix;
    /** Sparse data validation rules anchored at range starts. */
    dataValidations?: DataValidationMatrix;
    /** Sheet-owned filter range and column rules. */
    filters?: SheetFilterMatrix;
    /** Sparse custom cell-edge state; absence initializes an empty border owner. */
    cellBorders?: CellBorderMatrix;
    /** Sparse duplicate-item highlight state. */
    duplicates: DuplicateMatrix;
    readonly cellTextStyles?: CSRMatrix<SheetCellTextStyle | null>;
    readonly cellProtections?: CSRMatrix<SheetCellProtection | null>;
    /** Sparse per-cell number-format state. */
    cellFormats: CellFormatMatrix;
    /** Sparse per-row fixed state. */
    fixedRows?: FixedRowMatrix;
    /** Persistent top and left freeze boundaries. */
    freeze?: SheetFreezeMatrix;
    rowHiddenOriginalSizes?: CSRMatrix<number>;
    columnHiddenOriginalSizes?: CSRMatrix<number>;
    cellMerges: CellMergeMatrix;
}
type SheetSessionState = SessionStateSnapshot;

/** Creates an empty Sheet document with matching dimensions for import adapters. */
declare function createEmptySheetDocumentState(rowCount: number, columnCount: number): SheetDocumentState;

/** Current stable workbook JSON format identifier. */
declare const SearWorkbookFileFormat = "searsuite.workbook";
/** JSON-compatible scalar or object value. */
type JsonValue = null | boolean | number | string | readonly JsonValue[] | {
    readonly [key: string]: JsonValue;
};
/** One registered document-state module in a stable export file. */
interface SearDocumentStateModuleFile {
    /** Stable module key owned by the state owner, such as `sheet.data`. */
    readonly key: string;
    /** Module-owned JSON payload. */
    readonly payload: JsonValue;
}
/** Stable persisted representation of one Sheet document state. */
interface SearSheetDocumentFile {
    /** Sheet payload kind. */
    readonly kind: 'sheet';
    /** Registered document-state modules. */
    readonly modules: readonly SearDocumentStateModuleFile[];
}
/** Stable persisted representation of a Workbook document state. */
interface SearWorkbookFile<TSheetDescriptor = JsonValue> {
    /** Stable file-format identifier. */
    readonly format: typeof SearWorkbookFileFormat;
    /** Persisted workbook document state. */
    readonly workbook: {
        readonly id: string;
        readonly sheets: readonly TSheetDescriptor[];
        readonly sheetStates: Readonly<Record<string, SearSheetDocumentFile>>;
        readonly metadata?: Readonly<Record<string, JsonValue>>;
        /** Stable cross-sheet formula targets, separate from displayed sheet names. */
        readonly formulaBindings?: readonly SearFormulaBindingFile[];
    };
}
/** One formula cell's workbook-qualified reference targets. */
interface SearFormulaBindingFile {
    readonly sheetId: string;
    readonly row: number;
    readonly col: number;
    readonly formula: string;
    readonly references: readonly {
        readonly sheetName: string;
        readonly sheetId: string;
    }[];
}

/** Codec contributed by the owner of one document-state module. */
interface DocumentStateCodec<TState> {
    /** Stable module key written to persisted files. */
    readonly key: string;
    /** Serializes the module-owned part of a document state. */
    serialize(state: TState): unknown | undefined;
    /** Restores the module-owned part of a document state. */
    deserialize(payload: JsonValue, path: string): Partial<TState>;
}
/** Export contribution owned by one document-state owner. */
interface DocumentStateModuleContribution<TOwnerState = unknown, TDocumentState extends object = object> {
    /** Stable module key written to persisted files. */
    readonly key: string;
    /** Captures this owner state into the aggregate document-state snapshot. */
    capture(ownerState: TOwnerState): Partial<TDocumentState> | undefined;
    /** JSON codec used for this module in stable export files. */
    readonly codec: DocumentStateCodec<TDocumentState>;
}
/** Registry that composes document-state modules without central field enumeration. */
declare class DocumentStateCodecRegistry<TState> {
    #private;
    /** Registers a module codec. Duplicate keys are rejected. */
    register(codec: DocumentStateCodec<TState>): this;
    /** Registers the codec from a plugin-owned document-state contribution. */
    registerContribution(contribution: DocumentStateModuleContribution<unknown, object>): this;
    /** Serializes every registered module whose codec returns a payload. */
    serialize(state: TState): SearDocumentStateModuleFile[];
    /** Deserializes registered modules into one partial document state. */
    deserialize(modules: readonly SearDocumentStateModuleFile[], path: string): Partial<TState>;
}

/** Deserializes one Sheet document state through registered state-owner codecs. */
declare function deserializeSheetDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(payload: unknown, registry?: DocumentStateCodecRegistry<TSheetState>, path?: string): TSheetState;

/** Ordered formula result provider registered for one SheetEditor instance. */
interface FormulaResultProviderRegistration {
    /** Provider queried for formula results. */
    readonly provider: IFormulaResultProvider;
    /** Higher priority providers are queried first. */
    readonly priority?: number;
}
/** Instance-local result provider registry exposed as the renderer's formula result reader. */
declare class FormulaResultProviderRegistry implements IFormulaResultProvider {
    #private;
    /** DI token for resolving the registry owned by one SheetEditor instance. */
    static readonly symbol: unique symbol;
    /** Registers one formula result provider and returns an idempotent disposer. */
    register(registration: FormulaResultProviderRegistration): () => void;
    /** Binds post-assembly registration and disposal to the owning command bus. */
    enforceCommandBoundary(isExecuting: () => boolean, remove: (id: number) => void): void;
    /** Removes one provider inside the formula owner's unregister command. */
    unregister(id: number): void;
    /** Reads the first defined result supplied by registered providers. */
    getFormulaResult(row: number, col: number): FormulaValue | undefined;
    getFormulaResultFormat(row: number, col: number): CellFormat | undefined;
    /** Visits derived result coordinates published by registered providers, once per position. */
    forEachFormulaResultInRange(startRow: number, startColumn: number, endRow: number, endColumn: number, visit: (row: number, column: number) => void): void;
}

/** Ordered rich-result provider registered for one SheetEditor instance. */
interface FormulaRichResultProviderRegistration {
    readonly provider: IFormulaRichResultProvider;
    readonly priority?: number;
}
/** Instance-local provider registry for formula hyperlinks, images, and future rich results. */
declare class FormulaRichResultProviderRegistry implements IFormulaRichResultProvider {
    #private;
    static readonly symbol: unique symbol;
    register(registration: FormulaRichResultProviderRegistration): () => void;
    enforceCommandBoundary(isExecuting: () => boolean, remove: (id: number) => void): void;
    unregister(id: number): void;
    getFormulaRichResult(row: number, col: number): FormulaRichResult | undefined;
}

interface FormulaSourceProviderRegistration {
    readonly provider: IFormulaSourceProvider;
    readonly priority?: number;
}
/** Editor-local ordered registry for formula source providers. */
declare class FormulaSourceProviderRegistry implements IFormulaSourceProvider {
    #private;
    static readonly symbol: unique symbol;
    register(registration: FormulaSourceProviderRegistration): () => void;
    enforceCommandBoundary(isExecuting: () => boolean, remove: (id: number) => void): void;
    unregister(id: number): void;
    getFormulaSource(row: number, col: number): string | undefined;
}

/** Input for querying one cell's formula status through the host command bus. */
interface FormulaCellStatusCommandInput {
    /** Row index (0-based). */
    readonly row: number;
    /** Column index (0-based). */
    readonly col: number;
}
/**
 * Command result for a formula status query.
 *
 * The pipeline is intentionally empty: formula status reads must not mutate OT
 * state, request rendering, or produce local effects.
 */
interface FormulaCellStatusCommandResult extends SheetCommandResult {
    /** Formula status snapshot returned by the formula status provider. */
    readonly status: FormulaCellStatus;
}
/** Host command that reads one cell's formula status. */
declare const GetFormulaCellStatusCommand: SheetCommandDefinition<FormulaCellStatusCommandInput, FormulaCellStatusCommandResult>;
/** Waits deterministically for one editor's formula scheduler to become idle. */
declare function waitForFormulaIdle(commands: SheetCommandBus): Promise<void>;

/** Workbook access to independently owned Sheet command/query/subscription protocols. */
interface WorkbookSheetClientsApi {
    getActiveId(): WorkbookSheetId;
    getActiveClient(): SheetCommandClient;
    getClient(sheetId: WorkbookSheetId): SheetCommandClient | null;
}

/** Ordered sheet properties used by workbook navigation, published on document changes. */
declare const WorkbookSheetListObservation: StateObservationDefinition<readonly Pick<WorkbookSheetDescriptor, "id" | "name" | "hidden" | "color">[]>;

/** A host-owned confirmation with explicit, localizable presentation text. */
interface UserConfirmationRequest {
    readonly title: string;
    readonly message: string;
    readonly confirmLabel: string;
    readonly cancelLabel: string;
}
/** Host-provided, editor-local requests for a user's decision. */
declare abstract class UserInteractionService {
    static readonly symbol: symbol;
    /** Resolves true only when the user explicitly confirms. */
    abstract confirm(request: UserConfirmationRequest): Promise<boolean>;
    /** Cancels pending requests and releases host resources. */
    abstract destroy(): void;
}

/** Selects which structured clipboard channels are applied by a paste command. */
declare enum SheetPasteMode {
    All = "all",
    Values = "values",
    /** Preserves cell contents while leaving formatting owners and merge geometry unchanged. */
    Content = "content",
    Formats = "formats"
}

/** Inclusive range accepted by clipboard commands. */
interface SheetClipboardRangeInput {
    readonly start: SheetClipboardCellPoint;
    readonly end: SheetClipboardCellPoint;
}
/** Committed target range, used by hosts to select the pasted cells. */
interface SheetPasteRangeResult extends SheetCommandResult {
    readonly range: SheetClipboardRangeInput;
    readonly workbookMove?: true;
}
/** Input for pasting a previously decoded or host-read clipboard payload. */
interface SheetPasteRangeInput {
    readonly payload: SheetClipboardPayload;
    /** Top-left target; omitted means the current selection's top-left cell. */
    readonly target?: SheetClipboardCellPoint;
    /** Structured channel selection. Plain-text payloads contain values only. */
    readonly mode?: SheetPasteMode;
}
/** Typed command that decodes and writes a payload through the normal sheet transaction boundary. */
declare const PasteRangeCommand: SheetCommandDefinition<SheetPasteRangeInput, SheetPasteRangeResult>;

/** Current version of the transient structured sheet clipboard payload. */
declare const SHEET_CLIPBOARD_PAYLOAD_VERSION: 3;
/** A zero-based cell coordinate expressed as `[row, column]`. */
type SheetClipboardCellPoint = readonly [number, number];
/** Inclusive merged range relative to the copied range's top-left cell. */
interface SheetClipboardMergedRange {
    readonly start: SheetClipboardCellPoint;
    readonly end: SheetClipboardCellPoint;
}
/** One row in a structured clipboard range, including empty cells. */
type SheetClipboardRow = readonly (CellClipboardCellPayload | null)[];
/** Editor-owned structured range data carried inside a clipboard payload. */
interface SheetClipboardStructuredPayload {
    readonly kind: 'searsuite.sheet-range';
    readonly version: typeof SHEET_CLIPBOARD_PAYLOAD_VERSION;
    /** Original top-left coordinate, supplied to cell-type paste codecs. */
    readonly source: SheetClipboardCellPoint;
    /** Original row coordinates when a filtered selection is compacted on copy. */
    readonly sourceRows?: readonly number[];
    /** A cut move keeps formula references anchored to their original targets. */
    readonly isCut?: true;
    /** Transient identifier linking a cut and a subsequent paste in Sheet history. */
    readonly cutId?: string;
    readonly rows: readonly SheetClipboardRow[];
    /** Calculated cell snapshots for a values-only paste. */
    readonly valueRows?: readonly SheetClipboardRow[];
    /** Parallel explicit-format rows. Null means General/no explicit format. */
    readonly formats: readonly (readonly (CellFormat | null)[])[];
    /** Optional persisted-format snapshots supplied by their state owners. */
    readonly ownerFormats?: readonly SheetPortableFormatTransfer[];
    /** Per-row format snapshots for a compacted visible-row selection. */
    readonly ownerFormatsByRow?: readonly (readonly SheetPortableFormatTransfer[])[];
    readonly ownerData?: readonly SheetPortableClipboardTransfer[];
    readonly ownerDataByRow?: readonly (readonly SheetPortableClipboardTransfer[])[];
    /** Merge geometry relative to this payload's top-left cell. */
    readonly merges?: readonly SheetClipboardMergedRange[];
}
/** Platform-neutral clipboard data. It is transient and is not a persistence envelope. */
interface SheetClipboardPayload {
    /** Plain text representation suitable for external applications. */
    readonly plainText: string;
    /** Optional editor-native representation preserving cell type and metadata. */
    readonly structured?: SheetClipboardStructuredPayload;
}
/** Platform-neutral clipboard abstraction. Implementations own system I/O. */
declare abstract class SheetClipboard {
    static readonly symbol: unique symbol;
    abstract read(): Promise<SheetClipboardPayload | null>;
    abstract write(payload: SheetClipboardPayload): Promise<void>;
}

/** Public lifecycle state of one collaboration session. */
declare const CollaborationConnectionState: {
    readonly Disconnected: "disconnected";
    readonly Connecting: "connecting";
    readonly Online: "online";
    readonly Error: "error";
};
type CollaborationConnectionState = (typeof CollaborationConnectionState)[keyof typeof CollaborationConnectionState];
interface CollaborationStatus {
    readonly state: CollaborationConnectionState;
    readonly resourceId: string | null;
    readonly revision: number;
    readonly pendingCount: number;
    readonly error: unknown | null;
}

interface CollaborationConnectOptions {
    readonly url: string;
    readonly resourceId: string;
    readonly revision?: number;
}
/** Host-facing lifecycle API independent from a concrete editor bridge. */
interface CollaborationSession {
    connect(options: CollaborationConnectOptions): Promise<void>;
    disconnect(): void;
    getStatus(): CollaborationStatus;
}

/** Current collaboration wire protocol version. */
declare const CollaborationProtocolVersion = 1;
/** Versioned OT family identity carried on the wire. */
interface CollaborationOperationType {
    readonly id: string;
    readonly version: number;
}
/** Client submission before the authority assigns a canonical revision. */
interface CollaborationSubmission {
    readonly kind: 'submit';
    readonly protocolVersion: typeof CollaborationProtocolVersion;
    readonly resourceId: string;
    readonly clientId: string;
    readonly operationId: string;
    readonly ownerId: string;
    readonly operationType: CollaborationOperationType;
    readonly baseRevision: number;
    readonly payload: OTEncodedValue;
}
/** Canonical operation batch accepted and ordered by the authority. */
interface CollaborationAcceptedBatch {
    readonly kind: 'accepted';
    readonly protocolVersion: typeof CollaborationProtocolVersion;
    readonly resourceId: string;
    readonly clientId: string;
    readonly operationId: string;
    readonly ownerId: string;
    readonly operationType: CollaborationOperationType;
    readonly baseRevision: number;
    readonly serverRevision: number;
    readonly payload: OTEncodedValue;
}
/** Ordered catch-up response sent when a transport joins a resource. */
interface CollaborationSyncMessage {
    readonly kind: 'sync';
    readonly protocolVersion: typeof CollaborationProtocolVersion;
    readonly resourceId: string;
    readonly fromRevision: number;
    readonly serverRevision: number;
    readonly batches: readonly CollaborationAcceptedBatch[];
}
/** Explicit authority rejection; clients must not infer recovery from dropped frames. */
interface CollaborationRejectedMessage {
    readonly kind: 'rejected';
    readonly protocolVersion: typeof CollaborationProtocolVersion;
    readonly resourceId: string;
    readonly operationId?: string;
    readonly code: string;
    readonly message: string;
}
type CollaborationClientMessage = CollaborationSubmission;
type CollaborationServerMessage = CollaborationAcceptedBatch | CollaborationSyncMessage | CollaborationRejectedMessage;

/** Connection parameters for one collaboration resource. */
interface CollaborationTransportConnectOptions {
    readonly url: string;
    readonly resourceId: string;
    readonly revision: number;
}
/**
 * Abstract transport layer.  Swap implementations (WebSocket, BroadcastChannel,
 * polling, etc.) without touching the plugin logic.
 */
declare abstract class CollabTransport {
    /** DI token for resolving CollabTransport. */
    static readonly symbol: symbol;
    /** Opens the collaboration transport and begins receiving messages. */
    abstract connect(options: CollaborationTransportConnectOptions): Promise<void>;
    /** Closes the collaboration transport and releases its listeners. */
    abstract disconnect(): void;
    /** Sends one encoded collaboration message through the transport. */
    abstract send(message: CollaborationClientMessage): void;
    /** Subscribes to server messages and returns an idempotent disposer. */
    abstract subscribe(handler: (message: CollaborationServerMessage) => void): () => void;
}

/** Constructor registered in an editor-local service container. */
type RuntimeServiceImplementation<Service> = new (...args: never[]) => Service;
/** Host services required by the Sheet business runtime. */
interface SheetRuntimeAdapters {
    readonly platform: RuntimeServiceImplementation<Platform>;
    readonly collabTransport?: RuntimeServiceImplementation<CollabTransport>;
    readonly clipboard?: RuntimeServiceImplementation<SheetClipboard>;
    readonly fileDownload?: RuntimeServiceImplementation<FileDownload>;
    readonly userInteraction?: RuntimeServiceImplementation<UserInteractionService>;
    readonly xmlDocumentParser?: RuntimeServiceImplementation<XmlDocumentParser>;
    readonly xmlXPathEngine?: RuntimeServiceImplementation<XmlXPathEngine>;
    readonly xmlXPathEvaluator?: RuntimeServiceImplementation<XmlXPathEvaluator>;
    readonly webServiceClient?: RuntimeServiceImplementation<WebServiceClient>;
    createFunctionRegistry?(): IFunctionRegistry;
    registerEnvironment?(container: Container$1): void;
}
/** Inputs for a business-only Sheet editor. */
interface SheetKernelConfiguration {
    readonly adapters: SheetRuntimeAdapters;
    readonly sheetState: SheetDocumentState;
    readonly sessionState?: SheetSessionState;
    readonly cellFontSize?: number;
    readonly cellFontFamily?: string;
    readonly plugins?: readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
    onCreated?(editor: SheetEditor): void;
}

/** Detached metadata for one completed Sheet state/effect publication. */
interface SheetCommitSnapshot {
    readonly revision: number;
    readonly changedOwners: readonly string[];
}

/** A business runtime concern with no presentation context. */
interface SheetOwnerController {
    start(): void;
    destroy(): void;
}
/** Starts and releases the business controllers owned by one Sheet kernel. */
declare class SheetOwnerLifecycle {
    #private;
    static readonly symbol: unique symbol;
    /** Registers a controller during composition only. */
    register(controller: SheetOwnerController): void;
    /** Starts every business controller after state initialization. */
    start(): void;
    /** Releases business subscriptions in reverse ownership order. */
    destroy(): void;
}

/** One committed state/effect publication available to independent consumers. */
type SheetKernelPublication = StateKernelCommit<Plugin<unknown>, Transaction, SheetProjectionInvalidation>;
/** Owns Sheet state reduction, command transactions and publication without presentation services. */
declare class SheetKernel {
    #private;
    static readonly symbol: symbol;
    readonly pluginManager: PluginManager;
    readonly dataEngine: SheetDataEngine;
    readonly configEngine: ConfigEngine;
    constructor(manager: PluginManager, data: SheetDataEngine, config: ConfigEngine, interactions: SheetInteractionStore, steps: PipelineStepExecutorRegistry, platform: Platform, owners: SheetOwnerLifecycle);
    /** Installs the owning command dispatch boundary. */
    enforceCommandBoundary(isExecuting: () => boolean): void;
    /** Reserves destruction for the owning editor. */
    enforceTeardownBoundary(token: object): void;
    /** Registers state owners and their initial sparse indexes. */
    initialize(): void;
    /** Starts lifecycle-owned business subscriptions. */
    start(): void;
    /** Reads metadata from the latest delivered publication. */
    getCommitSnapshot(): SheetCommitSnapshot;
    /** Observes immutable commit metadata without subscribing to a view. */
    subscribeCommits(listener: (snapshot: SheetCommitSnapshot) => void): () => void;
    /** Attaches an independent committed-state consumer. */
    subscribePublications(listener: (commit: SheetKernelPublication) => void): () => void;
    /** Releases state publication listeners. */
    destroy(token?: object): void;
    /** Reads the committed state of one owner. */
    getOwnerState(key: PluginKey): unknown;
    /**
     * Stages a pipeline's changes and commits them before notifying subscribers.
     *
     * State-changing steps require an active command when the editor has
     * installed its command boundary. A failure during staging rolls back
     * prepared work and leaves the staged plugin state uncommitted. Successful
     * commits notify plugins before independent consumers receive the publication.
     */
    executePipeline(pipeline: Pipeline): void;
    /** Stages document transactions for a command without publishing their states. */
    previewTransactionStates(transactions: readonly Transaction[]): ReadonlyMap<PluginKey, unknown>;
}

/** One explicit dimension change used by batch resize commands. */
interface SheetDimensionResizeInput {
    readonly index: number;
    readonly size: number;
    readonly previousSize?: number;
}
/** Public input for resizing rows starting at `index` to a shared size. */
interface SheetResizeRowsRangeInput {
    readonly index: number;
    readonly count?: number;
    readonly size: number;
}
/** Public input for resizing columns starting at `index` to a shared size. */
interface SheetResizeColumnsRangeInput {
    readonly index: number;
    readonly count?: number;
    readonly size: number;
}
/** Public input for resizing arbitrary rows to explicit sizes. */
interface SheetResizeRowsBatchInput {
    readonly sizes: readonly SheetDimensionResizeInput[];
}
/** Public input for resizing arbitrary columns to explicit sizes. */
interface SheetResizeColumnsBatchInput {
    readonly sizes: readonly SheetDimensionResizeInput[];
}
/** Public input for resizing rows. */
type SheetResizeRowsInput = SheetResizeRowsRangeInput | SheetResizeRowsBatchInput;
/** Public input for resizing columns. */
type SheetResizeColumnsInput = SheetResizeColumnsRangeInput | SheetResizeColumnsBatchInput;
/** Resizes one or more row heights. */
declare const ResizeSheetRowsCommand: SheetCommandDefinition<SheetResizeRowsInput, SheetCommandResult>;
/** Resizes one or more column widths. */
declare const ResizeSheetColumnsCommand: SheetCommandDefinition<SheetResizeColumnsInput, SheetCommandResult>;

/** Changes to one persisted owner within an atomic sheet publication. */
interface SheetOwnerChange {
    /** Stable document module keys whose committed state should be refreshed. */
    readonly modules: readonly string[];
    /** Versioned owner operations in application order, or null when the owner must be queried. */
    readonly detail: {
        readonly family: string;
        readonly version: number;
        readonly batches: readonly OTEncodedValue[];
    } | null;
}
/** Detached changes to persisted sheet state in a single commit. */
interface SheetChangesEvent {
    readonly revision: number;
    readonly changes: readonly SheetOwnerChange[];
}

/** Controls whether a committed workbook transaction participates in structural history. */
declare const WorkbookHistoryAction: {
    readonly Ignore: "ignore";
    readonly Record: "record";
    readonly Undo: "undo";
    readonly Redo: "redo";
};
/** History behavior attached to one workbook transaction. */
type WorkbookHistoryAction = (typeof WorkbookHistoryAction)[keyof typeof WorkbookHistoryAction];
/** Detached state staged by workbook transaction reducers. */
interface WorkbookTransactionState {
    readonly documentState: WorkbookDocumentState<SheetDocumentState>;
    readonly activeSheetId: WorkbookSheetId;
}
/** One pure staged workbook mutation. */
type WorkbookTransactionReducer = (state: WorkbookTransactionState) => WorkbookTransactionState;
/**
 * Ordered, atomic workbook mutation assembled inside a typed command handler.
 * Reducers stage state only; the WorkbookEditor owns validation and commit.
 */
declare class WorkbookTransaction {
    #private;
    readonly id: string;
    readonly historyAction: WorkbookHistoryAction;
    constructor(id: string, historyAction?: WorkbookHistoryAction,
    /** Sheet states whose before/after snapshots belong to this history entry. */
    contentSheetIds?: readonly WorkbookSheetId[]);
    readonly contentSheetIds: readonly WorkbookSheetId[];
    /** Adds one pure reducer to the staged transaction. */
    addStep(name: string, reduce: WorkbookTransactionReducer): this;
    /** @internal Applies every reducer without mutating the source snapshot. */
    stage(initial: WorkbookTransactionState): WorkbookTransactionState;
    /** Returns stable step names for diagnostics and tests. */
    getStepNames(): readonly string[];
}
/** Immutable event delivered after a complete workbook transaction commits. */
interface WorkbookTransactionCommittedEvent {
    readonly transaction: WorkbookTransaction;
    readonly before: WorkbookTransactionState;
    readonly after: WorkbookTransactionState;
}

/** One successful document publication, sequenced within the live workbook. */
type WorkbookChangesEvent = ({
    readonly scope: 'sheet';
    readonly sequence: number;
    readonly sheetId: WorkbookSheetId;
} & SheetChangesEvent) | {
    readonly scope: 'workbook';
    readonly sequence: number;
    readonly transactionId: string;
    readonly historyAction: WorkbookHistoryAction;
    /** Ordered tab descriptors around this transaction, including names, visibility and stable IDs. */
    readonly beforeSheets: readonly WorkbookSheetDescriptor[];
    readonly afterSheets: readonly WorkbookSheetDescriptor[];
    /** Added, removed or replaced sheet payloads. Retrieve their contents through the workbook export command. */
    readonly changedSheetIds: readonly WorkbookSheetId[];
    readonly metadataChanged: boolean;
};
/** Subscribe once for committed document edits across the lifetime of a workbook. */
declare const WorkbookChangesObservation: EventObservationDefinition<WorkbookChangesEvent>;

/** Stable workbook command identifier carrying its input and result contract. */
type WorkbookCommandDefinition<Input, Result> = CommandDefinition<'workbook', Input, Result>;
/** Extracts the input contract from a typed workbook command definition. */
type WorkbookCommandInput<Definition> = Definition extends WorkbookCommandDefinition<infer Input, unknown> ? Input : never;
/** Extracts the result contract from a typed workbook command definition. */
type WorkbookCommandDefinitionResult<Definition> = Definition extends WorkbookCommandDefinition<unknown, infer Result> ? Result : never;

/** Observer invoked when workbook command execution starts, completes or fails. */
type WorkbookCommandListener = (event: WorkbookCommandEvent) => void;
/** Lifecycle event emitted by the workbook command bus for diagnostics and host UI. */
type WorkbookCommandEvent = CommandExecutionEvent;
/** Factory installed by the workbook assembly to run one typed command. */
type WorkbookCommandHandler<Definition extends WorkbookCommandDefinition<unknown, unknown>> = (input: WorkbookCommandInput<Definition>) => WorkbookCommandDefinitionResult<Definition>;
/** Optional diagnostics hooks used by the workbook command bus. */
interface WorkbookCommandBusOptions {
    /** Receives non-fatal command-boundary diagnostics. */
    readonly warn?: (message: string, ...details: unknown[]) => void;
}
/** Public workbook response. Asynchronous handlers expose success only after resolving. */
type WorkbookCommandResponse<Value> = Value extends PromiseLike<infer Output> ? Promise<{
    readonly success: true;
    readonly result: Output;
}> : {
    readonly success: true;
    readonly result: Value;
};
/** Editor-scoped command bus for workbook-level sheet-list actions. */
declare class WorkbookCommandBus {
    #private;
    static readonly symbol: unique symbol;
    constructor(options?: WorkbookCommandBusOptions);
    enforceRegistrationBoundary(assertWrite: () => void): void;
    isExecuting(): boolean;
    runWithoutMutationAuthority<Value>(callback: () => Value): Value;
    register<Definition extends WorkbookCommandDefinition<unknown, unknown>>(definition: Definition, handler: WorkbookCommandHandler<Definition>): () => void;
    run<Definition extends WorkbookCommandDefinition<unknown, unknown>>(definition: Definition, input: WorkbookCommandInput<Definition>): WorkbookCommandResponse<WorkbookCommandDefinitionResult<Definition>>;
    subscribe(listener: WorkbookCommandListener): () => void;
    has(definition: WorkbookCommandDefinition<unknown, unknown> | string): boolean;
    getRegisteredCommands(): readonly WorkbookCommandDefinition<unknown, unknown>[];
    getRegisteredCommandIds(): readonly string[];
    destroy(): void;
}

/** Result returned by workbook-level sheet-list commands. */
interface WorkbookCommandResult {
    /** Latest workbook state after the command. */
    readonly documentState: WorkbookDocumentState<SheetDocumentState>;
    /** Whether the live active SheetEditor instance was replaced. */
    readonly activeSheetEditorChanged: boolean;
}
/** Input for adding a sheet to the workbook. */
type AddWorkbookSheetCommandInput = AddWorkbookSheetInput<SheetDocumentState> & {
    /** Whether the new sheet becomes locally active; defaults to true. */
    readonly activate?: boolean;
};
/** Input for activating a workbook sheet. */
interface ActivateWorkbookSheetCommandInput {
    /** Sheet id to make active. */
    readonly sheetId: WorkbookSheetId;
}
/** Official command for adding a sheet descriptor and sheet state payload. */
declare const AddWorkbookSheetCommand: WorkbookCommandDefinition<AddWorkbookSheetCommandInput, WorkbookCommandResult>;
/** Official command for activating a workbook sheet. */
declare const ActivateWorkbookSheetCommand: WorkbookCommandDefinition<ActivateWorkbookSheetCommandInput, WorkbookCommandResult>;

type WorkbookRuntimeCapabilityReader = RuntimeCapabilityReader;
/** Editor-local capability registry exposed through WorkbookEditor.services. */
declare class WorkbookRuntimeExtensionRegistry extends RuntimeCapabilityRegistry {
    static readonly symbol: unique symbol;
    constructor();
}

/** Read-only access to the document-owned state of one WorkbookEditor. */
interface WorkbookDocumentApi {
    /** Returns the current in-memory workbook document state. */
    getState(): WorkbookDocumentState<SheetDocumentState>;
}

/** Resource disposer returned by Workbook plugin lifecycle hooks. */
type WorkbookPluginDisposer = () => void;
/** Runtime services exposed to Workbook plugins for one WorkbookEditor instance. */
interface WorkbookPluginRuntime {
    /** The owning typed dispatcher through which state mutations are executed. */
    readonly commands: WorkbookCommandBus;
    /** Typed state and event subscriptions; listeners receive no mutation authority. */
    readonly observations: ObservationRegistry;
    /** Capture and restoration registry for detachable local state. */
    readonly session: SessionStateRegistry;
    /** Editor-local registry of typed capabilities, without global mutable registrations. */
    readonly extensions: WorkbookRuntimeExtensionRegistry;
    readonly document: WorkbookDocumentApi;
    readonly sheets: WorkbookSheetClientsApi;
    /** Formula functions, sources, results and external data capabilities. */
    readonly formula: Pick<SheetPluginSetupRuntime['formula'], 'functions' | 'textServices' | 'externalServices' | 'xmlXPath' | 'webService'>;
    /** Commits a transaction assembled inside a typed Workbook command. */
    executeTransaction(transaction: WorkbookTransaction): WorkbookCommandResult;
    /** Returns the current result shape for a command that performs no mutation. */
    createCommandResult(activeSheetEditorChanged: boolean): WorkbookCommandResult;
}
/** Context passed to Workbook plugin lifecycle hooks. */
interface WorkbookPluginContext {
    /** Editor-local dependency container available only during composition. */
    readonly container: Container$1;
    /** Capabilities owned by the currently assembled editor instance. */
    readonly runtime: WorkbookPluginRuntime;
}
/** Context used when a Workbook plugin contributes plugins to a mounted SheetEditor. */
interface WorkbookCompanionSheetPluginContext extends WorkbookPluginContext {
    readonly sheetId: WorkbookSheetId;
    readonly sheetState: SheetDocumentState;
}
/** One typed service value contributed to a temporary child SheetEditor container. */
interface WorkbookCompanionSheetService<Value = unknown> {
    readonly token: symbol;
    readonly value: Value;
}
/** Services available before a Workbook plugin is registered in its editor-local container. */
interface WorkbookPluginServiceContext {
    /** Editor-local dependency container available only during composition. */
    readonly container: Container$1;
}
/** Base contract for plugins owned by createWorkbookEditor(). */
declare abstract class WorkbookPlugin implements PluginExtension<WorkbookCommandBus, ObservationRegistry, SessionStateRegistry, WorkbookRuntimeExtensionRegistry> {
    #private;
    /** Closes plugin-owned runtime mutations after Workbook assembly. */
    enforceRuntimeWriteBoundary(assertWrite: () => void): void;
    /** Guards methods callable through a retained prototype reference. */
    protected assertRuntimeWriteAllowed(): void;
    /** Registers editor-local dependencies before this contribution is constructed. */
    static registerServices?(context: WorkbookPluginServiceContext): void;
    /** Registers typed commands; subsequent mutations run through the owning command bus. */
    registerCommands?(commands: WorkbookCommandBus): void;
    /** Registers state or event sources whose subscriptions are owned by this editor. */
    registerObservations?(observations: ObservationRegistry): void;
    /** Registers detachable local session state separately from durable document content. */
    registerSessionState?(registry: SessionStateRegistry): void;
    /** Publishes editor-local typed capabilities for other extensions. */
    registerCapabilities?(registry: WorkbookRuntimeExtensionRegistry): void;
    getSheetPlugins?(context: WorkbookCompanionSheetPluginContext): readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
    /** Contributes parent-owned services without exposing the child editor container. */
    getSheetServices?(context: WorkbookCompanionSheetPluginContext): readonly WorkbookCompanionSheetService[];
    /** Completes setup after command, query and observation registrations are available. */
    initialize?(context: WorkbookPluginContext): void | WorkbookPluginDisposer;
    /** Runs inside the activation command before the source Sheet is captured. */
    onBeforeSheetActivation?(input: ActivateWorkbookSheetCommandInput): void;
    /** Restores plugin-local work if activation fails before commit. */
    onSheetActivationFailed?(input: ActivateWorkbookSheetCommandInput): void;
    onTransactionCommitted?(event: WorkbookTransactionCommittedEvent): void;
    onWorkbookDestroy?(context: WorkbookPluginContext): void;
}
/** Injectable Workbook plugin class accepted by createWorkbookEditor(). */
interface WorkbookPluginImplementation<TPlugin extends WorkbookPlugin = WorkbookPlugin> {
    new (...args: never[]): TPlugin;
    /** Dependency injection token for this editor-local implementation. */
    readonly symbol: symbol;
    /** Registers editor-local dependencies before this contribution is constructed. */
    registerServices?(context: WorkbookPluginServiceContext): void;
}

/** Opaque editor-local workbook state keyed by contributor-owned definitions. */
type WorkbookSessionState = SessionStateSnapshot;

/** Logical or measured boundary used by document navigation and deletion. */
declare const DocNavigationGranularity: {
    readonly Grapheme: "grapheme";
    readonly Word: "word";
    readonly Line: "line";
    readonly Paragraph: "paragraph";
    readonly Document: "document";
    readonly Page: "page";
};
/** Supported document navigation boundaries. */
type DocNavigationGranularity = (typeof DocNavigationGranularity)[keyof typeof DocNavigationGranularity];
/** Semantic cursor movement without platform key names. */
interface DocNavigationIntent {
    readonly direction: DocCursorDirection;
    readonly granularity?: DocNavigationGranularity;
    readonly shiftKey?: boolean;
    /** Host viewport height used only for measured page movement. */
    readonly pageHeight?: number;
}
/** Logical direction for deletion. */
declare const DocDeleteDirection: {
    readonly Backward: "backward";
    readonly Forward: "forward";
};
/** Supported deletion directions. */
type DocDeleteDirection = (typeof DocDeleteDirection)[keyof typeof DocDeleteDirection];
/** Semantic content deletion; an existing nonempty selection takes precedence. */
interface DocDeleteIntent {
    readonly direction: DocDeleteDirection;
    readonly granularity?: DocNavigationGranularity;
}

/** Cardinal directions accepted by rich-document cursor navigation commands. */
declare const DocCursorDirection: {
    readonly Up: "up";
    readonly Down: "down";
    readonly Left: "left";
    readonly Right: "right";
};
/** Union of cursor directions accepted by rich-document navigation. */
type DocCursorDirection = (typeof DocCursorDirection)[keyof typeof DocCursorDirection];

/** Canonical kinds of portable text-input events. */
declare const TextInputKind: {
    readonly Text: "text";
    readonly CompositionUpdate: "compositionUpdate";
};
/** Committed text or an in-flight composition update, including composition clearing. */
type TextInputEvent = {
    readonly kind: typeof TextInputKind.Text;
    readonly text: string;
} | {
    readonly kind: typeof TextInputKind.CompositionUpdate;
    readonly text: string;
    readonly caretOffset: number;
};

/** Raw native clipboard formats; adapters transfer data without interpreting document semantics. */
interface TextClipboardData {
    readonly formats: Readonly<Record<string, string>>;
}

/** A position in the rich document represented by a node path and text offset. */
interface SheetTextPosition {
    readonly path: readonly (number | string)[];
    readonly offset: number;
}
/** A text selection represented by anchor and head positions. */
interface SheetTextSelection {
    readonly anchor: SheetTextPosition;
    readonly head: SheetTextPosition;
}
/** Modifier keys normalized by the Sheet host. */
interface SheetInputModifiers {
    readonly shiftKey?: boolean | undefined;
    readonly metaKey?: boolean | undefined;
    readonly ctrlKey?: boolean | undefined;
    readonly altKey?: boolean | undefined;
}
/** Text insertion delivered by the Sheet input adapter. */
interface SheetTextInput {
    readonly type: 'insertText';
    readonly text: string;
}
/** Text deletion delivered by the Sheet input adapter. */
interface SheetDeleteInput {
    readonly type: 'deleteContent';
    readonly direction: 'backward' | 'forward';
    readonly count?: number | undefined;
}
/** IME composition lifecycle input delivered by the Sheet input adapter. */
interface SheetCompositionInput {
    readonly type: 'compositionStart' | 'compositionUpdate' | 'compositionEnd';
    readonly text?: string | undefined;
}
/** Keyboard input that the embedded editor may consume for navigation or editing. */
interface SheetKeyInput extends SheetInputModifiers {
    readonly type: 'keyDown';
    readonly key: string;
    readonly code?: string | undefined;
}
/** Input accepted by an active Sheet edit session. */
type SheetEditInput = SheetTextInput | SheetDeleteInput | SheetCompositionInput | SheetKeyInput;
/** An inline style patch applied to the active text selection. */
interface SheetInlineStyleUpdate {
    readonly attrs: Readonly<Record<string, unknown>>;
}

/** Semantic draft change delivered without a rendering lifecycle. */
interface DocEditModelChange {
    readonly kind: 'content' | 'selection' | 'composition';
}
interface DocEditModelUpdate {
    readonly selection: SheetTextSelection;
    readonly composition?: {
        readonly active: boolean;
        readonly text: string;
    };
}
/** Owns one editable document, selection, composition, inline style and OT history without a view. */
declare class DocEditModel {
    #private;
    /** Observes future changes and returns an idempotent subscription disposer. */
    subscribe(listener: (change: DocEditModelChange) => void): () => void;
    constructor(document: readonly RichDocNode[], assertWrite?: () => void, onListenerError?: (error: unknown) => void, inlineStyles?: RichTextInlineStyleRegistry);
    /** Returns a detached snapshot of the current editable document. */
    getDocument(): readonly RichDocNode[];
    /** Returns detached anchor and head positions within the editable document. */
    getSelection(): SheetTextSelection;
    /** Returns the transient composition text, or null outside composition. */
    getComposition(): {
        active: boolean;
        text: string;
    } | null;
    /** Reports undo and redo availability for the active edit draft. */
    getHistoryStatus(): {
        canUndo: boolean;
        canRedo: boolean;
        editing: boolean;
    };
    /** Returns detached inline attributes to apply to subsequently inserted text. */
    getTypingStyle(): Readonly<Record<string, unknown>>;
    /** Supplies detached logical line geometry for vertical movement; this stores no renderer. */
    setNavigationSnapshot(snapshot: LayoutSnapshot): void;
    /** Applies one semantic editing input under the owning command authority. */
    handleInput(input: SheetEditInput): DocEditModelUpdate;
    /** Updates the editable document selection under the owning command authority. */
    setSelection(selection: SheetTextSelection): DocEditModelUpdate;
    /** Applies inline attributes to selected text or the active typing style. */
    setInlineStyle(update: SheetInlineStyleUpdate): DocEditModelUpdate;
    /** Finishes the draft and returns its detached document for atomic Sheet commit planning. */
    commit(): readonly RichDocNode[];
    /** Restores the original draft document without changing committed Sheet content. */
    cancel(): void;
    /** Releases draft listeners and prevents further model access. */
    dispose(): void;
}

/** Enumerates SheetSelectionSource values. */
declare enum SheetSelectionSource {
    Pointer = "pointer",
    Keyboard = "keyboard",
    Api = "api"
}

/** How a selection command updates disjoint local selections. */
declare enum SheetAdditionalSelectionMode {
    AppendCurrent = "append-current",
    Clear = "clear",
    Preserve = "preserve"
}
/** Public programmatic input for selecting a rectangular sheet range. */
interface SheetSelectRangeInput {
    /** Final selected range anchor. */
    readonly anchor: Point;
    /** Final selected range focus. */
    readonly focus: Point;
    /** Optional active anchor stored for in-progress pointer or keyboard interactions. */
    readonly activeAnchor?: Point;
    /** Optional active focus stored for in-progress pointer or keyboard interactions. */
    readonly activeFocus?: Point;
    /** Origin of this selection change. */
    readonly source?: SheetSelectionSource;
    /** Whether the command should also scroll the selection into view. */
    readonly ensureVisible?: boolean;
    /** Transition applied to disjoint local selections at commit. */
    readonly additionalSelectionMode?: SheetAdditionalSelectionMode;
    /** Keyboard navigation anchor and cursor to publish with this selection. */
    readonly navigation?: {
        readonly origin: Point;
        readonly cursor: Point;
    };
}
declare const SelectRangeCommand: SheetCommandDefinition<SheetSelectRangeInput, SheetCommandResult>;
/** Typed query for the active rectangular selection, independent of selection storage. */
declare const GetSelection: SheetQueryDefinition<void, SheetRangeBounds | null>;

/** Source text and transient edit selection for the active Sheet cell. */
interface SheetFormulaBarState {
    readonly cell: Point | null;
    readonly range: {
        readonly start: Point;
        readonly end: Point;
    } | null;
    readonly text: string;
    readonly editing: boolean;
    readonly selectionStart: number;
    readonly selectionEnd: number;
}
declare const SheetFormulaBarObservation: StateObservationDefinition<SheetFormulaBarState>;

/** Reports whether an active cell edit must be committed before a host formatting action. */
declare const IsCellEditingQuery: SheetQueryDefinition<void, boolean>;

/** Read surface returned to plugins without graph mutation methods. */
type WorkbookFormulaDependencyGraphReader = Pick<WorkbookFormulaDependencyGraph, 'getFormulaResult' | 'isDirty' | 'getDirtyFormulaCells' | 'hasFormulaCell' | 'getDependencies' | 'getBrokenReferences' | 'hasBrokenReferences' | 'getDependents' | 'getFormulaCells' | 'size' | 'dirtySize' | 'resultSize'>;
/** Reason a workbook formula reference can no longer resolve. */
declare const WorkbookFormulaBrokenReferenceReason: {
    readonly SheetDeleted: "sheetDeleted";
    readonly ReferenceDeleted: "referenceDeleted";
};
/** Reason a workbook formula reference can no longer resolve. */
type WorkbookFormulaBrokenReferenceReason = (typeof WorkbookFormulaBrokenReferenceReason)[keyof typeof WorkbookFormulaBrokenReferenceReason];
/** Dependency graph reference entry kinds that are not normal workbook formula references. */
declare const WorkbookFormulaGraphReferenceKind: {
    readonly Broken: "broken";
};
/** Dependency graph reference entry kind value. */
type WorkbookFormulaGraphReferenceKind = (typeof WorkbookFormulaGraphReferenceKind)[keyof typeof WorkbookFormulaGraphReferenceKind];
/** Dependency entry retained after a workbook formula reference becomes invalid. */
interface WorkbookFormulaBrokenReference {
    readonly kind: typeof WorkbookFormulaGraphReferenceKind.Broken;
    readonly reason: WorkbookFormulaBrokenReferenceReason;
    readonly sheetId: WorkbookSheetId;
    readonly reference: WorkbookFormulaReference;
}
/** Dependency entry stored by the workbook formula graph. */
type WorkbookFormulaGraphReference = WorkbookFormulaReference | WorkbookFormulaBrokenReference;
/** Workbook-qualified dependency graph owned by WorkbookFormulaPlugin. */
declare class WorkbookFormulaDependencyGraph {
    #private;
    /** Registers dependencies for one workbook-qualified formula cell. */
    updateFormulaCell(formulaCell: WorkbookCellReference, dependencies: readonly WorkbookFormulaReference[]): void;
    /** Registers graph references for one formula cell, including broken references. */
    updateFormulaCellReferences(formulaCell: WorkbookCellReference, dependencies: readonly WorkbookFormulaGraphReference[]): void;
    /** Removes one formula cell and every reverse edge it owns. */
    removeFormulaCell(formulaCell: WorkbookCellReference): void;
    /** Removes formulas on a deleted sheet and marks references to that sheet as broken. */
    removeSheet(sheetId: WorkbookSheetId): void;
    /** Marks formulas that depend on changed workbook cells as dirty, including transitive formula chains. */
    markDirty(changedCells: readonly WorkbookCellReference[]): readonly WorkbookCellReference[];
    /** Stores a derived workbook formula result and marks the formula clean. */
    setFormulaResult(formulaCell: WorkbookCellReference, result: FormulaValue): void;
    /** Returns a derived workbook formula result, or #REF! when references are broken. */
    getFormulaResult(formulaCell: WorkbookCellReference): FormulaValue | undefined;
    /** Reports whether one workbook formula cell needs recalculation. */
    isDirty(formulaCell: WorkbookCellReference): boolean;
    /** Returns every workbook-qualified formula cell currently marked dirty. */
    getDirtyFormulaCells(): readonly WorkbookCellReference[];
    /** Marks formula cells themselves dirty after an external evaluation service changes. */
    markFormulaCellsDirty(formulaCells: readonly WorkbookCellReference[]): void;
    /** Reports whether one workbook-qualified cell is registered as a formula cell. */
    hasFormulaCell(formulaCell: WorkbookCellReference): boolean;
    /** Returns workbook-qualified dependencies owned by one formula cell. */
    getDependencies(formulaCell: WorkbookCellReference): readonly WorkbookFormulaGraphReference[];
    /** Returns broken references owned by one formula cell. */
    getBrokenReferences(formulaCell: WorkbookCellReference): readonly WorkbookFormulaBrokenReference[];
    /** Reports whether one formula cell currently contains broken references. */
    hasBrokenReferences(formulaCell: WorkbookCellReference): boolean;
    /** Returns formula cells that currently depend on the given workbook cell. */
    getDependents(cell: WorkbookCellReference): readonly WorkbookCellReference[];
    /** Returns every workbook-qualified formula cell currently registered. */
    getFormulaCells(): readonly WorkbookCellReference[];
    /** Removes every formula and dependency edge. */
    clear(): void;
    /** Number of formula cells currently registered in the workbook graph. */
    get size(): number;
    /** Number of formula cells currently marked dirty. */
    get dirtySize(): number;
    /** Number of cached formula results currently retained by the workbook graph. */
    get resultSize(): number;
}

/** Result returned after recalculating workbook-level dirty formulas. */
interface RecalculateWorkbookFormulasCommandResult {
    /** Formula cells recalculated by this command. */
    readonly recalculatedCells: readonly WorkbookCellReference[];
    /** Formula cells still dirty after the command completes. */
    readonly remainingDirtyCells: readonly WorkbookCellReference[];
}

declare class WorkbookFormulaPlugin extends WorkbookPlugin {
    #private;
    static readonly symbol: unique symbol;
    /** Registers one workbook-owned formula runtime shared by mounted Sheet editors. */
    static registerServices({ container }: WorkbookPluginServiceContext): void;
    /** Shares the workbook function registry with each mounted Sheet editor. */
    getSheetServices(context: WorkbookCompanionSheetPluginContext): readonly {
        token: symbol;
        value: unknown;
    }[];
    /** Registers workbook formula commands. */
    registerCommands(commands: WorkbookCommandBus): void;
    /** Registers workbook formula diagnostic observations. */
    registerObservations(observations: ObservationRegistry): void;
    /** Contributes the active-sheet companion that forwards committed Sheet transactions. */
    getSheetPlugins(context: WorkbookCompanionSheetPluginContext): readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
    /** Starts observing workbook state for this WorkbookEditor instance. */
    initialize(context: WorkbookPluginContext): () => void;
    /** Returns the workbook-qualified dependency graph owned by this plugin instance. */
    getDependencyGraph(): WorkbookFormulaDependencyGraphReader;
    /** Parses a displayed cross-sheet reference against the latest workbook sheet names. */
    parseReference(reference: string): ParsedWorkbookFormulaReference;
    /** Formats a stable workbook reference with the latest workbook sheet name. */
    formatReference(reference: ParsedWorkbookFormulaReference): string;
    /** Registers workbook-qualified dependencies for one formula cell. */
    updateFormulaCell(formulaCell: ParsedWorkbookFormulaReference, dependencies: readonly WorkbookFormulaReference[]): void;
    /** Registers and compiles one workbook formula source. */
    setFormulaCellFormula(formulaCell: ParsedWorkbookFormulaReference, formulaSource: string): void;
    /** Removes workbook formula bookkeeping for one formula cell. */
    removeFormulaCell(formulaCell: WorkbookCellReference): void;
    /** Returns a workbook-level formula result when the skeleton can determine one. */
    getFormulaResult(formulaCell: ParsedWorkbookFormulaReference): FormulaValue | undefined;
    /** Returns the workbook-owned result for direct and transitive workbook references. */
    getSheetFormulaResult(sheetId: WorkbookSheetId, row: number, col: number): FormulaValue | undefined;
    /** Returns display-ready formula source for workbook formulas on one mounted sheet. */
    getSheetFormulaSource(sheetId: WorkbookSheetId, row: number, col: number): string | undefined;
    /** Rejects moves requiring reference edits outside the current Sheet transaction boundary. */
    assertSheetRangeMoveSupported(sheetId: WorkbookSheetId, context: SheetRangeMoveContext): void;
    /** Rejects qualified reference rewrites that cannot be persisted by a single Sheet transaction. */
    assertSheetStructureMoveSupported(sheetId: WorkbookSheetId, context: SheetStructureMoveContext): void;
    /** Stores a derived workbook formula result and marks the formula clean. */
    setFormulaResult(formulaCell: ParsedWorkbookFormulaReference, result: FormulaValue): void;
    /** Recalculates workbook formulas currently marked dirty. */
    recalculateDirtyFormulas(): RecalculateWorkbookFormulasCommandResult;
    /** Receives a committed Sheet transaction from the active SheetEditor companion. */
    observeSheetTransaction(sheetId: WorkbookSheetId, transaction: Transaction): void;
}

/** Options for workbook document-state serialization. */
interface WorkbookDocumentStateSerializationOptions<TSheetState extends SheetDocumentState = SheetDocumentState> {
    /** Registry that owns Sheet document-state module serialization. */
    readonly sheetRegistry?: DocumentStateCodecRegistry<TSheetState>;
}
/** Serializes a workbook document state into the stable SearSuite JSON format. */
declare function serializeWorkbookDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(documentState: WorkbookDocumentState<TSheetState>, options?: WorkbookDocumentStateSerializationOptions<TSheetState>): SearWorkbookFile<WorkbookSheetDescriptor>;
/** Deserializes a stable SearSuite JSON workbook file into runtime document state. */
declare function deserializeWorkbookDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(payload: unknown, options?: WorkbookDocumentStateSerializationOptions<TSheetState>): WorkbookDocumentState<TSheetState>;

/** Current live SheetEditor mounted by one WorkbookEditor instance. */
interface WorkbookActiveSheetEditorSnapshot {
    /** Stable id of the sheet mounted by the live editor. */
    readonly sheetId: WorkbookSheetId;
    /** Live editor owned by the workbook assembly. */
    readonly editor: SheetEditor;
}
/** Current live active SheetEditor, updated only when the mounted editor changes. */
declare const WorkbookActiveSheetEditorObservation: StateObservationDefinition<WorkbookActiveSheetEditorSnapshot>;

/** Read-only access to SheetEditor instances owned by one WorkbookEditor. */
interface WorkbookSheetsApi {
    /** Returns the stable id of the active sheet. */
    getActiveId(): WorkbookSheetId;
    /** Returns the SheetEditor mounted for the active sheet. */
    getActiveEditor(): SheetEditor;
    /** Returns the mounted SheetEditor when sheetId is active; detached sheets return null. */
    getEditor(sheetId: WorkbookSheetId): SheetEditor | null;
}

/** Input passed when the workbook assembly creates one active SheetEditor. */
interface WorkbookSheetClientFactoryInput {
    readonly sheetId: WorkbookSheetId;
    readonly configuration: SheetKernelConfiguration;
}
type WorkbookSheetClientFactory = (input: WorkbookSheetClientFactoryInput) => SheetEditor;
/** Read-only active SheetEditor capture hook used by custom hosts and focused tests. */
interface WorkbookSheetStateCaptureInput {
    readonly sheetId: WorkbookSheetId;
    readonly editor: SheetEditor;
    readonly sheetState: SheetDocumentState;
    readonly documentState: WorkbookDocumentState<SheetDocumentState>;
}
type WorkbookSheetStateCapture = (input: WorkbookSheetStateCaptureInput) => SheetDocumentState;
/** Read-only active SheetEditor session capture hook. */
interface WorkbookSheetSessionStateCaptureInput {
    readonly sheetId: WorkbookSheetId;
    readonly editor: SheetEditor;
    readonly sessionState: SheetSessionState | undefined;
}
type WorkbookSheetSessionStateCapture = (input: WorkbookSheetSessionStateCaptureInput) => SheetSessionState | undefined;
/** Public configuration accepted by createWorkbookEditor(). */
interface WorkbookRuntimeConfiguration {
    readonly documentState: WorkbookDocumentState<SheetDocumentState>;
    readonly sessionState?: WorkbookSessionState;
    readonly adapters: SheetRuntimeAdapters;
    readonly plugins?: readonly WorkbookPluginImplementation[];
    readonly sheetPlugins?: readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
    readonly sheetClientFactory?: WorkbookSheetClientFactory;
    readonly captureSheetState?: WorkbookSheetStateCapture;
    readonly captureSheetSessionState?: WorkbookSheetSessionStateCapture;
    readonly warn?: (message: string, ...details: unknown[]) => void;
    /** One-time assembly callback for registering host-owned commands. */
    readonly onCreated?: (editor: WorkbookEditor) => void;
}
/** Public workbook facade returned by createWorkbookEditor(). */
interface WorkbookEditor {
    /** The supported command entry point for workbook user and program actions. */
    readonly commands: WorkbookCommandBus;
    /** Typed editor-local state and event observations exposed to the host. */
    readonly observations: ObservationRegistry;
    /** Read-only access to typed services owned by this editor's isolated runtime. */
    readonly services: WorkbookRuntimeCapabilityReader;
    /** Read-only access to document-owned workbook state. */
    readonly document: WorkbookDocumentApi;
    /** Read-only access to the active and mounted SheetEditor. */
    readonly sheets: WorkbookSheetsApi;
    /** Releases the active SheetEditor, plugins, observations, commands, and editor-local services. */
    destroy(): void;
}

/** Current workbook-owned document snapshot. */
interface ExportWorkbookStateCommandResult {
    readonly documentState: WorkbookDocumentState<SheetDocumentState>;
}
declare const ExportWorkbookStateCommand: WorkbookCommandDefinition<void, ExportWorkbookStateCommandResult>;

/** Canonical chart types shared by persistence, commands, geometry and hosts. */
declare const SheetChartType: {
    readonly Column: "column";
    readonly StackedColumn: "stackedColumn";
    readonly PercentColumn: "percentColumn";
    readonly Bar: "bar";
    readonly StackedBar: "stackedBar";
    readonly PercentBar: "percentBar";
    readonly Line: "line";
    readonly StackedLine: "stackedLine";
    readonly PercentLine: "percentLine";
    readonly Area: "area";
    readonly StackedArea: "stackedArea";
    readonly PercentArea: "percentArea";
    readonly Pie: "pie";
    readonly PieOfPie: "pieOfPie";
    readonly BarOfPie: "barOfPie";
    readonly Doughnut: "doughnut";
    readonly Radar: "radar";
    readonly RadarMarkers: "radarMarkers";
    readonly RadarFilled: "radarFilled";
    readonly Scatter: "scatter";
    readonly ScatterSmoothMarkers: "scatterSmoothMarkers";
    readonly ScatterSmooth: "scatterSmooth";
    readonly ScatterLineMarkers: "scatterLineMarkers";
    readonly ScatterLine: "scatterLine";
    readonly Bubble: "bubble";
    readonly Combo: "combo";
};
type SheetChartType = (typeof SheetChartType)[keyof typeof SheetChartType];

/** Supported legend placements inside the chart frame. */
declare const SheetChartLegend: {
    readonly Top: "top";
    readonly Bottom: "bottom";
    readonly Left: "left";
    readonly Right: "right";
    readonly None: "none";
};
/** Supported legend placements inside the chart frame. */
type SheetChartLegend = (typeof SheetChartLegend)[keyof typeof SheetChartLegend];
/** Portable numeric label formats. */
declare const SheetChartValueFormat: {
    readonly Number: "number";
    readonly Percent: "percent";
    readonly Scientific: "scientific";
};
/** Portable numeric label formats. */
type SheetChartValueFormat = (typeof SheetChartValueFormat)[keyof typeof SheetChartValueFormat];
/** Supported marks for individual combination-chart series. */
declare const SheetChartSeriesMark: {
    readonly Column: "column";
    readonly Line: "line";
    readonly Area: "area";
};
/** Supported marks for individual combination-chart series. */
type SheetChartSeriesMark = (typeof SheetChartSeriesMark)[keyof typeof SheetChartSeriesMark];
/** Inclusive fixed source rectangle using zero-based row/column coordinates. */
interface SheetChartRange {
    /** Inclusive upper-left [row, column] coordinate. */
    readonly start: readonly [number, number];
    /** Inclusive lower-right [row, column] coordinate. */
    readonly end: readonly [number, number];
}
/** Chart bounds in logical document coordinates. */
interface SheetChartFrame {
    /** Horizontal position in logical document coordinates. */
    readonly x: number;
    /** Vertical position in logical document coordinates. */
    readonly y: number;
    /** Frame width in logical document units; minimum 160. */
    readonly width: number;
    /** Frame height in logical document units; minimum 120. */
    readonly height: number;
}
/** Explicit per-series overrides; empty names and null colors inherit data and palette defaults. */
interface SheetChartSeriesStyle {
    /** Explicit series display name; empty inherits the source header. */
    readonly name: string;
    /** Six-digit hex color override, or null to inherit the palette. */
    readonly color: string | null;
    /** Whether numeric labels are visible for this scope. */
    readonly showLabels: boolean;
    /** Portable geometry mark for this series or type. */
    readonly mark: SheetChartSeriesMark;
}
/** Fixed-coordinate, current-sheet data binding. Series indexes are zero-based within the selected range. */
interface SheetChartSource {
    /** Detached source projection for imported series with independent ranges or literal values. */
    readonly snapshot?: readonly (readonly (string | number | null)[])[];
    /** Inclusive fixed rectangle in the current Sheet. */
    readonly range: SheetChartRange;
    /** Whether source rows and columns exchange roles. */
    readonly transpose: boolean;
    /** Whether the first projected row supplies series names. */
    readonly firstRowHeaders: boolean;
    /** Whether the configured category column supplies categories or numeric X values. */
    readonly firstColumnCategories: boolean;
    /** Whether hidden source rows and columns participate. */
    readonly includeHidden: boolean;
    /** Zero-based category column within the projected source rectangle. */
    readonly categoryIndex: number;
    /** Explicit zero-based series columns, or null for automatic selection. */
    readonly seriesIndexes: readonly number[] | null;
}
/** Persisted chart presentation independent of source cell formatting. */
interface SheetChartStyle {
    /** Chart title text. */
    readonly title: string;
    /** Category-axis title text. */
    readonly xTitle: string;
    /** Value-axis title text. */
    readonly yTitle: string;
    /** Legend placement or suppression. */
    readonly legend: SheetChartLegend;
    /** Nonempty sequence of six-digit hex chart colors. */
    readonly palette: readonly string[];
    /** Per-series presentation overrides or projected series data. */
    readonly series: readonly SheetChartSeriesStyle[];
    /** Whether numeric labels are visible for this scope. */
    readonly showLabels: boolean;
    /** Whether value-axis grid lines are drawn. */
    readonly valueGrid: boolean;
    /** Whether category-axis grid lines are drawn. */
    readonly categoryGrid: boolean;
    /** Whether the projected categories and values are reversed. */
    readonly reverseCategories: boolean;
    /** Explicit value-axis minimum, or null for automatic bounds. */
    readonly valueMin: number | null;
    /** Explicit value-axis maximum, or null for automatic bounds. */
    readonly valueMax: number | null;
    /** Portable numeric label format. */
    readonly valueFormat: SheetChartValueFormat;
    /** Label size in logical units, from 6 to 72. */
    readonly fontSize: number;
    /** Host-neutral font family resolved at rendering time. */
    readonly fontFamily: string;
}
/** Document-owned chart object, independent of cell values and host controls. */
interface SheetChartDefinition {
    /** Stable chart document identifier. */
    readonly id: string;
    /** Canonical chart type. */
    readonly type: SheetChartType;
    /** Fixed-coordinate data binding. */
    readonly source: SheetChartSource;
    /** Floating chart position and dimensions. */
    readonly frame: SheetChartFrame;
    /** Persisted chart presentation. */
    readonly style: SheetChartStyle;
}

interface SheetChartSourceError {
    readonly cell: string;
    readonly code: string;
}
/** Numeric data and display identity for one projected series. */
interface SheetChartSeries {
    /** Explicit series display name; empty inherits the source header. */
    readonly name: string;
    /** Finite numeric series values with null gaps. */
    readonly values: readonly (number | null)[];
    /** Adjacent size-column values used by bubble charts. */
    readonly sizes: readonly (number | null)[];
    /** Resolved six-digit hex series color. */
    readonly color: string;
}
/** Bounded source projection ready for portable chart rendering. */
interface SheetChartData {
    /** Projected category display labels. */
    readonly categories: readonly string[];
    /** Finite numeric category coordinates for XY charts; null for other values. */
    readonly xValues: readonly (number | null)[];
    /** Numeric series in source-column order. */
    readonly series: readonly SheetChartSeries[];
    /** Whether source traversal or series allocation exhausted a budget. */
    readonly truncated: boolean;
    /** Formula errors found in the projected source cells. */
    readonly errors?: readonly SheetChartSourceError[];
}

/** Plain committed chart data indexed by stable chart id. */
type SheetChartRecords = Readonly<Record<string, SheetChartDefinition>>;

/** Primitive values accepted by pivot grouping and aggregation. */
type PivotValue = string | number | boolean | null;
/** Ordinary persisted result cells; boolean group members use TRUE/FALSE captions. */
type PivotCellValue = string | number | null;
/** Canonical aggregation policies shared by commands, persistence and hosts. */
declare const PivotAggregation: {
    readonly Sum: "sum";
    readonly Count: "count";
    readonly CountNumbers: "countNumbers";
    readonly Average: "average";
    readonly Min: "min";
    readonly Max: "max";
    readonly Product: "product";
    readonly Median: "median";
    readonly DistinctCount: "distinctCount";
    readonly Variance: "variance";
    readonly PopulationVariance: "populationVariance";
    readonly StandardDeviation: "standardDeviation";
    readonly PopulationStandardDeviation: "populationStandardDeviation";
};
/** A supported pivot aggregation policy. */
type PivotAggregation = (typeof PivotAggregation)[keyof typeof PivotAggregation];
/** Canonical ordering for dimension members. */
declare const PivotSort: {
    readonly Source: "source";
    readonly Ascending: "ascending";
    readonly Descending: "descending";
};
/** A dimension-member ordering policy. */
type PivotSort = (typeof PivotSort)[keyof typeof PivotSort];
/** Canonical display calculations applied after aggregation. */
declare const PivotShowAs: {
    readonly Value: "value";
    readonly PercentRow: "percentRow";
    readonly PercentColumn: "percentColumn";
    readonly PercentGrand: "percentGrand";
};
/** A post-aggregation display calculation. */
type PivotShowAs = (typeof PivotShowAs)[keyof typeof PivotShowAs];
/** Canonical source-record filtering operators. */
declare const PivotFilterOperator: {
    readonly Include: "include";
    readonly Exclude: "exclude";
    readonly Contains: "contains";
    readonly NotContains: "notContains";
    readonly StartsWith: "startsWith";
    readonly EndsWith: "endsWith";
    readonly Greater: "greater";
    readonly GreaterOrEqual: "greaterOrEqual";
    readonly Less: "less";
    readonly LessOrEqual: "lessOrEqual";
    readonly Between: "between";
    readonly Empty: "empty";
    readonly NotEmpty: "notEmpty";
};
/** A supported record-filtering operator. */
type PivotFilterOperator = (typeof PivotFilterOperator)[keyof typeof PivotFilterOperator];

/** Inclusive fixed source rectangle, expressed as zero-based row/column pairs. */
interface PivotRange {
    /** Stable workbook sheet id when the source lives on a different sheet. */
    readonly sheetId?: string;
    /** Saved cache fields for reports whose grouped or calculated data needs Excel to refresh. */
    readonly cachedFields?: readonly string[];
    /** Inclusive first cell. */ readonly start: readonly [number, number];
    /** Inclusive last cell. */ readonly end: readonly [number, number];
}
/** One grouping field from the source header row. */
interface PivotDimension {
    /** Zero-based source column offset. */ readonly field: number;
    /** Member ordering within each parent group. */ readonly sort: PivotSort;
}
/** One numeric or counting measure. */
interface PivotMeasure {
    /** Zero-based source column offset. */ readonly field: number;
    /** Reduction applied to matching records. */ readonly aggregation: PivotAggregation;
    /** Display calculation after reduction. */ readonly showAs: PivotShowAs;
    /** Explicit measure caption; empty derives from field and aggregation. */ readonly caption: string;
}
/** One source-record predicate; multiple predicates are combined with AND. */
interface PivotFilter {
    /** Zero-based source column offset. */ readonly field: number;
    /** Predicate used for this field. */ readonly operator: PivotFilterOperator;
    /** Selected members or predicate arguments. */ readonly values: readonly PivotValue[];
}
/** Persisted configuration; all coordinates belong to the owning Sheet. */
interface PivotTableConfiguration {
    /** User-visible name. */ readonly name: string;
    /** Fixed source range, including one header row. */ readonly source: PivotRange;
    /** Fixed upper-left destination for the materialized result. */ readonly destination: readonly [number, number];
    /** Ordered row grouping fields. */ readonly rows: readonly PivotDimension[];
    /** Ordered column grouping fields. */ readonly columns: readonly PivotDimension[];
    /** Ordered aggregations; displayed across columns. */ readonly values: readonly PivotMeasure[];
    /** Source-record filters. */ readonly filters: readonly PivotFilter[];
    /** Include hidden source records and fields. */ readonly includeHidden: boolean;
    /** Emit parent-group subtotals. */ readonly subtotals: boolean;
    /** Append the grand-total row. */ readonly rowGrandTotal: boolean;
    /** Append the grand-total column group. */ readonly columnGrandTotal: boolean;
    /** Repeat parent labels on every detailed row. */ readonly repeatLabels: boolean;
}
/** One source field available to configuration controls. */
interface PivotSourceField {
    /** Zero-based column offset. */ readonly index: number;
    /** Unique nonempty source header. */ readonly name: string;
}
/** An aggregate group; a shorter path denotes a subtotal or grand total. */
interface PivotGroup {
    /** Typed member identity in dimension order. */ readonly path: readonly PivotValue[];
}
/** A complete bounded report computed from one source snapshot. */
interface PivotTableReport {
    /** Source header metadata. */ readonly fields: readonly PivotSourceField[];
    /** Materialized rectangular cell values including headers. */ readonly cells: readonly (readonly PivotCellValue[])[];
    /** Row groups in displayed order. */ readonly rowGroups: readonly PivotGroup[];
    /** Column groups in displayed order. */ readonly columnGroups: readonly PivotGroup[];
    /** Number of header rows in cells. */ readonly headerRows: number;
    /** Number of records passing filters. */ readonly recordCount: number;
}
/** Document-owned definition and its last successfully materialized report. */
interface PivotTableDefinition {
    /** Stable pivot identity. */ readonly id: string;
    /** Persisted report configuration. */ readonly configuration: PivotTableConfiguration;
    /** Last committed result, used for optimistic output ownership. */ readonly report: PivotTableReport;
}

/** Plain committed pivot definitions indexed by stable table id. */
type PivotTableRecords = Readonly<Record<string, PivotTableDefinition>>;

declare const CellIconShape: {
    readonly Up: "up";
    readonly Right: "right";
    readonly Down: "down";
    readonly Circle: "circle";
    readonly Diamond: "diamond";
    readonly Triangle: "triangle";
    readonly Flag: "flag";
    readonly Star: "star";
    readonly Bar: "bar";
    readonly Check: "check";
    readonly Cross: "cross";
};
type CellIconShape = (typeof CellIconShape)[keyof typeof CellIconShape];
interface CellIcon {
    readonly shape: CellIconShape;
    readonly color: string;
    readonly level?: number;
    readonly totalLevels?: number;
}

declare const CellDataVisualKind: {
    readonly DataBar: "dataBar";
    readonly ColorScale: "colorScale";
    readonly IconSet: "iconSet";
};
type CellDataVisualKind = (typeof CellDataVisualKind)[keyof typeof CellDataVisualKind];
declare const CellDataVisualThresholdKind: {
    readonly Automatic: "automatic";
    readonly Lowest: "lowest";
    readonly Highest: "highest";
    readonly Number: "number";
    readonly Percent: "percent";
    readonly Percentile: "percentile";
};
type CellDataVisualThresholdKind = (typeof CellDataVisualThresholdKind)[keyof typeof CellDataVisualThresholdKind];
declare const CellDataBarFill: {
    readonly Solid: "solid";
    readonly Gradient: "gradient";
};
type CellDataBarFill = (typeof CellDataBarFill)[keyof typeof CellDataBarFill];
interface CellDataVisualThreshold {
    readonly kind: CellDataVisualThresholdKind;
    readonly value?: number;
}
interface CellDataVisualRuleBase {
    readonly id: string;
    readonly priority: number;
    readonly endRow: number;
    readonly endColumn: number;
}
interface CellDataBarRule extends CellDataVisualRuleBase {
    readonly kind: typeof CellDataVisualKind.DataBar;
    readonly minimum: CellDataVisualThreshold;
    readonly maximum: CellDataVisualThreshold;
    readonly fill: CellDataBarFill;
    readonly positiveColor: string;
    readonly negativeColor: string;
}
interface CellColorScaleRule extends CellDataVisualRuleBase {
    readonly kind: typeof CellDataVisualKind.ColorScale;
    readonly minimum: CellDataVisualThreshold;
    readonly maximum: CellDataVisualThreshold;
    readonly minimumColor: string;
    readonly maximumColor: string;
    readonly midpoint?: CellDataVisualThreshold;
    readonly midpointColor?: string;
}
interface CellIconSetRule extends CellDataVisualRuleBase {
    readonly kind: typeof CellDataVisualKind.IconSet;
    readonly preset: string;
    readonly icons: readonly CellIcon[];
    /** Ascending boundaries between icons, from the lowest band upward. */
    readonly thresholds: readonly CellDataVisualThreshold[];
    readonly reverse: boolean;
    readonly iconOnly: boolean;
}
type CellDataVisualRule = CellDataBarRule | CellColorScaleRule | CellIconSetRule;

/** Sparse range anchors owned by the CellDataVisualRule feature. */
declare class CellDataVisualMatrix extends RangeRuleMatrix<CellDataVisualRule> {
    constructor(data?: Readonly<CSRMatrixData<CellDataVisualRule[] | null>>, shape?: [number, number]);
    protected validateRule(rule: CellDataVisualRule, row: number, column: number, shape: number[]): void;
    protected copyRule(rule: CellDataVisualRule): CellDataVisualRule;
}

type ImportedSheetState = SheetDocumentState & {
    readonly charts?: Record<string, SheetChartDefinition>;
    readonly pivotTables?: Record<string, PivotTableDefinition>;
    readonly cellDataVisuals?: CellDataVisualMatrix;
};
/** Bytes of an XLSX file and the document identity assigned by the host. */
interface ExcelImportInput {
    readonly bytes: Uint8Array | ArrayBuffer;
    readonly workbookId: string;
}
/** Builds an independent document ready to pass to a Workbook editor. */
declare function importExcelWorkbook({ bytes, workbookId, }: ExcelImportInput): WorkbookDocumentState<ImportedSheetState>;

type ExcelWorkbookFile = ReturnType<typeof serializeWorkbookDocumentState>;
/** Accepts the durable workbook JSON, including the optional extension module payloads. */
declare function exportExcelWorkbook(file: ExcelWorkbookFile): Uint8Array;

/** Locale contribution registered with the editor-local i18n registry. */
interface SheetI18nLocaleRegistration {
    /** Stable locale id, normally a BCP-47 tag such as en, zh-CN, ja-JP, or fr-FR. */
    readonly locale: string;
    /** User-facing language label supplied by the owner. */
    readonly displayName: string;
    /** Formula date/time parser and formatter for this locale. */
    readonly dateTimeLocale?: FormulaDateTimeLocale;
    /** Formula text byte/width strategy for DBCS-compatible functions. */
    readonly textLocale?: FormulaTextLocale;
    /** Locale-specific date/time symbols used by the shared Excel parser. */
    readonly dateTimeSymbols?: FormulaDateTimeSymbols;
    /** Sheet cell number and date/time display defaults for this locale. */
    readonly cellFormatLocale?: SpreadsheetFormatLocale;
}
/** Normalized locale contribution stored by the editor-local registry. */
interface SheetI18nLocaleEntry {
    /** Stable locale id, normally a BCP-47 tag such as en, zh-CN, ja-JP, or fr-FR. */
    readonly locale: string;
    /** User-facing language label supplied by the owner. */
    readonly displayName: string;
    /** Formula date/time parser and formatter for this locale. */
    readonly dateTimeLocale: FormulaDateTimeLocale;
    /** Formula text byte/width strategy for DBCS-compatible functions. */
    readonly textLocale: FormulaTextLocale;
    /** Locale-specific date/time symbols used by the shared Excel parser. */
    readonly dateTimeSymbols?: FormulaDateTimeSymbols;
    /** Sheet cell number and date/time display defaults for this locale. */
    readonly cellFormatLocale: SpreadsheetFormatLocale;
}
/** Editor-local registry for built-in and third-party locale contributions. */
declare class SheetI18nLocaleRegistry {
    #private;
    /** DI token for resolving SheetI18nLocaleRegistry. */
    static readonly symbol: unique symbol;
    /** Registers one locale contribution and returns an idempotent disposer. */
    register(registration: SheetI18nLocaleRegistration): () => void;
    /** Removes one contribution through the locale owner's command after assembly. */
    unregister(id: number): void;
    /** Seals runtime registrations after every plugin has started. */
    enforceCommandBoundary(isExecuting: () => boolean, dispatchRemoval: (id: number) => void): void;
    /** Returns whether a locale id is registered. */
    has(locale: string): boolean;
    /** Returns a registered locale contribution, if present. */
    get(locale: string): SheetI18nLocaleEntry | undefined;
    /** Returns a required locale contribution. */
    require(locale: string): SheetI18nLocaleEntry;
    /** Lists registered locale contributions in stable locale-id order. */
    list(): readonly SheetI18nLocaleEntry[];
}

/** Locale ids are open so third-party plugins can register their own BCP-47 tags. */
type SheetI18nLocale = string;

/** Editor-local i18n plugin for built-in English and Chinese locale services. */
declare class SheetI18nPlugin extends Plugin<null> implements IFormulaLocaleProvider, ICellFormatLocaleProvider {
    #private;
    /** DI token for resolving SheetI18nPlugin. */
    static readonly symbol: unique symbol;
    /** Stable plugin key for SheetI18nPlugin. */
    static readonly pluginKey: PluginKey;
    /** Publishes this plugin as the editor-local formula locale provider. */
    static registerServices(context: {
        readonly container: Container$1;
    }): void;
    /** Creates a SheetI18nPlugin instance. */
    constructor(locales: SheetI18nLocaleRegistry);
    /** Registers language switching commands. */
    registerCommands(commands: SheetCommandBus): void;
    sealRuntimeWrites(): void;
    /** Registers the current i18n state observation. */
    registerObservations(observations: ObservationRegistry): void;
    /** Registers local i18n state for in-memory editor remounts. */
    registerSessionState(registry: SessionStateRegistry): void;
    /** Publishes the i18n locale registry for third-party locale contributions. */
    registerCapabilities(registry: RuntimeCapabilityRegistry): void;
    /** Discovers formula scheduling after the formula runtime has registered its services. */
    initialize(context: {
        readonly container: Container$1;
    }): void;
    /** IFormulaLocaleProvider implementation. */
    getDateTimeLocale(): FormulaDateTimeLocale;
    /** IFormulaLocaleProvider implementation. */
    getTextLocale(): FormulaTextLocale;
    /** ICellFormatLocaleProvider implementation. */
    getCellFormatLocale(): SpreadsheetFormatLocale;
    /** Returns the active locale. */
    getLocale(): SheetI18nLocale;
    /** Updates the active locale and notifies observers. */
    setLocale(locale: SheetI18nLocale): void;
    /** Toggles between English and Chinese. */
    toggleLocale(): void;
    /** Registers private plugin state. */
    registerState(): {
        key: PluginKey;
        state: null;
        dataEngine: {
            enabled: boolean;
        };
    };
    /** Applies no document mutations because i18n is local runtime state. */
    apply(state: null, _transaction: Transaction): null;
}

/** Input for setting the editor-local language. */
interface SetSheetLocaleInput {
    readonly locale: string;
}
/** Command that updates the editor-local language. */
declare const SetSheetLocaleCommand: SheetCommandDefinition<SetSheetLocaleInput, SheetCommandResult>;

/** Scroll offset snapshot published to render and coordinate subscribers. */
interface ScrollManagerState {
    /** Current horizontal scroll offset in world coordinates. */
    x: number;
    /** Current vertical scroll offset in world coordinates. */
    y: number;
    /** Horizontal input delta that produced the update. */
    deltaX: number;
    /** Vertical input delta that produced the update. */
    deltaY: number;
}
/** Callback notified whenever ScrollManager commits a new scroll state. */
type ScrollSubscriber = (state: ScrollManagerState) => void;
/** Platform adapter that connects a scroll event source to ScrollManager. */
type ScrollPublisher = (manager: ScrollManager, updateState: (newState: ScrollManagerState) => void) => () => void;
/** Owns viewport scroll state and fans updates out to render subscribers. */
declare class ScrollManager {
    #private;
    /** DI token for resolving the scroll manager. */
    static readonly symbol: symbol;
    /** Creates a scroll manager for a viewport of the given dimensions. */
    constructor(width: number, height: number);
    /** Closes direct viewport writes after the owning editor finishes restoration. */
    enforceCommandBoundary(isExecuting: () => boolean): void;
    /** Reserves publisher cleanup for the owning editor. */
    enforceTeardownBoundary(ownerToken: object): void;
    /** Returns the previous committed scroll state. */
    getPreviousState(): ScrollManagerState | null;
    /** Returns the viewport dimensions as `[width, height]`. */
    getShape(): [number, number];
    /** Returns the maximum logical scroll positions for platform adapters. */
    getContentBoundary(): [number, number];
    /** Updates viewport dimensions and clamps the current position without emitting a scroll render. */
    resize(width: number, height: number): void;
    /** Returns the current committed scroll state. */
    getState(): ScrollManagerState;
    /**
     * Returns the scroll state that render strategies should use for viewport
     * copy planning.
     *
     * `deltaX` and `deltaY` are computed from the last position marked as
     * rendered to the current committed position. This keeps wheel scrolling and
     * programmatic `scrollTo()` jumps on the same delta convention expected by
     * `RasterCopyPlan`: previous minus current.
     */
    getRenderScrollState(): ScrollManagerState;
    /** Returns whether the current scroll position has not yet been rendered. */
    hasUnrenderedScroll(): boolean;
    /** Marks the current committed scroll position as consumed by a render frame. */
    markScrollStateRendered(): void;
    /** Routes platform-originated viewport input through the host's action boundary. */
    setInputUpdateExecutor(executor: (state: ScrollManagerState) => void): void;
    /** Applies platform scroll data within the owning editor's command. */
    applyInputScroll(state: ScrollManagerState): void;
    /** Binds programmatic scroll requests to the owning editor's command bus. */
    setScrollToExecutor(executor: (x: number, y: number) => void): void;
    /** Requests an absolute scroll position through the owning editor. */
    requestScrollTo(x: number, y: number): void;
    /**
     * Directly set the scroll position (x, y) in the manager's state.
     *
     * Useful for programmatic scroll jumps (e.g. "scroll to cell A1").
     * For normal scroll events, use addPublisher + update() instead,
     * which clamps the position to the content boundary.
     */
    setPosition(x: number, y: number): void;
    /**
     * Programmatically scroll to an absolute position, clamped to the content
     * boundary, and notify all subscribers so the render pipeline re-draws.
     */
    scrollTo(x: number, y: number): void;
    /**
     * Set the content boundary for scroll clamping.
     *
     * @param maxWidth  Maximum scrollable x position (contentWidth - viewportWidth)
     * @param maxHeight Maximum scrollable y position (contentHeight - viewportHeight)
     *
     * This should be called after initialization once the total sheet dimensions
     * are known (e.g. by expandTreeBoundaryToSheetSize).
     */
    setContentBoundary(maxWidth: number, maxHeight: number): void;
    /**
     * Returns the viewport rectangle as (0, 0, width, height).
     *
     * The scroll position is NOT included in the returned rect.
     * Consumers that need the world-coordinate viewport should construct
     * their own rect using scrollState.x/y (available via getState()).
     *
     * Historically this method returned (state.x, state.y, width, height),
     * but since ScrollManager.update() now clamps state.x/y in-place,
     * including them caused double-offset bugs in render strategies that
     * already add scrollState.x/y to compute world-coordinate query rects.
     */
    getPositionRect(): PositionRect<HexColor>;
    /** Connects a scroll-event source and returns an idempotent disposer. */
    addPublisher(publisher: ScrollPublisher): () => void;
    /**
     * Subscribes to scroll-state changes and returns an idempotent disposer.
     * `prepend` is reserved for updates that must run before render strategies.
     */
    subscribeScroll(callback: ScrollSubscriber, prepend?: boolean): () => void;
    /** Disconnects publishers and subscribers owned by this manager. */
    destroy(ownerToken?: object): void;
}

/** Host-tunable parameters for Safari-style boundary resistance and return motion. */
interface RubberBandConfig {
    enabled: boolean;
    /** Initial slope of the rubber-band curve. Lower values reduce sensitivity. */
    resistance: number;
    /** Fraction of touch resistance used for wheel input at a boundary. */
    wheelResistanceScale?: number;
    /** Wheel displacement limit as a multiple of the viewport size. */
    wheelMaxViewportScale?: number;
    /** Touch displacement limit in viewport pixels. */
    maxOffset: number;
    /** Default delay used when release is called without an explicit delay. */
    returnDelay: number;
    /** Spring mass used by the damped harmonic return motion. */
    springMass: number;
    /** Spring stiffness used by the damped harmonic return motion. */
    springStiffness: number;
    /** Viscous damping used by the damped harmonic return motion. */
    springDamping: number;
}

/** Host-tunable direction-lock parameters for DOM scrolling gestures. */
interface ScrollAxisLockConfig {
    enabled: boolean;
    /** Accumulated pixels required before selecting the dominant axis. */
    activationThreshold: number;
    /** Wheel silence in milliseconds that separates two gestures. */
    wheelEndDelay: number;
}

/**
 * Base class for host scroll adapters.
 *
 * Concrete scrollers own platform scroll surfaces while ScrollManager owns the
 * platform-neutral viewport state.
 */
declare abstract class Scroller {
    /** DI token for resolving the active scroller adapter. */
    static readonly symbol: symbol;
    /** Configuration engine available to concrete scroller adapters. */
    readonly configEngine: ConfigEngine;
    /** DI token used by hosts that provide a scroller container. */
    static readonly ContainerSymbol: symbol;
    /** Constructs a scroller adapter. */
    constructor();
}

/**
 * Represents an event listener system that allows adding, removing, and managing event handlers.
 * Supports default event types and allows extension with custom event types.
 */
declare class EventListener<CustomEventTypes extends string = never> {
    #private;
    /** Closes registration changes after an owning runtime has assembled. */
    enforceWriteBoundary(assertWrite: () => void, teardownToken: object): void;
    /** Allows the owning runtime to release listeners during teardown. */
    protected beginTeardown(ownerToken?: object): void;
    protected finishTeardown(): void;
    protected assertWriteAllowed(): void;
    /**
     * Registers an event handler for a specific event.
     * @param eventString - The name of the event to listen for.
     * @param handler - The function to be called when the event is triggered.
     * @returns The current instance to allow method chaining.
     */
    on(eventString: CustomEventTypes, handler: Function): this;
    /**
     * Removes event handlers for a specific event or all events.
     * @param eventString - The name of the event to remove handlers for. If not provided, all event handlers are removed.
     */
    off(eventString?: CustomEventTypes, handler?: Function): void;
    /**
     * Triggers an event, calling all associated handlers in registration order.
     *
     * Propagation control:
     * If any handler synchronously returns `false`, dispatch to subsequent handlers stops.
     * Returning `true` / `undefined` / `void` means dispatch continues.
     *
     * This enables ordered plugin suppression for the same event (for example, a cell
     * editor can block a selection plugin on `dblClick`) without direct plugin-to-plugin
     * state mutation.
     *
     * @param eventString - The name of the event to trigger.
     * @param args - Arguments to pass to the event handlers.
     * @returns `false` if a handler actively stopped propagation; otherwise `true`.
     */
    emit(eventString: CustomEventTypes, ...args: unknown[]): boolean;
}

/** Scene node that owns, queries, and serializes an ordered child collection. */
declare class Container extends EventListener<string> {
    #private;
    /** Unique random color key for hit detection. */
    readonly randomColorKey: HexColor | null;
    /** The direct scene children in paint order. */
    get children(): HexColor[];
    /** Creates a Container instance. */
    constructor();
    /** Iterates every descendant in scene order. */
    descendants(): never[];
    /** Adds the value. */
    add(child: Container): this;
    /** Adds the value. */
    add(children: Container[]): this;
    /** Removes the value. */
    remove(): void;
    /** Returns descendants whose boundaries intersect the supplied rectangle. */
    query(): void;
    /** Updates the indexed boundary after geometry changes. */
    updateBoundary(): void;
    /** Serializes this scene structure into diagnostic JSON. */
    toJSON(): {};
}

/** Stable key used by SceneGraph, Tree and DataStorage to identify render nodes. */
type RenderNodeKey = string;
/** Color key used only by hit-canvas rendering and pixel-to-node lookup. */
type HitColorKey = HexColor;
/** Primitive shapes available to feature-contributed cell layers. */
declare const CellVisualLayerShape: {
    readonly Rectangle: "rectangle";
    readonly TopLeftTriangle: "topLeftTriangle";
};
type CellVisualLayerShape = (typeof CellVisualLayerShape)[keyof typeof CellVisualLayerShape];
/** One text label drawn within a feature-contributed visual layer. */
interface CellVisualLabel {
    readonly text: string;
    readonly fill: string;
    readonly color?: string;
}
/** A visual rectangle, icon or sequence of labels within its cell bounds. */
interface CellVisualLayer {
    readonly slot: string;
    /** Paint order among visual layers; use values from 0 to 1, with higher values drawn later. */
    readonly zIndex?: number;
    readonly shape?: CellVisualLayerShape;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly fill?: string | {
        readonly start: string;
        readonly end: string;
    };
    /** Ordered labels, clipped to the layer bounds without changing the cell value. */
    readonly labels?: readonly CellVisualLabel[];
    readonly icon?: {
        readonly shape: CellVisualIconShape;
        readonly color: string;
        readonly level?: number;
        readonly totalLevels?: number;
    };
}
/** Type contract for NodeProperties. */
type NodeProperties = {
    /**
     * Stable render-node key.
     *
     * When omitted, Node falls back to its generated hit color key for backwards
     * compatibility. Semantic render nodes should provide stable ids such as
     * block ids here instead of using hit colors as identity.
     */
    nodeKey?: RenderNodeKey | undefined;
    top?: number | undefined;
    left?: number | undefined;
    right?: number | undefined;
    bottom?: number | undefined;
    depth?: number | undefined;
    fill?: string | undefined;
    /** Foreground color used by text-rendering nodes. */
    textStyle?: SheetCellTextStyle | undefined;
    textColor?: string | undefined;
    /** Suppresses projected text while preserving its underlying value. */
    hideText?: boolean | undefined;
    /** Space reserved before projected text for a cell visual. */
    contentInsetStart?: number | undefined;
    /** Space reserved after projected text for a cell visual. */
    contentInsetEnd?: number | undefined;
    /** Maximum width available to single-line text across adjacent empty cells. */
    textOverflowWidth?: number | undefined;
    /** Character repeated to fill the remaining inline width of formatted text. */
    textFillCharacter?: string | undefined;
    /** Raw General-format number fitted against the actual render width. */
    fitNumberValue?: number | undefined;
    stroke?: string | undefined;
    strokeWidth?: number | undefined;
    /** Paints only the owned interior border edges of a shared grid. */
    borderEdges?: RichTextBlockBox['borderEdges'];
    /** Keeps an owned border's width constant in view units when zooming. */
    borderWidthInViewUnits?: boolean | undefined;
    /** Keeps a rectangular stroke fully inside the node's bounds. */
    strokeInside?: boolean | undefined;
    lineDash?: number[] | undefined;
    cornerRadius?: [number, number, number, number] | undefined;
    horizontalAlign?: SheetHorizontalAlignment | undefined;
    verticalAlign?: SheetVerticalAlignment | undefined;
    isEdit?: boolean | undefined;
    /** Stable semantic ownership exposed by retained render targets. */
    semanticOwner?: string | undefined;
    /** Stable semantic role exposed by retained render targets. */
    semanticRole?: string | undefined;
    /**
     * Optional world-coordinate clip applied by OverlayRenderStrategy.
     * Overlay nodes normally render above sticky UI; this lets a visual stay
     * within a host-defined content region instead (for example, a sheet
     * selection must not draw over row/column headers).
     */
    overlayClipRect?: PositionRectProps | undefined;
    /**
     * Visual-only nodes do not participate in hit canvas.
     *
     * Background: `FixBoxNode.drawHit` fills the entire rect with random color for Hit Canvas lookup.
     * But once visual-only nodes (such as selection strokes and header highlight backgrounds)
     * enter the Hit Canvas,
     * they can cover underlying cell hit colors and block click-through.
     * Setting `skipHit: true` in properties makes `drawHit` skip directly.
     */
    skipHit?: boolean | undefined;
    /**
     * Business marker: true when selection represents a whole row or whole column range.
     * Dirty render may use this to choose a different redraw shape.
     */
    shouldBeClipInDirtyRender?: boolean | undefined;
};

/** Shared spatial-index contract. The item shape is owned by each index. */
declare abstract class Tree<T> {
    /** DI token for resolving Tree. */
    static readonly symbol: symbol;
    /** The parent spatial node, or null at the root. */
    parent: Tree<T> | null;
    protected boundary: PositionRect<HexColor>;
    /** The maximum number of entries retained by this spatial node. */
    readonly capacity: number;
    /** Creates a Tree instance. */
    constructor(boundary: PositionRect<HexColor>, capacity: number);
    /** Inserts a bounded entry into the spatial index. */
    abstract insert(item: T): boolean;
    /** Removes the value. */
    abstract remove(item: T, predicate?: (rect: PositionRect<HexColor>) => boolean): boolean;
    /** Clears state owned by Tree. */
    abstract clear(): void;
    /** Returns indexed entries whose boundaries intersect the supplied rectangle. */
    abstract query(range: PositionRect<HexColor>): T[];
    /** Returns the boundary. */
    abstract getBoundary(): PositionRect<HexColor>;
    /** Updates the indexed boundary after geometry changes. */
    abstract updateBoundary(boundary: PositionRect<HexColor>): void;
    /** Serializes this scene structure into diagnostic JSON. */
    abstract toJSON?(): object;
}

/**
 * Frame-scoped dirty-region tracker.
 *
 * A scene mutation may replace several view extensions before the render pass starts.
 * Every affected region must therefore remain recorded until
 * DirtyRenderStrategy has consumed the frame.  In particular, node replacement
 * must never clear regions recorded by an earlier replacement in that frame.
 *
 */
declare class FrameDirtyTracker {
    #private;
    /** DI token for resolving FrameDirtyTracker. */
    static readonly symbol: symbol;
    /** Creates a FrameDirtyTracker instance. */
    constructor(tree: Tree<PositionRect<HexColor>>);
    /** Pending body damage must be consumed before reusing cached body pixels. */
    get hasDamage(): boolean;
    /** Records a region until the current dirty render pass finishes. */
    mark(rect: PositionRect<HexColor>): void;
    /**
     * Frame-end full cleanup (called by DirtyRenderStrategy.render()).
     * All items are removed regardless of generation.
     */
    clear(): void;
    /** Returns dirty regions intersecting the supplied frame bounds. */
    query(range: PositionRect<HexColor>): PositionRect<HexColor>[];
    /** Returns the boundary. */
    getBoundary(): PositionRect<HexColor>;
}

/** Semantic ownership metadata attached to drawing for retained targets and diagnostics. */
interface RenderNodeSemantics {
    /** Plugin or scene owner responsible for the drawn node. */
    readonly owner?: string | undefined;
    /** Semantic role of the drawn node, such as cell, header or overlay. */
    readonly role?: string | undefined;
}
/** Pointer event shape shared by renderers without requiring host-native event types. */
interface RenderPointerEvent {
    /** Normalized button index: zero is the primary pointer button. */
    readonly button?: number;
    readonly clientX?: number;
    readonly clientY?: number;
    readonly offsetX: number;
    readonly offsetY: number;
    readonly detail?: number;
    readonly target?: unknown;
    readonly clickCount?: number;
    readonly shiftKey?: boolean;
    readonly metaKey?: boolean;
    readonly ctrlKey?: boolean;
    readonly altKey?: boolean;
    preventDefault(): void;
    stopPropagation(): void;
}
/** Opaque paint handles supplied by a concrete renderer. */
type RenderGradient = object;
/** Opaque pattern handles supplied by a concrete renderer. */
type RenderPattern = object;
type RenderPaint = string | RenderGradient | RenderPattern;
type RenderImageSource = unknown;
/** Logical direction of one homogeneous text run. */
type RenderTextDirection = 'ltr' | 'rtl';
interface RenderImageData {
    readonly data: [number, number, number, number][];
    readonly width: number;
    readonly height: number;
}
/**
 * Host pointer event carrying offsets in view coordinates.
 *
 * Host adapters translate their native pointer event into the same offset
 * contract and optionally provide a normalized click count.
 */
interface EventWithOffset extends RenderPointerEvent {
    /** Consecutive click count normalized by host adapters when available. */
    readonly clickCount?: number;
}
/**
 * Platform-neutral immediate-mode drawing contract used by render strategies.
 *
 * Concrete render targets implement this shape so scene nodes and strategies
 * can draw without depending on host-specific APIs.
 */
declare abstract class RenderContext {
    /** DI token for the primary visible render layer. */
    static readonly symbol: symbol;
    /** DI token for the scroll-optimization render layer. */
    static readonly offScreenSymbol: symbol;
    /** DI token for the hit-test render layer. */
    static readonly hitSymbol: symbol;
    /** Whether the target has received at least one draw operation. */
    isDrawn: boolean;
    /** Starts a new render frame when the target rebuilds its visual state. */
    beginFrame(): void;
    /** Whether the target must rebuild a complete visual frame instead of reusing a pixel cache. */
    requiresFrameRebuild(): boolean;
    /** Whether the target can apply a redraw to only its accumulated dirty regions. */
    supportsDirtyRedraw(): boolean;
    /** Whether an existing node must erase its prior output before it is redrawn. */
    requiresExplicitNodeClear(): boolean;
    /** Supports restoring clipped raster regions from the current body cache. */
    supportsCachedOverlayRedraw(): boolean;
    /** Resets the complete hit-test frame using the target's native lifecycle. */
    resetHitFrame(width: number, height: number): void;
    /** Marks subsequent drawing operations as belonging to one semantic scene node. */
    beginNodeSemantics(_semantics: RenderNodeSemantics): void;
    /** Ends the semantic scene-node boundary started by beginNodeSemantics. */
    endNodeSemantics(): void;
    /** Returns the native backing target owned by this render context. */
    abstract getRenderTarget(): unknown;
    /** Sets a host-visible attribute on the backing target. */
    abstract setAttribute(name: string, value: string): void;
    /** Reads a host-visible attribute from the backing target. */
    abstract getAttribute(name: string): string;
    /** Initializes target sizing and adapter-specific state. */
    abstract initialize(scale?: number): void;
    /** Resizes the backing render target to the host view's logical size and raster scale. */
    abstract resize(width: number, height: number, scale?: number): void;
    /** Logical view scale (distinct from device pixel ratio). */
    abstract setViewScale(scale: number): void;
    /** Returns the current logical view scale. */
    abstract getViewScale(): number;
    /** Raster units represented by one host-view unit for this context. */
    abstract getRasterScale(): number;
    /** Saves the current drawing state. */
    abstract save(): void;
    /** Restores the most recently saved drawing state. */
    abstract restore(): void;
    /** Returns the event root associated with this render context. */
    abstract getRoot(): unknown;
    /** Attaches a normalized event listener and returns an idempotent disposer. */
    abstract addEventListener(type: string, callBack: (event: EventWithOffset) => void): () => void;
    /** Attaches a click listener. */
    abstract addClickEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Removes a click listener. */
    abstract removeClickEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Attaches a pointer-press listener. */
    abstract addMouseDownEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Removes a pointer-press listener. */
    abstract removeMouseDownEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Attaches a pointer-move listener. */
    abstract addMouseMoveEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Removes a pointer-move listener. */
    abstract removeMouseMoveEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Attaches a pointer-release listener. */
    abstract addMouseUpEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Removes a pointer-release listener. */
    abstract removeMouseUpEventListener(callBack: (event: EventWithOffset) => void): void;
    /** Attaches a resize listener for host target size changes. */
    abstract addResizeListener(callBack: () => void): void;
    /** Removes the active resize listener, if any. */
    abstract removeResizeListener(): void;
    /** Begins a new path. */
    abstract beginPath(): void;
    /** Closes the active path. */
    abstract closePath(): void;
    /** Fills the active path with the current fill style. */
    abstract fill(): void;
    /** Strokes the active path with the current stroke style. */
    abstract stroke(): void;
    /** Adds a rectangle to the active path. */
    abstract rect(x: number, y: number, width: number, height: number): void;
    /** Clears a rectangle from the target. */
    abstract clearRect(x: number, y: number, width: number, height: number): void;
    /** Strokes a rectangle without requiring a separate path. */
    abstract strokeRect(x: number, y: number, width: number, height: number): void;
    /** Sets the current stroke line width. */
    abstract setLineWidth(width: number): void;
    /** Returns the current stroke line width. */
    abstract getLineWidth(): number;
    /** Returns the largest stroke width tracked for erase padding. */
    abstract getMaxLineWidth(): number;
    /** Sets the current line dash pattern. */
    abstract setLineDash(segments: number[]): void;
    /** Sets the current stroke style. */
    abstract setStrokeStyle(strokeStyle: RenderPaint): void;
    /** Sets the current fill style. */
    abstract setFillStyle(fillStyle: RenderPaint): void;
    /** Clips future drawing to the active path. */
    abstract clip(): void;
    /** Moves the active path cursor. */
    abstract moveTo(x: number, y: number): void;
    /** Adds a line from the current path cursor. */
    abstract lineTo(x: number, y: number): void;
    /** Sets the active platform-neutral font descriptor. */
    abstract setFont(font: string): void;
    /** Draws text at the given position. */
    abstract fillText(text: string, x: number, y: number, maxWidth?: number, direction?: RenderTextDirection): void;
    /** Measures text using the active font and returns normalized metrics. */
    abstract measureText(text: string): {
        width: number;
        height: number;
        fontAscent?: number;
        fontDescent?: number;
        fontLineGap?: number;
    };
    /** Reads raster pixels from the target. */
    abstract getImageData(x: number, y: number, width: number, height: number): RenderImageData;
    /** Writes raster pixels to the target. */
    abstract putImageData(imageData: RenderImageData, x: number, y: number): void;
    /** Draws an image at its natural size. */
    abstract drawImage(image: RenderImageSource, x: number, y: number): void;
    /** Draws an image into a destination rectangle. */
    abstract drawImage(image: RenderImageSource, x: number, y: number, width: number, height: number): void;
    /** Draws a source image rectangle into a destination rectangle. */
    abstract drawImage(image: RenderImageSource, x: number, y: number, width: number, height: number, sx: number, sy: number, sWidth: number, sHeight: number): void;
    /** Translates the current drawing transform. */
    abstract translate(x: number, y: number): void;
    /** Resets the current transform to the identity transform. */
    abstract resetTransform(): void;
    /** Replaces the current transform matrix. */
    abstract setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
    /** Creates a same-kind render context for an auxiliary render layer. */
    abstract cloneNode(): RenderContext;
    /** Creates a same-kind render context configured for hit testing. */
    abstract createHitNode(): RenderContext;
}

/** Public contract for viewport/world/raster coordinate points. */
interface CoordinatePoint {
    x: number;
    y: number;
}
/** Single authority for host-view, world, and raster coordinate conversion. */
declare class CoordinateTransformer {
    #private;
    /** DI token for resolving the host-neutral coordinate transformer. */
    static readonly symbol: symbol;
    /** Creates a CoordinateTransformer instance. */
    constructor(scrollManager: ScrollManager, renderContext: RenderContext, hitRenderContext: RenderContext);
    /** Converts a host-view point into world coordinates. */
    viewToWorld(point: CoordinatePoint, scroll?: Pick<ScrollManagerState, 'x' | 'y'>): CoordinatePoint;
    /** Converts a world point into host-view coordinates. */
    worldToView(point: CoordinatePoint, scroll?: Pick<ScrollManagerState, 'x' | 'y'>): CoordinatePoint;
    /** Converts a host-view point into raster coordinates for pixel reads. */
    viewToRaster(point: CoordinatePoint): CoordinatePoint;
    /** Returns the visible world rect. */
    getVisibleWorldRect(): PositionRect<unknown>;
}

/** DataStorage public API. */
declare abstract class DataStorage<U, T, S = Map<U, T>> {
    /** DI token for resolving DataStorage. */
    static readonly symbol: symbol;
    protected data: S;
    /** Creates a DataStorage instance. */
    constructor(storage: S);
    /** Returns the value. */
    abstract get(key: U): T | undefined;
    /** Updates the value. */
    abstract set(key: U, value: T): void;
    /** Deletes the requested entry. */
    abstract delete(key: U): void;
}

/**
 * Clip region passed to `drawScene`.
 * - `PositionRect<HexColor>` — axis-aligned rectangle clip (common case).
 * - `Point[]` — arbitrary polygon clip; each element is an `[x, y]` vertex.
 */
type ClipRegion = PositionRect<HexColor> | Point[];

/**
 * Abstract base class for all nodes in the render tree.
 * Handles geometry, appearance, event management, and hierarchical relationships.
 */
declare abstract class Node<T extends NodeProperties> extends EventListener<string> {
    #private;
    /** Render and event ordering depth for Node. */
    depth: number;
    /** Whether this node remains fixed while its scroll container moves. */
    sticky: boolean;
    /** Unique random color key used for hit detection. */
    readonly randomColorKey: HitColorKey | null;
    /** Stable key used by SceneGraph, DataStorage and spatial indexes. */
    readonly nodeKey: RenderNodeKey;
    /** Parent node's stable render key, used for tree relationships. */
    parentKey: RenderNodeKey | null;
    /** Keys of direct child nodes registered via add(), used for recursive cleanup. */
    readonly childKeys: RenderNodeKey[];
    /** Name of the node, defaults to the class name. */
    name: string;
    /** Visual and geometric properties of the node. */
    properties: Partial<T>;
    /** Rectangle representing the node's position and size. */
    readonly positionRect: PositionRect<RenderNodeKey>;
    /** Editor-local configuration for this node's owning scene graph. */
    get configEngine(): ConfigEngine;
    /**
     * Constructs a new Node<T> instance with specified properties and position.
     * Updates the boundary in the positionRectStorage if necessary.
     * @param props - Partial properties and position for initialization.
     */
    constructor(positionRect?: PositionRectProps, props?: Partial<T>, runtime?: Container$1);
    /** Binds this node tree to the editor-local services owned by one SceneGraph. */
    bindRuntime(container: Container$1): void;
    /** Hook for subclasses that need editor-local services after scene attachment. */
    protected onRuntimeBound(): void;
    /** Resolves one service from this node's editor-local runtime. */
    protected resolveRuntime<Service>(identifier: string | symbol): Service;
    /**
     * Provides access to the node data storage for hit detection and lookup.
     */
    protected get dataStorage(): DataStorage<string, Node<T>, Map<string, Node<T>>>;
    /** Provides access to hit-canvas color lookup storage. */
    protected get hitColorRegistry(): HitColorRegistry;
    /**
     * Provides access to the spatial tree for position-based queries.
     */
    protected get positionRectStorage(): Tree<PositionRect<string>>;
    /**
     * Adds one or more child nodes to this node.
     * Registers the child in the data storage and spatial tree.
     * @param child - The child node to add.
     * @returns The current node (for chaining).
     */
    add(child: Node<T>): Node<T>;
    /** Adds multiple child nodes and returns this node for chaining. */
    add(children: Node<T>[]): Node<T>;
    /** Marks this node tree as sticky and applies the supplied affix axes to every descendant. */
    setStickyTree(sticky: boolean, affix?: Pick<NodeProperties, 'top' | 'left'>): this;
    /**
     * Disposes this node and all of its descendants recursively.
     * Removes nodes from DataStorage and positionRectStorage, and releases their hit color keys.
     */
    dispose(): void;
    /** Detaches disposed children from both parent indexes in one pass. */
    protected detachChildKeys(keys: ReadonlySet<RenderNodeKey>): void;
    /** Hook for subclasses to release resources when removed with a parent node. */
    protected onDisposed(): void;
    /**
     * Removes a child node from this node and disposes its entire subtree.
     */
    removeChild(child: Node<T>): void;
    /** Clears state owned by Node. */
    abstract clear(context: RenderContext): void;
    /**
     * Queries all nodes within a given rectangular range.
     * @param range - The rectangle to query.
     * @returns An array of nodes found within the range.
     */
    query(range: PositionRect<HexColor>): Node<T>[];
    /** Gets the x-coordinate of the node. */
    get x(): number;
    /** Gets the y-coordinate of the node. */
    get y(): number;
    /** Gets the width of the node. */
    get width(): number;
    /** Gets the height of the node. */
    get height(): number;
    /** The upper boundary of this node in parent coordinates. */
    get top(): T["top"] | undefined;
    /** The lower boundary of this node in parent coordinates. */
    get bottom(): T["bottom"] | undefined;
    /** The left boundary of this node in parent coordinates. */
    get left(): T["left"] | undefined;
    /** The right boundary of this node in parent coordinates. */
    get right(): T["right"] | undefined;
    /** Horizontal alignment used when positioning this node. */
    get horizontalAlign(): T["horizontalAlign"] | undefined;
    /** Vertical alignment used when positioning this node. */
    get verticalAlign(): T["verticalAlign"] | undefined;
    /** Gets or sets the stroke color of the node. */
    get stroke(): string;
    /** Stroke width used when painting this node. */
    get strokeWidth(): number;
    /** Dash pattern used when stroking this node. */
    get lineDash(): number[] | undefined;
    /** Gets or sets the fill color of the node. */
    get fill(): string;
    /** Fills the current path or exposes the node fill paint, depending on the render contract. */
    set fill(value: string);
    /**
     * Adds an event listener for the specified event type.
     * @param type - The event type to listen for.
     * @param handler - The function to handle the event.
     */
    addEventListener(type: string, handler: Function): void;
    /**
     * Removes an event listener for the specified event type.
     * @param type - The event type to remove.
     */
    removeEventListener(type: string): void;
    /**
     * Draws the node in both the scene and hit detection contexts.
     * @param sceneContext - The context for scene rendering.
     * @param hitContext - The context for hit detection rendering.
     */
    draw(sceneContext: RenderContext, hitContext: RenderContext): void;
    /**
     * Abstract method to draw the node's scene representation.
     * Must be implemented by subclasses.
     * @param context - The rendering context.
     * @param clipRegion - Optional clipping region: a `PositionRect` for axis-aligned rectangular clip,
     *                     or a `Point[]` polygon (array of `[x, y]` vertices) for arbitrary shape clip.
     */
    abstract drawScene(context: RenderContext, clipRegion?: ClipRegion): void;
    /**
     * Abstract method to draw the node's hit detection representation.
     * Must be implemented by subclasses.
     * @param context - The rendering context.
     */
    abstract drawHit(context: RenderContext): void;
    /**
     * Converts the node and its properties to a JSON object.
     * Can be extended to recursively serialize children.
     */
    toJSON(): {};
    /**
     * Finds a node by its random color key.
     * @param key - The random color key to search for.
     * @returns The node if found, otherwise null.
     */
    getNodeByRandomColorKey(key: HitColorKey): Node<T> | null;
    /**
     * Finds a node by its stable render-node key.
     * @param key - The stable render node key.
     * @returns The node if found, otherwise null.
     */
    getNodeByNodeKey(key: RenderNodeKey): Node<T> | null;
    /** Emits a warning through this node's editor-local platform when available. */
    protected warnThroughPlatform(message: string, ...details: unknown[]): void;
}

/** Maps hit-canvas color keys back to render nodes. */
declare class HitColorRegistry {
    #private;
    /** DI token for resolving the hit-color registry. */
    static readonly symbol: symbol;
    /** Registers a node for hit-canvas color lookup. */
    register<T extends NodeProperties>(key: HitColorKey, node: Node<T>): void;
    /** Resolves the node currently associated with a hit-canvas color key. */
    get<T extends NodeProperties>(key: HitColorKey): Node<T> | undefined;
    /** Removes a hit-canvas color key mapping. */
    delete(key: HitColorKey): void;
    /** Clears all registered hit-color mappings. */
    clear(): void;
}

/**
 * Editor-local scene tree assembled from plugin-owned render nodes.
 *
 * Each plugin registers its top-level nodes under a stable key. Replacing or
 * reconciling those nodes updates the tree and marks affected regions dirty;
 * the render engine then paints the current tree. Stable node keys allow
 * retained nodes to survive an update when their geometry has not changed.
 */
declare class SceneGraph<T extends NodeProperties> extends Node<T> {
    #private;
    /** DI token for resolving the scene graph. */
    static readonly symbol: symbol;
    /** Creates a scene graph bound to one editor-local DI runtime. */
    constructor(container: Container$1);
    /** Returns the currently attached top-level nodes of one contribution. */
    getPluginNodes(key: string): Node<T>[];
    /**
     * Replaces all scene nodes owned by one plugin.
     * @param pluginKeyString - Stable plugin key.
     * @param node - Node or nodes produced by the plugin render method.
     */
    addPluginNode(pluginKeyString: string, node: Node<T> | Node<T>[], options?: {
        readonly markDirty?: boolean;
    }): void;
    /** Updates a scrolling viewport, preserving exactly the nodes returned by identity. */
    updateViewportNodes(pluginKey: string, nodes: readonly Node<T>[]): void;
    /**
     * Reconciles one plugin's top-level nodes by stable node key.
     *
     * Existing nodes with keys that are still present can be retained, new keys
     * are inserted, and keys no longer returned by the plugin are removed. This
     * is the block-level retained path used by virtualized document rendering.
     */
    reconcilePluginNodes(pluginKeyString: string, node: Node<T> | Node<T>[], options?: {
        readonly markDirty?: boolean;
        readonly retainExisting?: boolean;
        readonly updateRetainedGeometry?: boolean;
        readonly replaceRetainedKeys?: ReadonlySet<RenderNodeKey>;
        readonly replaceRetainedGeometryChanged?: boolean;
    }): void;
    /**
     * Marks and removes all existing top-level nodes owned by one plugin.
     * @param pluginKeyString - Stable plugin key.
     */
    markRemovePluginNode(pluginKeyString: string, options?: {
        readonly markDirty?: boolean;
    }): void;
    /** SceneGraph is a root container and is not drawn directly. */
    drawScene(context: RenderContext): void;
    /** SceneGraph is a root container and is not drawn into the hit layer directly. */
    drawHit(context: RenderContext): void;
    /** SceneGraph is cleared through strategy-owned dirty regions. */
    clear(context: RenderContext): void;
}

/** Direction of a shaped text run in logical document order. */
type TextShapeDirection = RenderTextDirection;
/** OpenType feature value accepted by a text-shaper adapter. */
type TextShapeFeatureValue = boolean | number;
/** Input passed to a text-shaper implementation. Offsets are UTF-16 offsets. */
interface TextShapeInput {
    readonly text: string;
    /** Font descriptor understood by the selected shaping implementation. */
    readonly font: string;
    readonly direction?: TextShapeDirection;
    /** ISO/BCP language tag, when known. */
    readonly language?: string;
    /** OpenType script tag, when known. */
    readonly script?: string;
    /** Explicit OpenType feature settings, for example `{ liga: true, kern: true }`. */
    readonly features?: Readonly<Record<string, TextShapeFeatureValue>>;
    /** Variation-axis values for variable fonts, keyed by four-character axis tag. */
    readonly variations?: Readonly<Record<string, number>>;
}
/** One positioned glyph returned by a text-shaping implementation. */
interface ShapedGlyph {
    readonly glyphId: number;
    /** UTF-16 offset of the source text cluster represented by this glyph. */
    readonly cluster: number;
    readonly xAdvance: number;
    readonly yAdvance: number;
    readonly xOffset: number;
    readonly yOffset: number;
}
/** Mapping between source text and the glyph range generated for it. */
interface ShapedTextCluster {
    readonly textStart: number;
    readonly textEnd: number;
    readonly glyphStart: number;
    readonly glyphEnd: number;
}
/** A logical caret boundary produced by the shaping implementation. */
interface ShapedCaretStop {
    /** UTF-16 source-text offset for this caret boundary. */
    readonly textOffset: number;
    /** Advance position in the shaped run's logical direction. */
    readonly x: number;
}
/** Engine-neutral result of shaping one homogeneous text run. */
interface TextShapeResult {
    readonly glyphs: readonly ShapedGlyph[];
    readonly clusters: readonly ShapedTextCluster[];
    readonly caretStops: readonly ShapedCaretStop[];
    /** Total horizontal advance of the shaped run. */
    readonly width: number;
    /** Total vertical advance, normally zero for horizontal text. */
    readonly height: number;
    readonly fontAscent?: number;
    readonly fontDescent?: number;
    readonly fontLineGap?: number;
}

/** Input shape passed from the base class to a concrete text-shaper adapter. */
type NormalizedTextShapeInput = Required<TextShapeInput>;

/**
 * Abstract adapter boundary for HarfBuzz, Skia, browser-native, or platform
 * text-shaping implementations.
 *
 * Concrete adapters translate the normalized request to their shaping library
 * and return engine-neutral glyph/cluster data.
 */
declare abstract class TextShaper {
    #private;
    /** DI token for resolving the editor-local text-shaper provider. */
    static readonly symbol: symbol;
    /** Shapes one homogeneous text run, reusing an identical cached request. */
    shape(input: TextShapeInput): TextShapeResult;
    /** Clears all cached shaping results owned by this adapter. */
    clearCache(): void;
    /** Shapes one normalized request through the concrete engine adapter. */
    protected abstract shapeText(input: NormalizedTextShapeInput): TextShapeResult;
}

/** Built-in logical cursor names, unbound to any rendering technology. */
declare const CursorToken: {
    readonly Default: "default";
    readonly Cell: "cell";
    readonly FillHandle: "fill-handle";
    readonly Text: "text";
    readonly RowSelect: "row-select";
    readonly ColumnSelect: "col-select";
    readonly RowResize: "row-resize";
    readonly ColumnResize: "col-resize";
    readonly Move: "move";
    readonly Grab: "grab";
    readonly Grabbing: "grabbing";
    readonly NotAllowed: "not-allowed";
    readonly Pointer: "pointer";
    readonly Copy: "copy";
};
/** Built-in tokens plus an extension point for third-party plugins. */
type CursorToken = (typeof CursorToken)[keyof typeof CursorToken] | (string & {});

/**
 * Abstract cursor presentation layer.
 *
 * Responsibilities: translate a logical CursorToken into a concrete presentation
 * (CSS cursor, Canvas sprite, Electron native cursor, test stub, …).
 * Fully decoupled from the Plugin system and the rule system.
 *
 * Contract:
 * - mount()   called once during plugin initialization, receives the render target.
 * - apply()   called on every cursor change; implementations must be idempotent.
 * - unmount() called during plugin destruction; must clean up all side-effects.
 */
declare abstract class CursorEngine {
    /** DI token for resolving CursorEngine. */
    static readonly symbol: symbol;
    /** Attaches this adapter to its host surface. */
    abstract mount(target: unknown): void;
    /** Applies a transaction to CursorEngine state. */
    abstract apply(token: CursorToken): void;
    /** Lock the cursor to a fixed token (e.g. during cell editing). Pass null to release. */
    abstract override(token: CursorToken | null): void;
    /** Detaches this adapter from its host surface. */
    abstract unmount(): void;
}

/** A document node exchanged between a Sheet cell and an embedded editor. */
type SheetDocumentNode = Schema;
/** A rich-document snapshot owned by the Sheet cell boundary. */
type SheetDocument = readonly SheetDocumentNode[];
/** A point in Sheet or editor-local coordinates. */
interface SheetEditorPoint {
    readonly x: number;
    readonly y: number;
}
/** A rectangle in Sheet or editor-local coordinates. */
interface SheetEditorRect {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}
/**
 * Cell geometry supplied by Sheet. The editor uses these functions for hit
 * testing and drawing without knowing how the Sheet viewport is implemented.
 */
interface SheetEditorGeometry {
    readonly cellRect: SheetEditorRect;
    readonly clipRect?: SheetEditorRect | undefined;
    readonly toLocalPoint: (point: SheetEditorPoint) => SheetEditorPoint;
    readonly toSheetPoint: (point: SheetEditorPoint) => SheetEditorPoint;
    readonly containsPoint?: ((point: SheetEditorPoint) => boolean) | undefined;
}
/** Reads a cell document and commits a new document through the Sheet boundary. */
interface SheetDocumentAccessor {
    read(): SheetDocument;
    commit(document: SheetDocument): void;
}
/** A cursor rectangle in editor-local coordinates. */
interface SheetCursorState {
    readonly rect: SheetEditorRect;
    readonly visible?: boolean | undefined;
}
/** Current IME composition state in editor-local coordinates. */
interface SheetCompositionState {
    readonly active: boolean;
    readonly text: string;
    readonly rect?: SheetEditorRect | undefined;
}
/** Result of pointer hit testing against the embedded document. */
interface SheetPointerHit {
    readonly position?: SheetTextPosition | undefined;
    readonly selection?: SheetTextSelection | undefined;
    readonly target: 'text' | 'empty' | 'outside';
}
/** Pointer input normalized by the Sheet host. */
interface SheetPointerInput extends SheetInputModifiers {
    readonly type: 'pointerDown' | 'pointerMove' | 'pointerUp';
    readonly point: SheetEditorPoint;
    readonly buttons?: number | undefined;
    readonly clickCount?: number | undefined;
}
/** A rectangle or semantic reason that should be redrawn by Sheet. */
interface SheetEditorInvalidation {
    readonly kind: 'content' | 'selection' | 'cursor' | 'composition' | 'geometry' | 'all';
    readonly rects?: readonly SheetEditorRect[] | undefined;
    readonly reason?: string | undefined;
}
/** State returned after a render or edit operation. */
interface SheetRenderUpdate {
    readonly needsRedraw: boolean;
    readonly invalidation?: SheetEditorInvalidation | undefined;
    readonly selection?: SheetTextSelection | undefined;
    readonly cursor?: SheetCursorState | undefined;
    readonly composition?: SheetCompositionState | undefined;
    readonly contentSize?: {
        readonly width: number;
        readonly height: number;
    } | undefined;
}
/** Context in which a Sheet cell editor renders and edits one cell document. */
interface SheetEmbeddedEditorContext {
    readonly renderContext: RenderContext;
    /** Present in assembled Sheets to require command dispatch for edit-session mutations. */
    readonly isCommandExecuting?: (() => boolean) | undefined;
    /** Host-selected default font size for read-only Sheet cell rendering. */
    readonly defaultFontSize?: number | undefined;
    /** Host-selected default font family for read-only Sheet cell rendering. */
    readonly defaultFontFamily?: string | undefined;
    readonly geometry: SheetEditorGeometry;
    readonly documentAccessor: SheetDocumentAccessor;
    readonly invalidate?: ((invalidation: SheetEditorInvalidation) => void) | undefined;
}

/** Per-frame options for painting an active Sheet edit session. */
interface SheetEditRenderOptions {
    /** Whether the caret should be painted during this frame. */
    readonly cursorVisible?: boolean | undefined;
}
/** A retained render session for one Sheet cell document. */
interface SheetRenderSession {
    /** Paints the current document into the supplied render target. */
    render(renderContext?: RenderContext): SheetRenderUpdate;
    hitTest(input: SheetPointerInput): SheetPointerHit | null;
    dispose(): void;
}
/** An active editing session for one Sheet cell document. */
interface SheetEditSession {
    getDocument(): readonly SheetDocumentNode[];
    getSelection(): SheetTextSelection | null;
    getCursor(): SheetCursorState | null;
    getComposition(): SheetCompositionState | null;
    /** Paints the current edited document, selection, cursor and composition. */
    render(renderContext?: RenderContext, options?: SheetEditRenderOptions): SheetRenderUpdate;
    handleInput(input: SheetEditInput): SheetRenderUpdate;
    handlePointer(input: SheetPointerInput): SheetRenderUpdate;
    setSelection(selection: SheetTextSelection): SheetRenderUpdate;
    setInlineStyle(update: SheetInlineStyleUpdate): SheetRenderUpdate;
    commit(): readonly SheetDocumentNode[];
    cancel(): void;
    dispose(): void;
}
/**
 * Stable Sheet-facing embedded editor contract. Implementations own rich-text
 * layout, painting, selection, cursor and IME behavior behind this boundary.
 */
interface SheetEmbeddedEditor {
    /** Typed editor-local state and event observations exposed to the host. */
    readonly observations: ObservationRegistry;
    /** Pure formatting projection; applying it returns a new snapshot without changing editor state. */
    readonly formatting?: {
        capture(document: readonly SheetDocumentNode[]): Readonly<Record<string, unknown>>;
        apply(document: readonly SheetDocumentNode[], format: Readonly<Record<string, unknown>>): SheetDocumentNode[];
    };
    /** Measures persisted rich text with its actual inline styles, without changing the edit session. */
    measureUnwrapped?(document: readonly SheetDocumentNode[], font: string): {
        width: number;
        height: number;
    };
    initialize(context: SheetEmbeddedEditorContext): void;
    createRenderSession(context: SheetEmbeddedEditorContext): SheetRenderSession;
    createEditSession(context: SheetEmbeddedEditorContext, model?: DocEditModel): SheetEditSession;
    /** Restricts runtime teardown to the owning Sheet editor when supported. */
    bindTeardownToken?(token: object): void;
    dispose(ownerToken?: object): void;
}
/** Static DI token for the Sheet-facing editor abstraction. */
declare namespace SheetEmbeddedEditor {
    const symbol: symbol;
}

/**
 * Well-known regions used by sheet cells and their interaction handlers.
 *
 * Keep this as a runtime value as well as a type so producers and consumers
 * share the same identifiers instead of duplicating string literals.
 */
declare const CellRegion: {
    readonly Grid: "grid";
    readonly RowHeader: "row-header";
    readonly ColumnHeader: "column-header";
    readonly Corner: "corner";
};
/** Type contract for CellRegion. */
type CellRegion = (typeof CellRegion)[keyof typeof CellRegion];
/** Type contract for CellProperties. */
type CellProperties<T = unknown> = NodeProperties & {
    type: string | symbol;
    region?: CellRegion;
    value?: T;
    /** Number-format projection contributed by the cell-format state owner. */
    format?: unknown;
    isEdit?: boolean;
    startRowIndex?: number;
    startColIndex?: number;
    endRowIndex?: number;
    endColIndex?: number;
};
/**
 * Cell construction context injected by callers such as SheetGridRender and
 * SheetResizePlugin. It lets Cell subclasses access external services on demand
 * and avoids caller-side type switches.
 *
 * Design principle: adding a cell type or external service should not require
 * callers to add if/else branches. Callers add the service to CellContext, and
 * the corresponding Cell subclass reads it.
 *
 * The current capabilities are explicit read-only rendering dependencies. Do
 * not pass a DI container or generic service locator into Cell; that would make
 * Cell implicitly depend on the entire application service graph.
 */
interface CellContext {
    /** Current cell row index (0-based); optional for non-grid cells. */
    row?: number;
    /** Current cell column index (0-based); optional for non-grid cells. */
    col?: number;
    /** Read-only access to derived formula results; optional when formulas are disabled. */
    formulaResultProvider?: IFormulaResultProvider;
    /** Read-only metadata for host-rendered formula links and images. */
    formulaRichResultProvider?: IFormulaRichResultProvider;
    /** Sheet-local defaults for formatting numbers and date/time serials. */
    cellFormatLocale?: SpreadsheetFormatLocale;
}
/** Intrinsic content measurements used by automatic Sheet dimension fitting. */
interface CellContentMetrics {
    readonly width: number;
    readonly height: number;
}
/** Presentation services available to a registered cell measurement policy. */
interface CellMeasurementContext {
    measureRichText(document: readonly SheetDocumentNode[]): CellContentMetrics | undefined;
}
/** Type-owned rendering policies consulted before constructing visible nodes. */
interface CellPresentationPolicy {
    canOverflowText?(data: CellProperties, properties: CellProperties): boolean;
    measureContent?(data: CellProperties, plain: CellContentMetrics, context: CellMeasurementContext): CellContentMetrics;
}
/** Base render node for a projected Sheet cell. */
declare abstract class Cell<T extends NodeProperties> {
    readonly data: T;
    readonly positionRect: PositionRectProps;
    readonly properties: T;
    readonly context: CellContext;
    /** Creates a Cell instance. */
    constructor(data: T, positionRect: PositionRectProps, properties: T, context?: CellContext);
    /** Renders Cell scene output. */
    abstract render(): Node<T> | Node<T>[];
    /**
     * Returns this cell's plain-text representation for:
     * - Automatic column-width and row-height measurement (SheetResizePlugin).
     * - Non-rendering workflows such as copy/paste and find/replace.
     *
     * Each subclass implements its own semantics, so callers do not need type switches.
     */
    abstract getDisplayText(): string;
}

/** Factory contract for creating renderable cell/node instances by data type. */
declare abstract class NodeFactory<NodeType> {
    /** DI token for resolving the active node factory. */
    static readonly symbol: symbol;
    /**
     * Creates a node instance for typed data.
     * @param data - Persisted or rendering-only cell data.
     * @param positionRect - Node bounds.
     * @param properties - Render properties passed to the node.
     * @param context - Optional cell rendering context.
     * @returns Created node instance.
     */
    abstract create<DataType extends {
        type: symbol;
    }, Properties>(data: DataType, positionRect: PositionRectProps, properties: Properties, context?: CellContext): NodeType;
    /**
     * Registers a constructor for a cell or node type.
     * @param type - Type identifier used by incoming data.
     * @param ctor - Constructor used to create the node.
     * @returns Disposer that restores the previous registration.
     */
    abstract register<DataType, Properties>(type: string | symbol, ctor: new (data: DataType, positionRect: PositionRectProps, properties: Properties, context?: CellContext) => NodeType): () => void;
}

/** Default NodeFactory implementation for sheet cells. */
declare class SheetNodeFactory implements NodeFactory<Cell<CellProperties<unknown>>> {
    #private;
    /**
     * Registers a cell constructor for one sheet cell type.
     * @param type - Cell type identifier.
     * @param ctor - Cell constructor used to create render cells.
     * @returns Disposer that restores the previous constructor for this type.
     */
    register<DataType, Properties>(type: string | symbol, ctor: new (data: DataType, positionRect: PositionRectProps, properties: Properties, context?: CellContext) => Cell<CellProperties<unknown>>): () => void;
    /** Reads presentation behavior declared by the registered cell implementation. */
    getPresentationPolicy(type: string | symbol): CellPresentationPolicy | undefined;
    /**
     * Creates a registered sheet cell instance.
     * @param data - Cell data carrying a type identifier.
     * @param positionRect - Cell bounds.
     * @param properties - Render properties.
     * @param context - Optional cell rendering context.
     * @returns Created Cell instance.
     */
    create<DataType extends {
        type: string | symbol;
    }, Properties>(data: DataType, positionRect: PositionRectProps, properties: Properties, context?: CellContext): Cell<CellProperties<unknown>>;
}

/** Registry contract for mapping typed render inputs to scene nodes. */
declare abstract class RendererRegistry<RegistryProperties extends NodeProperties> {
    /** DI token for resolving the active renderer registry. */
    static readonly symbol: symbol;
    /**
     * Registers a renderer function for one input type.
     * @param type - Type identifier owned by the cell or feature domain.
     * @param rendererFn - Function that converts input into scene nodes.
     * @returns Disposer that removes or restores the registration.
     */
    abstract registerRenderer(type: unknown, rendererFn: (input: unknown) => Node<RegistryProperties> | Node<RegistryProperties>[]): () => void;
    /**
     * Renders a registered input.
     * @param input - Input accepted by the concrete registry implementation.
     * @returns Scene node or nodes produced by the registered renderer.
     */
    abstract render(input: unknown): Node<RegistryProperties> | Node<RegistryProperties>[];
}

/** Renderer registry for sheet cell instances. */
declare class SheetRendererRegistry<RegistryProperties extends NodeProperties> extends RendererRegistry<RegistryProperties> {
    #private;
    /**
     * Registers a renderer for one sheet cell type.
     * @param type - Cell type identifier.
     * @param rendererFn - Function that renders matching cell instances.
     * @returns Disposer that restores the previous renderer.
     */
    registerRenderer(type: CellProperties['type'], rendererFn: <T extends CellProperties>(input: Cell<T>) => Node<RegistryProperties> | Node<RegistryProperties>[]): () => void;
    /**
     * Renders a cell through its registered renderer.
     * @param input - Cell instance to render.
     * @returns Scene node or nodes produced by the renderer.
     */
    render<T extends CellProperties>(input: Cell<T>): Node<RegistryProperties> | Node<RegistryProperties>[];
}

/** Coordinates cell projection and rendering for a Sheet frame. */
declare class SheetRenderCoordinatorManager {
    #private;
    readonly nodeFactory: SheetNodeFactory;
    readonly rendererRegistry: SheetRendererRegistry<CellProperties>;
    /** DI token for resolving SheetRenderCoordinatorManager. */
    static readonly symbol: symbol;
    /** Creates a SheetRenderCoordinatorManager instance. */
    constructor(nodeFactory: SheetNodeFactory, rendererRegistry: SheetRendererRegistry<CellProperties>, formulaResultProvider: IFormulaResultProvider, platform?: Platform | undefined, cellFormatLocaleProvider?: ICellFormatLocaleProvider, formulaRichResultProvider?: IFormulaRichResultProvider);
    /** Registers the stored value validator. */
    registerStoredValueValidator(type: CellProperties['type'], validator: (cell: CellProperties) => boolean): () => void;
    /** Registers the type. */
    registerType<DataType extends CellProperties<unknown>, U>(type: CellProperties['type'], ctor: new (data: DataType, positionRect: PositionRectProps, properties: U, context?: CellContext) => Cell<DataType>): () => void;
    /** Registers the renderer. */
    registerRenderer<T extends CellProperties>(type: T['type'], renderer: <U extends CellProperties>(cell: Cell<U>) => Node<CellProperties> | Node<CellProperties>[]): () => void;
    /** Registers a cell constructor and its default `Cell.render()` adapter together. */
    registerCell<DataType extends CellProperties<unknown>, U>(type: CellProperties['type'], ctor: new (data: DataType, positionRect: PositionRectProps, properties: U, context?: CellContext) => Cell<DataType>): () => void;
    /** Whether this registered cell renderer can paint through adjacent empty cells. */
    canOverflowText(data: CellProperties, properties: CellProperties): boolean;
    /** Applies type-owned intrinsic measurement after measuring the display text. */
    measureCellContent(data: CellProperties, plain: CellContentMetrics, context: CellMeasurementContext): CellContentMetrics;
    /** Creates the value. */
    create<T extends CellProperties>(data: T, positionRect: PositionRectProps, properties: CellProperties, context?: CellContext): Cell<T> | undefined;
    /** Builds the explicit, read-only context shared by render and measurement paths. */
    createCellContext(row?: number, col?: number): CellContext;
    /** Projects and renders one visible Sheet cell. */
    renderCell<T extends CellProperties>(data: T, positionRect: PositionRectProps, properties: CellProperties, context?: CellContext): Node<CellProperties> | Node<CellProperties>[];
    /** Renders SheetRenderCoordinatorManager scene output. */
    render<T extends CellProperties>(cell: Cell<T>): Node<CellProperties> | Node<CellProperties>[];
}

/** Coordinates supplied to one visual reader for a rendered Sheet cell. */
interface SheetCellVisualReadPosition {
    readonly rowIndex: number;
    readonly columnIndex: number;
}
/** Plugin-owned reader declaring exclusive ownership of base visual properties. */
interface SheetCellVisualReader {
    readonly id: string;
    readonly properties: readonly (keyof CellProperties)[];
    read(position: SheetCellVisualReadPosition): Readonly<Partial<CellProperties>>;
}
/**
 * Conditional visual overrides applied after base readers, lowest priority first.
 * Omitted or undefined properties preserve the previously composed value.
 * Readers at the same priority must declare disjoint property sets.
 */
interface SheetCellVisualOverride extends SheetCellVisualReader {
    readonly priority: number;
}
/** A rectangle positioned within a cell using fractions of its width and height. */
type SheetCellVisualLayer = CellVisualLayer;
/** One matched conditional rule; higher priority wins for overlapping properties and layer slots. */
interface SheetCellConditionalVisual {
    readonly id: string;
    readonly priority: number;
    readonly properties?: Readonly<Partial<CellProperties>>;
    readonly layers?: readonly SheetCellVisualLayer[];
}
interface SheetCellConditionalVisualReader {
    readonly id: string;
    readonly properties: readonly (keyof CellProperties)[];
    /** Reads the owner's current rule order after staged transactions commit. */
    readHighestPriority?(): number;
    read(position: SheetCellVisualReadPosition): readonly SheetCellConditionalVisual[];
}

/** Composes editor-local, plugin-owned visual properties for Sheet cells. */
declare class SheetCellVisualReaderRegistry {
    #private;
    /** DI token for the editor-local registry. */
    static readonly symbol: unique symbol;
    /** Registers one reader and rejects duplicate ids or property ownership. */
    register(reader: SheetCellVisualReader): () => void;
    /** Registers explicit-priority overrides without acquiring base property ownership. */
    registerOverride(reader: SheetCellVisualOverride): () => void;
    /** Registers a rule source whose matches are composed across feature plugins. */
    registerConditional(reader: SheetCellConditionalVisualReader): () => void;
    /** Allocates an order after every registered conditional rule owner. */
    nextConditionalPriority(): number;
    /** Reads and combines every registered visual contribution for one cell. */
    read(position: SheetCellVisualReadPosition): Partial<CellProperties>;
    /** Composes base properties, matched rules and visual layers in one pass. */
    readVisual(position: SheetCellVisualReadPosition): {
        properties: Partial<CellProperties>;
        layers: readonly SheetCellVisualLayer[];
    };
    /** Removes all editor-local reader registrations. */
    destroy(): void;
}

/**
 * Base abstraction for all render strategies.
 *
 * A render strategy encapsulates one rendering concern (screen layer, hit layer,
 * sticky overlays, dirty-region redraw, etc.) and shares a common life-cycle:
 *
 * 1. Receive scroll updates from {@link ScrollManager}.
 * 2. Derive absolute scroll position and frame delta.
 * 3. Trigger strategy-specific rendering.
 * 4. Persist previous scroll state for the next frame comparison.
 *
 * Subclasses only need to implement how they render, which context they expose,
 * and how they perform coordinate-based node lookup for their layer.
 *
 * @template T Node property shape used by this strategy.
 */
declare abstract class RenderStrategy<T extends NodeProperties> {
    readonly renderContext: RenderContext;
    readonly offScreenRenderContext: RenderContext;
    readonly hitRenderContext: RenderContext;
    readonly scrollManager: ScrollManager;
    readonly stage: SceneGraph<T>;
    readonly tree: Tree<PositionRect<HexColor>>;
    readonly dirtyTree: FrameDirtyTracker;
    /** Current absolute scroll state consumed by the strategy. */
    protected scrollState: ScrollManagerState;
    /** Previous frame scroll state used for delta and change detection. */
    protected previousScrollState: ScrollManagerState;
    /** Indicates whether at least one successful render has been completed. */
    protected hasRendered: boolean;
    /** Creates a RenderStrategy instance. */
    constructor(renderContext: RenderContext, offScreenRenderContext: RenderContext, hitRenderContext: RenderContext, scrollManager: ScrollManager, configEngine: ConfigEngine, stage: SceneGraph<T>, tree: Tree<PositionRect<HexColor>>, dirtyTree: FrameDirtyTracker);
    /**
     * Checks whether scroll coordinates changed since the previous frame.
     */
    protected get isScrollStateChanged(): boolean;
    /**
     * Shared scroll handler for all concrete strategies.
     *
     * The handler normalizes the next scroll position, clamps it to the renderable
     * tree boundary, computes frame deltas, and then triggers rendering.
     */
    protected handleScroll(scrollManagerState: ScrollManagerState): void;
    /** Subclasses may let another coordinator schedule their scroll redraw. */
    protected shouldRenderOnScroll(): boolean;
    /**
     * Render contexts whose view scale is owned by this strategy.
     *
     * Strategies that introduce an additional layer can override this method
     * and include its context. RenderStrategyManager de-duplicates shared
     * contexts before applying a scale change.
     */
    getViewScaleContexts(): readonly RenderContext[];
    /**
     * Renders the target node tree according to the strategy semantics.
     */
    abstract render(node: Node<T>): void;
    /**
     * Returns the render context owned by this strategy.
     */
    abstract getContext(): RenderContext;
    /**
     * Resolves nodes around the provided coordinates for this strategy layer.
     */
    abstract getNodeByCoordinates(node: Node<T>, x: number, y: number): Node<T>[];
}

/**
 * Render strategy dedicated to event-layer integration.
 *
 * This strategy currently acts as a placeholder extension point. It shares the
 * same contract as all render strategies so event visualization can be added
 * later without changing orchestration code.
 *
 * @template NodeTypeProperties Node property shape used by the render tree.
 */
declare class EventRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    /** DI token for resolving EventRenderStrategy. */
    static readonly symbol: unique symbol;
    /**
     * Executes event-layer rendering.
     *
     * Current implementation is intentionally a no-op.
     */
    render(node: Node<NodeTypeProperties>): void;
    /**
     * Returns the context used by this strategy.
     */
    getContext(): RenderContext;
    /**
     * Event-layer hit lookup is not implemented yet.
     *
     * @throws Error Always thrown until this API is implemented.
     */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
}

/**
 * Strategy for hit-testing rendering and coordinate-to-node lookup.
 *
 * The hit layer paints interactive nodes with unique colors on an off-screen
 * canvas. Pointer coordinates are then resolved by reading back pixel colors
 * and mapping them to scene nodes.
 *
 * @template NodeTypeProperties Node property shape used by the render tree.
 */
declare class HitRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    #private;
    protected readonly platform: Platform;
    /** DI token for resolving HitRenderStrategy. */
    static readonly symbol: unique symbol;
    /** Timer handle used to debounce hit-layer redraw requests. */
    protected renderDebounceTimer: number | null;
    /** Last node scheduled for debounce rendering. */
    protected pendingNode: Node<NodeTypeProperties> | null;
    /** Coalesces scroll-driven hit redraws to one per animation frame. */
    protected scrollFrameHandle: number | null;
    protected pendingScrollNode: Node<NodeTypeProperties> | null;
    /** Creates a HitRenderStrategy instance. */
    constructor(renderContext: RenderContext, offScreenRenderContext: RenderContext, hitRenderContext: RenderContext, scrollManager: ScrollManager, configEngine: ConfigEngine, stage: SceneGraph<NodeTypeProperties>, tree: Tree<PositionRect<HexColor>>, dirtyTree: FrameDirtyTracker, platform: Platform);
    /**
     * Get all nodes at the given (x, y) coordinate by reading the hit-canvas pixel.
     * @param node Root node to search from
     * @param x X coordinate
     * @param y Y coordinate
     * @returns Array of nodes at the given coordinate
     */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
    /**
     * Debounced render entry. Only the last call within the delay will trigger rendering.
     * @param node Node to render
     * @param delay Debounce delay in ms
     */
    render(node: Node<NodeTypeProperties>, delay?: number): void;
    /**
     * Render the hit canvas immediately, bypassing the debounce timer.
     *
     * Used after viewport-culled plugins rebuild their scene nodes during scroll.
     * Since new FixBoxNode instances get new random color keys, the hit canvas
     * must be redrawn before the next click event. The normal debounced path
     * would keep resetting the timer during continuous scrolling, leaving the
     * hit canvas stale and clicks unresolvable.
     */
    renderImmediate(node: Node<NodeTypeProperties>): void;
    /**
     * Schedules a hit-layer refresh for the next frame.  Wheel events can be
     * delivered many times per frame; only the newest rebuilt scene matters.
     */
    renderOnNextFrame(node: Node<NodeTypeProperties>): void;
    /** Cancels deferred hit-layer work when the owning editor is destroyed. */
    destroy(): void;
    /**
     * Ensures a pointer event never reads a hit layer from before the latest
     * scroll-driven scene rebuild.  The normal path remains frame-coalesced;
     * this only runs when the user interacts before that frame is delivered.
     */
    flushPendingScrollRender(): void;
    /** Scroll redraws are coordinated by SearCoreSheet after it rebuilds culled nodes. */
    protected shouldRenderOnScroll(): boolean;
    /**
     * Actually performs the hit-canvas rendering after debounce.
     * @param node Node to render
     */
    debouncedRender(node: Node<NodeTypeProperties>): void;
    /**
     * Get the current rendering context.
     * @returns RenderContext
     */
    getContext(): RenderContext;
}

/** Source and destination rectangles for one raster copy. */
interface RasterCopyRect {
    /** Source pixels inside the source render target, expressed in viewport coordinates. */
    readonly source: PositionRectProps;
    /** Destination pixels inside the destination render target, expressed in viewport coordinates. */
    readonly destination: PositionRectProps;
}

interface BlockRasterCopyCandidate {
    readonly source: PositionRectProps;
    readonly destination: PositionRectProps;
}
interface BlockRasterCopyPlanInput {
    readonly viewport: PositionRectProps;
    readonly scrollState: Pick<ScrollManagerState, 'x' | 'y'>;
    readonly clearWorldRects: readonly PositionRectProps[];
    readonly copies: readonly BlockRasterCopyCandidate[];
    readonly invalidWorldRects: readonly PositionRectProps[];
}
/** Raster-copy plan for layout shifts where unchanged blocks move within the viewport. */
declare class BlockRasterCopyPlan {
    readonly viewport: PositionRectProps;
    readonly clearViewportRects: readonly PositionRect<HexColor>[];
    readonly cacheToViewportCopies: readonly RasterCopyRect[];
    readonly invalidWorldRects: readonly PositionRect<HexColor>[];
    constructor(viewport: PositionRectProps, clearViewportRects: readonly PositionRect<HexColor>[], cacheToViewportCopies: readonly RasterCopyRect[], invalidWorldRects: readonly PositionRect<HexColor>[]);
    static fromLayoutShift(input: BlockRasterCopyPlanInput): BlockRasterCopyPlan | null;
}

/**
 * Executes raster copies between render contexts with transform isolation.
 *
 * The executor owns the identity-transform save/restore wrapper used by Canvas
 * viewport copy paths. Retained targets can avoid this executor entirely by
 * selecting a full-frame rebuild through context capabilities.
 */
declare class RasterCopyExecutor {
    /** DI token for resolving RasterCopyExecutor. */
    static readonly symbol: unique symbol;
    /**
     * Copies a rectangular pixel region from one render target into another.
     *
     * @param source Source render context.
     * @param destination Destination render context.
     * @param copy Source and destination rectangles in viewport coordinates.
     */
    copy(source: RenderContext, destination: RenderContext, copy: RasterCopyRect): void;
    /**
     * Copies the source target at its natural size to a viewport-space origin.
     *
     * This keeps initial off-screen cache priming compatible with existing Canvas
     * behavior where the complete visible backing store is cloned after first
     * paint.
     *
     * @param source Source render context.
     * @param destination Destination render context.
     * @param x Destination x-coordinate.
     * @param y Destination y-coordinate.
     */
    copyNatural(source: RenderContext, destination: RenderContext, x?: number, y?: number): void;
}

/**
 * ScreenRenderStrategy handles rendering with an off-screen buffer to optimize scroll performance.
 * It minimizes redraws by copying unchanged regions and only re-rendering areas affected by scrolling.
 *
 * Rendering modes:
 * - First frame: full draw to screen, then clone into off-screen buffer.
 * - Stationary frame: restore the clean cached body before later passes composite overlays.
 * - Scroll frame: blit preserved region from off-screen, redraw only newly exposed strip,
 *   then sync back to off-screen.
 */
type ScreenRenderFrameMode = 'rebuild' | 'full' | 'scroll' | 'block-copy';
interface ScreenRenderStrategyRuntime<NodeTypeProperties extends NodeProperties> {
    /** Returns the viewport-space rectangle covered by this screen layer. */
    readonly getViewport?: () => PositionRect<HexColor>;
    /** Returns the scroll state used for world queries and raster copy deltas. */
    readonly getScrollState?: () => ScrollManagerState;
    /** Returns whether the current scroll state requires a scroll-copy frame. */
    readonly isScrollStateChanged?: (scrollState: ScrollManagerState) => boolean;
    /** Forces a full visible body repaint even when the off-screen cache is ready. */
    readonly forceFullRepaint?: () => boolean;
    /** Returns whether this frame should rebuild a retained render target. */
    readonly requiresFrameRebuild?: () => boolean;
    /** Maps a viewport-space repaint rectangle to a world-space query rectangle. */
    readonly toWorldRect?: (viewportRect: PositionRect<HexColor>, scrollState: ScrollManagerState) => PositionRect<HexColor>;
    /** Returns screen-body nodes to draw for the supplied world-space rectangle. */
    readonly queryNodes?: (root: Node<NodeTypeProperties>, worldRect: PositionRect<HexColor>) => readonly Node<NodeTypeProperties>[];
    /** Draws already queried nodes into the visible render context. */
    readonly drawNodes?: (input: {
        readonly context: RenderContext;
        readonly nodes: readonly Node<NodeTypeProperties>[];
        readonly worldRect: PositionRect<HexColor>;
        readonly scrollState: ScrollManagerState;
    }) => void;
    /** Consumes a pending block-copy plan for layout-shift frames, if the host has one. */
    readonly consumeBlockRasterCopyPlan?: () => BlockRasterCopyPlan | null;
    /** Called after a full, scroll, or rebuilt frame is rendered. */
    readonly onFrameRendered?: (mode: ScreenRenderFrameMode) => void;
}
declare class ScreenRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    #private;
    /** DI token for resolving ScreenRenderStrategy. */
    static readonly symbol: unique symbol;
    /** Restores previously painted body pixels in visible viewport coordinates. */
    restoreRegion(rect: PositionRect<HexColor>): void;
    /** Creates a screen render strategy with injected render targets and copy executor. */
    constructor(renderContext: RenderContext, offScreenRenderContext: RenderContext, hitRenderContext: RenderContext, scrollManager: ScrollManager, configEngine: ConfigEngine, stage: SceneGraph<NodeTypeProperties>, tree: Tree<PositionRect<HexColor>>, dirtyTree: FrameDirtyTracker, rasterCopyExecutor: RasterCopyExecutor);
    /** Configures host-specific viewport, query, and drawing semantics. */
    configureRuntime(runtime: ScreenRenderStrategyRuntime<NodeTypeProperties>): void;
    /**
     * Renders the scene graph node using an off-screen buffer for efficient scrolling.
     * @param node The root node to render.
     */
    render(node: Node<NodeTypeProperties>): void;
    /** Lets SearCoreSheet batch scroll rendering with scene regeneration into one frame. */
    protected shouldRenderOnScroll(): boolean;
    /**
     * Returns the current render context.
     *
     * The returned context targets the on-screen canvas.
     */
    getContext(): RenderContext;
    /**
     * Not implemented: Finds nodes at the given coordinates.
     * @throws Error
     */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
}

/**
 * StickyRenderStrategy is responsible for rendering all StickyNode instances.
 * It should be used after the main render strategy to overlay sticky elements.
 */
declare class StickyRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    #private;
    /** DI token for resolving StickyRenderStrategy. */
    static readonly symbol: unique symbol;
    /**
     * Renders all StickyNode descendants of the given node.
     * Sticky nodes are positioned according to their sticky logic (top/left).
     * @param node The root node to search for StickyNode descendants.
     */
    render(node: Node<NodeTypeProperties>): void;
    /** Lets SearCoreSheet paint sticky content after the batched base scroll frame. */
    protected shouldRenderOnScroll(): boolean;
    /**
     * Returns the current render context.
     */
    getContext(): RenderContext;
    /**
     * Not implemented: Finds nodes at the given coordinates.
     * @throws Error
     */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
}

/**
 * Render pass that paints editor overlays at the very end of the pipeline.
 *
 * This pass guarantees edit-mode visuals stay above sticky headers and any
 * other layers by drawing nodes with `isEdit` after StickyRenderStrategy.
 */
declare class OverlayRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    #private;
    /** DI token for resolving OverlayRenderStrategy. */
    static readonly symbol: unique symbol;
    /** Renders OverlayRenderStrategy scene output. */
    render(node: Node<NodeTypeProperties>): void;
    /** Lets SearCoreSheet paint overlays after the batched base scroll frame. */
    protected shouldRenderOnScroll(): boolean;
    /** Returns the context. */
    getContext(): RenderContext;
    /** Returns the node by coordinates. */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
}

/**
 * Registry and lookup manager for render strategies.
 *
 * The render engine uses this manager to compose a strategy pipeline by name.
 * Names can be string keys or symbols to avoid collisions in plugin scenarios.
 *
 * @template NodeTypeProperties Node property shape used by all strategies.
 */
declare class RenderStrategyManager<NodeTypeProperties extends NodeProperties> {
    #private;
    /** DI token for resolving RenderStrategyManager. */
    static readonly symbol: symbol;
    /** Closes direct strategy and view-scale changes after Sheet startup. */
    enforceCommandBoundary(isExecuting: () => boolean): void;
    /**
     * Registers or replaces a strategy under the provided key.
     */
    addStrategy(name: string | Symbol, strategy: RenderStrategy<NodeTypeProperties>): void;
    /** Inserts a strategy immediately before an existing strategy. */
    addStrategyBefore(reference: string | Symbol, name: string | Symbol, strategy: RenderStrategy<NodeTypeProperties>): void;
    /** Inserts a strategy immediately after an existing strategy. */
    addStrategyAfter(reference: string | Symbol, name: string | Symbol, strategy: RenderStrategy<NodeTypeProperties>): void;
    /**
     * Retrieves a strategy by key.
     */
    getStrategy(name: string | Symbol): RenderStrategy<NodeTypeProperties> | undefined;
    /**
     * Returns all currently registered strategies in insertion order.
     */
    getAllStrategy(): RenderStrategy<NodeTypeProperties>[];
    /**
     * Propagates view scale to every context contributed by registered
     * strategies. Shared base/off-screen/hit contexts are updated once.
     */
    setViewScale(scale: number): void;
}

/**
 * Incremental renderer that redraws only dirty regions.
 *
 * It reads dirty rectangles from the registered dirty tracker, clears those
 * regions on both on-screen and off-screen contexts, redraws intersected nodes,
 * and finally resets the dirty tracker.
 *
 * @template NodeTypeProperties Node property shape used by the render tree.
 */
declare class DirtyRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
    /** DI token for resolving DirtyRenderStrategy. */
    static readonly symbol: unique symbol;
    /**
     * Redraws all dirty regions for both render targets.
     *
     * Each dirty rect is processed atomically: clearRect followed immediately by
     * redraw of intersecting nodes.  This guarantees that a later rect's clear
     * can erase pixels re-painted by an earlier rect's redraw — critical for
     * cases like cell-editor exit where the overflow area must stay clean
     * despite the grid cell's TextNode redrawing overflow text into it.
     */
    render(node: Node<NodeTypeProperties>): void;
    /** Composites cached decorations once inside the union of their visible damage. */
    compositeViewportDamage(damage: readonly PositionRect<HexColor>[], composite: (regions: readonly PositionRect<HexColor>[]) => void): void;
    /** Dirty work is consumed by the coordinated render frame, not by scroll events. */
    protected shouldRenderOnScroll(): boolean;
    /**
     * Returns the screen render context used by this strategy.
     */
    getContext(): RenderContext;
    /**
     * Dirty strategy does not currently expose coordinate lookup.
     *
     * @throws Error Always thrown until this API is implemented.
     */
    getNodeByCoordinates(node: Node<NodeTypeProperties>, x: number, y: number): Node<NodeTypeProperties>[];
}

/**
 * Rendering boundary between the editor's scene and a host render context.
 *
 * A concrete engine chooses strategies for painting, dirty regions, and cache
 * reuse. The core supplies scene nodes after state commits; callers can mark
 * affected regions, resize the target, or invalidate cached pixels before the
 * next render. The abstract class does not select a browser drawing API.
 */
declare abstract class RenderEngine<NodeType extends NodeProperties> {
    readonly scrollManager: ScrollManager;
    readonly renderContext: RenderContext;
    readonly configEngine: ConfigEngine;
    readonly renderStrategyManager: RenderStrategyManager<NodeType>;
    /** DI token for resolving RenderEngine. */
    static readonly symbol: symbol;
    /** Creates a RenderEngine instance. */
    constructor(scrollManager: ScrollManager, renderContext: RenderContext, configEngine: ConfigEngine, renderStrategyManager: RenderStrategyManager<NodeType>);
    /** Initializes RenderEngine. */
    abstract initialize(): void;
    /** Renders RenderEngine scene output. */
    abstract render(node: Node<NodeType>): void;
    /** Resizes the render target and invalidates dependent frame state. */
    abstract resize(width: number, height: number, scale: number): void;
    /** Updates the view scale. */
    abstract setViewScale(scale: number): void;
    /** Discard pixel-cache reuse before the next render. */
    abstract invalidateScreenCache(): void;
    /** Marks a region or the current scene for rendering on the next frame. */
    abstract markDirty(rect: PositionRect<HexColor>): void;
}

/**
 * Concrete Sheet renderer composed from screen, dirty, sticky, and overlay passes.
 *
 * The passes run in that order so sticky headers survive dirty-region redraws
 * and overlays remain visible above cell content. Resizing or changing the
 * view scale invalidates retained screen pixels; the next render repaints
 * through the configured render contexts.
 */
declare class SheetRenderEngine extends RenderEngine<CellProperties> {
    #private;
    readonly scrollManager: ScrollManager;
    readonly renderContext: RenderContext;
    readonly configEngine: ConfigEngine;
    readonly renderCoordinatorManager: SheetRenderCoordinatorManager;
    readonly renderStrategyManager: RenderStrategyManager<CellProperties>;
    /** Creates a SheetRenderEngine instance. */
    constructor(scrollManager: ScrollManager, renderContext: RenderContext, offScreenRenderContext: RenderContext, hitRenderContext: RenderContext, configEngine: ConfigEngine, renderCoordinatorManager: SheetRenderCoordinatorManager, renderStrategyManager: RenderStrategyManager<CellProperties>, screenRenderStrategy: ScreenRenderStrategy<CellProperties>, dirtyRenderStrategy: DirtyRenderStrategy<CellProperties>, stickyRenderStrategy: StickyRenderStrategy<CellProperties>, overlayRenderStrategy: OverlayRenderStrategy<CellProperties>);
    /** Initializes SheetRenderEngine. */
    initialize(): void;
    /** Handles the scroll lifecycle event. */
    onScroll(scrollManagerState: ScrollManagerState): void;
    /** Handles the click lifecycle event. */
    onClick(): void;
    /** Returns the stage. */
    getStage(): void;
    /** Returns the layer. */
    getLayer(): void;
    /** Marks a region or the current scene for rendering on the next frame. */
    markDirty(rect: PositionRect<HexColor>): void;
    /** Renders SheetRenderEngine scene output. */
    render(node: Node<CellProperties>): void;
    /** Whether only the final sticky and edit layers need to be recomposited. */
    canRestoreOverlay(): boolean;
    /** Composites all decorations once, clipped to the union of damaged viewport rectangles. */
    renderOverlay(node: Node<CellProperties>, damage: readonly PositionRect<HexColor>[]): void;
    /** Resizes every canvas layer and invalidates scroll optimization buffers. */
    resize(width: number, height: number, scale: number): void;
    /** Updates the view scale. */
    setViewScale(scale: number): void;
    /** Drops retained screen content so the next frame repaints it. */
    invalidateScreenCache(): void;
    /** Applies a transaction to SheetRenderEngine state. */
    apply(operations: MatrixOTOperation<number>[]): void;
}

/** Base registry for event names supported by one host event adapter. */
declare abstract class EventRegistrar {
    #private;
    /** DI token for resolving the event registrar. */
    static readonly symbol: symbol;
    /** Normalized event names currently registered for dispatch. */
    registeredEvents: string[];
    /** Publishes a read-only event-name view after editor assembly. */
    enforceCommandBoundary(assertWrite: () => void): void;
    /**
     * Registers an event name after normalizing platform casing.
     * @param eventKey - Event name requested by a plugin.
     */
    register(eventKey: string): void;
    /**
     * Removes a registered event name.
     * @param eventKey - Event name requested by a plugin.
     */
    unregister(eventKey: string): void;
}

/** Plugin event payload enriched with hit-tested scene target. */
interface EventWithOffsetAndTarget<NodeTypeProperties extends NodeProperties> {
    /** Original host event emitted by the render context. */
    origin: EventWithOffset;
    /** Topmost scene node hit by the event, or null when empty. */
    target: Node<NodeTypeProperties> | null;
    /** Consecutive click count for this pointer activation, when known. */
    clickCount?: number;
}
/** Coordinates render-context events, hit testing and plugin event dispatch. */
declare class EventEngine<NodeTypeProperties extends NodeProperties> extends EventListener<string> {
    #private;
    readonly scrollManager: ScrollManager;
    readonly renderContext: RenderContext;
    readonly stageNode: SceneGraph<NodeTypeProperties>;
    readonly configEngine: ConfigEngine;
    readonly eventRenderStrategy: EventRenderStrategy<NodeTypeProperties>;
    readonly hitRenderStrategy: HitRenderStrategy<NodeTypeProperties>;
    readonly eventRegistrar: EventRegistrar;
    /** DI token for resolving the event engine. */
    static readonly symbol: symbol;
    /** Creates the event engine and installs built-in event strategies. */
    constructor(scrollManager: ScrollManager, renderContext: RenderContext, stageNode: SceneGraph<NodeTypeProperties>, configEngine: ConfigEngine, eventRenderStrategy: EventRenderStrategy<NodeTypeProperties>, hitRenderStrategy: HitRenderStrategy<NodeTypeProperties>, eventRegistrar: EventRegistrar, coordinates: CoordinateTransformer);
    /** Registers built-in strategies and attaches render-context listeners. */
    initialize(): void;
    /** Registers a named render strategy used by event handling. */
    addStrategy(name: string | Symbol, strategy: RenderStrategy<NodeTypeProperties>): void;
    /** Returns a previously registered event render strategy. */
    getStrategy(name: string | Symbol): RenderStrategy<NodeTypeProperties> | undefined;
    /** Rebuilds the hit layer for the given scene graph. */
    render(node: Node<NodeTypeProperties>): void;
    /**
     * Render the hit canvas immediately, bypassing the debounce timer.
     *
     * See HitRenderStrategy.renderImmediate() for details.
     */
    renderImmediate(node: Node<NodeTypeProperties>): void;
    /** Coalesces scroll-driven hit refreshes to at most one per animation frame. */
    renderHitOnNextFrame(node: Node<NodeTypeProperties>): void;
    /** Attaches platform event listeners to the underlying render context. */
    registerEventListenersToRenderContext(): void;
    /** Resolves a screen point through the same hit layer used by pointer events. */
    getNodeAtViewPoint(x: number, y: number): Node<NodeTypeProperties> | null;
    /** Registers a plugin event handler for a normalized event key. */
    registerEvent<Event>(eventKey: string, handler: (event: Event) => void): () => void;
    /** Clears plugin handlers so a destroyed sheet cannot react to host events. */
    destroy(ownerToken?: object): void;
}

/** Explicit presentation role; state owners cannot register as views accidentally. */
declare const ViewExtensionRole: unique symbol;
/** Optional presentation of state read through a host-owned view context. */
interface ViewExtension<Context, Properties extends NodeProperties> {
    /** Identifies this contribution as presentation rather than a document state owner. */
    readonly [ViewExtensionRole]: true;
    /** Stable identity used to register and dispose this contribution within one editor. */
    readonly key: StateOwnerKey;
    /** Orders scene contributions; native input follows view registration order. */
    readonly depth?: number;
    /** Enables diagnostics when presentation priorities collide. */
    readonly warnOnDuplicateDepth?: boolean;
    /** Retains the scene on commits that affect only interaction state. */
    readonly retainOnInteractionChange?: boolean;
    /** Requires a content layout frame when this document view is invalidated. */
    readonly requiresDocumentLayout?: boolean;
    /** Scene nodes use document block identities and can be reconciled from a layout diff. */
    readonly retainsDocumentBlocks?: boolean;
    /** True while this contribution changes the painting of other retained views on commit. */
    readonly invalidatesRetainedViews?: boolean;
    /** Rectangular, viewport-bounded decorations composited over the cached body. */
    readonly rectangularOverlay?: boolean;
    /** Supplies display defaults before the first scene is constructed. */
    registerConfig?(): Array<{
        /** Stable identity used to register and dispose this contribution within one editor. */
        key: StateOwnerKey /** Editor-local defaults and configuration contributions. */;
        config: object;
    }>;
    /** Binds presentation services after every view contribution has been registered. */
    initializeView?(context: Context): void;
    /** Synchronizes view-local resources after a successful state publication and before painting. */
    onCommit?(context: Context): void;
    /** Releases this presentation and its native listeners without changing document state. */
    destroyView?(): void;
    /** Reads committed state and returns retained nodes for the current viewport. */
    render?(context: Context, offset?: {
        x: number;
        y: number;
    }): Node<Properties> | Node<Properties>[] | null;
    /** Returns the next viewport scene, optionally reusing attached nodes on a pure scroll. */
    renderScrolled?(context: Context, previous: readonly Node<Properties>[]): Node<Properties>[];
    /** Computes view-local damage from committed changes when partial repainting is supported. */
    dirtyRect?(context: Context, transaction: Transaction): PositionRect<unknown> | null | undefined;
    /** Refreshes view-local geometry after the host viewport changes. */
    onResize?(): void;
    /** Receives viewport movement without modifying document content. */
    onScroll?(state: ScrollManagerState): void;
    /** Translates a click into typed commands; false consumes the event. */
    onClick?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Translates a double click into typed commands; false consumes the event. */
    onDblClick?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Begins a pointer gesture through typed commands; false consumes the event. */
    onMouseDown?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Updates a view-owned pointer gesture; false consumes the event. */
    onMouseMove?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Updates pointer-dependent presentation after host layout changes, without replaying a gesture. */
    onPointerRefresh?(context: Context, event: EventWithOffsetAndTarget<Properties>): void;
    /** Receives entry into the presentation viewport. */
    onMouseEnter?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Receives exit from the presentation viewport. */
    onMouseLeave?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
    /** Ends a view-owned pointer gesture and releases capture; false consumes the event. */
    onMouseUp?(context: Context, event: EventWithOffsetAndTarget<Properties>): boolean | void;
}

/** Editor-local presentation registrations, independent of state-owner registration. */
declare class ViewExtensionRegistry<Context, Properties extends NodeProperties> {
    #private;
    static readonly symbol: unique symbol;
    /** Registers one presentation and returns its owned disposer. */
    register(extension: ViewExtension<Context, Properties>): () => void;
    /** Resolves a view identity without accessing a state plugin. */
    get(key: StateOwnerKey): ViewExtension<Context, Properties> | undefined;
    /** Removes one view together with its owned listeners and retained scene output. */
    unregister(key: StateOwnerKey): void;
    /** Lists presentation contributions without exposing business state owners. */
    getAll(): readonly ViewExtension<Context, Properties>[];
    /** Lets a scene consumer release retained nodes and input bindings on removal. */
    subscribeRemovals(listener: (extension: ViewExtension<Context, Properties>) => void): () => void;
    /** Visits view extensions in drawing order. */
    forEach(visit: (extension: ViewExtension<Context, Properties>) => void): void;
    /** Dispatch order follows registration so input controllers can consume events before selection. */
    forEachInput(visit: (extension: ViewExtension<Context, Properties>) => void): void;
    /** Dispatches an input event in registration order, stopping at its consuming view. */
    dispatchInput(eventName: string, context: Context, event: EventWithOffsetAndTarget<Properties>): boolean;
    /** Releases every presentation, including listeners and renderer registrations. */
    destroy(): void;
}

/** Presentation identity and local lifecycle guards, without document state or reducers. */
declare abstract class ViewExtensionBase<Context, Properties extends NodeProperties> implements ViewExtension<Context, Properties> {
    #private;
    /** Identifies this contribution as presentation rather than a document state owner. */
    readonly [ViewExtensionRole]: true;
    /** Stable identity used to register and dispose this contribution within one editor. */
    readonly key: StateOwnerKey;
    /** Orders scene contributions; lower values are drawn first. */
    readonly depth: number;
    /** Enables diagnostics when presentation priorities collide. */
    readonly warnOnDuplicateDepth: boolean;
    protected constructor(key: StateOwnerKey);
    /** Installs the editor's authority check for view-local commands and session restoration. */
    enforceRuntimeWriteBoundary(assertWrite: () => void): void;
    protected assertRuntimeWriteAllowed(): void;
    protected hasRuntimeWriteBoundary(): boolean;
    protected registerOwnedSessionState(registry: SessionStateRegistry, register: () => void): void;
    /** Default display configuration contributions for this view. */
    registerConfig(): Array<{
        /** Stable identity used to register and dispose this contribution within one editor. */
        key: StateOwnerKey /** Editor-local defaults and configuration contributions. */;
        config: object;
    }>;
}

/** Shared context supplied to lifecycle controllers for one sheet instance. */
interface SheetLifecycleContext {
    readonly core: SearCoreSheet;
    refreshSheetBoundaries(): void;
}
/** A startable and disposable runtime concern owned by a sheet instance. */
interface SheetLifecycleController {
    start(context: SheetLifecycleContext): void;
    destroy(): void;
}

/** Starts and disposes the runtime controllers owned by one sheet instance. */
declare class SheetLifecycleCoordinator {
    #private;
    /** DI token for resolving SheetLifecycleCoordinator. */
    static readonly symbol: unique symbol;
    /** Closes runtime registration after editor assembly. */
    enforceCommandBoundary(assertCommandWrite: () => void, teardownToken: object): void;
    /** Permits cleanup only for the owning editor. */
    beginTeardown(token: object): void;
    /**
     * Adds a controller. Controllers registered after startup begin immediately,
     * so applications can add lifecycle behavior without changing SearCoreSheet.
     */
    register(controller: SheetLifecycleController): () => void;
    /** Starts SheetLifecycleCoordinator. */
    start(context: SheetLifecycleContext): void;
    /** Releases resources owned by SheetLifecycleCoordinator. */
    destroy(): void;
}

/** Presentation services available to both standalone and embedded Sheet views. */
interface SheetPresentationContext {
    /** Whether this sheet's selection is active in its host. Standalone sheets are active by default. */
    readonly isSelectionActive?: boolean;
    readonly configEngine: ConfigEngine;
    readonly dataEngine: SheetDataEngine;
    getDataEngine(): SheetDataEngine;
    readonly renderEngine: {
        readonly renderContext: RenderContext;
        readonly scrollManager: ScrollManager;
        readonly renderCoordinatorManager: SheetRenderCoordinatorManager;
    };
    getStage(): SceneGraph<CellProperties>;
    /** Rebuilds the viewport after a view changes the body cell presentation. */
    refreshViewport(): void;
    requestRender(...views: Pick<ViewExtension<SheetPresentationContext, CellProperties>, 'key'>[]): void;
}

/** Owns the visual Sheet session attached to an independent transactional kernel. */
declare class SearCoreSheet implements SheetPresentationContext {
    #private;
    static readonly symbol: unique symbol;
    readonly dataEngine: SheetDataEngine;
    readonly pluginManager: PluginManager;
    readonly configEngine: ConfigEngine;
    readonly renderEngine: SheetRenderEngine;
    readonly eventEngine: EventEngine<CellProperties>;
    constructor(stage: SceneGraph<CellProperties>, kernel: SheetKernel, render: SheetRenderEngine, events: EventEngine<CellProperties>, lifecycle: SheetLifecycleCoordinator, platform: Platform, views: ViewExtensionRegistry<SearCoreSheet, CellProperties>);
    /** Installs the command authority shared by the kernel and its attached presentation. */
    enforceCommandBoundary(isExecuting: () => boolean): void;
    /** Reserves presentation and state teardown for the owning editor. */
    enforceTeardownBoundary(token: object): void;
    /** Reserves view teardown without changing ownership of the attached business kernel. */
    enforceViewTeardownBoundary(token: object): void;
    /** Reads the latest state publication metadata. */
    getCommitSnapshot(): SheetCommitSnapshot;
    /** Observes committed state without receiving scene references. */
    subscribeCommits(listener: (snapshot: SheetCommitSnapshot) => void): () => void;
    /** Returns the renderer owned by this visual session. */
    getRenderEngine(): SheetRenderEngine;
    /** Returns the Sheet data reader used by this view. */
    getDataEngine(): SheetDataEngine;
    /** Returns independently registered view extensions. */
    getViewExtensions(): ViewExtensionRegistry<SearCoreSheet, CellProperties>;
    /** Returns the retained scene graph. */
    getStage(): SceneGraph<CellProperties>;
    /** Reads committed state owned by the supplied identity. */
    getPlugin(key: PluginKey): unknown;
    /** Initializes the shared state kernel before attaching views and native events. */
    initialize(): void;
    /** Starts native adapters and presentation controllers. */
    start(): void;
    /** Detaches visual subscriptions before editor-owned view resources are released. */
    beginTeardown(token?: object): void;
    /** Releases the visual subscriber and the kernel owned by this editor. */
    destroy(token?: object): void;
    /** Releases native adapters and subscriptions while retaining the business runtime. */
    destroyView(token?: object): void;
    /** Requests a scene update without introducing a business plugin hook. */
    requestRender(...views: Pick<ViewExtension<SearCoreSheet, CellProperties>, 'key'>[]): void;
    /** Recomputes logical viewport limits from committed dimensions. */
    refreshContentBoundary(): void;
    /** Rebuilds viewport-culled scene output. */
    refreshViewport(): void;
    /** Dispatches a typed command's pipeline to the state kernel. */
    executePipeline(pipeline: Pipeline): void;
    /** Reads staged transaction results without publishing them. */
    previewTransactionStates(transactions: readonly Transaction[]): ReadonlyMap<PluginKey, unknown>;
}

declare const CursorRuleKind: {
    readonly Region: "region";
    readonly Type: "type";
    readonly Predicate: "predicate";
    readonly Position: "position";
};
/** Pointer coordinates supplied to a position cursor rule for one pointer event. */
interface CursorPosition {
    /** Sheet presentation whose committed data and geometry may inform the cursor decision. */
    core: SheetPresentationContext;
    /** Original host pointer event. */
    origin: EventWithOffset;
    /** Pointer location relative to the rendered viewport. */
    view: {
        x: number;
        y: number;
    };
    /** Pointer location in scrollable sheet-world coordinates. */
    world: {
        x: number;
        y: number;
    };
    /** Hit-tested cell properties, or null when the pointer is not over a scene node. */
    target: CellProperties | null;
}
declare const CursorRulePriority: {
    readonly High: "high";
    readonly Low: "low";
};
/** Exact region-match rule (highest priority among structural rules). */
interface RegionCursorRule {
    /** Optional extension key; defaults to the region identifier. */
    key?: string | symbol;
    kind: typeof CursorRuleKind.Region;
    region: CellRegion;
    cursor: CursorToken;
}
/** Type-field match rule (secondary match). */
interface TypeCursorRule {
    /** Optional extension key; defaults to the cell type. */
    key?: string | symbol;
    kind: typeof CursorRuleKind.Type;
    cellType: string | symbol;
    cursor: CursorToken;
}
/**
 * Fully custom predicate rule.
 *
 * priority: 'high' → evaluated before region/type rules (e.g., isEdit override).
 * priority: 'low'  → evaluated after region/type rules as a fallback (default).
 */
interface PredicateCursorRule {
    /** Predicates need an explicit key to replace a previous predicate rule. */
    key?: string | symbol;
    kind: typeof CursorRuleKind.Predicate;
    priority?: (typeof CursorRulePriority)[keyof typeof CursorRulePriority];
    test: (properties: CellProperties) => boolean;
    cursor: CursorToken;
}
/**
 * Cursor rule evaluated from the pointer location rather than a hit node.
 * Higher layers win over lower layers and all structural cursor rules. When
 * multiple matching rules share the highest layer, the last registered rule
 * wins and CursorRegistry reports the ambiguous registration once.
 */
interface PositionCursorRule {
    /** Stable owner key used for replacement, removal, and conflict diagnostics. */
    key: string | symbol;
    kind: typeof CursorRuleKind.Position;
    /** Precedence among position rules; larger values take precedence. */
    layer: number;
    /** Returns whether this rule owns the supplied pointer location. */
    test: (position: CursorPosition) => boolean;
    /** Logical cursor presented while this rule owns the pointer. */
    cursor: CursorToken;
}
/** Type contract for CursorRule. */
type CursorRule = RegionCursorRule | TypeCursorRule | PredicateCursorRule | PositionCursorRule;

/**
 * Stores cursor rules and resolves the correct CursorToken for a given CellProperties.
 *
 * Resolution priority (highest → lowest):
 *  1. Matching PositionCursorRule at the greatest layer — last registered wins
 *  2. PredicateCursorRule { priority: 'high' }          — last registered wins
 *  3. RegionCursorRule                                   — exact region match
 *  4. TypeCursorRule                                     — exact type match
 *  5. PredicateCursorRule { priority: 'low' }           — last registered wins
 *  6. Fallback: 'default'
 */
declare class CursorRegistry {
    #private;
    /** DI token for resolving CursorRegistry. */
    static readonly symbol: symbol;
    /** Creates a registry and optionally enables position-rule conflict diagnostics. */
    constructor(platform?: Platform);
    /**
     * Registers a cursor rule and returns an idempotent disposer that restores
     * the previous rule for the same key when applicable.
     */
    register(rule: CursorRule): () => void;
    /**
     * Registers a coordinate-aware cursor rule without requiring callers to
     * repeat the position-rule discriminator.
     * @param rule - Position rule fields excluding the fixed `kind` discriminator.
     * @returns An idempotent disposer that restores the previous rule for its key.
     */
    registerPosition(rule: Omit<PositionCursorRule, 'kind'>): () => void;
    /**
     * Resolves a logical cursor token without exposing presentation details.
     * @param properties - Hit-tested cell properties, if any.
     * @param position - Pointer context used by registered coordinate rules.
     */
    resolve(properties: CellProperties | null, position?: CursorPosition): CursorToken;
}

/**
 * Base class for host input adapters.
 *
 * Input adapters bridge platform events into the shared EventListener contract
 * and expose explicit listener lifecycle methods for assembly teardown.
 */
declare abstract class Input extends EventListener {
    /** Starts listening to the host input source. */
    abstract startListener(): void;
    /** Stops listening to the host input source. */
    abstract stopListener(): void;
}

/** A cut keeps its deletion deferred until the native clipboard accepted all supplied formats. */
interface TextClipboardWritePlan {
    readonly data: TextClipboardData;
    commit(): void;
    /** Discards transient cut intent if the native write fails. */
    cancel?(): void;
}
/** Optional native clipboard stream, independent from printable text and IME subscribers. */
interface TextClipboardHandlers {
    readonly onCopy?: () => TextClipboardData | null;
    readonly onCut?: () => TextClipboardWritePlan | null;
    readonly onPaste?: (data: TextClipboardData) => void;
}

/** Portable text and selection-deletion subscriptions. */
interface TextInputHandlers {
    /** Receives committed text and composition updates through one ordered stream. */
    onTextInput?: (event: TextInputEvent) => void;
    /** Receives a clipboard cut as deletion of the current selection. */
    onDelete?: () => void;
    /** Supplies selected text for a host-native cut event. */
    onCut?: () => string | null;
    /** Returns true when a host handles a native paste as a committed grid operation. */
    onPaste?: (text: string) => boolean;
}

/** Routes host text and composition input through portable subscriptions. */
declare class TextInput extends Input {
    /** DI token for resolving TextInput. */
    static readonly symbol: symbol;
    /** Classifies text events within a typed input-action union. */
    static isTextInput<T extends {
        readonly kind: string;
    }>(event: T): event is T & TextInputEvent;
    /** Creates a TextInput instance. */
    constructor();
    /** Starts forwarding host text and composition events. */
    startListener(): void;
    /** Stops forwarding host text and composition events. */
    stopListener(): void;
    /** Subscribes to state changes and returns an idempotent disposer. */
    subscribe(_handlers: TextInputHandlers): void;
    /** Subscribes to optional host-native clipboard events and releases this contribution on teardown. */
    subscribeClipboard(_handlers: TextClipboardHandlers): () => void;
    /** Updates the position. */
    setPosition(_x: number, _y: number): void;
    /** Restores focus to the hidden host text-input surface. */
    refocus(): void;
}

/**
 * Callbacks for all keyboard-shortcut / action-key events that the editor needs
 * to intercept. These are intentionally separate from text composition events
 * (which remain the responsibility of `TextInput`).
 */
interface KeyboardRouterHandlers {
    /** Optional rich-text Shift+Enter intent, independent of Sheet Enter navigation. */
    onTextLineBreak?: () => void;
    /** Text navigation after host platform key mapping; installed only by text editor views. */
    onTextNavigation?: (intent: DocNavigationIntent) => void;
    /** Semantic text deletion after host platform key mapping. */
    onTextDelete?: (intent: DocDeleteIntent) => void;
    /** Backspace / Delete key, with its deletion direction and word modifier. */
    onDelete?: (direction?: 'backward' | 'forward', byWord?: boolean) => void;
    /** Enter key – commit the current edit. */
    onEnter?: (shiftKey: boolean, primaryModifier?: boolean) => void;
    /** Enters editing while retaining the selected cell's content. */
    onEdit?: () => void;
    /** Escape key – cancel the current edit; return false to leave the key to the host. */
    onEscape?: () => boolean | void;
    /** Escape not handled by a focused host control; return true only when consumed. */
    onUnhandledEscape?: () => boolean;
    /** Cycles the reference at the formula caret through relative and absolute modes. */
    onToggleReference?: () => void;
    onArrowLeft?: (shiftKey: boolean, metaKey: boolean, altKey?: boolean) => void;
    onArrowRight?: (shiftKey: boolean, metaKey: boolean, altKey?: boolean) => void;
    onArrowUp?: (shiftKey: boolean, metaKey: boolean) => void;
    onArrowDown?: (shiftKey: boolean, metaKey: boolean) => void;
    /** Ctrl/Cmd + A – select all content in the editor. */
    onSelectAll?: () => void;
    /** Moves to the start of the active row, or sheet with a primary modifier. */
    onHome?: (primaryModifier: boolean, shiftKey: boolean) => void;
    /** Moves to the last occupied cell of the sheet. */
    onEnd?: (shiftKey: boolean) => void;
    /** Moves the active text caret to the end of its line while editing. */
    onLineEnd?: (shiftKey: boolean) => void;
    /** Moves the active selection by roughly one viewport. */
    onPage?: (direction: -1 | 1, shiftKey: boolean) => void;
    /** Moves the active selection and viewport horizontally by one page. */
    onHorizontalPage?: (direction: -1 | 1, shiftKey: boolean) => void;
    /** Selects the entire active row. */
    onSelectRow?: () => void;
    /** Selects the entire active column. */
    onSelectColumn?: () => void;
    /** Hides the selected rows or columns in a sheet host. */
    onHideRows?: () => void;
    onHideColumns?: () => void;
    /** Opens the selected-cell deletion choices. */
    onDeleteCells?: () => void;
    /** Ctrl/Cmd + B - toggle bold text in the active rich-text editor. */
    onToggleBold?: () => void;
    /** Ctrl/Cmd + I - toggle italic text in the active rich-text editor. */
    onToggleItalic?: () => void;
    /** Ctrl/Cmd + U - toggle underlined text in the active rich-text editor. */
    onToggleUnderline?: () => void;
    /** Ctrl/Cmd + Shift + X - toggle strikethrough text in the active rich-text editor. */
    onToggleStrikethrough?: () => void;
    /** Ctrl/Cmd + C - copy the active sheet selection. */
    onCopy?: () => void;
    /** Ctrl/Cmd + X - cut the active sheet selection. */
    onCut?: () => void;
    /** Ctrl/Cmd + V - paste from the host clipboard. */
    onPaste?: (valuesOnly: boolean) => void;
    /** Ctrl/Cmd + D/R - fill the selection from its top row/left column. */
    onFillDown?: () => void;
    onFillRight?: () => void;
    /** Ctrl+' copies the formula above the active cell exactly. */
    onCopyFormulaAbove?: () => void;
    /** Ctrl+; inserts the current date as a static cell value. */
    onInsertCurrentDate?: () => boolean;
    /** Cmd+; inserts the current time as a static cell value. */
    onInsertCurrentTime?: () => boolean;
    /** Tab / Shift+Tab - move the active sheet selection horizontally. */
    onTab?: (shiftKey: boolean) => void;
    /** Alt/Option + Enter – insert a line break (soft enter) inside the cell. */
    onSoftEnter?: () => void;
    onZoomIn?: () => void;
    onZoomOut?: () => void;
    onZoomReset?: () => void;
    /** Ctrl/Cmd + Z - undo the latest sheet mutation. */
    onUndo?: () => void;
    /** Ctrl/Cmd + Shift + Z or Ctrl/Cmd + Y - redo the latest undone mutation. */
    onRedo?: () => void;
}
/**
 * Abstract keyboard-shortcut router.
 *
 * Implementations intercept action keys (arrows, Enter, Escape, Backspace,
 * Ctrl+A/B/C/V/X and Tab) and dispatch them to the registered handlers.  Unlike `TextInput`,
 * implementations MUST work regardless of which DOM element currently holds
 * focus – this is the key contract that fixes the "Ctrl+A lost after clicking
 * canvas" problem.
 *
 * Lifecycle:
 *   `startListener()` – attach the listener for the editor instance.
 *   `stopListener()`  – detach it when the editor is destroyed.
 */
declare abstract class KeyboardRouter extends Input {
    /** DI token for resolving KeyboardRouter. */
    static readonly symbol: symbol;
    /** Installs handlers; implementations may return a disposer that restores the previous handlers. */
    abstract subscribe(handlers: KeyboardRouterHandlers): void | (() => void);
}

/** Pointer position normalized to the editor render root's view coordinates. */
interface PointerCapturePoint {
    readonly view: {
        readonly x: number;
        readonly y: number;
    };
}
/** Callbacks active for one host-wide pointer capture session. */
interface PointerCaptureHandlers {
    /** Receives pointer movement while capture is active. */
    readonly onMove?: (event: PointerCapturePoint) => void;
    /** Receives the release that ends the capture session. */
    readonly onRelease: (event: PointerCapturePoint) => void;
}
/** Platform-neutral, editor-local host-wide pointer capture contract. */
declare abstract class PointerCapture {
    /** DI token for resolving the pointer capture adapter. */
    static readonly symbol: symbol;
    /** Starts one capture session and returns a disposer for that session. */
    abstract start(handlers: PointerCaptureHandlers): () => void;
    /** Stops the active session without invoking its release callback. */
    abstract stop(): void;
}

/** Local coordinate state tracked by CoordinateEngine. */
interface CoordinateState {
    /** Latest pointer x-position in host-event view coordinates. */
    mouseScreenX: number;
    /** Latest pointer y-position in host-event view coordinates. */
    mouseScreenY: number;
    /** Latest horizontal scroll offset in world coordinates. */
    scrollX: number;
    /** Latest vertical scroll offset in world coordinates. */
    scrollY: number;
}
/**
 * Sheet view service that tracks pointer and scroll coordinates.
 *
 * CoordinateEngine is the view-facing facade over CoordinateTransformer:
 * it caches the latest host pointer position, reads ScrollManager state, and
 * exposes conversions between view and world coordinates.
 */
declare class CoordinateEngine extends ViewExtensionBase<SheetPresentationContext, CellProperties> {
    #private;
    /** DI token for resolving the coordinate engine. */
    static readonly symbol: symbol;
    /** Stable identity for pointer event ordering. */
    static readonly viewKey: PluginKey;
    /** Tracks pointer events before visible views consume them. */
    depth: number;
    /**
     * Constructs the coordinate engine and subscribes it to scroll updates.
     * @param scrollManager - Scroll state manager for the current sheet.
     * @param coordinates - Shared coordinate transformer.
     */
    constructor(scrollManager: ScrollManager, coordinates: CoordinateTransformer);
    /** Returns a detached projection of the current input and viewport coordinates. */
    getCoordinateState(): CoordinateState;
    /**
     * Tracks the latest pointer position from sheet mouse-move events.
     * @param event - Pointer event carrying host-view offsets.
     */
    onMouseMove(_searCore: SheetPresentationContext, event: EventWithOffsetAndTarget<CellProperties>): void;
    /** Tracks a stationary pointer when the host moves the embedded viewport. */
    onPointerRefresh(core: SheetPresentationContext, event: EventWithOffsetAndTarget<CellProperties>): void;
    /**
     * Returns the latest pointer position in host-event coordinates.
     * @returns Current pointer coordinate as recorded from mouse events.
     */
    getCurrentMouseScreen(): CoordinatePoint;
    /**
     * Returns the latest pointer position in scrolled sheet-world coordinates.
     * @returns Current pointer converted through the active scroll transform.
     */
    getCurrentMouseWorld(): CoordinatePoint;
    /** Returns the latest pointer position in viewport coordinates. */
    getCurrentMouseView(): CoordinatePoint;
    /**
     * Converts a host-event point into sheet-world coordinates.
     * @param screenX - Host-event x-coordinate.
     * @param screenY - Host-event y-coordinate.
     * @returns Point in sheet-world coordinates.
     */
    screenToWorld(screenX: number, screenY: number): CoordinatePoint;
    /** Converts a host-event point into an unscrolled viewport point. */
    screenToView(screenX: number, screenY: number): CoordinatePoint;
    /**
     * Converts a sheet-world point into host-view coordinates.
     * @param worldX - Sheet-world x-coordinate.
     * @param worldY - Sheet-world y-coordinate.
     * @returns Point in host-view coordinates.
     */
    worldToScreen(worldX: number, worldY: number): CoordinatePoint;
    /**
     * Returns the currently visible sheet-world rectangle.
     * @returns Visible world-space viewport rectangle.
     */
    getVisibleWorldRect(): PositionRect<unknown>;
    /**
     * Returns the current host-view viewport rectangle.
     * @returns Visible screen-space rectangle starting at the viewport origin.
     */
    getVisibleScreenRect(): PositionRect<unknown>;
}

/**
 * Stable host capabilities available before the command bus and Core are
 * ready. Services are grouped by responsibility so plugins need not rely on
 * untyped container lookups for normal extension work.
 */
interface SheetViewSetupRuntime extends Omit<SheetPluginSetupRuntime, 'formula'> {
    readonly textShaper: TextShaper;
    /** Reads committed state and returns retained nodes for the current viewport. */
    readonly render: {
        readonly engine: SheetRenderEngine;
        readonly stage: SceneGraph<CellProperties>;
        readonly tree: Tree<Container>;
        readonly dirtyTree: Tree<PositionRect<HexColor>>;
        readonly dirtyTracker: FrameDirtyTracker;
        readonly contexts: {
            readonly main: RenderContext;
            readonly offScreen: RenderContext;
            readonly hit: RenderContext;
        };
        readonly strategies: RenderStrategyManager<CellProperties>;
        readonly rendererRegistry: SheetRendererRegistry<CellProperties>;
        readonly cellVisualReaders: SheetCellVisualReaderRegistry;
        readonly coordinator: SheetRenderCoordinatorManager;
    };
    readonly events: {
        readonly engine: EventEngine<CellProperties>;
        readonly registrar: EventRegistrar;
    };
    readonly input: {
        readonly text: TextInput;
        readonly keyboard: KeyboardRouter;
        readonly pointer: PointerCapture;
        readonly cursor: CursorEngine;
        readonly cursorRules: CursorRegistry;
    };
    readonly scroll: {
        readonly manager: ScrollManager;
        readonly scroller: Scroller;
        readonly coordinates: CoordinateEngine;
        readonly transformer: CoordinateTransformer;
    };
    readonly formula: Omit<SheetPluginSetupRuntime['formula'], 'results' | 'richResults' | 'sources'> & {
        readonly results: FormulaResultProviderRegistry;
        readonly richResults: FormulaRichResultProviderRegistry;
        readonly sources: FormulaSourceProviderRegistry;
    };
    readonly lifecycle: SheetLifecycleCoordinator;
    /** Optional Sheet-facing rich-text editor supplied by the host. */
    readonly embeddedEditor?: {
        readonly editor: SheetEmbeddedEditor;
    } | undefined;
    readonly collaboration: {
        /** Editor-local collaboration status; lifecycle changes use typed commands. */
        readonly session: Pick<CollaborationSession, 'getStatus'>;
    } | undefined;
}
/** Runtime capabilities available after the command bus is bound and Core exists. */
interface SheetViewRuntime extends SheetViewSetupRuntime {
    /** The owning typed dispatcher through which state mutations are executed. */
    readonly commands: SheetCommandBus;
    readonly toolbar?: SearToolbar | undefined;
}
declare const SheetViewCapability: {
    readonly TextShaper: RuntimeCapability<TextShaper>;
    readonly Render: RuntimeCapability<{
        readonly engine: SheetRenderEngine;
        readonly stage: SceneGraph<CellProperties>;
        readonly tree: Tree<Container>;
        readonly dirtyTree: Tree<PositionRect<HexColor>>;
        readonly dirtyTracker: FrameDirtyTracker;
        readonly contexts: {
            readonly main: RenderContext;
            readonly offScreen: RenderContext;
            readonly hit: RenderContext;
        };
        readonly strategies: RenderStrategyManager<CellProperties>;
        readonly rendererRegistry: SheetRendererRegistry<CellProperties>;
        readonly cellVisualReaders: SheetCellVisualReaderRegistry;
        readonly coordinator: SheetRenderCoordinatorManager;
    }>;
    readonly Events: RuntimeCapability<{
        readonly engine: EventEngine<CellProperties>;
        readonly registrar: EventRegistrar;
    }>;
    readonly Input: RuntimeCapability<{
        readonly text: TextInput;
        readonly keyboard: KeyboardRouter;
        readonly pointer: PointerCapture;
        readonly cursor: CursorEngine;
        readonly cursorRules: CursorRegistry;
    }>;
    readonly Scroll: RuntimeCapability<{
        readonly manager: ScrollManager;
        readonly scroller: Scroller;
        readonly coordinates: CoordinateEngine;
        readonly transformer: CoordinateTransformer;
    }>;
    readonly Lifecycle: RuntimeCapability<SheetLifecycleCoordinator>;
    readonly EmbeddedEditor: RuntimeCapability<{
        readonly editor: SheetEmbeddedEditor;
    }>;
    readonly Collaboration: RuntimeCapability<{
        /** Editor-local collaboration status; lifecycle changes use typed commands. */
        readonly session: Pick<CollaborationSession, "getStatus">;
    }>;
    readonly Toolbar: RuntimeCapability<SearToolbar>;
    readonly FormulaBar: RuntimeCapability<SearFormulaBar>;
};
/** Services available while createSheetEditor() registers Sheet plugins. */
interface SheetViewServiceContext {
    /** Editor-local dependency container available only during composition. */
    readonly container: Container$1;
}
/** Typed public services available before createSheetEditor() creates its Core. */
interface SheetViewSetupContext {
    /** Editor-local dependency container available only during composition. */
    readonly container: Container$1;
    /** Capabilities owned by the currently assembled editor instance. */
    readonly runtime: SheetViewSetupRuntime;
    addStrategy(token: symbol, strategy: RenderStrategy<CellProperties>, position: {
        before: symbol;
    } | {
        after: symbol;
    }): void;
}
/** Sheet setup capabilities plus the Core created by createSheetEditor(). */
interface SheetViewRuntimeContext extends SheetViewSetupContext {
    readonly core: SearCoreSheet;
    /** Capabilities owned by the currently assembled editor instance. */
    readonly runtime: SheetViewRuntime;
}
/** Presentation lifecycle and contributions selected separately from business plugins. */
declare abstract class SheetView extends ViewExtensionBase<SearCoreSheet, CellProperties> {
    /** Registers editor-local dependencies before this contribution is constructed. */
    static registerServices?(context: SheetViewServiceContext): void;
    /** Registers typed commands; subsequent mutations run through the owning command bus. */
    registerCommands?(commands: SheetCommandBus): void;
    /** Registers read-only projections without granting mutation authority to callers. */
    registerQueries?(queries: SheetQueryRegistry): void;
    /** Registers state or event sources whose subscriptions are owned by this editor. */
    registerObservations?(observations: ObservationRegistry): void;
    /** Registers detachable local session state separately from durable document content. */
    registerSessionState?(session: SessionStateRegistry): void;
    /** Connects editor-local capabilities during assembly before startup. */
    configure?(context: SheetViewSetupContext): void;
    /** Completes setup after command, query and observation registrations are available. */
    initialize?(context: SheetViewRuntimeContext): void;
    /** Starts lifecycle-owned subscriptions after initialization succeeds. */
    start?(context: SheetViewRuntimeContext): void;
}
interface SheetViewImplementation<View extends SheetView = SheetView> {
    new (...args: never[]): View;
    /** Dependency injection token for this editor-local implementation. */
    readonly symbol: symbol;
    /** Registers editor-local dependencies before this contribution is constructed. */
    registerServices?(context: SheetViewServiceContext): void;
}

/** Constructor contract for DI-registered adapter implementations. */
type InjectableImplementation<T> = new (...args: never[]) => T;
/** Platform-specific services required to assemble the default sheet editor. */
interface SheetEditorAdapters {
    platform: InjectableImplementation<Platform>;
    createRenderContexts(): {
        renderContext: RenderContext;
        offScreenRenderContext: RenderContext;
        hitRenderContext: RenderContext;
    };
    /** Creates an editor-local text shaper; omission uses render-context measurements. */
    createTextShaper?(renderContext: RenderContext): TextShaper;
    scroller: InjectableImplementation<Scroller & {
        getPublisher(): ScrollPublisher;
    }>;
    eventRegistrar: InjectableImplementation<EventRegistrar>;
    textInput: InjectableImplementation<TextInput>;
    keyboardRouter: InjectableImplementation<KeyboardRouter>;
    pointerCapture: InjectableImplementation<PointerCapture>;
    cursorEngine: InjectableImplementation<CursorEngine>;
    collabTransport?: InjectableImplementation<CollabTransport>;
    /** Optional host toolbar; omit it when the host has no toolbar surface. */
    toolbar?: InjectableImplementation<SearToolbar>;
    /** Optional formula input surface supplied by the host. */
    formulaBar?: InjectableImplementation<SearFormulaBar>;
    /** Optional host file-save capability; existing environment bindings take precedence. The editor owns newly created adapters. */
    fileDownload?: InjectableImplementation<FileDownload>;
    /** Host-owned service for decisions that require a user response. */
    userInteraction?: InjectableImplementation<UserInteractionService>;
    /** Host XML parser paired with the XPath engine; defaults to the browser implementation. */
    xmlDocumentParser?: InjectableImplementation<XmlDocumentParser>;
    /** Host XPath engine paired with the XML parser; defaults to the browser implementation. */
    xmlXPathEngine?: InjectableImplementation<XmlXPathEngine>;
    /** Optional complete XML/XPath override used by XML-backed formula plugins. */
    xmlXPathEvaluator?: InjectableImplementation<XmlXPathEvaluator>;
    /** Asynchronous web-service transport used by host-managed formula caches. */
    webServiceClient?: InjectableImplementation<WebServiceClient>;
    /** Creates the function catalog owned by this editor or its parent workbook. */
    createFunctionRegistry?(): IFunctionRegistry;
    clipboard?: InjectableImplementation<SheetClipboard>;
    registerEnvironment?(container: Container$1): void;
}
/**
 * Inputs used to assemble one Sheet editor instance.
 *
 * `sheetState` supplies the initial document; `adapters` supplies the host
 * services and render contexts. Optional plugins extend the default feature
 * set, while `sessionState` restores editor-local values after a remount.
 */
interface SheetEditorConfiguration {
    viewport?: {
        width: number;
        height: number;
    };
    adapters: SheetEditorAdapters;
    sheetState: SheetDocumentState;
    /** Default font size used by ordinary Sheet cells. */
    cellFontSize?: number;
    /** Default font family and fallback list used by ordinary Sheet cells. */
    cellFontFamily?: string;
    /** Optional editor used to render and edit rich text embedded in Sheet cells. */
    embeddedEditor?: SheetEmbeddedEditor;
    /** Optional editor-local state restored when remounting a workbook sheet. */
    sessionState?: SheetSessionState;
    onCreated?(editor: SheetEditor): void;
    plugins?: readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
    /** Input, drawing and host UI extensions. */
    viewExtensions?: readonly SheetViewImplementation[];
}

/**
 * Browser platform implementation that delegates to window / performance /
 * queueMicrotask global APIs.
 *
 * Instantiate only in browser environments. Other platforms such as Node, mini
 * apps, and React Native should provide their own Platform implementations.
 */
declare class BrowserPlatform extends Platform {
    /** DI token for resolving BrowserPlatform. */
    static readonly symbol: symbol;
    /** Schedules a callback for the next host animation frame. */
    requestAnimationFrame(callback: PlatformFrameRequestCallback): number;
    /** Cancels a previously scheduled host animation frame. */
    cancelAnimationFrame(handle: number): void;
    /** Updates the timeout. */
    setTimeout(callback: () => void, ms: number): number;
    /** Cancels a one-shot host timer. */
    clearTimeout(handle: number): void;
    /** Updates the interval. */
    setInterval(callback: () => void, ms: number): number;
    /** Cancels a repeating host timer. */
    clearInterval(handle: number): void;
    /** Returns the host's monotonic time in milliseconds. */
    now(): number;
    /** Returns the host wall-clock time as Unix milliseconds. */
    currentDateTime(): number;
    /** Schedules a callback in the host microtask queue. */
    queueMicrotask(callback: () => void): void;
    /** Reports a non-fatal diagnostic through the host warning channel. */
    warn(message: string, ...details: unknown[]): void;
    /** Creates a Web-platform client/runtime identifier. */
    createId(prefix?: string): string;
    /** Registers a host event listener and returns an idempotent disposer. */
    addEventListener(target: unknown, type: string, listener: (event: unknown) => void, options?: PlatformEventListenerOptions): () => void;
    /** Observes host-view size changes and returns an idempotent disposer. */
    observeResize(target: unknown, callback: (size: {
        width: number;
        height: number;
    }) => void): () => void;
    /** Reads an element's document-relative viewport offset. */
    readViewOffset(target: unknown): PlatformViewOffset;
}

/** Browser XML parser backed by the native DOMParser. */
declare class WebXmlDocumentParser extends XmlDocumentParser {
    static readonly symbol: symbol;
    parse(xml: string): Document;
}

/** Browser XPath engine backed by the native XPathEvaluator. */
declare class WebXmlXPathEngine extends XmlXPathEngine {
    static readonly symbol: symbol;
    evaluate(document: unknown, xpath: string, options: XmlXPathOptions): XmlXPathEvaluation;
}

/** Browser fetch adapter. CORS and host security policy remain browser-owned concerns. */
declare class WebFetchServiceClient extends WebServiceClient {
    static readonly symbol: symbol;
    request(url: string, options?: WebServiceRequestOptions): Promise<WebServiceResponse>;
}

/** Web file-save adapter; native elements and object URLs never enter the neutral contract. */
declare class WebFileDownload extends FileDownload {
    #private;
    /** Receives the owning host's timer adapter explicitly. */
    constructor(platform: Platform);
    /** Initiates a native file save and tracks its delayed resource release. */
    download(request: FileDownloadRequest): void;
    /** Cancels pending release callbacks and revokes every retained object URL. */
    destroy(): void;
}

/** Browser dialog adapter for explicit user confirmations. */
declare class WebUserInteractionService extends UserInteractionService {
    #private;
    constructor(documentRef?: Pick<Document, 'body' | 'createElement'>);
    confirm(request: UserConfirmationRequest): Promise<boolean>;
    destroy(): void;
}

/**
 * Browser Canvas2D implementation of the platform-neutral RenderContext.
 *
 * The context keeps device-pixel-ratio and logical view scale separate so
 * render strategies can work in shared world/view coordinates while the canvas
 * writes to the correct raster backing store.
 */
declare class WebCanvasRenderContext extends RenderContext {
    #private;
    /** DI token for resolving the visible canvas render context. */
    static readonly symbol: symbol;
    /** Canvas2D preserves a clip across the sticky and overlay drawing passes. */
    supportsCachedOverlayRedraw(): boolean;
    /**
     * Constructs a Canvas render context from a host canvas.
     * @param renderTarget - HTMLCanvasElement supplied by the host adapter.
     */
    constructor(renderTarget: unknown, readbackOptimized?: boolean, platform?: Platform);
    /**
     * Initializes canvas sizing and marks the canvas with the shared render-context token.
     * @param scale - Device pixel ratio used for backing-store dimensions.
     */
    initialize(scale: number): void;
    /**
     * Resizes the canvas backing store for a logical host viewport.
     * @param width - Host-view width.
     * @param height - Host-view height.
     * @param scale - Raster scale to apply to the backing store.
     */
    resize(width: number, height: number, scale?: number): void;
    /**
     * Updates the logical view scale used by sheet zoom.
     * @param scale - New view scale.
     */
    setViewScale(scale: number): void;
    /** Returns the logical view scale. */
    getViewScale(): number;
    /** Returns the host-view to raster scale, excluding logical sheet zoom. */
    getRasterScale(): number;
    /** @inheritdoc */
    moveTo(x: number, y: number): void;
    /** @inheritdoc */
    lineTo(x: number, y: number): void;
    /** @inheritdoc */
    clip(): void;
    /** @inheritdoc */
    drawImage(image: RenderImageSource, x: number, y: number): void;
    /** @inheritdoc */
    drawImage(image: RenderImageSource, x: number, y: number, width: number, height: number): void;
    /** @inheritdoc */
    drawImage(image: RenderImageSource, x: number, y: number, width: number, height: number, sx: number, sy: number, sWidth: number, sHeight: number): void;
    /**
     * Writes raw pixel data to the backing context.
     * @param imageData - Compact image data shape used by RenderContext.
     * @param x - Raster x-coordinate.
     * @param y - Raster y-coordinate.
     */
    putImageData(imageData: RenderImageData, x: number, y: number): void;
    /**
     * Applies a transform in shared view coordinates.
     *
     * Translation and scale are multiplied by raster and view scale so callers do
     * not need to reason about canvas backing-store pixels.
     */
    setTransform(a: number, b: number, c: number, d: number, e: number, f: number): void;
    /** @inheritdoc */
    translate(x: number, y: number): void;
    /** @inheritdoc */
    resetTransform(): void;
    /** @inheritdoc */
    getRenderTarget(): HTMLCanvasElement;
    /** @inheritdoc */
    setAttribute(name: string, value: string): void;
    /** @inheritdoc */
    getAttribute(name: string): string;
    /** @inheritdoc */
    getRoot(): HTMLCanvasElement;
    /** @inheritdoc */
    save(): void;
    /** @inheritdoc */
    restore(): void;
    /** @inheritdoc */
    setFont(font: string): void;
    /** @inheritdoc */
    fillText(text: string, x: number, y: number, maxWidth?: number, direction?: RenderTextDirection): void;
    /** @inheritdoc */
    measureText(text: string): ReturnType<RenderContext['measureText']>;
    /** @inheritdoc */
    beginPath(): void;
    /** @inheritdoc */
    closePath(): void;
    /** @inheritdoc */
    fill(): void;
    /** @inheritdoc */
    setLineWidth(width: number): void;
    /** @inheritdoc */
    getLineWidth(): number;
    /** @inheritdoc */
    getMaxLineWidth(): number;
    /** @inheritdoc */
    setLineDash(segments: number[]): void;
    /** @inheritdoc */
    stroke(): void;
    /** @inheritdoc */
    rect(x: number, y: number, width: number, height: number): void;
    /** @inheritdoc */
    clearRect(x: number, y: number, width: number, height: number): void;
    /** @inheritdoc */
    strokeRect(x: number, y: number, width: number, height: number): void;
    /** @inheritdoc */
    setStrokeStyle(strokeStyle: RenderPaint): void;
    /** @inheritdoc */
    setFillStyle(fillStyle: RenderPaint): void;
    /** @inheritdoc */
    getImageData(x: number, y: number, width: number, height: number): {
        data: [number, number, number, number][];
        width: number;
        height: number;
    };
    /** Creates a detached render context used by hit rendering. */
    createHitNode(): WebCanvasRenderContext;
    /** Clones the backing canvas dimensions into a detached WebCanvasRenderContext. */
    cloneNode(): WebCanvasRenderContext;
    /** Registers a host pointer event listener on the canvas root. */
    addEventListener(type: string, callBack: (event: EventWithOffset) => void): () => void;
    /** @inheritdoc */
    addClickEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    removeClickEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    addMouseDownEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    removeMouseDownEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    addMouseMoveEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    removeMouseMoveEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    addMouseUpEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    removeMouseUpEventListener(callBack: (event: EventWithOffset) => void): void;
    /** @inheritdoc */
    addResizeListener(callBack: () => void): void;
    /** @inheritdoc */
    removeResizeListener(): void;
}

/**
 * Browser CSS cursor implementation.
 * Maps CursorToken to CSS cursor values (including SVG data URI custom cursors).
 */
declare class WebCursorEngine extends CursorEngine {
    #private;
    /** Allow third parties to extend or override Token → CSS mapping. */
    registerToken(token: string, cssCursor: string): void;
    /** Attaches this adapter to its host surface. */
    mount(target: unknown): void;
    /** Applies a transaction to WebCursorEngine state. */
    apply(token: CursorToken): void;
    /** Applies a temporary host cursor override. */
    override(token: CursorToken | null): void;
    /** Detaches this adapter from its host surface. */
    unmount(): void;
}

/** Browser event registrar with the built-in mouse event surface enabled. */
declare class WebEventRegistrar extends EventRegistrar {
    /** Normalized mouse events supported by the browser registrar. */
    registeredEvents: string[];
}

/**
 * Browser implementation of `KeyboardRouter`.
 *
 * Attaches a `keydown` listener to the injected `EventTarget` in the **capture
 * phase** so that keyboard shortcuts are intercepted before any bubbling-phase
 * handler can act on them, and – critically – regardless of which DOM element
 * holds editor focus at the time. Native host form controls retain their own keys. This means shortcuts like Ctrl+A remain functional
 * even after a canvas click has shifted browser focus away from the hidden
 * `<input>` used for IME composition.
 *
 * The `EventTarget` (typically `document`) is injected via DI using
 * `WebKeyboardRouter.eventTargetSymbol`, keeping this class free of hard-coded
 * browser globals and making it straightforward to test with a stub.
 *
 * The listener is active only between `startListener()` / `stopListener()`.
 */
declare class WebKeyboardRouter extends KeyboardRouter {
    #private;
    /** DI token for the keyboard event source, normally `document`. */
    static readonly eventTargetSymbol: symbol;
    /** Creates a WebKeyboardRouter instance. */
    constructor(eventTarget: EventTarget);
    /** @inheritdoc */
    subscribe(handlers: KeyboardRouterHandlers): () => void;
    /** @inheritdoc */
    startListener(): void;
    /** @inheritdoc */
    stopListener(): void;
}

/** Browser pointer capture adapter that emits render-root view coordinates. */
declare class WebPointerCapture extends PointerCapture {
    #private;
    /** DI token for the host-wide event source, normally `document`. */
    static readonly eventTargetSymbol: symbol;
    /** Creates one editor-local browser pointer capture adapter. */
    constructor(renderContext: RenderContext, platform: Platform, eventTarget: unknown);
    /** @inheritdoc */
    start(handlers: PointerCaptureHandlers): () => void;
    /** @inheritdoc */
    stop(): void;
}

/**
 * Browser implementation of `TextInput`.
 *
 * Manages a hidden `<input>` element that receives IME composition events and
 * regular printable-character input.  All keyboard-shortcut / action-key
 * handling (arrows, Enter, Escape, Backspace, Ctrl+A) has been moved to
 * `WebKeyboardRouter` so that those shortcuts remain functional even when
 * browser focus shifts away from this element (e.g. after a canvas click).
 *
 * The hidden input must still hold focus during active editing so that the OS
 * IME candidate window is anchored to it.  Call `refocus()` whenever a
 * pointer event inside the editor area moves focus elsewhere.
 */
declare class WebTextInput extends TextInput {
    #private;
    /** Handles the input lifecycle event. */
    onTextInput?: (event: TextInputEvent) => void;
    /** Handles the delete lifecycle event. */
    onDelete?: () => void;
    onCut?: () => string | null;
    onPaste?: (text: string) => boolean;
    /** Creates a WebTextInput instance. */
    constructor();
    /** @inheritdoc */
    subscribe(handlers: TextInputHandlers): void;
    /** Installs an independent native clipboard contribution for this input surface. */
    subscribeClipboard(handlers: TextClipboardHandlers): () => void;
    /** @inheritdoc */
    startListener(): void;
    /** @inheritdoc */
    stopListener(): void;
    /** Restore focus to the hidden input (e.g. after a canvas click moves focus away). */
    refocus(): void;
    /**
     * Move the hidden input to the cursor's screen position so that the OS
     * IME candidate window is anchored near the cell being edited.
     */
    setPosition(x: number, y: number): void;
}

/** Native text settings and operations required by the Web adapter. */
interface WebTextShaperContext {
    font: string;
    direction: CanvasDirection;
    fontKerning?: CanvasFontKerning;
    save(): void;
    restore(): void;
    measureText(text: string): TextMetrics;
}

/**
 * Browser-native TextShaper backed by Canvas2D.
 *
 * Canvas2D preserves the browser's native shaping for complete text runs but
 * does not expose glyph ids or glyph ranges. Results therefore contain
 * grapheme clusters and caret measurements while leaving `glyphs` empty.
 * Call `clearCache()` after an asynchronously loaded font becomes available.
 */
declare class WebTextShaper extends TextShaper {
    #private;
    /** Creates a Web text shaper over a host-owned Canvas2D context. */
    constructor(context: WebTextShaperContext);
    /** Shapes one text run without retaining mutations on the host context. */
    protected shapeText(input: NormalizedTextShapeInput): TextShapeResult;
}

/** Adapts a Web scroll surface to logical editor viewport coordinates. */
declare class WebScroller extends Scroller {
    #private;
    /** DI token for resolving WebScroller. */
    static readonly symbol: symbol;
    /** Creates a WebScroller instance. */
    constructor(target: unknown, platform: Platform);
    /** The host element that owns the scroll surface. */
    get root(): HTMLElement;
    /**
     * Enables or tunes the Safari-style overscroll effect.
     * Logical editor coordinates remain clamped; only the visible surface moves.
     */
    configureRubberBand(config: Partial<RubberBandConfig>): void;
    /** Enables or tunes Safari-style dominant-axis locking for wheel and touch gestures. */
    configureAxisLock(config: Partial<ScrollAxisLockConfig>): void;
    /** Returns the publisher. */
    getPublisher(): (scrollStateInstance: ScrollManager, updateState: (newState: ScrollManagerState) => void) => () => void;
}

/**
 * Browser WebSocket implementation of CollabTransport.
 *
 * The authority validates and orders submitted operation batches while this
 * adapter owns only WebSocket lifecycle and JSON framing.
 */
declare class WebSocketTransport extends CollabTransport {
    #private;
    /** Opens the collaboration transport and begins receiving messages. */
    connect(options: CollaborationTransportConnectOptions): Promise<void>;
    /** Closes the collaboration transport and releases its listeners. */
    disconnect(): void;
    /** Sends one encoded collaboration message through the transport. */
    send(message: CollaborationClientMessage): void;
    /** Subscribes to parsed server messages. */
    subscribe(handler: (message: CollaborationServerMessage) => void): () => void;
}

/** Creates a browser shaper for an editor's render context. */
declare function createWebTextShaper(context: RenderContext): WebTextShaper;

/** Immutable status published whenever one editor's history availability changes. */
type SheetHistoryStatus = HistoryStatus;
/** Editor-local DI contract used by plugins that render history controls. */
declare abstract class SheetHistoryStatusProvider {
    /** DI token for resolving the active editor's history status provider. */
    static readonly symbol: unique symbol;
    /** Returns the current editor-local history availability. */
    abstract getStatus(): SheetHistoryStatus;
    /** Observes future history availability changes and returns an idempotent disposer. */
    abstract subscribe(listener: (status: SheetHistoryStatus) => void): () => void;
}

type ConditionalRuleBounds = {
    top: number;
    left: number;
    bottom: number;
    right: number;
};
type ConditionalRuleListRow = {
    priority: number;
    node: HTMLElement;
};

/** Browser DOM toolbar implementation for the sheet editor. */
declare class SearWebToolbar extends SearToolbar {
    #private;
    protected readonly platform: Platform;
    protected readonly commands?: SheetCommandBus | undefined;
    protected readonly queries?: SheetQueryRegistry | undefined;
    protected readonly observations?: ObservationRegistry | undefined;
    protected readonly fileDownload?: FileDownload | undefined;
    protected readonly sheetTextInput?: TextInput | undefined;
    /** DI token for resolving the web toolbar adapter. */
    static readonly symbol: unique symbol;
    /** Constructs the toolbar adapter for one sheet editor. */
    constructor(searCore: SearCoreSheet, platform: Platform, embeddedEditor: SheetEmbeddedEditor, clipboard: SheetClipboard, userInteraction: UserInteractionService, commands?: SheetCommandBus | undefined, history?: SheetHistoryStatusProvider, queries?: SheetQueryRegistry | undefined, observations?: ObservationRegistry | undefined, fileDownload?: FileDownload | undefined, sheetTextInput?: TextInput | undefined, formulaResults?: IFormulaResultProvider, keyboardRouter?: KeyboardRouter);
    /** Mounts the toolbar into a host DOM element. */
    mount(target: unknown): void;
    /** Removes DOM nodes and subscriptions owned by the toolbar. */
    destroy(): void;
    protected closeFindReplaceDialog(): void;
    protected clearConditionalRules(range?: SheetRangeInput): void;
    protected getAdditionalConditionalRules(_scope: 'selection' | 'sheet', _bounds: ConditionalRuleBounds | null, _render: () => void): ConditionalRuleListRow[];
}

type NameBoxRange = {
    anchor: [number, number];
    focus: [number, number];
};
/** Optional host capability for navigation to a named worksheet. */
declare const WebNameBoxNavigationSymbol: unique symbol;
interface WebNameBoxNavigation {
    findSheet(name: string): {
        readonly shape: readonly number[];
        select(range: NameBoxRange): void;
    } | undefined;
}
/** Web formula input surface backed by the Sheet editor's own edit session. */
declare class WebFormulaBar extends SearFormulaBar {
    #private;
    static readonly symbol: unique symbol;
    constructor(platform: Platform, commands: SheetCommandBus, queries: SheetQueryRegistry, observations: ObservationRegistry, core: SearCoreSheet, sheetTextInput: TextInput, richResults?: IFormulaRichResultProvider, nameBoxNavigation?: WebNameBoxNavigation);
    mount(target: unknown): void;
    destroy(): void;
}

/** Browser Clipboard API adapter; DOM events never cross this boundary. */
declare class WebSheetClipboard extends SheetClipboard {
    #private;
    read(): Promise<SheetClipboardPayload | null>;
    write(payload: SheetClipboardPayload): Promise<void>;
}

/** Web implementations supplied by a Sheet host at its composition root. */
declare const WebSheetAdapterDefaults: {
    readonly fileDownload: typeof WebFileDownload;
    readonly createTextShaper: typeof createWebTextShaper;
    readonly clipboard: typeof WebSheetClipboard;
    readonly userInteraction: typeof WebUserInteractionService;
    readonly xmlDocumentParser: typeof WebXmlDocumentParser;
    readonly xmlXPathEngine: typeof WebXmlXPathEngine;
    readonly webServiceClient: typeof WebFetchServiceClient;
};

/** Sheet state with optional optional document modules. */
type RuntimeSheetDocumentState = SheetDocumentState & {
    readonly charts?: SheetChartRecords;
    readonly pivotTables?: PivotTableRecords;
    readonly cellDataVisuals?: CellDataVisualMatrix;
};

/** Adds optional codecs to the ordinary Sheet document-state export registry. */
declare function createRuntimeSheetDocumentStateExportRegistry(): DocumentStateCodecRegistry<RuntimeSheetDocumentState>;
/** Serializes all base and optional Sheet document modules. */
declare function serializeRuntimeSheetDocumentState(state: RuntimeSheetDocumentState): SearSheetDocumentFile;
/** Restores all base and optional Sheet document modules. */
declare function deserializeRuntimeSheetDocumentState(file: Parameters<typeof deserializeSheetDocumentState>[0]): RuntimeSheetDocumentState;

/** Renderer-independent chart scene used by native render contexts and image export. */
type ChartPrimitive = {
    readonly kind: 'path';
    readonly points: readonly (readonly [number, number])[];
    readonly closed: boolean;
    readonly fill: string | null;
    readonly stroke: string | null;
    /** Stroke width in logical document units. */
    readonly width: number;
} | {
    readonly kind: 'text';
    readonly text: string;
    /** Horizontal position in logical document coordinates. */
    readonly x: number;
    /** Vertical position in logical document coordinates. */
    readonly y: number;
    /** Resolved text fill color. */
    readonly color: string;
    readonly align: 'left' | 'center' | 'right';
    readonly size: number;
};

/** Host-neutral drawing request for one retained chart node. */
interface SheetChartRenderInput {
    readonly context: RenderContext;
    readonly chart: SheetChartDefinition;
    /** Current values and categories, available to alternate chart engines. */
    readonly data: SheetChartData;
    readonly primitives: readonly ChartPrimitive[];
    readonly frame: SheetChartFrame;
    readonly selected: boolean;
    readonly clip?: ClipRegion | undefined;
}

/** Editor-local, replaceable adapter for drawing chart scenes. */
declare abstract class SheetChartRenderer {
    static readonly symbol: unique symbol;
    /** Draws one chart through host-neutral contracts. */
    abstract draw(input: SheetChartRenderInput): void;
}

type RuntimeSheetEditorConfiguration = Omit<SheetEditorConfiguration, 'sheetState'> & {
    readonly sheetState: RuntimeSheetDocumentState;
    readonly chartRenderer?: new (...args: never[]) => SheetChartRenderer;
};

/** Visual Sheet configuration supplied by Workbook browser and desktop hosts. */
interface WorkbookSheetEditorFactoryInput {
    readonly sheetId: WorkbookSheetId;
    readonly configuration: SheetEditorConfiguration;
}
/** Creates the selected visual Sheet facade. */
type WorkbookSheetEditorFactory = (input: WorkbookSheetEditorFactoryInput) => SheetEditor;
/** Visual Workbook composition layered on the neutral Workbook runtime. */
interface WorkbookEditorConfiguration extends Omit<WorkbookRuntimeConfiguration, 'adapters' | 'sheetClientFactory'> {
    readonly adapters: SheetEditorAdapters;
    readonly viewport?: {
        readonly width: number;
        readonly height: number;
    };
    readonly sheetViews?: SheetEditorConfiguration['viewExtensions'];
    readonly sheetEditorFactory?: WorkbookSheetEditorFactory;
}

type RuntimeWorkbookEditorConfiguration = Omit<WorkbookEditorConfiguration, 'documentState'> & Pick<RuntimeSheetEditorConfiguration, 'chartRenderer'> & {
    readonly documentState: WorkbookDocumentState<RuntimeSheetDocumentState>;
};
/** Mounts each Workbook Sheet through the runtime Sheet factory. */
declare function createRuntimeWorkbookEditor(options: RuntimeWorkbookEditorConfiguration): WorkbookEditor;

export { ActivateWorkbookSheetCommand, AddWorkbookSheetCommand, BrowserPlatform, ClearRangeContentsCommand, ExportWorkbookStateCommand, GetFormulaCellStatusCommand, GetSelection, IsCellEditingQuery, MergeCellsCommand, PasteRangeCommand, ReadSheetCellDataQuery, ReadSheetCellStyleQuery, ResizeSheetColumnsCommand, ResizeSheetRowsCommand, SHEET_CLIPBOARD_PAYLOAD_VERSION, Scroller, SearWebToolbar, SelectRangeCommand, SetRangeCellFillCommand, SetSheetLocaleCommand, SheetFormulaBarObservation, SheetI18nPlugin, SheetViewCapability, UnmergeCellsCommand, WebCanvasRenderContext, WebCursorEngine, WebEventRegistrar, WebFormulaBar, WebKeyboardRouter, WebNameBoxNavigationSymbol, WebPointerCapture, WebScroller, WebSheetAdapterDefaults, WebSocketTransport, WebTextInput, WorkbookActiveSheetEditorObservation, WorkbookChangesObservation, WorkbookFormulaPlugin, WorkbookSheetListObservation, createEmptySheetDocumentState, createRuntimeSheetDocumentStateExportRegistry as createSheetDocumentStateExportRegistry, createWorkbookDocumentState, createRuntimeWorkbookEditor as createWorkbookEditor, deserializeRuntimeSheetDocumentState as deserializeSheetDocumentState, deserializeWorkbookDocumentState, exportExcelWorkbook, importExcelWorkbook, serializeRuntimeSheetDocumentState as serializeSheetDocumentState, serializeWorkbookDocumentState, waitForFormulaIdle };
export type { CellMatrixElement, CommandExecutionResult, SheetClipboardStructuredPayload, SheetCommandResult, SheetEditor, SheetEditorAdapters, SheetRangeBounds, WorkbookChangesEvent, WorkbookDocumentState, WorkbookEditor, WorkbookSheetDescriptor };
