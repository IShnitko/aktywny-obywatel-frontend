// gamificationService.js — punkty, sklep nagród i rankingi (API gamifikacji)
import api from '../config/api';

export const POINTS_RULES = {
    CREATE_REPORT: { amount: 20, label: 'utworzenie zgłoszenia' },
    VOTE: { amount: 5, label: 'oddany głos' },
    JOIN_INITIATIVE: { amount: 150, label: 'potwierdzony udział w akcji' },
    ORGANIZE_SUCCESS: { amount: 300, label: 'zorganizowanie udanej inicjatywy' },
};

export const gamificationService = {
    // ---------- Punkty ----------
    async getBalance() {
        const { data } = await api.get('/api/points/balance');
        return data; // { balance, rank, usersWithPoints }
    },

    async getHistory() {
        const { data } = await api.get('/api/points/history');
        return data;
    },

    /** Przyznanie punktów za akcję — idempotentne po stronie backendu. */
    async award(reason, refId, targetUserId = null) {
        const { data } = await api.post('/api/points/award', {
            reason,
            refId,
            targetUserId,
        });
        return data;
    },

    // ---------- Nagrody ----------
    async getRewards() {
        const { data } = await api.get('/api/rewards');
        return data;
    },

    async getMyRedemptions() {
        const { data } = await api.get('/api/rewards/mine');
        return data;
    },

    async redeem(rewardId) {
        const { data } = await api.post(`/api/rewards/${rewardId}/redeem`);
        return data;
    },

    // ---------- Rankingi ----------
    async getLeaderboardUsers(limit = 20) {
        const { data } = await api.get('/api/leaderboard/users', { params: { limit } });
        return data;
    },

    async getLeaderboardDistricts() {
        const { data } = await api.get('/api/leaderboard/districts');
        return data;
    },
};
