"use client"

import { useEffect, useState } from "react"
import { Eye, EyeOff, Info, RefreshCw, Copy } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useToast } from "@/hooks/use-toast"

type Provider = {
  id: "github" | "gitlab" | "jenkins"
  name: string
  description: string
  header: string
  docsHint: string
}

type SecretState = {
  value: string
  createdAt: string
}

const PROVIDERS: Provider[] = [
  {
    id: "github",
    name: "GitHub",
    description: "Used to validate the signature (X-Hub-Signature-256) sent with every webhook event.",
    header: "X-Hub-Signature-256",
    docsHint: "Paste this value into the GitHub webhook “Secret” field.",
  },
  {
    id: "gitlab",
    name: "GitLab",
    description: "GitLab includes this token in the X-Gitlab-Token header for validation.",
    header: "X-Gitlab-Token",
    docsHint: "Set this token in GitLab’s webhook secret/token input.",
  },
  {
    id: "jenkins",
    name: "Jenkins",
    description: "Optional shared key if you secure Jenkins notifications via a custom header.",
    header: "X-Jenkins-Token",
    docsHint: "Store this token inside Jenkins credentials and send it as a custom header.",
  },
]

const STORAGE_KEY = "safeops:webhook-secrets"

const generateSecret = (length = 48) => {
  if (typeof crypto === "undefined") {
    return Math.random().toString(36).slice(2)
  }
  const bytes = new Uint8Array(length)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("")
}

export function WebhookSecrets() {
  const { toast } = useToast()
  const [hydrated, setHydrated] = useState(false)
  const [secrets, setSecrets] = useState<Record<string, SecretState>>({})
  const [visibleSecrets, setVisibleSecrets] = useState<Record<string, boolean>>({})

  useEffect(() => {
    if (typeof window === "undefined") return
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        setSecrets(JSON.parse(stored))
      } catch (error) {
        console.warn("Failed to parse saved secrets", error)
      }
    }
    setHydrated(true)
  }, [])

  useEffect(() => {
    if (!hydrated) return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(secrets))
  }, [hydrated, secrets])

  const handleGenerate = (providerId: string) => {
    const newSecret = generateSecret()
    setSecrets((prev) => ({
      ...prev,
      [providerId]: {
        value: newSecret,
        createdAt: new Date().toISOString(),
      },
    }))
    toast({
      title: "Secret generated",
      description: "Copy the value and paste it into your provider's webhook configuration.",
    })
  }

  const handleCopy = async (providerId: string) => {
    const secret = secrets[providerId]
    if (!secret?.value) return
    await navigator.clipboard.writeText(secret.value)
    toast({
      title: "Copied",
      description: "Secret copied to clipboard",
    })
  }

  const toggleVisibility = (providerId: string) => {
    setVisibleSecrets((prev) => ({
      ...prev,
      [providerId]: !prev[providerId],
    }))
  }

  if (!hydrated) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Webhook Secrets</CardTitle>
          <CardDescription>Loading saved secrets…</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-24 rounded-xl bg-muted animate-pulse" />
        </CardContent>
      </Card>
    )
  }

  return (
    <TooltipProvider>
      <div className="grid gap-6 md:grid-cols-2">
        {PROVIDERS.map((provider) => {
          const secret = secrets[provider.id]
          const isVisible = visibleSecrets[provider.id]

          return (
            <Card key={provider.id} className="border-border/80 bg-card/80">
              <CardHeader className="space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{provider.name} Secret</CardTitle>
                    <CardDescription>{provider.description}</CardDescription>
                  </div>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Badge variant="outline" className="flex items-center gap-1 text-xs">
                        <Info className="h-3 w-3" />
                        Hint
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs text-sm">
                      {provider.docsHint}
                    </TooltipContent>
                  </Tooltip>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {secret ? (
                  <>
                    <div className="rounded-xl border border-dashed border-border/70 bg-background/60 p-4">
                      <p className="text-xs uppercase text-muted-foreground tracking-wide mb-2">
                        {provider.header}
                      </p>
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-sm text-foreground break-all">
                          {isVisible ? secret.value : "••••••••••••••••••••••••••••••"}
                        </code>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => toggleVisibility(provider.id)}
                          className="text-muted-foreground"
                        >
                          {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Generated {new Date(secret.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <Button variant="outline" onClick={() => handleCopy(provider.id)} className="flex-1">
                        <Copy className="mr-2 h-4 w-4" />
                        Copy
                      </Button>
                      <Button
                        variant="secondary"
                        onClick={() => handleGenerate(provider.id)}
                        className="flex-1"
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Regenerate
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      No secret generated yet. Click below to create a random value you can reuse on the provider side.
                    </p>
                    <Button onClick={() => handleGenerate(provider.id)}>Generate secret</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </TooltipProvider>
  )
}


