import api from '../config/api';

const isMockMode = () => localStorage.getItem('token') === 'mock.jwt.token';
const delay = (ms) => new Promise((res) => setTimeout(res, ms));

export const adminService = {
  // Reports management
  async getAllReports(filters = {}, page = 0, size = 20) {
    const { data } = await api.get('/api/admin/complaints', { params: { ...filters, page, size } });
    
    const { STATUS_LABELS, STATUS_COLORS } = await import('../config/mapConfig');
    
    // data is now a PagedResponseDto
    const mappedContent = data.content.map(item => ({
      ...item.complaint,
      author: item.author,
      statusLabel: STATUS_LABELS[item.complaint.status] || item.complaint.status,
      statusColor: STATUS_COLORS[item.complaint.status] || '#9E9E9E'
    }));
    
    return { ...data, content: mappedContent };
  },

  async getReportById(id) {
    const { data } = await api.get(`/api/admin/complaints/${id}`);
    return data;
  },

  async updateReportStatus(id, newStatus, comment = null) {
    // Komentarz trafia do historii statusów (WF-28)
    const { data } = await api.put(`/api/admin/complaints/${id}/status`, { status: newStatus, comment });
    return data;
  },

  async updateReport(id, reportData) {
    const { data } = await api.put(`/api/admin/complaints/${id}`, reportData);
    return data;
  },

  async deleteReport(id) {
    const { data } = await api.delete(`/api/admin/complaints/${id}`);
    return data;
  },

  async exportReportsCSV(filters = {}) {
    if (isMockMode()) {
      await delay(500);
      return { csvContent: 'id,title,category,status,lat,lng,createdAt\n1,Test,Drogi i chodniki,złożone,51.1079,17.0385,2026-04-10' };
    }
    const { data } = await api.get('/api/admin/complaints/export', {
      params: filters,
      responseType: 'blob'
    });
    return data;
  },

  // Routing management
  async getRoutingRules() {
    if (isMockMode()) {
      await delay(500);
      const { CATEGORIES } = await import('../config/mapConfig');
      return CATEGORIES.map(category => ({
        category,
        department: category === 'Drogi i chodniki' ? 'ZDiUM' : '',
        channel: 'api'
      }));
    }
    const { data } = await api.get('/api/admin/routing');
    return data;
  },

  async updateRoutingRules(rules) {
    if (isMockMode()) {
      await delay(500);
      return {};
    }
    const { data } = await api.put('/api/admin/routing', { rules });
    return data;
  },

  // Departments management
  async getDepartments() {
    if (isMockMode()) {
      await delay(500);
      return [
        { id: 1, name: 'ZDiUM', email: 'zdium@um.wroc.pl', apiUrl: 'https://mock-urzad.local/zdium' },
        { id: 2, name: 'ZZM', email: 'zzm@um.wroc.pl', apiUrl: '' },
        { id: 3, name: 'MPWiK', email: 'mpwik@um.wroc.pl', apiUrl: 'https://mock-urzad.local/mpwik' }
      ];
    }
    const { data } = await api.get('/api/admin/departments');
    return data;
  },

  async createDepartment(departmentData) {
    if (isMockMode()) {
      await delay(500);
      return { ...departmentData, id: Date.now() };
    }
    const { data } = await api.post('/api/admin/departments', departmentData);
    return data;
  },

  async updateDepartment(id, departmentData) {
    if (isMockMode()) {
      await delay(500);
      return {};
    }
    const { data } = await api.put(`/api/admin/departments/${id}`, departmentData);
    return data;
  },

  async deleteDepartment(id) {
    if (isMockMode()) {
      await delay(500);
      return {};
    }
    const { data } = await api.delete(`/api/admin/departments/${id}`);
    return data;
  },

  async generateDepartmentApiKey(id) {
    const { data } = await api.post(`/api/admin/departments/${id}/api-key`);
    return data;
  },

  // Statistics
  async getStats() {
    if (isMockMode()) {
      await delay(500);
      const { MOCK_REPORTS, STATUS_LABELS } = await import('../config/mapConfig');

      const total = MOCK_REPORTS.length;
      const byStatus = {};
      MOCK_REPORTS.forEach(report => {
        byStatus[report.status] = (byStatus[report.status] || 0) + 1;
      });

      const byCategory = {};
      MOCK_REPORTS.forEach(report => {
        byCategory[report.category] = (byCategory[report.category] || 0) + 1;
      });

      return {
        total,
        byStatus: Object.entries(byStatus).map(([status, count]) => ({
          status,
          label: STATUS_LABELS[status] || status,
          count
        })),
        byCategory: Object.entries(byCategory).map(([category, count]) => ({
          category,
          count
        }))
      };
    }
    const { data } = await api.get('/api/analytics');
    
    // Map backend array to UI expected format
    const total = data.reduce((sum, item) => sum + item.totalComplaints, 0);
    
    const complaintsRes = await api.get('/api/admin/complaints', { params: { page: 0, size: 10000 } });
    const complaints = complaintsRes.data.content;
    
    const byStatusObj = {};
    complaints.forEach(item => {
      const status = item.complaint.status;
      byStatusObj[status] = (byStatusObj[status] || 0) + 1;
    });

    return {
      total,
      byStatus: Object.entries(byStatusObj).map(([status, count]) => ({ status, count })),
      byCategory: data.map(item => ({
        category: item.category,
        count: item.totalComplaints,
        routed: item.totalRouted
      }))
    };
  },

  // Users management
  async getUsers(filters = {}) {
    if (isMockMode()) {
      await delay(500);
      return [
        { id: 1, email: 'jan.kowalski@aktywnyobywatel.pl', createdAt: '2026-01-15', reports: 3, role: 'user' },
        { id: 2, email: 'anna.nowak@aktywnyobywatel.pl', createdAt: '2026-02-08', reports: 0, role: 'user' },
        { id: 3, email: 'piotr.wojcik@aktywnyobywatel.pl', createdAt: '2026-03-22', reports: 7, role: 'user' },
        { id: 4, email: 'admin@aktywnyobywatel.pl', createdAt: '2026-01-01', reports: 0, role: 'admin' }
      ].filter(user => {
        if (filters.role && user.role !== filters.role) return false;
        return true;
      });
    }
    const { data } = await api.get('/api/admin/users', { params: filters });
    return data;
  },

  async deleteUser(id) {
    if (isMockMode()) {
      await delay(500);
      return {};
    }
    const { data } = await api.delete(`/api/admin/users/${id}`);
    return data;
  },

  // Blokada / odblokowanie konta (WF-24) — backend odwołuje sesje i audytuje
  async setUserBlocked(id, blocked) {
    const { data } = await api.patch(`/api/admin/users/${id}/blocked`, { blocked });
    return data;
  },

  // Nadanie / odebranie roli moderatora (Faza 4, audyt)
  async setUserModerator(id, moderator) {
    const { data } = await api.patch(`/api/admin/users/${id}/moderator`, { moderator });
    return data;
  },

  // ===== Dziennik audytu (Faza 4) =====

  async getAuditLog(filters = {}, page = 0, size = 25) {
    const { data } = await api.get('/api/admin/audit', {
      params: { ...filters, page, size }
    });
    return data;
  },

  async exportAuditCSV(filters = {}) {
    const { data } = await api.get('/api/admin/audit/export', {
      params: filters,
      responseType: 'blob'
    });
    return data;
  }
};