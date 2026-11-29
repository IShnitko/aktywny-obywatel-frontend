// Setup dla Vitest: matchery @testing-library/jest-dom (toBeInTheDocument itp.)
// w wersji zgodnej z Vitest. Importowane dla każdego pliku testowego.
import '@testing-library/jest-dom/vitest';

// jsdom nie implementuje scrollIntoView (kafelki kategorii, nagłówki sekcji) —
// bez tego polyfill testy NewReportPage kończą się nieprzechwyconym wyjątkiem.
if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
}
if (!window.HTMLElement.prototype.scrollIntoView) {
    window.HTMLElement.prototype.scrollIntoView = () => {};
}

