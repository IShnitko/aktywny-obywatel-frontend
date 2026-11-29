// demoAdmin.js — wbudowany, awaryjny dostęp Administratora (demo dyplomowe).
// Cel: gwarantowane wejście na konto ADMIN do testów panelu administracyjnego,
// moderacji kategorii i zatwierdzania inicjatyw — nawet gdy backend nie działa
// albo w bazie nie ma seeda administratora.
//
// Zwykła ścieżka: admin@test.pl / admin123 loguje się przez /api/auth/login
// (konto istnieje w realnej bazie). Awaryjna ścieżka: gdy backend odrzuci
// logowanie lub jest nieosiągalny, a dane zgadzają się z poniższymi —
// AuthContext tworzy lokalną sesję demo (syntetyczny JWT + profil ADMIN).

export const DEMO_ADMIN = {
    email: 'admin@test.pl',
    password: 'admin123',
    firstName: 'Anna',
    lastName: 'Adminowska',
    id: 1,
};

export const isDemoAdminCredentials = (email, password) =>
    String(email ?? '').trim().toLowerCase() === DEMO_ADMIN.email
    && String(password ?? '') === DEMO_ADMIN.password;

/** Syntetyczny token (JWT-kształtny) dla sesji demo — nie daje dostępu do backendu. */
export const buildDemoAdminToken = () => {
    const enc = (obj) => btoa(JSON.stringify(obj)).replace(/=+$/, '');
    const header = enc({ alg: 'none', typ: 'JWT' });
    const payload = enc({
        sub: DEMO_ADMIN.email,
        role: 'ADMIN',
        demo: true,
        exp: Math.floor(Date.now() / 1000) + 12 * 3600,
    });
    return `${header}.${payload}.demo`;
};

/** Lokalny profil administratora dla sesji demo. */
export const buildDemoAdminProfile = () => ({
    id: DEMO_ADMIN.id,
    email: DEMO_ADMIN.email,
    firstName: DEMO_ADMIN.firstName,
    lastName: DEMO_ADMIN.lastName,
    isAdmin: true,
    isModerator: true,
    role: 'admin',
    demo: true,
});

export default DEMO_ADMIN;
