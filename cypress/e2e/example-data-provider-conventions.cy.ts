describe('Example - Formatter and editor conventions', () => {
  const row = (r: number) => `#myGrid .slick-row[data-row=${r}]`;
  const messages = (text: string) => text.split('\n\n').filter(Boolean);

  it('should call each formatter in its own convention', () => {
    cy.visit(`${Cypress.config('baseUrl')}/examples/example-data-provider-conventions.html`);
    cy.get('h2').contains('Formatter and editor conventions');
    cy.get(`${row(0)} .slick-cell:nth(0) b`).should('have.text', 'Task 1');
    cy.get(`${row(0)} .slick-cell:nth(1)`).should('have.text', '1 day');
    cy.get(`${row(0)} .slick-cell:nth(2)`).should('have.text', '100% (done)');
    cy.get(`${row(1)} .slick-cell:nth(2)`).should('have.text', '13%');
  });

  it('should log only the unflagged item-convention formatter, once', () => {
    cy.get('[data-test=warnings]').should(($el) => {
      const list = messages($el.text());
      expect(list).to.have.length(1);
      expect(list[0]).to.contain("formatter legacyTitleFormatter for column 'title'");
      expect(list[0]).to.contain('docs/in-depth/data-provider.md#migrating-item-convention-code');
    });
  });

  it('should edit through an item-convention editor and log it on first use', () => {
    cy.get(`${row(1)} .slick-cell:nth(4)`).dblclick();
    cy.get(`${row(1)} .slick-cell:nth(4) input`).clear().type('pat{enter}');
    cy.get(`${row(1)} .slick-cell:nth(4)`).should('have.text', 'PAT');
    cy.get('[data-test=warnings]').should(($el) => {
      const list = messages($el.text());
      expect(list).to.have.length(2);
      expect(list[1]).to.contain("editor LegacyUpperEditor for column 'owner'");
    });

    cy.get(`${row(2)} .slick-cell:nth(4)`).dblclick();
    cy.get(`${row(2)} .slick-cell:nth(4) input`).clear().type('kim{enter}');
    cy.get('[data-test=warnings]').should(($el) => expect(messages($el.text())).to.have.length(2));
  });

  it('should edit through DataProvider-convention editors without logging', () => {
    cy.get(`${row(2)} .slick-cell:nth(5)`).dblclick();
    cy.get(`${row(2)} .slick-cell:nth(5) input`).type('  note  {enter}');
    cy.get(`${row(2)} .slick-cell:nth(5)`).should('have.text', 'note');

    cy.get(`${row(1)} .slick-cell:nth(2)`).dblclick();
    cy.get(`${row(1)} .slick-cell:nth(2) input`).clear().type('55{enter}');
    cy.get(`${row(1)} .slick-cell:nth(2)`).should('have.text', '55%');

    cy.window().then((win: any) => {
      expect(win.data[2].notes).to.eq('note');
      expect(win.data[1].progress).to.eq(55);
    });
    cy.get('[data-test=warnings]').should(($el) => expect(messages($el.text())).to.have.length(2));
  });
});
