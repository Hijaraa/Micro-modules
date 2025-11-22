"use client"

import type React from "react"

import { useState } from "react"
import { Lock, Mail, User, AlertCircle, Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"

interface PasswordStrength {
  hasUppercase: boolean
  hasLowercase: boolean
  hasNumber: boolean
  isLongEnough: boolean
}

export function RegisterForm() {
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [fullName, setFullName] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const { toast } = useToast()

  const getPasswordStrength = (pwd: string): PasswordStrength => {
    return {
      hasUppercase: /[A-Z]/.test(pwd),
      hasLowercase: /[a-z]/.test(pwd),
      hasNumber: /\d/.test(pwd),
      isLongEnough: pwd.length >= 8,
    }
  }

  const passwordStrength = getPasswordStrength(password)
  const passwordIsValid = Object.values(passwordStrength).every(Boolean)
  const allFieldsFilled = username && email && fullName && password && confirmPassword

  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!username.trim()) {
      newErrors.username = "Username is required"
    } else if (username.length < 3) {
      newErrors.username = "Username must be at least 3 characters"
    }

    if (!email.trim()) {
      newErrors.email = "Email is required"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = "Please enter a valid email"
    }

    if (!fullName.trim()) {
      newErrors.fullName = "Full name is required"
    }

    if (!passwordIsValid) {
      newErrors.password = "Password must meet all requirements"
    }

    if (password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match"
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
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          email,
          fullName,
          password,
        }),
      })

      if (!response.ok) {
        throw new Error("Registration failed")
      }

      const data = await response.json()
      localStorage.setItem("token", data.token)

      toast({
        title: "Success",
        description: "Account created successfully!",
      })

      window.location.href = "/dashboard/logs"
    } catch (error) {
      setErrors({ general: error instanceof Error ? error.message : "Registration failed" })
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create account",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card className="border-blue-900/30 bg-slate-900/50 backdrop-blur">
      <CardHeader>
        <CardTitle className="text-white">Create Account</CardTitle>
        <CardDescription className="text-blue-200/60">Set up your SafeOps LogMiner account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.general && (
            <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
              <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
              <p className="text-sm text-red-300">{errors.general}</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="full-name" className="text-slate-200">
              Full Name
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
              <Input
                id="full-name"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isLoading}
                className="pl-10 bg-slate-800/50 border-blue-900/30 text-white placeholder:text-slate-500"
              />
            </div>
            {errors.fullName && <p className="text-xs text-red-400">{errors.fullName}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="username-register" className="text-slate-200">
              Username
            </Label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
              <Input
                id="username-register"
                type="text"
                placeholder="johndoe"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                className="pl-10 bg-slate-800/50 border-blue-900/30 text-white placeholder:text-slate-500"
              />
            </div>
            {errors.username && <p className="text-xs text-red-400">{errors.username}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email-register" className="text-slate-200">
              Email
            </Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
              <Input
                id="email-register"
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="pl-10 bg-slate-800/50 border-blue-900/30 text-white placeholder:text-slate-500"
              />
            </div>
            {errors.email && <p className="text-xs text-red-400">{errors.email}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password-register" className="text-slate-200">
              Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
              <Input
                id="password-register"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="pl-10 bg-slate-800/50 border-blue-900/30 text-white placeholder:text-slate-500"
              />
            </div>

            {password && (
              <div className="space-y-2 mt-2">
                <p className="text-xs text-slate-400">Password strength:</p>
                <div className="space-y-1">
                  <StrengthItem met={passwordStrength.isLongEnough} label="At least 8 characters" />
                  <StrengthItem met={passwordStrength.hasUppercase} label="Uppercase letter (A-Z)" />
                  <StrengthItem met={passwordStrength.hasLowercase} label="Lowercase letter (a-z)" />
                  <StrengthItem met={passwordStrength.hasNumber} label="Number (0-9)" />
                </div>
              </div>
            )}
            {errors.password && <p className="text-xs text-red-400">{errors.password}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password" className="text-slate-200">
              Confirm Password
            </Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400/50" />
              <Input
                id="confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                className="pl-10 bg-slate-800/50 border-blue-900/30 text-white placeholder:text-slate-500"
              />
            </div>
            {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword}</p>}
          </div>

          <Button
            type="submit"
            disabled={isLoading || !allFieldsFilled}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-all duration-200 disabled:opacity-50"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating Account...
              </span>
            ) : (
              "Create Account"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

function StrengthItem({ met, label }: { met: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      {met ? (
        <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
      ) : (
        <X className="w-4 h-4 text-red-400/50 flex-shrink-0" />
      )}
      <span className={`text-xs ${met ? "text-emerald-400" : "text-slate-400"}`}>{label}</span>
    </div>
  )
}
