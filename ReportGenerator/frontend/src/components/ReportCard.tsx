import { FileText, Download, Calendar, AlertTriangle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Report } from '../types/report';
import { format } from 'date-fns';
import { reportService } from '../services/api';

interface ReportCardProps {
  report: Report;
}

export default function ReportCard({ report }: ReportCardProps) {
  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const handleDownload = (format: 'pdf' | 'html' | 'sarif') => {
    reportService.downloadReport(report.reportId, format);
  };

  return (
    <div className="card p-6 hover:bg-white/10 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-white mb-2 group-hover:text-cyan-400 transition-colors">
            {report.projectName}
          </h3>
          <div className="flex items-center space-x-4 text-sm text-gray-400">
            <div className="flex items-center space-x-1">
              <FileText className="w-4 h-4" />
              <span>{report.platform}</span>
            </div>
            {report.createdAt && (
              <div className="flex items-center space-x-1">
                <Calendar className="w-4 h-4" />
                <span>{format(new Date(report.createdAt), 'MMM dd, yyyy')}</span>
              </div>
            )}
          </div>
        </div>
        <div className={`text-3xl font-bold ${getScoreColor(report.securityScore)}`}>
          {report.securityScore.toFixed(1)}
        </div>
      </div>

      {/* Severity Breakdown */}
      <div className="grid grid-cols-4 gap-2 mb-4">
        {report.criticalCount > 0 && (
          <div className="text-center">
            <div className="text-red-400 font-bold text-lg">{report.criticalCount}</div>
            <div className="text-xs text-gray-400">Critical</div>
          </div>
        )}
        {report.highCount > 0 && (
          <div className="text-center">
            <div className="text-orange-400 font-bold text-lg">{report.highCount}</div>
            <div className="text-xs text-gray-400">High</div>
          </div>
        )}
        {report.mediumCount > 0 && (
          <div className="text-center">
            <div className="text-yellow-400 font-bold text-lg">{report.mediumCount}</div>
            <div className="text-xs text-gray-400">Medium</div>
          </div>
        )}
        {report.lowCount > 0 && (
          <div className="text-center">
            <div className="text-green-400 font-bold text-lg">{report.lowCount}</div>
            <div className="text-xs text-gray-400">Low</div>
          </div>
        )}
      </div>

      {/* Total Vulnerabilities */}
      <div className="flex items-center justify-between mb-4 p-3 bg-white/5 rounded-lg">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="w-5 h-5 text-yellow-400" />
          <span className="text-sm text-gray-300">Total Vulnerabilities</span>
        </div>
        <span className="text-lg font-bold text-white">{report.totalVulnerabilities}</span>
      </div>

      {/* Actions */}
      <div className="flex items-center space-x-2 pt-4 border-t border-white/10">
        <Link
          to={`/reports/${report.reportId}`}
          className="flex-1 btn-primary text-center text-sm"
        >
          View Details
        </Link>
        <div className="relative group">
          <button className="btn-secondary p-2">
            <Download className="w-5 h-5" />
          </button>
          <div className="absolute right-0 top-full mt-2 w-48 bg-navy-800 border border-white/10 rounded-lg shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-10">
            <button
              onClick={() => handleDownload('pdf')}
              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-t-lg"
            >
              Download PDF
            </button>
            <button
              onClick={() => handleDownload('html')}
              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/10"
            >
              Download HTML
            </button>
            <button
              onClick={() => handleDownload('sarif')}
              className="w-full text-left px-4 py-2 text-sm text-gray-300 hover:bg-white/10 rounded-b-lg"
            >
              Download SARIF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

