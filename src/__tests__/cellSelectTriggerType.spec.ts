import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption, SelectionModel } from '../models/index.js';
import { SlickCellSelectionModel } from '../plugins/slick.cellselectionmodel.js';
import { SlickCheckboxSelectColumn } from '../plugins/slick.checkboxselectcolumn.js';
import { SlickHybridSelectionModel } from '../plugins/slick.hybridselectionmodel.js';
import { SlickRowSelectionModel } from '../plugins/slick.rowselectionmodel.js';
import { CellSelectTriggerType, SlickEvent, SlickRange } from '../slick.core.js';
import { SlickGrid } from '../slick.grid.js';

const { Click, Keypress } = CellSelectTriggerType;

describe('cellSelectTriggerType', () => {
  let container: HTMLDivElement;
  let grid: SlickGrid;
  let activeCell: any[];
  let rows: any[];
  let ranges: any[];

  const createGrid = (model: SelectionModel, columns?: Column[], options?: Partial<GridOption>) => {
    const data = [0, 1, 2, 3].map((id) => ({ id, a: `a${id}`, b: `b${id}` }));
    grid = new SlickGrid<any, Column>(
      container,
      data,
      columns ?? [
        { id: 'a', field: 'a', name: 'A' },
        { id: 'b', field: 'b', name: 'B' },
      ],
      { enableCellNavigation: true, multiSelect: true, ...options } as GridOption
    );
    grid.setSelectionModel(model);
    activeCell = [];
    rows = [];
    ranges = [];
    grid.onActiveCellChanged.subscribe((_e, args) => activeCell.push(args.cellSelectTriggerType));
    grid.onSelectedRowsChanged.subscribe((_e, args) => rows.push(args.cellSelectTriggerType));
    model.onSelectedRangesChanged.subscribe((e) => ranges.push(e.getNativeEvent<CustomEvent>()?.detail?.cellSelectTriggerType));
  };
  const fire = (row: number, event: Event) => grid.getCellNode(row, 0)!.dispatchEvent(event);
  const click = (row: number, init: MouseEventInit = {}) => fire(row, new MouseEvent('click', { bubbles: true, ...init }));
  const press = (key: string, init: KeyboardEventInit = {}) =>
    fire(grid.getActiveCell()!.row, new KeyboardEvent('keydown', { key, bubbles: true, ...init }));
  const reset = () => [activeCell, rows, ranges].forEach((list) => (list.length = 0));

  beforeEach(() => {
    container = document.createElement('div');
    container.style.height = '600px';
    container.style.width = '800px';
    Object.defineProperty(container, 'clientHeight', { value: 600 });
    Object.defineProperty(container, 'clientWidth', { value: 800 });
    document.body.appendChild(container);
  });

  afterEach(() => {
    grid?.destroy(true);
    document.body.textContent = '';
  });

  describe.each([
    ['row', () => new SlickRowSelectionModel()],
    ['cell', () => new SlickCellSelectionModel()],
    ['hybrid', () => new SlickHybridSelectionModel()],
  ])('with the %s selection model', (_name, createModel) => {
    beforeEach(() => createGrid(createModel()));

    it('should be Click after a click', () => {
      click(1);

      expect(activeCell).toEqual([Click]);
      expect(rows).toEqual([Click]);
      expect(ranges).toEqual([Click]);
    });

    it('should be Keypress after moving with an arrow key', () => {
      click(1);
      reset();
      press('ArrowDown');

      expect(activeCell).toEqual([Keypress]);
      expect(rows).toEqual([Keypress]);
      expect(ranges).toEqual([Keypress]);
    });

    it('should be undefined when code moves the active cell or selects, even after a user action', () => {
      click(1);
      reset();
      grid.setActiveCell(2, 0);
      grid.setSelectedRows([3]);

      expect(activeCell).toEqual([undefined]);
      expect(rows).toEqual([undefined, undefined]);
      expect(ranges).toEqual([undefined, undefined]);
    });
  });

  it('should be Click when Ctrl+click adds a row', () => {
    createGrid(new SlickRowSelectionModel());
    click(0);
    reset();
    click(2, { ctrlKey: true });

    expect(rows).toEqual([Click]);
    expect(grid.getSelectedRows()).toEqual([0, 2]);
  });

  it('should be Keypress when Shift+Arrow extends the selection', () => {
    createGrid(new SlickCellSelectionModel());
    click(0);
    reset();
    press('ArrowDown', { shiftKey: true });

    expect(rows).toEqual([Keypress]);
    expect(grid.getSelectedRows()).toEqual([0, 1]);
  });

  it('should be set when a checkbox toggles a row', () => {
    const checkbox = new SlickCheckboxSelectColumn();
    createGrid(new SlickRowSelectionModel({ selectActiveRow: false }), [checkbox.getColumnDefinition(), { id: 'a', field: 'a', name: 'A' }]);
    grid.registerPlugin(checkbox);
    grid.invalidate();
    grid.getCellNode(1, 0)!.querySelector('input')!.click();
    press(' ');

    expect(rows).toEqual([Click, Keypress]);
  });

  it('should be Click during a drag, including the timer that auto-scrolls between its events', () => {
    createGrid(new SlickRowSelectionModel());
    grid.onDragInit.subscribe((e) => e.stopImmediatePropagation());
    const options = { bubbles: true, button: 0 };
    fire(0, new MouseEvent('mousedown', options));
    fire(1, new MouseEvent('mousemove', options));

    expect(grid.getCellSelectTriggerType()).toBe(Click);

    window.dispatchEvent(new MouseEvent('mouseup', options));

    expect(grid.getCellSelectTriggerType()).toBeUndefined();
  });

  it('should be set for a selection model that does not provide it', () => {
    const onSelectedRangesChanged = new SlickEvent<SlickRange[]>('onSelectedRangesChanged');
    const model = {
      pluginName: 'Custom',
      onSelectedRangesChanged,
      init: (g: SlickGrid) => g.onClick.subscribe((_e, args) => onSelectedRangesChanged.notify([new SlickRange(args.row, 0)])),
      destroy: () => {},
      getOptions: () => ({}),
      setOptions: () => {},
      getSelectedRanges: () => [],
      setSelectedRanges: () => {},
      refreshSelections: () => {},
    } as unknown as SelectionModel;
    createGrid(model);
    click(1);

    expect(rows).toEqual([Click]);
  });

  it('should be cleared when a handler throws', () => {
    createGrid(new SlickRowSelectionModel());
    vi.spyOn(grid.onClick, 'notify').mockImplementationOnce(() => {
      throw new Error('handler error');
    });
    const onError = vi.fn((e: ErrorEvent) => e.preventDefault());
    window.addEventListener('error', onError);
    click(1);
    window.removeEventListener('error', onError);

    expect(onError).toHaveBeenCalled();
    expect(grid.getCellSelectTriggerType()).toBeUndefined();
  });
});
