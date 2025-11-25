"use client"

import { useState, useEffect } from "react"
import { Mail, AlertCircle, Clock, RefreshCw, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"

interface InlineVerificationProps {
  email: string
  onVerified: (code: string) => void
  onCancel: () => void
  title?: string
  description?: string
}

export function InlineVerification({
  email,
  onVerified,
  onCancel,
  title = "Email Verification Required",
  description,
}: InlineVerificationProps) {
  const [code, setCode] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [timeRemaining, setTimeRemaining] = useState(600) // 10 minutes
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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const handleVerify = async (value: string) => {
    if (value.length !== 6) return

    setIsLoading(true)
    setError(null)

    try {
      // Call the onVerified callback with the code
      await onVerified(value)
    } catch (error: any) {
      setError(error.message || "Verification failed")
      setIsLoading(false)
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
        body: JSON.stringify({ email }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to resend code")
      }

      setTimeRemaining(600)
      setCanResend(false)
      setCode("")

      toast({
        title: "Code Sent",
        description: "A new verification code has been sent to your email.",
      })
    } catch (error: any) {
      setError(error.message)
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      })
    } finally {
      setIsResending(false)
    }
  }

  return (
    <div className="space-y-4 p-4 border rounded-lg bg-muted/30">
      <div>
        <h3 className="font-semibold text-sm mb-1">{title}</h3>
        <p className="text-sm text-muted-foreground">
          {description || `Enter the 6-digit code sent to ${email}`}
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 p-2 bg-destructive/10 border border-destructive/30 rounded text-sm text-destructive">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-2">
        <Label className="text-xs">Verification Code</Label>
        <div className="flex justify-center">
          <InputOTP
            maxLength={6}
            value={code}
            onChange={(value) => {
              setCode(value)
              setError(null)
              if (value.length === 6 && !isLoading && timeRemaining > 0) {
                handleVerify(value)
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

        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span className="text-sm text-muted-foreground">Verifying...</span>
          </div>
        )}

        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {timeRemaining > 0 ? (
              <>
                Expires in: <span className="font-semibold">{formatTime(timeRemaining)}</span>
              </>
            ) : (
              <span className="text-destructive">Code expired</span>
            )}
          </span>
          <button
            type="button"
            onClick={handleResend}
            disabled={isResending || !canResend}
            className="text-primary hover:opacity-80 text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
          >
            {isResending ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3" />
                Resend
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1"
        >
          Cancel
        </Button>
      </div>
    </div>
  )
}

