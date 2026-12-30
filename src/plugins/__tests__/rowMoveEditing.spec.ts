import { afterEach, describe, expect, it } from 'vitest';
import type { Column } from '../../models';
import { SlickEditorLock } from '../../slick.core';
import { Editors } from '../../slick.editors';
import { SlickGrid } from '../../slick.grid';
import { SlickCrossGridRowMoveManager } from '../slick.crossgridrowmovemanager';
import { SlickRowMoveManager } from '../slick.rowmovemanager';
import { SlickRowSelectionModel } from '../slick.rowselectionmodel';

describe.each(['SlickRowMoveManager', 'SlickCrossGridRowMoveManager'])('dragging a row with an open editor using %s', (pluginName) => {
  let grid: SlickGrid;
  let targetGrid: SlickGrid;

  afterEach(() => {
    window.dispatchEvent(new MouseEvent('mouseup'));
    grid?.destroy(true);
    targetGrid?.destroy(true);
    document.body.innerHTML = '';
  });

  const createGrid = (data: any[], columns: Column[]) => {
    const container = document.createElement('div');
    container.style.width = '400px';
    container.style.height = '300px';
    document.body.appendChild(container);
    Object.defineProperty(container, 'clientWidth', { configurable: true, value: 400 });
    Object.defineProperty(container, 'clientHeight', { configurable: true, value: 300 });
    return new SlickGrid(container, data, columns, {
      enableCellNavigation: true,
      editable: true,
      autoEdit: false,
      editorLock: new SlickEditorLock(),
    });
  };

  const dragWhileEditing = (cancelEditOnDrag: boolean, dragCell = 0, valid = true) => {
    const data = [{ id: 0, name: 'John' }, { id: 1, name: 'Jane' }, { id: 2, name: 'Bob' }];
    const nameColumn: Column = { id: 'name', field: 'name', name: 'Name', editor: Editors.Text, validator: () => ({ valid, msg: '' }) };
    targetGrid = createGrid([], [nameColumn]);
    const plugin = pluginName === 'SlickRowMoveManager'
      ? new SlickRowMoveManager({ cancelEditOnDrag })
      : new SlickCrossGridRowMoveManager({ cancelEditOnDrag, toGrid: targetGrid });
    grid = createGrid(data, [plugin.getColumnDefinition(), nameColumn]);
    grid.setSelectionModel(new SlickRowSelectionModel());
    grid.registerPlugin(plugin);
    grid.setActiveCell(0, 1);
    grid.editActiveCell();
    grid.getCellEditor()!.setValue!('Edited');

    const cell = grid.getCellNode(1, dragCell)!;
    cell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    cell.dispatchEvent(new MouseEvent('mousemove', { bubbles: true, clientY: 10 }));
    return { data, dragging: !!document.querySelector('.slick-reorder-proxy') };
  };

  it('discards the edit and starts the drag when "cancelEditOnDrag" is enabled', () => {
    const { data, dragging } = dragWhileEditing(true);

    expect(data[0].name).toBe('John');
    expect(grid.getCellEditor()).toBeNull();
    expect(dragging).toBe(true);
  });

  it('commits the edit and starts the drag when "cancelEditOnDrag" is disabled', () => {
    const { data, dragging } = dragWhileEditing(false);

    expect(data[0].name).toBe('Edited');
    expect(grid.getCellEditor()).toBeNull();
    expect(dragging).toBe(true);
  });

  it('keeps the editor open and refuses the drag when the edit is invalid', () => {
    const { data, dragging } = dragWhileEditing(false, 0, false);

    expect(data[0].name).toBe('John');
    expect(grid.getCellEditor()).toBeTruthy();
    expect(dragging).toBe(false);
  });

  it('commits the edit when the drag starts outside of the move column', () => {
    const { data, dragging } = dragWhileEditing(true, 1);

    expect(data[0].name).toBe('Edited');
    expect(dragging).toBe(false);
  });
});
