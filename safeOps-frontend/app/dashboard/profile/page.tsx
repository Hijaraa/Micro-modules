"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { 
  User, 
  Lock, 
  Shield, 
  History, 
  Loader2, 
  Eye, 
  EyeOff,
  Save,
  CheckCircle2,
  AlertCircle
} from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { InlineVerification } from "@/components/auth/inline-verification"
import { useUserRoles } from "@/hooks/useUserRoles"

interface UserProfile {
  username: string
  email: string
  fullName: string
  roles: string[]
  enabled: boolean
  emailVerified: boolean
  emailVerifiedAt: string | null
  createdAt: string
  lastLoginAt: string | null
  lastLoginIp?: string
  twoFactorEnabled?: boolean
  twoFactorToggleCount?: number
  twoFactorToggleWindowStart?: string
  twoFactorMaxChanges?: number
  twoFactorWindowDays?: number
  usernameChangeCount?: number
  usernameChangeWindowStart?: string
  usernameMaxChanges?: number
  usernameWindowDays?: number
}

interface LoginHistoryEntry {
  timestamp: string
  actionType: string
  description: string
  ipAddress: string
}

export default function ProfilePage() {
  const router = useRouter()
  const { toast } = useToast()
  const { isViewer, canModifySettings } = useUserRoles()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([])
  
  // Profile form
  const [fullName, setFullName] = useState("")
  
  // Username change
  const [newUsername, setNewUsername] = useState("")
  const [isChangingUsername, setIsChangingUsername] = useState(false)
  const [showUsernameVerification, setShowUsernameVerification] = useState(false)
  const [pendingNewUsername, setPendingNewUsername] = useState<string | null>(null)
  const [isUsernameRateLimited, setIsUsernameRateLimited] = useState(false)
  const [nextUsernameAllowedAt, setNextUsernameAllowedAt] = useState<string | null>(null)
  
  // Password form
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPasswords, setShowPasswords] = useState(false)
  
  // 2FA
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false)
  const [isToggling2FA, setIsToggling2FA] = useState(false)
  const [show2FAVerification, setShow2FAVerification] = useState(false)
  const [pending2FAState, setPending2FAState] = useState<boolean | null>(null)
  const [is2FARateLimited, setIs2FARateLimited] = useState(false)
  const [next2FAAllowedAt, setNext2FAAllowedAt] = useState<string | null>(null)
  
  // Password change verification
  const [showPasswordVerification, setShowPasswordVerification] = useState(false)
  const [pendingPasswordData, setPendingPasswordData] = useState<{
    currentPassword: string
    newPassword: string
  } | null>(null)
  
  // Profile update verification
  const [showProfileVerification, setShowProfileVerification] = useState(false)
  const [pendingFullName, setPendingFullName] = useState<string | null>(null)

  useEffect(() => {
    fetchProfile()
    fetchLoginHistory()
  }, [])

  const getAuthToken = () => {
    if (typeof window === "undefined") return null
    return localStorage.getItem("token")
  }

  const fetchProfile = async () => {
    try {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth")
        return
      }

      const response = await fetch("/api/auth/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          router.push("/auth")
          return
        }
        throw new Error("Failed to fetch profile")
      }

      const data = await response.json()
      const user = data.user || data // Handle both formats
      setProfile(user)
      setFullName(user.fullName || "")
      // Ensure 2FA state is properly set - explicitly convert to boolean
      const twoFAState = user.twoFactorEnabled === true || user.twoFactorEnabled === "true"
      setTwoFactorEnabled(twoFAState)
      
      // Check if user is rate limited (3 changes used in current window)
      if (user.twoFactorToggleCount !== undefined && user.twoFactorMaxChanges !== undefined && user.twoFactorToggleWindowStart) {
        const windowStart = new Date(user.twoFactorToggleWindowStart)
        const windowDays = user.twoFactorWindowDays || 10
        const windowEnd = new Date(windowStart.getTime() + windowDays * 24 * 60 * 60 * 1000)
        const now = new Date()
        
        // Check if window has expired (more than 10 days have passed)
        if (now > windowEnd) {
          // Window expired, reset rate limit
          setIs2FARateLimited(false)
          setNext2FAAllowedAt(null)
        } else {
          // Window is still active, check if limit reached
          // Only disable if toggleCount >= maxChanges (3 or more)
          const isLimited = user.twoFactorToggleCount >= user.twoFactorMaxChanges
          setIs2FARateLimited(isLimited)
          if (isLimited) {
            // Calculate next allowed time (window start + 10 days)
            setNext2FAAllowedAt(windowEnd.toISOString())
          } else {
            setNext2FAAllowedAt(null)
          }
        }
      } else {
        // No rate limit data, allow toggling
        setIs2FARateLimited(false)
        setNext2FAAllowedAt(null)
      }
      
      // Check username change rate limiting (3 attempts per 60 days)
      if (user.usernameChangeCount !== undefined && user.usernameMaxChanges !== undefined && user.usernameChangeWindowStart) {
        const windowStart = new Date(user.usernameChangeWindowStart)
        const windowDays = user.usernameWindowDays || 60
        const windowEnd = new Date(windowStart.getTime() + windowDays * 24 * 60 * 60 * 1000)
        const now = new Date()
        
        // Check if window has expired (more than 60 days have passed)
        if (now > windowEnd) {
          // Window expired, reset rate limit
          setIsUsernameRateLimited(false)
          setNextUsernameAllowedAt(null)
        } else {
          // Window is still active, check if limit reached
          const isLimited = user.usernameChangeCount >= user.usernameMaxChanges
          setIsUsernameRateLimited(isLimited)
          if (isLimited) {
            // Calculate next allowed time (window start + 60 days)
            setNextUsernameAllowedAt(windowEnd.toISOString())
          } else {
            setNextUsernameAllowedAt(null)
          }
        }
      } else {
        // No rate limit data, allow changing
        setIsUsernameRateLimited(false)
        setNextUsernameAllowedAt(null)
      }
    } catch (error) {
      console.error("Error fetching profile:", error)
      toast({
        title: "Error",
        description: "Failed to load profile",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const fetchLoginHistory = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/auth/me/login-history", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setLoginHistory(data.loginHistory || [])
      }
    } catch (error) {
      console.error("Error fetching login history:", error)
    }
  }


  const handleUpdateProfile = async (e: React.FormEvent, verificationCode?: string) => {
    e.preventDefault()
    
    // If no verification code, request one
    if (!verificationCode) {
      setIsSaving(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/profile", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ fullName }),
        })

        const data = await response.json()

        if (data.requiresVerification) {
          setPendingFullName(fullName)
          setShowProfileVerification(true)
          toast({
            title: "Verification Required",
            description: data.message || "Please enter the verification code sent to your email",
          })
          return
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to update profile")
        }

        toast({
          title: "Success",
          description: "Profile updated successfully",
        })

        fetchProfile()
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to update profile",
          variant: "destructive",
        })
      } finally {
        setIsSaving(false)
      }
      return
    }

    // Verification code provided, proceed with update
    setIsSaving(true)
    try {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth")
        return
      }

      const response = await fetch("/api/auth/me/profile", {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          fullName: pendingFullName || fullName,
          verificationCode 
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to update profile")
      }

      toast({
        title: "Success",
        description: "Profile updated successfully",
      })

      setShowProfileVerification(false)
      setPendingFullName(null)
      fetchProfile()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleChangeUsername = async (e: React.FormEvent, verificationCode?: string) => {
    e.preventDefault()
    
    if (!newUsername || newUsername.trim().length < 3 || newUsername.trim().length > 30) {
      toast({
        title: "Error",
        description: "Username must be between 3 and 30 characters",
        variant: "destructive",
      })
      return
    }
    
    if (newUsername.trim().toLowerCase() === profile?.username.toLowerCase()) {
      toast({
        title: "Error",
        description: "New username must be different from current username",
        variant: "destructive",
      })
      return
    }
    
    // If no verification code, request one
    if (!verificationCode) {
      setIsChangingUsername(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/username", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ newUsername: newUsername.trim() }),
        })

        const data = await response.json()

        if (response.status === 429) {
          // Rate limited
          setIsUsernameRateLimited(true)
          if (data.nextAllowedAt) {
            setNextUsernameAllowedAt(data.nextAllowedAt)
          }
          toast({
            title: "Rate Limit Exceeded",
            description: data.message || "You have reached the maximum number of username changes. Please wait 60 days.",
            variant: "destructive",
          })
          await fetchProfile() // Refresh to get updated rate limit info
          return
        }

        if (data.requiresVerification) {
          setPendingNewUsername(newUsername.trim())
          setShowUsernameVerification(true)
          toast({
            title: "Verification Required",
            description: data.message || "Please enter the verification code sent to your email",
          })
          return
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to change username")
        }

        toast({
          title: "Success",
          description: "Username changed successfully",
        })

        fetchProfile()
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to change username",
          variant: "destructive",
        })
      } finally {
        setIsChangingUsername(false)
      }
      return
    }

    // Verification code provided, proceed with change
    setIsChangingUsername(true)
    try {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth")
        return
      }

      const response = await fetch("/api/auth/me/username", {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          newUsername: pendingNewUsername || newUsername.trim(),
          verificationCode 
        }),
      })

      const data = await response.json()

      if (response.status === 429) {
        // Rate limited
        setIsUsernameRateLimited(true)
        if (data.nextAllowedAt) {
          setNextUsernameAllowedAt(data.nextAllowedAt)
        }
        toast({
          title: "Rate Limit Exceeded",
          description: data.message || "You have reached the maximum number of username changes. Please wait 60 days.",
          variant: "destructive",
        })
        await fetchProfile()
        return
      }

      if (!response.ok) {
        throw new Error(data.error || "Failed to change username")
      }

      toast({
        title: "Success",
        description: data.message || "Username changed successfully. Please log in again with your new username.",
      })

      setShowUsernameVerification(false)
      setPendingNewUsername(null)
      setNewUsername("")
      
      // If requires reauth, redirect to login
      if (data.requiresReauth) {
        localStorage.removeItem("token")
        setTimeout(() => {
          router.push("/auth")
        }, 2000)
      } else {
        fetchProfile()
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to change username",
        variant: "destructive",
      })
    } finally {
      setIsChangingUsername(false)
    }
  }

  const handleChangePassword = async (e: React.FormEvent, verificationCode?: string) => {
    e.preventDefault()

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "Passwords do not match",
        variant: "destructive",
      })
      return
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "Password must be at least 6 characters",
        variant: "destructive",
      })
      return
    }

    // If no verification code, request one
    if (!verificationCode) {
      setIsSaving(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/password", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            currentPassword,
            newPassword,
          }),
        })

        const data = await response.json()

        if (data.requiresVerification) {
          setPendingPasswordData({ currentPassword, newPassword })
          setShowPasswordVerification(true)
          toast({
            title: "Verification Required",
            description: data.message || "Please enter the verification code sent to your email",
          })
          return
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to change password")
        }

        toast({
          title: "Success",
          description: "Password changed successfully",
        })

        // Clear form
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to change password",
          variant: "destructive",
        })
      } finally {
        setIsSaving(false)
      }
      return
    }

    // Verification code provided, proceed with password change
    setIsSaving(true)
    try {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth")
        return
      }

      const response = await fetch("/api/auth/me/password", {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword: pendingPasswordData?.currentPassword || currentPassword,
          newPassword: pendingPasswordData?.newPassword || newPassword,
          verificationCode,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to change password")
      }

      toast({
        title: "Success",
        description: "Password changed successfully",
      })

      setShowPasswordVerification(false)
      setPendingPasswordData(null)
      // Clear form
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to change password",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleToggle2FA = async (verificationCodeOrBoolean?: string | boolean) => {
    // DISABLING 2FA: No verification code required (allows immediate sign-in)
    // ENABLING 2FA: Requires verification code for security
    const isCurrentlyEnabled = twoFactorEnabled
    const wantsToEnable = !isCurrentlyEnabled

    // Handle case where Switch passes boolean instead of verification code
    // If it's a boolean, it means the Switch was toggled directly (not from verification dialog)
    if (typeof verificationCodeOrBoolean === "boolean") {
      // This shouldn't happen, but if it does, treat it as no verification code
      verificationCodeOrBoolean = undefined
    }
    
    const verificationCode = typeof verificationCodeOrBoolean === "string" ? verificationCodeOrBoolean : undefined

    // If DISABLING 2FA (currently enabled, wants to disable)
    if (isCurrentlyEnabled && !wantsToEnable && !verificationCode) {
      setIsToggling2FA(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/2fa", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            enabled: false,
            // No verificationCode needed for disabling
          }),
        })

        const data = await response.json()

        if (response.status === 429) {
          // Rate limit reached
          setIs2FARateLimited(true)
          setNext2FAAllowedAt(data.nextAllowedAt || null)
          await fetchProfile() // Refresh to get updated rate limit state
          throw new Error("You have reached the maximum number of 2FA changes (3 attempts). Please wait 10 days before trying again.")
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to disable 2FA")
        }
        
        setIs2FARateLimited(false)
        setNext2FAAllowedAt(null)
        setShow2FAVerification(false)
        setPending2FAState(null)

        // Refresh profile to get latest state from server
        await fetchProfile()
        
        toast({
          title: "Success",
          description: "2FA disabled successfully. You can now sign in without a verification code.",
        })
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to disable 2FA",
          variant: "destructive",
        })
        // Reset toggle state on error
        await fetchProfile()
      } finally {
        setIsToggling2FA(false)
      }
      return
    }

    // If ENABLING 2FA (currently disabled, wants to enable)
    // If no verification code, request one
    if (wantsToEnable && !verificationCode) {
      setIsToggling2FA(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/2fa", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            enabled: true,
            // Don't send verificationCode on first request
          }),
        })

        const data = await response.json()

        if (response.status === 429) {
          // Rate limit reached
          setIs2FARateLimited(true)
          setNext2FAAllowedAt(data.nextAllowedAt || null)
          setIsToggling2FA(false)
          await fetchProfile() // Refresh to get updated rate limit state
          throw new Error("You have reached the maximum number of 2FA changes (3 attempts). Please wait 10 days before trying again.")
        }

        if (data.requiresVerification) {
          setPending2FAState(true)
          setShow2FAVerification(true)
          setIsToggling2FA(false) // Stop loading, show verification dialog
          toast({
            title: "Verification Required",
            description: data.message || "Please enter the verification code sent to your email to enable 2FA",
          })
          return
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to enable 2FA")
        }
        
        setIs2FARateLimited(false)
        setNext2FAAllowedAt(null)
        setShow2FAVerification(false)
        setPending2FAState(null)

        // Refresh profile to get latest state from server
        await fetchProfile()
        
        toast({
          title: "Success",
          description: "2FA enabled successfully",
        })
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to enable 2FA",
          variant: "destructive",
        })
        // Reset toggle state on error
        await fetchProfile()
      } finally {
        setIsToggling2FA(false)
      }
      return
    }

    // Verification code provided, proceed with 2FA toggle (for enabling)
    if (verificationCode && wantsToEnable) {
      // Validate verification code is a non-empty string
      if (typeof verificationCode !== "string" || verificationCode.trim().length === 0) {
        toast({
          title: "Error",
          description: "Invalid verification code. Please enter a valid 6-digit code.",
          variant: "destructive",
        })
        return
      }

      setIsToggling2FA(true)
      try {
        const token = getAuthToken()
        if (!token) {
          router.push("/auth")
          return
        }

        const response = await fetch("/api/auth/me/2fa", {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            enabled: true,
            verificationCode: verificationCode.trim(),
          }),
        })

        const data = await response.json()

        if (response.status === 429) {
          // Rate limit reached
          setIs2FARateLimited(true)
          setNext2FAAllowedAt(data.nextAllowedAt || null)
          await fetchProfile() // Refresh to get updated rate limit state
          throw new Error("You have reached the maximum number of 2FA changes (3 attempts). Please wait 10 days before trying again.")
        }

        if (!response.ok) {
          throw new Error(data.error || data.message || "Failed to enable 2FA")
        }
        
        setIs2FARateLimited(false)
        setNext2FAAllowedAt(null)
        setShow2FAVerification(false)
        setPending2FAState(null)

        // Refresh profile to get latest state from server
        await fetchProfile()
        
        toast({
          title: "Success",
          description: "2FA enabled successfully",
        })
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to enable 2FA",
          variant: "destructive",
        })
        // Reset toggle state on error
        await fetchProfile()
      } finally {
        setIsToggling2FA(false)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Failed to load profile</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Account</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences</p>
      </div>

      <Tabs defaultValue="profile" className="space-y-4">
        <TabsList>
          <TabsTrigger value="profile">
            <User className="w-4 h-4 mr-2" />
            Profile
          </TabsTrigger>
          <TabsTrigger value="security">
            <Lock className="w-4 h-4 mr-2" />
            Security
          </TabsTrigger>
          <TabsTrigger value="history">
            <History className="w-4 h-4 mr-2" />
            Login History
          </TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>
                {isViewer ? "View your personal information (Read-only)" : "Update your personal information"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isViewer && (
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    You have VIEWER role. Profile modifications are not allowed. Contact an administrator to change your role.
                  </AlertDescription>
                </Alert>
              )}
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={profile.username}
                    disabled
                    className="bg-muted"
                  />
                  {isUsernameRateLimited ? (
                    <div className="space-y-2">
                      <p className="text-sm text-destructive font-medium">
                        Username change limit reached
                      </p>
                      <p className="text-sm text-muted-foreground">
                        You have used all 3 username changes in the current 60-day period.
                        {nextUsernameAllowedAt && (
                          <> You can change your username again on {new Date(nextUsernameAllowedAt).toLocaleDateString()}.</>
                        )}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground">
                        You can change your username up to 3 times every 60 days.
                        {profile.usernameChangeCount !== undefined && profile.usernameMaxChanges !== undefined && (
                          <> ({profile.usernameChangeCount} of {profile.usernameMaxChanges} changes used)</>
                        )}
                      </p>
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter new username"
                          value={newUsername}
                          onChange={(e) => setNewUsername(e.target.value)}
                          disabled={isChangingUsername || isViewer}
                          minLength={3}
                          maxLength={30}
                          className="flex-1"
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !isChangingUsername && newUsername && newUsername.trim().length >= 3) {
                              e.preventDefault()
                              handleChangeUsername(e as any)
                            }
                          }}
                        />
                        <Button
                          type="button"
                          onClick={(e) => handleChangeUsername(e)}
                          disabled={isChangingUsername || isViewer || !newUsername || newUsername.trim().length < 3}
                        >
                          {isChangingUsername ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Changing...
                            </>
                          ) : (
                            "Change Username"
                          )}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    value={profile.email}
                    disabled
                    className="bg-muted"
                  />
                  <div className="flex items-center gap-2 mt-1">
                    {profile.emailVerified ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-green-500" />
                        <span className="text-sm text-green-500">Email verified</span>
                      </>
                    ) : (
                      <>
                        <Badge variant="outline" className="text-yellow-600">Not verified</Badge>
                      </>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    disabled={isViewer}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Current Role</Label>
                  <div className="flex gap-2 items-center">
                    {profile.roles?.map((role) => (
                      <Badge key={role} variant="secondary">
                        {role}
                      </Badge>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mt-2">
                    Your role was set during registration. To change your role, please create a new account with the desired role.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Last Login</Label>
                  <div className="text-sm space-y-1">
                    {profile.lastLoginAt ? (
                      <>
                        <div className="text-foreground">
                          {new Date(profile.lastLoginAt).toLocaleString()}
                        </div>
                        {profile.lastLoginIp && (
                          <div className="text-muted-foreground">
                            IP Address: <span className="font-mono">{profile.lastLoginIp}</span>
                          </div>
                        )}
                      </>
                    ) : (
                      <span className="text-muted-foreground">Never</span>
                    )}
                  </div>
                </div>

                <Button type="submit" disabled={isSaving || isViewer}>
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Profile Verification */}
          {showProfileVerification && profile && (
            <InlineVerification
              email={profile.email}
              title="Verify Profile Update"
              description="Enter the 6-digit code sent to your email to confirm the profile update"
              onVerified={async (code) => {
                await handleUpdateProfile(new Event("submit") as any, code)
              }}
              onCancel={() => {
                setShowProfileVerification(false)
                setPendingFullName(null)
              }}
            />
          )}

          {/* Username Change Verification */}
          {showUsernameVerification && profile && (
            <InlineVerification
              email={profile.email}
              title="Verify Username Change"
              description="Enter the 6-digit code sent to your email to confirm the username change"
              onVerified={async (code) => {
                await handleChangeUsername(new Event("submit") as any, code)
              }}
              onCancel={() => {
                setShowUsernameVerification(false)
                setPendingNewUsername(null)
                setNewUsername("")
              }}
            />
          )}
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>
                {isViewer ? "Password changes are not allowed for VIEWER role" : "Update your password to keep your account secure"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isViewer && (
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Password changes are not allowed for VIEWER role. Contact an administrator if you need to change your password.
                  </AlertDescription>
                </Alert>
              )}
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showPasswords ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      disabled={isViewer}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full"
                      onClick={() => setShowPasswords(!showPasswords)}
                    >
                      {showPasswords ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <Input
                    id="newPassword"
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password (min 6 characters)"
                    disabled={isViewer}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type={showPasswords ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    disabled={isViewer}
                  />
                </div>

                <Button type="submit" disabled={isSaving || isViewer}>
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Changing...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4 mr-2" />
                      Change Password
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Password Change Verification */}
          {showPasswordVerification && profile && (
            <InlineVerification
              email={profile.email}
              title="Verify Password Change"
              description="Enter the 6-digit code sent to your email to confirm the password change"
              onVerified={async (code) => {
                await handleChangePassword(new Event("submit") as any, code)
              }}
              onCancel={() => {
                setShowPasswordVerification(false)
                setPendingPasswordData(null)
              }}
            />
          )}

          {/* 2FA Settings */}
          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>
                {isViewer ? "2FA settings cannot be modified for VIEWER role" : "Add an extra layer of security to your account"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isViewer && (
                <Alert className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    2FA settings cannot be modified for VIEWER role. Contact an administrator if you need to change 2FA settings.
                  </AlertDescription>
                </Alert>
              )}
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    <span className="font-medium">2FA Status</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {twoFactorEnabled
                      ? "Two-factor authentication is enabled"
                      : "Two-factor authentication is disabled"}
                  </p>
                  {typeof profile.twoFactorMaxChanges === "number" && (
                    <p className="text-xs text-muted-foreground mt-1">
                      You can change 2FA settings up to{" "}
                      {profile.twoFactorMaxChanges} times every{" "}
                      {profile.twoFactorWindowDays ?? 10} days.
                      {typeof profile.twoFactorToggleCount === "number" && (
                        <> You have used {profile.twoFactorToggleCount} change
                        {profile.twoFactorToggleCount === 1 ? "" : "s"} in the current period.</>
                      )}
                    </p>
                  )}
                  {is2FARateLimited && next2FAAllowedAt && (
                    <Alert className="mt-2" variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        You have reached the maximum number of 2FA changes (3 attempts). Please wait 10 days before trying again.
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">
                    {twoFactorEnabled ? "Enabled" : "Disabled"}
                  </span>
                  <Switch
                    checked={twoFactorEnabled}
                    onCheckedChange={() => handleToggle2FA()}
                    disabled={isToggling2FA || isViewer || is2FARateLimited}
                  />
                </div>
              </div>
              {isToggling2FA && (
                <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Updating 2FA settings...
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2FA Verification */}
          {show2FAVerification && profile && (
            <InlineVerification
              email={profile.email}
              title="Verify 2FA Change"
              description={`Enter the 6-digit code sent to your email to ${pending2FAState ? "enable" : "disable"} 2FA`}
              onVerified={async (code) => {
                await handleToggle2FA(code)
              }}
              onCancel={() => {
                setShow2FAVerification(false)
                setPending2FAState(null)
              }}
            />
          )}
        </TabsContent>

        {/* Login History Tab */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Login History</CardTitle>
              <CardDescription>View your recent login activity</CardDescription>
            </CardHeader>
            <CardContent>
              {loginHistory.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No login history available
                </div>
              ) : (
                <div className="space-y-4">
                  {loginHistory.map((entry, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          {entry.actionType === "LOGIN_SUCCESS" ? (
                            <CheckCircle2 className="w-4 h-4 text-green-500" />
                          ) : (
                            <Badge variant="destructive">Failed</Badge>
                          )}
                          <span className="font-medium">{entry.description}</span>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(entry.timestamp).toLocaleString()}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          IP: {entry.ipAddress}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}

