"use client"

import { useState, useEffect } from "react"
import { useRouter, useParams } from "next/navigation"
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
import { updateSecretDetection, getAllParsedLogs, getAllSecretDetections } from "@/lib/services/parsed-log.service"
import type { SecretDetectionDto, Severity, ParsedLogDto } from "@/types/parsed-log.types"

export default function EditSecretDetectionPage() {
  const router = useRouter()
  const params = useParams()
  const { toast } = useToast()
  const id = parseInt(params.id as string)
  const [loading, setLoading] = useState(false)
  const [loadingData, setLoadingData] = useState(true)
  const [parsedLogs, setParsedLogs] = useState<ParsedLogDto[]>([])

  const [formData, setFormData] = useState<Partial<SecretDetectionDto>>({
    secretType: "",
    patternName: "",
    severity: "MEDIUM",
    lineNumber: undefined,
    columnStart: undefined,
    columnEnd: undefined,
    matchedValue: "",
    contextBefore: "",
    contextLine: "",
    contextAfter: "",
    variableName: "",
    stepName: "",
    isFalsePositive: false,
    isResolved: false,
  })

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    try {
      setLoadingData(true)
      const [logs, secrets] = await Promise.all([
        getAllParsedLogs(),
        getAllSecretDetections(),
      ])
      setParsedLogs(logs)
      
      const secret = secrets.find((s) => s.id === id)
      if (!secret) {
        toast({
          variant: "destructive",
          title: "Error",
          description: "Secret detection not found",
        })
        router.push("/dashboard/secret-detections")
        return
      }

      setFormData({
        secretType: secret.secretType || "",
        patternName: secret.patternName || "",
        severity: secret.severity || "MEDIUM",
        lineNumber: secret.lineNumber,
        columnStart: secret.columnStart,
        columnEnd: secret.columnEnd,
        matchedValue: secret.matchedValue || "",
        contextBefore: secret.contextBefore || "",
        contextLine: secret.contextLine || "",
        contextAfter: secret.contextAfter || "",
        variableName: secret.variableName || "",
        stepName: secret.stepName || "",
        isFalsePositive: secret.isFalsePositive || false,
        isResolved: secret.isResolved || false,
        parsedLogDto: secret.parsedLogDto,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to load secret detection",
      })
      router.push("/dashboard/secret-detections")
    } finally {
      setLoadingData(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.secretType || !formData.matchedValue) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Secret type and matched value are required",
      })
      return
    }

    try {
      setLoading(true)
      const secretDetection: SecretDetectionDto = {
        ...formData,
        severity: formData.severity || "MEDIUM",
      } as SecretDetectionDto

      await updateSecretDetection(id, secretDetection)
      toast({
        title: "Success",
        description: "Secret detection updated successfully",
      })
      router.push("/dashboard/secret-detections")
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update secret detection",
      })
    } finally {
      setLoading(false)
    }
  }

  if (loadingData) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push("/dashboard/secret-detections")}
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-foreground">Edit Secret Detection</h1>
            <p className="text-muted-foreground mt-1">Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => router.push("/dashboard/secret-detections")}
          className="text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <div>
          <h1 className="text-3xl font-bold text-foreground">Edit Secret Detection</h1>
          <p className="text-muted-foreground mt-1">
            Update the details of the secret detection
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <Card className="border border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-foreground">Secret Detection Details</CardTitle>
            <CardDescription>
              Update the details of the secret detection
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Secret Type */}
              <div className="space-y-2">
                <Label htmlFor="secretType">Secret Type *</Label>
                <Input
                  id="secretType"
                  value={formData.secretType}
                  onChange={(e) =>
                    setFormData({ ...formData, secretType: e.target.value })
                  }
                  placeholder="e.g., AWS_ACCESS_KEY, GITHUB_TOKEN"
                  className="bg-muted/40 border-border text-foreground"
                  required
                />
              </div>

              {/* Pattern Name */}
              <div className="space-y-2">
                <Label htmlFor="patternName">Pattern Name</Label>
                <Input
                  id="patternName"
                  value={formData.patternName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, patternName: e.target.value })
                  }
                  placeholder="e.g., AWS Access Key Pattern"
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Severity */}
              <div className="space-y-2">
                <Label htmlFor="severity">Severity *</Label>
                <Select
                  value={formData.severity}
                  onValueChange={(value) =>
                    setFormData({ ...formData, severity: value as Severity })
                  }
                >
                  <SelectTrigger
                    id="severity"
                    className="bg-muted/40 border-border text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CRITICAL">Critical</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="INFO">Info</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Parsed Log (Optional) */}
              <div className="space-y-2">
                <Label htmlFor="parsedLogId">Associated Parsed Log</Label>
                <Select
                  value={formData.parsedLogDto?.id?.toString() || "NONE"}
                  onValueChange={(value) => {
                    if (value === "NONE") {
                      setFormData({
                        ...formData,
                        parsedLogDto: undefined,
                      })
                    } else {
                      const log = parsedLogs.find((l) => l.id?.toString() === value)
                      setFormData({
                        ...formData,
                        parsedLogDto: log || undefined,
                      })
                    }
                  }}
                >
                  <SelectTrigger
                    id="parsedLogId"
                    className="bg-muted/40 border-border text-foreground"
                  >
                    <SelectValue placeholder="Select a parsed log (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {parsedLogs.map((log) => (
                      <SelectItem key={log.id} value={log.id?.toString() || "NONE"}>
                        {log.logId} - {log.projectName || "N/A"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Line Number */}
              <div className="space-y-2">
                <Label htmlFor="lineNumber">Line Number</Label>
                <Input
                  id="lineNumber"
                  type="number"
                  value={formData.lineNumber || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      lineNumber: e.target.value ? parseInt(e.target.value) : undefined,
                    })
                  }
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Column Start */}
              <div className="space-y-2">
                <Label htmlFor="columnStart">Column Start</Label>
                <Input
                  id="columnStart"
                  type="number"
                  value={formData.columnStart || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      columnStart: e.target.value ? parseInt(e.target.value) : undefined,
                    })
                  }
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Column End */}
              <div className="space-y-2">
                <Label htmlFor="columnEnd">Column End</Label>
                <Input
                  id="columnEnd"
                  type="number"
                  value={formData.columnEnd || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      columnEnd: e.target.value ? parseInt(e.target.value) : undefined,
                    })
                  }
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Variable Name */}
              <div className="space-y-2">
                <Label htmlFor="variableName">Variable Name</Label>
                <Input
                  id="variableName"
                  value={formData.variableName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, variableName: e.target.value })
                  }
                  placeholder="e.g., API_KEY"
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>

              {/* Step Name */}
              <div className="space-y-2">
                <Label htmlFor="stepName">Step Name</Label>
                <Input
                  id="stepName"
                  value={formData.stepName || ""}
                  onChange={(e) => setFormData({ ...formData, stepName: e.target.value })}
                  placeholder="e.g., build-step-1"
                  className="bg-muted/40 border-border text-foreground"
                />
              </div>
            </div>

            {/* Matched Value */}
            <div className="space-y-2">
              <Label htmlFor="matchedValue">Matched Value *</Label>
              <Textarea
                id="matchedValue"
                value={formData.matchedValue || ""}
                onChange={(e) => setFormData({ ...formData, matchedValue: e.target.value })}
                placeholder="The actual secret value that was detected"
                className="bg-muted/40 border-border text-foreground font-mono"
                required
              />
            </div>

            {/* Context */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contextBefore">Context Before</Label>
                <Textarea
                  id="contextBefore"
                  value={formData.contextBefore || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, contextBefore: e.target.value })
                  }
                  placeholder="Lines before the secret"
                  className="bg-muted/40 border-border text-foreground font-mono text-sm"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contextLine">Context Line</Label>
                <Textarea
                  id="contextLine"
                  value={formData.contextLine || ""}
                  onChange={(e) => setFormData({ ...formData, contextLine: e.target.value })}
                  placeholder="The line containing the secret"
                  className="bg-muted/40 border-border text-foreground font-mono text-sm"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contextAfter">Context After</Label>
                <Textarea
                  id="contextAfter"
                  value={formData.contextAfter || ""}
                  onChange={(e) => setFormData({ ...formData, contextAfter: e.target.value })}
                  placeholder="Lines after the secret"
                  className="bg-muted/40 border-border text-foreground font-mono text-sm"
                  rows={3}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="flex justify-end gap-4 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/secret-detections")}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading} className="bg-primary text-primary-foreground">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Updating...
                  </>
                ) : (
                  "Update Secret Detection"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}

