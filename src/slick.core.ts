/**
 * Contains core SlickGrid classes.
 * @module Core
 * @namespace Slick
 */

import type {
  AnyFunction,
  Column,
  ColumnDockingLayout,
  CSSStyleDeclarationWritable,
  DockedColumn,
  DockedRow,
  DragRange,
  DockingOption,
  DockingRow,
  DockingSide,
  EditController,
  ElementEventListener,
  Handler,
  InferDOMType,
  MergeTypes,
  PinnedRows,
  RowDockingLayout,
  RowReference,
  StickyRows,
} from './models/index.js';
import type { SlickGrid } from './slick.grid.js';

export interface BasePubSub {
  publish<ArgType = any>(_eventName: string | any, _data?: ArgType): any;
  subscribe<ArgType = any>(_eventName: string | Function, _callback: (data: ArgType) => void): any;
}

/**
 * An event object for passing data to event handlers and letting them control propagation.
 * <p>This is pretty much identical to how W3C and jQuery implement events.</p>
 * @class EventData
 * @constructor
 */
export class SlickEventData<ArgType = any> {
  protected _isPropagationStopped = false;
  protected _isImmediatePropagationStopped = false;
  protected _isDefaultPrevented = false;
  protected returnValues: string[] = [];
  protected returnValue: any = undefined;
  protected _eventTarget?: EventTarget | null;
  protected nativeEvent?: Event | null;
  protected arguments_?: ArgType;

  // public props that can be optionally pulled from the provided Event in constructor
  // they are all optional props because it really depends on the type of Event provided (KeyboardEvent, MouseEvent, ...)
  readonly altKey?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly shiftKey?: boolean;
  readonly key?: string;
  readonly keyCode?: number;
  readonly clientX?: number;
  readonly clientY?: number;
  readonly offsetX?: number;
  readonly offsetY?: number;
  readonly pageX?: number;
  readonly pageY?: number;
  readonly bubbles?: boolean;
  readonly target?: HTMLElement;
  readonly type?: string;
  readonly which?: number;
  readonly x?: number;
  readonly y?: number;

  get defaultPrevented() {
    return this._isDefaultPrevented;
  }

  constructor(protected event?: Event | null, protected args?: ArgType) {
    this.nativeEvent = event;
    this.arguments_ = args;

    // when we already have an event, we want to keep some of the event properties
    // looping through some props is the only way to keep and sync these properties to the returned EventData
    if (event) {
      [
        'altKey', 'ctrlKey', 'metaKey', 'shiftKey', 'key', 'keyCode',
        'clientX', 'clientY', 'offsetX', 'offsetY', 'pageX', 'pageY',
        'bubbles', 'target', 'type', 'which', 'x', 'y'
      ].forEach(key => (this as any)[key] = event[key as keyof Event]);
    }
    this._eventTarget = this.nativeEvent ? this.nativeEvent.target : undefined;
  }

  /**
   * Stops event from propagating up the DOM tree.
   * @method stopPropagation
   */
  stopPropagation() {
    this._isPropagationStopped = true;
    this.nativeEvent?.stopPropagation();
  }

  /**
   * Returns whether stopPropagation was called on this event object.
   * @method isPropagationStopped
   * @return {Boolean}
   */
  isPropagationStopped() {
    return this._isPropagationStopped;
  }

  /**
   * Prevents the rest of the handlers from being executed.
   * @method stopImmediatePropagation
   */
  stopImmediatePropagation() {
    this._isImmediatePropagationStopped = true;
    if (this.nativeEvent) {
      this.nativeEvent.stopImmediatePropagation();
    }
  };

  /**
   * Returns whether stopImmediatePropagation was called on this event object.\
   * @method isImmediatePropagationStopped
   * @return {Boolean}
   */
  isImmediatePropagationStopped() {
    return this._isImmediatePropagationStopped;
  };

  getNativeEvent<E extends Event>() {
    return this.nativeEvent as E;
  }

  preventDefault() {
    if (this.nativeEvent) {
      this.nativeEvent.preventDefault();
    }
    this._isDefaultPrevented = true;
  }

  isDefaultPrevented() {
    if (this.nativeEvent) {
      return this.nativeEvent.defaultPrevented;
    }
    return this._isDefaultPrevented;
  }

  addReturnValue(value: any) {
    this.returnValues.push(value);
    if (this.returnValue === undefined && value !== undefined) {
      this.returnValue = value;
    }
  }

  getReturnValue() {
    return this.returnValue;
  }

  getArguments() {
    return this.arguments_;
  }
}

/**
 * A simple publisher-subscriber implementation.
 * @class Event
 * @constructor
 */
export class SlickEvent<ArgType = any> {
  protected _handlers: Handler<ArgType>[] = [];
  protected _pubSubService?: BasePubSub;

  get subscriberCount() {
    return this._handlers.length;
  }

  /**
   * Constructor
   * @param {String} [eventName] - event name that could be used for dispatching CustomEvent (when enabled)
   * @param {BasePubSub} [pubSubService] - event name that could be used for dispatching CustomEvent (when enabled)
   */
  constructor(protected readonly eventName?: string, protected readonly pubSub?: BasePubSub) {
    this._pubSubService = pubSub;
  }

  /**
   * Adds an event handler to be called when the event is fired.
   * <p>Event handler will receive two arguments - an <code>EventData</code> and the <code>data</code>
   * object the event was fired with.<p>
   * @method subscribe
   * @param {Function} fn - Event handler.
   */
  subscribe(fn: Handler<ArgType>) {
    this._handlers.push(fn);
  }

  /**
   * Removes an event handler added with <code>subscribe(fn)</code>.
   * When called without any argument, every handler is removed (e.g. when the object raising the event is destroyed).
   * Only remove every handler of an event owned by the caller, use a <code>SlickEventHandler</code> for the events of other objects.
   * @method unsubscribe
   * @param {Function} [fn] - Event handler to be removed, omit it to remove every handler.
   */
  unsubscribe(fn?: Handler<ArgType>) {
    // check the arguments count, so that passing a handler reference that was never assigned remains a no-op
    if (arguments.length === 0) {
      this._handlers = [];
      return;
    }
    for (let i = this._handlers.length - 1; i >= 0; i--) {
      if (this._handlers[i] === fn) {
        this._handlers.splice(i, 1);
      }
    }
  }

  /**
   * Fires an event notifying all subscribers.
   * Handlers unsubscribed while notifying are not called, handlers subscribed while notifying are only called on the next notify.
   * @method notify
   * @param {Object} args Additional data object to be passed to all handlers.
   * @param {EventData} [event] - An <code>EventData</code> object to be passed to all handlers.
   *      For DOM events, an existing W3C event object can be passed in.
   * @param {Object} [scope] - The scope ("this") within which the handler will be executed.
   *      If not specified, the scope will be set to the <code>Event</code> instance.
   */
  notify(args: ArgType, evt?: SlickEventData<ArgType> | Event | MergeTypes<SlickEventData<ArgType>, Event> | null, scope?: any) {
    const sed: SlickEventData = evt instanceof SlickEventData
      ? evt
      : new SlickEventData(evt, args);
    scope = scope || this;

    // loop over a copy, so a handler unsubscribing itself (e.g. by destroying its plugin) doesn't make the next handler be skipped
    const handlers = this._handlers.slice();
    for (let i = 0; i < handlers.length && !(sed.isPropagationStopped() || sed.isImmediatePropagationStopped()); i++) {
      if (this._handlers.includes(handlers[i])) {
        const returnValue = handlers[i].call(scope, sed, args);
        sed.addReturnValue(returnValue);
      }
    }

    // user can optionally add a global PubSub Service which makes it easy to publish/subscribe to events
    if (typeof this._pubSubService?.publish === 'function' && this.eventName) {
      const ret = this._pubSubService.publish<{ args: ArgType; eventData?: SlickEventData<ArgType>; nativeEvent?: Event; }>(this.eventName, { args, eventData: sed });
      sed.addReturnValue(ret);
    }
    return sed;
  }

  setPubSubService(pubSub: BasePubSub) {
    this._pubSubService = pubSub;
  }
}

export class SlickEventHandler {
  protected handlers: Array<{ event: SlickEvent; handler: Handler<any>; }> = [];

  subscribe<T = any>(event: SlickEvent<T>, handler: Handler<T>) {
    this.handlers.push({ event, handler });
    event.subscribe(handler);

    return this as SlickEventHandler;  // allow chaining
  }

  unsubscribe<T = any>(event: SlickEvent<T>, handler: Handler<T>) {
    let i = this.handlers.length;
    while (i--) {
      if (this.handlers[i].event === event &&
        this.handlers[i].handler === handler) {
        this.handlers.splice(i, 1);
        event.unsubscribe(handler);
        return;
      }
    }

    return this as SlickEventHandler;  // allow chaining
  }

