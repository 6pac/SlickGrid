import { describe, expect, it, vi } from 'vitest';
import {
  DataProviderFactory,
  DataProviderType,
  markDPFormatter,
  SlickArrayDataProvider,
  SlickCustomDataViewDataProvider,
  SlickDataViewDataProvider,
  SlickDictDataProvider,
  SlickRowIndexMapKeys,
} from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { SlickGroupItemMetadataProvider } from '../slick.groupitemmetadataprovider';
import type { Column, SlickDataProvider } from '../models';

const columns = ['id', 'title', 'effort'];
const colName = (i: number) => columns[i];

function makeItems(count: number, withIds = true) {
  const items: any[] = [];
  for (let i = 0; i < count; i++) {
    items.push(withIds ? { id: i, title: `Task ${i}`, effort: i * 10 } : { title: `Task ${i}`, effort: i * 10 });
  }
  return items;
}

function makeDataView(count = 10) {
  const dv = new SlickDataView({ groupItemMetadataProvider: new SlickGroupItemMetadataProvider() });
  dv.setItems(makeItems(count));
  return dv;
}

function makeCustomView(items: any[], extra: Record<string, any> = {}) {
  return {
    getLength: () => items.length,
    getItem: (i: number) => items[i],
    getItemMetadata: (row: number) => (row === 1 ? { cssClasses: 'one' } : null),
    ...extra,
  };
}

describe('DataProviderFactory', () => {
  it('wraps a plain array', () => {
    const dp = DataProviderFactory([]);
    expect(dp).toBeInstanceOf(SlickArrayDataProvider);
    expect(dp.dataProviderType).toBe('plain javascript object');
  });

  it('wraps a Slick.DataView, recognised by its dataProviderType', () => {
    const dp = DataProviderFactory(makeDataView());
    expect(dp).toBeInstanceOf(SlickDataViewDataProvider);
    expect(dp.dataProviderType).toBe('Slick.DataView');
  });

  it('wraps a DataView-like object without a dataProviderType', () => {
    const dvLike = { getRowById: () => 0, getItemById: () => ({}), getIdPropertyName: () => 'id', getLength: () => 0, getItem: () => undefined };
    expect(DataProviderFactory(dvLike)).toBeInstanceOf(SlickDataViewDataProvider);
  });

  it('wraps a custom data view', () => {
    expect(DataProviderFactory(makeCustomView([]))).toBeInstanceOf(SlickCustomDataViewDataProvider);
  });

  it('passes an external provider through as-is, keeping its own row keys', () => {
    const rowKey = (row: number) => row * 100;
    const external = { dataProviderType: 'Flex.', rowCount: () => 3, rowKey, rowKeyType: 'index', mapRowsToKeys: () => ['own'], mapKeysToRows: () => [42] };
    const dp = DataProviderFactory(external);
    expect(dp).toBe(external);
    expect(dp.rowKey).toBe(rowKey);
    expect(dp.mapRowsToKeys!([0])).toEqual(['own']);
    expect(dp.mapKeysToRows!([0])).toEqual([42]);
  });

  it('gives an external provider without row keys index keys over its view rows', () => {
    const external: any = { dataProviderType: 'Flex.', rowCount: () => 3 };
    const dp = DataProviderFactory(external);
    expect(dp).toBe(external);
    expect(dp.rowKeyType).toBe('index');
    expect(dp.rowKey(2)).toBe(2);
    expect(dp.rowIndexFromKey(2)).toBe(2);
    expect(dp.rowIndexFromKey(3)).toBeUndefined();
    expect(dp.rowIndexFromKey(1.5)).toBeUndefined();
    expect(dp.rowIndexFromKey('2')).toBeUndefined();
    expect(dp.mapRowsToKeys!([0, 2, 5])).toEqual([0, 2]);
    expect(dp.mapKeysToRows!([2, 7, 0])).toEqual([2, 0]);
  });

  it('gives an external provider without row keys id keys when its rows carry an id', () => {
    const rows: any[] = [{ id: 'a' }, { __group: true }, { id: 'c' }];
    const external: any = { dataProviderType: 'Flex.', rowCount: () => rows.length, rowData: (row: number) => rows[row] };
    const dp = DataProviderFactory(external);
    expect(dp.rowKeyType).toBe('id');
    expect(dp.rowKey(0)).toBe('a');
    expect(dp.rowKey(1)).toBe(1);
    expect(dp.rowIndexFromKey('c')).toBe(2);
    expect(dp.rowIndexFromKey('z')).toBeUndefined();

    rows.reverse();
    expect(dp.rowIndexFromKey('c')).toBe(0);
    expect(dp.rowIndexFromKey('a')).toBe(2);
    expect(dp.mapKeysToRows!(['a', 'z', 'c'])).toEqual([2, 0]);
  });

  it('reads the id property an external provider names, by member or by getIdPropertyName()', () => {
    const rows = [{ id: 1, code: 'x' }, { id: 2, code: 'y' }];
    const byMember: any = { dataProviderType: 'Flex.', idProperty: 'code', rowCount: () => 2, rowData: (row: number) => rows[row] };
    expect(DataProviderFactory(byMember).rowKey(1)).toBe('y');
    expect(byMember.rowIndexFromKey('x')).toBe(0);

    const byMethod: any = { dataProviderType: 'Flex.', getIdPropertyName: () => 'code', rowCount: () => 2, rowData: (row: number) => rows[row] };
    expect(DataProviderFactory(byMethod).rowKey(0)).toBe('x');
  });

  it('keeps index keys for an external provider whose rows are arrays or carry no id', () => {
    const external: any = { dataProviderType: 'Flex.', rowCount: () => 2, rowData: (row: number) => [row, 'name'] };
    const dp = DataProviderFactory(external);
    expect(dp.rowKeyType).toBe('index');
    expect(dp.rowKey(1)).toBe(1);
    expect(dp.rowIndexFromKey(1)).toBe(1);
  });

  it('returns an existing built-in provider as-is', () => {
    const dp = DataProviderFactory([{ id: 1 }]);
    expect(DataProviderFactory(dp)).toBe(dp);
  });

  it('treats any other object as a custom data view, and throws on a non-object', () => {
    expect(DataProviderFactory({})).toBeInstanceOf(SlickCustomDataViewDataProvider);
    expect(() => DataProviderFactory(null)).toThrow(/unsupported data source/);
    expect(() => DataProviderFactory(42)).toThrow(/unsupported data source/);
  });
});

