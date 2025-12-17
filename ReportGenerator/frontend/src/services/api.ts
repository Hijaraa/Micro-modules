import axios from 'axios';
import type { Report } from '../types/report';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8085/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const reportService = {
  /**
   * Get report by ID in specified format
   */
  getReport: async (id: string, format: 'pdf' | 'html' | 'sarif' = 'pdf'): Promise<Blob> => {
    const response = await apiClient.get(`/reports/${id}`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },

  /**
   * Get all reports for a project
   */
  getReportsByProject: async (projectName: string): Promise<Report[]> => {
    try {
      const response = await apiClient.get<Report[]>(`/reports/project/${encodeURIComponent(projectName)}`);
      return response.data || [];
    } catch (error: any) {
      // If 404, return empty array instead of throwing
      if (error.response?.status === 404) {
        return [];
      }
      throw error;
    }
  },

  /**
   * Health check
   */
  healthCheck: async (): Promise<string> => {
    const response = await apiClient.get<string>('/reports/health');
    return response.data;
  },

  /**
   * Download report file
   */
  downloadReport: (id: string, format: 'pdf' | 'html' | 'sarif' = 'pdf'): void => {
    const url = `${API_BASE_URL}/reports/${id}?format=${format}`;
    window.open(url, '_blank');
  },
};

export default apiClient;

