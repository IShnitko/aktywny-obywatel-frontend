// reportPhoto.js — rozwiązywanie URL zdjęcia zgłoszenia ze wszystkich znanych pól DTO.
// Wydzielone z komponentu ReportPhoto, aby plik komponentu pozostał czysty dla fast-refresh.
export const resolvePhotoUrl = (report) => {
    if (!report) return null;
    if (report.firstAttachmentId) {
        return `/api/complaints/attachments/${report.firstAttachmentId}/download`;
    }
    if (report.photoUrl) return report.photoUrl;
    if (Array.isArray(report.photos) && report.photos.length > 0) return report.photos[0];
    if (report.imageUrl) return report.imageUrl;
    if (Array.isArray(report.images) && report.images.length > 0) return report.images[0];
    if (Array.isArray(report.attachments) && report.attachments.length > 0) {
        const a = report.attachments[0];
        if (typeof a === 'string') return a;
        if (a?.id) return `/api/complaints/attachments/${a.id}/download`;
        if (a?.url) return a.url;
    }
    if (report.photoUrls?.[0]) return report.photoUrls[0];
    return null;
};

export default resolvePhotoUrl;
