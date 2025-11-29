"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Upload as UploadIcon, Loader2 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { uploadLog } from "@/lib/services/logs.service"
import type { Platform, LogStatus, UploadRequest } from "@/types/logs.types"
import { RouteGuard } from "@/components/auth/RouteGuard"

function UploadLogPageContent() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)

  const [formData, setFormData] = useState<UploadRequest>({
    logId: "",
    platform: "GITHUB_ACTIONS",
    repository: "",
    branch: "",
    commit: "",
    author: "",
    status: "SUCCESS",
    workflowName: "",
    jobName: "",
    rawLog: "",
    duration: 0,
    startedAt: new Date().toISOString(),
    completedAt: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.logId || !formData.repository || !formData.rawLog) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please fill in all required fields",
      })
      return
    }

    try {
      setLoading(true)
      await uploadLog(formData)
      toast({
        title: "Success",
        description: "Log uploaded successfully",
      })
      router.push("/dashboard/logs")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to upload log",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const content = event.target?.result as string
      setFormData({ ...formData, rawLog: content })
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">Upload Log</h1>
        <p className="text-slate-400 mt-1">Manually upload a log file</p>
      </div>

      {/* Form */}
      <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
        <CardHeader>
          <CardTitle className="text-white">Log Information</CardTitle>
          <CardDescription className="text-blue-200/60">
            Fill in the details and upload your log content
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Platform */}
              <div className="space-y-2">
                <Label htmlFor="platform" className="text-slate-200">
                  Platform *
                </Label>
                <Select
                  value={formData.platform}
                  onValueChange={(value) =>
                    setFormData({ ...formData, platform: value as Platform })
                  }
                  disabled={loading}
                >
                  <SelectTrigger className="bg-slate-800/50 border-blue-900/30 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GITHUB_ACTIONS">GitHub Actions</SelectItem>
                    <SelectItem value="GITLAB_CI">GitLab CI</SelectItem>
                    <SelectItem value="JENKINS">Jenkins</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Log ID */}
              <div className="space-y-2">
                <Label htmlFor="logId" className="text-slate-200">
                  Log ID *
                </Label>
                <Input
                  id="logId"
                  placeholder="12345678"
                  value={formData.logId}
                  onChange={(e) => setFormData({ ...formData, logId: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Repository */}
              <div className="space-y-2">
                <Label htmlFor="repository" className="text-slate-200">
                  Repository *
                </Label>
                <Input
                  id="repository"
                  placeholder="owner/repo"
                  value={formData.repository}
                  onChange={(e) => setFormData({ ...formData, repository: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Branch */}
              <div className="space-y-2">
                <Label htmlFor="branch" className="text-slate-200">
                  Branch
                </Label>
                <Input
                  id="branch"
                  placeholder="main"
                  value={formData.branch}
                  onChange={(e) => setFormData({ ...formData, branch: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Commit */}
              <div className="space-y-2">
                <Label htmlFor="commit" className="text-slate-200">
                  Commit
                </Label>
                <Input
                  id="commit"
                  placeholder="abc123..."
                  value={formData.commit}
                  onChange={(e) => setFormData({ ...formData, commit: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Author */}
              <div className="space-y-2">
                <Label htmlFor="author" className="text-slate-200">
                  Author
                </Label>
                <Input
                  id="author"
                  placeholder="John Doe"
                  value={formData.author}
                  onChange={(e) => setFormData({ ...formData, author: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Status */}
              <div className="space-y-2">
                <Label htmlFor="status" className="text-slate-200">
                  Status *
                </Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) =>
                    setFormData({ ...formData, status: value as LogStatus })
                  }
                  disabled={loading}
                >
                  <SelectTrigger className="bg-slate-800/50 border-blue-900/30 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SUCCESS">Success</SelectItem>
                    <SelectItem value="FAILURE">Failure</SelectItem>
                    <SelectItem value="RUNNING">Running</SelectItem>
                    <SelectItem value="CANCELLED">Cancelled</SelectItem>
                    <SelectItem value="PENDING">Pending</SelectItem>
                    <SelectItem value="SKIPPED">Skipped</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Workflow/Job Name */}
              <div className="space-y-2">
                <Label htmlFor="workflowName" className="text-slate-200">
                  Workflow/Job Name
                </Label>
                <Input
                  id="workflowName"
                  placeholder="CI/CD Pipeline"
                  value={formData.workflowName}
                  onChange={(e) => setFormData({ ...formData, workflowName: e.target.value })}
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>

              {/* Duration */}
              <div className="space-y-2">
                <Label htmlFor="duration" className="text-slate-200">
                  Duration (seconds)
                </Label>
                <Input
                  id="duration"
                  type="number"
                  placeholder="154"
                  value={formData.duration || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, duration: parseInt(e.target.value) || 0 })
                  }
                  disabled={loading}
                  className="bg-slate-800/50 border-blue-900/30 text-white"
                />
              </div>
            </div>

            {/* Raw Log */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="rawLog" className="text-slate-200">
                  Raw Log *
                </Label>
                <label className="text-sm text-blue-400 hover:text-blue-300 cursor-pointer">
                  <input
                    type="file"
                    accept=".txt,.log"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <span className="flex items-center gap-1">
                    <UploadIcon className="w-4 h-4" />
                    Upload File
                  </span>
                </label>
              </div>
              <Textarea
                id="rawLog"
                placeholder="Paste log content here or upload a file..."
                value={formData.rawLog}
                onChange={(e) => setFormData({ ...formData, rawLog: e.target.value })}
                disabled={loading}
                rows={15}
                className="bg-slate-800/50 border-blue-900/30 text-white font-mono text-sm"
              />
            </div>

            {/* Submit Button */}
            <div className="flex justify-end pt-4">
              <Button
                type="submit"
                disabled={
                  loading || 
                  !formData.logId.trim() || 
                  !formData.repository.trim() || 
                  !formData.rawLog.trim()
                }
                className="bg-blue-600 hover:bg-blue-500"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <UploadIcon className="w-4 h-4 mr-2" />
                    Upload Log
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

export default function UploadLogPage() {
  return (
    <RouteGuard requireUpload>
      <UploadLogPageContent />
    </RouteGuard>
  )
}