describe('SlickArrayDataProvider', () => {
  it('returns metadata from a getItemMetadata function attached to the array', () => {
    const items: any = makeItems(5);
    items.getItemMetadata = (row: number) => row === 1 ? { cssClasses: 'one' } : null;
    const dp = DataProviderFactory(items, colName);

    expect(dp.rowMetadata(1)).toEqual({ cssClasses: 'one' });
    expect(dp.rowMetadata(0)).toBeNull();
  });

  it('reads and writes rows and values', () => {
    const items = makeItems(5);
    const dp = DataProviderFactory(items, colName);

    expect(dp.getSourceObject()).toBe(items);
    expect(dp.rowCount()).toBe(5);
    expect(dp.rowCountUnfiltered!()).toBe(5);
    expect(dp.rowData(2)).toBe(items[2]);
    expect(dp.rowDataAsDict(2)).toBe(items[2]);
    expect(dp.getRowProps(2)).toBe(items[2]);
    expect(dp.rowMetadata(2)).toBeNull();

    expect(dp.getValueByColName(1, 'title')).toBe('Task 1');
    expect(dp.getValueByColIndex(1, 2)).toBe(10);
    expect(dp.getValueByColObject(1, { id: 'e', field: 'effort' } as Column)).toBe(10);
    expect(dp.getValue(1, 'effort')).toBe(10);
    expect(dp.getValue(1, 1)).toBe('Task 1');
    expect(dp.getValueByColName(99, 'title')).toBeUndefined();

    dp.setValueByColName(0, 'title', 'a');
    dp.setValueByColIndex(1, 1, 'b');
    dp.setValueByColObject(2, { id: 't', field: 'title' } as Column, 'c');
    dp.setValue(3, 'title', 'd');
    dp.setValue(4, 1, 'e');
    expect(items.map((item) => item.title)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });

  it('reports rows as loaded only when they exist and hold an item', () => {
    const items: any[] = [{ id: 0 }, undefined, null];
    const dp = DataProviderFactory(items);
    expect(dp.rowIsLoaded(0)).toBe(true);
    expect(dp.rowIsLoaded(1)).toBe(false);
    expect(dp.rowIsLoaded(2)).toBe(false);
    expect(dp.rowIsLoaded(3)).toBe(false);
    expect(dp.rowIsLoaded(-1)).toBe(false);
  });

  it('returns row values as an array, in the given column order or the item key order', () => {
    const dp = DataProviderFactory(makeItems(2));
    expect(dp.rowDataAsArray!(1, ['effort', 'title'])).toEqual([10, 'Task 1']);
    expect(dp.rowDataAsArray!(1)).toEqual([1, 'Task 1', 10]);
    expect(dp.rowDataAsArray!(5)).toEqual([]);
  });

  it('throws a clear error for a column index it cannot resolve', () => {
    const dp = DataProviderFactory(makeItems(2));
    expect(() => dp.getValueByColIndex(0, 1)).toThrow(/column index 1 cannot be resolved.*fnGetColNameFromIndex/);
  });

  it('adds, replaces and removes rows', () => {
    const items = makeItems(3);
    const dp = DataProviderFactory(items);

    expect(dp.rowAdd({ id: 'x' })).toBe(3);
    expect(dp.rowAdd({ id: 'y' }, 1)).toBe(1);
    expect(items.map((item) => item.id)).toEqual([0, 'y', 1, 2, 'x']);

    expect(dp.rowsAdd([{ id: 'p' }, { id: 'q' }], 0)).toBe(1);
    expect(dp.rowsAdd([{ id: 'z' }])).toBe(7);
    expect(items.map((item) => item.id)).toEqual(['p', 'q', 0, 'y', 1, 2, 'x', 'z']);

    dp.rowsRemove(2, 3);
    expect(items.map((item) => item.id)).toEqual(['p', 'q', 2, 'x', 'z']);

    dp.setRowProps(0, { id: 'P' });
    expect(items[0]).toEqual({ id: 'P' });
  });

  it('adds very large row lists in chunks, keeping their order', () => {
    const items = [{ id: 'first' }, { id: 'last' }];
    const dp = DataProviderFactory(items);
    const rows = Array.from({ length: 25000 }, (_, i) => ({ id: i }));
    expect(dp.rowsAdd(rows, 1)).toBe(25000);
    expect(items.length).toBe(25002);
    expect(items[0].id).toBe('first');
    expect(items[1].id).toBe(0);
    expect(items[25000].id).toBe(24999);
    expect(items[25001].id).toBe('last');
  });

  it('creates, clones and compares rows by index or by object', () => {
    const items = makeItems(3);
    const dp = DataProviderFactory(items);

    expect(dp.newRow()).toEqual({});
    const clone = dp.cloneRow(1);
    expect(clone).toEqual(items[1]);
    expect(clone).not.toBe(items[1]);
    expect(dp.cloneRow(items[2])).toEqual(items[2]);

    expect(dp.rowsDifferent(0, 1)).toBe(true);
    expect(dp.rowsDifferent(0, { ...items[0] })).toBe(false);
    expect(dp.rowsDifferent(0, 1, ['missing'])).toBe(false);
    expect(dp.rowsDifferent(items[0], { ...items[0], extra: 1 })).toBe(true);
    expect(dp.rowsDifferent(0, 9)).toBe(true);
  });

  it('finds values strictly or loosely, from a start row', () => {
    const dp = DataProviderFactory(makeItems(5), colName);
    expect(dp.findValue(20, 'effort')).toBe(2);
    expect(dp.findValue('20', 'effort')).toBe(-1);
    expect(dp.findValue('20', 'effort', 0, true)).toBe(2);
    expect(dp.findValue('Task 3', 1)).toBe(3);
    expect(dp.findValue(20, 'effort', 3)).toBe(-1);
  });

  it('replaces its source object', () => {
    const dp = DataProviderFactory(makeItems(2));
    const next = makeItems(4);
    const version = dp.keyVersion!();
    dp.setSourceObject(next);
    expect(dp.getSourceObject()).toBe(next);
    expect(dp.rowCount()).toBe(4);
    expect(dp.keyVersion!()).not.toBe(version);
  });

  describe('row keys', () => {
    it('is id-keyed when the items carry ids', () => {
      const items = makeItems(4).map((item) => ({ ...item, id: `r${item.id}` }));
      const dp = DataProviderFactory(items);
      expect(dp.rowKeyType).toBe('id');
      expect(dp.rowKey(2)).toBe('r2');
      expect(dp.rowIndexFromKey('r3')).toBe(3);
      expect(dp.rowIndexFromKey('nope')).toBeUndefined();
      expect(dp.rowDataFromKey!('r1')).toBe(items[1]);
      expect(dp.rowDataFromKey!('nope')).toBeUndefined();
      expect(dp.mapRowsToKeys!([0, 3, 9])).toEqual(['r0', 'r3']);
      expect(dp.mapKeysToRows!(['r3', 'nope', 'r0'])).toEqual([3, 0]);
    });

    it('is index-keyed when the items carry no ids, or when there are no items yet', () => {
      const dp = DataProviderFactory(makeItems(4, false));
      expect(dp.rowKeyType).toBe('index');
      expect(dp.rowKey(2)).toBe(2);
      expect(dp.rowIndexFromKey(2)).toBe(2);
      expect(dp.rowIndexFromKey(4)).toBeUndefined();
      expect(dp.rowIndexFromKey(-1)).toBeUndefined();
      expect(dp.rowIndexFromKey('2')).toBeUndefined();
      expect(dp.rowDataFromKey!(1)).toEqual({ title: 'Task 1', effort: 10 });
      expect(DataProviderFactory([]).rowKeyType).toBe('index');
    });

    it('detects the key type again once items arrive', () => {
      const items: any[] = [];
      const dp = DataProviderFactory(items);
      expect(dp.rowKeyType).toBe('index');
      items.push({ id: 'a' });
      expect(dp.rowKeyType).toBe('id');
    });

    it('honours an idProperty option and a forced key type', () => {
      const items = [{ code: 'A' }, { code: 'B' }];
      const byCode = DataProviderFactory(items, undefined, { idProperty: 'code' });
      expect(byCode.rowKeyType).toBe('id');
      expect(byCode.rowIndexFromKey('B')).toBe(1);

      const forced = DataProviderFactory(makeItems(3), undefined, { rowKeyType: 'index' });
      expect(forced.rowKeyType).toBe('index');
      expect(forced.rowKey(1)).toBe(1);
    });

    it('falls back to the view row for an item without an id', () => {
      const dp = DataProviderFactory([{ id: 'a' }, { title: 'no id' }, { id: { not: 'a key' } }]);
      expect(dp.rowKey(1)).toBe(1);
      expect(dp.rowKey(2)).toBe(2);
    });

    it('keeps id lookups right when the array is changed from outside the provider', () => {
      const items = makeItems(3).map((item) => ({ ...item, id: `r${item.id}` }));
      const dp = DataProviderFactory(items);
      expect(dp.rowIndexFromKey('r2')).toBe(2);

      items.unshift({ id: 'new', title: '', effort: 0 });
      expect(dp.rowIndexFromKey('r2')).toBe(3);
      expect(dp.rowIndexFromKey('new')).toBe(0);

      items.reverse();
      expect(dp.rowIndexFromKey('new')).toBe(3);
      expect(dp.rowIndexFromKey('r0')).toBe(2);
    });

    it('bumps keyVersion when rows are added or removed, through the provider or from outside', () => {
      const items = makeItems(3, false);
      const dp = DataProviderFactory(items);
      const v0 = dp.keyVersion!();
      expect(dp.keyVersion!()).toBe(v0);
      dp.rowAdd({});
      const v1 = dp.keyVersion!();
      expect(v1).toBeGreaterThan(v0);
      items.push({});
      const v2 = dp.keyVersion!();
      expect(v2).toBeGreaterThan(v1);
      expect(dp.keyVersion!()).toBe(v2);
      dp.rowsRemove(0, 1);
      expect(dp.keyVersion!()).toBeGreaterThan(v2);
    });
  });
});

describe('SlickDataViewDataProvider', () => {
  it('reads view rows and counts filtered and unfiltered rows', () => {
    const dv = makeDataView(10);
    dv.setFilter((item: any) => item.id % 2 === 0);
    const dp = DataProviderFactory(dv, colName);

    expect(dp.rowCount()).toBe(5);
    expect(dp.rowCountUnfiltered!()).toBe(10);
    expect(dp.rowData(1)).toBe(dv.getItemById(2));
    expect(dp.getValueByColName(1, 'title')).toBe('Task 2');
    expect(dp.getValueByColIndex(2, 1)).toBe('Task 4');
    expect(dp.getValueByColName(50, 'title')).toBeUndefined();
    expect(dp.rowIsLoaded(4)).toBe(true);
    expect(dp.rowIsLoaded(5)).toBe(false);
    expect(dp.findValue('Task 6', 'title')).toBe(3);
  });

  it('counts the view when the DataView-like source has no getItemCount', () => {
    const dvLike = { getRowById: () => 0, getItemById: () => ({}), getIdPropertyName: () => 'id', getLength: () => 4, getItem: () => ({}) };
    expect(DataProviderFactory(dvLike).rowCountUnfiltered!()).toBe(4);
  });

  it('returns group metadata for group rows, and null for data rows and sources without metadata', () => {
    const dv = makeDataView(4);
    dv.setGrouping({ getter: (item: any) => item.effort >= 20 });
    const dp = DataProviderFactory(dv);
    expect(dp.rowMetadata(0)).toEqual(expect.objectContaining({ selectable: false }));
    expect(dp.rowMetadata(1)).toBeNull();

    const dvLike = { getRowById: () => 0, getItemById: () => ({}), getIdPropertyName: () => 'id', getLength: () => 1, getItem: () => ({}) };
    expect(DataProviderFactory(dvLike).rowMetadata(0)).toBeNull();
  });

  it('writes a value and refreshes the view, so a filtered-out edit leaves the view', () => {
    const dv = makeDataView(4);
    dv.setFilter((item: any) => item.effort < 100);
    const dp = DataProviderFactory(dv);
    const onRowsChanged = vi.fn();
    dv.onRowsChanged.subscribe(onRowsChanged);

    dp.setValueByColName(1, 'title', 'Edited');
    expect(dv.getItemById(1).title).toBe('Edited');
    expect(onRowsChanged).toHaveBeenCalled();

    dp.setValueByColName(1, 'effort', 500);
    expect(dp.rowCount()).toBe(3);
    expect(dp.rowIndexFromKey(1)).toBeUndefined();
    expect(dp.rowDataFromKey!(1)).toEqual(expect.objectContaining({ effort: 500 }));
  });

  it('writes into a group row without touching the items', () => {
    const dv = makeDataView(4);
    dv.setGrouping({ getter: 'effort' });
    const dp = DataProviderFactory(dv);
    dp.setValueByColName(0, 'note', 'x');
    expect(dp.rowData(0).note).toBe('x');
    expect(dv.getItems().every((item: any) => item.note === undefined)).toBe(true);
  });

  it('replaces an item by its id', () => {
    const dv = makeDataView(3);
    const dp = DataProviderFactory(dv);
    dp.setRowProps(0, { id: 2, title: 'Replaced', effort: 0 });
    expect(dv.getItemById(2).title).toBe('Replaced');
  });

  it('adds rows before a view row, appends without one, and returns the new view row', () => {
    const dv = makeDataView(4);
    const dp = DataProviderFactory(dv);

    expect(dp.rowAdd({ id: 'end' })).toBe(4);
    expect(dp.rowAdd({ id: 'mid' }, 2)).toBe(2);
    expect(dp.rowAdd({ id: 'past' }, 99)).toBe(6);
    expect(dp.rowsAdd([{ id: 'a' }, { id: 'b' }], 0)).toBe(1);
    expect(dp.rowsAdd([{ id: 'c' }])).toBe(9);
    expect(dp.rowsAdd([])).toBe(-1);
    expect(dv.getItems().map((item: any) => item.id)).toEqual(['a', 'b', 0, 1, 'mid', 2, 3, 'end', 'past', 'c']);
  });

  it('inserts before the item behind a filtered view row, and returns -1 for a row the filter hides', () => {
    const dv = makeDataView(6);
    dv.setFilter((item: any) => item.id === 'hidden' ? false : item.id % 2 === 0);
    const dp = DataProviderFactory(dv);
    // view rows: 0, 2, 4 -> inserting before view row 1 goes before item 2
    expect(dp.rowAdd({ id: 8 }, 1)).toBe(1);
    expect(dv.getItems().map((item: any) => item.id)).toEqual([0, 1, 8, 2, 3, 4, 5]);
    expect(dp.rowAdd({ id: 'hidden' })).toBe(-1);
  });

  it('skips group rows when finding where to insert', () => {
    const dv = makeDataView(4);
    dv.setGrouping({ getter: (item: any) => item.id < 2 ? 'low' : 'high' });
    const dp = DataProviderFactory(dv);
    // view: [group high, 2, 3, group low, 0, 1]
    const groupRow = [0, 1, 2, 3].find((row) => dp.rowData(row).__group && dp.rowData(row).value === 'low')!;
    dp.rowAdd({ id: 'x' }, groupRow);
    expect(dv.getItems().map((item: any) => item.id)).toEqual(['x', 0, 1, 2, 3]);
    dp.rowAdd({ id: 'y' }, dp.rowCount() - 1 + 1);
    expect(dv.getItems().map((item: any) => item.id).pop()).toBe('y');
  });

  it('appends when no data row follows the insert point', () => {
    const dv = makeDataView(2);
    dv.setGrouping({ getter: 'id' });
    dv.collapseAllGroups();
    const dp = DataProviderFactory(dv);
    const lastRow = dp.rowCount() - 1;
    expect(dp.rowData(lastRow).__group).toBe(true);
    dp.rowAdd({ id: 'z' }, lastRow);
    expect(dv.getItems().map((item: any) => item.id)).toEqual([0, 1, 'z']);
  });

  it('removes the items behind a range of view rows, ignoring group rows and rows past the end', () => {
    const dv = makeDataView(6);
    dv.setFilter((item: any) => item.id % 2 === 0);
    const dp = DataProviderFactory(dv);
    dp.rowsRemove(1, 5);
    expect(dv.getItems().map((item: any) => item.id)).toEqual([0, 1, 3, 5]);

    const grouped = makeDataView(3);
    grouped.setGrouping({ getter: 'effort' });
    const gdp = DataProviderFactory(grouped);
    gdp.rowsRemove(0, 2);
    expect(grouped.getItems().map((item: any) => item.id)).toEqual([1, 2]);
  });

  describe('row keys', () => {
    it('is id-keyed, and keys survive sort and filter', () => {
      const dv = makeDataView(6);
      const dp = DataProviderFactory(dv);
      expect(dp.rowKeyType).toBe('id');
      expect(dp.rowKey(3)).toBe(3);

      dv.sort((a: any, b: any) => b.id - a.id);
      expect(dp.rowIndexFromKey(3)).toBe(2);
      dv.setFilter((item: any) => item.id !== 5);
      expect(dp.rowIndexFromKey(3)).toBe(1);
      expect(dp.rowIndexFromKey(5)).toBeUndefined();
      expect(dp.rowDataFromKey!(5)).toBe(dv.getItemById(5));
      expect(dp.mapKeysToRows!([5, 3, 0])).toEqual([1, 4]);
      expect(dp.mapRowsToKeys!([0, 4])).toEqual([4, 0]);
      expect(dp.keyVersion!()).toBe(0);
    });

    it('uses the DataView id property', () => {
      const dv = new SlickDataView({});
      dv.setItems([{ code: 'a' }, { code: 'b' }], 'code');
      const dp = DataProviderFactory(dv);
      expect(dp.rowKey(1)).toBe('b');
      expect(dp.rowIndexFromKey('b')).toBe(1);
    });

    it('falls back to the view row for group rows', () => {
      const dv = makeDataView(2);
      dv.setGrouping({ getter: 'effort' });
      const dp = DataProviderFactory(dv);
      expect(dp.rowKey(0)).toBe(0);
      expect(dp.rowKey(1)).toBe(0);
    });

    it('can be forced to index keys', () => {
      const dv = makeDataView(3);
      const dp = DataProviderFactory(dv, undefined, { rowKeyType: 'index' });
      expect(dp.rowKey(2)).toBe(2);
      expect(dp.rowIndexFromKey(2)).toBe(2);
      expect(dp.rowDataFromKey!(1)).toBe(dv.getItem(1));
    });
  });
});

describe('SlickCustomDataViewDataProvider', () => {
  it('reads through the view, preferring its getCellValue', () => {
    const items = makeItems(3);
    const dp = DataProviderFactory(makeCustomView(items), colName);
    expect(dp.rowCount()).toBe(3);
    expect(dp.rowData(1)).toBe(items[1]);
    expect(dp.rowMetadata(1)).toEqual({ cssClasses: 'one' });
    expect(dp.rowMetadata(0)).toBeNull();
    expect(dp.getValueByColName(2, 'title')).toBe('Task 2');
    expect(dp.getValueByColName(7, 'title')).toBeUndefined();

    const withCellValue = DataProviderFactory(makeCustomView(items, { getCellValue: (i: number, field: string) => `${field}@${i}` }));
    expect(withCellValue.getValueByColName(2, 'title')).toBe('title@2');

    const noMetadata = DataProviderFactory({ getLength: () => 1, getItem: () => ({}) });
    expect(noMetadata.rowMetadata(0)).toBeNull();
  });

  it('falls back to length and indexing when the view has no getLength or getItem', () => {
    const arrayLike: any = { 0: { id: 'a', title: 'A' }, length: 1 };
    const dp = DataProviderFactory(arrayLike);
    expect(dp.rowCount()).toBe(1);
    expect(dp.rowData(0)).toBe(arrayLike[0]);
    expect(dp.getValueByColName(0, 'title')).toBe('A');
    expect(dp.rowKey(0)).toBe('a');
    expect(DataProviderFactory({ getItemMetadata: () => null }).rowCount()).toBe(0);
  });

  it('edits items in place but cannot add, remove or replace rows', () => {
    const items = makeItems(2);
    const dp = DataProviderFactory(makeCustomView(items));
    dp.setValueByColName(0, 'title', 'Edited');
    expect(items[0].title).toBe('Edited');
    expect(() => dp.rowAdd({})).toThrow(/rowAdd\(\) is not supported by a 'Slick.CustomDataView' provider/);
    expect(() => dp.rowsAdd([{}])).toThrow(/rowsAdd/);
    expect(() => dp.rowsRemove(0, 1)).toThrow(/rowsRemove/);
    expect(() => dp.setRowProps(0, {})).toThrow(/setRowProps/);
  });

  it('is index-keyed when the items carry no ids', () => {
    const dp = DataProviderFactory(makeCustomView(makeItems(3, false)));
    expect(dp.rowKeyType).toBe('index');
    expect(dp.rowKey(1)).toBe(1);
    expect(dp.rowIndexFromKey(1)).toBe(1);
    expect(DataProviderFactory(makeCustomView([])).rowKeyType).toBe('index');
  });

  it('is id-keyed by item ids, by scanning when the view has no getRowById', () => {
    const items = makeItems(3).map((item) => ({ ...item, id: `r${item.id}` }));
    const dp = DataProviderFactory(makeCustomView(items));
    expect(dp.rowKeyType).toBe('id');
    expect(dp.rowKey(2)).toBe('r2');
    expect(dp.rowIndexFromKey('r2')).toBe(2);
    expect(dp.rowIndexFromKey('nope')).toBeUndefined();
  });

  it('uses the view getRowById and id property when it has them', () => {
    const items = [{ code: 'a' }, { code: 'b' }];
    const getRowById = vi.fn((id: string) => (id === 'b' ? 1 : undefined));
    const dp = DataProviderFactory(makeCustomView(items, { getRowById, getIdPropertyName: () => 'code' }));
    expect(dp).toBeInstanceOf(SlickCustomDataViewDataProvider);
    expect(dp.rowKeyType).toBe('id');
    expect(dp.rowKey(1)).toBe('b');
    expect(dp.rowIndexFromKey('b')).toBe(1);
    expect(dp.rowIndexFromKey('z')).toBeUndefined();
    expect(getRowById).toHaveBeenCalledWith('b');
  });

  it('is id-keyed by an idProperty option', () => {
    const dp = DataProviderFactory(makeCustomView([{ code: 'a' }]), undefined, { idProperty: 'code' });
    expect(dp.rowKeyType).toBe('id');
    expect(dp.rowIndexFromKey('a')).toBe(0);
  });
});

describe('SlickDictDataProvider', () => {
  it('is a single row over a dict', () => {
    const dict: any = { title: 'Form', effort: 5 };
    const dp = new SlickDictDataProvider(dict, colName);
    expect(dp.dataProviderType).toBe('dict');
    expect(dp.rowCount()).toBe(1);
    expect(dp.rowData(0)).toBe(dict);
    expect(dp.rowData(1)).toBeUndefined();
    expect(dp.rowIsLoaded(0)).toBe(true);
    expect(dp.rowIsLoaded(1)).toBe(false);
    expect(dp.rowMetadata(0)).toBeNull();
    expect(dp.getValueByColName(0, 'title')).toBe('Form');
    expect(dp.getValueByColName(1, 'title')).toBeUndefined();
    expect(dp.getValueByColIndex(0, 2)).toBe(5);

    dp.setValueByColName(0, 'title', 'Edited');
    expect(dict.title).toBe('Edited');
    expect(() => dp.setValueByColName(1, 'title', 'x')).toThrow(/single row 0, not row 1/);

    const next = { title: 'Next' };
    dp.setRowProps(0, next);
    expect(dp.getSourceObject()).toBe(next);
    expect(() => dp.setRowProps(2, {})).toThrow(/single row 0/);

    expect(dp.rowKeyType).toBe('index');
    expect(dp.rowKey(0)).toBe(0);
    expect(dp.rowIndexFromKey(0)).toBe(0);
    expect(dp.rowIndexFromKey(1)).toBeUndefined();
  });

  it('cannot add or remove rows', () => {
    const dp = new SlickDictDataProvider({});
    expect(() => dp.rowAdd({})).toThrow(/rowAdd\(\) is not supported by a 'dict' provider/);
    expect(() => dp.rowsAdd([{}])).toThrow(/rowsAdd/);
    expect(() => dp.rowsRemove(0, 1)).toThrow(/rowsRemove/);
  });

  it('keys its row by the dict id when it has one, and answers to its own dictRow', () => {
    const dp = new SlickDictDataProvider({ id: 7, title: 'Form' }, undefined, { dictRow: 3 });
    expect(dp.rowKeyType).toBe('id');
    expect(dp.rowKey(3)).toBe(7);
    expect(dp.rowIndexFromKey(7)).toBe(3);
    expect(dp.rowIndexFromKey(3)).toBeUndefined();

    const noId = new SlickDictDataProvider({ title: 'Form' }, undefined, { dictRow: 3 });
    expect(noId.rowKeyType).toBe('index');
    expect(noId.rowKey(3)).toBe(3);
    expect(noId.rowIndexFromKey(3)).toBe(3);
    expect(noId.rowIndexFromKey(0)).toBeUndefined();
  });
});

describe('SlickRowIndexMapKeys (index-keyed sources such as FlexTable)', () => {
  /** A minimal FlexView-like source: base rows plus a rowIndexMap view over them, with a lookup version. */
  function makeIndexedSource(count: number, trackEdits = false) {
    const base = Array.from({ length: count }, (_, i) => ({ name: `row ${i}`, deleted: false }));
    const source = {
      base,
      rowIndexMap: base.map((_, i) => i),
      version: 0,
      filter(fn: (row: any) => boolean) {
        source.rowIndexMap = base.map((_, i) => i).filter((i) => fn(base[i]) && !base[i].deleted);
        source.version++;
      },
      sortDescending() {
        source.rowIndexMap = source.rowIndexMap.slice().sort((a, b) => b - a);
        source.version++;
      },
      hardDelete(viewRow: number) {
        const baseIndex = source.rowIndexMap[viewRow];
        if (trackEdits) {
          base[baseIndex].deleted = true;
          source.rowIndexMap.splice(viewRow, 1);
        } else {
          base.splice(baseIndex, 1);
          source.rowIndexMap.splice(viewRow, 1);
          source.rowIndexMap = source.rowIndexMap.map((i) => (i > baseIndex ? i - 1 : i));
        }
        source.version++;
        return baseIndex;
      },
    };
    const keys = new SlickRowIndexMapKeys(() => source.rowIndexMap, () => source.version);
    return { source, keys };
  }

  it('keys a view row by its base index', () => {
    const { source, keys } = makeIndexedSource(5);
    source.filter((row) => row.name !== 'row 1');
    expect(keys.rowKeyType).toBe('index');
    expect(keys.rowKey(1)).toBe(2);
    expect(keys.rowIndexFromKey(2)).toBe(1);
    expect(keys.rowIndexFromKey(1)).toBeUndefined();
    expect(keys.rowIndexFromKey('2')).toBeUndefined();
  });

  it('keeps keys through filter and sort', () => {
    const { source, keys } = makeIndexedSource(6);
    const key = keys.rowKey(4);
    const name = source.base[key as number].name;

    source.filter((row) => row.name !== 'row 0' && row.name !== 'row 2');
    expect(source.base[source.rowIndexMap[keys.rowIndexFromKey(key)!]].name).toBe(name);
    expect(keys.rowIndexFromKey(key)).toBe(2);

    source.sortDescending();
    expect(keys.rowIndexFromKey(key)).toBe(1);
    expect(source.base[source.rowIndexMap[keys.rowIndexFromKey(key)!]].name).toBe(name);
  });

  it('rebuilds its reverse map when the version changes or the map is replaced', () => {
    const { source, keys } = makeIndexedSource(3);
    expect(keys.rowIndexFromKey(2)).toBe(2);
    source.rowIndexMap.reverse();
    expect(keys.rowIndexFromKey(2)).toBe(2);
    source.version++;
    expect(keys.rowIndexFromKey(2)).toBe(0);
    source.rowIndexMap = [1, 0, 2];
    expect(keys.rowIndexFromKey(2)).toBe(2);
    expect(keys.keyVersion()).toBe(source.version);
  });

  it('renumbers keys on a hard delete: held keys are remapped or dropped', () => {
    const { source, keys } = makeIndexedSource(6);
    const held = [0, 2, 3, 5];
    const names = held.map((key) => source.base[key].name);
    const versionBefore = keys.keyVersion();

    const removed = source.hardDelete(2);
    expect(keys.keyVersion()).not.toBe(versionBefore);

    const remapped = SlickRowIndexMapKeys.remapAfterRemove(held, [removed]);
    expect(remapped).toEqual([0, 2, 4]);
    expect(remapped.map((key) => source.base[key].name)).toEqual(names.filter((n) => n !== 'row 2'));
    expect(remapped.map((key) => keys.rowIndexFromKey(key))).toEqual([0, 2, 4]);
  });

  it('remaps across several removed keys in any order', () => {
    expect(SlickRowIndexMapKeys.remapAfterRemove([0, 1, 4, 7, 9], [8, 1, 3])).toEqual([0, 2, 5, 6]);
    expect(SlickRowIndexMapKeys.remapAfterRemove([3, 4], [])).toEqual([3, 4]);
  });

  it('keeps keys on a delete when edits are tracked, since deleted rows stay in the store', () => {
    const { source, keys } = makeIndexedSource(4, true);
    const key = keys.rowKey(3);
    source.hardDelete(1);
    expect(keys.rowIndexFromKey(key)).toBe(2);
    expect(source.base[key as number].name).toBe('row 3');
    expect(keys.rowIndexFromKey(1)).toBeUndefined();
  });

  it('plugs into an external provider, which keeps it through the factory', () => {
    const { source, keys } = makeIndexedSource(3);
    const provider = {
      dataProviderType: 'Flex.',
      rowCount: () => source.rowIndexMap.length,
      rowKeyType: keys.rowKeyType,
      rowKey: (row: number) => keys.rowKey(row),
      rowIndexFromKey: (key: number | string) => keys.rowIndexFromKey(key),
      keyVersion: () => keys.keyVersion(),
    };
    const dp = DataProviderFactory(provider) as SlickDataProvider;
    source.sortDescending();
    expect(dp.rowKey(0)).toBe(2);
    expect(dp.mapRowsToKeys!([0, 1])).toEqual([2, 1]);
    expect(dp.mapKeysToRows!([0, 9])).toEqual([2]);
  });
});

describe('markDPFormatter', () => {
  it('flags a formatter as using the DataProvider convention and returns it', () => {
    const fn = (row: number, _cell: number, value: any, _col: Column, _grid: any, dataProvider: SlickDataProvider, hasRow: boolean) =>
      `${row}:${value}:${hasRow}:${dataProvider.rowCount()}`;
    const marked = markDPFormatter(fn);
    expect(marked).toBe(fn);
    expect(marked.usesDataProvider).toBe(true);
    expect(marked(1, 0, 'v', {} as Column, {} as any, DataProviderFactory([{}]), true)).toBe('1:v:true:1');
  });
});

describe('SlickDataView DataProvider extensions', () => {
  it('identifies itself to the factory', () => {
    expect(makeDataView().dataProviderType).toBe('Slick.DataView');
  });

  it('reads and writes view rows by column name', () => {
    const dv = makeDataView(4);
    dv.setFilter((item: any) => item.id > 0);
    expect(dv.getValueByColName(0, 'title')).toBe('Task 1');
    expect(dv.getValueByColName(10, 'title')).toBeUndefined();
    expect(dv.rowDataAsDict(0)).toBe(dv.getItemById(1));
    expect(dv.rowIsLoaded(2)).toBe(true);
    expect(dv.rowIsLoaded(3)).toBe(false);
    expect(dv.rowIsLoaded(-1)).toBe(false);

    const onRowsChanged = vi.fn();
    dv.onRowsChanged.subscribe(onRowsChanged);
    dv.setValueByColName(0, 'title', 'Edited');
    expect(dv.getItemById(1).title).toBe('Edited');
    expect(onRowsChanged).toHaveBeenCalled();
  });

  it('refreshes instead of updating when the row is not a known item', () => {
    const dv = makeDataView(2);
    dv.setGrouping({ getter: 'effort' });
    const refresh = vi.spyOn(dv, 'refresh');
    dv.setValueByColName(0, 'note', 'group');
    expect(refresh).toHaveBeenCalled();
    expect(dv.getItems().every((item: any) => item.note === undefined)).toBe(true);
  });

  it('reads and writes underlying items by index, ignoring the filter', () => {
    const dv = makeDataView(4);
    dv.setFilter((item: any) => item.id > 1);
    expect(dv.getLengthUnfiltered()).toBe(4);
    expect(dv.getValueByColNameUnfiltered(0, 'title')).toBe('Task 0');
    expect(dv.getValueByColNameUnfiltered(9, 'title')).toBeUndefined();
    dv.setValueByColNameUnfiltered(0, 'title', 'Hidden edit');
    expect(dv.getItemById(0).title).toBe('Hidden edit');
    expect(dv.getRowUnfiltered(1)).toBe(dv.getItemById(1));
    expect(dv.rowDataAsDictUnfiltered(1)).toBe(dv.getItemById(1));
    expect(dv.rowIsLoadedUnfiltered(3)).toBe(true);
    expect(dv.rowIsLoadedUnfiltered(4)).toBe(false);
    expect(dv.rowIsLoadedUnfiltered(-1)).toBe(false);

    dv.setRowUnfiltered(0, { id: 3, title: 'Replaced', effort: 0 });
    expect(dv.getItemById(3).title).toBe('Replaced');
  });
});

describe('DataProviderType', () => {
  it('names every built-in provider type and keeps the raw source reachable', () => {
    const array = makeItems(2);
    const dataView = new SlickDataView({ inlineFilters: false });
    dataView.setItems(makeItems(2));
    const custom = { getLength: () => 1, getItem: () => ({ id: 1 }) };
    const dict = { a: 1 };
    const flex = { dataProviderType: 'Flex.', rowCount: () => 0 };

    const cases: Array<[any, string]> = [
      [array, DataProviderType.Array],
      [dataView, DataProviderType.DataView],
      [custom, DataProviderType.CustomDataView],
      [flex, DataProviderType.Flex],
    ];
    cases.forEach(([source, type]) => {
      const provider = DataProviderFactory(source, colName);
      expect(provider.dataProviderType).toBe(type);
    });
    expect(DataProviderFactory(array, colName).getSourceObject()).toBe(array);
    expect(DataProviderFactory(dataView, colName).getSourceObject()).toBe(dataView);
    expect(new SlickDictDataProvider(dict).dataProviderType).toBe(DataProviderType.Dict);
    expect(new SlickDictDataProvider(dict).getSourceObject()).toBe(dict);
    expect(DataProviderType).toEqual({ Array: 'plain javascript object', DataView: 'Slick.DataView', CustomDataView: 'Slick.CustomDataView', Dict: 'dict', Flex: 'Flex.' });
  });
});
