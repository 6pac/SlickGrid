/**
 * Editor dual dispatch on an index-keyed, FlexTable-like provider (value-array rows behind a reversed
 * rowIndexMap, rowData() a fresh copy), with built-in, legacy bf-style and DataProvider-native custom editors,
 * the add-new row and the composite editor.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, EditorArguments, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { SlickGlobalEditorLock, SlickRowIndexMapKeys } from '../slick.core';
import { SlickCompositeEditor } from '../slick.compositeeditor';
import { CheckboxEditor, IntegerEditor, TextEditor } from '../slick.editors';
import { CheckmarkFormatter } from '../slick.formatters';

const COL_NAMES = ['title', 'effort', 'done', 'code'];

const makeStore = (count: number) => Array.from({ length: count }, (_, i) => [`Task ${i}`, i * 5, i % 2 === 0, `c${i}`]);

/** FlexTable-like provider: value-array rows, a reversed rowIndexMap view, store indexes as row keys, rowData() a copy. */
class FlexLikeProvider {
  dataProviderType = 'Test.FlexLike';
  rowKeyType = 'index' as const;
  store: any[][];
  rowIndexMap: number[];
  version = 0;
  keys: SlickRowIndexMapKeys;

  constructor(store: any[][]) {
    this.store = store;
    this.rowIndexMap = store.map((_, i) => store.length - 1 - i);
    this.keys = new SlickRowIndexMapKeys(() => this.rowIndexMap, () => this.version);
  }

  colIndexFromName(name: string) {
    const i = COL_NAMES.indexOf(name);
    return i < 0 ? undefined : i;
  }
  setSourceObject(store: any[][]) {
    this.store = store;
  }
  getSourceObject() {
    return this.store;
  }
  rowCount() {
    return this.rowIndexMap.length;
  }
  rowIsLoaded(row: number) {
    return row >= 0 && row < this.rowIndexMap.length;
  }
  rowMetadata() {
    return null;
  }
  rowData(row: number) {
    if (!this.rowIsLoaded(row)) {
      return undefined;
    }
    const values = this.store[this.rowIndexMap[row]];
    return Object.fromEntries(COL_NAMES.map((name, i) => [name, values[i]]));
  }
  rowDataAsDict(row: number) {
    return this.rowData(row);
  }
  storeRow(row: number) {
    const i = this.rowIndexMap[row];
    return i === undefined ? undefined : this.store[i];
  }
  getValueByColName(row: number, name: string) {
    return this.storeRow(row)?.[COL_NAMES.indexOf(name)];
  }
  setValueByColName(row: number, name: string, value: any) {
    this.storeRow(row)![COL_NAMES.indexOf(name)] = value;
  }
  getValueByColObject(row: number, column: any) {
    return this.storeRow(row)?.[column.viewColIndex];
  }
  setValueByColObject(row: number, column: any, value: any) {
    this.storeRow(row)![column.viewColIndex] = value;
  }
  newRow() {
    return {};
  }
  rowAdd(row: any) {
    this.store.push(COL_NAMES.map((name) => row[name]));
    this.rowIndexMap.push(this.store.length - 1);
    this.version++;
    return this.rowIndexMap.length - 1;
  }
  rowKey(row: number) {
    return this.keys.rowKey(row);
  }
  rowIndexFromKey(key: any) {
    return this.keys.rowIndexFromKey(key);
  }
  keyVersion() {
    return this.keys.keyVersion();
  }
}

/** Base for the test editors: a single input with the given class, item or DataProvider convention left to subclasses. */
abstract class InputEditor {
  args: EditorArguments;
  input!: HTMLInputElement;
  defaultValue: any;
  constructor(args: EditorArguments, className: string) {
    this.args = args;
    this.input = document.createElement('input');
    this.input.className = className;
    args.container.appendChild(this.input);
  }
  destroy() {
    this.input.remove();
  }
  focus() {
    this.input.focus();
  }
  isValueChanged() {
    return this.input.value !== (this.defaultValue == null ? '' : String(this.defaultValue));
  }
  validate() {
    return { valid: true, msg: null };
  }
  protected loadInput(value: any) {
    this.defaultValue = value;
    this.input.value = value == null ? '' : value;
  }
}

/** An old-fork (bf) editor: unflagged, loadValue() / applyValue(state) through grid.getDataProvider() at args.rowIndex. */
class LegacyUpperEditor extends InputEditor {
  constructor(args: EditorArguments) {
    super(args, 'legacy-editor');
  }
  loadValue() {
    this.loadInput(this.args.grid.getDataProvider().getValueByColName(this.args.rowIndex!, this.args.column.field));
  }
  serializeValue() {
    return this.input.value.toUpperCase();
  }
  applyValue(state: any) {
    this.args.grid.getDataProvider().setValueByColName(this.args.rowIndex!, this.args.column.field, state);
  }
}

