// statsService.js — otwarte statystyki portalu (/api/stats/**, publiczne)
import api from '../config/api';

export const statsService = {
    async getSummary() {
        const { data } = await api.get('/api/stats/summary');
        return data;
    },

    async getDistricts() {
        const { data } = await api.get('/api/stats/districts');
        return data;
    },

    async getCategories() {
        const { data } = await api.get('/api/stats/categories');
        return data;
    },
};
