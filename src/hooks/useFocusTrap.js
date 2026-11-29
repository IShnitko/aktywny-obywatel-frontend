// useFocusTrap.js — blokada fokusa wewnątrz elementu (modal / bottom sheet),
// dopóki jest aktywny (WCAG 2.1 AA — 2.4.3 Focus Order, 1.3.1 Info and Relationships).
// Tab / Shift+Tab krążą między interaktywnymi potomkami; po wyłączeniu pułapki
// fokus wraca do elementu, który ją otworzył. Bez zależności zewnętrznych.
import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

export const useFocusTrap = (active) => {
    const ref = useRef(null);

    useEffect(() => {
        if (!active || !ref.current) return undefined;
        const container = ref.current;
        const previouslyFocused = document.activeElement;

        const getFocusable = () =>
            Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR));

        // Początkowy fokus — pierwszy interaktywny element (lub sam kontener)
        const raf = requestAnimationFrame(() => {
            const focusable = getFocusable();
            const target = focusable[0] ?? container;
            if (target instanceof HTMLElement) target.focus();
        });

        const onKeyDown = (e) => {
            if (e.key !== 'Tab') return;
            const focusable = getFocusable();
            if (focusable.length === 0) return;
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        };

        container.addEventListener('keydown', onKeyDown);

        return () => {
            cancelAnimationFrame(raf);
            container.removeEventListener('keydown', onKeyDown);
            // Zwrot fokusa do wyzwalacza (typowo: przycisku otwierającego)
            if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
        };
    }, [active]);

    return ref;
};

export default useFocusTrap;
