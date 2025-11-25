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
  CheckCircle2
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { InlineVerification } from "@/components/auth/inline-verification"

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
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([])
  
  // Profile form
  const [fullName, setFullName] = useState("")
  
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

  const handleToggle2FA = async (verificationCode?: string) => {
    const newState = !twoFactorEnabled

    // If no verification code, request one
    if (!verificationCode) {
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
            enabled: newState,
            // Don't send verificationCode on first request
          }),
        })

        const data = await response.json()

        if (data.requiresVerification) {
          setPending2FAState(newState)
          setShow2FAVerification(true)
          toast({
            title: "Verification Required",
            description: data.message || "Please enter the verification code sent to your email",
          })
          return
        }

        if (!response.ok) {
          throw new Error(data.error || "Failed to toggle 2FA")
        }

        setTwoFactorEnabled(newState)
        toast({
          title: "Success",
          description: `2FA ${newState ? "enabled" : "disabled"} successfully`,
        })
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to toggle 2FA",
          variant: "destructive",
        })
      } finally {
        setIsToggling2FA(false)
      }
      return
    }

    // Verification code provided, proceed with 2FA toggle
    setIsToggling2FA(true)
    try {
      const token = getAuthToken()
      if (!token) {
        router.push("/auth")
        return
      }

      const requestBody: { enabled: boolean; verificationCode?: string } = {
        enabled: pending2FAState !== null ? pending2FAState : newState,
      }
      
      // Only include verificationCode if it's a valid string
      if (verificationCode && typeof verificationCode === "string" && verificationCode.length > 0) {
        requestBody.verificationCode = verificationCode
      }

      const response = await fetch("/api/auth/me/2fa", {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to toggle 2FA")
      }

      // Update 2FA state from response - use the actual value from server
      const updatedState = data.twoFactorEnabled !== undefined ? Boolean(data.twoFactorEnabled) : false
      setTwoFactorEnabled(updatedState)
      setShow2FAVerification(false)
      setPending2FAState(null)
      
      // Refresh profile to get latest state from server
      await fetchProfile()
      
      toast({
        title: "Success",
        description: `2FA ${updatedState ? "enabled" : "disabled"} successfully`,
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to toggle 2FA",
        variant: "destructive",
      })
    } finally {
      setIsToggling2FA(false)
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
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={profile.username}
                    disabled
                    className="bg-muted"
                  />
                  <p className="text-sm text-muted-foreground">Username cannot be changed</p>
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
                  />
                </div>

                <div className="space-y-2">
                  <Label>Roles</Label>
                  <div className="flex gap-2">
                    {profile.roles?.map((role) => (
                      <Badge key={role} variant="secondary">
                        {role}
                      </Badge>
                    ))}
                  </div>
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

                <Button type="submit" disabled={isSaving}>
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
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          {/* Change Password */}
          <Card>
            <CardHeader>
              <CardTitle>Change Password</CardTitle>
              <CardDescription>Update your password to keep your account secure</CardDescription>
            </CardHeader>
            <CardContent>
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
                  />
                </div>

                <Button type="submit" disabled={isSaving}>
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
              <CardDescription>Add an extra layer of security to your account</CardDescription>
            </CardHeader>
            <CardContent>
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
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm">
                    {twoFactorEnabled ? "Enabled" : "Disabled"}
                  </span>
                  <Switch
                    checked={twoFactorEnabled}
                    onCheckedChange={handleToggle2FA}
                    disabled={isToggling2FA}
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

