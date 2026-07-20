import api from './api';
import { Report, ReportCreate, ReportListItem, StatusUpdate, JudgmentUpdate } from '@/types';

export const reportService = {
  async createReport(reportData: ReportCreate, files?: File[]): Promise<Report> {
    const formData = new FormData();
    formData.append('report_data', JSON.stringify(reportData));

    if (files) {
      files.forEach((file) => {
        formData.append('files', file);
      });
    }

    const { data } = await api.post<Report>('/api/v1/reports/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async getMyReports(): Promise<ReportListItem[]> {
    const { data } = await api.get<ReportListItem[]>('/api/v1/reports/my-reports');
    return data;
  },

  async getReportDetail(reportId: string): Promise<Report> {
    const { data } = await api.get<Report>(`/api/v1/reports/${reportId}`);
    return data;
  },

  async updateStatus(reportId: string, statusData: StatusUpdate): Promise<Report> {
    const { data } = await api.put<Report>(`/api/v1/reports/${reportId}/status`, statusData);
    return data;
  },

  async addJudgment(reportId: string, judgmentData: JudgmentUpdate): Promise<Report> {
    const { data } = await api.put<Report>(`/api/v1/reports/${reportId}/judgment`, judgmentData);
    return data;
  },

  getFileUrl(reportId: string, fileName: string): string {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
    const token = localStorage.getItem('access_token');
    const url = `${baseUrl}/api/v1/files/${reportId}/${fileName}`;
    return token ? `${url}?token=${encodeURIComponent(token)}` : url;
  },
};
