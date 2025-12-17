import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Download, ArrowLeft, FileText, FileCode, FileJson } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import { reportService } from '../services/api';

export default function ReportDetails() {
  const { id } = useParams<{ id: string }>();
  const [loading] = useState(false);
  const [error] = useState<string | null>(null);
  const [viewingFormat, setViewingFormat] = useState<'pdf' | 'html' | 'sarif'>('pdf');

  const handleDownload = (format: 'pdf' | 'html' | 'sarif') => {
    if (id) {
      reportService.downloadReport(id, format);
    }
  };

  const getReportUrl = (format: 'pdf' | 'html' | 'sarif') => {
    return `http://localhost:8085/api/reports/${id}?format=${format}`;
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <ErrorAlert message={error} />
        <Link to="/" className="btn-secondary mt-4 inline-flex items-center space-x-2">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center space-x-2 text-gray-400 hover:text-cyan-400 transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-4xl font-bold text-white mb-2">Report Details</h1>
          <p className="text-gray-400">Report ID: {id}</p>
        </div>

        {/* Format Selector */}
        <div className="card p-4 mb-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center space-x-2">
              <span className="text-gray-400 text-sm font-medium">View Format:</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewingFormat('pdf')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    viewingFormat === 'pdf'
                      ? 'bg-marine-500 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  <FileText className="w-4 h-4 inline mr-2" />
                  PDF
                </button>
                <button
                  onClick={() => setViewingFormat('html')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    viewingFormat === 'html'
                      ? 'bg-marine-500 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  <FileCode className="w-4 h-4 inline mr-2" />
                  HTML
                </button>
                <button
                  onClick={() => setViewingFormat('sarif')}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    viewingFormat === 'sarif'
                      ? 'bg-marine-500 text-white'
                      : 'bg-white/5 text-gray-400 hover:bg-white/10'
                  }`}
                >
                  <FileJson className="w-4 h-4 inline mr-2" />
                  SARIF
                </button>
              </div>
            </div>
            <div className="flex space-x-2">
              <button
                onClick={() => handleDownload('pdf')}
                className="btn-secondary text-sm"
              >
                <Download className="w-4 h-4 inline mr-2" />
                PDF
              </button>
              <button
                onClick={() => handleDownload('html')}
                className="btn-secondary text-sm"
              >
                <Download className="w-4 h-4 inline mr-2" />
                HTML
              </button>
              <button
                onClick={() => handleDownload('sarif')}
                className="btn-secondary text-sm"
              >
                <Download className="w-4 h-4 inline mr-2" />
                SARIF
              </button>
            </div>
          </div>
        </div>

        {/* Report Viewer */}
        <div className="card p-0 overflow-hidden">
          {viewingFormat === 'pdf' && (
            <iframe
              src={getReportUrl('pdf')}
              className="w-full h-[800px] border-0"
              title="PDF Report"
            />
          )}
          {viewingFormat === 'html' && (
            <iframe
              src={getReportUrl('html')}
              className="w-full h-[800px] border-0"
              title="HTML Report"
            />
          )}
          {viewingFormat === 'sarif' && (
            <div className="p-6">
              <p className="text-gray-400 mb-4">
                SARIF files are JSON format. Click the download button to view the file.
              </p>
              <button
                onClick={() => handleDownload('sarif')}
                className="btn-primary"
              >
                <Download className="w-4 h-4 inline mr-2" />
                Download SARIF File
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

