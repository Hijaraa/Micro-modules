export interface Report {
  reportId: string;
  projectName: string;
  logId: string;
  platform: string;
  format: string;
  filePath: string;
  totalVulnerabilities: number;
  criticalCount: number;
  highCount: number;
  mediumCount: number;
  lowCount: number;
  securityScore: number;
  createdAt?: string;
  updatedAt?: string;
}

export type ReportFormat = 'pdf' | 'html' | 'sarif';

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}


