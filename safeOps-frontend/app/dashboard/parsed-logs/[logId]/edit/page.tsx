"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { Loader2, ArrowLeft } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import {
  getParsedLogByLogId,
  updateParsedLog,
} from "@/lib/services/parsed-log.service"
import type { ParsedLogDto, LogStatus, Platform } from "@/types/parsed-log.types"
import { Skeleton } from "@/components/ui/skeleton"

export default function EditParsedLogPage() {
  const params = useParams()
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [log, setLog] = useState<ParsedLogDto | null>(null)

  const logId = params.logId as string

  useEffect(() => {
    loadLog()
  }, [logId])

  const loadLog = async () => {
    try {
      setLoading(true)
      const data = await getParsedLogByLogId(logId)
      setLog(data)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load log",
      })
      router.push("/dashboard/parsed-logs")
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!log) return

    try {
      setSaving(true)
      await updateParsedLog(logId, log)
      toast({
        title: "Success",
        description: "Parsed log updated successfully",
      })
      router.push(`/dashboard/parsed-logs/${logId}`)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update log",
      })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-full bg-slate-800" />
        <Skeleton className="h-64 w-full bg-slate-800" />
      </div>
    )
  }

  if (!log) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Parsed log not found</p>
        <Button onClick={() => router.push("/dashboard/parsed-logs")} className="mt-4">
          Back to Parsed Logs
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.push(`/dashboard/parsed-logs/${logId}`)}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Edit Parsed Log</h1>
          <p className="text-muted-foreground mt-1">Update parsed log information</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">Parsed Log Information</CardTitle>
            <CardDescription>Update the details of this parsed log</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Log ID (read-only) */}
              <div className="space-y-2">
                <Label htmlFor="logId">Log ID</Label>
                <Input
                  id="logId"
                  value={log.logId}
                  disabled
                  className="bg-muted/60 border-border text-muted-foreground"
                />
              </div>

              {/* Platform */}
              <div className="space-y-2">
                <Label htmlFor="platform">Platform *</Label>
                <Select
                  value={log.platform}
                  onValueChange={(value) =>
                    setLog({ ...log, platform: value as Platform })
                  }
                >
                  <SelectTrigger
                    id="platform"
                    className="bg-muted/40 border-border text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GITHUB">GitHub</SelectItem>
                    <SelectItem value="GITLAB">GitLab</SelectItem>
                    <SelectItem value="JENKINS">Jenkins</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Project Name */}
              <div className="space-y-2">
                <Label htmlFor="projectName">Project Name</Label>
                <Input
                  id="projectName"
                  value={log.projectName || ""}
                  onChange={(e) => setLog({ ...log, projectName: e.target.value })}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Pipeline ID */}
              <div className="space-y-2">
                <Label htmlFor="pipelineId">Pipeline ID</Label>
                <Input
                  id="pipelineId"
                  value={log.pipelineId || ""}
                  onChange={(e) => setLog({ ...log, pipelineId: e.target.value })}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Branch */}
              <div className="space-y-2">
                <Label htmlFor="branch">Branch</Label>
                <Input
                  id="branch"
                  value={log.branch || ""}
                  onChange={(e) => setLog({ ...log, branch: e.target.value })}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Commit SHA */}
              <div className="space-y-2">
                <Label htmlFor="commitSha">Commit SHA</Label>
                <Input
                  id="commitSha"
                  value={log.commitSha || ""}
                  onChange={(e) => setLog({ ...log, commitSha: e.target.value })}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status">Status *</Label>
                <Select
                  value={log.status}
                  onValueChange={(value) => setLog({ ...log, status: value as LogStatus })}
                >
                  <SelectTrigger
                    id="status"
                    className="bg-muted/40 border-border text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="INPROGRESS">In Progress</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                    <SelectItem value="FAILED">Failed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Keycloak ID */}
              <div className="space-y-2">
                <Label htmlFor="keycloakId">Keycloak ID</Label>
                <Input
                  id="keycloakId"
                  value={log.keycloakId || ""}
                  onChange={(e) => setLog({ ...log, keycloakId: e.target.value })}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>
            </div>

            {/* Error Message */}
            <div className="space-y-2">
              <Label htmlFor="errorMessage">Error Message</Label>
              <Textarea
                id="errorMessage"
                value={log.errorMessage || ""}
                onChange={(e) => setLog({ ...log, errorMessage: e.target.value })}
                placeholder="Error message if any"
                className="bg-muted/40 border-border text-foreground"
                rows={3}
              />
            </div>

            {/* Raw Log */}
            <div className="space-y-2">
              <Label htmlFor="rawLog">Raw Log</Label>
              <Textarea
                id="rawLog"
                value={log.rawLog || ""}
                onChange={(e) => setLog({ ...log, rawLog: e.target.value })}
                placeholder="Raw log content"
                className="bg-muted/40 border-border text-foreground font-mono text-sm"
                rows={10}
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(`/dashboard/parsed-logs/${logId}`)}
                disabled={saving}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-primary text-primary-foreground">
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}


