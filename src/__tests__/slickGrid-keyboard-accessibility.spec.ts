import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Column, GridOption } from '../models';
import { SlickCellMenu } from '../plugins/slick.cellmenu';
import { SlickCheckboxSelectColumn } from '../plugins/slick.checkboxselectcolumn';
import { SlickContextMenu } from '../plugins/slick.contextmenu';
import { SlickRowSelectionModel } from '../plugins/slick.rowselectionmodel';
import type { SlickGroup } from '../slick.core';
import { SlickDataView } from '../slick.dataview';
import { SlickGrid } from '../slick.grid';
import { SlickGroupItemMetadataProvider } from '../slick.groupitemmetadataprovider';

describe('SlickGrid keyboard accessibility', () => {
  let grid: SlickGrid | undefined;
  let container: HTMLDivElement;

  const createGrid = (data: { id: number }[] | SlickDataView, columns: Column[], options: GridOption = {}) => {
    container = document.createElement('div');
    container.style.width = '600px';
    container.style.height = '300px';
    Object.defineProperties(container, {
      clientWidth: { value: 600 },
      clientHeight: { value: 300 },
    });
    document.body.appendChild(container);
    grid = new SlickGrid(container, data, columns, { enableCellNavigation: true, ...options });
    return grid;
  };

  const pressKey = (node: Element, key: string, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    node.dispatchEvent(event);
    return event;
  };

  const createCheckboxGrid = (showHeaderRow = false) => {
    const selector = new SlickCheckboxSelectColumn({ hideInColumnTitleRow: showHeaderRow, hideInFilterHeaderRow: !showHeaderRow });
    const checkboxGrid = createGrid([{ id: 1 }, { id: 2 }], [selector.getColumnDefinition()], { explicitInitialization: true, showHeaderRow });
    checkboxGrid.setSelectionModel(new SlickRowSelectionModel({ selectActiveRow: false }));
    checkboxGrid.registerPlugin(selector);
    checkboxGrid.init();
    return checkboxGrid;
  };

  afterEach(() => {
    grid?.destroy(true);
    grid = undefined;
    container?.remove();
  });

  it('announces partial row selection and restores focus after selecting all', () => {
    const grid = createCheckboxGrid();
    grid.setActiveCell(0, 0);
    grid.focus();
    const cell = grid.getCellNode(0, 0)!;

    expect(pressKey(cell, 'Enter').defaultPrevented).toBe(true);
    const selectedCell = grid.getCellNode(0, 0)!;
    expect(selectedCell).not.toBe(cell);
    expect(document.activeElement).toBe(selectedCell);
    expect(selectedCell.closest('.slick-row')?.getAttribute('aria-selected')).toBe('true');
    const headerCheckbox = () => grid.getHeaderColumn(0).querySelector<HTMLInputElement>('input')!;
    const selectAll = headerCheckbox();
    expect(selectAll.indeterminate).toBe(true);
    expect(selectAll.getAttribute('aria-checked')).toBe('mixed');

    selectAll.focus();
    selectAll.click();

    expect(document.activeElement).toBe(headerCheckbox());
    expect(headerCheckbox().checked).toBe(true);
    expect(headerCheckbox().indeterminate).toBe(false);
  });

  it('keeps the filter Select All checkbox mixed when columns are rebuilt', () => {
    const grid = createCheckboxGrid(true);
    const filterCheckbox = () => grid.getHeaderRowColumn(0).querySelector<HTMLInputElement>('input')!;
    grid.setSelectedRows([0]);
    const selectAll = filterCheckbox();
    expect(selectAll.indeterminate).toBe(true);

    grid.setColumns(grid.getColumns());

    expect(filterCheckbox()).not.toBe(selectAll);
    expect(filterCheckbox().indeterminate).toBe(true);
    expect(filterCheckbox().getAttribute('aria-checked')).toBe('mixed');
  });

  it('announces group expansion and updates labels after in-place row and cell changes', () => {
    const provider = new SlickGroupItemMetadataProvider();
    const dataView = new SlickDataView({ groupItemMetadataProvider: provider });
    dataView.setItems([{ id: 1, category: 'A' }]);
    dataView.setGrouping({ getter: 'category', collapsed: true });
    const grid = createGrid(dataView, [{ id: 'category', field: 'category', name: 'Category' }], { explicitInitialization: true });
    grid.registerPlugin(provider);
    grid.init();
    dataView.onRowsChanged.subscribe((_event, { rows }) => {
      grid.invalidateRows(rows);
      grid.render();
    });
    grid.setActiveCell(0, 0);
    grid.focus();
    const groupCell = () => grid.getCellNode(0, 0)!;
    const groupRow = () => groupCell().closest('.slick-row')!;
    expect(groupRow().getAttribute('aria-level')).toBe('1');
    expect(groupRow().getAttribute('aria-expanded')).toBe('false');

    expect(pressKey(groupCell(), 'Enter').defaultPrevented).toBe(true);
    expect(groupRow().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(groupCell());
    expect(groupCell().getAttribute('aria-label')).toContain('Level 1, Expanded');

    const group = grid.getDataItem(0) as SlickGroup;
    group.title = 'Renamed group';
    grid.updateCell(0, 0);
    expect(groupCell().getAttribute('aria-label')).toBe('Renamed group, Level 1, Expanded');
    group.title = 'Updated group';
    group.collapsed = true;
    grid.updateRow(0);
    expect(groupCell().getAttribute('aria-label')).toBe('Updated group, Level 1, Collapsed');
    expect(groupRow().getAttribute('aria-expanded')).toBe('false');
  });

  it('resizes a column with the arrow keys and uses a one-pixel step with Shift', () => {
    const grid = createGrid([], [{ id: 'title', name: 'Title', width: 80 }]);
    const header = grid.getHeaderColumn(0);
    // jsdom does not compute the header's outer width from its inline style.
    Object.defineProperty(header, 'offsetWidth', { get: () => parseFloat(header.style.width) + grid.getHeaderColumnWidthDiff() });
    const handle = header.querySelector<HTMLElement>('.slick-resizable-handle')!;
    handle.focus();
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(handle.getAttribute('aria-valuenow')).toBe('80');

    expect(pressKey(handle, 'ArrowRight').defaultPrevented).toBe(true);
    expect(handle.getAttribute('aria-valuenow')).toBe('90');
    expect(pressKey(handle, 'ArrowLeft', true).defaultPrevented).toBe(true);
    expect(handle.getAttribute('aria-valuenow')).toBe('89');
    expect(grid.getColumns()[0].width).toBe(89);
  });

  it('opens the context and cell menus from the keyboard and returns focus to the grid', () => {
    const grid = createGrid([{ id: 1 }], [
      { id: 'title', name: 'Title' },
      { id: 'action', name: 'Action', cellMenu: { commandItems: [
        { command: 'edit', title: 'Edit' },
        { command: 'more', title: 'More', commandItems: [{ command: 'copy', title: 'Copy' }] },
      ] } },
    ]);
    const cellMenu = new SlickCellMenu({});
    grid.registerPlugin(cellMenu);
    grid.registerPlugin(new SlickContextMenu({ commandItems: [{ command: 'help', title: 'Help' }] }));
    const onCommand = vi.fn();
    cellMenu.onCommand.subscribe(onCommand);

    grid.setActiveCell(0, 0);
    grid.focus();
    const titleCell = grid.getCellNode(0, 0)!;
    expect(pressKey(titleCell, 'F10', true).defaultPrevented).toBe(true);
    const contextItem = document.querySelector('.slick-context-menu [role="menuitem"]')!;
    expect(document.activeElement).toBe(contextItem);
    pressKey(contextItem, 'Escape');
    expect(document.querySelector('.slick-context-menu')).toBeNull();
    expect(document.activeElement).toBe(titleCell);

    grid.setActiveCell(0, 1);
    grid.focus();
    const actionCell = grid.getCellNode(0, 1)!;
    expect(pressKey(actionCell, 'ContextMenu').defaultPrevented).toBe(true);
    const [first, submenu] = document.querySelectorAll('.slick-cell-menu [role="menuitem"]');
    expect(document.activeElement).toBe(first);
    pressKey(first, 'ArrowDown');
    expect(document.activeElement).toBe(submenu);
    pressKey(submenu, 'Home');
    expect(document.activeElement).toBe(first);
    submenu.focus();
    pressKey(submenu, 'ArrowRight');
    const submenuItem = document.querySelector('.slick-cell-menu.slick-submenu [role="menuitem"]')!;
    expect(document.activeElement).toBe(submenuItem);
    pressKey(submenuItem, 'ArrowLeft');
    expect(document.activeElement).toBe(submenu);
    first.focus();
    pressKey(first, 'Enter');
    expect(onCommand).toHaveBeenCalledOnce();
    expect(document.querySelector('.slick-cell-menu')).toBeNull();
    expect(document.activeElement).toBe(actionCell);
  });
});
