import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AutoSize, Column, Formatter, GridOption } from '../models/index.js';
import { ColAutosizeMode, GridAutosizeColsMode, RowSelectionMode, ValueFilterMode, WidthBehaviour } from '../slick.core.js';
import { SlickGrid } from '../slick.grid.js';

const CHAR_WIDTH = 10;

describe('autosizing a column to its content', () => {
  let container: HTMLDivElement;
  let grid: SlickGrid;

  // returns the measured width in characters, jsdom has no layout so every character is given the same width
  const measure = (values: any[], column: Partial<Column> = {}, options: Partial<GridOption> = {}, isInit = false) => {
    const data = values.map((a, id) => ({ id, a }));
    const columns = [{ id: 'a', field: 'a', name: '', width: 10, minWidth: 10, ...column }] as Column[];
    grid = new SlickGrid<any, Column>(container, data, columns, { autosizeColsMode: GridAutosizeColsMode.IgnoreViewport, ...options } as GridOption);
    grid.autosizeColumns(undefined, isInit);
    return grid.getColumns()[0].autoSize!.contentSizePx! / CHAR_WIDTH;
  };
  const text = (length: number) => 'x'.repeat(length);
  const texts = (count: number, length: number) => Array.from({ length: count }, () => text(length));

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.style.visibility === 'hidden' ? (this.textContent?.length ?? 0) * CHAR_WIDTH : 0;
    });
  });

  afterEach(() => {
    grid?.destroy(true);
    document.body.textContent = '';
    vi.restoreAllMocks();
  });

  describe('autosizeTrimOutliers', () => {
    const trim = { autosizeTrimOutliers: true };

    it('should size to the longest text by default', () => {
      expect(measure([...texts(39, 10), text(80)])).toBe(80);
    });

    it('should ignore a few texts that are much longer than the others', () => {
      expect(measure([...texts(39, 10), text(80)], {}, trim)).toBe(10);
    });

    it('should keep the longest text when it is at most 5% longer', () => {
      expect(measure([...texts(39, 57), text(60)], {}, trim)).toBe(60);
    });

    it('should keep the long texts when they are more than 5% of the values', () => {
      expect(measure([...texts(37, 10), ...texts(3, 80)], {}, trim)).toBe(80);
    });

    it('should not ignore any text when there are fewer than 20 values', () => {
      expect(measure([...texts(18, 10), text(80)], {}, trim)).toBe(80);
      grid.destroy(true);
      expect(measure([...texts(19, 10), text(80)], {}, trim)).toBe(10);
    });

    it('should not count the empty values', () => {
      expect(measure([text(30), text(30), ...Array(150).fill(''), ...Array(40).fill(null)], {}, trim)).toBe(30);
    });

    it('should give the formatter the row of the value that is measured', () => {
      const formatter: Formatter = (_row, _cell, value, _col, item) => `${value}:${item.a.length}`;

      expect(measure([text(80), ...texts(39, 10)], { formatter }, trim)).toBe('xxxxxxxxxx:10'.length);
    });

    it('should also apply to the GetLongestTextAndSub filter', () => {
      const autoSize: AutoSize = { autosizeMode: ColAutosizeMode.Content, valueFilterMode: ValueFilterMode.GetLongestTextAndSub };
      const options = { autosizeTextAvgToMWidthRatio: 1 };

      expect(measure([...texts(39, 10), text(80)], { autoSize: { ...autoSize } }, options)).toBe(80);
      grid.destroy(true);
      expect(measure([...texts(39, 10), text(80)], { autoSize: { ...autoSize } }, { ...options, ...trim })).toBe(10);
    });
  });

  describe('WidthBehaviour', () => {
    const createFormatter = (widthBehaviour?: Formatter['WidthBehaviour']) => {
      const formatter = vi.fn((_row: number, _cell: number, value: any) => (value ? `<b>${value}</b>` : '')) as unknown as Formatter;
      formatter.WidthBehaviour = widthBehaviour;
      return formatter;
    };
    const rowsMeasuredBy = (values: any[], widthBehaviour?: Formatter['WidthBehaviour'], autoSize?: AutoSize, isInit = false) => {
      const formatter = createFormatter(widthBehaviour);
      const data = values.map((a, id) => ({ id, a }));
      grid = new SlickGrid<any, Column>(container, data, [{ id: 'a', field: 'a', name: '', formatter, autoSize }] as Column[], {
        autosizeColsMode: GridAutosizeColsMode.IgnoreViewport,
      } as GridOption);
      vi.mocked(formatter as any).mockClear();
      (grid as any).getColContentSize(grid.getColumns()[0], 0, container, isInit, 0);
      return vi.mocked(formatter as any).mock.calls.map((args: any[]) => args[0]);
    };

    it.each([undefined, WidthBehaviour.Proportional])('should let the data type decide when it is %s', (widthBehaviour) => {
      expect(measure(['ab', 'abcdef', 'abc'], { formatter: createFormatter(widthBehaviour) })).toBe('abcdef'.length);
      expect(grid.getColumns()[0].autoSize!.valueFilterMode).toBe(ValueFilterMode.GetLongestText);
    });

    it('should only measure the first row for FixedAll', () => {
      expect(rowsMeasuredBy(['', 'ab', 'abcdef'], WidthBehaviour.FixedAll)).toEqual([0]);
    });

    it('should only measure the first row that has a value for FixedNonEmpty', () => {
      expect(rowsMeasuredBy([null, '', undefined, 0, 'abcdef'], WidthBehaviour.FixedNonEmpty)).toEqual([3]);
    });

    it('should measure the first row for FixedNonEmpty when the column has no values', () => {
      expect(rowsMeasuredBy([undefined, undefined], WidthBehaviour.FixedNonEmpty)).toEqual([0]);
    });

    it('should use the fixed behaviour on init too', () => {
      expect(rowsMeasuredBy(['a', 'b', 'c'], WidthBehaviour.FixedAll, { rowSelectionModeOnInit: RowSelectionMode.AllRows }, true)).toEqual([0]);
    });

    it('should keep the settings of the column for a fixed behaviour', () => {
      measure(['ab', 'abcdef'], { formatter: createFormatter(WidthBehaviour.FixedAll) });

      expect(grid.getColumns()[0].autoSize).toMatchObject({ rowSelectionMode: RowSelectionMode.FirstNRows, valueFilterMode: ValueFilterMode.None });
    });

    it('should measure each different value for Random', () => {
      const names: Record<string, string> = { a: 'a long description', bbbb: 'short' };
      const formatter: Formatter = (_row, _cell, value) => names[value];
      const values = ['a', 'bbbb', 'a', 'bbbb'];

      expect(measure(values, { formatter })).toBe('short'.length);
      grid.destroy(true);
      formatter.WidthBehaviour = WidthBehaviour.Random;
      expect(measure(values, { formatter })).toBe('a long description'.length);
    });

    it('should give the formatter numbers, not text, for Random', () => {
      const formatter: Formatter = (_row, _cell, value) => value.toFixed(2);
      formatter.WidthBehaviour = WidthBehaviour.Random;

      expect(measure([5, 12, 5], { formatter })).toBe('12.00'.length);
    });

    it('should use the behaviour of the formatterOverride when there is one', () => {
      const formatterOverride: Formatter = (_row, _cell, value) => value;
      formatterOverride.WidthBehaviour = WidthBehaviour.FixedAll;

      expect(measure(['ab', 'abcdef'], { formatter: createFormatter(), formatterOverride: formatterOverride as any })).toBe(2);
    });

    it('should be ignored by the other column modes', () => {
      expect(rowsMeasuredBy(['a', 'b', 'c'], WidthBehaviour.FixedAll, { autosizeMode: ColAutosizeMode.Content })).toEqual([0, 1, 2]);
    });
  });

  it('should measure the first row that has a value with the FirstNonEmptyRow mode', () => {
    const autoSize = { autosizeMode: ColAutosizeMode.Content, rowSelectionMode: RowSelectionMode.FirstNonEmptyRow };

    expect(measure(['', null, 'abc', 'abcdef'], { autoSize })).toBe(3);
  });
});
