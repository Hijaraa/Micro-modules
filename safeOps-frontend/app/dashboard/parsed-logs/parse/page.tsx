"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Upload, FileText, CheckCircle2 } from "lucide-react"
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
import { Checkbox } from "@/components/ui/checkbox"
import { useToast } from "@/hooks/use-toast"
import {
  parseLog,
  parseLogWithSecrets,
  parseAndSaveLog,
} from "@/lib/services/parsed-log.service"
import type { Platform, LogParsingRequestDto } from "@/types/parsed-log.types"

export default function ParseLogPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [rawLog, setRawLog] = useState("")
  const [platform, setPlatform] = useState<Platform>("GITHUB")
  const [logId, setLogId] = useState("")
  const [projectName, setProjectName] = useState("")
  const [branch, setBranch] = useState("")
  const [commitSha, setCommitSha] = useState("")
  const [pipelineId, setPipelineId] = useState("")
  const [parseMode, setParseMode] = useState<"parse" | "parseWithSecrets" | "parseAndSave">("parseWithSecrets")

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      const content = e.target?.result as string
      setRawLog(content)
      toast({
        title: "File loaded",
        description: `Loaded ${file.name} (${(file.size / 1024).toFixed(2)} KB)`,
      })
    }
    reader.onerror = () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to read file",
      })
    }
    reader.readAsText(file)
  }

  const handleParse = async () => {
    if (!rawLog.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Please provide a log to parse",
      })
      return
    }

    if (rawLog.length > 10000000) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Log content is too large (max 10MB)",
      })
      return
    }

    try {
      setLoading(true)

      const request: LogParsingRequestDto = {
        rawLog,
        platform,
        ...(logId && { logId }),
        ...(projectName && { projectName }),
        ...(branch && { branch }),
        ...(commitSha && { commitSha }),
        ...(pipelineId && { pipelineId }),
      }

      let result
      if (parseMode === "parseAndSave") {
        result = await parseAndSaveLog(request)
        toast({
          title: "Success",
          description: "Log parsed and saved successfully",
        })
        if (result.logId) {
          router.push(`/dashboard/parsed-logs/${result.logId}`)
        }
      } else if (parseMode === "parseWithSecrets") {
        result = await parseLogWithSecrets(request)
        toast({
          title: "Success",
          description: "Log parsed with secret detection",
        })
        if (result.logId) {
          router.push(`/dashboard/parsed-logs/${result.logId}`)
        }
      } else {
        result = await parseLog(request)
        toast({
          title: "Success",
          description: "Log parsed successfully (without saving)",
        })
        // For parse only, show result but don't navigate
        if (result.logId) {
          router.push(`/dashboard/parsed-logs/${result.logId}`)
        }
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to parse log",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-foreground">Parse Log</h1>
        <p className="text-muted-foreground mt-1">
          Parse a log file and detect secrets
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Log Input */}
          <Card className="border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Log Content</CardTitle>
              <CardDescription>
                Paste your log content or upload a file (max 10MB)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Label
                  htmlFor="file-upload"
                  className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg cursor-pointer hover:bg-muted/40 transition-colors"
                >
                  <Upload className="w-4 h-4" />
                  Upload File
                </Label>
                <Input
                  id="file-upload"
                  type="file"
                  accept=".txt,.log"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="flex-1 text-sm text-muted-foreground flex items-center">
                  {rawLog.length > 0 && (
                    <span>
                      {rawLog.length.toLocaleString()} characters
                      {rawLog.length > 10000000 && (
                        <span className="text-destructive ml-2">
                          (Exceeds 10MB limit)
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
              <Textarea
                placeholder="Paste your log content here..."
                value={rawLog}
                onChange={(e) => setRawLog(e.target.value)}
                className="min-h-[400px] font-mono text-sm bg-muted/40 border-border text-foreground"
              />
            </CardContent>
          </Card>

          {/* Options */}
          <Card className="border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Parse Mode</CardTitle>
              <CardDescription>Choose how to parse the log</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="parse-mode">Parse Mode *</Label>
                <Select
                  value={parseMode}
                  onValueChange={(value) =>
                    setParseMode(value as "parse" | "parseWithSecrets" | "parseAndSave")
                  }
                >
                  <SelectTrigger
                    id="parse-mode"
                    className="bg-muted/40 border-border text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="parse">
                      Parse Only (no secrets, no save)
                    </SelectItem>
                    <SelectItem value="parseWithSecrets">
                      Parse with Secrets (no save)
                    </SelectItem>
                    <SelectItem value="parseAndSave">
                      Parse, Detect Secrets & Save
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {parseMode === "parse" &&
                    "Parse the log structure only, without secret detection or saving"}
                  {parseMode === "parseWithSecrets" &&
                    "Parse the log and detect secrets, but don't save the result"}
                  {parseMode === "parseAndSave" &&
                    "Parse the log, detect secrets, and save the result to database"}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Platform & Metadata */}
          <Card className="border border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Metadata</CardTitle>
              <CardDescription>Optional metadata for the log</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="platform">Platform *</Label>
                <Select
                  value={platform}
                  onValueChange={(value) => setPlatform(value as Platform)}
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

              <div className="space-y-2">
                <Label htmlFor="log-id">Log ID</Label>
                <Input
                  id="log-id"
                  placeholder="e.g., run-12345"
                  value={logId}
                  onChange={(e) => setLogId(e.target.value)}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="project-name">Project Name</Label>
                <Input
                  id="project-name"
                  placeholder="e.g., my-project"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="branch">Branch</Label>
                <Input
                  id="branch"
                  placeholder="e.g., main"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="commit-sha">Commit SHA</Label>
                <Input
                  id="commit-sha"
                  placeholder="e.g., abc1234"
                  value={commitSha}
                  onChange={(e) => setCommitSha(e.target.value)}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="pipeline-id">Pipeline ID</Label>
                <Input
                  id="pipeline-id"
                  placeholder="e.g., pipeline-123"
                  value={pipelineId}
                  onChange={(e) => setPipelineId(e.target.value)}
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>
            </CardContent>
          </Card>

          {/* Parse Button */}
          <Button
            onClick={handleParse}
            disabled={loading || !rawLog.trim()}
            className="w-full bg-primary text-primary-foreground shadow hover:opacity-90"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Parsing...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" />
                Parse Log
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}



