describe('Example - Custom index-keyed data provider', () => {
  const row = (r: number) => `#myGrid .slick-row[data-row=${r}]`;

  it('should display Example title and render through the column store provider', () => {
    cy.visit(`${Cypress.config('baseUrl')}/examples/example-data-provider-indexed.html`);
    cy.get('h2').contains('Custom index-keyed data provider');
    cy.get(`${row(0)} .slick-cell:nth(1)`).should('have.text', 'Alex A.');
    cy.get(`${row(0)} .slick-cell:nth(2)`).should('have.text', 'Engineering');
    cy.window().then((win: any) => {
      expect(win.grid.getDataProvider()).to.equal(win.provider);
      expect(win.grid.getDataLength()).to.eq(40);
    });
  });

  it('should keep checked rows on their data through a sort', () => {
    cy.get(`${row(0)} .slick-cell:nth(0) input`).click();
    cy.get(`${row(2)} .slick-cell:nth(0) input`).click();
    cy.get('[data-test=selected-keys]').should('have.text', '0, 2');

    cy.get('#myGrid .slick-header-column').contains('Name').click();
    cy.window().then((win: any) => {
      const rows = win.grid.getSelectedRows();
      expect(rows.map((r: number) => win.provider.rowKey(r)).sort()).to.deep.equal([0, 2]);
      rows.forEach((r: number) => {
        cy.get(`${row(r)} .slick-cell:nth(0) input`).should('be.checked');
      });
      expect(rows).not.to.deep.equal([0, 2]);
    });
  });

  it('should keep rows hidden by the filter checked and restore them', () => {
    cy.get('[data-test=filter]').type('Casey');
    cy.window().its('grid').invoke('getDataLength').should('eq', 4);
    cy.get('[data-test=selected-keys]').should('have.text', '0, 2');
    cy.get('[data-test=filter]').clear();
    cy.window().then((win: any) => {
      expect(win.grid.getDataLength()).to.eq(40);
      expect(win.grid.getSelectedRows().map((r: number) => win.provider.rowKey(r)).sort()).to.deep.equal([0, 2]);
    });
  });

  it('should show provider group rows that cannot be selected, with the selection kept on its data', () => {
    cy.get('[data-test=group]').check();
    cy.get(`${row(0)}.group-row`).should('contain', 'Engineering (10)');
    cy.get(`${row(0)} .slick-cell`).should('have.length', 1);
    cy.window().then((win: any) => {
      expect(win.grid.getSelectedRows().map((r: number) => win.provider.rowKey(r)).sort()).to.deep.equal([0, 2]);
    });

    cy.get('#myGrid .slick-header-column:nth(0) input[type=checkbox]').click();
    cy.window().then((win: any) => {
      const rows = win.grid.getSelectedRows();
      expect(rows.length).to.eq(40);
      expect(rows.some((r: number) => win.provider.isGroupRow(r))).to.eq(false);
    });
    cy.get('#myGrid .slick-header-column:nth(0) input[type=checkbox]').click();
    cy.get('[data-test=selected-keys]').should('have.text', '(none)');
    cy.get('[data-test=group]').uncheck();
  });

  it('should edit a value through a built-in editor and the provider, redrawing the DataProvider formatter', () => {
    cy.window().then((win: any) => win.provider.sort(null, true));
    cy.get(`${row(1)} .slick-cell:nth(3)`).should('have.text', '$79,000').dblclick();
    cy.get(`${row(1)} .slick-cell:nth(3) input`).clear().type('12345{enter}');
    cy.get(`${row(1)} .slick-cell:nth(3)`).should('have.text', '$12,345');
    cy.window().then((win: any) => {
      expect(win.provider.cols.salary[1]).to.eq(12345);
    });
    cy.get('[data-test=log]').should('contain', 'key 1 salary: 79000 -> 12345');
  });

  it('should add a row to the provider from the add-new row', () => {
    cy.window().then((win: any) => win.grid.scrollRowIntoView(40));
    cy.get(`${row(40)} .slick-cell:nth(1)`).dblclick();
    cy.get(`${row(40)} .slick-cell:nth(1) input`).type('Zed Z.{enter}');
    cy.window().then((win: any) => {
      expect(win.grid.getDataLength()).to.eq(41);
      expect(win.provider.cols.name[40]).to.eq('Zed Z.');
    });
    cy.get(`${row(40)} .slick-cell:nth(1)`).should('have.text', 'Zed Z.');
    cy.get('[data-test=log]').should('contain', 'added row 40 (key 40)');
  });
});
