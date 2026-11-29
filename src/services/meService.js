import api from '../config/api';

/**
 * Prawa osoby, której dane dotyczą (RODO, Faza 4): eksport danych (art. 20),
 * lista i zapis wersjonowanych zgód (art. 7) oraz samodzielne usunięcie konta.
 */
export const meService = {
  /** Dokument JSON ze wszystkimi danymi użytkownika (profil, zgłoszenia, dyskusje, punkty, zgody). */
  async dataExport() {
    const { data } = await api.get('/api/me/data-export');
    return data;
  },

  /** Pobiera eksport danych jako plik JSON na dysk (art. 20 — przenośność). */
  async downloadDataExport() {
    const exportDoc = await this.dataExport();
    const blob = new Blob([JSON.stringify(exportDoc, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `moje-dane-rodo_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    return exportDoc;
  },

  /** Wersjonowane zgody użytkownika: typ, wersja dokumentu, data akceptacji. */
  async consents() {
    const { data } = await api.get('/api/me/consents');
    return data;
  },

  /** Zapis zgody na bieżącą wersję dokumentu (idempotentny po stronie backendu). */
  async acceptConsent(consentType) {
    const { data } = await api.post('/api/me/consents', { consentType });
    return data;
  },

  /** Samodzielne usunięcie konta z kaskadową anonimizacją (art. 17). */
  async deleteAccount() {
    const { data } = await api.delete('/api/me');
    return data;
  },
};
