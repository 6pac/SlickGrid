import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, Editor, EditorArguments, GridOption } from '../models';
import { SlickGrid } from '../slick.grid';
import { SlickDictDataProvider, SlickGlobalEditorLock } from '../slick.core';
import { SlickCompositeEditor } from '../slick.compositeeditor';
import { Editors, TextEditor } from '../slick.editors';

function makeItems(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: i, name: `row ${i}`, size: i * 10 }));
}

/** An editor class that records its calls; `flag` sets its static `usesDataProvider` (undefined leaves it unset). */
function makeEditor(flag?: boolean, readsGridProvider = false) {
  const calls: any[][] = [];
  const state = { next: 'edited' as any, instances: [] as any[] };
  class RecordingEditor {
    static usesDataProvider?: boolean;
    args: EditorArguments;
    value: any;
    constructor(args: EditorArguments) {
      this.args = args;
      state.instances.push(this);
    }
    init() { }
    destroy() { }
    focus() { }
    provider() {
      return readsGridProvider ? this.args.grid.getDataProvider() : this.args.dataProvider!;
    }
    loadValue(...values: any[]) {
      calls.push(['load', ...values]);
      if (values.length) {
        this.value = values[0][this.args.column.field];
      } else if (this.provider().rowIsLoaded(this.args.rowIndex!)) {
        this.value = this.provider().getValueByColName(this.args.rowIndex!, this.args.column.field);
      }
    }
    serializeValue() {
      return state.next;
    }
    applyValue(...values: any[]) {
      calls.push(['apply', ...values]);
      if (values.length > 1) {
        values[0][this.args.column.field] = values[1];
      } else {
        this.provider().setValueByColName(this.args.rowIndex!, this.args.column.field, values[0]);
      }
    }
    isValueChanged() {
      return true;
    }
    validate() {
      return { valid: true, msg: null };
    }
  }
  if (flag !== undefined) {
    RecordingEditor.usesDataProvider = flag;
  }
  return { Editor: RecordingEditor, calls, state };
}

/** A Flex-like index-keyed provider: rows are value arrays, `rowData` builds a fresh dict, there is no id column. */
function indexedProvider(rows: any[][], colNames = ['name', 'size']) {
  const toDict = (row: number) => (row >= 0 && row < rows.length ? Object.fromEntries(colNames.map((name, i) => [name, rows[row][i]])) : undefined);
  return {
    dataProviderType: 'Test.Indexed',
    rowKeyType: 'index' as const,
    rows,
    getSourceObject: () => rows,
    setSourceObject: () => { },
    rowCount: () => rows.length,
    rowIsLoaded: (row: number) => row >= 0 && row < rows.length,
    rowMetadata: () => null,
    rowData: toDict,
    rowDataAsDict: toDict,
    getValueByColName: (row: number, name: string) => rows[row]?.[colNames.indexOf(name)],
    setValueByColName: (row: number, name: string, value: any) => {
      rows[row][colNames.indexOf(name)] = value;
    },
    getValueByColObject: (row: number, column: Column) => rows[row]?.[colNames.indexOf(column.field)],
    setValueByColObject: (row: number, column: Column, value: any) => {
      rows[row][colNames.indexOf(column.field)] = value;
    },
    newRow: () => ({}),
    rowAdd: (row: any) => {
      rows.push(colNames.map((name) => row[name]));
      return rows.length - 1;
    },
    rowKey: (row: number) => row,
    rowIndexFromKey: (key: any) => (typeof key === 'number' && key < rows.length ? key : undefined),
  };
}

