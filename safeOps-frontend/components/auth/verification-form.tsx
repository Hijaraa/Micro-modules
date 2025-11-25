"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Mail, AlertCircle, Clock, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"

interface VerificationFormProps {
  email: string
  onVerified?: (verificationCode?: string) => void
  onCancel?: () => void
  codeType?: "registration" | "login"
  isOldAccount?: boolean
}

export function VerificationForm({
  email,
  onVerified,
  onCancel,
  codeType = "registration",
  isOldAccount = false,
}: VerificationFormProps) {
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(600) // 10 minutes in seconds
  const [canResend, setCanResend] = useState(false)
  const { toast } = useToast()

  // Countdown timer
  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            setCanResend(true)
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => clearInterval(timer)
    } else {
      setCanResend(true)
    }
  }, [timeRemaining])

  // Format time as MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) {
      e.preventDefault()
    }
    
    // Use the current code value
    const currentCode = code
    if (currentCode.length !== 6) {
      setError("Please enter the complete 6-digit code")
      setIsLoading(false)
      return
    }

    // Set loading immediately to show spinner
    setIsLoading(true)
    setError(null)

    try {
      // For login 2FA, pass the code to parent component to handle login
      if (codeType === "login" && onVerified) {
        // Pass the code to parent - it will handle the login with the code
        await onVerified(currentCode)
        return
      }
      
      // For registration or email verification, use verify-email endpoint
      const response = await fetch("/api/auth/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: currentCode }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Verification failed")
      }

      toast({
        title: "Success",
        description: codeType === "registration" ? "Email verified successfully!" : "Code verified successfully!",
      })

      // Redirect immediately after successful verification
      if (onVerified) {
        await onVerified()
      } else {
        // Default redirect
        if (codeType === "registration") {
          window.location.href = "/auth?tab=login"
        } else {
          window.location.href = "/dashboard/logs"
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Verification failed"
      setError(errorMessage)
      setIsLoading(false) // Reset loading on error
      toast({
        variant: "destructive",
        title: "Verification Failed",
        description: errorMessage,
      })
    }
  }

  const handleResend = async () => {
    if (!canResend) {
      toast({
        variant: "destructive",
        title: "Please wait",
        description: `You can request a new code in ${formatTime(timeRemaining)}`,
      })
      return
    }

    setIsResending(true)
    setError(null)

    try {
      const response = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, type: codeType }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to resend code")
      }

      // Reset timer to 10 minutes
      setTimeRemaining(600)
      setCanResend(false)
      setCode("")

      toast({
        title: "Code Sent",
        description: "A new verification code has been sent to your email.",
      })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to resend code"
      setError(errorMessage)
      toast({
        variant: "destructive",
        title: "Error",
        description: errorMessage,
      })
    } finally {
      setIsResending(false)
    }
  }

  return (
    <Card className="w-full max-w-md mx-auto border-border bg-background shadow-lg">
      <CardHeader className="space-y-1 text-center pb-6">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/10 border-2 border-primary/20">
          <Mail className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-3xl font-bold text-foreground bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
          Verify Your Email
        </CardTitle>
        <CardDescription className="text-muted-foreground text-base mt-2">
          {isOldAccount
            ? "Your account needs email verification. Please enter the code sent to your email."
            : "We've sent a 6-digit verification code to"}
          {!isOldAccount && (
            <span className="font-semibold text-foreground block mt-1"> {email}</span>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
              <AlertCircle className="w-4 h-4 text-destructive flex-shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <label className="text-sm font-semibold text-foreground text-center block">
              Enter Verification Code
            </label>
            <div className="flex justify-center">
              <InputOTP
                maxLength={6}
                value={code}
                onChange={async (value) => {
                  setCode(value)
                  setError(null) // Clear error when typing
                  
                  // Auto-verify immediately when 6 digits are entered
                  if (value.length === 6 && !isLoading && timeRemaining > 0) {
                    // Set loading state immediately
                    setIsLoading(true)
                    setError(null)
                    
                    // Use the value directly, not the state (which might not be updated yet)
                    const codeToVerify = value
                    
                    try {
                      // For login 2FA, pass the code to parent component to handle login
                      if (codeType === "login" && onVerified) {
                        await onVerified(codeToVerify)
                        return
                      }
                      
                      // For registration or email verification, use verify-email endpoint
                      const response = await fetch("/api/auth/verify-email", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email, code: codeToVerify }),
                      })

                      const data = await response.json()

                      if (!response.ok) {
                        throw new Error(data.error || "Verification failed")
                      }

                      toast({
                        title: "Success",
                        description: codeType === "registration" ? "Email verified successfully!" : "Code verified successfully!",
                      })

                      // Redirect immediately after successful verification
                      if (onVerified) {
                        await onVerified()
                      } else {
                        // Default redirect
                        if (codeType === "registration") {
                          window.location.href = "/auth?tab=login"
                        } else {
                          window.location.href = "/dashboard/logs"
                        }
                      }
                    } catch (error) {
                      const errorMessage = error instanceof Error ? error.message : "Verification failed"
                      setError(errorMessage)
                      setIsLoading(false) // Reset loading on error
                      toast({
                        variant: "destructive",
                        title: "Verification Failed",
                        description: errorMessage,
                      })
                    }
                  }
                }}
                disabled={isLoading || timeRemaining === 0}
                className="gap-1.5"
              >
                <InputOTPGroup className="gap-1.5">
                  <InputOTPSlot index={0} className="h-10 w-10 text-base font-semibold border" />
                  <InputOTPSlot index={1} className="h-10 w-10 text-base font-semibold border" />
                  <InputOTPSlot index={2} className="h-10 w-10 text-base font-semibold border" />
                  <InputOTPSlot index={3} className="h-10 w-10 text-base font-semibold border" />
                  <InputOTPSlot index={4} className="h-10 w-10 text-base font-semibold border" />
                  <InputOTPSlot index={5} className="h-10 w-10 text-base font-semibold border" />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <p className="text-xs text-muted-foreground text-center">
              {timeRemaining > 0 ? (
                <>
                  Code expires in:{" "}
                  <span className="font-semibold text-foreground inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatTime(timeRemaining)}
                  </span>
                </>
              ) : (
                <span className="text-destructive font-semibold inline-flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  Code expired. Please request a new one.
                </span>
              )}
            </p>
            
            {/* Auto-verification spinner - shows when verifying */}
            {isLoading && (
              <div className="flex flex-col items-center justify-center gap-3 py-4">
                <div className="w-10 h-10 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
                <p className="text-sm font-semibold text-primary">Verifying code...</p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {/* Verify button removed - auto-validation on 6 digits */}

            <div className="flex items-center justify-center gap-2 text-sm">
              <span className="text-muted-foreground">Didn't receive the code?</span>
              <button
                type="button"
                onClick={handleResend}
                disabled={isResending || !canResend}
                className="text-primary hover:opacity-80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium inline-flex items-center gap-1"
              >
                {isResending ? (
                  <>
                    <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3 h-3" />
                    Resend Code
                  </>
                )}
              </button>
            </div>
          </div>

          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              onClick={onCancel}
              disabled={isLoading}
              className="w-full text-muted-foreground hover:text-foreground"
            >
              Cancel
            </Button>
          )}
        </form>

        <div className="pt-4 border-t border-border">
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Mail className="w-3 h-3" />
            <p className="text-center">
              Make sure to check your spam folder if you don't see the email.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

