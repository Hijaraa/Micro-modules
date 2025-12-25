"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  RefreshCcw,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { analyzeLog, healthCheck } from "@/lib/services/logAnalysis.service"
import type {
  HealthStatus,
  LogAnalysisRequest,
  LogAnalysisResponse,
} from "@/types/log-analysis.types"

const SAMPLE_LOG = `[2024-01-15 10:00:00] Step: Install dependencies
npm ERR! code ENOTFOUND
npm ERR! syscall getaddrinfo
ERROR: npm install failed
Duration: 45.2 seconds`

const DEFAULT_FORM: LogAnalysisRequest = {
  log_content: SAMPLE_LOG,
  job_id: "job-12345",
  platform: "GitHub Actions",
  timestamp: "",
  pipeline_name: "production-deploy",
}

export default function LogAnalysisPage() {
  const { toast } = useToast()
  const [form, setForm] = useState<LogAnalysisRequest>(DEFAULT_FORM)
  const [result, setResult] = useState<LogAnalysisResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [health, setHealth] = useState<HealthStatus | null>(null)
  const [healthLoading, setHealthLoading] = useState(false)
  const [lastChecked, setLastChecked] = useState<Date | null>(null)

  useEffect(() => {
    refreshHealth()
  }, [])

  const refreshHealth = async () => {
    setHealthLoading(true)
    try {
      const data = await healthCheck()
      setHealth(data)
      setLastChecked(new Date())
    } catch (error) {
      setHealth({
        status: "unavailable",
        detail: error instanceof Error ? error.message : "Service unreachable",
      })
    } finally {
      setHealthLoading(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.log_content.trim() || !form.job_id.trim()) {
      toast({
        variant: "destructive",
        title: "Missing required fields",
        description: "Job ID and log content are required.",
      })
      return
    }

    setLoading(true)
    setResult(null)

    try {
      const payload: LogAnalysisRequest = {
        ...form,
        platform: form.platform?.trim() || undefined,
        pipeline_name: form.pipeline_name?.trim() || undefined,
        timestamp: form.timestamp?.trim() || undefined,
      }

      const analysis = await analyzeLog(payload)
      setResult(analysis)
      toast({
        title: "Analysis complete",
        description: analysis.is_anomaly
          ? "Anomaly detected in the log."
          : "No anomaly detected.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Analysis failed",
        description:
          error instanceof Error ? error.message : "Unable to run analysis",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setForm(DEFAULT_FORM)
    setResult(null)
  }

  const copyResult = () => {
    if (!result) return
    navigator.clipboard.writeText(JSON.stringify(result, null, 2))
    toast({ title: "Copied", description: "Analysis JSON copied to clipboard" })
  }

  const isHealthy = useMemo(() => {
    if (!health) return false
    if (health.status === "healthy") return true
    return Boolean(health.model_loaded && health.analyzer_loaded)
  }, [health])

  const healthLabel = useMemo(() => {
    if (!health) return "Unknown"
    if (isHealthy) return "Healthy"
    return health.status || "Not ready"
  }, [health, isHealthy])

  const severityVariant = (severity?: string) => {
    const s = (severity || "").toLowerCase()
    if (s === "critical" || s === "high") return "destructive"
    if (s === "medium") return "secondary"
    return "outline"
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">
              Log Analysis
            </h1>
          </div>
          <p className="text-muted-foreground mt-1">
            Send CI/CD logs to the Log Surgeon SLM microservice and get
            diagnostics, behavioral anomalies, and remediation hints.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={refreshHealth}
          disabled={healthLoading}
          className="gap-2"
        >
          {healthLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCcw className="h-4 w-4" />
          )}
          Refresh health
        </Button>
      </div>

      <Card className="border-border/70">
        <CardContent className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between py-4">
          <div className="flex items-center gap-3">
            {isHealthy ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-amber-500" />
            )}
            <div>
              <p className="text-sm text-muted-foreground">Service status</p>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={isHealthy ? "secondary" : "destructive"}>
                  {healthLabel}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Model: {health?.model_loaded ? "loaded" : "not loaded"} ·
                  Analyzer: {health?.analyzer_loaded ? "loaded" : "not loaded"}
                </span>
              </div>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {lastChecked
              ? `Last checked ${lastChecked.toLocaleTimeString()}`
              : "Not checked yet"}
          </div>
        </CardContent>
      </Card>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>Run an analysis</CardTitle>
          <p className="text-sm text-muted-foreground">
            Provide raw CI/CD log text and metadata. Analysis may take up to
            60s.
          </p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="job_id">Job ID *</Label>
                <Input
                  id="job_id"
                  placeholder="job-12345"
                  value={form.job_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, job_id: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="platform">Platform</Label>
                <Select
                  value={form.platform || ""}
                  onValueChange={(value) =>
                    setForm((prev) => ({ ...prev, platform: value || undefined }))
                  }
                >
                  <SelectTrigger id="platform">
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GitHub Actions">GitHub Actions</SelectItem>
                    <SelectItem value="GitLab CI">GitLab CI</SelectItem>
                    <SelectItem value="Jenkins">Jenkins</SelectItem>
                    <SelectItem value="CI/CD">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="pipeline_name">Pipeline name</Label>
                <Input
                  id="pipeline_name"
                  placeholder="production-deploy"
                  value={form.pipeline_name || ""}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      pipeline_name: e.target.value,
                    }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timestamp">Timestamp (ISO 8601)</Label>
                <Input
                  id="timestamp"
                  placeholder="2024-01-15T10:00:00Z"
                  value={form.timestamp || ""}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, timestamp: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="log_content">Log content *</Label>
              <Textarea
                id="log_content"
                className="min-h-[220px] font-mono text-sm"
                value={form.log_content}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, log_content: e.target.value }))
                }
                required
              />
              <p className="text-xs text-muted-foreground">
                Paste raw CI/CD output. Large inputs may take up to a minute.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                disabled={loading}
                className="gap-2 bg-primary text-primary-foreground"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  "Analyze log"
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleReset}
                disabled={loading}
              >
                Reset
              </Button>
              <div className="text-xs text-muted-foreground">
                Required: Job ID, Log content
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {result && (
        <Card className="border-border/70">
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge variant={result.is_anomaly ? "destructive" : "secondary"}>
                {result.is_anomaly ? "Anomaly detected" : "No anomaly"}
              </Badge>
              <Badge variant={severityVariant(result.diagnostic.severity)}>
                Severity: {result.diagnostic.severity}
              </Badge>
              <Badge variant="outline">
                Classification: {result.diagnostic.classification}
              </Badge>
            </div>
            <div className="flex items-center gap-3">
              <Progress
                value={Math.min(100, Math.max(0, result.anomaly_score * 100))}
                className="w-48"
              />
              <span className="text-sm text-muted-foreground">
                Anomaly score: {(result.anomaly_score * 100).toFixed(0)}%
              </span>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border/60 p-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold text-foreground">Diagnostic</h3>
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  {result.diagnostic.root_cause}
                </p>
                {result.diagnostic.fix_suggestions?.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-semibold text-foreground">
                      Fix suggestions
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
                      {result.diagnostic.fix_suggestions.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-border/60 p-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  <h3 className="font-semibold text-foreground">
                    Behavioral analysis
                  </h3>
                </div>
                <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                  <p>
                    Is anomaly:{" "}
                    <span className="font-medium text-foreground">
                      {result.behavioral_analysis.is_anomaly ? "Yes" : "No"}
                    </span>
                  </p>
                  <p>
                    Anomaly score:{" "}
                    {(result.behavioral_analysis.anomaly_score * 100).toFixed(
                      0
                    )}
                    %
                  </p>
                  {result.behavioral_analysis.detected_issues.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-foreground">
                        Detected issues
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-sm">
                        {result.behavioral_analysis.detected_issues.map(
                          (issue, idx) => (
                            <li key={idx}>{issue}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/60 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-foreground">Metrics</h3>
                <Separator className="flex-1" />
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {Object.entries(result.metrics).map(([key, value]) => (
                  <div
                    key={key}
                    className="rounded-lg border border-border/60 bg-muted/20 p-3"
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {key.replace(/_/g, " ")}
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {typeof value === "boolean"
                        ? value
                          ? "Yes"
                          : "No"
                        : String(value)}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-border/60 p-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="font-semibold text-foreground">Job info</h3>
                <Separator className="flex-1" />
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                <InfoTile label="Job ID" value={result.job_info.job_id} />
                <InfoTile label="Timestamp" value={result.job_info.timestamp} />
                {form.platform && (
                  <InfoTile label="Platform" value={form.platform} />
                )}
                {form.pipeline_name && (
                  <InfoTile label="Pipeline" value={form.pipeline_name} />
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="gap-2"
                onClick={copyResult}
              >
                <ClipboardCopy className="h-4 w-4" />
                Copy JSON
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function InfoTile({ label, value }: { label: string; value?: string }) {
  if (!value) return null
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className="text-sm font-medium text-foreground break-all">{value}</p>
    </div>
  )
}

