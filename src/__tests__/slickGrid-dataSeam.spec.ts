/**
 * Characterization of the grid's data seam across three sources: a plain array, a SlickDataView and a
 * minimal SlickBaseDataProvider subclass over items with no id property. Pins data accessors, the formatter contract, item metadata,
 * the item-convention editor calls, onCellChange and onAddNewRow payloads, row identity and aria-rowcount.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column } from '../models';
import { SlickBaseDataProvider } from '../slick.core';
import { SlickGrid } from '../slick.grid';
import { SlickDataView } from '../slick.dataview';
import { TextEditor } from '../slick.editors';

const ROWS = 30;
type SourceKind = 'array' | 'dataview' | 'provider';

interface SeamLog {
  formatterCalls: { args: any[] }[];
  loadValueArgs: any[][];
  applyValueArgs: any[][];
  cellChange: any[];
  addNewRow: any[];
}

const makeItems = (withIds: boolean) =>
  Array.from({ length: ROWS }, (_, i) => {
    const item: Record<string, unknown> = { title: `Task ${i}`, effort: i * 10 };
    if (withIds) {
      item.id = `r${i}`;
    }
    return item;
  });

/** Row 2 gets a css class and a per-column formatter override, row 3 a custom height. */
const metadataFor = (row: number) => {
  if (row === 2) {
    return { cssClasses: 'meta-row', columns: { effort: { formatter: (_r: number, _c: number, value: any) => `override:${value}` } } };
  }
  if (row === 3) {
    return { height: 60 };
  }
  return null;
};

/** The smallest provider a user can bind: the stored items, read by row, with the test metadata. */
class MinimalProvider extends SlickBaseDataProvider<any> {
  dataProviderType = 'Test.MinimalProvider';

  rowCount() {
    return this.dataObject.length;
  }

  rowData(row: number) {
    return this.dataObject[row];
  }

  rowMetadata(row: number) {
    return metadataFor(row);
  }
}

const makeSource = (kind: SourceKind): { source: any; items: any[] } => {
  if (kind === 'array') {
    const items = makeItems(true);
    return { source: items, items };
  }
  if (kind === 'dataview') {
    const dv = new SlickDataView({});
    dv.setItems(makeItems(true));
    const baseMeta = dv.getItemMetadata.bind(dv);
    dv.getItemMetadata = ((row: number) => metadataFor(row) || baseMeta(row)) as any;
    return { source: dv, items: dv.getItems() };
  }
  const items = makeItems(false);
  return { source: new MinimalProvider(items), items };
};

