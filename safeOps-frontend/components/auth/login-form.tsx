"use client"

import type React from "react"

import { useState } from "react"
import { Lock, Mail, Eye, EyeOff, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { VerificationForm } from "@/components/auth/verification-form"

export function LoginForm() {
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<{ username?: string; password?: string; general?: string }>({})
  const [showVerification, setShowVerification] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState("")
  const [isOldAccount, setIsOldAccount] = useState(false)
  const { toast } = useToast()

  const validateForm = () => {
    const newErrors: typeof errors = {}

    if (!username.trim()) {
      newErrors.username = "Username is required"
    } else if (username.length < 3) {
      newErrors.username = "Username must be at least 3 characters"
    }

    if (!password) {
      newErrors.password = "Password is required"
    }

    return newErrors
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const newErrors = validateForm()
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    setErrors({})
    setIsLoading(true)

    try {
      // Mock API call
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, rememberMe }),
      })

      const data = await response.json()

      // Check if 2FA is required (email verified but 2FA needed)
      if (response.ok && data.requiresTwoFactor) {
        // 2FA required - show verification form
        setVerificationEmail(data.email || "")
        setIsOldAccount(false)
        setShowVerification(true)
        toast({
          title: "Two-Factor Authentication",
          description: data.message || "Please enter the verification code sent to your email.",
        })
        return
      }

      // Check if email verification is required
      if (!response.ok && data.requiresVerification) {
        // Email not verified - show verification form
        setVerificationEmail(data.email || "")
        setIsOldAccount(data.isOldAccount || false)
        setShowVerification(true)
        toast({
          title: "Email Verification Required",
          description: data.message || "Please verify your email to continue.",
        })
        return
      }

      if (!response.ok) {
        // Check for specific error messages
        const errorMsg = data.error || data.message || "Invalid credentials"
        throw new Error(errorMsg)
      }

      // Check if we have a token
      if (!data.token) {
        console.error("Login response missing token:", data)
        throw new Error("Login successful but no token received. Please try again.")
      }

      // Store token and username
      localStorage.setItem("token", data.token)
      if (data.user?.username) {
        localStorage.setItem("username", data.user.username)
      } else if (data.username) {
        localStorage.setItem("username", data.username)
      }
      if (rememberMe) {
        localStorage.setItem("rememberMe", "true")
      }

      console.log("Login successful, token stored, redirecting...")

      toast({
        title: "Success",
        description: "Successfully logged in!",
      })

      // Small delay to show toast, then redirect
      setTimeout(() => {
        window.location.href = "/dashboard/logs"
      }, 500)
    } catch (error) {
      setErrors({ general: error instanceof Error ? error.message : "Login failed" })
      toast({
        variant: "destructive",
        title: "Error",
        description: "Invalid username or password",
      })
    } finally {
      setIsLoading(false)
    }
  }

  // Show verification form if email verification or 2FA is required
  if (showVerification) {
    return (
      <div className="space-y-6">
        <VerificationForm
          email={verificationEmail}
          codeType="login"
          isOldAccount={isOldAccount}
          onVerified={async (verificationCode?: string) => {
            // After verification, try to login again automatically with the code
            if (!verificationCode) {
              toast({
                variant: "destructive",
                title: "Error",
                description: "Verification code is required.",
              })
              return
            }

            try {
              setIsLoading(true)
              const loginResponse = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ 
                  username, 
                  password, 
                  rememberMe,
                  verificationCode: verificationCode
                }),
              })

              const loginData = await loginResponse.json()

              if (loginResponse.ok && loginData.token) {
                // Success! Store token and username
                localStorage.setItem("token", loginData.token)
                if (loginData.user?.username) {
                  localStorage.setItem("username", loginData.user.username)
                } else if (loginData.username) {
                  localStorage.setItem("username", loginData.username)
                }
                if (rememberMe) {
                  localStorage.setItem("rememberMe", "true")
                }
                toast({
                  title: "Success",
                  description: "Successfully logged in!",
                })
                // Redirect immediately
                window.location.href = "/dashboard/logs"
                return
              } 
              
              // Check if still needs 2FA (invalid code)
              if (loginData.requiresTwoFactor || loginData.requiresVerification) {
                setVerificationEmail(loginData.email || verificationEmail)
                toast({
                  variant: "destructive",
                  title: "Verification Failed",
                  description: loginData.message || loginData.error || "Invalid verification code. Please try again.",
                })
                setIsLoading(false)
                return
              }
              
              // Other errors
              throw new Error(loginData.error || loginData.message || "Login failed")
            } catch (error) {
              setIsLoading(false)
              toast({
                variant: "destructive",
                title: "Login Failed",
                description: error instanceof Error ? error.message : "Please try logging in again.",
              })
            }
          }}
          onCancel={() => {
            setShowVerification(false)
            setVerificationEmail("")
            setIsOldAccount(false)
          }}
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Welcome Back</h2>
        <p className="text-muted-foreground text-sm mt-1">Enter your credentials to access your account</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errors.general && (
          <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
            <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
            <p className="text-sm text-destructive">{errors.general}</p>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="username" className="text-foreground">
            Username
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="username"
              type="text"
              placeholder="Enter your username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              className="pl-10 bg-background border-border text-foreground placeholder:text-muted-foreground"
            />
          </div>
          {errors.username && <p className="text-xs text-destructive">{errors.username}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-foreground">
            Password
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className="pl-10 pr-10 bg-background border-border text-foreground placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              disabled={isLoading}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors disabled:opacity-50"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
        </div>

        <div className="flex items-center gap-2">
          <input
            id="remember"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            disabled={isLoading}
            className="w-4 h-4 rounded border-border bg-background accent-primary cursor-pointer disabled:opacity-50"
          />
          <Label htmlFor="remember" className="text-sm text-foreground cursor-pointer">
            Remember me
          </Label>
        </div>

        <Button
          type="submit"
          disabled={
            isLoading || 
            !username.trim() || 
            !password.trim() || 
            username.length < 3
          }
          className="w-full bg-primary text-primary-foreground hover:opacity-90 font-medium transition-all duration-200 disabled:opacity-50"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              Logging in...
            </span>
          ) : (
            "Login"
          )}
        </Button>

        <button
          type="button"
          disabled={isLoading}
          className="w-full text-sm text-primary hover:opacity-80 transition-colors disabled:opacity-50 py-2"
        >
          Forgot password?
        </button>
      </form>
    </div>
  )
}
