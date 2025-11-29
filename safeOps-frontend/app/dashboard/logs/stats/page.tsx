"use client"

import { useState, useEffect } from "react"
import { BarChart3, TrendingUp, Clock, CheckCircle, XCircle, PieChart as PieChartIcon } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { StatsCardSkeleton } from "@/components/ui/skeletons"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/use-toast"
import { getLogStats } from "@/lib/services/logs.service"
import type { LogStats } from "@/types/logs.types"
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts"
import { t } from "@/lib/i18n"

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
        <StatsCardSkeleton count={4} />
        <Card className="border border-border bg-card">
          <CardHeader>
            <Skeleton className="h-6 w-48" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-64 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">No statistics available</p>
      </div>
    )
  }

  // Prepare chart data
  const platformData = [
    {
      name: "GitHub Actions",
      total: stats.github_actions_total || 0,
      success: stats.github_actions_success || 0,
      failure: stats.github_actions_failure || 0,
      successRate: stats.github_actions_total 
        ? ((stats.github_actions_success || 0) / stats.github_actions_total * 100).toFixed(1)
        : 0,
      color: "#9333ea"
    },
    {
      name: "GitLab CI",
      total: stats.gitlab_ci_total || 0,
      success: stats.gitlab_ci_success || 0,
      failure: stats.gitlab_ci_failure || 0,
      successRate: stats.gitlab_ci_total
        ? ((stats.gitlab_ci_success || 0) / stats.gitlab_ci_total * 100).toFixed(1)
        : 0,
      color: "#f97316"
    },
    {
      name: "Jenkins",
      total: stats.jenkins_total || 0,
      success: stats.jenkins_success || 0,
      failure: stats.jenkins_failure || 0,
      successRate: stats.jenkins_total
        ? ((stats.jenkins_success || 0) / stats.jenkins_total * 100).toFixed(1)
        : 0,
      color: "#3b82f6"
    }
  ]

  const pieData = platformData
    .filter(p => p.total > 0)
    .map(p => ({
      name: p.name,
      value: p.total,
      color: p.color
    }))

  const successFailureData = [
    { name: "Success", value: stats.total_logs ? (stats.success_rate || 0) : 0, color: "#10b981" },
    { name: "Failure", value: stats.total_logs ? (stats.failure_rate || 0) : 0, color: "#ef4444" }
  ].filter(d => d.value > 0)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">{t("stats.title")}</h1>
        <p className="text-muted-foreground mt-1">{t("stats.subtitle")}</p>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t("stats.totalLogs")}</CardTitle>
            <BarChart3 className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {(stats.total_logs || 0).toLocaleString()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t("stats.allCollectedLogs")}</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t("stats.successRate")}</CardTitle>
            <CheckCircle className="w-4 h-4 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">
              {(stats.success_rate || 0).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t("stats.successExecutions")}</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t("stats.failureRate")}</CardTitle>
            <XCircle className="w-4 h-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">
              {(stats.failure_rate || 0).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t("stats.failedExecutions")}</p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t("stats.avgDuration")}</CardTitle>
            <Clock className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {formatDuration(Math.round(stats.avg_duration || 0))}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{t("stats.averageExecutionTime")}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Success/Failure Pie Chart */}
        {successFailureData.length > 0 && (
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-primary" />
                {t("stats.successRate")} vs {t("stats.failureRate")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                    formatter={(value: number) => `${value.toFixed(1)}%`}
                  />
                  <Pie
                    data={successFailureData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {successFailureData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Platform Distribution Pie Chart */}
        {pieData.length > 0 && (
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground flex items-center gap-2">
                <PieChartIcon className="w-5 h-5 text-primary" />
                {t("stats.platformBreakdown")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'var(--card)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px'
                    }}
                  />
                  <Legend />
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(1)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Success Rate by Platform Bar Chart */}
      {platformData.some(p => p.total > 0) && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              {t("stats.successRate")} by Platform
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={platformData.filter(p => p.total > 0)}>
                <XAxis 
                  dataKey="name" 
                  tick={{ fill: 'var(--muted-foreground)' }}
                  style={{ fontSize: '12px' }}
                />
                <YAxis 
                  tick={{ fill: 'var(--muted-foreground)' }}
                  style={{ fontSize: '12px' }}
                  label={{ value: 'Success Rate (%)', angle: -90, position: 'insideLeft', fill: 'var(--muted-foreground)' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'var(--card)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px'
                  }}
                  formatter={(value: string) => `${value}%`}
                />
                <Bar dataKey="successRate" fill="var(--primary)" radius={[8, 8, 0, 0]}>
                  {platformData.filter(p => p.total > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Platform Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* GitHub Actions */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <span className="text-purple-500">GitHub Actions</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">
                  {stats.github_actions_total || 0}
                </span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Success</span>
                <span className="text-lg font-semibold text-emerald-500">
                  {stats.github_actions_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Failure</span>
                <span className="text-lg font-semibold text-red-500">
                  {stats.github_actions_failure || 0}
                </span>
              </div>
            </div>
            {(stats.github_actions_total || 0) > 0 && (
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t("stats.successRate")}</span>
                  <span className="text-sm font-medium text-emerald-500">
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
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <span className="text-orange-500">GitLab CI</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">
                  {stats.gitlab_ci_total || 0}
                </span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Success</span>
                <span className="text-lg font-semibold text-emerald-500">
                  {stats.gitlab_ci_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Failure</span>
                <span className="text-lg font-semibold text-red-500">
                  {stats.gitlab_ci_failure || 0}
                </span>
              </div>
            </div>
            {(stats.gitlab_ci_total || 0) > 0 && (
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t("stats.successRate")}</span>
                  <span className="text-sm font-medium text-emerald-500">
                    {(((stats.gitlab_ci_success || 0) / (stats.gitlab_ci_total || 1)) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Jenkins */}
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground flex items-center gap-2">
              <span className="text-blue-500">Jenkins</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="text-lg font-bold text-foreground">{stats.jenkins_total || 0}</span>
              </div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-muted-foreground">Success</span>
                <span className="text-lg font-semibold text-emerald-500">
                  {stats.jenkins_success || 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Failure</span>
                <span className="text-lg font-semibold text-red-500">
                  {stats.jenkins_failure || 0}
                </span>
              </div>
            </div>
            {(stats.jenkins_total || 0) > 0 && (
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">{t("stats.successRate")}</span>
                  <span className="text-sm font-medium text-emerald-500">
                    {(((stats.jenkins_success || 0) / (stats.jenkins_total || 1)) * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