/** A modern third-party editor: unflagged, item convention. */
class ItemSuffixEditor extends InputEditor {
  constructor(args: EditorArguments) {
    super(args, 'item-editor');
  }
  loadValue(item: any) {
    this.loadInput(item[this.args.column.field]);
  }
  serializeValue() {
    return `${this.input.value}!`;
  }
  applyValue(item: any, state: any) {
    item[this.args.column.field] = state;
  }
}

/** A DataProvider-native custom editor reading args.dataProvider, so it also works in the composite modal. */
class DPCodeEditor extends InputEditor {
  static usesDataProvider = true;
  constructor(args: EditorArguments) {
    super(args, 'dp-editor');
  }
  loadValue() {
    const dp = this.args.dataProvider!;
    this.loadInput(dp.rowIsLoaded(this.args.rowIndex!) ? dp.getValueByColName(this.args.rowIndex!, this.args.column.field) : undefined);
  }
  serializeValue() {
    return `dp:${this.input.value}`;
  }
  applyValue(state: any) {
    this.args.dataProvider!.setValueByColName(this.args.rowIndex!, this.args.column.field, state);
  }
}

const flexColumns: Column[] = [
  { id: 'title', name: 'Title', field: 'title', width: 160, editor: TextEditor as any },
  { id: 'effort', name: 'Effort', field: 'effort', width: 90, editor: IntegerEditor as any },
  { id: 'done', name: 'Done', field: 'done', width: 80, editor: CheckboxEditor as any, formatter: CheckmarkFormatter },
  { id: 'code', name: 'Code', field: 'code', width: 120, editor: LegacyUpperEditor as any },
];