  unsubscribeAll() {
    let i = this.handlers.length;
    while (i--) {
      this.handlers[i].event.unsubscribe(this.handlers[i].handler);
    }
    this.handlers = [];

    return this as SlickEventHandler;  // allow chaining
  }
}

/**
 * A structure containing a range of cells.
 * @class Range
 * @constructor
 * @param fromRow {Integer} Starting row.
 * @param fromCell {Integer} Starting cell.
 * @param toRow {Integer} Optional. Ending row. Defaults to <code>fromRow</code>.
 * @param toCell {Integer} Optional. Ending cell. Defaults to <code>fromCell</code>.
 */
export class SlickRange {
  fromRow: number;
  fromCell: number;
  toCell: number;
  toRow: number;

  constructor(fromRow: number, fromCell: number, toRow?: number, toCell?: number) {
    if (toRow === undefined && toCell === undefined) {
      toRow = fromRow;
      toCell = fromCell;
    }

    /**
     * @property fromRow
     * @type {Integer}
     */
    this.fromRow = Math.min(fromRow, toRow as number);

    /**
     * @property fromCell
     * @type {Integer}
     */
    this.fromCell = Math.min(fromCell, toCell as number);

    /**
     * @property toCell
     * @type {Integer}
     */
    this.toCell = Math.max(fromCell, toCell as number);

    /**
     * @property toRow
     * @type {Integer}
     */
    this.toRow = Math.max(fromRow, toRow as number);
  }


  /**
   * Returns whether a range represents a single row.
   * @method isSingleRow
   * @return {Boolean}
   */
  isSingleRow() {
    return this.fromRow === this.toRow;
  }

  /**
   * Returns whether a range represents a single cell.
   * @method isSingleCell
   * @return {Boolean}
   */
  isSingleCell() {
    return this.fromRow === this.toRow && this.fromCell === this.toCell;
  }

  /**
   * Row Count.
   * @method rowCount
   * @return {Number}
   */
  rowCount() {
    return this.toRow - this.fromRow + 1;
  }

  /**
   * Cell Count.
   * @method cellCount
   * @return {Number}
   */
  cellCount() {
    return this.toCell - this.fromCell + 1;
  }

  /**
   * Returns whether a range contains a given cell.
   * @method contains
   * @param row {Integer}
   * @param cell {Integer}
   * @return {Boolean}
   */
  contains(row: number, cell: number) {
    return row >= this.fromRow && row <= this.toRow &&
      cell >= this.fromCell && cell <= this.toCell;
  }

  /**
   * Returns a readable representation of a range.
   * @method toString
   * @return {String}
   */
  toString() {
    if (this.isSingleCell()) {
      return `(${this.fromRow}:${this.fromCell})`;
    }
    else {
      return `(${this.fromRow}:${this.fromCell} - ${this.toRow}:${this.toCell})`;
    }
  };
}

/**
 * A structure containing a range of cells to copy to.
 * @class SlickCopyRange
 * @constructor
 * @param fromRow {Integer} Starting row.
 * @param fromCell {Integer} Starting cell.
 * @param rowCount {Integer} Row Count.
 * @param cellCount {Integer} Cell Count.
 */
export class SlickCopyRange {
  fromRow: number;
  fromCell: number;
  rowCount: number;
  cellCount: number;

  constructor(fromRow: number, fromCell: number, rowCount: number, cellCount: number) {
    this.fromRow = fromRow;
    this.fromCell = fromCell;
    this.rowCount = rowCount;
    this.cellCount = cellCount;
  }

}

/**
 * Create a handle element for Excel style drag-replace
 * @class DragExtendHandle
 * @constructor
 * @param gridUid {String} string UID of parent grid
 */
export class SlickDragExtendHandle {
  id: string;
  cssClass = 'slick-drag-replace-handle';
  hoverCssClass = 'slick-drag-replace-handle-hover';

  constructor(gridUid: string) {
    this.id = `${gridUid}_drag_replace_handle`;
  }

  removeEl() {
    document.getElementById(this.id)?.remove();
  }

  createEl(activeCellNode: any, showDragHandle: boolean | 'hover' = true) {
    if (activeCellNode) {
      const dragReplaceEl = document.createElement("div");
      dragReplaceEl.classList.add("slick-drag-replace-handle");
      if (showDragHandle === 'hover') {
        dragReplaceEl.classList.add(this.hoverCssClass);
      }
      dragReplaceEl.id = this.id;
      activeCellNode.appendChild(dragReplaceEl);
    }
  }
}

/**
 * A base class that all special / non-data rows (like Group and GroupTotals) derive from.
 * @class NonDataItem
 * @constructor
 */
export class SlickNonDataItem {
  __nonDataRow = true;
}


/**
 * Information about a group of rows.
 * @class Group
 * @extends Slick.NonDataItem
 * @constructor
 */
export class SlickGroup extends SlickNonDataItem {
  __group = true;

  /**
   * Grouping level, starting with 0.
   * @property level
   * @type {Number}
   */
  level = 0;

  /**
   * Number of rows in the group.
   * @property count
   * @type {Integer}
   */
  count = 0;

  /**
   * Grouping value.
   * @property value
   * @type {Object}
   */
  value = null;

  /**
   * Formatted display value of the group.
   * @property title
   * @type {String}
   */
  title: string | null = null;

  /**
   * Whether a group is collapsed.
   * @property collapsed
   * @type {Boolean}
   */
  collapsed: boolean | number = false;

  /**
   * Whether a group selection checkbox is checked.
   * @property selectChecked
   * @type {Boolean}
   */
  selectChecked = false;

  /**
   * GroupTotals, if any.
   * @property totals
   * @type {GroupTotals}
   */
  totals: SlickGroupTotals = null as any;

  /**
   * Rows that are part of the group.
   * @property rows
   * @type {Array}
   */
  rows: any[] = [];

  /**
   * Sub-groups that are part of the group.
   * @property groups
   * @type {Array}
   */
  groups: any[] = null as any;

  /**
   * A unique key used to identify the group.  This key can be used in calls to DataView
   * collapseGroup() or expandGroup().
   * @property groupingKey
   * @type {Object}
   */
  groupingKey: any = null;

  constructor() {
    super();
  }
  /**
   * Compares two Group instances.
   * @method equals
   * @return {Boolean}
   * @param group {Group} Group instance to compare to.
   */
  equals(group: SlickGroup): boolean {
    return this.value === group.value &&
      this.count === group.count &&
      this.collapsed === group.collapsed &&
      this.title === group.title;
  };
}

/**
 * Information about group totals.
 * An instance of GroupTotals will be created for each totals row and passed to the aggregators
 * so that they can store arbitrary data in it.  That data can later be accessed by group totals
 * formatters during the display.
 * @class GroupTotals
 * @extends Slick.NonDataItem
 * @constructor
 */
export class SlickGroupTotals extends SlickNonDataItem {
  __groupTotals = true;

  /**
   * Parent Group.
   * @param group
   * @type {Group}
   */
  group: SlickGroup = null as any;

  /**
   * Whether the totals have been fully initialized / calculated.
   * Will be set to false for lazy-calculated group totals.
   * @param initialized
   * @type {Boolean}
   */
  initialized = false;

  constructor() {
    super();
  }
}

/**
 * A locking helper to track the active edit controller and ensure that only a single controller
 * can be active at a time.  This prevents a whole class of state and validation synchronization
 * issues.  An edit controller (such as SlickGrid) can query if an active edit is in progress
 * and attempt a commit or cancel before proceeding.
 * @class EditorLock
 * @constructor
 */
export class SlickEditorLock {
  activeEditController: any = null;

  /**
   * Returns true if a specified edit controller is active (has the edit lock).
   * If the parameter is not specified, returns true if any edit controller is active.
   * @method isActive
   * @param editController {EditController}
   * @return {Boolean}
   */
  isActive(editController?: EditController): boolean {
    return (editController ? this.activeEditController === editController : this.activeEditController !== null);
  };

  /**
   * Sets the specified edit controller as the active edit controller (acquire edit lock).
   * If another edit controller is already active, and exception will be throw new Error(.
   * @method activate
   * @param editController {EditController} edit controller acquiring the lock
   */
  activate(editController: EditController) {
    if (editController === this.activeEditController) { // already activated?
      return;
    }
    if (this.activeEditController !== null) {
      throw new Error(`Slick.EditorLock.activate: an editController is still active, can't activate another editController`);
    }
    if (!editController.commitCurrentEdit) {
      throw new Error('Slick.EditorLock.activate: editController must implement .commitCurrentEdit()');
    }
    if (!editController.cancelCurrentEdit) {
      throw new Error('Slick.EditorLock.activate: editController must implement .cancelCurrentEdit()');
    }
    this.activeEditController = editController;
  };

