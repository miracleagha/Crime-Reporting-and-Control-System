import api from './api';
import {
  CrimeControlCreate,
  CrimeControlMeasure,
  DashboardStats,
  ReportFilters,
  ReportListItem,
} from '@/types';

export const adminService = {
  async getDashboardStats(): Promise<DashboardStats> {
    const { data } = await api.get<DashboardStats>('/api/v1/admin/dashboard-stats');
    return data;
  },

  async getAllReports(filters?: ReportFilters): Promise<ReportListItem[]> {
    const params = new URLSearchParams();
    if (filters) {
      if (filters.status_filter) params.append('status_filter', filters.status_filter);
      if (filters.crime_type) params.append('crime_type', filters.crime_type);
      if (filters.date_from) params.append('date_from', filters.date_from);
      if (filters.date_to) params.append('date_to', filters.date_to);
      if (filters.location) params.append('location', filters.location);
      if (filters.reporter_name) params.append('reporter_name', filters.reporter_name);
    }
    const { data } = await api.get<ReportListItem[]>('/api/v1/admin/reports/filter', { params });
    return data;
  },

  async getUsers(page = 1, pageSize = 20) {
    const { data } = await api.get('/api/v1/admin/users', {
      params: { page, page_size: pageSize },
    });
    return data;
  },

  async getCrimeControlMeasures(): Promise<CrimeControlMeasure[]> {
    const { data } = await api.get<CrimeControlMeasure[]>('/api/v1/admin/crime-control');
    return data;
  },

  async createCrimeControlMeasure(measureData: CrimeControlCreate): Promise<CrimeControlMeasure> {
    const { data } = await api.post<CrimeControlMeasure>('/api/v1/admin/crime-control', measureData);
    return data;
  },

  async updateCrimeControlMeasure(id: string, measureData: Partial<CrimeControlCreate>): Promise<CrimeControlMeasure> {
    const { data } = await api.put<CrimeControlMeasure>(`/api/v1/admin/crime-control/${id}`, measureData);
    return data;
  },

  async deleteCrimeControlMeasure(id: string): Promise<void> {
    await api.delete(`/api/v1/admin/crime-control/${id}`);
  },
};
