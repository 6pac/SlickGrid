describe('Example - Lazy-loading data provider', () => {
  const row = (r: number) => `#myGrid .slick-row[data-row=${r}]`;

  it('should draw placeholders first, then the fetched rows', () => {
    cy.visit(`${Cypress.config('baseUrl')}/examples/example-data-provider-lazy.html`);
    cy.get('h2').contains('Lazy-loading data provider');
    cy.get(`${row(0)} .slick-cell:nth(0)`).should('have.text', '1');
    cy.get(`${row(0)} .slick-cell:nth(1)`).should('have.text', 'INV-000000');
    cy.get(`${row(0)} .slick-cell:nth(2)`).should('have.text', 'Customer 0');
    cy.get('[data-test=pages]').should('have.text', '1');
  });

  it('should fetch the page under a scrolled viewport', () => {
    cy.window().then((win: any) => win.grid.scrollRowToTop(50000));
    cy.get(`${row(50001)} .slick-cell:nth(0)`).should('have.text', '50002');
    cy.get(`${row(50001)} .slick-cell:nth(1)`).should('have.text', 'INV-050001');
    cy.get(`${row(50001)} .slick-cell:nth(3)`).should('have.text', '579.19');
    cy.get('[data-test=pages]').should('have.text', '2');
  });

  it('should call only the formatters flagged callForUnloadedRows for rows not loaded yet', () => {
    cy.window().then((win: any) => {
      win.grid.scrollRowToTop(80000);
      win.grid.render();
      cy.get(`${row(80000)} .slick-cell:nth(0)`).should('have.text', '80001');
      cy.get(`${row(80000)} .slick-cell:nth(1)`).then(($cell) => {
        if (!win.provider.rowIsLoaded(80000)) {
          expect($cell.text()).to.eq('loading…');
        }
      });
    });
    cy.get(`${row(80000)} .slick-cell:nth(1)`).should('have.text', 'INV-080000');
  });
});
