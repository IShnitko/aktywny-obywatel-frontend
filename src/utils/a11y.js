// a11y.js — pomocnicze style dostępności (WCAG 2.1 AA).
// visuallyHidden: ukrywa element wizualnie, pozostawiając go dla czytników
// ekranu i nawigacji klawiaturą. Od MUI v6/v7 util nie jest eksportowany
// z @mui/material — trzymamy własną, stabilną definicję.
export const visuallyHidden = {
    position: 'absolute',
    top: -1,
    left: -1,
    width: 1,
    height: 1,
    margin: -1,
    padding: 0,
    border: 0,
    clip: 'rect(0 0 0 0)',
    clipPath: 'inset(50%)',
    overflow: 'hidden',
    whiteSpace: 'nowrap',
};

export default visuallyHidden;
