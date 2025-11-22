"use client"

import { useState, useEffect } from "react"
import { BarChart3, TrendingUp, Clock, CheckCircle, XCircle } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { getLogStats } from "@/lib/services/logs.service"
import type { LogStats } from "@/types/logs.types"

export default function LogStatsPage() {
  const { toast } = useToast()
  const [stats, setStats] = useState<LogStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
    // Auto-refresh every 30 seconds
    const interval = setInterval(loadStats, 30000)
    return () => clearInterval(interval)
  }, [])

  const loadStats = async () => {
    try {
      const data = await getLogStats()
      setStats(data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load statistics",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) return `${seconds}s`
    const minutes = Math.floor(seconds / 60)
    const remainingSeconds = seconds % 60
    if (remainingSeconds === 0) return `${minutes}m`
    return `${minutes}m ${remainingSeconds}s`
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 bg-slate-800" />
          ))}
        </div>
        <Skeleton className="h-64 w-full bg-slate-800" />
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">No statistics available</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Statistics</h1>
        <p className="text-slate-400 mt-1">Overview of collected logs and performance metrics</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Total Logs</CardTitle>
            <BarChart3 className="w-4 h-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {(stats.total_logs || 0).toLocaleString()}
            </div>
            <p className="text-xs text-slate-400 mt-1">All collected logs</p>
          </CardContent>
        </Card>

        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Success Rate</CardTitle>
            <CheckCircle className="w-4 h-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-400">
              {(stats.success_rate || 0).toFixed(1)}%
            </div>
            <p className="text-xs text-slate-400 mt-1">Successful executions</p>
          </CardContent>
        </Card>

        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Failure Rate</CardTitle>
            <XCircle className="w-4 h-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-400">
              {(stats.failure_rate || 0).toFixed(1)}%
            </div>
            <p className="text-xs text-slate-400 mt-1">Failed executions</p>
          </CardContent>
        </Card>

        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-300">Avg Duration</CardTitle>
            <Clock className="w-4 h-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {formatDuration(Math.round(stats.avg_duration || 0))}
            </div>
            <p className="text-xs text-slate-400 mt-1">Average execution time</p>
          </CardContent>
        </Card>
      </div>

      {/* Platform Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* GitHub Actions */}
        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <span className="text-purple-500">GitHub Actions</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Total</span>
                <span className="text-lg font-bold text-white">
                  {stats.github_actions_total || 0}
                </span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Success</span>
                <span className="text-lg font-semibold text-emerald-400">
                  {stats.github_actions_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Failure</span>
                <span className="text-lg font-semibold text-red-400">
                  {stats.github_actions_failure || 0}
                </span>
              </div>
            </div>
            {(stats.github_actions_total || 0) > 0 && (
              <div className="pt-2 border-t border-blue-900/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Success Rate</span>
                  <span className="text-sm font-medium text-emerald-400">
                    {(
                      ((stats.github_actions_success || 0) / (stats.github_actions_total || 1)) *
                      100
                    ).toFixed(1)}
                    %
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* GitLab CI */}
        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <span className="text-orange-500">GitLab CI</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Total</span>
                <span className="text-lg font-bold text-white">
                  {stats.gitlab_ci_total || 0}
                </span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Success</span>
                <span className="text-lg font-semibold text-emerald-400">
                  {stats.gitlab_ci_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Failure</span>
                <span className="text-lg font-semibold text-red-400">
                  {stats.gitlab_ci_failure || 0}
                </span>
              </div>
            </div>
            {(stats.gitlab_ci_total || 0) > 0 && (
              <div className="pt-2 border-t border-blue-900/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Success Rate</span>
                  <span className="text-sm font-medium text-emerald-400">
                    {(((stats.gitlab_ci_success || 0) / (stats.gitlab_ci_total || 1)) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Jenkins */}
        <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <span className="text-blue-500">Jenkins</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Total</span>
                <span className="text-lg font-bold text-white">{stats.jenkins_total || 0}</span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-slate-400">Success</span>
                <span className="text-lg font-semibold text-emerald-400">
                  {stats.jenkins_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-400">Failure</span>
                <span className="text-lg font-semibold text-red-400">
                  {stats.jenkins_failure || 0}
                </span>
              </div>
            </div>
            {(stats.jenkins_total || 0) > 0 && (
              <div className="pt-2 border-t border-blue-900/30">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Success Rate</span>
                  <span className="text-sm font-medium text-emerald-400">
                    {(((stats.jenkins_success || 0) / (stats.jenkins_total || 1)) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Note about charts */}
      <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-400" />
            Charts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-400 text-sm">
            Advanced charts (pie chart, bar chart, line chart) can be added here using a charting
            library like Recharts or Chart.js. The data structure is ready for visualization.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