describe('SlickGrid editor dual dispatch', () => {
  let grid: SlickGrid<any, Column> | undefined;
  let container: HTMLDivElement;
  let warn: ReturnType<typeof vi.spyOn>;
  let extraNodes: HTMLElement[] = [];

  beforeEach(() => {
    SlickGlobalEditorLock.cancelCurrentEdit();
    warn = vi.spyOn(console, 'warn').mockImplementation(() => { });
  });

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
    extraNodes.forEach((node) => node.remove());
    extraNodes = [];
    warn.mockRestore();
  });

  const createGrid = (data: any, gridColumns: Column[], options: GridOption = {}): SlickGrid<any, Column> => {
    container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '300px';
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, gridColumns, { enableCellNavigation: true, editable: true, autoEdit: false, devMode: { containerClientWidth: 800 }, ...options });
    return grid;
  };

  const edit = (g: SlickGrid<any, Column>, row: number, cell: number, editor?: any) => {
    g.setActiveCell(row, cell);
    g.editActiveCell(editor);
    return g.getCellEditor() as Editor & { args: EditorArguments; };
  };

  const commit = (g: SlickGrid<any, Column>) => g.getEditController()!.commitCurrentEdit();

  const typeInto = (g: SlickGrid<any, Column>, value: string) => {
    const input = g.getActiveCellNode()!.querySelector('input') as HTMLInputElement;
    input.value = value;
  };

  const deprecationWarnings = () => warn.mock.calls.map((call) => String(call[0])).filter((text) => text.startsWith('[SlickGrid deprecation]'));

  describe('conventions', () => {
    it('gives every editor rowIndex and dataProvider in its args', () => {
      const { Editor } = makeEditor(false);
      const g = createGrid(makeItems(3), [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }]);
      const editor = edit(g, 2, 0);

      expect(editor.args.rowIndex).toBe(2);
      expect(editor.args.dataProvider).toBe(g.getDataProvider());
      expect(editor.args.item).toBe(g.getDataItem(2));
    });

    it('calls a flagged editor with loadValue() and applyValue(state), writing through the provider', () => {
      const items = makeItems(3);
      const { Editor, calls } = makeEditor(true);
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }]);
      const onCellChange = vi.fn();
      g.onCellChange.subscribe((_e, args) => onCellChange(args));

      const editor = edit(g, 1, 0) as any;
      expect(calls).toEqual([['load']]);
      expect(editor.value).toBe('row 1');

      expect(commit(g)).toBe(true);
      expect(calls[1]).toEqual(['apply', 'edited']);
      expect(items[1].name).toBe('edited');
      expect(g.getCellNode(1, 0)?.textContent).toBe('edited');
      expect(onCellChange).toHaveBeenCalledWith(expect.objectContaining({
        command: 'execute', row: 1, cell: 0, item: items[1], serializedValue: 'edited', prevSerializedValue: 'edited', provider: g.getDataProvider(),
      }));
    });

    it('calls an unflagged editor with loadValue(item) and applyValue(item, state) by default', () => {
      const items = makeItems(3);
      const { Editor, calls } = makeEditor();
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }]);

      edit(g, 1, 0);
      commit(g);

      // the grid's updateRow() after the apply reloads the still-active editor
      expect(calls).toEqual([['load', items[1]], ['apply', items[1], 'edited'], ['load', items[1]]]);
      expect(items[1].name).toBe('edited');
      expect(deprecationWarnings()).toEqual([]);
    });

    it("calls unflagged editors in the DataProvider convention under defaultEditorApi: 'dp', but not ones declared item", () => {
      const items = makeItems(3);
      const unflagged = makeEditor();
      const declared = makeEditor(false);
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', editor: unflagged.Editor as any },
        { id: 'size', field: 'size', name: 'Size', editor: declared.Editor as any },
      ], { defaultEditorApi: 'dp' });

      edit(g, 0, 0);
      commit(g);
      edit(g, 0, 1);
      commit(g);

      expect(unflagged.calls).toEqual([['load'], ['apply', 'edited'], ['load']]);
      expect(declared.calls).toEqual([['load', items[0]], ['apply', items[0], 'edited'], ['load', items[0]]]);
    });

    it('reloads the active editor in its convention on updateCell() and updateRow()', () => {
      const items = makeItems(2);
      const dp = makeEditor(true);
      const item = makeEditor(false);
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', editor: dp.Editor as any },
        { id: 'size', field: 'size', name: 'Size', editor: item.Editor as any },
      ]);

      edit(g, 1, 0);
      g.updateCell(1, 0);
      g.updateRow(1);
      expect(dp.calls).toEqual([['load'], ['load'], ['load']]);

      g.getEditController()!.cancelCurrentEdit();
      edit(g, 1, 1);
      g.updateCell(1, 1);
      g.updateRow(1);
      expect(item.calls).toEqual([['load', items[1]], ['load', items[1]], ['load', items[1]]]);
    });

    it('runs execute and undo of the edit command in the editor convention', () => {
      const items = makeItems(2);
      const { Editor, calls, state } = makeEditor(true);
      let command: any;
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }], {
        editCommandHandler: (_item, _column, editCommand) => {
          command = editCommand;
          editCommand.execute();
        },
      });
      const onCellChange = vi.fn();
      g.onCellChange.subscribe((_e, args) => onCellChange(args));

      edit(g, 0, 0);
      state.next = 'changed';
      commit(g);
      expect(items[0].name).toBe('changed');

      command.undo();
      expect(calls.at(-1)).toEqual(['apply', 'edited']);
      expect(items[0].name).toBe('edited');
      expect(onCellChange).toHaveBeenLastCalledWith(expect.objectContaining({ command: 'undo', serializedValue: 'edited', prevSerializedValue: 'changed' }));
    });

    it('calls preClick() only for a row that has data', () => {
      const { Editor } = makeEditor(true);
      const preClick = vi.fn();
      (Editor.prototype as any).preClick = preClick;
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }], { enableAddRow: true });

      g.setActiveCell(0, 0);
      g.editActiveCell(undefined as any, true);
      expect(preClick).toHaveBeenCalledTimes(1);

      g.getEditController()!.cancelCurrentEdit();
      g.setActiveCell(2, 0);
      g.editActiveCell(undefined as any, true);
      expect(preClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('built-in editors', () => {
    it('flags every Slick.Editors class as DataProvider-native', () => {
      expect(Object.values(Editors).every((editor: any) => editor.usesDataProvider === true)).toBe(true);
    });

    it('edits an index-keyed provider whose rowData is a copy', () => {
      const provider = indexedProvider([['a', 1], ['b', 2], ['c', 3]]);
      const g = createGrid(provider, [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }], { dataProvider: provider as any });

      edit(g, 1, 0);
      expect((g.getActiveCellNode()!.querySelector('input') as HTMLInputElement).value).toBe('b');
      typeInto(g, 'B');
      commit(g);

      expect(provider.rows[1]).toEqual(['B', 2]);
      expect(g.getCellNode(1, 0)?.textContent).toBe('B');
    });

    it('still accepts item-convention calls made directly', () => {
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }]);
      const editor = edit(g, 0, 0);
      const other = { name: 'other' };

      editor.loadValue(other);
      expect((g.getActiveCellNode()!.querySelector('input') as HTMLInputElement).value).toBe('other');
      editor.applyValue(other, 'written');
      expect(other.name).toBe('written');
      expect(g.getDataItem(0).name).toBe('row 0');
    });

    it('keeps its empty state on a row that is not loaded', () => {
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }], { enableAddRow: true });
      const editor = edit(g, 2, 0) as any;

      expect(editor.defaultValue).toBeUndefined();
      expect(editor.isValueChanged()).toBe(false);
    });

    it('leaves every built-in editor untouched by loadValue() on a row that is not loaded', () => {
      const dataProvider = new SlickDictDataProvider({ name: 'only row 0' });
      Object.values(Editors).forEach((EditorClass: any) => {
        const self = { args: { column: { id: 'name', field: 'name' }, rowIndex: 3, dataProvider }, defaultValue: 'kept' };
        EditorClass.prototype.loadValue.call(self);
        expect(self.defaultValue).toBe('kept');
      });
    });

    it('reads row 0 of args.grid.getDataProvider() when the args have no rowIndex or dataProvider', () => {
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name' }]);
      const host = document.createElement('div');
      const editor = new TextEditor({ grid: g, column: g.getColumns()[0], container: host, item: {} } as any);

      editor.loadValue();
      expect(editor.serializeValue()).toBe('row 0');
      editor.applyValue('first');
      expect(g.getDataItem(0).name).toBe('first');
      editor.destroy();
    });
  });

  describe('add-new row', () => {
    it('applies the edit to the row an onAutoAddNewRow handler added, then fires onAfterAutoAddNewRow', () => {
      const provider = indexedProvider([['a', 1], ['b', 2]]);
      const g = createGrid(provider, [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }], { dataProvider: provider as any, enableAddRow: true });
      const order: string[] = [];
      g.onAutoAddNewRow.subscribe((_e, args) => {
        order.push('auto');
        expect(args.provider).toBe(provider);
        expect(args.column.id).toBe('name');
        args.provider.rowAdd(args.provider.newRow());
        g.updateRowCount();
      });
      g.onCellChange.subscribe((_e, args) => order.push(`change:${args.row}`));
      g.onAddNewRow.subscribe(() => order.push('add'));
      g.onAfterAutoAddNewRow.subscribe((_e, args) => order.push(`after:${args.row}:${args.item.name}`));

      edit(g, 2, 0);
      typeInto(g, 'new');
      expect(commit(g)).toBe(true);

      expect(order).toEqual(['auto', 'change:2', 'after:2:new']);
      expect(provider.rows).toEqual([['a', 1], ['b', 2], ['new', undefined]]);
      expect(g.getCellNode(2, 0)?.textContent).toBe('new');
    });

    it('applies a DataProvider-convention edit to a new item for onAddNewRow when no handler adds the row', () => {
      const items = makeItems(2);
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }], { enableAddRow: true });
      const newRow = vi.spyOn(g.getDataProvider(), 'newRow');
      const onAddNewRow = vi.fn();
      const onAfter = vi.fn();
      g.onAddNewRow.subscribe((_e, args) => onAddNewRow(args));
      g.onAfterAutoAddNewRow.subscribe((_e, args) => onAfter(args));

      const editor = edit(g, 2, 0);
      typeInto(g, 'new');
      commit(g);

      expect(newRow).toHaveBeenCalled();
      expect(onAddNewRow).toHaveBeenCalledWith(expect.objectContaining({ item: { name: 'new' }, provider: g.getDataProvider() }));
      expect(onAfter.mock.calls[0][0].item).toBe(onAddNewRow.mock.calls[0][0].item);
      expect(onAfter.mock.calls[0][0].row).toBeUndefined();
      expect(editor.args.dataProvider).toBeInstanceOf(SlickDictDataProvider);
      expect(editor.args.rowIndex).toBe(2);
      expect(items.map((item) => item.name)).toEqual(['row 0', 'row 1']);
    });

    it('applies an item-convention edit to the provider newRow() for onAddNewRow', () => {
      const { Editor, calls } = makeEditor(false);
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }], { enableAddRow: true });
      const fresh = { kind: 'fresh' };
      vi.spyOn(g.getDataProvider(), 'newRow').mockReturnValue(fresh);
      const onAddNewRow = vi.fn();
      g.onAddNewRow.subscribe((_e, args) => onAddNewRow(args.item));

      edit(g, 1, 0);
      expect(calls).toEqual([]);
      commit(g);

      expect(calls).toEqual([['apply', fresh, 'edited']]);
      expect(onAddNewRow).toHaveBeenCalledWith(fresh);
      expect(fresh).toEqual({ kind: 'fresh', name: 'edited' });
    });

    it('never lets a legacy editor that reads grid.getDataProvider() write over row 0 of the data', () => {
      const items = makeItems(2);
      const { Editor } = makeEditor(true, true);
      const g = createGrid(items, [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }], { enableAddRow: true });

      edit(g, 2, 0);
      expect(() => commit(g)).toThrow();
      expect(items.map((item) => item.name)).toEqual(['row 0', 'row 1']);
    });
  });

  describe('logDeprecatedMethods', () => {
    it('is silent by default', () => {
      const { Editor } = makeEditor();
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name', editor: Editor as any }]);
      edit(g, 0, 0);
      commit(g);
      expect(deprecationWarnings()).toEqual([]);
    });

    it('logs an item-convention editor once per column with the upgrade path', () => {
      const { Editor } = makeEditor();
      const g = createGrid(makeItems(3), [
        { id: 'name', field: 'name', name: 'Name', editor: Editor as any },
        { id: 'size', field: 'size', name: 'Size', editor: Editor as any },
      ], { logDeprecatedMethods: true });

      edit(g, 0, 0);
      commit(g);
      edit(g, 1, 0);
      commit(g);
      edit(g, 1, 1);
      commit(g);

      const messages = deprecationWarnings();
      expect(messages).toHaveLength(2);
      expect(messages[0]).toContain("editor RecordingEditor for column 'name' (field 'name') is called in the item convention loadValue(item) / applyValue(item, state).");
      expect(messages[0]).toContain('Latest contract: loadValue() / applyValue(state), reading and writing args.dataProvider at args.rowIndex');
      expect(messages[0]).toContain('add static usesDataProvider = true (or RecordingEditor.usesDataProvider = true)');
      expect(messages[0]).toContain('After: static usesDataProvider = true;');
      expect(messages[0]).toContain('set static usesDataProvider = false');
      expect(messages[0]).toContain('See docs/grid-functionality/data-provider.md#migrating-item-convention-code');
      expect(messages[1]).toContain("column 'size'");
    });

    it("tells an unflagged editor under defaultEditorApi: 'dp' to add the flag", () => {
      const [anonymous] = [class { }];
      const g = createGrid(makeItems(1), [{ id: 'name', field: 'name', name: 'Name' }], { logDeprecatedMethods: true, defaultEditorApi: 'dp' });

      expect(g.editorUsesDataProvider(anonymous as any, { id: 'x' } as Column)).toBe(true);
      const [message] = deprecationWarnings();
      expect(message).toContain("editor <anonymous> for column 'x' has no static usesDataProvider flag");
      expect(message).toContain("only because the grid sets defaultEditorApi: 'dp'");
      expect(message).toContain('MyEditor.usesDataProvider = true');
    });

    it('is silent for flagged, declared-item and built-in editors', () => {
      const flagged = makeEditor(true);
      const declared = makeEditor(false);
      const g = createGrid(makeItems(1), [
        { id: 'a', field: 'name', name: 'A', editor: flagged.Editor as any },
        { id: 'b', field: 'name', name: 'B', editor: declared.Editor as any },
        { id: 'c', field: 'name', name: 'C', editor: TextEditor as any },
      ], { logDeprecatedMethods: true });

      for (let cell = 0; cell < 3; cell++) {
        edit(g, 0, cell);
        commit(g);
      }
      expect(g.editorUsesDataProvider(undefined)).toBe(false);
      expect(deprecationWarnings()).toEqual([]);
    });
  });

  describe('composite editor', () => {
    const compositeFor = (g: SlickGrid<any, Column>, options: any = {}) => {
      const columns = g.getColumns();
      const containers = columns.map(() => {
        const div = document.createElement('div');
        document.body.appendChild(div);
        extraNodes.push(div);
        return div;
      });
      return SlickCompositeEditor(columns, containers, { modalType: 'edit', ...options } as any) as any;
    };

    it('is flagged DataProvider and calls each editor in its own convention', () => {
      const items = makeItems(3);
      const item = makeEditor(false);
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', editor: TextEditor as any },
        { id: 'size', field: 'size', name: 'Size', editor: item.Editor as any },
      ]);
      const composite = compositeFor(g);
      expect(composite.usesDataProvider).toBe(true);

      edit(g, 1, 0, composite);
      const textInput = extraNodes[0].querySelector('.editor-text') as HTMLInputElement;
      expect(textInput.value).toBe('row 1');
      expect(item.calls).toEqual([['load', items[1]]]);

      textInput.value = 'via modal';
      commit(g);

      expect(items[1].name).toBe('via modal');
      expect(items[1].size).toBe('edited');
      expect(item.calls[1]).toEqual(['apply', items[1], 'edited']);
    });

    it('creates a new item through onAddNewRow with editors of both conventions', () => {
      const items = makeItems(2);
      const item = makeEditor(false);
      const g = createGrid(items, [
        { id: 'name', field: 'name', name: 'Name', editor: TextEditor as any },
        { id: 'size', field: 'size', name: 'Size', editor: item.Editor as any },
      ], { enableAddRow: true });
      const onAddNewRow = vi.fn();
      g.onAddNewRow.subscribe((_e, args) => onAddNewRow(args.item));

      edit(g, 2, 0, compositeFor(g, { modalType: 'create' }));
      expect(item.calls).toEqual([]);
      (extraNodes[0].querySelector('.editor-text') as HTMLInputElement).value = 'created';
      commit(g);

      expect(onAddNewRow).toHaveBeenCalledWith({ name: 'created', size: 'edited' });
      expect(items).toHaveLength(2);
    });

    it('points DataProvider-convention editors at a DictProvider over the item when called with an item', () => {
      const g = createGrid(makeItems(2), [{ id: 'name', field: 'name', name: 'Name', editor: TextEditor as any }]);
      const composite = edit(g, 1, 0, compositeFor(g)) as any;
      const detached = { name: 'detached' };

      composite.loadValue(detached);
      expect((extraNodes[0].querySelector('.editor-text') as HTMLInputElement).value).toBe('detached');
      composite.applyValue(detached, ['written']);

      expect(detached.name).toBe('written');
      expect(g.getDataItem(1).name).toBe('row 1');
    });

    it('logs its item-convention editors when logDeprecatedMethods is on', () => {
      const item = makeEditor();
      const g = createGrid(makeItems(1), [
        { id: 'name', field: 'name', name: 'Name', editor: TextEditor as any },
        { id: 'size', field: 'size', name: 'Size', editor: item.Editor as any },
      ], { logDeprecatedMethods: true });

      edit(g, 0, 0, compositeFor(g));
      const messages = deprecationWarnings();
      expect(messages).toHaveLength(1);
      expect(messages[0]).toContain("editor RecordingEditor for column 'size'");
    });

    it("uses row 0 of the grid's provider when the composite args have no rowIndex or dataProvider", () => {
      const dp = makeEditor(true);
      const item = makeEditor(false);
      const columns = [
        { id: 'a', field: 'a', name: 'A', editor: dp.Editor },
        { id: 'b', field: 'b', name: 'B', editor: item.Editor },
      ] as Column[];
      const source = { a: 1, b: 2 };
      const provider = new SlickDictDataProvider(source);
      const Composite = SlickCompositeEditor(columns, columns.map(() => document.createElement('div')), {} as any) as any;
      const composite = new Composite({ grid: { getDataProvider: () => provider }, item: source });

      composite.loadValue();
      expect(dp.state.instances[0].args.dataProvider).toBe(provider);
      expect(dp.state.instances[0].args.rowIndex).toBe(0);
      expect(item.calls).toEqual([['load', source]]);

      composite.loadValue({ a: 'x' });
      expect(dp.state.instances[0].args.dataProvider).toBeInstanceOf(SlickDictDataProvider);
      expect(dp.state.instances[0].value).toBe('x');

      const ItemOnly = SlickCompositeEditor([columns[1]], [document.createElement('div')], {} as any) as any;
      new ItemOnly({ item: {} }).loadValue();
      expect(item.calls).toHaveLength(2);
    });

    it('falls back to the static flag when the grid has no editorUsesDataProvider()', () => {
      const dp = makeEditor(true);
      const item = makeEditor();
      const columns = [
        { id: 'a', field: 'a', name: 'A', editor: dp.Editor },
        { id: 'b', field: 'b', name: 'B', editor: item.Editor },
      ] as Column[];
      const containers = columns.map(() => document.createElement('div'));
      const Composite = SlickCompositeEditor(columns, containers, {} as any) as any;
      const source = { a: 1, b: 2 };
      const provider = new SlickDictDataProvider(source);
      const composite = new Composite({ grid: { getDataProvider: () => provider }, rowIndex: 0, dataProvider: provider, item: source });

      composite.loadValue();
      expect(dp.calls).toEqual([['load']]);
      expect(item.calls).toEqual([['load', source]]);
      composite.applyValue(['x', 'y']);
      expect(source).toEqual({ a: 'x', b: 'y' });
    });
  });
});