describe('SlickGrid editor dual dispatch on an index-keyed provider', () => {
  let grids: SlickGrid<any, Column>[] = [];
  let nodes: HTMLElement[] = [];
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    SlickGlobalEditorLock.cancelCurrentEdit();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => { });
  });

  afterEach(() => {
    grids.forEach((grid) => grid.destroy(true));
    nodes.forEach((node) => node.remove());
    grids = [];
    nodes = [];
    warn.mockRestore();
  });

  const createGrid = (data: any, columns: Column[], options: GridOption = {}): SlickGrid<any, Column> => {
    const container = document.createElement('div');
    container.style.width = '700px';
    container.style.height = '300px';
    document.body.appendChild(container);
    nodes.push(container);
    const grid = new SlickGrid(container, data, columns.map((column) => ({ ...column })), {
      enableCellNavigation: true,
      editable: true,
      autoEdit: false,
      rowHeight: 25,
      devMode: { containerClientWidth: 700 },
      errorCallback: vi.fn(),
      ...options,
    });
    grids.push(grid);
    return grid;
  };

  const makeFlexGrid = () => {
    const provider = new FlexLikeProvider(makeStore(6));
    const grid = createGrid(provider, flexColumns, { enableAddRow: true, defaultEditorApi: 'dp' });
    const events: string[] = [];
    grid.onAutoAddNewRow.subscribe((_e, args) => {
      events.push(`auto:${args.column.id}`);
      args.provider.rowAdd(args.provider.newRow());
      grid.updateRowCount();
    });
    grid.onCellChange.subscribe((_e, args) => events.push(`change:${args.row}:${args.column.id}:${args.serializedValue}`));
    grid.onAddNewRow.subscribe(() => events.push('add'));
    grid.onAfterAutoAddNewRow.subscribe((_e, args) => {
      events.push(`after:${args.row}:${JSON.stringify(args.item)}`);
      grid.render();
    });
    grid.render();
    return { grid, provider, events };
  };

  const text = (grid: SlickGrid<any, Column>, row: number, cell: number) => grid.getCellNode(row, cell)?.textContent ?? null;

  const editCell = (grid: SlickGrid<any, Column>, row: number, cell: number, selector: string, value: any) => {
    grid.setActiveCell(row, cell);
    grid.editActiveCell();
    const input = grid.getActiveCellNode()!.querySelector(selector) as HTMLInputElement;
    if (input.type === 'checkbox') {
      input.checked = value;
    } else {
      input.value = value;
    }
    return grid.getEditorLock().commitCurrentEdit();
  };

  const deprecationWarnings = () => warn.mock.calls.map((call) => String(call[0])).filter((line) => line.startsWith('[SlickGrid deprecation]'));

  /** A modal with one data-editorid container per grid column, and a composite editor over them. */
  const compositeFor = (grid: SlickGrid<any, Column>, modalType: 'edit' | 'create') => {
    const modal = document.createElement('div');
    document.body.appendChild(modal);
    nodes.push(modal);
    const containers = grid.getColumns().map((column) => {
      const div = document.createElement('div');
      div.setAttribute('data-editorid', column.id as string);
      modal.appendChild(div);
      return div;
    });
    const composite = SlickCompositeEditor(grid.getColumns(), containers, { modalType, destroy: () => (modal.innerHTML = '') } as any);
    const field = (id: string) => modal.querySelector(`[data-editorid=${id}] input`) as HTMLInputElement;
    return { composite, field };
  };

  describe('cell editors', () => {
    let flex: ReturnType<typeof makeFlexGrid>;

    beforeEach(() => {
      flex = makeFlexGrid();
      editCell(flex.grid, 1, 0, 'input.editor-text', 'Renamed');
      editCell(flex.grid, 1, 1, 'input.editor-text', '77');
      editCell(flex.grid, 1, 2, 'input.editor-checkbox', true);
      editCell(flex.grid, 1, 3, 'input.legacy-editor', 'zz');
    });

    it('shows the last store row in view row 0', () => {
      expect(text(flex.grid, 0, 0)).toBe('Task 5');
    });

    it('writes the built-in and legacy editor edits to the store row behind view row 1', () => {
      expect(flex.provider.store[4]).toEqual(['Renamed', 77, true, 'ZZ']);
    });

    it('re-renders the edited cells from the provider', () => {
      expect([text(flex.grid, 1, 0), text(flex.grid, 1, 1), text(flex.grid, 1, 3)]).toEqual(['Renamed', '77', 'ZZ']);
    });

    it('leaves the other store rows untouched', () => {
      expect(flex.provider.store[5]).toEqual(['Task 5', 25, false, 'c5']);
    });
  });

  describe('add-new row', () => {
    let flex: ReturnType<typeof makeFlexGrid>;

    beforeEach(() => {
      flex = makeFlexGrid();
    });

    it('commits a built-in editor through onAutoAddNewRow then onAfterAutoAddNewRow, not onAddNewRow', () => {
      editCell(flex.grid, 6, 0, 'input.editor-text', 'Added');
      expect(flex.events).toEqual(['auto:title', 'change:6:title:Added', `after:6:${JSON.stringify({ title: 'Added' })}`]);
    });

    it('puts the built-in editor edit in the new store row and renders it', () => {
      editCell(flex.grid, 6, 0, 'input.editor-text', 'Added');
      expect(flex.provider.store).toHaveLength(7);
      expect(flex.provider.store[6][0]).toBe('Added');
      expect(text(flex.grid, 6, 0)).toBe('Added');
    });

    it('lets a legacy editor write the row the onAutoAddNewRow handler added', () => {
      editCell(flex.grid, 6, 3, 'input.legacy-editor', 'new');
      expect(flex.provider.store).toHaveLength(7);
      expect(flex.provider.store[6][3]).toBe('NEW');
      expect(text(flex.grid, 6, 3)).toBe('NEW');
    });

    it('fires the auto, change and after events for a legacy editor on the add-new row', () => {
      editCell(flex.grid, 6, 3, 'input.legacy-editor', 'new');
      expect(flex.events).toHaveLength(3);
      expect(flex.events[0]).toBe('auto:code');
      expect(flex.events[1]).toBe('change:6:code:NEW');
      expect(flex.events[2]).toMatch(/^after:6:/);
    });

    it('adds a second row after the first through the add-new row', () => {
      editCell(flex.grid, 6, 0, 'input.editor-text', 'Added');
      flex.events.length = 0;
      editCell(flex.grid, 7, 3, 'input.legacy-editor', 'new');
      expect(flex.provider.store).toHaveLength(8);
      expect(flex.provider.store[7][3]).toBe('NEW');
      expect(flex.events.slice(0, 2)).toEqual(['auto:code', 'change:7:code:NEW']);
    });
  });

  describe('add-new row by click and keyboard', () => {
    let flex: ReturnType<typeof makeFlexGrid>;

    beforeEach(() => {
      flex = makeFlexGrid();
      flex.grid.getCellNode(6, 0)!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const input = flex.grid.getCellNode(6, 0)!.querySelector('input.editor-text') as HTMLInputElement;
      input.value = 'Typed';
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    });

    it('stores the typed value in a new store row', () => {
      expect(flex.provider.store).toHaveLength(7);
      expect(flex.provider.store[6][0]).toBe('Typed');
    });

    it('fires onAutoAddNewRow first and onAfterAutoAddNewRow last', () => {
      expect(flex.events[0]).toBe('auto:title');
      expect(flex.events.at(-1)).toMatch(/^after:6:/);
    });

    it('renders the typed value in the new row', () => {
      expect(text(flex.grid, 6, 0)).toBe('Typed');
    });

    it('renders a fresh add-new row below it', () => {
      expect(flex.grid.getCanvasNode().querySelector('.slick-row[data-row="7"]')).toBeTruthy();
    });
  });

  describe('editors on a plain array', () => {
    const arrayColumns: Column[] = [
      { id: 'title', name: 'Title', field: 'title', width: 160, editor: ItemSuffixEditor as any },
      { id: 'code', name: 'Code', field: 'code', width: 120, editor: ItemSuffixEditor as any },
      { id: 'dp', name: 'DP', field: 'code', width: 120, editor: DPCodeEditor as any },
      { id: 'text', name: 'Text', field: 'title', width: 120, editor: TextEditor as any },
    ];
    const makeItems = () => [{ id: 0, title: 'A', code: 'x' }, { id: 1, title: 'B', code: 'y' }, { id: 2, title: 'C', code: 'z' }];

    it('lets an unflagged item-convention editor edit and re-render the item', () => {
      const items = makeItems();
      const grid = createGrid(items, arrayColumns);
      editCell(grid, 0, 0, 'input.item-editor', 'A2');
      expect(items[0].title).toBe('A2!');
      expect(text(grid, 0, 0)).toBe('A2!');
    });

    it('lets flagged custom and built-in editors write the items with logDeprecatedMethods on, logging nothing', () => {
      const items = makeItems();
      const grid = createGrid(items, arrayColumns, { logDeprecatedMethods: true });
      editCell(grid, 1, 2, 'input.dp-editor', 'q');
      editCell(grid, 2, 3, 'input.editor-text', 'T');
      expect(items[1].code).toBe('dp:q');
      expect(items[2].title).toBe('T');
      expect(deprecationWarnings()).toEqual([]);
    });
  });

  describe('composite editor on a plain array', () => {
    const compositeColumns: Column[] = [
      { id: 'title', name: 'Title', field: 'title', width: 160, editor: TextEditor as any },
      { id: 'effort', name: 'Effort', field: 'effort', width: 90, editor: IntegerEditor as any },
      { id: 'code', name: 'Code', field: 'code', width: 120, editor: DPCodeEditor as any },
    ];
    let items: any[];
    let grid: SlickGrid<any, Column>;

    beforeEach(() => {
      items = [{ id: 0, title: 'One', effort: 1, code: 'a' }, { id: 1, title: 'Two', effort: 2, code: 'b' }];
      grid = createGrid(items, compositeColumns, { enableAddRow: true });
      grid.onAddNewRow.subscribe((_e, args) => {
        items.push(args.item);
        grid.updateRowCount();
        grid.render();
      });
    });

    const editRow = () => {
      const { composite, field } = compositeFor(grid, 'edit');
      grid.setActiveCell(1, 0);
      grid.editActiveCell(composite as any);
      return field;
    };

    const commitEdit = () => {
      const field = editRow();
      field('title').value = 'Two edited';
      field('effort').value = '22';
      field('code').value = 'bb';
      grid.getEditorLock().commitCurrentEdit();
    };

    const create = () => {
      const { composite, field } = compositeFor(grid, 'create');
      grid.setActiveCell(2, 0);
      grid.editActiveCell(composite as any);
      return field;
    };

    const commitCreate = () => {
      const field = create();
      field('title').value = 'Three';
      field('effort').value = '3';
      field('code').value = 'c';
      grid.getEditorLock().commitCurrentEdit();
    };

    it('loads the row into the built-in and DataProvider-native editors', () => {
      const field = editRow();
      expect(field('title').value).toBe('Two');
      expect(field('code').value).toBe('b');
    });

    it('writes every field of the row on edit', () => {
      commitEdit();
      expect(items[1]).toEqual({ id: 1, title: 'Two edited', effort: 22, code: 'dp:bb' });
    });

    it('re-renders the edited row', () => {
      commitEdit();
      expect(text(grid, 1, 0)).toBe('Two edited');
    });

    it('starts create with empty editors', () => {
      const field = create();
      expect(field('title').value).toBe('');
      expect(field('code').value).toBe('');
    });

    it('adds the new item through onAddNewRow on create', () => {
      commitCreate();
      expect(items).toHaveLength(3);
      expect(items[2]).toEqual({ title: 'Three', effort: 3, code: 'dp:c' });
    });

    it('leaves the existing rows untouched on create', () => {
      commitEdit();
      commitCreate();
      expect(items[0].title).toBe('One');
      expect(items[1].title).toBe('Two edited');
    });
  });

  it('writes the store row behind the active view row from the composite editor on the index-keyed provider', () => {
    const flex = makeFlexGrid();
    flex.grid.setColumns(flex.grid.getColumns().slice(0, 3));
    const { composite, field } = compositeFor(flex.grid, 'edit');
    flex.grid.setActiveCell(0, 0);
    flex.grid.editActiveCell(composite as any);
    field('title').value = 'Flex modal';
    field('effort').value = '9';
    flex.grid.getEditorLock().commitCurrentEdit();
    expect(flex.provider.store[5].slice(0, 2)).toEqual(['Flex modal', 9]);
  });
});
