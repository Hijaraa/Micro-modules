import { useState } from 'react';
import { Search, TrendingUp, Shield, AlertTriangle } from 'lucide-react';
import ReportCard from '../components/ReportCard';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorAlert from '../components/ErrorAlert';
import { reportService } from '../services/api';
import type { Report } from '../types/report';

export default function Dashboard() {
  const [projectName, setProjectName] = useState('');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = async () => {
    if (!projectName.trim()) {
      setError('Please enter a project name');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await reportService.getReportsByProject(projectName);
      setReports(data);
      if (data.length === 0) {
        setError(`No reports found for project "${projectName}". Make sure the project name matches exactly (case-sensitive).`);
      } else {
        setError(null); // Clear any previous errors
      }
    } catch (err: any) {
      console.error('Error fetching reports:', err);
      // Handle 404 or other errors more gracefully
      if (err.response?.status === 404) {
        setError(`No reports found for project "${projectName}". Make sure the project name matches exactly.`);
        setReports([]); // Set empty array instead of leaving it undefined
      } else {
        setError(err.response?.data?.message || err.message || 'Failed to fetch reports. Please check if the backend is running and the project name is correct.');
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter((report) =>
    report.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    report.reportId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalVulnerabilities = reports.reduce((sum, r) => sum + r.totalVulnerabilities, 0);
  const avgScore = reports.length > 0
    ? reports.reduce((sum, r) => sum + r.securityScore, 0) / reports.length
    : 0;

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-marine-400 via-cyan-400 to-marine-400 bg-clip-text text-transparent">
            Security Report Dashboard
          </h1>
          <p className="text-gray-400 text-lg">
            Monitor and analyze security reports for your projects
          </p>
        </div>

        {/* Search Section */}
        <div className="card p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Project Name
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Enter project name (e.g., SafeOps-LogMiner)"
                className="w-full px-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleSearch}
                disabled={loading}
                className="btn-primary w-full sm:w-auto"
              >
                {loading ? 'Searching...' : 'Search Reports'}
              </button>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        {reports.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm mb-1">Total Reports</p>
                  <p className="text-3xl font-bold text-white">{reports.length}</p>
                </div>
                <Shield className="w-12 h-12 text-cyan-400" />
              </div>
            </div>
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm mb-1">Average Score</p>
                  <p className="text-3xl font-bold text-cyan-400">{avgScore.toFixed(1)}</p>
                </div>
                <TrendingUp className="w-12 h-12 text-marine-400" />
              </div>
            </div>
            <div className="card p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm mb-1">Total Vulnerabilities</p>
                  <p className="text-3xl font-bold text-white">{totalVulnerabilities}</p>
                </div>
                <AlertTriangle className="w-12 h-12 text-yellow-400" />
              </div>
            </div>
          </div>
        )}

        {/* Search Filter */}
        {reports.length > 0 && (
          <div className="mb-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search reports..."
                className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
              />
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && <ErrorAlert message={error} onRetry={handleSearch} />}

        {/* Loading State */}
        {loading && <LoadingSpinner />}

        {/* Reports Grid */}
        {!loading && filteredReports.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReports.map((report) => (
              <ReportCard key={report.reportId} report={report} />
            ))}
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && reports.length === 0 && (
          <div className="card p-12 text-center">
            <Shield className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-400 mb-2">
              No Reports Found
            </h3>
            <p className="text-gray-500">
              Enter a project name above to search for security reports
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