  /**
   * Unsets the specified edit controller as the active edit controller (release edit lock).
   * If the specified edit controller is not the active one, an exception will be throw new Error(.
   * @method deactivate
   * @param editController {EditController} edit controller releasing the lock
   */
  deactivate(editController: EditController) {
    if (!this.activeEditController) {
      return;
    }
    if (this.activeEditController !== editController) {
      throw new Error('Slick.EditorLock.deactivate: specified editController is not the currently active one');
    }
    this.activeEditController = null;
  };

  /**
   * Attempts to commit the current edit by calling "commitCurrentEdit" method on the active edit
   * controller and returns whether the commit attempt was successful (commit may fail due to validation
   * errors, etc.).  Edit controller's "commitCurrentEdit" must return true if the commit has succeeded
   * and false otherwise.  If no edit controller is active, returns true.
   * @method commitCurrentEdit
   * @return {Boolean}
   */
  commitCurrentEdit(): boolean {
    return (this.activeEditController ? this.activeEditController.commitCurrentEdit() : true);
  };

  /**
   * Attempts to cancel the current edit by calling "cancelCurrentEdit" method on the active edit
   * controller and returns whether the edit was successfully cancelled.  If no edit controller is
   * active, returns true.
   * @method cancelCurrentEdit
   * @return {Boolean}
   */
  cancelCurrentEdit(): boolean {
    return (this.activeEditController ? this.activeEditController.cancelCurrentEdit() : true);
  };
}

