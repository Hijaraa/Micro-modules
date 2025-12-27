"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { Shield, Loader2, CheckCircle2, Copy, Download, Eye, EyeOff, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

type SetupStep = "welcome" | "create" | "token" | "complete"

export default function SetupPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [needsSetup, setNeedsSetup] = useState<boolean | null>(null)
  const [currentStep, setCurrentStep] = useState<SetupStep>("welcome")
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [adminToken, setAdminToken] = useState<string>("")
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    fullName: "",
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [passwordStrength, setPasswordStrength] = useState(0)

  useEffect(() => {
    // Only check setup on mount if we're on welcome screen
    // Don't check if user is already in the middle of setup (create/token/complete steps)
    if (currentStep === "welcome") {
      checkSetup()
    }
  }, [currentStep])

  // No auto-redirect needed - user clicks button to go to dashboard

  useEffect(() => {
    if (formData.password) {
      calculatePasswordStrength(formData.password)
    } else {
      setPasswordStrength(0)
    }
  }, [formData.password])

  const checkSetup = async () => {
    try {
      const response = await fetch("/api/setup/check", {
        cache: "no-store",
        headers: {
          "Cache-Control": "no-cache",
        },
      })
      
      const data = await response.json()
      console.log("Setup check response:", data) // Debug log
      
      // If setup is complete (403 or needsSetup=false), and we're on welcome screen, redirect
      if (response.status === 403 || data.needsSetup === false) {
        setNeedsSetup(false)
        // Only redirect if we're on welcome screen (not in middle of setup)
        if (currentStep === "welcome") {
          router.push("/auth")
        }
        return
      }

      // If rate limited
      if (response.status === 429) {
        toast({
          title: "Access Restricted",
          description: "Too many setup attempts. Please try again later.",
          variant: "destructive",
        })
        setNeedsSetup(false)
        if (currentStep === "welcome") {
          setTimeout(() => router.push("/auth"), 3000)
        }
        return
      }

      if (!response.ok) {
        // For other errors, assume setup is needed
        console.error("Setup check failed, assuming setup needed:", response.status)
        setNeedsSetup(true)
        return
      }
      
      setNeedsSetup(data.needsSetup === true)
    } catch (error) {
      console.error("Setup check error:", error)
      // On error, if we're past welcome screen, don't change state (let user continue)
      if (currentStep === "welcome") {
        setNeedsSetup(true)
      }
    }
  }

  const calculatePasswordStrength = (password: string) => {
    let strength = 0
    if (password.length >= 8) strength++
    if (/[a-z]/.test(password)) strength++
    if (/[A-Z]/.test(password)) strength++
    if (/[0-9]/.test(password)) strength++
    if (/[^a-zA-Z0-9]/.test(password)) strength++
    setPasswordStrength(strength)
  }

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!formData.username.trim()) {
      newErrors.username = "Username is required"
    } else if (formData.username.length < 3) {
      newErrors.username = "Username must be at least 3 characters"
    } else if (formData.username.length > 30) {
      newErrors.username = "Username must be less than 30 characters"
    }

    if (!formData.email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Invalid email format"
    }

    if (!formData.password) {
      newErrors.password = "Password is required"
    } else if (formData.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters"
    } else if (passwordStrength < 3) {
      newErrors.password = "Password is too weak"
    }

    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch("/api/setup/create-admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        // Handle rate limiting and security errors
        if (response.status === 429) {
          throw new Error(data.error || "Too many setup attempts. Please wait before trying again.")
        }
        if (response.status === 403) {
          throw new Error(data.error || "Setup is no longer available or access denied.")
        }
        if (data.message) {
          throw new Error(data.message)
        }
        throw new Error(data.error || "Failed to create admin account")
      }

      // Store token
      if (data.token) {
        setAdminToken(data.token)
        localStorage.setItem("token", data.token)
        console.log("✅ Setup page - Admin token stored:", data.token.substring(0, 30) + "...")
        console.log("✅ Setup page - Token length:", data.token.length)
        console.log("✅ Setup page - Token verified in localStorage:", localStorage.getItem("token") ? "YES" : "NO")
        setCurrentStep("token")
        
        // Show success toast
        toast({
          title: "Success!",
          description: "Admin account created successfully. Your token is ready.",
        })
      } else {
        console.error("❌ Setup page - No token in response:", data)
        toast({
          title: "Warning",
          description: "Admin created but no token received. Please sign in manually.",
          variant: "default",
        })
        setCurrentStep("complete")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create admin account",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyToken = () => {
    navigator.clipboard.writeText(adminToken)
    toast({
      title: "Copied!",
      description: "Admin token copied to clipboard",
    })
  }

  const handleDownloadToken = () => {
    const blob = new Blob([adminToken], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "safeops-admin-token.txt"
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    toast({
      title: "Downloaded!",
      description: "Admin token saved to file",
    })
  }

  const handleContinueToDashboard = () => {
    // Verify token is stored
    const token = localStorage.getItem("token")
    console.log("🚀 Setup page - Continue to Dashboard clicked")
    console.log("🚀 Setup page - Token check:", token ? `Token exists (${token.length} chars)` : "NO TOKEN")
    
    if (!token || token.trim().length === 0) {
      console.error("❌ Setup page - Token not found in localStorage!")
      toast({
        title: "Error",
        description: "Token not found. Please sign in manually.",
        variant: "destructive",
      })
      router.push("/auth")
      return
    }
    
    console.log("✅ Setup page - Token verified, redirecting to dashboard...")
    console.log("✅ Setup page - Token preview:", token.substring(0, 30) + "...")
    
    // Use window.location.href for a hard redirect to ensure it works
    // This bypasses any client-side routing issues and forces a full page reload
    // The dashboard layout will check token first and skip setup check
    window.location.href = "/dashboard"
  }

  if (needsSetup === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  // Only redirect if setup is complete AND we're on welcome screen
  // Don't redirect if user is already in the middle of setup process
  if (!needsSetup && currentStep === "welcome") {
    // Setup already complete, redirect to auth
    router.push("/auth")
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    )
  }

  // If setup is needed but we're past welcome, allow user to continue
  // This handles the case where setup check happens during the process

  // Welcome Screen
  if (currentStep === "welcome") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center space-y-4">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-primary/10 p-6">
                <Shield className="w-12 h-12 text-primary" />
              </div>
            </div>
            <CardTitle className="text-4xl">🛡️ SafeOps LogMiner</CardTitle>
            <CardDescription className="text-lg">
              Welcome to SafeOps!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center space-y-4">
              <p className="text-muted-foreground text-lg">
                Let's create your administrator account
              </p>
              <div className="h-px bg-border w-full" />
              <p className="text-sm text-muted-foreground">
                This is your first time using SafeOps LogMiner.
                <br />
                Let's set up your admin account to get started.
              </p>
              <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
                <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <AlertDescription className="text-amber-800 dark:text-amber-200">
                  <strong>Important:</strong> The first user will have full admin access to the system. Keep these credentials secure!
                </AlertDescription>
              </Alert>
            </div>
            <Button
              onClick={() => {
                console.log("Continue Setup clicked, moving to create step")
                setCurrentStep("create")
              }}
              className="w-full"
              size="lg"
            >
              Continue Setup
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Account Creation Form
  if (currentStep === "create") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                    1
                  </div>
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-semibold">
                    2
                  </div>
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-semibold">
                    3
                  </div>
                </div>
                <CardTitle>Step 1 of 3: Administrator Account</CardTitle>
              </div>
            </div>
            <CardDescription>
              Create your administrator account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name *</Label>
                <Input
                  id="fullName"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="John Doe"
                  disabled={isLoading}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="admin@company.com"
                  disabled={isLoading}
                />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="username">Username *</Label>
                <Input
                  id="username"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  placeholder="admin"
                  disabled={isLoading}
                />
                <p className="text-xs text-muted-foreground">
                  Must be unique, 3-30 characters
                </p>
                {errors.username && (
                  <p className="text-sm text-destructive">{errors.username}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password *</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="••••••••"
                    disabled={isLoading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                <div className="space-y-1">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((level) => (
                      <div
                        key={level}
                        className={`h-2 flex-1 rounded ${
                          level <= passwordStrength
                            ? "bg-green-500"
                            : "bg-muted"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {passwordStrength === 0 && "Enter a password"}
                    {passwordStrength === 1 && "Very Weak"}
                    {passwordStrength === 2 && "Weak"}
                    {passwordStrength === 3 && "Fair"}
                    {passwordStrength === 4 && "Good"}
                    {passwordStrength === 5 && "Strong"}
                  </p>
                </div>
                <div className="text-xs space-y-1 mt-2">
                  <div className={`flex items-center gap-2 ${formData.password.length >= 8 ? "text-green-600" : "text-muted-foreground"}`}>
                    {formData.password.length >= 8 ? "✓" : "○"} At least 8 characters
                  </div>
                  <div className={`flex items-center gap-2 ${/[a-z]/.test(formData.password) ? "text-green-600" : "text-muted-foreground"}`}>
                    {/[a-z]/.test(formData.password) ? "✓" : "○"} One lowercase letter
                  </div>
                  <div className={`flex items-center gap-2 ${/[A-Z]/.test(formData.password) ? "text-green-600" : "text-muted-foreground"}`}>
                    {/[A-Z]/.test(formData.password) ? "✓" : "○"} One uppercase letter
                  </div>
                  <div className={`flex items-center gap-2 ${/[0-9]/.test(formData.password) ? "text-green-600" : "text-muted-foreground"}`}>
                    {/[0-9]/.test(formData.password) ? "✓" : "○"} One number
                  </div>
                  <div className={`flex items-center gap-2 ${/[^a-zA-Z0-9]/.test(formData.password) ? "text-green-600" : "text-muted-foreground"}`}>
                    {/[^a-zA-Z0-9]/.test(formData.password) ? "✓" : "○"} One special character (recommended)
                  </div>
                </div>
                {errors.password && (
                  <p className="text-sm text-destructive">{errors.password}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password *</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder="••••••••"
                    disabled={isLoading}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-full px-3"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </Button>
                </div>
                {formData.confirmPassword && formData.password === formData.confirmPassword && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" /> Passwords match
                  </p>
                )}
                {errors.confirmPassword && (
                  <p className="text-sm text-destructive">{errors.confirmPassword}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || passwordStrength < 3 || formData.password !== formData.confirmPassword}
                size="lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Account...
                  </>
                ) : (
                  "Next Step"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Token Display
  if (currentStep === "token") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                    ✓
                  </div>
                  <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-semibold">
                    2
                  </div>
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-semibold">
                    3
                  </div>
                </div>
                <CardTitle>Step 2 of 3: Your Admin Access Token</CardTitle>
              </div>
            </div>
            <CardDescription>
              Your administrator token has been generated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <AlertDescription className="text-amber-800 dark:text-amber-200">
                <strong>IMPORTANT:</strong> Save this token securely! This token gives you full access to the system.
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label>Your Admin Token</Label>
              <div className="relative">
                <div className="p-4 bg-muted rounded-lg font-mono text-sm break-all border-2 border-dashed">
                  {adminToken}
                </div>
                <div className="flex gap-2 mt-2">
                  <Button
                    variant="outline"
                    onClick={handleCopyToken}
                    className="flex-1"
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Token
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleDownloadToken}
                    className="flex-1"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </div>

            <div className="space-y-2 p-4 bg-muted/50 rounded-lg">
              <p className="font-semibold">Token Details:</p>
              <div className="space-y-1 text-sm">
                <p>• Username: {formData.username}</p>
                <p>• Role: <span className="font-semibold text-primary">ADMIN (Full Access)</span></p>
                <p>• Expires: Never</p>
                <p>• Created: {new Date().toLocaleString()}</p>
              </div>
            </div>

            <div className="p-4 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-sm text-green-800 dark:text-green-200 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Token saved to your browser
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold">Next Steps:</p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>Save this token in a secure password manager</li>
                <li>You can generate API tokens later</li>
                <li>Configure your CI/CD webhooks</li>
              </ul>
            </div>

            <Button
              onClick={handleContinueToDashboard}
              className="w-full"
              size="lg"
            >
              Continue to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Setup Complete
  if (currentStep === "complete") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-2xl">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-green-500/10 p-6">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
            </div>
            <CardTitle className="text-3xl">✅ Setup Complete!</CardTitle>
            <CardDescription className="text-lg">
              Welcome to SafeOps LogMiner
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 text-center">
            <p className="text-muted-foreground">
              Your admin account is ready. You will be redirected to the dashboard shortly...
            </p>
            <div className="h-px bg-border w-full" />
            <div className="flex items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Redirecting in 3 seconds...</span>
            </div>
            <Button
              onClick={handleContinueToDashboard}
              className="w-full"
              size="lg"
            >
              Go to Dashboard Now
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return null
}
