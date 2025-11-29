"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Github, Gitlab, Server, Copy, RefreshCw, ExternalLink, Activity, Eye, EyeOff, List } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useToast } from "@/hooks/use-toast"
import {
  getWebhookConfig,
  updateBaseUrl,
  regenerateSecret,
  updateSecret,
  getWebhookUrls,
  type WebhookConfig,
  type WebhookUrls,
} from "@/lib/services/webhook-config.service"
import { RouteGuard } from "@/components/auth/RouteGuard"
import { PageSkeleton } from "@/components/ui/skeletons"

function WebhooksPageContent() {
  const router = useRouter()
  const { toast } = useToast()
  const [config, setConfig] = useState<WebhookConfig | null>(null)
  const [urls, setUrls] = useState<WebhookUrls | null>(null)
  const [baseUrl, setBaseUrl] = useState("")
  const [loading, setLoading] = useState(false)
  const [healthState, setHealthState] = useState<"idle" | "loading" | "ok" | "error">("idle")
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({})
  const [editingSecrets, setEditingSecrets] = useState<Record<string, string>>({})
  const [isEditingSecret, setIsEditingSecret] = useState<Record<string, boolean>>({})

  useEffect(() => {
    fetchConfig()
  }, [])

  const fetchConfig = async () => {
    try {
      setLoading(true)
      const [configData, urlsData] = await Promise.all([
        getWebhookConfig(),
        getWebhookUrls(),
      ])
      setConfig(configData)
      setUrls(urlsData)
      setBaseUrl(configData.baseUrl)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load webhook configuration",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateBaseUrl = async () => {
    if (!baseUrl.trim()) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Base URL cannot be empty",
      })
      return
    }

    try {
      setLoading(true)
      await updateBaseUrl(baseUrl.trim())
      toast({
        title: "Success",
        description: "Base URL updated successfully",
      })
      fetchConfig()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update base URL",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleRegenerateSecret = async (platform: "github" | "gitlab" | "jenkins") => {
    try {
      setLoading(true)
      await regenerateSecret(platform)
      toast({
        title: "Success",
        description: `${platform} secret regenerated successfully`,
      })
      fetchConfig()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to regenerate secret",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleStartEditingSecret = (platform: string, currentSecret: string) => {
    setIsEditingSecret((prev) => ({ ...prev, [platform]: true }))
    setEditingSecrets((prev) => ({ ...prev, [platform]: currentSecret }))
  }

  const handleCancelEditingSecret = (platform: string) => {
    setIsEditingSecret((prev) => {
      const newState = { ...prev }
      delete newState[platform]
      return newState
    })
    setEditingSecrets((prev) => {
      const newState = { ...prev }
      delete newState[platform]
      return newState
    })
  }

  const handleSaveSecret = async (platform: "github" | "gitlab" | "jenkins") => {
    const secret = editingSecrets[platform]
    if (!secret || secret.trim().length === 0) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Secret cannot be empty",
      })
      return
    }

    try {
      setLoading(true)
      await updateSecret(platform, secret.trim())
      toast({
        title: "Success",
        description: `${platform} secret updated successfully`,
      })
      handleCancelEditingSecret(platform)
      fetchConfig()
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update secret",
      })
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast({
        title: "Copied",
        description: `${label} copied to clipboard`,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to copy to clipboard",
      })
    }
  }

  const testHealth = async () => {
    try {
      setHealthState("loading")
      const response = await fetch(`${config?.baseUrl || "http://localhost:9090"}/api/webhooks/health`)
      if (!response.ok) throw new Error("Health endpoint responded with error")
      setHealthState("ok")
      toast({
        title: "Webhook endpoint reachable",
        description: "Received 200 OK from /api/webhooks/health",
      })
    } catch (error) {
      setHealthState("error")
      toast({
        variant: "destructive",
        title: "Health check failed",
        description: error instanceof Error ? error.message : "Unable to reach webhook endpoint",
      })
    } finally {
      setTimeout(() => setHealthState("idle"), 2000)
    }
  }

  const toggleSecretVisibility = (platform: string) => {
    setVisibleSecrets((prev) => ({
      ...prev,
      [platform]: !prev[platform],
    }))
  }

  if (loading && !config) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Webhook Configuration</h1>
          <p className="text-muted-foreground">Configure your webhook endpoints and secrets for automatic log collection</p>
        </div>
        <PageSkeleton />
      </div>
    )
  }

  if (!config || !urls) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Webhook Configuration</h1>
          <p className="text-muted-foreground">Failed to load configuration</p>
        </div>
      </div>
    )
  }

  const webhookConfigs = [
    {
      id: "github",
      name: "GitHub",
      icon: Github,
      description: "Receives push / PR events and validates the signature using your secret.",
      docUrl: "https://docs.github.com/en/developers/webhooks-and-events/webhooks/about-webhooks",
      secret: config.githubSecret,
      url: urls.github,
      headers: ["X-Hub-Signature-256", "X-GitHub-Event", "X-GitHub-Delivery"],
    },
    {
      id: "gitlab",
      name: "GitLab",
      icon: Gitlab,
      description: "Processes pipeline/job events from GitLab CI using the shared token header.",
      docUrl: "https://docs.gitlab.com/ee/user/project/integrations/webhook_events.html",
      secret: config.gitlabSecret,
      url: urls.gitlab,
      headers: ["X-Gitlab-Token", "X-Gitlab-Event"],
    },
    {
      id: "jenkins",
      name: "Jenkins",
      icon: Server,
      description: "Accepts custom payloads emitted from Jenkins pipeline notifications.",
      docUrl: "https://www.jenkins.io/doc/book/using/using-webhooks/",
      secret: config.jenkinsSecret,
      url: urls.jenkins,
      headers: ["X-Jenkins-Token (optional)"],
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Webhook Configuration</h1>
          <p className="text-muted-foreground mt-1">
            Configure your webhook endpoints and secrets for automatic log collection
          </p>
        </div>
        <Button
          onClick={() => router.push("/dashboard/webhooks/events")}
          variant="outline"
          className="bg-muted/40 border-border text-foreground"
        >
          <List className="h-4 w-4 mr-2" />
          View Events
        </Button>
      </div>

      {/* Base URL Configuration */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground">Base URL Configuration</CardTitle>
          <CardDescription className="text-muted-foreground">
            Set your ngrok or public URL. The endpoint path is fixed.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Label htmlFor="base-url" className="text-foreground">
                Base URL (Ngrok/Public URL)
              </Label>
              <Input
                id="base-url"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                placeholder="https://abc123.ngrok-free.app"
                className="font-mono bg-muted/40 border-border text-foreground"
              />
            </div>
            <div className="flex items-end">
              <Button 
                onClick={handleUpdateBaseUrl} 
                disabled={
                  loading || 
                  !baseUrl.trim() || 
                  !baseUrl.startsWith("http://") && !baseUrl.startsWith("https://")
                } 
                className="bg-primary text-primary-foreground"
              >
                Update
              </Button>
            </div>
          </div>
          <div className="text-sm text-muted-foreground bg-muted/40 p-3 rounded-lg border border-border/50">
            <p>💡 Tip: When using ngrok, your URL changes on restart. Update it here!</p>
          </div>
        </CardContent>
      </Card>

      {/* Webhook Configurations */}
      {webhookConfigs.map((webhook, index) => {
        const Icon = webhook.icon
        const isVisible = visibleSecrets[webhook.id]

        return (
          <Card key={webhook.id} className="border border-border bg-card shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-foreground flex items-center gap-2">
                    <Icon className="h-5 w-5" />
                    {webhook.name}
                  </CardTitle>
                  <CardDescription className="text-muted-foreground">
                    {webhook.description}
                  </CardDescription>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => window.open(webhook.docUrl, "_blank")}
                  className="bg-muted/40 border-border text-foreground"
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Docs
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Webhook URL */}
              <div>
                <Label className="text-foreground">Webhook URL</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={baseUrl}
                    readOnly
                    className="font-mono flex-1 bg-muted/40 border-border text-foreground"
                  />
                  <div className="font-mono flex items-center px-3 bg-muted/60 border border-border rounded-md text-foreground">
                    /api/webhooks/{webhook.id}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => copyToClipboard(webhook.url, "Webhook URL")}
                    className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Secret Key */}
              <div>
                <Label className="text-foreground">
                  Secret Key
                  {webhook.id === "github" && " (X-Hub-Signature-256)"}
                  {webhook.id === "gitlab" && " (X-Gitlab-Token)"}
                  {webhook.id === "jenkins" && " (X-Jenkins-Token - Optional)"}
                </Label>
                <div className="flex gap-2 mt-1">
                  <div className="relative flex-1">
                    <Input
                      value={isEditingSecret[webhook.id] ? editingSecrets[webhook.id] || "" : webhook.secret}
                      readOnly={!isEditingSecret[webhook.id]}
                      onChange={(e) => {
                        if (isEditingSecret[webhook.id]) {
                          setEditingSecrets((prev) => ({ ...prev, [webhook.id]: e.target.value }))
                        }
                      }}
                      type={isVisible ? "text" : "password"}
                      className="font-mono bg-muted/40 border-border text-foreground pr-10"
                      placeholder={isEditingSecret[webhook.id] ? "Enter secret key..." : ""}
                    />
                    {!isEditingSecret[webhook.id] && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => toggleSecretVisibility(webhook.id)}
                        className="absolute right-0 top-0 h-full px-3 text-muted-foreground hover:bg-transparent"
                      >
                        {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                  {isEditingSecret[webhook.id] ? (
                    <>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleSaveSecret(webhook.id as "github" | "gitlab" | "jenkins")}
                        disabled={
                          loading || 
                          !editingSecrets[webhook.id] || 
                          !editingSecrets[webhook.id].trim()
                        }
                        className="bg-green-600 hover:bg-green-700 text-white border-green-600"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleCancelEditingSecret(webhook.id)}
                        disabled={loading}
                        className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => copyToClipboard(webhook.secret, "Secret")}
                        className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleStartEditingSecret(webhook.id, webhook.secret)}
                        disabled={loading}
                        className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
                        title="Edit secret"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </Button>
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => handleRegenerateSecret(webhook.id as "github" | "gitlab" | "jenkins")}
                        disabled={loading}
                        className="bg-muted/40 border-border text-foreground hover:bg-muted/60"
                        title="Regenerate secret"
                      >
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {config.updatedAt && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Last updated: {new Date(config.updatedAt).toLocaleString()}
                  </p>
                )}
              </div>

              {/* Required Headers */}
              <div className="bg-muted/40 p-3 rounded-lg border border-border/50">
                <p className="text-sm font-medium mb-2 text-foreground">Required Headers:</p>
                <div className="flex flex-wrap gap-2">
                  {webhook.headers.map((header) => (
                    <Badge key={header} variant="outline" className="text-xs">
                      {header}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}

      {/* Health Check */}
      <Card className="border border-border bg-card shadow-sm">
        <CardHeader>
          <CardTitle className="text-foreground">Health Check</CardTitle>
          <CardDescription className="text-muted-foreground">
            Test if your webhook endpoint is reachable
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="outline"
            onClick={testHealth}
            disabled={healthState === "loading"}
            className="bg-muted/40 border-border text-foreground"
          >
            <Activity className="mr-2 h-4 w-4" />
            {healthState === "loading"
              ? "Checking..."
              : healthState === "ok"
                ? "Endpoint Reachable ✓"
                : healthState === "error"
                  ? "Endpoint Unreachable ✗"
                  : "Ping Health Endpoint"}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

export default function WebhooksPage() {
  return (
    <RouteGuard requireWebhooks>
      <WebhooksPageContent />
    </RouteGuard>
  )
}