function regexSanitizer(dirtyHtml: string) {
  return dirtyHtml.replace(/(\b)(on[a-z]+)(\s*)=|javascript:([^>]*)[^>]*|(<\s*)(\/*)script([<>]*).*(<\s*)(\/*)script(>*)|(&lt;)(\/*)(script|script defer)(.*)(&gt;|&gt;">)/gi, '');
}

/**
 * A simple binding event service to keep track of all JavaScript events with callback listeners,
 * it allows us to unbind event(s) and their listener(s) by calling a simple unbind method call.
 * Unbinding is a necessary step to make sure that all event listeners are removed to avoid memory leaks when destroing the grid
 */
export class BindingEventService {
  protected _boundedEvents: ElementEventListener[] = [];

  getBoundedEvents() {
    return this._boundedEvents;
  }

  destroy() {
    this.unbindAll();
  }

  /** Bind an event listener to any element */
  bind(element: Element | Window | Document | Array<Element>, eventName: string, listener: EventListenerOrEventListenerObject, options?: boolean | AddEventListenerOptions, groupName = '') {
    if (Array.isArray(element)) {
      element.forEach((item) => this.bind(item, eventName, listener, options, groupName));
    } else if (element) {
      const eventOptions = typeof options === 'boolean' ? { capture: options } : options;
      element.addEventListener(eventName, listener, eventOptions);
      this._boundedEvents.push({ element, eventName, listener, options: eventOptions, groupName });
    }
  }

  /** Unbind all will remove every every event handlers that were bounded earlier */
  unbind(
    element: Element | Window | Document,
    eventName: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions
  ) {
    if (element?.removeEventListener) {
      element.removeEventListener(eventName, listener, options);
    }
  }

  unbindByEventName(element: Element | Window | Document, eventName: string) {
    const boundedEvent = this._boundedEvents.find(e => e.element === element && e.eventName === eventName);
    if (boundedEvent) {
      this.unbind(boundedEvent.element, boundedEvent.eventName, boundedEvent.listener, boundedEvent.options);
    }
  }

  /**
   * Unbind all event listeners that were bounded, optionally provide a group name to unbind all listeners assigned to that specific group only.
   */
  unbindAll(groupName?: string | string[]) {
    if (groupName) {
      const groupNames = Array.isArray(groupName) ? groupName : [groupName];

      // unbind only the bounded event with a specific group
      // Note: we need to loop in reverse order to avoid array reindexing (causing index offset) after a splice is called
      for (let i = this._boundedEvents.length - 1; i >= 0; --i) {
        const boundedEvent = this._boundedEvents[i];
        if (groupNames.some(g => g === boundedEvent.groupName)) {
          const { element, eventName, listener, options } = boundedEvent;
          this.unbind(element, eventName, listener, options);
          this._boundedEvents.splice(i, 1);
        }
      }
    } else {
      // unbind everything
      while (this._boundedEvents.length > 0) {
        const boundedEvent = this._boundedEvents.pop() as ElementEventListener;
        const { element, eventName, listener, options } = boundedEvent;
        this.unbind(element, eventName, listener, options);
      }
    }
  }
}

export class Utils {
  /** Give a keyboard-opened menu the same cell anchor as a pointer-opened menu. */
  static createKeyboardCellMenuEvent(
    grid: SlickGrid, event: SlickEventData, row: number, cell: number, allowEnter = false
  ): MouseEvent | undefined {
    const shortcut = event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10');
    if ((!shortcut && !(allowEnter && event.key === 'Enter' && !event.shiftKey)) ||
        event.altKey || event.ctrlKey || event.metaKey || grid.getEditorLock().isActive()) {
      return;
    }
    const node = grid.getCellNode(row, cell);
    if (!node || (event.target && event.target !== node && node.contains(event.target))) {
      return;
    }
    const { left, bottom } = node.getBoundingClientRect();
    const menuEvent = new MouseEvent('contextmenu', { clientX: left, clientY: bottom, cancelable: true });
    Object.defineProperty(menuEvent, 'target', { value: node });
    event.preventDefault();
    event.stopImmediatePropagation();
    return menuEvent;
  }

  /** Enable keyboard interaction on a menu opened from a grid cell or another menu. */
  static focusCellMenu(
    menu: HTMLElement,
    origin: { grid: SlickGrid; row: number; cell: number },
    close: (event: SlickEventData) => void,
    parentItem?: HTMLElement,
  ): void {
    const items = Array.from(menu.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([aria-disabled="true"]):not([aria-hidden="true"])'
    ));
    const doc = menu.ownerDocument;
    const restoreCellFocus = () => {
      if (doc.activeElement === doc.body) {
        origin.grid.getCellNode(origin.row, origin.cell)?.focus({ preventScroll: true });
      }
    };
    for (const item of items) {
      item.tabIndex = -1;
    }
    menu.tabIndex = -1;
    menu.addEventListener('keydown', (event) => {
      const active = doc.activeElement as HTMLElement;
      const index = items.indexOf(active);
      let next: HTMLElement | undefined;
      switch (event.key) {
        case 'ArrowDown':
          next = items[(index + 1) % items.length];
          break;
        case 'ArrowUp':
          next = index <= 0 ? items.at(-1) : items[index - 1];
          break;
        case 'Home':
          next = items[0];
          break;
        case 'End':
          next = items.at(-1);
          break;
        case 'ArrowRight':
          if (index < 0 || !active.hasAttribute('aria-haspopup')) {
            return;
          }
          active.click();
          break;
        case 'Enter':
        case ' ':
          if (index < 0) {
            return; // preserve native activation on the close button
          }
          active.click();
          restoreCellFocus();
          break;
        case 'ArrowLeft':
          if (!parentItem) {
            return;
          }
          menu.remove();
          parentItem.focus({ preventScroll: true });
          break;
        case 'Escape':
        case 'Tab':
          close(new SlickEventData(event));
          restoreCellFocus();
          if (event.key === 'Tab') {
            return; // continue native tab navigation from the grid cell
          }
          break;
        default:
          return;
      }
      event.preventDefault();
      event.stopPropagation();
      next?.focus();
    });
    (items[0] ?? menu).focus({ preventScroll: true });
  }

  // jQuery's extend
  private static getProto = Object.getPrototypeOf;
  private static class2type: any = {};
  private static toString = Utils.class2type.toString;
  private static hasOwn = Utils.class2type.hasOwnProperty;
  private static fnToString = Utils.hasOwn.toString;
  private static ObjectFunctionString = Utils.fnToString.call(Object);
  public static storage = {
    // https://stackoverflow.com/questions/29222027/vanilla-alternative-to-jquery-data-function-any-native-javascript-alternati
    _storage: new WeakMap(),
    // eslint-disable-next-line object-shorthand
    put: function (element: any, key: string, obj: any) {
      if (!this._storage.has(element)) {
        this._storage.set(element, new Map());
      }
      this._storage.get(element).set(key, obj);
    },
    // eslint-disable-next-line object-shorthand
    get: function (element: any, key: string) {
      const el = this._storage.get(element);
      if (el) {
        return el.get(key);
      }
      return null;
    },
    // eslint-disable-next-line object-shorthand
    remove: function (element: any, key: string) {
      const ret = this._storage.get(element).delete(key);
      if (!(this._storage.get(element).size === 0)) {
        this._storage.delete(element);
      }
      return ret;
    }
  };

  public static isFunction(obj: any) {
    return typeof obj === 'function' && typeof obj.nodeType !== 'number' && typeof obj.item !== 'function';
  }

  public static isPlainObject(obj: any) {
    if (!obj || Utils.toString.call(obj) !== '[object Object]') {
      return false;
    }

    const proto = Utils.getProto(obj);
    if (!proto) {
      return true;
    }
    const Ctor = Utils.hasOwn.call(proto, 'constructor') && proto.constructor;
    return typeof Ctor === 'function' && Utils.fnToString.call(Ctor) === Utils.ObjectFunctionString;
  }

  public static calculateAvailableSpace(element: HTMLElement) {
    let bottom = 0, top = 0, left = 0, right = 0;

    const windowHeight = window.innerHeight || 0;
    const windowWidth = window.innerWidth || 0;
    const scrollPosition = Utils.windowScrollPosition();
    const pageScrollTop = scrollPosition.top;
    const pageScrollLeft = scrollPosition.left;
    const elmOffset = Utils.offset(element);

    if (elmOffset) {
      const elementOffsetTop = elmOffset.top || 0;
      const elementOffsetLeft = elmOffset.left || 0;
      top = elementOffsetTop - pageScrollTop;
      bottom = windowHeight - (elementOffsetTop - pageScrollTop);
      left = elementOffsetLeft - pageScrollLeft;
      right = windowWidth - (elementOffsetLeft - pageScrollLeft);
    }

    return { top, bottom, left, right };
  }

  public static extend<T = any>(...args: any[]): T {
    let options, name, src, copy, copyIsArray, clone,
      target = args[0],
      i = 1,
      deep = false;
    const length = args.length;

    if (typeof target === 'boolean') {
      deep = target;
      target = args[i] || {};
      i++;
    } else {
      target = target || {};
    }
    if (typeof target !== 'object' && !Utils.isFunction(target)) {
      target = {};
    }
    if (i === length) {
      target = this;
      i--;
    }
    for (; i < length; i++) {
      if (Utils.isDefined(options = args[i])) {
        for (name in options) {
          copy = options[name];
          if (name === '__proto__' || target === copy) {
            continue;
          }
          if (deep && copy && (Utils.isPlainObject(copy) ||
            (copyIsArray = Array.isArray(copy)))) {
            src = target[name];
            if (copyIsArray && !Array.isArray(src)) {
              clone = [];
            } else if (!copyIsArray && !Utils.isPlainObject(src)) {
              clone = {};
            } else {
              clone = src;
            }
            copyIsArray = false;
            target[name] = Utils.extend(deep, clone, copy);
          } else if (copy !== undefined) {
            target[name] = copy;
          }
        }
      }
    }
    return target as T;
  }

  /**
   * Create a DOM Element with any optional attributes or properties.
   * It will only accept valid DOM element properties that `createElement` would accept.
   * For example: `createDomElement('div', { className: 'my-css-class' })`,
   * for style or dataset you need to use nested object `{ style: { display: 'none' }}
   * The last argument is to optionally append the created element to a parent container element.
   * @param {String} tagName - html tag
   * @param {Object} options - element properties
   * @param {[HTMLElement]} appendToParent - parent element to append to
   */
  public static createDomElement<T extends keyof HTMLElementTagNameMap, K extends keyof HTMLElementTagNameMap[T]>(
    tagName: T,
    elementOptions?: null | { [P in K]: InferDOMType<HTMLElementTagNameMap[T][P]> },
    appendToParent?: Element
  ): HTMLElementTagNameMap[T] {
    const elm = document.createElement<T>(tagName);

    if (elementOptions) {
      Object.keys(elementOptions).forEach((elmOptionKey) => {
        if (elmOptionKey === 'innerHTML') {
          console.warn(`[SlickGrid] For better CSP (Content Security Policy) support, do not use "innerHTML" directly in "createDomElement('${tagName}', { innerHTML: 'some html'})"` +
            `, it is better as separate assignment: "const elm = createDomElement('span'); elm.innerHTML = 'some html';"`);
        }

        const elmValue = elementOptions[elmOptionKey as keyof typeof elementOptions];
        if (typeof elmValue === 'object') {
          Object.assign(elm[elmOptionKey as K] as object, elmValue);
        } else {
          elm[elmOptionKey as K] = (elementOptions as any)[elmOptionKey as keyof typeof elementOptions];
        }
      });
    }
    if (appendToParent?.appendChild) {
      appendToParent.appendChild(elm);
    }
    return elm;
  }

  /**
   * From any input provided, return the HTML string (when a string is provided, it will be returned "as is" but when it's a number it will be converted to string)
   * When detecting HTMLElement/DocumentFragment, we can also specify which HTML type to retrieve innerHTML or outerHTML.
   * We can get the HTML by looping through all fragment `childNodes`
   * @param {DocumentFragment | HTMLElement | string | number} input
   * @param {'innerHTML' | 'outerHTML'} [type] - when the input is a DocumentFragment or HTMLElement, which type of HTML do you want to return? 'innerHTML' or 'outerHTML'
   * @returns {String}
   */
  public static getHtmlStringOutput(input: DocumentFragment | HTMLElement | string | number, type: 'innerHTML' | 'outerHTML' = 'innerHTML'): string {
    if (input instanceof DocumentFragment) {
      // a DocumentFragment doesn't have innerHTML/outerHTML, but we can loop through all children and concatenate them all to an HTML string
      return [].map.call(input.childNodes, (x: HTMLElement) => x[type]).join('') || input.textContent || '';
    } else if (input instanceof HTMLElement) {
      return input[type];
    }
    return String(input); // reaching this line means it's already a string (or number) so just return it as string
  }

  public static emptyElement<T extends Element = Element>(element?: T | null): T | undefined | null {
    while (element?.firstChild) {
      element.firstChild.remove();
    }
    return element;
  }

  /**
   * Accepts string containing the class or space-separated list of classes, and
   * returns list of individual classes.
   * Method properly takes into account extra whitespaces in the `className`
   * e.g.: " class1    class2   " => will result in `['class1', 'class2']`.
   * @param {String} className - space separated list of class names
   */
  public static classNameToList(className = ''): string[] {
    return className.split(' ').filter(cls => cls);
  }

  public static innerSize(elm: HTMLElement, type: 'height' | 'width') {
    let size = 0;

    if (elm) {
      const clientSize = type === 'height' ? 'clientHeight' : 'clientWidth';
      const sides = type === 'height' ? ['top', 'bottom'] : ['left', 'right'];
      size = elm[clientSize];
      for (const side of sides) {
        const sideSize = (parseFloat(Utils.getElementProp(elm, `padding-${side}`) || '') || 0);
        size -= sideSize;
      }
    }
    return size;
  }

  /**
   * Gives an element that acts as a button (`role="button"`) the keyboard behaviour of a native button:
   * Enter and Space, plus any `extraKeys`, click it. Call it from a `keydown` listener.
   * @returns `true` when the key clicked the element, the event is then consumed (default prevented, propagation stopped)
   */
  public static clickOnActivationKey(e: KeyboardEvent, element: HTMLElement, extraKeys: string[] = []): boolean {
    if (e.key === 'Enter' || e.key === ' ' || extraKeys.includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();
      element.click();
      return true;
    }
    return false;
  }

  public static isDefined<T>(value: T | undefined | null): value is T {
    return <T>value !== undefined && <T>value !== null && <T>value !== '';
  }

  /** Returns a copy of `incoming` when it is given, otherwise a copy of `current` (or an empty list). */
  public static replaceList<T>(incoming: T[] | undefined, current?: T[]): T[] {
    return incoming !== undefined ? [...incoming] : [...(current ?? [])];
  }

  public static getElementProp(elm: HTMLElement & { getComputedStyle?: () => CSSStyleDeclaration }, property: string) {
    if (elm?.getComputedStyle) {
      return window.getComputedStyle(elm, null).getPropertyValue(property);
    }
    return null;
  }

  /**
   * Get the function details (param & body) of a function.
   * It supports regular function and also ES6 arrow functions
   * @param {Function} fn - function to analyze
   * @param {Boolean} [addReturn] - when using ES6 function as single liner, we could add the missing `return ...`
   * @returns
   */
  public static getFunctionDetails(fn: AnyFunction, addReturn = true) {
    let isAsyncFn = false;

    const getFunctionBody = (func: AnyFunction) => {
      const fnStr = func.toString();
      isAsyncFn = fnStr.includes('async ');

      // when fn is one liner arrow fn returning an object in brackets e.g. `() => ({ hello: 'world' })`
      if ((fnStr.replaceAll(' ', '').includes('=>({'))) {
        const matches = fnStr.match(/(({.*}))/g) || [];
        return matches.length >= 1 ? `return ${matches[0]!.trimStart()}` : fnStr;
      }
      const isOneLinerArrowFn = (!fnStr.includes('{') && fnStr.includes('=>'));
      const body = fnStr.substring(
        (fnStr.indexOf('{') + 1) || (fnStr.indexOf('=>') + 2),
        fnStr.includes('}') ? fnStr.lastIndexOf('}') : fnStr.length
      );
      if (addReturn && isOneLinerArrowFn && !body.startsWith('return')) {
        return 'return ' + body.trimStart(); // add the `return ...` to the body for ES6 arrow fn
      }
      return body;
    };

    const getFunctionParams = (func: AnyFunction): string[] => {
      const STRIP_COMMENTS = /(\/\/.*$)|(\/\*[\s\S]*?\*\/)|(\s*=[^,)]*(('(?:\\'|[^'\r\n])*')|("(?:\\"|[^"\r\n])*"))|(\s*=[^,)]*))/mg;
      const ARG_NAMES = /([^\s,]+)/g;
      const fnStr = func.toString().replace(STRIP_COMMENTS, '');
      return fnStr.slice(fnStr.indexOf('(') + 1, fnStr.indexOf(')')).match(ARG_NAMES) ?? [];
    };

    return {
      params: getFunctionParams(fn),
      body: getFunctionBody(fn),
      isAsync: isAsyncFn,
    };
  }

  public static insertAfterElement(referenceNode: HTMLElement, newNode: HTMLElement) {
    referenceNode.parentNode?.insertBefore(newNode, referenceNode.nextSibling);
  }

  public static isEmptyObject(obj: any) {
    if (obj === null || obj === undefined) {
      return true;
    }
    return Object.entries(obj).length === 0;
  }

  public static noop() { }

  public static offset(el: HTMLElement | null) {
    if (!el || !el.getBoundingClientRect) {
      return undefined;
    }
    const box = el.getBoundingClientRect();
    const docElem = document.documentElement;

    return {
      top: box.top + window.pageYOffset - docElem.clientTop,
      left: box.left + window.pageXOffset - docElem.clientLeft
    };
  }

  public static windowScrollPosition() {
    return {
      left: window.pageXOffset || document.documentElement.scrollLeft || 0,
      top: window.pageYOffset || document.documentElement.scrollTop || 0,
    };
  }

  public static width(el: HTMLElement, value?: number | string): number | void {
    if (!el || !el.getBoundingClientRect) { return; }
    if (value === undefined) {
      return el.getBoundingClientRect().width;
    }
    Utils.setStyleSize(el, 'width', value);
  }

  public static height(el: HTMLElement, value?: number | string): number | void {
    if (!el) { return; }
    if (value === undefined) {
      return el.getBoundingClientRect().height;
    }
    Utils.setStyleSize(el, 'height', value);
  }

  public static setStyleSize<P extends CSSStyleDeclarationWritable>(
    el: HTMLElement,
    style: keyof P,
    val?: number | string | Function
  ): void {
    if (typeof val === 'function') {
      val = val() as number | string;
    }
    Utils.setStyles(el, { [style]: typeof val === 'string' ? val : `${val}px` } as P);
  }

  public static setStyles<T extends HTMLElement, P extends Partial<CSSStyleDeclarationWritable>>(element: T, styles: P): void {
    Object.keys(styles).forEach((key) => {
      const camelStyleKey = key as keyof P;
      const value = styles[camelStyleKey];

      // Ensure value is valid and assignable to the style property
      if (value !== undefined && value !== null) {
        (element.style as unknown as P)[camelStyleKey] = value;
      }
    });
  }

  public static contains(parent: HTMLElement, child: HTMLElement) {
    if (!parent || !child) {
      return false;
    }

    const parentList = Utils.parents(child);
    return !parentList.every((p) => {
      if (parent === p) {
        return false;
      }
      return true;
    });
  }

  public static isHidden(el: HTMLElement) {
    return el.offsetWidth === 0 && el.offsetHeight === 0;
  }

  public static parents(el: HTMLElement | ParentNode, selector?: string) {
    const parents: Array<HTMLElement | ParentNode> = [];
    const visible = selector === ':visible';
    const hidden = selector === ':hidden';

    while ((el = el.parentNode as ParentNode) && el !== document) {
      if (!el || !el.parentNode) {
        break;
      }
      if (hidden) {
        if (Utils.isHidden(el as HTMLElement)) {
          parents.push(el);
        }
      } else if (visible) {
        if (!Utils.isHidden(el as HTMLElement)) {
          parents.push(el);
        }
      } else if (!selector || (el as any).matches(selector)) {
        parents.push(el);
      }
    }
    return parents;
  }

  public static toFloat(value: string | number) {
    const x = parseFloat(value as string);
    if (isNaN(x)) {
      return 0;
    }
    return x;
  }

  public static show(el: HTMLElement | HTMLElement[], type = '') {
    if (Array.isArray(el)) {
      el.forEach((e) => e.style.display = type);
    } else {
      el.style.display = type;
    }
  }

  public static hide(el: HTMLElement | HTMLElement[]) {
    if (Array.isArray(el)) {
      el.forEach((e) => e.style.display = 'none');
    } else {
      el.style.display = 'none';
    }
  }

  public static slideUp(el: HTMLElement | HTMLElement[], callback: Function) {
    return Utils.slideAnimation(el, 'slideUp', callback);
  }

  public static slideDown(el: HTMLElement | HTMLElement[], callback: Function) {
    return Utils.slideAnimation(el, 'slideDown', callback);
  }

  public static slideAnimation(el: HTMLElement | HTMLElement[], slideDirection: 'slideDown' | 'slideUp', callback: Function) {
    if ((window as any).jQuery !== undefined) {
      (window as any).jQuery(el)[slideDirection]('fast', callback);
      return;
    }
    (slideDirection === 'slideUp') ? Utils.hide(el) : Utils.show(el);
    callback();
  }

  public static applyDefaults(targetObj: any, srcObj: any) {
    if (typeof srcObj === 'object') {
      Object.keys(srcObj).forEach(key => {
        if (Object.prototype.hasOwnProperty.call(srcObj, key) && !Object.prototype.hasOwnProperty.call(targetObj, key)) {
          targetObj[key] = srcObj[key];
        }
      });
    }
  }

  /**
   * User could optionally add PubSub Service to SlickEvent
   * When it is defined then a SlickEvent `notify()` call will also dispatch it by using the PubSub publish() method
   * @param {BasePubSub} [pubSubService]
   * @param {*} scope
   */
  public static addSlickEventPubSubWhenDefined<T = any>(pubSub?: BasePubSub, scope?: T) {
    if (pubSub) {
      for (const prop in scope) {
        if (scope[prop] instanceof SlickEvent && typeof (scope[prop] as SlickEvent).setPubSubService === 'function') {
          (scope[prop] as SlickEvent).setPubSubService(pubSub);
        }
      }
    }
  }
}

export class SelectionUtils {

  //   |---0----|---1----|---2----|---3----|---4----|---5----|
  // 0 |        |        |        |     ^  |        |        |
  //   |--------|--------|--------|--------|--------|--------|
  // 1 |        |        |        |        |        |        |
  //   |--------|--------|--------|--------|--------|--------|
  // 2 |        |        |   1    |   2    |    > h |        |
  //   |--------|--------|--------|--------|--------|--------|
  // 3 |   <    |        |   4    |   5   x|    > h |    >   |
  //   |--------|--------|--------|--------|--------|--------|
  // 4 |        |        |    > v |    > v |    > v |        |
  //   |--------|--------|--------|--------|--------|--------|
  // 5 |        |        |        |    v   |        |        |
  //   |--------|--------|--------|--------|--------|--------|
  //
  // original range (1,2,4,5) expanded one cell to right and down
  //  '> h' indicates horizontal target copy area
  //  '> v' indicates vertical target copy area
  // note bottom right (corner) cell is considered part of vertical copy area

  public static normaliseDragRange(rawRange: DragRange) {
    // depending how the range is created (drag up/down) the start row/cell may be
    // greater or less thatn the end row/cell. Create a guaranteed left/down
    // progressive range (ie. start row/cell < end row/cell)

    const rtn: DragRange = {
      start: {
        row: (rawRange.end.row ?? 0) > (rawRange.start.row ?? 0) ? rawRange.start.row : rawRange.end.row,
        cell: (rawRange.end.cell ?? 0) > (rawRange.start.cell ?? 0) ? rawRange.start.cell : rawRange.end.cell
      },
      end: {
        row: (rawRange.end.row ?? 0) > (rawRange.start.row ?? 0) ? rawRange.end.row : rawRange.start.row,
        cell: (rawRange.end.cell ?? 0) > (rawRange.start.cell ?? 0) ? rawRange.end.cell : rawRange.start.cell
      }
    };
    rtn.rowCount = (rtn.end.row ?? 0) - (rtn.start.row ?? 0) + 1;
    rtn.cellCount = (rtn.end.cell ?? 0) - (rtn.start.cell ?? 0) + 1;

    rtn.wasDraggedUp = (rawRange.end.row ?? 0) < (rawRange.start.row ?? 0);
    rtn.wasDraggedLeft = (rawRange.end.row ?? 0) < (rawRange.start.row ?? 0);

    return rtn;
  }

  public static copyRangeIsLarger(baseRange: SlickRange, copyToRange: SlickRange): boolean {
    return copyToRange.fromRow < baseRange.fromRow
      || copyToRange.fromCell < baseRange.fromCell
      || copyToRange.toRow > baseRange.toRow
      || copyToRange.toCell > baseRange.toCell
      ;
  }

  /**
   * Returns the anchor (opposite) cell to use while dragging the drag-extend handle.
   * Anchoring on the range start lets the drag shrink the range (Excel behavior), while dragging
   * past the start anchors on the range end so that it expands in the opposite direction instead.
   */
  public static normalRangeOppositeCellFromCopy(
    normalisedDragRange: DragRange,
    targetCell: { row: number; cell: number }
  ): { row: number; cell: number } {
    return {
      row: targetCell.row < (normalisedDragRange.start.row || 0)
        ? normalisedDragRange.end.row || 0
        : normalisedDragRange.start.row || 0,
      cell: targetCell.cell < (normalisedDragRange.start.cell || 0)
        ? normalisedDragRange.end.cell || 0
        : normalisedDragRange.start.cell || 0,
    };
  }

  // copy to range above or below - includes corner space target range
  public static verticalTargetRange(baseRange: SlickRange, copyToRange: SlickRange) {
    const copyUp = copyToRange.fromRow < baseRange.fromRow;
    const copyDown = copyToRange.toRow > baseRange.toRow;
    if (!copyUp && !copyDown) {
      return null;
    }
    let rtn;
    if (copyUp) {
      rtn = new Range(copyToRange.fromRow, copyToRange.fromCell, baseRange.fromRow - 1, baseRange.toCell);
    } else {
      rtn = new Range(baseRange.toRow + 1, copyToRange.fromCell, copyToRange.toRow, baseRange.toCell);
    }
    return rtn;
  }

  // copy to range left or right - excludes corner space target range
  public static horizontalTargetRange(baseRange: SlickRange, copyToRange: SlickRange) {
    const copyLeft = copyToRange.fromCell < baseRange.fromCell;
    const copyRight = copyToRange.toCell > baseRange.toCell;
    if (!copyLeft && !copyRight) {
      return null;
    }
    let rtn;
    if (copyLeft) {
      rtn = new Range(baseRange.fromRow, copyToRange.fromCell, baseRange.toRow, baseRange.fromCell - 1);
    } else {
      rtn = new Range(baseRange.fromRow, baseRange.toCell + 1, baseRange.toRow, copyToRange.toCell);
    }
    return rtn;
  }

  // copy to corner space target range
  public static cornerTargetRange(baseRange: SlickRange, copyToRange: SlickRange) {
    const copyUp = copyToRange.fromRow < baseRange.fromRow;
    const copyDown = copyToRange.toRow > baseRange.toRow;
    const copyLeft = copyToRange.fromCell < baseRange.fromCell;
    const copyRight = copyToRange.toCell > baseRange.toCell;
    if ((!copyLeft && !copyRight) || (!copyUp && !copyDown)) {
      return null;
    }
    let rtn;
    if (copyLeft) {
      if (copyUp) {
        rtn = new Range(copyToRange.fromRow, copyToRange.fromCell, baseRange.fromRow - 1, baseRange.fromCell - 1);
      } else {
        rtn = new Range(baseRange.toRow + 1, copyToRange.fromCell, copyToRange.toRow, baseRange.fromCell - 1);
      }
    } else {
      if (copyUp) {
        rtn = new Range(copyToRange.fromRow, baseRange.toCell + 1, baseRange.fromRow - 1, copyToRange.toCell);
      } else {
        rtn = new Range(baseRange.toRow + 1, baseRange.toCell + 1, copyToRange.toRow, copyToRange.toCell);
      }
    }
    return rtn;
  }

  public static copyCellsToTargetRange(baseRange: SlickRange, targetRange: SlickRange, grid: SlickGrid) {
    let fromRowOffset = 0, fromCellOffset = 0;
    const columns = grid.getVisibleColumns();
    const options = grid.getOptions();

    for (let i = 0; i < targetRange.rowCount(); i++) {
      const toRow = grid.getDataItem(targetRange.fromRow + i);
      const fromRow = grid.getDataItem(baseRange.fromRow + fromRowOffset);
      fromCellOffset = 0;

      for (let j = 0; j < targetRange.cellCount(); j++) {
        const toColDef = columns[targetRange.fromCell + j];
        const fromColDef = columns[baseRange.fromCell + fromCellOffset];

        if (!toColDef.hidden && !fromColDef.hidden) {
          let val = fromRow[fromColDef.field];
          if (options.dataItemColumnValueExtractor) {
            val = options.dataItemColumnValueExtractor(fromRow, fromColDef);
          }
          toRow[toColDef.field] = val;
        }

        fromCellOffset++;
        if (fromCellOffset >= baseRange.cellCount()) { fromCellOffset = 0; }
      }

      fromRowOffset++;
      if (fromRowOffset >= baseRange.rowCount()) { fromRowOffset = 0; }
    }
  }
}

/**
 * RowPositionIndexer - a prefix-sum index of row top positions, used by SlickGrid when variable
 * row height mode is enabled (i.e. when a `rowHeightProvider` grid option is supplied).
 *
 * `rowPos[i]` holds the virtual top pixel position of row `i` (i.e. the summed heights of all
 * preceding rows) and `rowPos[rowCount]` holds the total height of all indexed rows, which makes
 * row-to-position lookups an O(1) array read and position-to-row lookups an O(log n) binary search.
 *
 * Row indexes are expected to be 0 or greater (guaranteed by the grid core; user-provided indexes
 * are validated in the public grid methods). Rows at or beyond the indexed range extrapolate
 * linearly using the default row height, mirroring the fixed-row-height arithmetic it replaces
 * (needed for the Add-New row and `leaveSpaceForNewRows` padding).
 */
export class RowPositionIndexer {
  protected rowPos = new Float64Array(1);
  protected rowCount = 0;
  protected defaultRowHeight = 25;
  protected hint = 0;   // last binary search result; consecutive queries usually hit the same or an adjacent row

  /** Number of rows currently indexed. */
  get count(): number {
    return this.rowCount;
  }

  /**
   * Rebuilds the index by querying the height of every row. O(n) - the provided callback is
   * called once per row and must therefore be fast (a simple lookup, no DOM access).
   *
   * @param {number} rowCount - The number of rows to index.
   * @param {number} defaultRowHeight - The height used when the callback returns `undefined` and for extrapolating beyond the indexed range.
   * @param {(row: number) => number | undefined} getRowHeight - Returns the height of a row in pixels, or `undefined` to use the default.
   */
  rebuild(rowCount: number, defaultRowHeight: number, getRowHeight: (row: number) => number | undefined): void {
    this.rowCount = rowCount;
    this.defaultRowHeight = defaultRowHeight;
    this.hint = 0;
    if (this.rowPos.length < rowCount + 1) {
      this.rowPos = new Float64Array(rowCount + 1);
    }
    const pos = this.rowPos;
    let acc = 0;
    for (let i = 0; i < rowCount; i++) {
      pos[i] = acc;
      acc += getRowHeight(i) ?? defaultRowHeight;
    }
    pos[rowCount] = acc;
  }

  /**
   * Returns the virtual top pixel position of a row.
   *
   * @param {number} row - The row index (>= 0); indexes beyond the indexed range extrapolate using the default row height.
   * @returns {number} The virtual pixel position of the top of the row.
   */
  top(row: number): number {
    if (row >= this.rowCount) {
      return this.rowPos[this.rowCount] + (row - this.rowCount) * this.defaultRowHeight;
    }
    return this.rowPos[row];
  }

  /**
   * Returns the height of a row.
   *
   * @param {number} row - The row index (>= 0); indexes beyond the indexed range return the default row height.
   * @returns {number} The row height in pixels.
   */
  height(row: number): number {
    if (row >= this.rowCount) {
      return this.defaultRowHeight;
    }
    return this.rowPos[row + 1] - this.rowPos[row];
  }

  /**
   * Returns the index of the row containing a virtual vertical pixel position.
   * Positions below zero return row 0; positions beyond the indexed range extrapolate using the
   * default row height (results may be beyond the last row - callers clamp, as in fixed mode).
   *
   * @param {number} y - The virtual vertical position in pixels.
   * @returns {number} The row index at that position.
   */
  rowAt(y: number): number {
    const total = this.rowPos[this.rowCount];
    if (y >= total) {
      return this.rowCount + Math.floor((y - total) / this.defaultRowHeight);
    }

    // check the last result first: consecutive queries during scrolling usually target the same neighborhood
    const h = this.hint;
    if (h < this.rowCount && this.rowPos[h] <= y && y < this.rowPos[h + 1]) {
      return h;
    }

    let lo = 0;
    let hi = this.rowCount - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (this.rowPos[mid] <= y) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    this.hint = lo;
    return lo;
  }
}

const DEFAULT_DOCKING_OPTIONS: Required<DockingOption> = {
  maxColumnViewportWidthPercent: 60,
  maxRowViewportHeightPercent: 60,
  minCenterRowCount: 3,
  overflowStrategy: 'conveyor',
  stickyActivationBuffer: 2,
};

/**
 * Resolves permanent pinning and scroll-activated stickiness into the same three-band model.
 * It is deliberately DOM-free so the virtual renderer only has to react when band membership changes.
 *
 * Keeping this controller in the core module makes it available to separately
 * built IIFE files as `Slick.DockingController` when `slick.core.js` loads.
 */
export class DockingController<C extends Column = Column> {
  protected columnRevision = 0;
  protected rowRevision = 0;
  protected lastColumnSignature = '';
  protected lastRowSignature = '';
  protected options: Required<DockingOption> = { ...DEFAULT_DOCKING_OPTIONS };

  constructor(options?: DockingOption) {
    this.setOptions(options);
  }

  setOptions(options?: DockingOption): void {
    this.options = { ...DEFAULT_DOCKING_OPTIONS, ...options };
  }

  reset(): void {
    this.lastColumnSignature = '';
    this.lastRowSignature = '';
  }

  resolveColumns(columns: C[], scrollLeft: number, viewportWidth: number, leadingSide: DockingSide = 'left'): ColumnDockingLayout {
    const permanentLeft: DockedColumn[] = [];
    const permanentRight: DockedColumn[] = [];
    const center: DockedColumn[] = [];
    const stickyLeft: DockedColumn[] = [];
    const stickyRight: DockedColumn[] = [];
    let leftWidth = 0;
    let rightWidth = 0;
    let naturalCenterWidth = 0;

    columns.forEach((column, index) => {
      if (!column || column.hidden) {
        return;
      }
      const width = column.width || 0;
      if (column.pinned === 'left') {
        permanentLeft.push({ band: 'left', index, naturalOffset: leftWidth, offset: leftWidth, sticky: false, width });
        leftWidth += width;
      } else if (column.pinned === 'right') {
        permanentRight.push({ band: 'right', index, naturalOffset: rightWidth, offset: rightWidth, sticky: false, width });
        rightWidth += width;
      } else {
        center.push({ band: 'center', index, naturalOffset: naturalCenterWidth, offset: naturalCenterWidth, sticky: false, width });
        naturalCenterWidth += width;
      }
    });

    const leftBaseWidth = leftWidth;
    const rightBaseWidth = rightWidth;

    const centerViewportWidth = Math.max(0, viewportWidth - leftWidth - rightWidth);
    const visibleStart = scrollLeft;
    const visibleEnd = scrollLeft + centerViewportWidth;
    const hysteresis = this.options.stickyActivationBuffer;

    center.forEach((entry) => {
      const sticky = columns[entry.index].sticky;
      if (!sticky) {
        return;
      }
      const side = sticky === true ? leadingSide : sticky;
      if (side === 'left' || side === 'both') {
        stickyLeft.push({ ...entry, band: 'left', sticky: true });
      }
      if (side === 'right' || side === 'both') {
        stickyRight.push({ ...entry, band: 'right', sticky: true });
      }
    });

    // A candidate should dock when it reaches the occupied sticky edge, not
    // only when it reaches the bare viewport edge.
    const activeLeft: DockedColumn[] = [];
    let occupiedLeftWidth = 0;
    for (const entry of stickyLeft) {
      if (entry.naturalOffset < visibleStart + occupiedLeftWidth - hysteresis) {
        activeLeft.push(entry);
        occupiedLeftWidth += entry.width;
      }
    }

    // Right stickies use the symmetrical occupied edge.
    const activeRight: DockedColumn[] = [];
    let occupiedRightWidth = 0;
    for (let index = stickyRight.length - 1; index >= 0; index--) {
      const entry = stickyRight[index];
      if (entry.naturalOffset + entry.width > visibleEnd - occupiedRightWidth + hysteresis) {
        activeRight.unshift(entry);
        occupiedRightWidth += entry.width;
      }
    }

    // A two-sided candidate can only occupy one band: it goes to whichever edge it is
    // nearer, and to the left band on a tie. Both lists keep their original order.
    const remainingRight = new Map(activeRight.map((entry) => [entry.index, entry]));
    const contestedLeft = activeLeft.filter((leftEntry) => {
      const rightEntry = remainingRight.get(leftEntry.index);
      if (!rightEntry) {
        return true;
      }
      const leftDistance = Math.abs(leftEntry.naturalOffset - visibleStart);
      const rightDistance = Math.abs(visibleEnd - (rightEntry.naturalOffset + rightEntry.width));
      if (leftDistance > rightDistance) {
        return false;
      }
      remainingRight.delete(leftEntry.index);
      return true;
    });

    const maxDockedWidth = (viewportWidth * this.options.maxColumnViewportWidthPercent) / 100;
    const availableStickyWidth = Math.max(0, maxDockedWidth - leftWidth - rightWidth);
    const selectedLeft = this.applyBudget(contestedLeft, availableStickyWidth, (item) => item.width, 'left');
    const selectedLeftWidth = selectedLeft.reduce((total, item) => total + item.width, 0);
    const selectedRight = this.applyBudget([...remainingRight.values()], availableStickyWidth - selectedLeftWidth, (item) => item.width, 'right');

    selectedLeft.forEach((entry) => {
      entry.offset = leftWidth;
      leftWidth += entry.width;
    });
    const selectedRightWidth = selectedRight.reduce((total, item) => total + item.width, 0);
    let stickyRightOffset = 0;
    selectedRight.forEach((entry) => {
      entry.offset = stickyRightOffset;
      stickyRightOffset += entry.width;
    });
    permanentRight.forEach((entry) => (entry.offset += selectedRightWidth));
    rightWidth += selectedRightWidth;

    const stickyIndexes = new Set([...selectedLeft, ...selectedRight].map((item) => item.index));
    let visibleCenterWidth = 0;
    const visibleCenter = center
      .filter((item) => !stickyIndexes.has(item.index))
      .map((item) => {
        const compactedItem = { ...item, offset: visibleCenterWidth };
        visibleCenterWidth += item.width;
        return compactedItem;
      });
    const left = permanentLeft.concat(selectedLeft);
    const right = selectedRight.concat(permanentRight);
    const signature = `${left.map((item) => item.index).join(',')}|${right.map((item) => item.index).join(',')}`;
    if (signature !== this.lastColumnSignature) {
      this.lastColumnSignature = signature;
      this.columnRevision++;
    }

    return {
      center: visibleCenter,
      centerWidth: visibleCenterWidth,
      contentWidth: leftBaseWidth + naturalCenterWidth + rightBaseWidth,
      left,
      leftBaseWidth,
      leftWidth,
      revision: this.columnRevision,
      right,
      rightBaseWidth,
      rightWidth,
    };
  }

  resolveRows(
    rows: DockingRow[],
    scrollTop: number,
    viewportHeight: number,
    permanentRows?: PinnedRows,
    stickyRows?: StickyRows
  ): RowDockingLayout {
    // The grid resolves every reference (index, id or { id }) to a row index before calling this.
    const indexSet = (references?: RowReference[]): Set<number> =>
      new Set((references || []).filter((reference): reference is number => typeof reference === 'number'));
    const topIds = indexSet(permanentRows?.top);
    const bottomIds = indexSet(permanentRows?.bottom);
    const stickyTopIds = indexSet(stickyRows?.top);
    const stickyBottomIds = indexSet(stickyRows?.bottom);
    const stickyBothIds = indexSet(stickyRows?.both);
    const matchesRowReference = (references: Set<number>, row: DockingRow): boolean => references.has(row.index);
    const top: DockedRow[] = [];
    const center: DockedRow[] = [];
    const bottom: DockedRow[] = [];
    const stickyTop: DockedRow[] = [];
    const stickyBottom: DockedRow[] = [];
    const stickyBottomCandidates: DockedRow[] = [];
    let topHeight = 0;
    let bottomHeight = 0;

    rows.forEach((row) => {
      if (matchesRowReference(topIds, row)) {
        top.push({ ...row, band: 'top', offset: topHeight, sticky: false });
        topHeight += row.height;
      } else if (matchesRowReference(bottomIds, row)) {
        bottom.push({ ...row, band: 'bottom', offset: bottomHeight, sticky: false });
        bottomHeight += row.height;
      } else {
        center.push({ ...row, band: 'center', offset: row.top, sticky: false });
      }
    });

    const visibleBottom = scrollTop + Math.max(0, viewportHeight - topHeight - bottomHeight);
    center.forEach((row) => {
      const isStickyBoth = matchesRowReference(stickyBothIds, row);
      const isStickyTop = isStickyBoth || matchesRowReference(stickyTopIds, row);
      const isStickyBottom = isStickyBoth || matchesRowReference(stickyBottomIds, row);
      if (!isStickyTop && !isStickyBottom) {
        return;
      }
      // Rows transfer at the exact physical boundary; hysteresis would create a visible jump.
      if (isStickyTop && row.top < scrollTop + topHeight) {
        stickyTop.push({ ...row, band: 'top', offset: 0, sticky: true });
      }
      if (isStickyBottom) {
        stickyBottomCandidates.push({ ...row, band: 'bottom', offset: 0, sticky: true });
      }
    });
    stickyTop.sort((a, b) => a.top - b.top);
    stickyBottomCandidates.sort((a, b) => b.top - a.top);
    let stickyBottomHeight = 0;
    for (const row of stickyBottomCandidates) {
      const availableBottom = visibleBottom - stickyBottomHeight;
      if (row.top + row.height > availableBottom) {
        stickyBottom.push(row);
        stickyBottomHeight += row.height;
      }
    }
    stickyBottom.sort((a, b) => a.top - b.top);

    const stickyTopByIndex = new Map(stickyTop.map((row) => [row.index, row]));
    const stickyBottomByIndex = new Map(stickyBottom.map((row) => [row.index, row]));
    for (const [index, topRow] of stickyTopByIndex) {
      const bottomRow = stickyBottomByIndex.get(index);
      if (!bottomRow) {
        continue;
      }
      const topDistance = Math.abs(topRow.top - scrollTop);
      const bottomDistance = Math.abs(visibleBottom - (bottomRow.top + bottomRow.height));
      if (topDistance <= bottomDistance) {
        stickyBottom.splice(stickyBottom.findIndex((row) => row.index === index), 1);
      } else {
        stickyTop.splice(stickyTop.findIndex((row) => row.index === index), 1);
      }
    }

    const maxDockedHeight = (viewportHeight * this.options.maxRowViewportHeightPercent) / 100;
    const selectedStickyTop = this.applyBudget(
      stickyTop,
      Math.max(0, maxDockedHeight - topHeight - bottomHeight),
      (row) => row.height,
      'top'
    );
    selectedStickyTop.forEach((row) => {
      row.offset = topHeight;
      topHeight += row.height;
    });
    const selectedStickyBottom = this.applyBudget(
      stickyBottom,
      Math.max(0, maxDockedHeight - topHeight - bottomHeight),
      (row) => row.height,
      'bottom'
    );
    // Mirror the top band: sticky rows sit inside (nearest the centre), permanent rows at the edge.
    let stickyBottomOffset = 0;
    selectedStickyBottom.forEach((row) => {
      row.offset = stickyBottomOffset;
      stickyBottomOffset += row.height;
    });
    bottom.forEach((row) => {
      row.offset += stickyBottomOffset;
    });
    bottomHeight += stickyBottomOffset;
    const stickyIndexes = new Set([...selectedStickyTop, ...selectedStickyBottom].map((row) => row.index));
    const visibleCenter = center.filter((row) => !stickyIndexes.has(row.index));
    top.push(...selectedStickyTop);
    bottom.unshift(...selectedStickyBottom);
    const signature = `${top.map((row) => row.id).join(',')}|${bottom.map((row) => row.id).join(',')}`;
    if (signature !== this.lastRowSignature) {
      this.lastRowSignature = signature;
      this.rowRevision++;
    }

    return { bottom, bottomHeight, center: visibleCenter, revision: this.rowRevision, top, topHeight };
  }

  protected applyBudget<T>(items: T[], budget: number, sizeOf: (item: T) => number, edge: DockingSide | 'top' | 'bottom'): T[] {
    if (budget <= 0 || items.length === 0) {
      return [];
    }
    const reverseCandidates = this.options.overflowStrategy === 'conveyor' && (edge === 'left' || edge === 'top');
    const candidates = reverseCandidates ? [...items].reverse() : items;
    const selected: T[] = [];
    let used = 0;
    for (const item of candidates) {
      const size = sizeOf(item);
      if (used + size <= budget) {
        selected.push(item);
        used += size;
      }
    }
    return reverseCandidates ? selected.reverse() : selected;
  }
}

export const SlickGlobalEditorLock = new SlickEditorLock();

// export Slick namespace on both global & window objects
const SlickCore = {
  DockingController,
  Event: SlickEvent,
  EventData: SlickEventData,
  EventHandler: SlickEventHandler,
  Range: SlickRange,
  CopyRange: SlickCopyRange,
  DragExtendHandle: SlickDragExtendHandle,
  NonDataRow: SlickNonDataItem,
  Group: SlickGroup,
  GroupTotals: SlickGroupTotals,
  EditorLock: SlickEditorLock,
  RegexSanitizer: regexSanitizer,

  /**
   * A global singleton editor lock.
   * @class GlobalEditorLock
   * @static
   * @constructor
   */
  GlobalEditorLock: SlickGlobalEditorLock,

  keyCode: {
    SPACE: 8,
    BACKSPACE: 8,
    DELETE: 46,
    DOWN: 40,
    END: 35,
    ENTER: 13,
    ESCAPE: 27,
    HOME: 36,
    INSERT: 45,
    LEFT: 37,
    PAGE_DOWN: 34,
    PAGE_UP: 33,
    RIGHT: 39,
    TAB: 9,
    UP: 38,
    A: 65
  },
  preClickClassName: 'slick-edit-preclick',

  GridAutosizeColsMode: {
    None: 'NOA',
    LegacyOff: 'LOF',
    LegacyForceFit: 'LFF',
    IgnoreViewport: 'IGV',
    FitColsToViewport: 'FCV',
    FitViewportToCols: 'FVC'
  } as const,

  'ColAutosizeMode': {
    Locked: 'LCK',
    Guide: 'GUI',
    Content: 'CON',
    ContentExpandOnly: 'CXO',
    ContentIntelligent: 'CTI'
  } as const,

  'RowSelectionMode': {
    FirstRow: 'FS1',
    FirstNRows: 'FSN',
    AllRows: 'ALL',
    LastRow: 'LS1',
    FirstNonEmptyRow: 'F1N'
  } as const,

  'CellSelectionMode': {
    Select: "SEL",
    Replace: "REP"
  },

  'ValueFilterMode': {
    None: 'NONE',
    DeDuplicate: 'DEDP',
    GetGreatestAndSub: 'GR8T',
    GetLongestTextAndSub: 'LNSB',
    GetLongestText: 'LNSC'
  } as const,

  WidthEvalMode: {
    Auto: 'AUTO',
    TextOnly: 'CANV',
    HTML: 'HTML'
  } as const,

  /** How the width of a formatter's output relates to the cell value, set as a `WidthBehaviour` property on the formatter. */
  WidthBehaviour: {
    /** every cell has the same width */
    FixedAll: 'FIXALL',
    /** every cell has the same width, except for the cells without a value */
    FixedNonEmpty: 'FIXNE',
    /** a longer value gives a wider cell */
    Proportional: 'PROP',
    /** the width does not depend on the length of the value */
    Random: 'RAND'
  } as const
};

export const {
  EditorLock, Event, EventData, EventHandler, Group, GroupTotals, NonDataRow, Range, CopyRange, DragExtendHandle,
  RegexSanitizer, GlobalEditorLock, keyCode, preClickClassName, GridAutosizeColsMode, ColAutosizeMode,
  RowSelectionMode, CellSelectionMode, ValueFilterMode, WidthEvalMode, WidthBehaviour
} = SlickCore;

// also add to global object when exist
if (IIFE_ONLY && typeof global !== 'undefined' && window.Slick) {
  global.Slick = window.Slick;
}