describe.each<SourceKind>(['array', 'dataview', 'provider'])('SlickGrid data seam with a %s source', (kind) => {
  const hasIds = kind !== 'provider';
  let grid: SlickGrid<any, Column>;
  let container: HTMLDivElement;
  let source: any;
  let items: any[];
  let log: SeamLog;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '500px';
    container.style.height = '900px';
    document.body.appendChild(container);

    ({ source, items } = makeSource(kind));
    log = { formatterCalls: [], loadValueArgs: [], applyValueArgs: [], cellChange: [], addNewRow: [] };
    const seamLog = log;

    class TracingEditor extends TextEditor {
      static usesDataProvider = false;
      loadValue(...args: any[]) {
        seamLog.loadValueArgs.push(args);
        return super.loadValue(args[0]);
      }
      applyValue(...args: any[]) {
        seamLog.applyValueArgs.push(args);
        return super.applyValue(...args);
      }
    }

    const columns: Column[] = [
      {
        id: 'title', name: 'Title', field: 'title', width: 200, editor: TracingEditor as any,
        formatter: (...args: any[]) => {
          seamLog.formatterCalls.push({ args });
          return `fmt:${args[2]}`;
        },
      },
      { id: 'effort', name: 'Effort', field: 'effort', width: 120 },
    ];

    grid = new SlickGrid(container, source, columns, {
      enableCellNavigation: true,
      enableColumnReorder: false,
      editable: true,
      enableAddRow: true,
      autoEdit: false,
      enableVariableRowHeight: true,
      rowHeight: 25,
      devMode: { containerClientWidth: 500 },
      errorCallback: vi.fn(),
    });
    grid.onCellChange.subscribe((_e, args) => { seamLog.cellChange.push(args); });
    grid.onAddNewRow.subscribe((_e, args) => { seamLog.addNewRow.push(args); });
    grid.render();
  });

  afterEach(() => {
    grid.destroy(true);
    container.remove();
  });

  const cellText = (row: number, cell: number) => grid.getCellNode(row, cell)?.textContent ?? null;
  const formatterCallForRow = (row: number) => log.formatterCalls.find((call) => call.args[0] === row)?.args;

  /** Opens the editor on a cell of the title column, types a value and commits it. */
  const editTitle = (row: number, value: string) => {
    grid.setActiveCell(row, 0);
    grid.editActiveCell();
    container.querySelector<HTMLInputElement>('input.editor-text')!.value = value;
    return grid.getEditorLock().commitCurrentEdit();
  };

  describe('data accessors', () => {
    it('returns the source object from getData()', () => {
      expect(grid.getData()).toBe(source);
    });

    it('returns the row count from getDataLength()', () => {
      expect(grid.getDataLength()).toBe(ROWS);
    });

    it('returns the live item from getDataItem()', () => {
      expect(grid.getDataItem(5)).toBe(items[5]);
    });

    it('returns undefined from getDataItem() past the end', () => {
      expect(grid.getDataItem(ROWS)).toBeUndefined();
    });

    it('reads the field in getCellValue()', () => {
      expect(grid.getCellValue(4, 'effort')).toBe(40);
    });
  });

  describe('formatter contract', () => {
    it('renders the formatter output', () => {
      expect(cellText(1, 0)).toBe('fmt:Task 1');
    });

    it('calls the formatter with 6 arguments', () => {
      expect(formatterCallForRow(1)).toHaveLength(6);
    });

    it('passes the cell and the value as the 2nd and 3rd arguments', () => {
      expect(formatterCallForRow(1)!.slice(1, 3)).toEqual([0, 'Task 1']);
    });

    it('passes the column as columnDef', () => {
      expect(formatterCallForRow(1)![3].id).toBe('title');
    });

    it('passes the live item as dataContext', () => {
      expect(formatterCallForRow(1)![4]).toBe(items[1]);
    });

    it('passes the grid as the 6th argument', () => {
      expect(formatterCallForRow(1)![5]).toBe(grid);
    });

    it('renders the raw value for a column without a formatter', () => {
      expect(cellText(1, 1)).toBe('10');
    });
  });

  describe('item metadata', () => {
    if (kind === 'array') {
      it('has no metadata for a plain array', () => {
        expect(grid.getItemMetadaWhenExists(2)).toBeNull();
      });

      it('renders the raw value where a source with metadata would override the formatter', () => {
        expect(cellText(2, 1)).toBe('20');
      });
    } else {
      it('applies the metadata cssClasses to the row', () => {
        expect(grid.getCellNode(2, 0)?.parentElement?.classList.contains('meta-row')).toBe(true);
      });

      it('lets the metadata column formatter override the column formatter', () => {
        expect(cellText(2, 1)).toBe('override:20');
      });

      it('returns the source metadata from getItemMetadaWhenExists()', () => {
        expect(grid.getItemMetadaWhenExists(3)?.height).toBe(60);
      });

      it('gives the row the metadata height through the default rowHeightProvider', () => {
        expect([grid.getRowHeight(3), grid.getRowHeight(4)]).toEqual([60, 25]);
      });

      it('renders the row with the metadata height', () => {
        expect(container.querySelector<HTMLElement>('.slick-row[data-row="3"]')?.style.height).toBe('60px');
      });
    }
  });

  it('sets aria-rowcount to the data rows plus the add-new row and the header row', () => {
    expect(container.getAttribute('aria-rowcount')).toBe(String(ROWS + 2));
  });

  describe('row identity', () => {
    it(`identifies a row by ${hasIds ? 'its id' : 'its index'}`, () => {
      expect((grid as any).getRowIdentity(6)).toBe(hasIds ? 'r6' : 6);
    });

    it('resolves a view-index docking reference', () => {
      expect((grid as any).resolveDockingRowIndex(7)).toBe(7);
    });

    it(`${hasIds ? 'resolves' : 'does not resolve'} an { id } docking reference`, () => {
      expect((grid as any).resolveDockingRowIndex({ id: 'r8' })).toBe(hasIds ? 8 : undefined);
    });
  });

  describe('edit', () => {
    let committed: boolean;

    beforeEach(() => {
      log.loadValueArgs.length = 0;
      log.applyValueArgs.length = 0;
      committed = editTitle(1, 'Edited 1');
    });

    it('commits the edit', () => {
      expect(committed).toBe(true);
    });

    it('calls the editor loadValue(item) with the live item', () => {
      expect(log.loadValueArgs[0]).toEqual([items[1]]);
      expect(log.loadValueArgs[0][0]).toBe(items[1]);
    });

    it('calls the editor applyValue(item, state) with the live item and the typed value', () => {
      expect(log.applyValueArgs[0]).toHaveLength(2);
      expect(log.applyValueArgs[0][0]).toBe(items[1]);
      expect(log.applyValueArgs[0][1]).toBe('Edited 1');
    });

    it('mutates the item in place', () => {
      expect(items[1].title).toBe('Edited 1');
    });

    it('re-renders the edited cell', () => {
      expect(cellText(1, 0)).toBe('fmt:Edited 1');
    });

    it('fires onCellChange with the row, cell, item, column and grid', () => {
      const args = log.cellChange[0];
      expect([args.row, args.cell, args.column.id]).toEqual([1, 0, 'title']);
      expect(args.item).toBe(items[1]);
      expect(args.grid).toBe(grid);
    });

    it('fires onCellChange with exactly the documented payload keys and the grid provider', () => {
      const args = log.cellChange[0];
      expect(Object.keys(args).sort()).toEqual(['cell', 'column', 'command', 'grid', 'item', 'prevSerializedValue', 'provider', 'row', 'serializedValue']);
      expect(args.provider).toBe(grid.getDataProvider());
    });
  });

  describe('add-new row', () => {
    beforeEach(() => {
      log.applyValueArgs.length = 0;
      editTitle(ROWS, 'Brand new');
    });

    it('calls applyValue(item, state) on a fresh item', () => {
      const args = log.applyValueArgs[0];
      expect(args).toHaveLength(2);
      expect(items).not.toContain(args[0]);
      expect(args[1]).toBe('Brand new');
    });

    it('fires onAddNewRow with the new item and the column', () => {
      const args = log.addNewRow[0];
      expect(args.item).toBe(log.applyValueArgs[0][0]);
      expect(args.item.title).toBe('Brand new');
      expect(args.column.id).toBe('title');
    });

    it('creates the new item as a plain object holding only the edited field', () => {
      expect(Object.keys(log.addNewRow[0].item)).toEqual(['title']);
    });

    it('leaves adding the row to the onAddNewRow handler', () => {
      expect(grid.getDataLength()).toBe(ROWS);
    });

    it('fires onAddNewRow with exactly the documented payload keys and the grid provider', () => {
      const args = log.addNewRow[0];
      expect(Object.keys(args).sort()).toEqual(['column', 'grid', 'item', 'provider']);
      expect(args.provider).toBe(grid.getDataProvider());
    });
  });
});
