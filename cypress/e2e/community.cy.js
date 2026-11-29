// community.cy.js — E2E scenariuszy modułu community (S2, WF-39, WF-42, WF-74)
// Wymaga działającego środowiska: docker compose up (frontend http://localhost:5173,
// backend :8080). Zgłoszenie #6 powstaje w scenariuszu S2 (e2e_scenarios.py).

describe('Moduł community – scenariusze użytkownika', () => {
  it('WF-04: formularz rejestracji dostępny dla gościa', () => {
    cy.visit('/rejestracja');
    cy.contains('Utwórz konto', { timeout: 15000 }).should('be.visible');
    cy.get('input[type="email"]').should('be.visible');
    cy.get('input[type="password"]').should('be.visible');
  });

  it('WF-01: mapa publiczna renderuje Leaflet/OSM dla gościa', () => {
    cy.visit('/mapa');
    cy.get('.leaflet-container', { timeout: 15000 }).should('exist');
    // atrybucja OSM potwierdza render kafelków mapy
    cy.contains('OpenStreetMap', { timeout: 15000 }).should('be.visible');
  });

  it('WF-42: gość widzi liczbę wiadomości dyskusji, nie ich treść', () => {
    cy.visit('/zgloszenie/6');
    cy.contains('Dyskusja', { timeout: 15000 }).should('be.visible');
    cy.contains(/dostępna po zalogowaniu/, { timeout: 15000 }).should('be.visible');
  });

  it('WF-39: panel kwalifikacji z wynikiem konsultacji', () => {
    cy.visit('/zgloszenie/6');
    cy.contains('Kwalifikacja problemu', { timeout: 15000 }).should('be.visible');
    cy.contains('Zakwalifikowano do samoorganizacji', { timeout: 15000 }).should('be.visible');
  });

  it('WF-74: „Moje inicjatywy” wymaga logowania', () => {
    cy.visit('/moje-inicjatywy');
    cy.url({ timeout: 15000 }).should('include', '/logowanie');
  });
});
