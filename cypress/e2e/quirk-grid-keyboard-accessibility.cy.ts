describe('Grid keyboard accessibility', () => {
  const key = (win: Window, node: HTMLElement, value: string, shiftKey = false) => {
    const event = win.document.createEvent('KeyboardEvent');
    event.initEvent('keydown', true, true);
    Object.defineProperties(event, { key: { value }, shiftKey: { value: shiftKey } });
    node.dispatchEvent(event);
    return event;
  };

  it('announces partial row selection and retains focus on a rerendered selector', () => {
    cy.visit('/examples/example-checkbox-row-select.html');
    cy.window().then((win: any) => {
      const grid = win.grid;
      grid.setActiveCell(0, 0);
      grid.focus();
      const cell = grid.getCellNode(0, 0);
      key(win, cell, 'Enter');
    });
    cy.focused().should('have.class', 'slick-cell-checkboxsel');
    cy.get('#myGrid .slick-row[data-row="0"]').should('have.attr', 'aria-selected', 'true');
    cy.get('#myGrid [data-id="_checkbox_selector"] input').should('have.prop', 'indeterminate', true)
      .and('have.attr', 'aria-checked', 'mixed');
    cy.get('#myGrid [data-id="_checkbox_selector"] input').then(($checkbox) => {
      const input = $checkbox[0] as HTMLInputElement;
      input.focus();
      input.click();
    });
    cy.focused().should('have.attr', 'id').and('match', /^header-selector/);
    cy.focused().should('be.checked').and('have.prop', 'indeterminate', false);
  });

  it('keeps the filter Select All state when the columns are rebuilt', () => {
    cy.visit('/examples/example-checkbox-header-row.html');
    const selectAll = '#myGrid .slick-headerrow input[type="checkbox"]';
    cy.get('#myGrid .slick-cell-checkboxsel label').first().click();
    cy.get(selectAll).should('have.prop', 'indeterminate', true);
    cy.window().then((win: any) => {
      win.grid.setColumns(win.grid.getColumns());
    });
    cy.get(selectAll).should('have.prop', 'indeterminate', true).and('have.attr', 'aria-checked', 'mixed');
  });

  it('exposes the group hierarchy and updates the focused cell name on toggle', () => {
    cy.visit('/examples/example-grouping.html');
    cy.get('[data-test="group-duration-sort-value-btn"]').click();
    cy.get('[data-test="collapse-all-btn"]').click();
    cy.get('#myGrid .slick-row[data-row="0"]').should('have.attr', 'aria-level', '1').and('have.attr', 'aria-expanded', 'false');
    cy.window().then((win: any) => {
      win.grid.setActiveCell(0, 0);
      win.grid.focus();
      key(win, win.grid.getCellNode(0, 0), 'Enter');
    });
    cy.get('#myGrid .slick-row[data-row="0"]').should('have.attr', 'aria-expanded', 'true');
    cy.focused().should('have.attr', 'aria-label').and('match', /Level 1, Expanded/);
    cy.window().then((win: any) => {
      const { grid } = win;
      const group = grid.getDataItem(0);
      group.title = 'Renamed group';
      grid.updateCell(0, 0);
      expect(grid.getCellNode(0, 0).getAttribute('aria-label')).to.contain('Renamed group');
      group.title = 'Updated group';
      group.collapsed = true;
      grid.updateRow(0);
      const cell = grid.getCellNode(0, 0);
      expect(cell.getAttribute('aria-label')).to.eq('Updated group, Level 1, Collapsed');
      expect(cell.closest('.slick-row').getAttribute('aria-expanded')).to.eq('false');
    });
  });

  it('resizes a column from the keyboard and resolves a menu shortcut on the active cell', () => {
    cy.visit('/examples/example-plugin-contextmenu.html');
    cy.window().then((win: any) => {
      const { grid } = win;
      const handle = grid.getHeaderColumn('title').querySelector('.slick-resizable-handle');
      const originalWidth = Number(handle.getAttribute('aria-valuenow'));
      handle.focus();
      expect(handle.getAttribute('aria-orientation')).to.eq('vertical');
      expect(key(win, handle, 'ArrowRight').defaultPrevented).to.eq(true);
      expect(Number(handle.getAttribute('aria-valuenow'))).to.eq(originalWidth + 10);
      key(win, handle, 'ArrowLeft', true);
      expect(Number(handle.getAttribute('aria-valuenow'))).to.eq(originalWidth + 9);

      grid.setActiveCell(0, 1, false);
      grid.focus();
      expect(key(win, grid.getCellNode(0, 1), 'F10', true).defaultPrevented).to.eq(true);
    });
    cy.focused().should('have.attr', 'role', 'menuitem');
    cy.window().then((win: any) => {
      key(win, win.document.activeElement, 'Escape');
      expect(win.document.activeElement).to.eq(win.grid.getCellNode(0, 1));
    });
    cy.get('.slick-context-menu').should('not.exist');
    cy.window().then((win: any) => {
      const { grid } = win;
      const column = grid.getColumnIndex('action');
      grid.getDataItem(0).priority = 3;
      grid.setActiveCell(0, column, false);
      grid.focus();
      expect(key(win, grid.getCellNode(0, column), 'ContextMenu').defaultPrevented).to.eq(true);
    });
    cy.focused().should('have.attr', 'role', 'menuitem');
    cy.window().then((win: any) => {
      const { grid, document: doc } = win;
      const command = cy.stub();
      grid.getPluginByName('CellMenu').onCommand.subscribe(command);
      const first = doc.activeElement;
      key(win, first, 'ArrowDown');
      expect(doc.activeElement).not.to.eq(first);
      key(win, doc.activeElement, 'Home');
      expect(doc.activeElement).to.eq(first);
      const submenuItem = doc.querySelector('.slick-cell-menu [aria-haspopup="menu"]');
      submenuItem.focus();
      key(win, submenuItem, 'ArrowRight');
      expect(doc.activeElement.closest('.slick-submenu')).not.to.be.null;
      key(win, doc.activeElement, 'ArrowLeft');
      expect(doc.activeElement).to.eq(submenuItem);
      const firstCommand = doc.querySelector('.slick-cell-menu .slick-cell-menu-command-list [role="menuitem"]');
      firstCommand.focus();
      key(win, firstCommand, 'Enter');
      expect(command).to.have.been.calledOnce;
      expect(doc.activeElement).to.eq(grid.getCellNode(0, grid.getColumnIndex('action')));
    });
    cy.get('.slick-cell-menu').should('not.exist');
  });
});
