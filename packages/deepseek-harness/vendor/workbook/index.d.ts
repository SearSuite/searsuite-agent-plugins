interface OwnerKey {
	/** String label for the owner. Registries may use the key object's identity. */
	readonly key: string;
}
declare const CommandExecutionPhase: {
	readonly Started: "started";
	readonly Completed: "completed";
	readonly Failed: "failed";
};
type CommandExecutionPhase = (typeof CommandExecutionPhase)[keyof typeof CommandExecutionPhase];
declare const commandDefinitionTypes: unique symbol;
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
interface CommandExecutionEvent {
	/** Stable id of the command being executed. */
	readonly id: string;
	/** Phase represented by the event. */
	readonly phase: CommandExecutionPhase;
	/** Original thrown value when command execution fails. */
	readonly error?: unknown;
}
interface CSRMatrixData<T> {
	/** Values stored by the sparse matrix. */
	data: T[];
	/** Offsets to the start of each matrix row in the stored value array. */
	indices: number[];
	/** Column coordinates of the stored values. */
	indptr: number[];
}
interface HistoryStatus {
	/** Whether an undo action is available. */
	readonly canUndo: boolean;
	/** Whether a redo action is available. */
	readonly canRedo: boolean;
}
type SearErrorDetails = Readonly<Record<string, unknown>>;
declare abstract class SearToolbar {
	/** DI token for resolving SearToolbar. */
	static readonly symbol: symbol;
	/** Attaches this adapter to its host surface. */
	abstract mount(target: unknown): void;
	/** Releases resources owned by SearToolbar. */
	abstract destroy(): void;
}
type Listener = () => void;
interface StateOperation {
	/** Path locating the operation target inside the state object. */
	p: (string | number)[];
}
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
interface StateKernelCommit<Owner, Transaction, Effect = never> {
	/** Monotonically increasing revision of successfully published state. */
	readonly revision: number;
	readonly changes: ReadonlyMap<Owner, readonly Transaction[]>;
	readonly effect: Effect | undefined;
}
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
type StateOwnerKey = OwnerKey;
type DataEngineViewFieldSelector<StateType = unknown> = {
	/** Reads a field from the current plugin-owned state. */
	select(state: StateType): unknown;
}["select"];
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
interface DataEngineRegistrationOptions<StateType = unknown> {
	/** Field selectors contributed by the registered state to named data views. */
	readonly dataView?: ReadonlyArray<DataEngineViewFieldRegistration<StateType>>;
}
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
declare class PluginKey implements OwnerKey {
	/** Unique plugin key string. */
	readonly key: string;
	/**
	 * Constructs a key using the provided base name.
	 * @param key - Human-readable plugin key prefix.
	 */
	constructor(key?: string);
}
type OTOperationPath = (string | number)[];
interface OTOperation {
	/** Path locating the operation target inside the snapshot. */
	p: OTOperationPath;
}
declare enum OTTransformPriority {
	LEFT = "left",
	RIGHT = "right"
}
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
type MatrixOTOperationPath = number[];
interface DeleteColOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.ColDelete]: (T | null)[];
}
interface DeleteRowOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.RowDelete]: (T | null)[];
}
interface InsertColOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.ColInsert]: (T | null)[];
}
interface InsertRowOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.RowInsert]: (T | null)[];
}
interface MoveColOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.ColMove]: MatrixOTOperationPath;
}
interface MoveRowOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.RowMove]: MatrixOTOperationPath;
}
interface ResizeColOTOperation extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.ResizeCol]: {
		value: number | null;
		prev: number | null;
	};
}
interface ResizeRowOTOperation extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.ResizeRow]: {
		value: number | null;
		prev: number | null;
	};
}
declare const MatrixCellUpdateIntent: {
	readonly Relocation: "relocation";
};
type MatrixCellUpdateIntent = (typeof MatrixCellUpdateIntent)[keyof typeof MatrixCellUpdateIntent];
interface UpdateCellOTOperation<T> extends OTOperation {
	p: MatrixOTOperationPath;
	[MatrixOTActionName.UpdateCell]: {
		value: T | null;
		prev: T | null;
		intent?: MatrixCellUpdateIntent;
	};
}
type MatrixOTOperation<T> = InsertRowOTOperation<T> | DeleteRowOTOperation<T> | UpdateCellOTOperation<T> | MoveRowOTOperation<T> | InsertColOTOperation<T> | DeleteColOTOperation<T> | MoveColOTOperation<T> | ResizeRowOTOperation | ResizeColOTOperation;
type Point = [
	number,
	number
];
declare class Rect {
	#private;
	/**
	 * Returns the shared empty rectangle sentinel.
	 */
	static get Empty(): [
		Point,
		Point
	];
	/**
	 * Creates a rectangle from two corner points.
	 *
	 * @param rect The rectangle bounds as `[[startRow, startCol], [endRow, endCol]]`.
	 */
	constructor(rect?: [
		Point,
		Point
	]);
	/**
	 * Returns the current rectangle representation.
	 */
	get shape(): [
		Point,
		Point
	];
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
	update(rect: [
		Point,
		Point
	]): Rect;
	/**
	 * Serializes the rectangle to a plain object.
	 */
	toJSON(): {
		rect: [
			Point,
			Point
		];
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
interface PositionRectProps {
	x: number;
	y: number;
	width: number;
	height: number;
}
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
	getPosition(): [
		number,
		number
	];
	/**
	 * Returns the rectangle size as `[width, height]`.
	 */
	getSize(): [
		number,
		number
	];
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
	getBounds(): [
		number,
		number,
		number,
		number
	];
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
declare enum RectOTActionName {
	UpdateRect = "ur"
}
interface UpdateRectOTOperation extends OTOperation {
	/** Target rectangle path or matrix coordinate path. */
	p: MatrixOTOperationPath;
	/** New rectangle range as [startPoint, endPoint]. */
	[RectOTActionName.UpdateRect]: [
		Point,
		Point
	];
}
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
interface TextSchema extends NodeSchema {
	text: string;
}
type Schema = NodeSchema | TextSchema;
declare enum RichDocOTActionName {
	NodeInsert = "ni",
	NodeDelete = "nd",
	NodeMove = "nm",
	StringInsert = "si",
	StringDelete = "sd",
	UpdateAttrs = "ua"
}
type RichDocOTOperationPath = OTOperationPath;
interface InsertNodeOTOperation extends OTOperation {
	/** Target insertion path. */
	p: RichDocOTOperationPath;
	/** Node payload inserted at the target path. */
	[RichDocOTActionName.NodeInsert]: NodeSchema;
}
interface DeleteNodeOTOperation extends OTOperation {
	/** Target node path. */
	p: RichDocOTOperationPath;
	/** Deleted node payload. */
	[RichDocOTActionName.NodeDelete]: NodeSchema;
}
interface ReplaceNodeOTOperation extends OTOperation {
	/** Target node path. */
	p: RichDocOTOperationPath;
	/** Node payload removed from the target path. */
	[RichDocOTActionName.NodeDelete]: NodeSchema;
	/** Node payload inserted at the target path. */
	[RichDocOTActionName.NodeInsert]: NodeSchema;
}
interface MoveNodeOTOperation extends OTOperation {
	/** Source node path. */
	p: RichDocOTOperationPath;
	/** Destination sibling index. */
	[RichDocOTActionName.NodeMove]: [
		number
	];
}
interface InsertStringOTOperation extends OTOperation {
	/** Path ending in the string offset. */
	p: RichDocOTOperationPath;
	/** String inserted at the offset. */
	[RichDocOTActionName.StringInsert]: string;
}
interface DeleteStringOTOperation extends OTOperation {
	/** Path ending in the string offset. */
	p: RichDocOTOperationPath;
	/** Deleted string payload. */
	[RichDocOTActionName.StringDelete]: string;
}
interface UpdateAttrsOTOperation extends OTOperation {
	/** Path ending in the attribute key. */
	p: RichDocOTOperationPath;
	/** New attribute value and previous attribute value. */
	[RichDocOTActionName.UpdateAttrs]: {
		value: unknown;
		prev: unknown;
	};
}
type RichDocOTOperation = InsertNodeOTOperation | DeleteNodeOTOperation | ReplaceNodeOTOperation | MoveNodeOTOperation | InsertStringOTOperation | DeleteStringOTOperation | UpdateAttrsOTOperation;
type OTEncodedValue = null | boolean | number | string | readonly OTEncodedValue[] | {
	readonly [key: string]: OTEncodedValue;
};
interface TransactionOTDefinition<OperationType extends OTOperation = OTOperation> {
	readonly id: string;
	readonly version: number;
	isOperation(operation: OTOperation): operation is OperationType;
	encode(operations: readonly OperationType[]): OTEncodedValue;
	decode(payload: unknown): OperationType[];
	invert?(operations: readonly OperationType[]): OperationType[];
}
interface OTTransformPair<Left extends OTOperation = OTOperation, Right extends OTOperation = OTOperation> {
	readonly left: Left[];
	readonly right: Right[];
}
interface OTTransformRelation<Left extends OTOperation = OTOperation, Right extends OTOperation = OTOperation> {
	readonly left: TransactionOTDefinition<Left>;
	readonly right: TransactionOTDefinition<Right>;
	transformPair(left: readonly Left[], right: readonly Right[], priority: OTTransformPriority): OTTransformPair<Left, Right>;
}
type Operation = MatrixOTOperation<unknown> | UpdateRectOTOperation | RichDocOTOperation;
declare const transactionFactoryToken: unique symbol;
type TransactionPluginKey = OwnerKey;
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
declare const SessionStateRestorePhase: {
	readonly BeforeInitialize: "beforeInitialize";
	readonly AfterInitialize: "afterInitialize";
};
type SessionStateRestorePhase = (typeof SessionStateRestorePhase)[keyof typeof SessionStateRestorePhase];
interface SessionStateDefinition<State> {
	/** Stable, globally unique id used in the in-memory session snapshot. */
	readonly id: string;
	/** Compile-time state carrier; never populated at runtime. */
	readonly stateType?: State;
}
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
type SessionStateSnapshot = Readonly<Record<string, unknown>>;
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
interface PluginSpec<T> {
	/** Stable key under which the plugin registers state and configuration. */
	key: PluginKey;
	/** Initial state owned by the plugin. */
	state: T;
}
type PluginDataViewFieldSelector<PluginStateType = unknown> = {
	/** Reads a data view field from the current plugin-owned state. */
	select(state: PluginStateType): unknown;
}["select"];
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
interface PluginDataEngineRegistrationOptions<PluginStateType = unknown> {
	/** When false, the manager owns the plugin without registering its state in DataEngine. */
	readonly enabled?: boolean;
	/** Field selectors contributed by this state to named read-only data views. */
	readonly dataView?: ReadonlyArray<PluginDataViewFieldRegistration<PluginStateType>>;
}
interface PluginStateRegistration<PluginStateType = unknown> {
	/** Plugin key that owns the registered state. */
	readonly key: PluginKey;
	/** State value to register for that plugin key. */
	readonly state: PluginStateType;
	/** DataEngine exposure metadata for this state registration. */
	readonly dataEngine?: PluginDataEngineRegistrationOptions<PluginStateType>;
}
interface PluginTransactionHistoryAdapter {
	/** Creates the transaction that reverses the supplied committed transaction. */
	invert(transaction: Transaction): Transaction | null;
	/** Rebases a retained transaction over a transaction that committed later. */
	transform(transaction: Transaction, other: Transaction): Transaction | null;
}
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
interface PluginDocumentStateCodec<TDocumentState extends object = object> {
	readonly key: string;
	serialize(state: TDocumentState): unknown | undefined;
	deserialize(payload: unknown, path: string): Partial<TDocumentState>;
}
interface PluginDocumentStateContribution<TOwnerState = unknown, TDocumentState extends object = object> {
	readonly key: string;
	capture(ownerState: TOwnerState): Partial<TDocumentState> | undefined;
	readonly codec: PluginDocumentStateCodec<TDocumentState>;
}
interface PluginConfigRegistration<ConfigType extends object = Record<string, unknown>> {
	/** Plugin key that owns this configuration unit. */
	readonly key: PluginKey;
	/** Plain configuration values consumed and wrapped by ConfigEngine. */
	readonly config: ConfigType;
}
declare abstract class Plugin$1<PluginStateType> extends StatePlugin<PluginStateType, Transaction> {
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
interface PluginCommandExtension<CommandBus> {
	/** Registers every stable command id owned by this plugin. */
	registerCommands?(commands: CommandBus): void;
}
interface PluginQueryExtension<QueryRegistry> {
	registerQueries?(queries: QueryRegistry): void;
}
interface PluginObservationExtension<ObservationRegistry> {
	/** Registers every typed state and event observation source owned by this plugin. */
	registerObservations?(observations: ObservationRegistry): void;
}
interface PluginSessionStateExtension<SessionStateRegistry> {
	/** Registers every local session value owned by this plugin. */
	registerSessionState?(registry: SessionStateRegistry): void;
}
interface PluginRuntimeCapabilityExtension<RuntimeCapabilityRegistry> {
	/** Registers every runtime capability owned by this plugin. */
	registerCapabilities?(registry: RuntimeCapabilityRegistry): void;
}
type PluginExtension<CommandBus, ObservationRegistry = never, SessionStateRegistry = never, RuntimeCapabilityRegistry = never, QueryRegistry = never> = PluginCommandExtension<CommandBus> & ([
	QueryRegistry
] extends [
	never
] ? object : PluginQueryExtension<QueryRegistry>) & ([
	ObservationRegistry
] extends [
	never
] ? object : PluginObservationExtension<ObservationRegistry>) & ([
	SessionStateRegistry
] extends [
	never
] ? object : PluginSessionStateExtension<SessionStateRegistry>) & ([
	RuntimeCapabilityRegistry
] extends [
	never
] ? object : PluginRuntimeCapabilityExtension<RuntimeCapabilityRegistry>);
type PlatformFrameRequestCallback = (time: number) => void;
interface PlatformEventListenerOptions {
	/** Receives propagated events before target handlers can consume them. */
	readonly capture?: boolean;
}
interface PlatformViewOffset {
	readonly x: number;
	readonly y: number;
}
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
declare abstract class XmlDocumentParser {
	static readonly symbol: symbol;
	abstract parse(xml: string): unknown;
}
interface XmlXPathEvaluation {
	readonly values: readonly string[];
}
interface XmlXPathOptions {
	readonly namespaces?: Readonly<Record<string, string>>;
}
declare abstract class XmlXPathEngine {
	static readonly symbol: symbol;
	abstract evaluate(document: unknown, xpath: string, options: XmlXPathOptions): XmlXPathEvaluation;
}
interface WebServiceResponse {
	readonly status: number;
	readonly ok: boolean;
	readonly text: string;
}
interface WebServiceCancellation {
	readonly cancelled: boolean;
	subscribe(listener: () => void): () => void;
}
interface WebServiceRequestOptions {
	readonly headers?: Readonly<Record<string, string>>;
	readonly cancellation?: WebServiceCancellation;
}
declare abstract class WebServiceClient {
	/** DI token for resolving the editor-local web-service adapter. */
	static readonly symbol: symbol;
	/** Performs one request; callers own caching, cancellation, and invalidation. */
	abstract request(url: string, options?: WebServiceRequestOptions): Promise<WebServiceResponse>;
}
declare class XmlXPathEvaluator {
	#private;
	/** DI token for resolving the editor-local XML/XPath adapter. */
	static readonly symbol: symbol;
	constructor(parser: XmlDocumentParser, engine: XmlXPathEngine);
	/** Evaluates an XPath expression against one XML document. */
	evaluate(xml: string, xpath: string, options?: XmlXPathOptions): XmlXPathEvaluation;
}
interface FileDownloadRequest {
	/** Suggested file name. */ readonly name: string;
	/** File media type. */ readonly mediaType: string;
	/** Text or binary file contents. */ readonly data: string | Uint8Array;
}
declare abstract class FileDownload {
	/** Token for host composition roots that register the capability through DI. */
	static readonly symbol: unique symbol;
	/** Initiates one host file save. */ abstract download(request: FileDownloadRequest): void;
	/** Releases pending host resources, idempotently. */ abstract destroy(): void;
}
interface RegisteredPluginDocumentStateContribution {
	readonly plugin: Plugin$1<unknown>;
	readonly contribution: PluginDocumentStateContribution<unknown>;
}
declare class PluginManager {
	#private;
	/** DI token for resolving the runtime plugin manager. */
	static readonly symbol: symbol;
	/** Creates a PluginManager bound to the host diagnostics channel when available. */
	constructor(platform?: Platform);
	/** Gives the owning runtime exclusive registry write access after assembly. */
	enforceWriteBoundary(token: object): void;
	/** Returns all registered plugins in insertion order. */
	getAllPlugins(): Plugin$1<any>[];
	/** Removes all registered plugins during host teardown. */
	clearPlugins(token?: object): void;
	/** Registers a plugin under its key and rejects duplicate ownership. */
	registerPlugin<T>(plugin: Plugin$1<T>, token?: object): void;
	/** Unregisters a plugin and clears the manager-owned state reference. */
	unregisterPlugin(pluginOrKey: Plugin$1<any> | PluginKey | string, token?: object): void;
	/** Returns the state owned by a registered plugin key, if present. */
	getPluginState<T>(key: PluginKey): T | undefined;
	/** Returns the history adapter contributed by a transaction's state owner. */
	getTransactionHistoryAdapter(transaction: Transaction): PluginTransactionHistoryAdapter | undefined;
	/** Returns the shared transaction OT contribution for one local transaction owner. */
	getTransactionOTContribution(transaction: Transaction): PluginTransactionOTContribution<OTOperation> | undefined;
	/** Lists collaborative transaction owners registered in this runtime. */
	getCollaborativeTransactionPlugins(): readonly Plugin$1<any>[];
	/** Lists document-state export contributions registered by plugin state owners. */
	getDocumentStateContributions(): readonly RegisteredPluginDocumentStateContribution[];
	/** Resolves a stable collaboration owner to its editor-local plugin instance. */
	getCollaborativeTransactionPlugin(ownerId: string): Plugin$1<any> | undefined;
	/** Inverts a transaction through its owner's registered OT definition. */
	invertTransaction(transaction: Transaction): Transaction | null;
	/** Rebases a retained transaction over another committed transaction through the shared registry. */
	transformTransaction(transaction: Transaction, other: Transaction): Transaction | null;
	/** Visits state owners in registration order. */
	forEach(callbackfn: (plugin: Plugin$1<any>) => void): void;
}
interface RuntimeCapability<T> {
	readonly id: string;
	readonly symbol: symbol;
	/** Phantom member preserving the capability value type. */
	readonly type?: T;
}
interface RuntimeCapabilityReader {
	get<T>(capability: RuntimeCapability<T>): T | undefined;
	require<T>(capability: RuntimeCapability<T>): T;
	has(capability: RuntimeCapability<unknown>): boolean;
	getRegisteredCapabilityIds(): readonly string[];
}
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
declare abstract class SearFormulaBar {
	static readonly symbol: symbol;
	abstract mount(target: unknown): void;
	abstract destroy(): void;
}
interface SheetMoveRange {
	readonly start: readonly [
		number,
		number
	];
	readonly end: readonly [
		number,
		number
	];
}
interface SheetRangeMoveContext {
	readonly source: SheetMoveRange;
	readonly destination: SheetMoveRange;
}
interface SheetRangeMovePlan {
	readonly target: PluginKey;
	readonly operations: readonly Operation[];
}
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
declare const SheetRangeMoveStatus: {
	readonly Allowed: "allowed";
	readonly RequiresConfirmation: "requiresConfirmation";
	readonly Blocked: "blocked";
};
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
interface SheetStructureMoveContext {
	readonly target: PluginKey;
	readonly operations: readonly Operation[];
}
interface SheetStructureMoveContribution {
	readonly id: string;
	validate?(context: SheetStructureMoveContext): void;
	transformOperations?(context: SheetStructureMoveContext): readonly Operation[];
}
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
declare class SheetFormatTransferRegistry {
	#private;
	static readonly symbol: unique symbol;
	register(owner: SheetFormatTransferContribution): () => void;
	capture(source: SheetFormatRange): SheetFormatTransferSnapshot;
	singleCellFillStep(row: number, column: number): number | null;
	usedExtent(lastRow: number, lastColumn: number): readonly [
		number,
		number
	] | null;
	capturePortable(source: SheetFormatRange): readonly SheetPortableFormatTransfer[];
	planPortable(captured: readonly SheetPortableFormatTransfer[], destination: SheetFormatRange): readonly SheetFormatTransferPlan[];
	/** Plans all format owners against the same unchanged pre-clear state. */
	clear(range: SheetFormatRange): readonly SheetFormatTransferPlan[];
	destroy(): void;
}
type SheetFormatRange = SheetMoveRange;
interface SheetFormatTransferPlan {
	readonly target: PluginKey;
	readonly operations: readonly Operation[];
}
interface SheetPortableFormatTransfer {
	readonly id: string;
	readonly portable: unknown;
}
interface SheetFormatTransferSnapshot {
	/** Captured owner data that can be planned against another Sheet instance. */
	readonly portable?: unknown;
	plan(destination: SheetFormatRange, targetRegistry?: SheetFormatTransferRegistry): readonly SheetFormatTransferPlan[];
}
interface SheetFormatTransferContribution {
	readonly id: string;
	capture?(source: SheetFormatRange): SheetFormatTransferSnapshot;
	/** Optional numeric step for filling one cell whose format gives it sequence meaning. */
	singleCellFillStep?(row: number, column: number): number | null;
	/** Farthest explicitly formatted row and column within sheet bounds. */
	usedExtent?(lastRow: number, lastColumn: number): readonly [
		number,
		number
	] | null;
	/** Plans a captured source pattern using this owner's current target state. */
	planCaptured?(portable: unknown, destination: SheetFormatRange): readonly SheetFormatTransferPlan[];
	/** Plans removal of this owner's explicit formats without changing cell content. */
	clear?(range: SheetFormatRange): readonly SheetFormatTransferPlan[];
}
declare class SheetClipboardTransferRegistry {
	#private;
	static readonly symbol: unique symbol;
	register(owner: SheetClipboardTransferContribution): () => void;
	capturePortable(source: SheetMoveRange): readonly SheetPortableClipboardTransfer[];
	planPortable(requests: readonly SheetClipboardTransferRequest[]): readonly SheetClipboardTransferPlan[];
	clear(range: SheetMoveRange): readonly SheetClipboardTransferPlan[];
	destroy(): void;
}
interface SheetPortableClipboardTransfer {
	readonly id: string;
	readonly portable: unknown;
}
interface SheetClipboardTransferPlan {
	readonly target: PluginKey;
	readonly operations: readonly Operation[];
}
interface SheetClipboardCapturedInstance {
	readonly portable: unknown;
	readonly destination: SheetMoveRange;
}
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
interface SheetInteractionReducer {
	readonly type: string;
	reduce(state: Readonly<SheetInteractionState>, signal: SheetInteractionSignal): SheetInteractionState;
}
declare class SheetInteractionReducerRegistry {
	#private;
	/** DI token for resolving SheetInteractionReducerRegistry. */
	static readonly symbol: unique symbol;
	/** Registers the value. */
	register(reducer: SheetInteractionReducer): () => void;
	/** Returns the value. */
	get(type: string): SheetInteractionReducer | undefined;
}
interface SheetInteractionSignal {
	type: string;
	[key: string]: unknown;
}
interface SheetEditSession {
	target: readonly [
		number,
		number
	];
	editor: string;
}
interface SheetInteractionState {
	selection: {
		anchor: readonly [
			number,
			number
		];
		focus: readonly [
			number,
			number
		];
		source: string;
	} | null;
	/** Increments for every explicit selection transition. */
	selectionRevision: number;
	/** The selection revision consumed when the current/last edit session began. */
	suppressedSelectionRevision: number | null;
	editSession: SheetEditSession | null;
}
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
interface PipelineStepExecutionContext {
	executeTransaction(step: PipelineStep): void;
	invalidateProjection(step: PipelineStep): void;
	applyInteraction(step: PipelineStep): void;
	runLocalAction(step: PipelineStep): void;
	prepareLocalAction?(step: PipelineStep): void;
	schedulePostCommit(step: PipelineStep): void;
}
interface PipelineStepExecutor {
	readonly kind: string;
	execute(context: PipelineStepExecutionContext, step: PipelineStep): void;
}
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
export interface CommandExecutionResult<Success extends boolean | undefined = true> {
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
interface SheetCommandContext {
	/** Applies the command-produced pipeline through the owning kernel transaction boundary. */
	executePipeline(pipeline: Pipeline): void;
	/** Applies a local UI/runtime effect after pipeline execution. */
	applyEffect(effect: SheetCommandEffect): void;
}
interface SheetCommand<Result extends SheetCommandResult = SheetCommandResult> {
	/** Stable, domain-owned command identifier for observability and automation. */
	readonly id: string;
	/** Runs command logic and returns a pipeline-backed result. */
	execute(context: SheetCommandContext): Result;
}
type SheetCommandEffect = {
	/** Scrolls the active selection into view. */
	readonly kind: "ensure-selection-visible";
	/** Anchor cell coordinate of the selection to reveal. */
	readonly anchor: readonly [
		number,
		number
	];
	/** Focus cell coordinate of the selection to reveal. */
	readonly focus: readonly [
		number,
		number
	];
} | {
	/** Moves keyboard focus to the editor surface. */
	readonly kind: "focus-editor";
};
/**
 * Work produced by a Sheet command for the editor to apply.
 *
 * The pipeline carries the state and render work. Effects are local runtime
 * actions such as focusing the editor or revealing the selection; they run
 * only after the pipeline call succeeds.
 */
export interface SheetCommandResult {
	/** Pipeline containing transaction, render, interaction and local-action steps. */
	readonly pipeline: Pipeline;
	/** Optional local effects requested after pipeline execution. */
	readonly effects?: readonly SheetCommandEffect[];
	/** Optional asynchronous completion of a command-owned external effect. */
	readonly completion?: Promise<unknown>;
	/** Optional identifier for combining two committed commands into one undo entry. */
	readonly historyGroup?: {
		readonly id: string;
		readonly phase: "begin" | "end";
	};
}
type SheetCommandDefinition<Input, Result extends SheetCommandResult = SheetCommandResult> = CommandDefinition<"sheet", Input, Result>;
type SheetCommandInput<Definition> = Definition extends SheetCommandDefinition<infer Input, SheetCommandResult> ? Input : never;
type SheetCommandDefinitionResult<Definition> = Definition extends SheetCommandDefinition<unknown, infer Result> ? Result : never;
type SheetCommandFactory<Definition extends SheetCommandDefinition<unknown, SheetCommandResult>> = (input: SheetCommandInput<Definition>) => SheetCommand<SheetCommandDefinitionResult<Definition>>;
type SheetCommandListener = (event: SheetCommandEvent) => void;
interface SheetCommandEvent extends CommandExecutionEvent {
	/** Result returned by a completed command. */
	readonly result?: SheetCommandResult & CommandExecutionResult<boolean | undefined>;
}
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
type SheetCellPoint = readonly [
	number,
	number
];
/** Normalized rectangular sheet range bounds expressed as inclusive cell coordinates. */
export interface SheetRangeBounds {
	/** Inclusive top-left cell coordinate. */
	readonly start: SheetCellPoint;
	/** Inclusive bottom-right cell coordinate. */
	readonly end: SheetCellPoint;
}
interface SheetRangeInput {
	/** One corner of the target range. */
	readonly anchor: SheetCellPoint;
	/** Opposite corner of the target range. */
	readonly focus: SheetCellPoint;
}
interface SheetClearRangeContentsInput extends SheetRangeInput {
}
/** Clears persisted cell contents in an explicit rectangular range. */
export declare const ClearRangeContentsCommand: SheetCommandDefinition<SheetClearRangeContentsInput, SheetCommandResult>;
interface SheetQueryDefinition<Input, Result> {
	readonly id: string;
	/** Reader queries return a live, read-only projection instead of a data snapshot. */
	readonly resultMode?: "reader";
	readonly __input?: Input;
	readonly __result?: Result;
}
interface QueryDefinition<Input, Result> {
	readonly id: string;
	/** Reader queries return a live, read-only projection instead of a data snapshot. */
	readonly resultMode?: "reader" | "immutable";
	readonly __input?: Input;
	readonly __result?: Result;
}
type QueryInput<Definition> = Definition extends QueryDefinition<infer Input, unknown> ? Input : never;
type QueryResult<Definition> = Definition extends QueryDefinition<unknown, infer Result> ? Result : never;
type QueryHandler<Input, Result> = (input: Input) => Result;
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
declare class SheetQueryRegistry extends QueryRegistry {
	static readonly symbol: symbol;
}
interface SpreadsheetFormatLocale {
	readonly locale: string;
	readonly datePattern: string;
	readonly timePattern: string;
	readonly dateTimePattern: string;
	readonly decimalSeparator?: string;
	readonly groupSeparator?: string;
}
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
type RichTextInlineStyle = Readonly<Record<string, unknown>>;
interface RichTextInlineStyleReadInput {
	readonly node: TextNode;
	readonly attrs: Record<string, unknown>;
}
interface RichTextInlineStyleMutationInput {
	readonly attrs: Record<string, unknown>;
	readonly value: unknown | null;
}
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
interface RichTextInlineStyleContribution {
	/** Stable contribution key used for duplicate detection and unregister. */
	readonly key: string;
	/** Reads this contribution's style slice from a text node. */
	read?(input: RichTextInlineStyleReadInput): RichTextInlineStyle | undefined;
	/** Persisted inline text-style mutations owned by this contribution. */
	mutations?: readonly RichTextInlineStyleMutation[];
}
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
	/** Omitted edges are enabled; adjacent boxes can assign a shared edge to one owner. */
	readonly borderEdges?: {
		readonly top?: boolean;
		readonly right?: boolean;
		readonly bottom?: boolean;
		readonly left?: boolean;
	};
}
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
interface LayoutSnapshot {
	lines: LayoutLine[];
	/** Shared block layout records; box X is document-local and box Y is relative to rect.y. */
	blocks?: readonly {
		readonly rect: {
			readonly y: number;
		};
		readonly boxes?: readonly RichTextBlockBox[];
	}[];
}
/** Persisted cell payload stored in the sheet matrix. */
export interface CellMatrixElement {
	/** Cell type identifier owned by the cell type catalog. */
	type: string;
	/** Raw value whose shape is owned by the cell type. */
	value?: unknown;
	/** Formula source text for formula cells; calculated results live in formula plugin state. */
	formula?: string;
	/** Array evaluation mode used when the formula was entered. */
	formulaEvaluationMode?: "dynamic" | "legacy";
}
type CellFormat = {
	readonly kind: "general";
} | {
	readonly kind: "text";
} | {
	readonly kind: "excelCode";
	readonly code: string;
} | {
	readonly kind: "number";
	readonly locale?: string;
	readonly minimumFractionDigits?: number;
	readonly maximumFractionDigits?: number;
	readonly useGrouping?: boolean;
} | {
	readonly kind: "percent";
	readonly locale?: string;
	readonly minimumFractionDigits?: number;
	readonly maximumFractionDigits?: number;
} | {
	readonly kind: "currency";
	readonly currency: string;
	readonly locale?: string;
	readonly minimumFractionDigits?: number;
	readonly maximumFractionDigits?: number;
} | {
	readonly kind: "date";
	readonly pattern?: string;
} | {
	readonly kind: "time";
	readonly pattern?: string;
} | {
	readonly kind: "dateTime";
	readonly pattern?: string;
};
interface ICellFormatLocaleProvider {
	getCellFormatLocale(): SpreadsheetFormatLocale;
}
declare namespace ICellFormatLocaleProvider {
	const symbol: unique symbol;
}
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
interface CellCommitStrategyDefinition {
	readonly key: string;
	readonly priority: number;
	matches(context: CellCommitContext): boolean;
	commit(context: CellCommitContext): CellMatrixElement | null;
	inferFormat?(context: CellCommitContext): CellFormat | null;
}
declare enum SheetHorizontalAlignment {
	Left = "left",
	Center = "center",
	Right = "right"
}
declare enum SheetVerticalAlignment {
	Top = "top",
	Center = "center",
	Bottom = "bottom"
}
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
declare class CellDefaultAlignmentRegistry {
	#private;
	static readonly symbol: unique symbol;
	/** Registers a type's default alignment and restores the previous value on disposal. */
	register(type: string, alignment: SheetHorizontalAlignment): () => void;
	/** Reads the registered default or leaves the cell's ordinary default in effect. */
	read(type: string): SheetHorizontalAlignment | null;
}
interface CellClipboardDecodeContext {
	readonly rowDelta: number;
	readonly columnDelta: number;
}
interface CellClipboardCellPayload {
	readonly type: string;
	readonly data: unknown;
}
interface CellClipboardCodecDefinition {
	readonly cellType: string;
	encode(cell: CellMatrixElement): unknown;
	decode(data: unknown, context: CellClipboardDecodeContext): CellMatrixElement | null;
	toPlainText(cell: CellMatrixElement): string;
	rebase?(cell: CellMatrixElement, context: CellClipboardDecodeContext): CellMatrixElement;
	decodePlainText?(text: string): CellMatrixElement | null;
}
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
interface SheetCellStyleReader {
	/** Reads the composed semantic style for one cell without exposing drawing types. */
	read(row: number, column: number): Readonly<SheetCellStyle>;
}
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
interface SheetCellStyleDefaults {
	/** Reads the composed semantic style for one cell without exposing drawing types. */
	read(): Readonly<SheetCellStyle>;
}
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
declare class ConfigUnit<T extends object = Record<string, unknown>> {
	[key: string]: unknown;
	/** Creates a config unit by copying the provided initial values. */
	constructor(initialConfig?: T);
}
type ConfigKey = string | {
	readonly key: string;
};
type EditorDefaultConfigOverrides<TConfig extends object = any> = Partial<TConfig> & Record<string, unknown>;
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
interface CellDisplayData {
	type: string | symbol;
	value?: unknown;
	formula?: string;
	format?: unknown;
}
interface CellDisplayContext {
	row?: number;
	col?: number;
	formulaResultProvider?: FormulaResultReader;
	cellFormatLocale?: SpreadsheetFormatLocale;
}
interface FormulaResultReader {
	getFormulaResult(row: number, col: number): unknown;
}
interface CellDisplayTextProvider {
	readonly cellType: string | symbol;
	getDisplayText(cell: CellDisplayData, context: CellDisplayContext): string;
}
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
declare enum Scope {
	Singleton = 0,
	Prototype = 1
}
type Constructor<T> = new (...args: never[]) => T;
type Identifier<T> = string | symbol | Constructor<T>;
type FactoryFunction<T> = () => T;
declare class Container {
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
declare class CellTypeCatalog {
	#private;
	private readonly alignments?;
	/** DI token for resolving the workbook cell type catalog. */
	static readonly symbol: unique symbol;
	/** Registers implementation registries without exposing them from the package entry point. */
	static install(container: Container): void;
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
declare class SheetDataEngine extends DataEngine {
	/** Initializes sheet data projections. */
	initialize(): void;
}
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
	constructor(data?: CSRMatrixData<T>, shape?: [
		number,
		number
	]);
	/** Builds an independent matrix in row order, applying each subclass's ordinary value validation. */
	static fromRowEntries<M extends CSRMatrix<unknown>>(this: new (data: undefined, shape: [
		number,
		number
	]) => M, shape: [
		number,
		number
	], entries: Iterable<readonly [
		number,
		number,
		Parameters<M["addItem"]>[2]
	]>): M;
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
declare class ColumnShapeDimensionsCSRMatrix extends DimensionsCSRMatrix {
	/** Stable matrix name used in diagnostics and serialized metadata. */
	name: string;
}
declare class RowShapeDimensionsCSRMatrix extends DimensionsCSRMatrix {
	/** Stable matrix name used in diagnostics and serialized metadata. */
	name: string;
}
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
interface RangeRule {
	readonly endRow: number;
	readonly endColumn: number;
}
interface PositionedRangeRule<Rule> {
	readonly row: number;
	readonly column: number;
	readonly rule: Rule;
}
declare abstract class RangeRuleMatrix<Rule extends RangeRule> extends CSRMatrix<Rule[] | null> {
	protected abstract validateRule(rule: Rule, row: number, column: number, shape: number[]): void;
	protected abstract copyRule(rule: Rule): Rule;
	protected constructor(data: Readonly<CSRMatrixData<Rule[] | null>>, shape: [
		number,
		number
	]);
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
declare class SheetMatrix extends CSRMatrix<CellMatrixElement> {
	/** Copies stored cell payloads as well as sparse indexes. */
	clone(): this;
}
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
interface ReadSheetCellDataQueryDefinition {
	readonly id: string;
	readonly resultMode: "reader";
	readonly __input?: void;
	readonly __result?: SheetCellDataReader;
}
/** Reads the mounted editor's live cell matrix without creating a document snapshot. */
export declare const ReadSheetCellDataQuery: ReadSheetCellDataQueryDefinition;
interface SheetProjectionInvalidation {
	/** Neutral derived projections invalidated by this commit. */
	readonly projections: readonly StateOwnerKey[];
	/** Whether the commit changed editor-local interaction state. */
	readonly interactionChanged: boolean;
}
type CellKey = number;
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
type FormulaErrorCode = (typeof FormulaErrorCode)[keyof typeof FormulaErrorCode];
type ErrorCode = FormulaErrorCode;
interface FormulaError {
	kind: "error";
	code: ErrorCode;
}
interface FormulaText {
	kind: "text";
	value: string;
	numericCoercion: "allow" | "deny";
}
declare const FormulaServiceCacheStatus: {
	readonly Ready: "ready";
	readonly Pending: "pending";
	readonly Unavailable: "unavailable";
};
type FormulaServiceCacheResult<T> = {
	readonly status: typeof FormulaServiceCacheStatus.Ready;
	readonly value: T;
} | {
	readonly status: typeof FormulaServiceCacheStatus.Pending | typeof FormulaServiceCacheStatus.Unavailable;
};
type FormulaLanguageServiceResult = FormulaServiceCacheResult<string>;
interface FormulaLanguageService {
	readonly defaultTargetLanguage?: string;
	detectLanguage(text: string): FormulaLanguageServiceResult;
	translate(text: string, sourceLanguage: string | undefined, targetLanguage: string): FormulaLanguageServiceResult;
	subscribeInvalidation?(listener: () => void): () => void;
}
interface FormulaPhoneticReader {
	getCellPhonetic(row: number, col: number): string | undefined;
	getWorkbookCellPhonetic?(sheetName: string, row: number, col: number): string | undefined;
}
type BinaryOp = ":" | "+" | "-" | "*" | "/" | "^" | "&" | "=" | "<>" | "<" | ">" | "<=" | ">=";
type UnaryOp = "-" | "+" | "%" | "@" | "NOT";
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
type FormulaNodeKind = (typeof FormulaNodeKind)[keyof typeof FormulaNodeKind];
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
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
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
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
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
interface FormulaCubeMemberValue {
	readonly kind: "cube-member";
	readonly connection: string;
	readonly expression: string;
	readonly caption: string;
}
interface FormulaCubeSetValue {
	readonly kind: "cube-set";
	readonly connection: string;
	readonly expression: string;
	readonly caption: string;
	readonly count?: number;
}
declare const FormulaRangeSourceKind: {
	readonly CurrentSheet: "currentSheet";
	readonly WorkbookSheet: "workbookSheet";
};
type FormulaRangeSourceKind = (typeof FormulaRangeSourceKind)[keyof typeof FormulaRangeSourceKind];
type FormulaRangeSource = {
	kind: typeof FormulaRangeSourceKind.CurrentSheet;
} | {
	kind: typeof FormulaRangeSourceKind.WorkbookSheet;
	sheetName: string;
};
interface ResolvedFormulaRange {
	readonly source: FormulaRangeSource;
	readonly startRow: number;
	readonly startCol: number;
	readonly endRow: number;
	readonly endCol: number;
}
interface FormulaReferenceValue {
	readonly kind: "reference";
	readonly reference: ResolvedFormulaRange;
}
interface FormulaTupleValue {
	readonly kind: "tuple";
	readonly items: readonly FormulaValue[];
}
type FormulaValue = null | number | string | boolean | FormulaText | FormulaError | FormulaReferenceValue | FormulaTupleValue | FormulaCubeMemberValue | FormulaCubeSetValue | FormulaValue[];
interface FormulaReferenceArgument {
	readonly kind: "reference";
	readonly reference: ResolvedFormulaRange;
}
type FormulaArg = {
	kind: "value";
	value: FormulaValue;
	sourceKind?: FormulaNodeKind;
	sourceAst?: FormulaAST;
} | {
	kind: "expression";
	ast: FormulaAST;
} | {
	kind: "missing";
} | {
	kind: typeof FormulaNodeKind.Cell;
	row: number;
	col: number;
} | {
	kind: typeof FormulaNodeKind.Range;
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
} | {
	kind: typeof FormulaNodeKind.WorkbookCell;
	sheetName: string;
	row: number;
	col: number;
} | {
	kind: typeof FormulaNodeKind.WorkbookRange;
	sheetName: string;
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
} | {
	kind: typeof FormulaNodeKind.ColumnRange;
	startCol: number;
	endCol: number;
} | {
	kind: typeof FormulaNodeKind.RowRange;
	startRow: number;
	endRow: number;
} | FormulaReferenceArgument;
interface FormulaRangeCell {
	readonly row: number;
	readonly col: number;
	readonly value: FormulaValue;
	readonly hidden?: boolean;
	readonly filtered?: boolean;
	readonly source?: "empty" | "value" | "formula";
	readonly formulaName?: string;
}
interface FormulaDateTimeParseOptions {
	readonly currentDateTime?: number;
}
interface FormulaDateTimeParseResult {
	readonly serial: number;
	readonly hasDate: boolean;
	readonly hasTime: boolean;
}
interface FormulaDateTimeMeridiemSymbol {
	readonly text: string;
	readonly period: "am" | "pm";
}
interface FormulaDateTimeMonthSymbol {
	readonly text: string;
	readonly month: number;
}
interface FormulaDateTimeUnitSymbols {
	readonly year?: readonly string[];
	readonly month?: readonly string[];
	readonly day?: readonly string[];
}
interface FormulaDateTimeSymbols {
	readonly months?: readonly FormulaDateTimeMonthSymbol[];
	readonly meridiems?: readonly FormulaDateTimeMeridiemSymbol[];
	readonly units?: FormulaDateTimeUnitSymbols;
}
interface FormulaDateTimeLocale {
	readonly locale: string;
	readonly symbols?: FormulaDateTimeSymbols;
	parseDateTime(value: unknown, options?: FormulaDateTimeParseOptions): FormulaDateTimeParseResult | null;
	formatDateTime(serial: number, pattern?: string): string;
}
declare const FormulaDateSystem: {
	readonly Excel1900: 1900;
	readonly Excel1904: 1904;
};
type FormulaDateSystem = typeof FormulaDateSystem[keyof typeof FormulaDateSystem];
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
	calculationModeLabel?(mode: "Automatic" | "Manual"): string;
}
interface CellChange {
	key: CellKey;
	row: number;
	col: number;
	oldVal: FormulaValue;
	newVal: FormulaValue;
}
interface FormulaExternalServiceDefinition<T> {
	readonly id: string;
	readonly type?: T;
	readonly subscribeInvalidation?: (service: T, listener: () => void) => () => void;
}
interface FormulaExternalServiceReader {
	get<T>(definition: FormulaExternalServiceDefinition<T>): T | undefined;
}
interface FormulaEvaluationBudget {
	readonly maxSteps: number;
	consumeStep(): boolean;
}
interface FormulaEvaluationScope {
	readonly parent?: FormulaEvaluationScope;
	get(name: string): FormulaValue | undefined;
	set(name: string, value: FormulaValue): void;
}
type FormulaCellSource = "empty" | "value" | "formula";
interface FormulaMetadataCellReference {
	readonly row: number;
	readonly col: number;
	readonly sheetName?: string;
}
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
interface FormulaEnvironmentMetadata {
	readonly operatingSystem?: string;
	readonly version?: string;
	readonly system?: string;
	readonly calculationMode?: "Automatic" | "Manual";
	readonly directory?: string;
}
interface FormulaSheetMetadata {
	readonly id: string;
	readonly name: string;
	readonly index: number;
	readonly visible?: boolean;
}
interface FormulaWorkbookMetadata {
	readonly currentSheetId?: string;
	readonly currentSheetName?: string;
	readonly sheets: readonly FormulaSheetMetadata[];
}
interface FormulaMetadataReader {
	readCell(reference: FormulaMetadataCellReference): FormulaCellMetadata | undefined;
	readWorkbook?(): FormulaWorkbookMetadata | undefined;
	readEnvironment?(): FormulaEnvironmentMetadata | undefined;
	readVisibleOrigin?(): FormulaMetadataCellReference | undefined;
}
interface FormulaCellPosition {
	readonly row: number;
	readonly col: number;
	readonly sheetId?: string;
	readonly sheetName?: string;
}
type FormulaDynamicDependencyRegistrar = (reference: ResolvedFormulaRange) => void;
type FormulaReferenceStyle = "A1" | "R1C1";
interface FormulaReferenceResolutionOptions {
	readonly style?: FormulaReferenceStyle;
	readonly currentCell?: FormulaCellPosition;
}
interface FormulaReferenceResolver {
	resolve(referenceText: string, options?: FormulaReferenceResolutionOptions): ResolvedFormulaRange | FormulaError;
}
interface FormulaHyperlinkResult {
	readonly kind: "hyperlink";
	readonly target: string;
	readonly label: string;
}
interface FormulaImageResource {
	readonly assetId: string;
	readonly source: string;
	readonly intrinsicWidth?: number;
	readonly intrinsicHeight?: number;
}
interface FormulaImageResult {
	readonly kind: "image";
	readonly resource: FormulaImageResource;
	readonly altText?: string;
	readonly sizing?: number;
	readonly height?: number;
	readonly width?: number;
}
type FormulaRichResult = FormulaHyperlinkResult | FormulaImageResult;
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
interface EvalContext {
	arrayFormulaMode?: "dynamic" | "legacy";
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
	getSheetShape?(): [
		rowCount: number,
		colCount: number
	];
	getCellValue(row: number, col: number): FormulaValue;
	/** Reads the complete result at a dynamic-array anchor for the postfix # operator. */
	getSpillValue?(row: number, col: number, sheetName?: string): FormulaValue | undefined;
	/** Returns the referenced sheet dimensions for whole-column expressions. */
	getWorkbookSheetShape?(sheetName: string): readonly [
		number,
		number
	] | undefined;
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
type FormulaFunctionArgumentKind = "any" | "number" | "text" | "boolean" | "cell" | "range" | "array" | "reference" | "function" | "rich";
interface FormulaFunctionParameterDescriptor {
	readonly name: string;
	readonly description: string;
	readonly optional?: boolean;
	readonly repeating?: boolean;
	readonly accepts?: readonly FormulaFunctionArgumentKind[];
}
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
	readonly returnKind?: "scalar" | "array" | "scalar-or-array";
	readonly externalServices?: readonly string[];
}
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
type Dependency = {
	kind: typeof FormulaNodeKind.Cell;
	row: number;
	col: number;
} | {
	kind: typeof FormulaNodeKind.Range;
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
} | {
	kind: typeof FormulaNodeKind.WorkbookCell;
	sheetName: string;
	row: number;
	col: number;
} | {
	kind: typeof FormulaNodeKind.WorkbookRange;
	sheetName: string;
	start: [
		number,
		number
	];
	end: [
		number,
		number
	];
} | {
	kind: typeof FormulaNodeKind.ColumnRange;
	startCol: number;
	endCol: number;
} | {
	kind: typeof FormulaNodeKind.RowRange;
	startRow: number;
	endRow: number;
};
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
interface IFormulaRichResultProvider {
	getFormulaRichResult(row: number, col: number): FormulaRichResult | undefined;
}
declare namespace IFormulaRichResultProvider {
	const symbol: unique symbol;
}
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
declare const ObservationKind: {
	/** Stream with no current snapshot; subscribers receive only future events. */
	readonly Event: "event";
	/** Stream with a readable current snapshot plus future changes. */
	readonly State: "state";
};
type ObservationKind = (typeof ObservationKind)[keyof typeof ObservationKind];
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
interface EventObservationDefinition<Value> extends ObservationDefinition<Value> {
	/** Event observations have no current snapshot. */
	readonly kind: typeof ObservationKind.Event;
}
interface StateObservationDefinition<Value> extends ObservationDefinition<Value> {
	/** State observations expose a current snapshot. */
	readonly kind: typeof ObservationKind.State;
}
interface ObservationSource<Value> {
	/** Registers a listener for future values and returns an idempotent disposer. */
	subscribe(listener: (value: Value) => void): () => void;
}
interface StateObservationSource<Value> extends ObservationSource<Value> {
	/** Returns the current immutable state snapshot. */
	getSnapshot(): Value;
}
type ObservationListenerScope = <Value>(callback: () => Value) => Value;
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
type SheetRuntimeCapabilityReader = RuntimeCapabilityReader;
declare class SheetRuntimeExtensionRegistry extends RuntimeCapabilityRegistry {
	constructor();
}
type SheetFormulaProviderRegistry<Provider> = Provider & {
	/** Registers an editor-local contribution and returns its owned disposer. */
	register(registration: {
		readonly provider: Provider /** Deterministic rule priority; later matching priorities override earlier values. */;
		readonly priority?: number;
	}): () => void;
};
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
interface SheetPluginRuntime extends SheetPluginSetupRuntime {
	/** The owning typed dispatcher through which state mutations are executed. */
	readonly commands: SheetCommandBus;
}
interface SheetPluginServiceContext {
	/** Editor-local dependency container available only during composition. */ readonly container: Container;
}
interface SheetPluginSetupContext {
	/** Editor-local dependency container available only during composition. */
	readonly container: Container;
	/** Capabilities owned by the currently assembled editor instance. */
	readonly runtime: SheetPluginSetupRuntime;
}
interface SheetPluginRuntimeContext extends SheetPluginSetupContext {
	/** Capabilities owned by the currently assembled editor instance. */
	readonly runtime: SheetPluginRuntime;
}
declare abstract class SheetPlugin<State> extends Plugin$1<State> implements PluginExtension<SheetCommandBus, ObservationRegistry, SessionStateRegistry, SheetRuntimeExtensionRegistry, SheetQueryRegistry> {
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
interface SheetPluginImplementation<TPlugin extends SheetPlugin<unknown>> {
	new (...args: never[]): TPlugin;
	/** Dependency injection token for this editor-local implementation. */
	readonly symbol: symbol;
	/** Registers editor-local dependencies before this contribution is constructed. */
	registerServices?(context: SheetPluginServiceContext): void;
}
/** Reads composed semantic appearance without constructing a view. */
export declare const ReadSheetCellStyleQuery: SheetQueryDefinition<readonly [
	number,
	number
], Readonly<SheetCellStyle>>;
interface SheetCommandClient {
	readonly commands: SheetCommandBus;
	readonly queries: SheetQueryRegistry;
	readonly observations: ObservationRegistry;
}
/** Host-facing Sheet business client, independent of its presentation and assembly. */
export interface SheetEditor extends SheetCommandClient {
	/** Reads explicitly published editor-owned capabilities. */
	readonly services: SheetRuntimeCapabilityReader;
	/** Releases the runtime and all owned subscriptions. */
	destroy(): void;
}
type WorkbookId = string;
type WorkbookSheetId = string;
/**
 * Workbook-level sheet metadata.
 *
 * The containing `WorkbookDocumentState.sheets` array is the only source of sheet order;
 * descriptors intentionally do not carry a separate order field.
 */
export interface WorkbookSheetDescriptor {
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
type WorkbookSheetStateMap<SheetState = unknown> = Readonly<Record<WorkbookSheetId, SheetState>>;
/**
 * Workbook state containing sheet metadata plus per-sheet state payloads.
 *
 * `SheetState` is generic so this package stays independent from sheet, render,
 * formula, and assembly packages.
 */
export interface WorkbookDocumentState<SheetState = unknown> {
	/** Stable workbook id used by persistence and collaboration rooms. */
	readonly id: WorkbookId;
	/** Ordered sheet descriptors; array order is the persisted tab order. */
	readonly sheets: readonly WorkbookSheetDescriptor[];
	/** Per-sheet state payloads keyed by stable sheet id. */
	readonly sheetStates: WorkbookSheetStateMap<SheetState>;
	/** Extension-owned serializable metadata that does not affect core workbook semantics. */
	readonly metadata?: Readonly<Record<string, unknown>>;
}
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
interface AddWorkbookSheetInput<SheetState = unknown> {
	/** Descriptor for the sheet being inserted. */
	readonly sheet: WorkbookSheetDescriptor;
	/** Initial state payload for the inserted sheet. */
	readonly sheetState: SheetState;
	/** Optional insertion index; defaults to appending after the current last sheet. */
	readonly index?: number;
}
interface WorkbookCellReference {
	/** Stable sheet id containing the referenced cell. */
	readonly sheetId: WorkbookSheetId;
	/** Zero-based row index. */
	readonly row: number;
	/** Zero-based column index. */
	readonly col: number;
}
interface WorkbookRangeReference {
	/** Stable sheet id containing the referenced range. */
	readonly sheetId: WorkbookSheetId;
	/** Zero-based top-left coordinate. */
	readonly start: readonly [
		number,
		number
	];
	/** Zero-based bottom-right coordinate. */
	readonly end: readonly [
		number,
		number
	];
}
interface ParsedWorkbookFormulaReference {
	/** Stable sheet id resolved from the user-facing formula sheet name. */
	readonly sheetId: WorkbookSheetId;
	/** Normalized workbook range. Single-cell references use the same start and end coordinate. */
	readonly range: WorkbookRangeReference;
}
interface WorkbookColumnRangeReference {
	/** Stable sheet id containing the referenced columns. */
	readonly sheetId: WorkbookSheetId;
	/** Zero-based start column index. */
	readonly startCol: number;
	/** Zero-based end column index. */
	readonly endCol: number;
}
interface WorkbookRowRangeReference {
	/** Stable sheet id containing the referenced rows. */
	readonly sheetId: WorkbookSheetId;
	/** Zero-based start row index. */
	readonly startRow: number;
	/** Zero-based end row index. */
	readonly endRow: number;
}
type WorkbookFormulaReference = WorkbookCellReference | WorkbookRangeReference | WorkbookColumnRangeReference | WorkbookRowRangeReference;
/** Creates a validated workbook state using array order as the sheet tab order. */
export declare function createWorkbookDocumentState<SheetState = unknown>(input: CreateWorkbookDocumentStateInput<SheetState>): WorkbookDocumentState<SheetState>;
interface WorkbookSheetClientsApi {
	getActiveId(): WorkbookSheetId;
	getActiveClient(): SheetCommandClient;
	getClient(sheetId: WorkbookSheetId): SheetCommandClient | null;
}
declare class CellFormatMatrix extends CSRMatrix<CellFormat | null> {
	constructor(data?: Readonly<CSRMatrixData<CellFormat | null>>, shape?: [
		number,
		number
	]);
	/** Stores a validated format, or removes the sparse entry for null. */
	setItem(row: number, column: number, format: CellFormat | null): this;
	/** Stores a format through the CSR API. */
	addItem(row: number, column: number, format: CellFormat | null): this;
}
interface SheetCellProtection {
	readonly locked: boolean;
	readonly hidden: boolean;
}
declare class AlignmentMatrix extends CSRMatrix<string> {
	/** Default horizontal alignment returned for cells without an explicit override. */
	static readonly defaultAlignment = SheetHorizontalAlignment.Left;
	/**
	 * Creates an alignment matrix and compacts explicit left-alignment entries.
	 * @param data - Optional serialized CSR entries from persisted state.
	 * @param shape - Declared row and column count; empty cells resolve to left alignment.
	 */
	constructor(data?: CSRMatrixData<string>, shape?: [
		number,
		number
	]);
	/**
	 * Stores an explicit non-default override, or removes the entry when left alignment is requested.
	 * @param row - Zero-based row receiving the override.
	 * @param col - Zero-based column receiving the override.
	 * @param value - Requested horizontal alignment.
	 * @returns This matrix after the sparse update.
	 */
	addItem(row: number, col: number, value: string): this;
}
declare class VerticalAlignmentMatrix extends CSRMatrix<string> {
	/** Default vertical alignment returned for cells without an explicit override. */
	static readonly defaultAlignment = SheetVerticalAlignment.Center;
	/** Creates a matrix and compacts explicit default-alignment entries. */
	constructor(data?: CSRMatrixData<string>, shape?: [
		number,
		number
	]);
	/** Stores an explicit non-default override, or removes it for centered alignment. */
	addItem(row: number, col: number, value: string): this;
}
type HexColor = `#${string}`;
type SheetCellFill = HexColor;
declare class CellFillMatrix extends CSRMatrix<SheetCellFill | null> {
	/** Creates a sparse cell-fill matrix from serialized CSR data. */
	constructor(data?: Readonly<CSRMatrixData<string | null>>, shape?: [
		number,
		number
	]);
	/** Stores a fill color. Null is represented by removing the sparse entry. */
	setItem(row: number, col: number, value: SheetCellFill | null): this;
	/** Stores a fill color through the CSR API, removing the entry for null. */
	addItem(row: number, col: number, value: SheetCellFill | null): this;
}
/** Public command for setting or clearing cell fill in a range. */
export declare const SetRangeCellFillCommand: SheetCommandDefinition<SheetSetRangeCellFillInput, SheetCommandResult>;
type SheetCellFillRangeEdit = SheetRangeInput & {
	readonly fill: SheetCellFill | null;
};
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
interface CellHighlightRule {
	/** Optional formula predicate, relative to the first area of a multi-range rule. */
	readonly predicate?: {
		readonly formula: string;
		readonly origin: readonly [
			number,
			number
		];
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
declare class CellHighlightMatrix extends RangeRuleMatrix<CellHighlightRule> {
	constructor(data?: Readonly<CSRMatrixData<CellHighlightRule[] | null>>, shape?: [
		number,
		number
	]);
	protected validateRule(rule: CellHighlightRule, row: number, column: number, shape: number[]): void;
	protected copyRule(rule: CellHighlightRule): CellHighlightRule;
}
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
type DataValidationKind = (typeof DataValidationKind)[keyof typeof DataValidationKind];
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
type DataValidationOperator = (typeof DataValidationOperator)[keyof typeof DataValidationOperator];
declare const DataValidationTextMode: {
	readonly Content: "content";
	readonly Length: "length";
};
type DataValidationTextMode = (typeof DataValidationTextMode)[keyof typeof DataValidationTextMode];
declare const DataValidationInputPolicy: {
	readonly Reject: "reject";
	readonly Warn: "warn";
};
type DataValidationInputPolicy = (typeof DataValidationInputPolicy)[keyof typeof DataValidationInputPolicy];
declare const DataValidationDropdownMode: {
	readonly Single: "single";
	readonly Multiple: "multiple";
};
type DataValidationDropdownMode = (typeof DataValidationDropdownMode)[keyof typeof DataValidationDropdownMode];
interface DataValidationOption {
	readonly label: string;
	readonly color?: string;
}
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
		readonly start: readonly [
			number,
			number
		];
		readonly end: readonly [
			number,
			number
		];
	};
	readonly showDropdownArrow?: boolean;
	readonly formula?: string;
}
interface DataValidationRule {
	readonly id: string;
	readonly endRow: number;
	readonly endColumn: number;
	readonly condition: DataValidationCondition;
	readonly inputPolicy: DataValidationInputPolicy;
	readonly errorMessage?: string;
	readonly inputMessage?: string;
}
declare class DataValidationMatrix extends RangeRuleMatrix<DataValidationRule> {
	constructor(data?: Readonly<CSRMatrixData<DataValidationRule[] | null>>, shape?: [
		number,
		number
	]);
	protected validateRule(rule: DataValidationRule, row: number, column: number, shape: number[]): void;
	protected copyRule(rule: DataValidationRule): DataValidationRule;
}
declare const SheetFilterKind: {
	readonly Values: "values";
	readonly Condition: "condition";
	readonly Color: "color";
};
type SheetFilterKind = (typeof SheetFilterKind)[keyof typeof SheetFilterKind];
declare const SheetFilterCategory: {
	readonly Number: "number";
	readonly Text: "text";
	readonly Date: "date";
};
type SheetFilterCategory = (typeof SheetFilterCategory)[keyof typeof SheetFilterCategory];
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
type SheetFilterOperator = (typeof SheetFilterOperator)[keyof typeof SheetFilterOperator];
declare const SheetFilterColorProperty: {
	readonly Fill: "fill";
	readonly Text: "textColor";
};
type SheetFilterColorProperty = (typeof SheetFilterColorProperty)[keyof typeof SheetFilterColorProperty];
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
interface SheetFilterColumnRule {
	/** Zero-based sheet column index. */
	readonly column: number;
	/** Predicate applied to values in the column. */
	readonly predicate: SheetFilterPredicate;
}
interface SheetFilterDefinition {
	/** Inclusive sheet coordinates covered by the filter. */
	readonly range: {
		readonly start: readonly [
			number,
			number
		];
		readonly end: readonly [
			number,
			number
		];
	};
	/** Active column predicates. */
	readonly rules: readonly SheetFilterColumnRule[];
	/** Whether the first row is always visible as a header. */
	readonly firstRowIsHeader: boolean;
	/** Whether this definition belongs to the current editor session. */
	readonly privateView: boolean;
}
declare class SheetFilterMatrix extends CSRMatrix<SheetFilterDefinition | null> {
	constructor(data?: CSRMatrixData<SheetFilterDefinition | null>);
	getItem(row: number, column: number): SheetFilterDefinition | null;
	addItem(row: number, column: number, value: SheetFilterDefinition | null): this;
	clone(): this;
}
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
type SheetBorderLineStyle = (typeof SheetBorderLineStyle)[keyof typeof SheetBorderLineStyle];
declare const SheetBorderSide: {
	readonly Top: "top";
	readonly Bottom: "bottom";
	readonly Left: "left";
	readonly Right: "right";
};
type SheetBorderSide = (typeof SheetBorderSide)[keyof typeof SheetBorderSide];
interface SheetBorderStroke {
	readonly color: string;
	readonly style: SheetBorderLineStyle;
}
type SheetCellBorder = Readonly<Partial<Record<SheetBorderSide, SheetBorderStroke>>>;
declare class CellBorderMatrix extends CSRMatrix<SheetCellBorder | null> {
	constructor(data?: Readonly<CSRMatrixData<SheetCellBorder | null>>, shape?: [
		number,
		number
	]);
	/** Stores an isolated edge record or clears its sparse entry. */
	setItem(row: number, column: number, value: SheetCellBorder | null): this;
	addItem(row: number, column: number, value: SheetCellBorder | null): this;
	getItem(row: number, column: number): SheetCellBorder | null;
}
type SheetDuplicateHighlight = HexColor;
declare class DuplicateMatrix extends CSRMatrix<SheetDuplicateHighlight | null> {
	/** Creates a sparse duplicate-highlight matrix from serialized CSR data. */
	constructor(data?: Readonly<CSRMatrixData<string | null>>, shape?: [
		number,
		number
	]);
	/** Stores a duplicate highlight. Null is represented by removing the sparse entry. */
	setItem(row: number, col: number, value: SheetDuplicateHighlight | null): this;
	/** Stores a duplicate highlight through the CSR API, removing the entry for null. */
	addItem(row: number, col: number, value: SheetDuplicateHighlight | null): this;
}
declare class FixedRowMatrix extends CSRMatrix<boolean | null> {
	constructor(data?: Readonly<CSRMatrixData<boolean | null>>, shape?: [
		number,
		number
	]);
	/** Stores true sparsely; false and null clear the row's fixed state. */
	setItem(row: number, column: number, value: boolean | null): this;
	addItem(row: number, column: number, value: boolean | null): this;
}
declare class SheetFreezeMatrix extends CSRMatrix<number | null> {
	/** Creates or restores a freeze matrix. */
	constructor(data?: Readonly<CSRMatrixData<number | null>>, shape?: [
		number,
		number
	]);
	/** Sets a boundary count, removing empty values from sparse storage. */
	setItem(row: number, column: number, value: number | null): this;
	/** Adds a boundary count through the same sparse normalization. */
	addItem(row: number, column: number, value: number | null): this;
}
interface SheetCellMerge {
	readonly endRow: number;
	readonly endColumn: number;
}
declare class CellMergeMatrix extends CSRMatrix<SheetCellMerge | null> {
	constructor(data?: Readonly<CSRMatrixData<SheetCellMerge | null>>, shape?: [
		number,
		number
	]);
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
	readonly start: readonly [
		number,
		number
	];
	readonly end: readonly [
		number,
		number
	];
	readonly retainedCell: SheetMergeDiscardedCell | null;
	readonly discardedCells: readonly SheetMergeDiscardedCell[];
}
interface SheetMergeRangeInput extends SheetRangeInput {
	readonly confirmation?: SheetMergeAnalysis;
}
interface SheetMergeInput {
	readonly ranges: readonly SheetMergeRangeInput[];
}
/** Merge the disjoint rectangles in ranges together as one undoable edit. */
export declare const MergeCellsCommand: SheetCommandDefinition<SheetMergeInput, SheetCommandResult>;
export declare const UnmergeCellsCommand: SheetCommandDefinition<SheetRangeInput, SheetCommandResult>;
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
export declare function createEmptySheetDocumentState(rowCount: number, columnCount: number): SheetDocumentState;
declare const SearWorkbookFileFormat = "searsuite.workbook";
type JsonValue = null | boolean | number | string | readonly JsonValue[] | {
	readonly [key: string]: JsonValue;
};
interface SearDocumentStateModuleFile {
	/** Stable module key owned by the state owner, such as `sheet.data`. */
	readonly key: string;
	/** Module-owned JSON payload. */
	readonly payload: JsonValue;
}
interface SearSheetDocumentFile {
	/** Sheet payload kind. */
	readonly kind: "sheet";
	/** Registered document-state modules. */
	readonly modules: readonly SearDocumentStateModuleFile[];
}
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
interface DocumentStateCodec<TState> {
	/** Stable module key written to persisted files. */
	readonly key: string;
	/** Serializes the module-owned part of a document state. */
	serialize(state: TState): unknown | undefined;
	/** Restores the module-owned part of a document state. */
	deserialize(payload: JsonValue, path: string): Partial<TState>;
}
interface DocumentStateModuleContribution<TOwnerState = unknown, TDocumentState extends object = object> {
	/** Stable module key written to persisted files. */
	readonly key: string;
	/** Captures this owner state into the aggregate document-state snapshot. */
	capture(ownerState: TOwnerState): Partial<TDocumentState> | undefined;
	/** JSON codec used for this module in stable export files. */
	readonly codec: DocumentStateCodec<TDocumentState>;
}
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
declare function deserializeSheetDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(payload: unknown, registry?: DocumentStateCodecRegistry<TSheetState>, path?: string): TSheetState;
/** Ordered sheet properties used by workbook navigation, published on document changes. */
export declare const WorkbookSheetListObservation: StateObservationDefinition<readonly Pick<WorkbookSheetDescriptor, "id" | "name" | "hidden" | "color">[]>;
interface UserConfirmationRequest {
	readonly title: string;
	readonly message: string;
	readonly confirmLabel: string;
	readonly cancelLabel: string;
}
declare abstract class UserInteractionService {
	static readonly symbol: symbol;
	/** Resolves true only when the user explicitly confirms. */
	abstract confirm(request: UserConfirmationRequest): Promise<boolean>;
	/** Cancels pending requests and releases host resources. */
	abstract destroy(): void;
}
declare enum SheetPasteMode {
	All = "all",
	Values = "values",
	Formats = "formats"
}
interface SheetClipboardRangeInput {
	readonly start: SheetClipboardCellPoint;
	readonly end: SheetClipboardCellPoint;
}
interface SheetPasteRangeResult extends SheetCommandResult {
	readonly range: SheetClipboardRangeInput;
	readonly workbookMove?: true;
}
interface SheetPasteRangeInput {
	readonly payload: SheetClipboardPayload;
	/** Top-left target; omitted means the current selection's top-left cell. */
	readonly target?: SheetClipboardCellPoint;
	/** Structured channel selection. Plain-text payloads contain values only. */
	readonly mode?: SheetPasteMode;
}
/** Typed command that decodes and writes a payload through the normal sheet transaction boundary. */
export declare const PasteRangeCommand: SheetCommandDefinition<SheetPasteRangeInput, SheetPasteRangeResult>;
/** Current version of the transient structured sheet clipboard payload. */
export declare const SHEET_CLIPBOARD_PAYLOAD_VERSION: 3;
type SheetClipboardCellPoint = readonly [
	number,
	number
];
interface SheetClipboardMergedRange {
	readonly start: SheetClipboardCellPoint;
	readonly end: SheetClipboardCellPoint;
}
type SheetClipboardRow = readonly (CellClipboardCellPayload | null)[];
/** Editor-owned structured range data carried inside a clipboard payload. */
export interface SheetClipboardStructuredPayload {
	readonly kind: "searsuite.sheet-range";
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
interface SheetClipboardPayload {
	/** Plain text representation suitable for external applications. */
	readonly plainText: string;
	/** Optional editor-native representation preserving cell type and metadata. */
	readonly structured?: SheetClipboardStructuredPayload;
}
declare abstract class SheetClipboard {
	static readonly symbol: unique symbol;
	abstract read(): Promise<SheetClipboardPayload | null>;
	abstract write(payload: SheetClipboardPayload): Promise<void>;
}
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
interface CollaborationSession {
	connect(options: CollaborationConnectOptions): Promise<void>;
	disconnect(): void;
	getStatus(): CollaborationStatus;
}
declare const CollaborationProtocolVersion = 1;
interface CollaborationOperationType {
	readonly id: string;
	readonly version: number;
}
interface CollaborationSubmission {
	readonly kind: "submit";
	readonly protocolVersion: typeof CollaborationProtocolVersion;
	readonly resourceId: string;
	readonly clientId: string;
	readonly operationId: string;
	readonly ownerId: string;
	readonly operationType: CollaborationOperationType;
	readonly baseRevision: number;
	readonly payload: OTEncodedValue;
}
interface CollaborationAcceptedBatch {
	readonly kind: "accepted";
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
interface CollaborationSyncMessage {
	readonly kind: "sync";
	readonly protocolVersion: typeof CollaborationProtocolVersion;
	readonly resourceId: string;
	readonly fromRevision: number;
	readonly serverRevision: number;
	readonly batches: readonly CollaborationAcceptedBatch[];
}
interface CollaborationRejectedMessage {
	readonly kind: "rejected";
	readonly protocolVersion: typeof CollaborationProtocolVersion;
	readonly resourceId: string;
	readonly operationId?: string;
	readonly code: string;
	readonly message: string;
}
type CollaborationClientMessage = CollaborationSubmission;
type CollaborationServerMessage = CollaborationAcceptedBatch | CollaborationSyncMessage | CollaborationRejectedMessage;
interface CollaborationTransportConnectOptions {
	readonly url: string;
	readonly resourceId: string;
	readonly revision: number;
}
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
type RuntimeServiceImplementation<Service> = new (...args: never[]) => Service;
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
	registerEnvironment?(container: Container): void;
}
interface SheetKernelConfiguration {
	readonly adapters: SheetRuntimeAdapters;
	readonly sheetState: SheetDocumentState;
	readonly sessionState?: SheetSessionState;
	readonly cellFontSize?: number;
	readonly cellFontFamily?: string;
	readonly plugins?: readonly SheetPluginImplementation<SheetPlugin<unknown>>[];
	onCreated?(editor: SheetEditor): void;
}
interface FormulaResultProviderRegistration {
	/** Provider queried for formula results. */
	readonly provider: IFormulaResultProvider;
	/** Higher priority providers are queried first. */
	readonly priority?: number;
}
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
interface FormulaRichResultProviderRegistration {
	readonly provider: IFormulaRichResultProvider;
	readonly priority?: number;
}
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
declare class FormulaSourceProviderRegistry implements IFormulaSourceProvider {
	#private;
	static readonly symbol: unique symbol;
	register(registration: FormulaSourceProviderRegistration): () => void;
	enforceCommandBoundary(isExecuting: () => boolean, remove: (id: number) => void): void;
	unregister(id: number): void;
	getFormulaSource(row: number, col: number): string | undefined;
}
interface FormulaCellStatusCommandInput {
	/** Row index (0-based). */
	readonly row: number;
	/** Column index (0-based). */
	readonly col: number;
}
interface FormulaCellStatusCommandResult extends SheetCommandResult {
	/** Formula status snapshot returned by the formula status provider. */
	readonly status: FormulaCellStatus;
}
/** Host command that reads one cell's formula status. */
export declare const GetFormulaCellStatusCommand: SheetCommandDefinition<FormulaCellStatusCommandInput, FormulaCellStatusCommandResult>;
/** Waits deterministically for one editor's formula scheduler to become idle. */
export declare function waitForFormulaIdle(commands: SheetCommandBus): Promise<void>;
interface SheetCommitSnapshot {
	readonly revision: number;
	readonly changedOwners: readonly string[];
}
interface SheetOwnerController {
	start(): void;
	destroy(): void;
}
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
type SheetKernelPublication = StateKernelCommit<Plugin$1<unknown>, Transaction, SheetProjectionInvalidation>;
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
interface SheetDimensionResizeInput {
	readonly index: number;
	readonly size: number;
	readonly previousSize?: number;
}
interface SheetResizeRowsRangeInput {
	readonly index: number;
	readonly count?: number;
	readonly size: number;
}
interface SheetResizeColumnsRangeInput {
	readonly index: number;
	readonly count?: number;
	readonly size: number;
}
interface SheetResizeRowsBatchInput {
	readonly sizes: readonly SheetDimensionResizeInput[];
}
interface SheetResizeColumnsBatchInput {
	readonly sizes: readonly SheetDimensionResizeInput[];
}
type SheetResizeRowsInput = SheetResizeRowsRangeInput | SheetResizeRowsBatchInput;
type SheetResizeColumnsInput = SheetResizeColumnsRangeInput | SheetResizeColumnsBatchInput;
/** Resizes one or more row heights. */
export declare const ResizeSheetRowsCommand: SheetCommandDefinition<SheetResizeRowsInput, SheetCommandResult>;
/** Resizes one or more column widths. */
export declare const ResizeSheetColumnsCommand: SheetCommandDefinition<SheetResizeColumnsInput, SheetCommandResult>;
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
interface SheetChangesEvent {
	readonly revision: number;
	readonly changes: readonly SheetOwnerChange[];
}
declare const WorkbookHistoryAction: {
	readonly Ignore: "ignore";
	readonly Record: "record";
	readonly Undo: "undo";
	readonly Redo: "redo";
};
type WorkbookHistoryAction = (typeof WorkbookHistoryAction)[keyof typeof WorkbookHistoryAction];
interface WorkbookTransactionState {
	readonly documentState: WorkbookDocumentState<SheetDocumentState>;
	readonly activeSheetId: WorkbookSheetId;
}
type WorkbookTransactionReducer = (state: WorkbookTransactionState) => WorkbookTransactionState;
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
interface WorkbookTransactionCommittedEvent {
	readonly transaction: WorkbookTransaction;
	readonly before: WorkbookTransactionState;
	readonly after: WorkbookTransactionState;
}
/** One successful document publication, sequenced within the live workbook. */
export type WorkbookChangesEvent = ({
	readonly scope: "sheet";
	readonly sequence: number;
	readonly sheetId: WorkbookSheetId;
} & SheetChangesEvent) | {
	readonly scope: "workbook";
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
export declare const WorkbookChangesObservation: EventObservationDefinition<WorkbookChangesEvent>;
type WorkbookCommandDefinition<Input, Result> = CommandDefinition<"workbook", Input, Result>;
type WorkbookCommandInput<Definition> = Definition extends WorkbookCommandDefinition<infer Input, unknown> ? Input : never;
type WorkbookCommandDefinitionResult<Definition> = Definition extends WorkbookCommandDefinition<unknown, infer Result> ? Result : never;
type WorkbookCommandListener = (event: WorkbookCommandEvent) => void;
type WorkbookCommandEvent = CommandExecutionEvent;
type WorkbookCommandHandler<Definition extends WorkbookCommandDefinition<unknown, unknown>> = (input: WorkbookCommandInput<Definition>) => WorkbookCommandDefinitionResult<Definition>;
interface WorkbookCommandBusOptions {
	/** Receives non-fatal command-boundary diagnostics. */
	readonly warn?: (message: string, ...details: unknown[]) => void;
}
type WorkbookCommandResponse<Value> = Value extends PromiseLike<infer Output> ? Promise<{
	readonly success: true;
	readonly result: Output;
}> : {
	readonly success: true;
	readonly result: Value;
};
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
interface WorkbookCommandResult {
	/** Latest workbook state after the command. */
	readonly documentState: WorkbookDocumentState<SheetDocumentState>;
	/** Whether the live active SheetEditor instance was replaced. */
	readonly activeSheetEditorChanged: boolean;
}
type AddWorkbookSheetCommandInput = AddWorkbookSheetInput<SheetDocumentState> & {
	/** Whether the new sheet becomes locally active; defaults to true. */
	readonly activate?: boolean;
};
interface ActivateWorkbookSheetCommandInput {
	/** Sheet id to make active. */
	readonly sheetId: WorkbookSheetId;
}
/** Official command for adding a sheet descriptor and sheet state payload. */
export declare const AddWorkbookSheetCommand: WorkbookCommandDefinition<AddWorkbookSheetCommandInput, WorkbookCommandResult>;
/** Official command for activating a workbook sheet. */
export declare const ActivateWorkbookSheetCommand: WorkbookCommandDefinition<ActivateWorkbookSheetCommandInput, WorkbookCommandResult>;
type WorkbookRuntimeCapabilityReader = RuntimeCapabilityReader;
declare class WorkbookRuntimeExtensionRegistry extends RuntimeCapabilityRegistry {
	static readonly symbol: unique symbol;
	constructor();
}
interface WorkbookDocumentApi {
	/** Returns the current in-memory workbook document state. */
	getState(): WorkbookDocumentState<SheetDocumentState>;
}
type WorkbookPluginDisposer = () => void;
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
	readonly formula: Pick<SheetPluginSetupRuntime["formula"], "functions" | "textServices" | "externalServices" | "xmlXPath" | "webService">;
	/** Commits a transaction assembled inside a typed Workbook command. */
	executeTransaction(transaction: WorkbookTransaction): WorkbookCommandResult;
	/** Returns the current result shape for a command that performs no mutation. */
	createCommandResult(activeSheetEditorChanged: boolean): WorkbookCommandResult;
}
interface WorkbookPluginContext {
	/** Editor-local dependency container available only during composition. */
	readonly container: Container;
	/** Capabilities owned by the currently assembled editor instance. */
	readonly runtime: WorkbookPluginRuntime;
}
interface WorkbookCompanionSheetPluginContext extends WorkbookPluginContext {
	readonly sheetId: WorkbookSheetId;
	readonly sheetState: SheetDocumentState;
}
interface WorkbookCompanionSheetService<Value = unknown> {
	readonly token: symbol;
	readonly value: Value;
}
interface WorkbookPluginServiceContext {
	/** Editor-local dependency container available only during composition. */
	readonly container: Container;
}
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
interface WorkbookPluginImplementation<TPlugin extends WorkbookPlugin = WorkbookPlugin> {
	new (...args: never[]): TPlugin;
	/** Dependency injection token for this editor-local implementation. */
	readonly symbol: symbol;
	/** Registers editor-local dependencies before this contribution is constructed. */
	registerServices?(context: WorkbookPluginServiceContext): void;
}
type WorkbookSessionState = SessionStateSnapshot;
declare const DocNavigationGranularity: {
	readonly Grapheme: "grapheme";
	readonly Word: "word";
	readonly Line: "line";
	readonly Paragraph: "paragraph";
	readonly Document: "document";
	readonly Page: "page";
};
type DocNavigationGranularity = (typeof DocNavigationGranularity)[keyof typeof DocNavigationGranularity];
interface DocNavigationIntent {
	readonly direction: DocCursorDirection;
	readonly granularity?: DocNavigationGranularity;
	readonly shiftKey?: boolean;
	/** Host viewport height used only for measured page movement. */
	readonly pageHeight?: number;
}
declare const DocDeleteDirection: {
	readonly Backward: "backward";
	readonly Forward: "forward";
};
type DocDeleteDirection = (typeof DocDeleteDirection)[keyof typeof DocDeleteDirection];
interface DocDeleteIntent {
	readonly direction: DocDeleteDirection;
	readonly granularity?: DocNavigationGranularity;
}
declare const DocCursorDirection: {
	readonly Up: "up";
	readonly Down: "down";
	readonly Left: "left";
	readonly Right: "right";
};
type DocCursorDirection = (typeof DocCursorDirection)[keyof typeof DocCursorDirection];
declare const TextInputKind: {
	readonly Text: "text";
	readonly CompositionUpdate: "compositionUpdate";
};
type TextInputEvent = {
	readonly kind: typeof TextInputKind.Text;
	readonly text: string;
} | {
	readonly kind: typeof TextInputKind.CompositionUpdate;
	readonly text: string;
	readonly caretOffset: number;
};
interface TextClipboardData {
	readonly formats: Readonly<Record<string, string>>;
}
interface SheetTextPosition {
	readonly path: readonly (number | string)[];
	readonly offset: number;
}
interface SheetTextSelection {
	readonly anchor: SheetTextPosition;
	readonly head: SheetTextPosition;
}
interface SheetInputModifiers {
	readonly shiftKey?: boolean | undefined;
	readonly metaKey?: boolean | undefined;
	readonly ctrlKey?: boolean | undefined;
	readonly altKey?: boolean | undefined;
}
interface SheetTextInput {
	readonly type: "insertText";
	readonly text: string;
}
interface SheetDeleteInput {
	readonly type: "deleteContent";
	readonly direction: "backward" | "forward";
	readonly count?: number | undefined;
}
interface SheetCompositionInput {
	readonly type: "compositionStart" | "compositionUpdate" | "compositionEnd";
	readonly text?: string | undefined;
}
interface SheetKeyInput extends SheetInputModifiers {
	readonly type: "keyDown";
	readonly key: string;
	readonly code?: string | undefined;
}
type SheetEditInput = SheetTextInput | SheetDeleteInput | SheetCompositionInput | SheetKeyInput;
interface SheetInlineStyleUpdate {
	readonly attrs: Readonly<Record<string, unknown>>;
}
interface DocEditModelChange {
	readonly kind: "content" | "selection" | "composition";
}
interface DocEditModelUpdate {
	readonly selection: SheetTextSelection;
	readonly composition?: {
		readonly active: boolean;
		readonly text: string;
	};
}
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
declare enum SheetSelectionSource {
	Pointer = "pointer",
	Keyboard = "keyboard",
	Api = "api"
}
declare enum SheetAdditionalSelectionMode {
	AppendCurrent = "append-current",
	Clear = "clear",
	Preserve = "preserve"
}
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
export declare const SelectRangeCommand: SheetCommandDefinition<SheetSelectRangeInput, SheetCommandResult>;
/** Typed query for the active rectangular selection, independent of selection storage. */
export declare const GetSelection: SheetQueryDefinition<void, SheetRangeBounds | null>;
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
export declare const SheetFormulaBarObservation: StateObservationDefinition<SheetFormulaBarState>;
/** Reports whether an active cell edit must be committed before a host formatting action. */
export declare const IsCellEditingQuery: SheetQueryDefinition<void, boolean>;
type WorkbookFormulaDependencyGraphReader = Pick<WorkbookFormulaDependencyGraph, "getFormulaResult" | "isDirty" | "getDirtyFormulaCells" | "hasFormulaCell" | "getDependencies" | "getBrokenReferences" | "hasBrokenReferences" | "getDependents" | "getFormulaCells" | "size" | "dirtySize" | "resultSize">;
declare const WorkbookFormulaBrokenReferenceReason: {
	readonly SheetDeleted: "sheetDeleted";
	readonly ReferenceDeleted: "referenceDeleted";
};
type WorkbookFormulaBrokenReferenceReason = (typeof WorkbookFormulaBrokenReferenceReason)[keyof typeof WorkbookFormulaBrokenReferenceReason];
declare const WorkbookFormulaGraphReferenceKind: {
	readonly Broken: "broken";
};
type WorkbookFormulaGraphReferenceKind = (typeof WorkbookFormulaGraphReferenceKind)[keyof typeof WorkbookFormulaGraphReferenceKind];
interface WorkbookFormulaBrokenReference {
	readonly kind: typeof WorkbookFormulaGraphReferenceKind.Broken;
	readonly reason: WorkbookFormulaBrokenReferenceReason;
	readonly sheetId: WorkbookSheetId;
	readonly reference: WorkbookFormulaReference;
}
type WorkbookFormulaGraphReference = WorkbookFormulaReference | WorkbookFormulaBrokenReference;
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
interface RecalculateWorkbookFormulasCommandResult {
	/** Formula cells recalculated by this command. */
	readonly recalculatedCells: readonly WorkbookCellReference[];
	/** Formula cells still dirty after the command completes. */
	readonly remainingDirtyCells: readonly WorkbookCellReference[];
}
export declare class WorkbookFormulaPlugin extends WorkbookPlugin {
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
interface WorkbookDocumentStateSerializationOptions<TSheetState extends SheetDocumentState = SheetDocumentState> {
	/** Registry that owns Sheet document-state module serialization. */
	readonly sheetRegistry?: DocumentStateCodecRegistry<TSheetState>;
}
/** Serializes a workbook document state into the stable SearSuite JSON format. */
export declare function serializeWorkbookDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(documentState: WorkbookDocumentState<TSheetState>, options?: WorkbookDocumentStateSerializationOptions<TSheetState>): SearWorkbookFile<WorkbookSheetDescriptor>;
/** Deserializes a stable SearSuite JSON workbook file into runtime document state. */
export declare function deserializeWorkbookDocumentState<TSheetState extends SheetDocumentState = SheetDocumentState>(payload: unknown, options?: WorkbookDocumentStateSerializationOptions<TSheetState>): WorkbookDocumentState<TSheetState>;
interface WorkbookActiveSheetEditorSnapshot {
	/** Stable id of the sheet mounted by the live editor. */
	readonly sheetId: WorkbookSheetId;
	/** Live editor owned by the workbook assembly. */
	readonly editor: SheetEditor;
}
/** Current live active SheetEditor, updated only when the mounted editor changes. */
export declare const WorkbookActiveSheetEditorObservation: StateObservationDefinition<WorkbookActiveSheetEditorSnapshot>;
interface WorkbookSheetsApi {
	/** Returns the stable id of the active sheet. */
	getActiveId(): WorkbookSheetId;
	/** Returns the SheetEditor mounted for the active sheet. */
	getActiveEditor(): SheetEditor;
	/** Returns the mounted SheetEditor when sheetId is active; detached sheets return null. */
	getEditor(sheetId: WorkbookSheetId): SheetEditor | null;
}
interface WorkbookSheetClientFactoryInput {
	readonly sheetId: WorkbookSheetId;
	readonly configuration: SheetKernelConfiguration;
}
type WorkbookSheetClientFactory = (input: WorkbookSheetClientFactoryInput) => SheetEditor;
interface WorkbookSheetStateCaptureInput {
	readonly sheetId: WorkbookSheetId;
	readonly editor: SheetEditor;
	readonly sheetState: SheetDocumentState;
	readonly documentState: WorkbookDocumentState<SheetDocumentState>;
}
type WorkbookSheetStateCapture = (input: WorkbookSheetStateCaptureInput) => SheetDocumentState;
interface WorkbookSheetSessionStateCaptureInput {
	readonly sheetId: WorkbookSheetId;
	readonly editor: SheetEditor;
	readonly sessionState: SheetSessionState | undefined;
}
type WorkbookSheetSessionStateCapture = (input: WorkbookSheetSessionStateCaptureInput) => SheetSessionState | undefined;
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
export interface WorkbookEditor {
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
interface ExportWorkbookStateCommandResult {
	readonly documentState: WorkbookDocumentState<SheetDocumentState>;
}
export declare const ExportWorkbookStateCommand: WorkbookCommandDefinition<void, ExportWorkbookStateCommandResult>;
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
type SheetI18nLocale = string;
/** Editor-local i18n plugin for built-in English and Chinese locale services. */
export declare class SheetI18nPlugin extends Plugin$1<null> implements IFormulaLocaleProvider, ICellFormatLocaleProvider {
	#private;
	/** DI token for resolving SheetI18nPlugin. */
	static readonly symbol: unique symbol;
	/** Stable plugin key for SheetI18nPlugin. */
	static readonly pluginKey: PluginKey;
	/** Publishes this plugin as the editor-local formula locale provider. */
	static registerServices(context: {
		readonly container: Container;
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
		readonly container: Container;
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
interface SetSheetLocaleInput {
	readonly locale: string;
}
/** Command that updates the editor-local language. */
export declare const SetSheetLocaleCommand: SheetCommandDefinition<SetSheetLocaleInput, SheetCommandResult>;
declare class EventListener$1<CustomEventTypes extends string = never> {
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
declare class Container$1 extends EventListener$1<string> {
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
	add(child: Container$1): this;
	/** Adds the value. */
	add(children: Container$1[]): this;
	/** Removes the value. */
	remove(): void;
	/** Returns descendants whose boundaries intersect the supplied rectangle. */
	query(): void;
	/** Updates the indexed boundary after geometry changes. */
	updateBoundary(): void;
	/** Serializes this scene structure into diagnostic JSON. */
	toJSON(): {};
}
type RenderNodeKey = string;
type HitColorKey = HexColor;
declare const CellVisualLayerShape: {
	readonly Rectangle: "rectangle";
	readonly TopLeftTriangle: "topLeftTriangle";
};
type CellVisualLayerShape = (typeof CellVisualLayerShape)[keyof typeof CellVisualLayerShape];
interface CellVisualLabel {
	readonly text: string;
	readonly fill: string;
	readonly color?: string;
}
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
	/** Keeps a rectangular stroke fully inside the node's bounds. */
	strokeInside?: boolean | undefined;
	lineDash?: number[] | undefined;
	cornerRadius?: [
		number,
		number,
		number,
		number
	] | undefined;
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
interface RenderNodeSemantics {
	/** Plugin or scene owner responsible for the drawn node. */
	readonly owner?: string | undefined;
	/** Semantic role of the drawn node, such as cell, header or overlay. */
	readonly role?: string | undefined;
}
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
type RenderGradient = object;
type RenderPattern = object;
type RenderPaint = string | RenderGradient | RenderPattern;
type RenderImageSource = unknown;
type RenderTextDirection = "ltr" | "rtl";
interface RenderImageData {
	readonly data: [
		number,
		number,
		number,
		number
	][];
	readonly width: number;
	readonly height: number;
}
interface EventWithOffset extends RenderPointerEvent {
	/** Consecutive click count normalized by host adapters when available. */
	readonly clickCount?: number;
}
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
type ScrollSubscriber = (state: ScrollManagerState) => void;
type ScrollPublisher = (manager: ScrollManager, updateState: (newState: ScrollManagerState) => void) => () => void;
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
	getShape(): [
		number,
		number
	];
	/** Returns the maximum logical scroll positions for platform adapters. */
	getContentBoundary(): [
		number,
		number
	];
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
export declare abstract class Scroller {
	/** DI token for resolving the active scroller adapter. */
	static readonly symbol: symbol;
	/** Configuration engine available to concrete scroller adapters. */
	readonly configEngine: ConfigEngine;
	/** DI token used by hosts that provide a scroller container. */
	static readonly ContainerSymbol: symbol;
	/** Constructs a scroller adapter. */
	constructor();
}
interface CoordinatePoint {
	x: number;
	y: number;
}
declare class CoordinateTransformer {
	#private;
	/** DI token for resolving the host-neutral coordinate transformer. */
	static readonly symbol: symbol;
	/** Creates a CoordinateTransformer instance. */
	constructor(scrollManager: ScrollManager, renderContext: RenderContext, hitRenderContext: RenderContext);
	/** Converts a host-view point into world coordinates. */
	viewToWorld(point: CoordinatePoint, scroll?: Pick<ScrollManagerState, "x" | "y">): CoordinatePoint;
	/** Converts a world point into host-view coordinates. */
	worldToView(point: CoordinatePoint, scroll?: Pick<ScrollManagerState, "x" | "y">): CoordinatePoint;
	/** Converts a host-view point into raster coordinates for pixel reads. */
	viewToRaster(point: CoordinatePoint): CoordinatePoint;
	/** Returns the visible world rect. */
	getVisibleWorldRect(): PositionRect<unknown>;
}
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
type ClipRegion = PositionRect<HexColor> | Point[];
declare abstract class Node$1<T extends NodeProperties> extends EventListener$1<string> {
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
	constructor(positionRect?: PositionRectProps, props?: Partial<T>, runtime?: Container);
	/** Binds this node tree to the editor-local services owned by one SceneGraph. */
	bindRuntime(container: Container): void;
	/** Hook for subclasses that need editor-local services after scene attachment. */
	protected onRuntimeBound(): void;
	/** Resolves one service from this node's editor-local runtime. */
	protected resolveRuntime<Service>(identifier: string | symbol): Service;
	/**
	 * Provides access to the node data storage for hit detection and lookup.
	 */
	protected get dataStorage(): DataStorage<string, Node$1<T>, Map<string, Node$1<T>>>;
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
	add(child: Node$1<T>): Node$1<T>;
	/** Adds multiple child nodes and returns this node for chaining. */
	add(children: Node$1<T>[]): Node$1<T>;
	/** Marks this node tree as sticky and applies the supplied affix axes to every descendant. */
	setStickyTree(sticky: boolean, affix?: Pick<NodeProperties, "top" | "left">): this;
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
	removeChild(child: Node$1<T>): void;
	/** Clears state owned by Node. */
	abstract clear(context: RenderContext): void;
	/**
	 * Queries all nodes within a given rectangular range.
	 * @param range - The rectangle to query.
	 * @returns An array of nodes found within the range.
	 */
	query(range: PositionRect<HexColor>): Node$1<T>[];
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
	getNodeByRandomColorKey(key: HitColorKey): Node$1<T> | null;
	/**
	 * Finds a node by its stable render-node key.
	 * @param key - The stable render node key.
	 * @returns The node if found, otherwise null.
	 */
	getNodeByNodeKey(key: RenderNodeKey): Node$1<T> | null;
	/** Emits a warning through this node's editor-local platform when available. */
	protected warnThroughPlatform(message: string, ...details: unknown[]): void;
}
declare class HitColorRegistry {
	#private;
	/** DI token for resolving the hit-color registry. */
	static readonly symbol: symbol;
	/** Registers a node for hit-canvas color lookup. */
	register<T extends NodeProperties>(key: HitColorKey, node: Node$1<T>): void;
	/** Resolves the node currently associated with a hit-canvas color key. */
	get<T extends NodeProperties>(key: HitColorKey): Node$1<T> | undefined;
	/** Removes a hit-canvas color key mapping. */
	delete(key: HitColorKey): void;
	/** Clears all registered hit-color mappings. */
	clear(): void;
}
declare class SceneGraph<T extends NodeProperties> extends Node$1<T> {
	#private;
	/** DI token for resolving the scene graph. */
	static readonly symbol: symbol;
	/** Creates a scene graph bound to one editor-local DI runtime. */
	constructor(container: Container);
	/** Returns the currently attached top-level nodes of one contribution. */
	getPluginNodes(key: string): Node$1<T>[];
	/**
	 * Replaces all scene nodes owned by one plugin.
	 * @param pluginKeyString - Stable plugin key.
	 * @param node - Node or nodes produced by the plugin render method.
	 */
	addPluginNode(pluginKeyString: string, node: Node$1<T> | Node$1<T>[], options?: {
		readonly markDirty?: boolean;
	}): void;
	/** Updates a scrolling viewport, preserving exactly the nodes returned by identity. */
	updateViewportNodes(pluginKey: string, nodes: readonly Node$1<T>[]): void;
	/**
	 * Reconciles one plugin's top-level nodes by stable node key.
	 *
	 * Existing nodes with keys that are still present can be retained, new keys
	 * are inserted, and keys no longer returned by the plugin are removed. This
	 * is the block-level retained path used by virtualized document rendering.
	 */
	reconcilePluginNodes(pluginKeyString: string, node: Node$1<T> | Node$1<T>[], options?: {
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
type TextShapeDirection = RenderTextDirection;
type TextShapeFeatureValue = boolean | number;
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
interface ShapedGlyph {
	readonly glyphId: number;
	/** UTF-16 offset of the source text cluster represented by this glyph. */
	readonly cluster: number;
	readonly xAdvance: number;
	readonly yAdvance: number;
	readonly xOffset: number;
	readonly yOffset: number;
}
interface ShapedTextCluster {
	readonly textStart: number;
	readonly textEnd: number;
	readonly glyphStart: number;
	readonly glyphEnd: number;
}
interface ShapedCaretStop {
	/** UTF-16 source-text offset for this caret boundary. */
	readonly textOffset: number;
	/** Advance position in the shaped run's logical direction. */
	readonly x: number;
}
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
type NormalizedTextShapeInput = Required<TextShapeInput>;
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
type CursorToken = (typeof CursorToken)[keyof typeof CursorToken] | (string & {});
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
type SheetDocumentNode = Schema;
type SheetDocument = readonly SheetDocumentNode[];
interface SheetEditorPoint {
	readonly x: number;
	readonly y: number;
}
interface SheetEditorRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}
interface SheetEditorGeometry {
	readonly cellRect: SheetEditorRect;
	readonly clipRect?: SheetEditorRect | undefined;
	readonly toLocalPoint: (point: SheetEditorPoint) => SheetEditorPoint;
	readonly toSheetPoint: (point: SheetEditorPoint) => SheetEditorPoint;
	readonly containsPoint?: ((point: SheetEditorPoint) => boolean) | undefined;
}
interface SheetDocumentAccessor {
	read(): SheetDocument;
	commit(document: SheetDocument): void;
}
interface SheetCursorState {
	readonly rect: SheetEditorRect;
	readonly visible?: boolean | undefined;
}
interface SheetCompositionState {
	readonly active: boolean;
	readonly text: string;
	readonly rect?: SheetEditorRect | undefined;
}
interface SheetPointerHit {
	readonly position?: SheetTextPosition | undefined;
	readonly selection?: SheetTextSelection | undefined;
	readonly target: "text" | "empty" | "outside";
}
interface SheetPointerInput extends SheetInputModifiers {
	readonly type: "pointerDown" | "pointerMove" | "pointerUp";
	readonly point: SheetEditorPoint;
	readonly buttons?: number | undefined;
	readonly clickCount?: number | undefined;
}
interface SheetEditorInvalidation {
	readonly kind: "content" | "selection" | "cursor" | "composition" | "geometry" | "all";
	readonly rects?: readonly SheetEditorRect[] | undefined;
	readonly reason?: string | undefined;
}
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
interface SheetEditRenderOptions {
	/** Whether the caret should be painted during this frame. */
	readonly cursorVisible?: boolean | undefined;
}
interface SheetRenderSession {
	/** Paints the current document into the supplied render target. */
	render(renderContext?: RenderContext): SheetRenderUpdate;
	hitTest(input: SheetPointerInput): SheetPointerHit | null;
	dispose(): void;
}
interface SheetEditSession$1 {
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
	createEditSession(context: SheetEmbeddedEditorContext, model?: DocEditModel): SheetEditSession$1;
	/** Restricts runtime teardown to the owning Sheet editor when supported. */
	bindTeardownToken?(token: object): void;
	dispose(ownerToken?: object): void;
}
declare namespace SheetEmbeddedEditor {
	const symbol: symbol;
}
declare const CellRegion: {
	readonly Grid: "grid";
	readonly RowHeader: "row-header";
	readonly ColumnHeader: "column-header";
	readonly Corner: "corner";
};
type CellRegion = (typeof CellRegion)[keyof typeof CellRegion];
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
interface CellContentMetrics {
	readonly width: number;
	readonly height: number;
}
interface CellMeasurementContext {
	measureRichText(document: readonly SheetDocumentNode[]): CellContentMetrics | undefined;
}
interface CellPresentationPolicy {
	canOverflowText?(data: CellProperties, properties: CellProperties): boolean;
	measureContent?(data: CellProperties, plain: CellContentMetrics, context: CellMeasurementContext): CellContentMetrics;
}
declare abstract class Cell<T extends NodeProperties> {
	readonly data: T;
	readonly positionRect: PositionRectProps;
	readonly properties: T;
	readonly context: CellContext;
	/** Creates a Cell instance. */
	constructor(data: T, positionRect: PositionRectProps, properties: T, context?: CellContext);
	/** Renders Cell scene output. */
	abstract render(): Node$1<T> | Node$1<T>[];
	/**
	 * Returns this cell's plain-text representation for:
	 * - Automatic column-width and row-height measurement (SheetResizePlugin).
	 * - Non-rendering workflows such as copy/paste and find/replace.
	 *
	 * Each subclass implements its own semantics, so callers do not need type switches.
	 */
	abstract getDisplayText(): string;
}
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
declare abstract class RendererRegistry<RegistryProperties extends NodeProperties> {
	/** DI token for resolving the active renderer registry. */
	static readonly symbol: symbol;
	/**
	 * Registers a renderer function for one input type.
	 * @param type - Type identifier owned by the cell or feature domain.
	 * @param rendererFn - Function that converts input into scene nodes.
	 * @returns Disposer that removes or restores the registration.
	 */
	abstract registerRenderer(type: unknown, rendererFn: (input: unknown) => Node$1<RegistryProperties> | Node$1<RegistryProperties>[]): () => void;
	/**
	 * Renders a registered input.
	 * @param input - Input accepted by the concrete registry implementation.
	 * @returns Scene node or nodes produced by the registered renderer.
	 */
	abstract render(input: unknown): Node$1<RegistryProperties> | Node$1<RegistryProperties>[];
}
declare class SheetRendererRegistry<RegistryProperties extends NodeProperties> extends RendererRegistry<RegistryProperties> {
	#private;
	/**
	 * Registers a renderer for one sheet cell type.
	 * @param type - Cell type identifier.
	 * @param rendererFn - Function that renders matching cell instances.
	 * @returns Disposer that restores the previous renderer.
	 */
	registerRenderer(type: CellProperties["type"], rendererFn: <T extends CellProperties>(input: Cell<T>) => Node$1<RegistryProperties> | Node$1<RegistryProperties>[]): () => void;
	/**
	 * Renders a cell through its registered renderer.
	 * @param input - Cell instance to render.
	 * @returns Scene node or nodes produced by the renderer.
	 */
	render<T extends CellProperties>(input: Cell<T>): Node$1<RegistryProperties> | Node$1<RegistryProperties>[];
}
declare class SheetRenderCoordinatorManager {
	#private;
	readonly nodeFactory: SheetNodeFactory;
	readonly rendererRegistry: SheetRendererRegistry<CellProperties>;
	/** DI token for resolving SheetRenderCoordinatorManager. */
	static readonly symbol: symbol;
	/** Creates a SheetRenderCoordinatorManager instance. */
	constructor(nodeFactory: SheetNodeFactory, rendererRegistry: SheetRendererRegistry<CellProperties>, formulaResultProvider: IFormulaResultProvider, platform?: Platform | undefined, cellFormatLocaleProvider?: ICellFormatLocaleProvider, formulaRichResultProvider?: IFormulaRichResultProvider);
	/** Registers the stored value validator. */
	registerStoredValueValidator(type: CellProperties["type"], validator: (cell: CellProperties) => boolean): () => void;
	/** Registers the type. */
	registerType<DataType extends CellProperties<unknown>, U>(type: CellProperties["type"], ctor: new (data: DataType, positionRect: PositionRectProps, properties: U, context?: CellContext) => Cell<DataType>): () => void;
	/** Registers the renderer. */
	registerRenderer<T extends CellProperties>(type: T["type"], renderer: <U extends CellProperties>(cell: Cell<U>) => Node$1<CellProperties> | Node$1<CellProperties>[]): () => void;
	/** Registers a cell constructor and its default `Cell.render()` adapter together. */
	registerCell<DataType extends CellProperties<unknown>, U>(type: CellProperties["type"], ctor: new (data: DataType, positionRect: PositionRectProps, properties: U, context?: CellContext) => Cell<DataType>): () => void;
	/** Whether this registered cell renderer can paint through adjacent empty cells. */
	canOverflowText(data: CellProperties, properties: CellProperties): boolean;
	/** Applies type-owned intrinsic measurement after measuring the display text. */
	measureCellContent(data: CellProperties, plain: CellContentMetrics, context: CellMeasurementContext): CellContentMetrics;
	/** Creates the value. */
	create<T extends CellProperties>(data: T, positionRect: PositionRectProps, properties: CellProperties, context?: CellContext): Cell<T> | undefined;
	/** Builds the explicit, read-only context shared by render and measurement paths. */
	createCellContext(row?: number, col?: number): CellContext;
	/** Projects and renders one visible Sheet cell. */
	renderCell<T extends CellProperties>(data: T, positionRect: PositionRectProps, properties: CellProperties, context?: CellContext): Node$1<CellProperties> | Node$1<CellProperties>[];
	/** Renders SheetRenderCoordinatorManager scene output. */
	render<T extends CellProperties>(cell: Cell<T>): Node$1<CellProperties> | Node$1<CellProperties>[];
}
interface SheetCellVisualReadPosition {
	readonly rowIndex: number;
	readonly columnIndex: number;
}
interface SheetCellVisualReader {
	readonly id: string;
	readonly properties: readonly (keyof CellProperties)[];
	read(position: SheetCellVisualReadPosition): Readonly<Partial<CellProperties>>;
}
interface SheetCellVisualOverride extends SheetCellVisualReader {
	readonly priority: number;
}
type SheetCellVisualLayer = CellVisualLayer;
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
	abstract render(node: Node$1<T>): void;
	/**
	 * Returns the render context owned by this strategy.
	 */
	abstract getContext(): RenderContext;
	/**
	 * Resolves nodes around the provided coordinates for this strategy layer.
	 */
	abstract getNodeByCoordinates(node: Node$1<T>, x: number, y: number): Node$1<T>[];
}
declare class EventRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
	/** DI token for resolving EventRenderStrategy. */
	static readonly symbol: unique symbol;
	/**
	 * Executes event-layer rendering.
	 *
	 * Current implementation is intentionally a no-op.
	 */
	render(node: Node$1<NodeTypeProperties>): void;
	/**
	 * Returns the context used by this strategy.
	 */
	getContext(): RenderContext;
	/**
	 * Event-layer hit lookup is not implemented yet.
	 *
	 * @throws Error Always thrown until this API is implemented.
	 */
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
}
declare class HitRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
	#private;
	protected readonly platform: Platform;
	/** DI token for resolving HitRenderStrategy. */
	static readonly symbol: unique symbol;
	/** Timer handle used to debounce hit-layer redraw requests. */
	protected renderDebounceTimer: number | null;
	/** Last node scheduled for debounce rendering. */
	protected pendingNode: Node$1<NodeTypeProperties> | null;
	/** Coalesces scroll-driven hit redraws to one per animation frame. */
	protected scrollFrameHandle: number | null;
	protected pendingScrollNode: Node$1<NodeTypeProperties> | null;
	/** Creates a HitRenderStrategy instance. */
	constructor(renderContext: RenderContext, offScreenRenderContext: RenderContext, hitRenderContext: RenderContext, scrollManager: ScrollManager, configEngine: ConfigEngine, stage: SceneGraph<NodeTypeProperties>, tree: Tree<PositionRect<HexColor>>, dirtyTree: FrameDirtyTracker, platform: Platform);
	/**
	 * Get all nodes at the given (x, y) coordinate by reading the hit-canvas pixel.
	 * @param node Root node to search from
	 * @param x X coordinate
	 * @param y Y coordinate
	 * @returns Array of nodes at the given coordinate
	 */
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
	/**
	 * Debounced render entry. Only the last call within the delay will trigger rendering.
	 * @param node Node to render
	 * @param delay Debounce delay in ms
	 */
	render(node: Node$1<NodeTypeProperties>, delay?: number): void;
	/**
	 * Render the hit canvas immediately, bypassing the debounce timer.
	 *
	 * Used after viewport-culled plugins rebuild their scene nodes during scroll.
	 * Since new FixBoxNode instances get new random color keys, the hit canvas
	 * must be redrawn before the next click event. The normal debounced path
	 * would keep resetting the timer during continuous scrolling, leaving the
	 * hit canvas stale and clicks unresolvable.
	 */
	renderImmediate(node: Node$1<NodeTypeProperties>): void;
	/**
	 * Schedules a hit-layer refresh for the next frame.  Wheel events can be
	 * delivered many times per frame; only the newest rebuilt scene matters.
	 */
	renderOnNextFrame(node: Node$1<NodeTypeProperties>): void;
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
	debouncedRender(node: Node$1<NodeTypeProperties>): void;
	/**
	 * Get the current rendering context.
	 * @returns RenderContext
	 */
	getContext(): RenderContext;
}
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
	readonly scrollState: Pick<ScrollManagerState, "x" | "y">;
	readonly clearWorldRects: readonly PositionRectProps[];
	readonly copies: readonly BlockRasterCopyCandidate[];
	readonly invalidWorldRects: readonly PositionRectProps[];
}
declare class BlockRasterCopyPlan {
	readonly viewport: PositionRectProps;
	readonly clearViewportRects: readonly PositionRect<HexColor>[];
	readonly cacheToViewportCopies: readonly RasterCopyRect[];
	readonly invalidWorldRects: readonly PositionRect<HexColor>[];
	constructor(viewport: PositionRectProps, clearViewportRects: readonly PositionRect<HexColor>[], cacheToViewportCopies: readonly RasterCopyRect[], invalidWorldRects: readonly PositionRect<HexColor>[]);
	static fromLayoutShift(input: BlockRasterCopyPlanInput): BlockRasterCopyPlan | null;
}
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
type ScreenRenderFrameMode = "rebuild" | "full" | "scroll" | "block-copy";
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
	readonly queryNodes?: (root: Node$1<NodeTypeProperties>, worldRect: PositionRect<HexColor>) => readonly Node$1<NodeTypeProperties>[];
	/** Draws already queried nodes into the visible render context. */
	readonly drawNodes?: (input: {
		readonly context: RenderContext;
		readonly nodes: readonly Node$1<NodeTypeProperties>[];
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
	render(node: Node$1<NodeTypeProperties>): void;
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
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
}
declare class StickyRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
	#private;
	/** DI token for resolving StickyRenderStrategy. */
	static readonly symbol: unique symbol;
	/**
	 * Renders all StickyNode descendants of the given node.
	 * Sticky nodes are positioned according to their sticky logic (top/left).
	 * @param node The root node to search for StickyNode descendants.
	 */
	render(node: Node$1<NodeTypeProperties>): void;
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
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
}
declare class OverlayRenderStrategy<NodeTypeProperties extends NodeProperties> extends RenderStrategy<NodeTypeProperties> {
	#private;
	/** DI token for resolving OverlayRenderStrategy. */
	static readonly symbol: unique symbol;
	/** Renders OverlayRenderStrategy scene output. */
	render(node: Node$1<NodeTypeProperties>): void;
	/** Lets SearCoreSheet paint overlays after the batched base scroll frame. */
	protected shouldRenderOnScroll(): boolean;
	/** Returns the context. */
	getContext(): RenderContext;
	/** Returns the node by coordinates. */
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
}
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
	render(node: Node$1<NodeTypeProperties>): void;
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
	getNodeByCoordinates(node: Node$1<NodeTypeProperties>, x: number, y: number): Node$1<NodeTypeProperties>[];
}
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
	abstract render(node: Node$1<NodeType>): void;
	/** Resizes the render target and invalidates dependent frame state. */
	abstract resize(width: number, height: number, scale: number): void;
	/** Updates the view scale. */
	abstract setViewScale(scale: number): void;
	/** Discard pixel-cache reuse before the next render. */
	abstract invalidateScreenCache(): void;
	/** Marks a region or the current scene for rendering on the next frame. */
	abstract markDirty(rect: PositionRect<HexColor>): void;
}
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
	render(node: Node$1<CellProperties>): void;
	/** Whether only the final sticky and edit layers need to be recomposited. */
	canRestoreOverlay(): boolean;
	/** Composites all decorations once, clipped to the union of damaged viewport rectangles. */
	renderOverlay(node: Node$1<CellProperties>, damage: readonly PositionRect<HexColor>[]): void;
	/** Resizes every canvas layer and invalidates scroll optimization buffers. */
	resize(width: number, height: number, scale: number): void;
	/** Updates the view scale. */
	setViewScale(scale: number): void;
	/** Drops retained screen content so the next frame repaints it. */
	invalidateScreenCache(): void;
	/** Applies a transaction to SheetRenderEngine state. */
	apply(operations: MatrixOTOperation<number>[]): void;
}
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
interface EventWithOffsetAndTarget<NodeTypeProperties extends NodeProperties> {
	/** Original host event emitted by the render context. */
	origin: EventWithOffset;
	/** Topmost scene node hit by the event, or null when empty. */
	target: Node$1<NodeTypeProperties> | null;
	/** Consecutive click count for this pointer activation, when known. */
	clickCount?: number;
}
declare class EventEngine<NodeTypeProperties extends NodeProperties> extends EventListener$1<string> {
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
	render(node: Node$1<NodeTypeProperties>): void;
	/**
	 * Render the hit canvas immediately, bypassing the debounce timer.
	 *
	 * See HitRenderStrategy.renderImmediate() for details.
	 */
	renderImmediate(node: Node$1<NodeTypeProperties>): void;
	/** Coalesces scroll-driven hit refreshes to at most one per animation frame. */
	renderHitOnNextFrame(node: Node$1<NodeTypeProperties>): void;
	/** Attaches platform event listeners to the underlying render context. */
	registerEventListenersToRenderContext(): void;
	/** Resolves a screen point through the same hit layer used by pointer events. */
	getNodeAtViewPoint(x: number, y: number): Node$1<NodeTypeProperties> | null;
	/** Registers a plugin event handler for a normalized event key. */
	registerEvent<Event>(eventKey: string, handler: (event: Event) => void): () => void;
	/** Clears plugin handlers so a destroyed sheet cannot react to host events. */
	destroy(ownerToken?: object): void;
}
declare const ViewExtensionRole: unique symbol;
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
	}): Node$1<Properties> | Node$1<Properties>[] | null;
	/** Returns the next viewport scene, optionally reusing attached nodes on a pure scroll. */
	renderScrolled?(context: Context, previous: readonly Node$1<Properties>[]): Node$1<Properties>[];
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
interface SheetLifecycleContext {
	readonly core: SearCoreSheet;
	refreshSheetBoundaries(): void;
}
interface SheetLifecycleController {
	start(context: SheetLifecycleContext): void;
	destroy(): void;
}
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
interface SheetPresentationContext {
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
	requestRender(...views: Pick<ViewExtension<SheetPresentationContext, CellProperties>, "key">[]): void;
}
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
	requestRender(...views: Pick<ViewExtension<SearCoreSheet, CellProperties>, "key">[]): void;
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
interface RegionCursorRule {
	/** Optional extension key; defaults to the region identifier. */
	key?: string | symbol;
	kind: typeof CursorRuleKind.Region;
	region: CellRegion;
	cursor: CursorToken;
}
interface TypeCursorRule {
	/** Optional extension key; defaults to the cell type. */
	key?: string | symbol;
	kind: typeof CursorRuleKind.Type;
	cellType: string | symbol;
	cursor: CursorToken;
}
interface PredicateCursorRule {
	/** Predicates need an explicit key to replace a previous predicate rule. */
	key?: string | symbol;
	kind: typeof CursorRuleKind.Predicate;
	priority?: (typeof CursorRulePriority)[keyof typeof CursorRulePriority];
	test: (properties: CellProperties) => boolean;
	cursor: CursorToken;
}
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
type CursorRule = RegionCursorRule | TypeCursorRule | PredicateCursorRule | PositionCursorRule;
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
	registerPosition(rule: Omit<PositionCursorRule, "kind">): () => void;
	/**
	 * Resolves a logical cursor token without exposing presentation details.
	 * @param properties - Hit-tested cell properties, if any.
	 * @param position - Pointer context used by registered coordinate rules.
	 */
	resolve(properties: CellProperties | null, position?: CursorPosition): CursorToken;
}
declare abstract class Input extends EventListener$1 {
	/** Starts listening to the host input source. */
	abstract startListener(): void;
	/** Stops listening to the host input source. */
	abstract stopListener(): void;
}
interface TextClipboardWritePlan {
	readonly data: TextClipboardData;
	commit(): void;
}
interface TextClipboardHandlers {
	readonly onCopy?: () => TextClipboardData | null;
	readonly onCut?: () => TextClipboardWritePlan | null;
	readonly onPaste?: (data: TextClipboardData) => void;
}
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
interface KeyboardRouterHandlers {
	/** Optional rich-text Shift+Enter intent, independent of Sheet Enter navigation. */
	onTextLineBreak?: () => void;
	/** Text navigation after host platform key mapping; installed only by text editor views. */
	onTextNavigation?: (intent: DocNavigationIntent) => void;
	/** Semantic text deletion after host platform key mapping. */
	onTextDelete?: (intent: DocDeleteIntent) => void;
	/** Backspace / Delete key, with its deletion direction and word modifier. */
	onDelete?: (direction?: "backward" | "forward", byWord?: boolean) => void;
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
declare abstract class KeyboardRouter extends Input {
	/** DI token for resolving KeyboardRouter. */
	static readonly symbol: symbol;
	/** Installs handlers; implementations may return a disposer that restores the previous handlers. */
	abstract subscribe(handlers: KeyboardRouterHandlers): void | (() => void);
}
interface PointerCapturePoint {
	readonly view: {
		readonly x: number;
		readonly y: number;
	};
}
interface PointerCaptureHandlers {
	/** Receives pointer movement while capture is active. */
	readonly onMove?: (event: PointerCapturePoint) => void;
	/** Receives the release that ends the capture session. */
	readonly onRelease: (event: PointerCapturePoint) => void;
}
declare abstract class PointerCapture {
	/** DI token for resolving the pointer capture adapter. */
	static readonly symbol: symbol;
	/** Starts one capture session and returns a disposer for that session. */
	abstract start(handlers: PointerCaptureHandlers): () => void;
	/** Stops the active session without invoking its release callback. */
	abstract stop(): void;
}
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
interface SheetViewSetupRuntime extends Omit<SheetPluginSetupRuntime, "formula"> {
	readonly textShaper: TextShaper;
	/** Reads committed state and returns retained nodes for the current viewport. */
	readonly render: {
		readonly engine: SheetRenderEngine;
		readonly stage: SceneGraph<CellProperties>;
		readonly tree: Tree<Container$1>;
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
	readonly formula: Omit<SheetPluginSetupRuntime["formula"], "results" | "richResults" | "sources"> & {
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
		readonly session: Pick<CollaborationSession, "getStatus">;
	} | undefined;
}
interface SheetViewRuntime extends SheetViewSetupRuntime {
	/** The owning typed dispatcher through which state mutations are executed. */
	readonly commands: SheetCommandBus;
	readonly toolbar?: SearToolbar | undefined;
}
export declare const SheetViewCapability: {
	readonly TextShaper: RuntimeCapability<TextShaper>;
	readonly Render: RuntimeCapability<{
		readonly engine: SheetRenderEngine;
		readonly stage: SceneGraph<CellProperties>;
		readonly tree: Tree<Container$1>;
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
interface SheetViewServiceContext {
	/** Editor-local dependency container available only during composition. */
	readonly container: Container;
}
interface SheetViewSetupContext {
	/** Editor-local dependency container available only during composition. */
	readonly container: Container;
	/** Capabilities owned by the currently assembled editor instance. */
	readonly runtime: SheetViewSetupRuntime;
	addStrategy(token: symbol, strategy: RenderStrategy<CellProperties>, position: {
		before: symbol;
	} | {
		after: symbol;
	}): void;
}
interface SheetViewRuntimeContext extends SheetViewSetupContext {
	readonly core: SearCoreSheet;
	/** Capabilities owned by the currently assembled editor instance. */
	readonly runtime: SheetViewRuntime;
}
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
type InjectableImplementation<T> = new (...args: never[]) => T;
/** Platform-specific services required to assemble the default sheet editor. */
export interface SheetEditorAdapters {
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
	registerEnvironment?(container: Container): void;
}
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
export declare class BrowserPlatform extends Platform {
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
declare class WebXmlDocumentParser extends XmlDocumentParser {
	static readonly symbol: symbol;
	parse(xml: string): Document;
}
declare class WebXmlXPathEngine extends XmlXPathEngine {
	static readonly symbol: symbol;
	evaluate(document: unknown, xpath: string, options: XmlXPathOptions): XmlXPathEvaluation;
}
declare class WebFetchServiceClient extends WebServiceClient {
	static readonly symbol: symbol;
	request(url: string, options?: WebServiceRequestOptions): Promise<WebServiceResponse>;
}
declare class WebFileDownload extends FileDownload {
	#private;
	/** Receives the owning host's timer adapter explicitly. */
	constructor(platform: Platform);
	/** Initiates a native file save and tracks its delayed resource release. */
	download(request: FileDownloadRequest): void;
	/** Cancels pending release callbacks and revokes every retained object URL. */
	destroy(): void;
}
declare class WebUserInteractionService extends UserInteractionService {
	#private;
	constructor(documentRef?: Pick<Document, "body" | "createElement">);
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
export declare class WebCanvasRenderContext extends RenderContext {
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
	measureText(text: string): ReturnType<RenderContext["measureText"]>;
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
		data: [
			number,
			number,
			number,
			number
		][];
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
export declare class WebCursorEngine extends CursorEngine {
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
export declare class WebEventRegistrar extends EventRegistrar {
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
export declare class WebKeyboardRouter extends KeyboardRouter {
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
export declare class WebPointerCapture extends PointerCapture {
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
export declare class WebTextInput extends TextInput {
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
interface WebTextShaperContext {
	font: string;
	direction: CanvasDirection;
	fontKerning?: CanvasFontKerning;
	save(): void;
	restore(): void;
	measureText(text: string): TextMetrics;
}
declare class WebTextShaper extends TextShaper {
	#private;
	/** Creates a Web text shaper over a host-owned Canvas2D context. */
	constructor(context: WebTextShaperContext);
	/** Shapes one text run without retaining mutations on the host context. */
	protected shapeText(input: NormalizedTextShapeInput): TextShapeResult;
}
/** Adapts a Web scroll surface to logical editor viewport coordinates. */
export declare class WebScroller extends Scroller {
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
export declare class WebSocketTransport extends CollabTransport {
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
declare function createWebTextShaper(context: RenderContext): WebTextShaper;
type SheetHistoryStatus = HistoryStatus;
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
export declare class SearWebToolbar extends SearToolbar {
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
	protected getAdditionalConditionalRules(_scope: "selection" | "sheet", _bounds: ConditionalRuleBounds | null, _render: () => void): ConditionalRuleListRow[];
}
type NameBoxRange = {
	anchor: [
		number,
		number
	];
	focus: [
		number,
		number
	];
};
/** Optional host capability for navigation to a named worksheet. */
export declare const WebNameBoxNavigationSymbol: unique symbol;
interface WebNameBoxNavigation {
	findSheet(name: string): {
		readonly shape: readonly number[];
		select(range: NameBoxRange): void;
	} | undefined;
}
/** Web formula input surface backed by the Sheet editor's own edit session. */
export declare class WebFormulaBar extends SearFormulaBar {
	#private;
	static readonly symbol: unique symbol;
	constructor(platform: Platform, commands: SheetCommandBus, queries: SheetQueryRegistry, observations: ObservationRegistry, core: SearCoreSheet, sheetTextInput: TextInput, richResults?: IFormulaRichResultProvider, nameBoxNavigation?: WebNameBoxNavigation);
	mount(target: unknown): void;
	destroy(): void;
}
declare class WebSheetClipboard extends SheetClipboard {
	#private;
	read(): Promise<SheetClipboardPayload | null>;
	write(payload: SheetClipboardPayload): Promise<void>;
}
/** Web implementations supplied by a Sheet host at its composition root. */
export declare const WebSheetAdapterDefaults: {
	readonly fileDownload: typeof WebFileDownload;
	readonly createTextShaper: typeof createWebTextShaper;
	readonly clipboard: typeof WebSheetClipboard;
	readonly userInteraction: typeof WebUserInteractionService;
	readonly xmlDocumentParser: typeof WebXmlDocumentParser;
	readonly xmlXPathEngine: typeof WebXmlXPathEngine;
	readonly webServiceClient: typeof WebFetchServiceClient;
};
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
declare const SheetChartLegend: {
	readonly Top: "top";
	readonly Bottom: "bottom";
	readonly Left: "left";
	readonly Right: "right";
	readonly None: "none";
};
type SheetChartLegend = (typeof SheetChartLegend)[keyof typeof SheetChartLegend];
declare const SheetChartValueFormat: {
	readonly Number: "number";
	readonly Percent: "percent";
	readonly Scientific: "scientific";
};
type SheetChartValueFormat = (typeof SheetChartValueFormat)[keyof typeof SheetChartValueFormat];
declare const SheetChartSeriesMark: {
	readonly Column: "column";
	readonly Line: "line";
	readonly Area: "area";
};
type SheetChartSeriesMark = (typeof SheetChartSeriesMark)[keyof typeof SheetChartSeriesMark];
interface SheetChartRange {
	/** Inclusive upper-left [row, column] coordinate. */
	readonly start: readonly [
		number,
		number
	];
	/** Inclusive lower-right [row, column] coordinate. */
	readonly end: readonly [
		number,
		number
	];
}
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
type SheetChartRecords = Readonly<Record<string, SheetChartDefinition>>;
type PivotValue = string | number | boolean | null;
type PivotCellValue = string | number | null;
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
type PivotAggregation = (typeof PivotAggregation)[keyof typeof PivotAggregation];
declare const PivotSort: {
	readonly Source: "source";
	readonly Ascending: "ascending";
	readonly Descending: "descending";
};
type PivotSort = (typeof PivotSort)[keyof typeof PivotSort];
declare const PivotShowAs: {
	readonly Value: "value";
	readonly PercentRow: "percentRow";
	readonly PercentColumn: "percentColumn";
	readonly PercentGrand: "percentGrand";
};
type PivotShowAs = (typeof PivotShowAs)[keyof typeof PivotShowAs];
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
type PivotFilterOperator = (typeof PivotFilterOperator)[keyof typeof PivotFilterOperator];
interface PivotRange {
	/** Stable workbook sheet id when the source lives on a different sheet. */
	readonly sheetId?: string;
	/** Saved cache fields for reports whose grouped or calculated data needs Excel to refresh. */
	readonly cachedFields?: readonly string[];
	/** Inclusive first cell. */ readonly start: readonly [
		number,
		number
	];
	/** Inclusive last cell. */ readonly end: readonly [
		number,
		number
	];
}
interface PivotDimension {
	/** Zero-based source column offset. */ readonly field: number;
	/** Member ordering within each parent group. */ readonly sort: PivotSort;
}
interface PivotMeasure {
	/** Zero-based source column offset. */ readonly field: number;
	/** Reduction applied to matching records. */ readonly aggregation: PivotAggregation;
	/** Display calculation after reduction. */ readonly showAs: PivotShowAs;
	/** Explicit measure caption; empty derives from field and aggregation. */ readonly caption: string;
}
interface PivotFilter {
	/** Zero-based source column offset. */ readonly field: number;
	/** Predicate used for this field. */ readonly operator: PivotFilterOperator;
	/** Selected members or predicate arguments. */ readonly values: readonly PivotValue[];
}
interface PivotTableConfiguration {
	/** User-visible name. */ readonly name: string;
	/** Fixed source range, including one header row. */ readonly source: PivotRange;
	/** Fixed upper-left destination for the materialized result. */ readonly destination: readonly [
		number,
		number
	];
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
interface PivotSourceField {
	/** Zero-based column offset. */ readonly index: number;
	/** Unique nonempty source header. */ readonly name: string;
}
interface PivotGroup {
	/** Typed member identity in dimension order. */ readonly path: readonly PivotValue[];
}
interface PivotTableReport {
	/** Source header metadata. */ readonly fields: readonly PivotSourceField[];
	/** Materialized rectangular cell values including headers. */ readonly cells: readonly (readonly PivotCellValue[])[];
	/** Row groups in displayed order. */ readonly rowGroups: readonly PivotGroup[];
	/** Column groups in displayed order. */ readonly columnGroups: readonly PivotGroup[];
	/** Number of header rows in cells. */ readonly headerRows: number;
	/** Number of records passing filters. */ readonly recordCount: number;
}
interface PivotTableDefinition {
	/** Stable pivot identity. */ readonly id: string;
	/** Persisted report configuration. */ readonly configuration: PivotTableConfiguration;
	/** Last committed result, used for optimistic output ownership. */ readonly report: PivotTableReport;
}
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
declare class CellDataVisualMatrix extends RangeRuleMatrix<CellDataVisualRule> {
	constructor(data?: Readonly<CSRMatrixData<CellDataVisualRule[] | null>>, shape?: [
		number,
		number
	]);
	protected validateRule(rule: CellDataVisualRule, row: number, column: number, shape: number[]): void;
	protected copyRule(rule: CellDataVisualRule): CellDataVisualRule;
}
type RuntimeSheetDocumentState = SheetDocumentState & {
	readonly charts?: SheetChartRecords;
	readonly pivotTables?: PivotTableRecords;
	readonly cellDataVisuals?: CellDataVisualMatrix;
};
/** Adds optional-owned codecs to the ordinary Sheet document-state export registry. */
declare function createRuntimeSheetDocumentStateExportRegistry(): DocumentStateCodecRegistry<RuntimeSheetDocumentState>;
/** Serializes all base and optional-owned Sheet document modules. */
declare function serializeRuntimeSheetDocumentState(state: RuntimeSheetDocumentState): SearSheetDocumentFile;
/** Restores all base and optional-owned Sheet document modules. */
declare function deserializeRuntimeSheetDocumentState(file: Parameters<typeof deserializeSheetDocumentState>[0]): RuntimeSheetDocumentState;
type ChartPrimitive = {
	readonly kind: "path";
	readonly points: readonly (readonly [
		number,
		number
	])[];
	readonly closed: boolean;
	readonly fill: string | null;
	readonly stroke: string | null;
	/** Stroke width in logical document units. */
	readonly width: number;
} | {
	readonly kind: "text";
	readonly text: string;
	/** Horizontal position in logical document coordinates. */
	readonly x: number;
	/** Vertical position in logical document coordinates. */
	readonly y: number;
	/** Resolved text fill color. */
	readonly color: string;
	readonly align: "left" | "center" | "right";
	readonly size: number;
};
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
declare abstract class SheetChartRenderer {
	static readonly symbol: unique symbol;
	/** Draws one chart through host-neutral contracts. */
	abstract draw(input: SheetChartRenderInput): void;
}
type RuntimeSheetEditorConfiguration = Omit<SheetEditorConfiguration, "sheetState"> & {
	readonly sheetState: RuntimeSheetDocumentState;
	readonly chartRenderer?: new (...args: never[]) => SheetChartRenderer;
};
interface WorkbookSheetEditorFactoryInput {
	readonly sheetId: WorkbookSheetId;
	readonly configuration: SheetEditorConfiguration;
}
type WorkbookSheetEditorFactory = (input: WorkbookSheetEditorFactoryInput) => SheetEditor;
interface WorkbookEditorConfiguration extends Omit<WorkbookRuntimeConfiguration, "adapters" | "sheetClientFactory"> {
	readonly adapters: SheetEditorAdapters;
	readonly viewport?: {
		readonly width: number;
		readonly height: number;
	};
	readonly sheetViews?: SheetEditorConfiguration["viewExtensions"];
	readonly sheetEditorFactory?: WorkbookSheetEditorFactory;
}
type RuntimeWorkbookEditorConfiguration = Omit<WorkbookEditorConfiguration, "documentState"> & Pick<RuntimeSheetEditorConfiguration, "chartRenderer"> & {
	readonly documentState: WorkbookDocumentState<RuntimeSheetDocumentState>;
};
/** Mounts each Workbook Sheet through the optional Sheet factory. */
declare function createRuntimeWorkbookEditor(options: RuntimeWorkbookEditorConfiguration): WorkbookEditor;
type ImportedSheetState = SheetDocumentState & {
	readonly charts?: Record<string, SheetChartDefinition>;
	readonly pivotTables?: Record<string, PivotTableDefinition>;
	readonly cellDataVisuals?: CellDataVisualMatrix;
};
interface ExcelImportInput {
	readonly bytes: Uint8Array | ArrayBuffer;
	readonly workbookId: string;
}
/** Builds an independent document ready to pass to a Workbook editor. */
export declare function importExcelWorkbook({ bytes, workbookId, }: ExcelImportInput): WorkbookDocumentState<ImportedSheetState>;
type ExcelWorkbookFile = ReturnType<typeof serializeWorkbookDocumentState>;
/** Accepts the durable workbook JSON, including the optional optional module payloads. */
export declare function exportExcelWorkbook(file: ExcelWorkbookFile): Uint8Array;

export {
	createRuntimeSheetDocumentStateExportRegistry as createSheetDocumentStateExportRegistry,
	createRuntimeWorkbookEditor as createWorkbookEditor,
	deserializeRuntimeSheetDocumentState as deserializeSheetDocumentState,
	serializeRuntimeSheetDocumentState as serializeSheetDocumentState,
};

export {};
