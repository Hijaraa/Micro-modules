"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useToast } from "@/hooks/use-toast"
import { RouteGuard } from "@/components/auth/RouteGuard"
import {
  Users,
  Plus,
  Search,
  Edit,
  Shield,
  Lock,
  Loader2,
  Trash2,
  Eye,
  EyeOff,
  Mail,
  CheckCircle2,
  XCircle,
  AlertCircle,
  UserPlus,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { PageSkeleton } from "@/components/ui/skeletons"

interface User {
  id: string
  username: string
  email: string
  fullName: string
  roles: string[]
  enabled: boolean
  emailVerified: boolean
  twoFactorEnabled: boolean
  createdAt: string
  lastLoginAt: string | null
  isFirstAdmin?: boolean // Indicates if this user is the first admin
  canReset2FADirectly?: boolean // Can reset 2FA directly (less than 3 attempts)
  twoFactorResetCount?: number // Number of 2FA reset attempts
  twoFactorResetWindowStart?: string // Start of reset attempt window
}

interface RoleRequest {
  id: string
  userId: string
  username: string
  email: string
  currentRole: string
  requestedRole: string
  status: "PENDING" | "APPROVED" | "DENIED" | "CANCELLED"
  reason: string
  managerEmail?: string
  adminNotes?: string
  reviewedBy?: string
  requestedAt: string
  reviewedAt?: string
}

function AdminPageContent() {
  const router = useRouter()
  const { toast } = useToast()
  const [users, setUsers] = useState<User[]>([])
  const [roleRequests, setRoleRequests] = useState<RoleRequest[]>([])
  const [pendingCount, setPendingCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRequests, setIsLoadingRequests] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [selectedRequest, setSelectedRequest] = useState<RoleRequest | null>(null)
  const [activeTab, setActiveTab] = useState("users")
  
  // Create user dialog
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [createForm, setCreateForm] = useState({
    username: "",
    email: "",
    password: "",
    fullName: "",
    role: "USER",
    enabled: true,
    twoFactorEnabled: true,
  })
  const [isCreating, setIsCreating] = useState(false)

  // Edit user dialog
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editForm, setEditForm] = useState({
    roles: [] as string[],
    enabled: true,
    twoFactorEnabled: true,
  })
  const [isSaving, setIsSaving] = useState(false)

  // Password reset dialog
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false)
  const [newPassword, setNewPassword] = useState("")
  const [isResettingPassword, setIsResettingPassword] = useState(false)

  // Invite user dialog
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false)
  const [inviteForm, setInviteForm] = useState({
    email: "",
    role: "USER",
    fullName: "",
    personalMessage: "",
  })
  const [isInviting, setIsInviting] = useState(false)

  // Role request dialogs
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
  const [isDenyDialogOpen, setIsDenyDialogOpen] = useState(false)
  const [approveNotes, setApproveNotes] = useState("")
  const [denyReason, setDenyReason] = useState("")
  const [isProcessingRequest, setIsProcessingRequest] = useState(false)

  // Delete user functionality
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set())
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteMode, setDeleteMode] = useState<"single" | "bulk" | "all">("single")
  const [userToDelete, setUserToDelete] = useState<User | null>(null)

  // 2FA Reset Request functionality
  const [is2FAResetRequestDialogOpen, setIs2FAResetRequestDialogOpen] = useState(false)
  const [userFor2FAReset, setUserFor2FAReset] = useState<User | null>(null)
  const [resetRequestReason, setResetRequestReason] = useState("")
  const [isSubmittingResetRequest, setIsSubmittingResetRequest] = useState(false)
  
  // 2FA Reset Requests (for first admin)
  const [twoFactorResetRequests, setTwoFactorResetRequests] = useState<any[]>([])
  const [isLoading2FAResetRequests, setIsLoading2FAResetRequests] = useState(false)
  const [selected2FAResetRequest, setSelected2FAResetRequest] = useState<any | null>(null)
  const [is2FAResetApproveDialogOpen, setIs2FAResetApproveDialogOpen] = useState(false)
  const [is2FAResetDenyDialogOpen, setIs2FAResetDenyDialogOpen] = useState(false)
  const [deny2FAResetReason, setDeny2FAResetReason] = useState("")
  const [isProcessing2FAResetRequest, setIsProcessing2FAResetRequest] = useState(false)

  useEffect(() => {
    fetchUsers()
    fetchPendingCount()
    if (activeTab === "requests") {
      fetchRoleRequests()
    }
    if (activeTab === "2fa-reset-requests") {
      fetch2FAResetRequests()
    }
  }, [searchQuery, activeTab])

  // Fetch current user after users are loaded
  useEffect(() => {
    if (users.length > 0 && !currentUser) {
      fetchCurrentUser()
    }
  }, [users.length])

  const fetchCurrentUser = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/auth/me", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        const user = data.user || data
        // Find the current user from the users list to get the correct ID format
        const currentUserFromList = users.find(u => u.username === user.username || u.email === user.email)
        if (currentUserFromList) {
          setCurrentUser(currentUserFromList)
        } else {
          // If not found in list, use the user from API (might have different ID format)
          setCurrentUser({
            id: user.id || user.username,
            username: user.username,
            email: user.email,
            fullName: user.fullName || "",
            roles: user.roles || [],
            enabled: user.enabled !== false,
            emailVerified: user.emailVerified !== false,
            twoFactorEnabled: user.twoFactorEnabled !== false,
            createdAt: user.createdAt || "",
            lastLoginAt: user.lastLoginAt || null,
          })
        }
      }
    } catch (error) {
      console.error("Error fetching current user:", error)
    }
  }

  const getAuthToken = () => {
    if (typeof window === "undefined") return null
    return localStorage.getItem("token")
  }

  const fetchUsers = async () => {
    try {
      const token = getAuthToken()
      if (!token) {
        console.error("fetchUsers - No token found")
        router.push("/auth")
        return
      }

      const url = searchQuery
        ? `/api/admin/users?query=${encodeURIComponent(searchQuery)}`
        : "/api/admin/users"

      console.log("fetchUsers - Fetching from:", url)
      console.log("fetchUsers - Token exists:", !!token)

      const response = await fetch(url, {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      console.log("fetchUsers - Response status:", response.status)
      console.log("fetchUsers - Response ok:", response.ok)

      if (!response.ok) {
        let errorData: any = {}
        const contentType = response.headers.get("content-type")
        
        if (contentType && contentType.includes("application/json")) {
          try {
            errorData = await response.json()
          } catch (e) {
            console.error("fetchUsers - Failed to parse error JSON:", e)
            errorData = { error: `HTTP ${response.status}: ${response.statusText}` }
          }
        } else {
          const text = await response.text().catch(() => "")
          console.error("fetchUsers - Non-JSON error response:", text)
          errorData = { error: text || `HTTP ${response.status}: ${response.statusText}` }
        }
        
        console.error("fetchUsers - Error response:", errorData)
        console.error("fetchUsers - Response status:", response.status)
        console.error("fetchUsers - Response statusText:", response.statusText)
        
        if (response.status === 401 || response.status === 403) {
          toast({
            title: "Access Denied",
            description: errorData.error || errorData.message || "You don't have permission to access this page",
            variant: "destructive",
          })
          router.push("/dashboard")
          return
        }
        throw new Error(errorData.error || errorData.message || `Failed to fetch users (${response.status})`)
      }

      const contentType = response.headers.get("content-type")
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text()
        console.error("fetchUsers - Non-JSON success response:", text)
        throw new Error("Server returned non-JSON response")
      }

      const data = await response.json()
      console.log("fetchUsers - Success, received users:", data?.length || 0)
      setUsers(data)
    } catch (error: any) {
      console.error("fetchUsers - Exception:", error)
      console.error("fetchUsers - Error message:", error?.message)
      toast({
        title: "Error",
        description: error?.message || "Failed to load users. Please check the console for details.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(createForm),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to create user")
      }

      toast({
        title: "Success",
        description: `User ${createForm.username} created successfully`,
      })

      setIsCreateDialogOpen(false)
      setCreateForm({
        username: "",
        email: "",
        password: "",
        fullName: "",
        role: "USER",
        enabled: true,
        twoFactorEnabled: true,
      })
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create user",
        variant: "destructive",
      })
    } finally {
      setIsCreating(false)
    }
  }

  const openEditDialog = (user: User) => {
    console.log("openEditDialog - User object:", user)
    console.log("openEditDialog - User ID:", user.id)
    if (!user.id) {
      console.error("openEditDialog - User missing ID!", user)
      toast({
        title: "Error",
        description: "User ID is missing. Please refresh the page.",
        variant: "destructive",
      })
      return
    }
    
    // Check if trying to edit first admin as non-first admin
    const isFirstAdmin = user.isFirstAdmin === true
    const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
    const isCurrentUser = currentUser && user.id === currentUser.id
    
    if (isFirstAdmin && !currentUserIsFirstAdmin && !isCurrentUser) {
      toast({
        title: "Access Denied",
        description: "The first admin can only be modified by themselves. Other admins do not have access to modify the first admin.",
        variant: "destructive",
      })
      return
    }

    // Prevent non-first admins from editing their own roles
    if (!currentUserIsFirstAdmin && isCurrentUser) {
      toast({
        title: "Access Denied",
        description: "You cannot modify your own roles. Only the first admin can modify their own roles.",
        variant: "destructive",
      })
      return
    }
    
    setSelectedUser(user)
    setEditForm({
      roles: user.roles || [],
      enabled: user.enabled,
      twoFactorEnabled: user.twoFactorEnabled,
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdateUser = async () => {
    if (!selectedUser) {
      toast({
        title: "Error",
        description: "No user selected",
        variant: "destructive",
      })
      return
    }

    if (!selectedUser.id) {
      console.error("handleUpdateUser - selectedUser.id is undefined:", selectedUser)
      toast({
        title: "Error",
        description: "User ID is missing. Please refresh and try again.",
        variant: "destructive",
      })
      return
    }

    console.log("handleUpdateUser - Updating user with ID:", selectedUser.id)
    console.log("handleUpdateUser - Full user object:", selectedUser)

    setIsSaving(true)

    try {
      const token = getAuthToken()
      if (!token) return

      // Update roles only if they've changed
      const currentRoles = (selectedUser.roles || []).map((r: string) => r.toUpperCase()).sort()
      const newRoles = (editForm.roles || []).map((r: string) => r.toUpperCase()).sort()
      const rolesChanged = JSON.stringify(currentRoles) !== JSON.stringify(newRoles)

      if (rolesChanged) {
        const rolesUrl = `/api/admin/users/${selectedUser.id}`
        console.log("handleUpdateUser - Updating roles via:", rolesUrl)
        console.log("handleUpdateUser - Current roles:", currentRoles)
        console.log("handleUpdateUser - New roles:", newRoles)
        
        const rolesResponse = await fetch(rolesUrl, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "update-roles",
            roles: editForm.roles.map((r: string) => r.toUpperCase()), // Ensure uppercase
          }),
        })

        if (!rolesResponse.ok) {
          const data = await rolesResponse.json()
          throw new Error(data.error || data.message || "Failed to update roles")
        }
      } else {
        console.log("handleUpdateUser - Roles unchanged, skipping update")
      }

      // Update enabled status
      if (editForm.enabled !== selectedUser.enabled) {
        // Prevent first admin from disabling their own account
        if (!editForm.enabled && selectedUser?.isFirstAdmin && currentUser && selectedUser.id === currentUser.id) {
          throw new Error("The first admin cannot disable their own account. This ensures system security and prevents lockout.")
        }

        const enableUrl = `/api/admin/users/${selectedUser.id}`
        console.log("handleUpdateUser - Updating enabled status via:", enableUrl)
        const enableResponse = await fetch(enableUrl, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "toggle-enabled",
            enabled: editForm.enabled,
          }),
        })
        if (!enableResponse.ok) {
          const errorData = await enableResponse.json()
          throw new Error(errorData.error || errorData.message || "Failed to update enabled status")
        }
      }

      // Update 2FA
      if (editForm.twoFactorEnabled !== selectedUser.twoFactorEnabled) {
        const twoFaUrl = `/api/admin/users/${selectedUser.id}`
        console.log("handleUpdateUser - Updating 2FA via:", twoFaUrl)
        const twoFaResponse = await fetch(twoFaUrl, {
          method: "PUT",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "toggle-2fa",
            enabled: editForm.twoFactorEnabled,
          }),
        })
        if (!twoFaResponse.ok) {
          const errorData = await twoFaResponse.json()
          throw new Error(errorData.error || "Failed to update 2FA")
        }
      }

      toast({
        title: "Success",
        description: "User updated successfully",
      })

      setIsEditDialogOpen(false)
      setSelectedUser(null)
      // Refresh users list to show updated data
      // Use setTimeout to ensure the update completes before fetching
      setTimeout(() => {
        fetchUsers().catch(err => {
          console.error("Error refreshing users after update:", err)
          // Don't show error toast, just log it
        })
      }, 500)
    } catch (error: any) {
      console.error("Error updating user:", error)
      toast({
        title: "Error",
        description: error.message || "Failed to update user",
        variant: "destructive",
      })
      // Don't refresh users on error to avoid 403 issues
    } finally {
      setIsSaving(false)
    }
  }

  const handleResetPassword = async () => {
    if (!selectedUser || !newPassword) {
      toast({
        title: "Error",
        description: "Please enter a new password",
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

    setIsResettingPassword(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch(`/api/admin/users/${selectedUser.id}`, {
        method: "PUT",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "reset-password",
          newPassword,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to reset password")
      }

      toast({
        title: "Success",
        description: "Password reset successfully",
      })

      setIsPasswordDialogOpen(false)
      setNewPassword("")
      setSelectedUser(null)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password",
        variant: "destructive",
      })
    } finally {
      setIsResettingPassword(false)
    }
  }

  const fetchPendingCount = async () => {
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/role-requests/pending", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setPendingCount(data.count || 0)
      }
    } catch (error) {
      console.error("Error fetching pending count:", error)
    }
  }

  const fetchRoleRequests = async () => {
    setIsLoadingRequests(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/role-requests", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        console.log("fetchRoleRequests - Received data:", data)
        console.log("fetchRoleRequests - First request ID:", data[0]?.id)
        // Ensure all requests have IDs
        const requestsWithIds = data.map((req: any) => {
          if (!req.id) {
            console.warn("fetchRoleRequests - Request missing ID:", req)
          }
          return req
        })
        setRoleRequests(requestsWithIds)
      }
    } catch (error) {
      console.error("Error fetching role requests:", error)
      toast({
        title: "Error",
        description: "Failed to load role requests",
        variant: "destructive",
      })
    } finally {
      setIsLoadingRequests(false)
    }
  }

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Basic validation
    if (!inviteForm.email || !inviteForm.email.trim()) {
      toast({
        title: "Validation Error",
        description: "Email address is required",
        variant: "destructive",
      })
      return
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(inviteForm.email.trim())) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      })
      return
    }

    setIsInviting(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/users/invite", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(inviteForm),
      })

      const data = await response.json()

      if (!response.ok) {
        // Show detailed error message from backend
        const errorMessage = data.message || data.error || "Failed to invite user"
        toast({
          title: data.error || "Error",
          description: errorMessage,
          variant: "destructive",
          duration: 6000, // Show longer for important errors
        })
        return
      }

      toast({
        title: "Success",
        description: `Invitation sent to ${inviteForm.email}`,
      })

      setIsInviteDialogOpen(false)
      setInviteForm({
        email: "",
        role: "USER",
        fullName: "",
        personalMessage: "",
      })
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to invite user. Please try again.",
        variant: "destructive",
        duration: 6000,
      })
    } finally {
      setIsInviting(false)
    }
  }

  const handleApproveRequest = async () => {
    if (!selectedRequest) {
      toast({
        title: "Error",
        description: "No request selected",
        variant: "destructive",
      })
      return
    }

    if (!selectedRequest.id) {
      console.error("handleApproveRequest - selectedRequest.id is undefined:", selectedRequest)
      toast({
        title: "Error",
        description: "Request ID is missing. Please refresh and try again.",
        variant: "destructive",
      })
      return
    }

    console.log("handleApproveRequest - Approving request with ID:", selectedRequest.id)
    console.log("handleApproveRequest - Full request object:", selectedRequest)

    setIsProcessingRequest(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const url = `/api/admin/role-requests/${selectedRequest.id}/approve`
      console.log("handleApproveRequest - Calling URL:", url)

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          adminNotes: approveNotes || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to approve request")
      }

      toast({
        title: "Success",
        description: "Role request approved successfully",
      })

      setIsApproveDialogOpen(false)
      setApproveNotes("")
      setSelectedRequest(null)
      fetchRoleRequests()
      fetchPendingCount()
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to approve request",
        variant: "destructive",
      })
    } finally {
      setIsProcessingRequest(false)
    }
  }

  const handleDenyRequest = async () => {
    if (!selectedRequest || !denyReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for denial",
        variant: "destructive",
      })
      return
    }

    if (!selectedRequest.id) {
      console.error("handleDenyRequest - selectedRequest.id is undefined:", selectedRequest)
      toast({
        title: "Error",
        description: "Request ID is missing. Please refresh and try again.",
        variant: "destructive",
      })
      return
    }

    console.log("handleDenyRequest - Denying request with ID:", selectedRequest.id)

    setIsProcessingRequest(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const url = `/api/admin/role-requests/${selectedRequest.id}/deny`
      console.log("handleDenyRequest - Calling URL:", url)

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: denyReason,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || "Failed to deny request")
      }

      toast({
        title: "Success",
        description: "Role request denied",
      })

      setIsDenyDialogOpen(false)
      setDenyReason("")
      setSelectedRequest(null)
      fetchRoleRequests()
      fetchPendingCount()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to deny request",
        variant: "destructive",
      })
    } finally {
      setIsProcessingRequest(false)
    }
  }

  const handleReset2FA = async (userId: string) => {
    const user = users.find(u => u.id === userId)
    if (!user) return

    // Check if user can reset directly
    if (user.canReset2FADirectly === false) {
      // Show request dialog instead
      setUserFor2FAReset(user)
      setIs2FAResetRequestDialogOpen(true)
      return
    }

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "reset-2fa",
        }),
      })

      if (!response.ok) {
        const data = await response.json()
        if (data.requiresRequest) {
          // User has reached limit, show request dialog
          setUserFor2FAReset(user)
          setIs2FAResetRequestDialogOpen(true)
          return
        }
        throw new Error(data.error || data.message || "Failed to reset 2FA")
      }

      toast({
        title: "Success",
        description: "2FA reset successfully",
      })

      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to reset 2FA",
        variant: "destructive",
      })
    }
  }

  const handleRequest2FAReset = async () => {
    if (!userFor2FAReset || !resetRequestReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for the 2FA reset request",
        variant: "destructive",
      })
      return
    }

    if (resetRequestReason.trim().length < 10) {
      toast({
        title: "Error",
        description: "Reason must be at least 10 characters",
        variant: "destructive",
      })
      return
    }

    setIsSubmittingResetRequest(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/auth/2fa-reset-request", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: resetRequestReason.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || "Failed to submit 2FA reset request")
      }

      toast({
        title: "Success",
        description: "2FA reset request submitted. The first admin will review your request.",
      })

      setIs2FAResetRequestDialogOpen(false)
      setResetRequestReason("")
      setUserFor2FAReset(null)
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to submit 2FA reset request",
        variant: "destructive",
      })
    } finally {
      setIsSubmittingResetRequest(false)
    }
  }

  const fetch2FAResetRequests = async () => {
    setIsLoading2FAResetRequests(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/2fa-reset-requests", {
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setTwoFactorResetRequests(data.requests || [])
      }
    } catch (error) {
      console.error("Error fetching 2FA reset requests:", error)
    } finally {
      setIsLoading2FAResetRequests(false)
    }
  }

  const handleApprove2FAReset = async () => {
    if (!selected2FAResetRequest) return

    setIsProcessing2FAResetRequest(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch(`/api/admin/2fa-reset-requests/${selected2FAResetRequest.id}/approve`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || "Failed to approve 2FA reset request")
      }

      toast({
        title: "Success",
        description: `2FA reset approved for ${selected2FAResetRequest.username}. They will receive an email notification.`,
      })

      setIs2FAResetApproveDialogOpen(false)
      setSelected2FAResetRequest(null)
      fetch2FAResetRequests()
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to approve 2FA reset request",
        variant: "destructive",
      })
    } finally {
      setIsProcessing2FAResetRequest(false)
    }
  }

  const handleDeny2FAReset = async () => {
    if (!selected2FAResetRequest || !deny2FAResetReason.trim()) {
      toast({
        title: "Error",
        description: "Please provide a reason for denying the request",
        variant: "destructive",
      })
      return
    }

    setIsProcessing2FAResetRequest(true)

    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch(`/api/admin/2fa-reset-requests/${selected2FAResetRequest.id}/deny`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reason: deny2FAResetReason.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || "Failed to deny 2FA reset request")
      }

      toast({
        title: "Success",
        description: `2FA reset request denied. ${selected2FAResetRequest.username} will receive an email notification.`,
      })

      setIs2FAResetDenyDialogOpen(false)
      setDeny2FAResetReason("")
      setSelected2FAResetRequest(null)
      fetch2FAResetRequests()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to deny 2FA reset request",
        variant: "destructive",
      })
    } finally {
      setIsProcessing2FAResetRequest(false)
    }
  }

  // Delete user handlers
  const handleDeleteUser = async () => {
    if (!userToDelete) return

    setIsDeleting(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch(`/api/admin/users/${userToDelete.id}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to delete user")
      }

      toast({
        title: "Success",
        description: `User ${userToDelete.username} deleted successfully`,
      })

      setDeleteDialogOpen(false)
      setUserToDelete(null)
      setSelectedUserIds(new Set())
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete user",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedUserIds.size === 0) {
      toast({
        title: "Error",
        description: "Please select at least one user to delete",
        variant: "destructive",
      })
      return
    }

    setIsDeleting(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/users/bulk", {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userIds: Array.from(selectedUserIds),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to delete users")
      }

      const deletedCount = data.deletedCount || 0
      const errors = data.errors || []

      if (errors.length > 0) {
        toast({
          title: "Partial Success",
          description: `Deleted ${deletedCount} user(s). Some errors: ${errors.join(", ")}`,
          variant: "default",
        })
      } else {
        toast({
          title: "Success",
          description: `Successfully deleted ${deletedCount} user(s)`,
        })
      }

      setDeleteDialogOpen(false)
      setSelectedUserIds(new Set())
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete users",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDeleteAll = async () => {
    setIsDeleting(true)
    try {
      const token = getAuthToken()
      if (!token) return

      const response = await fetch("/api/admin/users/all", {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || data.error || "Failed to delete users")
      }

      const deletedCount = data.deletedCount || 0
      const errors = data.errors || []

      if (errors.length > 0) {
        toast({
          title: "Partial Success",
          description: `Deleted ${deletedCount} user(s). Some errors: ${errors.join(", ")}`,
          variant: "default",
        })
      } else {
        toast({
          title: "Success",
          description: `Successfully deleted ${deletedCount} user(s)`,
        })
      }

      setDeleteDialogOpen(false)
      setSelectedUserIds(new Set())
      fetchUsers()
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete users",
        variant: "destructive",
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const toggleUserSelection = (userId: string) => {
    const newSelection = new Set(selectedUserIds)
    if (newSelection.has(userId)) {
      newSelection.delete(userId)
    } else {
      newSelection.add(userId)
    }
    setSelectedUserIds(newSelection)
  }

  const toggleSelectAll = () => {
    const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
    
    // Filter out current user and first admin (if current user is not first admin)
    const selectableUsers = users.filter(user => {
      const isCurrentUser = currentUser && user.id === currentUser.id
      const isFirstAdmin = user.isFirstAdmin === true
      return !isCurrentUser && (currentUserIsFirstAdmin || !isFirstAdmin)
    })
    
    if (selectedUserIds.size === selectableUsers.length) {
      setSelectedUserIds(new Set())
    } else {
      const allIds = selectableUsers.map(user => user.id)
      setSelectedUserIds(new Set(allIds))
    }
  }

  const openDeleteDialog = (mode: "single" | "bulk" | "all", user?: User) => {
    setDeleteMode(mode)
    if (mode === "single" && user) {
      setUserToDelete(user)
    }
    setDeleteDialogOpen(true)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Account Management</h1>
          <p className="text-muted-foreground">Manage users, roles, and permissions</p>
        </div>
        <PageSkeleton />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Account Management</h1>
          <p className="text-muted-foreground">Manage users, roles, and permissions</p>
        </div>
        {pendingCount > 0 && activeTab === "users" && (
          <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 max-w-md">
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <strong>{pendingCount} pending role request{pendingCount !== 1 ? "s" : ""}</strong>
              <Button
                variant="link"
                className="p-0 h-auto ml-2 text-amber-800 dark:text-amber-200"
                onClick={() => setActiveTab("requests")}
              >
                View Requests
              </Button>
            </AlertDescription>
          </Alert>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">
            <Users className="w-4 h-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="requests">
            <Shield className="w-4 h-4 mr-2" />
            Role Requests
            {pendingCount > 0 && (
              <Badge variant="destructive" className="ml-2">
                {pendingCount}
              </Badge>
            )}
          </TabsTrigger>
          {currentUser && currentUser.isFirstAdmin && (
            <TabsTrigger value="2fa-reset-requests">
              <Shield className="w-4 h-4 mr-2" />
              2FA Reset Requests
              {twoFactorResetRequests.length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {twoFactorResetRequests.length}
                </Badge>
              )}
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="users" className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Create User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Create New User</DialogTitle>
              <DialogDescription>
                Create a new user account with a specific role
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="create-username">Username</Label>
                <Input
                  id="create-username"
                  value={createForm.username}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, username: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-email">Email</Label>
                <Input
                  id="create-email"
                  type="email"
                  value={createForm.email}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, email: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-password">Password</Label>
                <Input
                  id="create-password"
                  type="password"
                  value={createForm.password}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, password: e.target.value })
                  }
                  required
                  minLength={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-fullName">Full Name</Label>
                <Input
                  id="create-fullName"
                  value={createForm.fullName}
                  onChange={(e) =>
                    setCreateForm({ ...createForm, fullName: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-role">Role</Label>
                <Select
                  value={createForm.role}
                  onValueChange={(value) =>
                    setCreateForm({ ...createForm, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER</SelectItem>
                    <SelectItem value="DEVELOPER">DEVELOPER</SelectItem>
                    <SelectItem value="VIEWER">VIEWER</SelectItem>
                    <SelectItem value="ADMIN">ADMIN</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="create-enabled">Enabled</Label>
                <Switch
                  id="create-enabled"
                  checked={createForm.enabled}
                  onCheckedChange={(checked) =>
                    setCreateForm({ ...createForm, enabled: checked })
                  }
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="create-2fa">2FA Enabled</Label>
                <Switch
                  id="create-2fa"
                  checked={createForm.twoFactorEnabled}
                  onCheckedChange={(checked) =>
                    setCreateForm({ ...createForm, twoFactorEnabled: checked })
                  }
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={
                    isCreating || 
                    !createForm.username.trim() || 
                    !createForm.email.trim() || 
                    !createForm.password.trim() ||
                    createForm.password.length < 6 ||
                    createForm.username.length < 3
                  }
                >
                  {isCreating ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create"
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline">
              <UserPlus className="w-4 h-4 mr-2" />
              Invite User
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Invite New User</DialogTitle>
              <DialogDescription>
                Send an invitation email to a new user
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleInviteUser} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invite-email">Email Address *</Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={inviteForm.email}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, email: e.target.value })
                  }
                  required
                  placeholder="user@company.com"
                />
                <p className="text-xs text-muted-foreground">
                  The user will receive an invitation link
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-role">Assign Role *</Label>
                <Select
                  value={inviteForm.role}
                  onValueChange={(value) =>
                    setInviteForm({ ...inviteForm, role: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">USER - Standard access (Recommended)</SelectItem>
                    <SelectItem value="DEVELOPER">DEVELOPER - Full access except users</SelectItem>
                    <SelectItem value="VIEWER">VIEWER - Read-only access</SelectItem>
                    <SelectItem value="ADMIN">ADMIN - Full system access</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-fullName">Full Name</Label>
                <Input
                  id="invite-fullName"
                  value={inviteForm.fullName}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, fullName: e.target.value })
                  }
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-message">Personal Message (optional)</Label>
                <Textarea
                  id="invite-message"
                  value={inviteForm.personalMessage}
                  onChange={(e) =>
                    setInviteForm({ ...inviteForm, personalMessage: e.target.value })
                  }
                  placeholder="This will be included in the invitation email"
                  rows={3}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsInviteDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={
                    isInviting || 
                    !inviteForm.email.trim() ||
                    !inviteForm.email.includes("@")
                  }
                >
                  {isInviting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Send Invitation
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
            </div>
          </div>

      {/* Search and Bulk Actions */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 flex-1">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search users by username, email, or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="max-w-md"
              />
            </div>
            <div className="flex items-center gap-2">
              {selectedUserIds.size > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => openDeleteDialog("bulk")}
                  disabled={isDeleting}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Selected ({selectedUserIds.size})
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => openDeleteDialog("all")}
                disabled={isDeleting || users.length === 0 || (currentUser && users.length === 1)}
                title={currentUser && users.length === 1 ? "Cannot delete all users (you are the only user)" : "Delete all users except yourself"}
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete All
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Users ({users.length})</CardTitle>
          <CardDescription>Manage user accounts and permissions</CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No users found
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">
                    <Checkbox
                      checked={(() => {
                        const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
                        const selectableUsers = users.filter(u => {
                          const isCurrentUser = currentUser && u.id === currentUser.id
                          const isFirstAdmin = u.isFirstAdmin === true
                          return !isCurrentUser && (currentUserIsFirstAdmin || !isFirstAdmin)
                        })
                        return selectedUserIds.size > 0 && selectedUserIds.size === selectableUsers.length
                      })()}
                      onCheckedChange={toggleSelectAll}
                      disabled={(() => {
                        const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
                        const selectableUsers = users.filter(u => {
                          const isCurrentUser = currentUser && u.id === currentUser.id
                          const isFirstAdmin = u.isFirstAdmin === true
                          return !isCurrentUser && (currentUserIsFirstAdmin || !isFirstAdmin)
                        })
                        return selectableUsers.length === 0
                      })()}
                    />
                  </TableHead>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>2FA</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isCurrentUser = currentUser && user.id === currentUser.id
                  const isSelected = selectedUserIds.has(user.id)
                  const isFirstAdmin = user.isFirstAdmin === true
                  const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
                  
                  // Other admins cannot interact with the first admin
                  const canModifyFirstAdmin = !isFirstAdmin || currentUserIsFirstAdmin || isCurrentUser
                  
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleUserSelection(user.id)}
                          disabled={isCurrentUser || (isFirstAdmin && !currentUserIsFirstAdmin)}
                        />
                      </TableCell>
                      <TableCell className="font-medium">
                        {user.username}
                        {isCurrentUser && (
                          <Badge variant="outline" className="ml-2 text-xs">You</Badge>
                        )}
                        {isFirstAdmin && !isCurrentUser && (
                          <Badge variant="secondary" className="ml-2 text-xs">First Admin</Badge>
                        )}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{user.fullName || "-"}</TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {user.roles?.map((role) => (
                            <Badge key={role} variant="secondary">
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.enabled ? "default" : "destructive"}>
                          {user.enabled ? "Active" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.twoFactorEnabled ? "default" : "outline"}>
                          {user.twoFactorEnabled ? "Enabled" : "Disabled"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {canModifyFirstAdmin ? (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(user)}
                                disabled={!currentUserIsFirstAdmin && isCurrentUser}
                                title={
                                  isFirstAdmin && !isCurrentUser
                                    ? "First admin can only be modified by themselves"
                                    : !currentUserIsFirstAdmin && isCurrentUser
                                    ? "You cannot modify your own roles. Only the first admin can modify their own roles."
                                    : "Edit user"
                                }
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedUser(user)
                                  setIsPasswordDialogOpen(true)
                                }}
                                title="Reset password"
                              >
                                <Lock className="w-4 h-4" />
                              </Button>
                              {user.twoFactorEnabled && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleReset2FA(user.id)}
                                  title={
                                    user.canReset2FADirectly === false
                                      ? "Request 2FA Reset (3 attempts reached)"
                                      : "Reset 2FA"
                                  }
                                >
                                  <Shield className="w-4 h-4" />
                                  {user.canReset2FADirectly === false && (
                                    <span className="ml-1 text-xs">⚠️</span>
                                  )}
                                </Button>
                              )}
                              {!isCurrentUser && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => openDeleteDialog("single", user)}
                                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                  title="Delete user"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Protected
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="requests" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Role Change Requests</h2>
              <p className="text-muted-foreground">
                Review and manage role change requests from users
              </p>
            </div>
            <Button
              variant="outline"
              onClick={fetchRoleRequests}
              disabled={isLoadingRequests}
            >
              <Loader2 className={`w-4 h-4 mr-2 ${isLoadingRequests ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>

          {isLoadingRequests ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : roleRequests.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">No role requests found</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {roleRequests.map((request) => (
                <Card key={request.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{request.username}</h3>
                          <Badge
                            variant={
                              request.status === "PENDING"
                                ? "default"
                                : request.status === "APPROVED"
                                ? "default"
                                : "destructive"
                            }
                          >
                            {request.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{request.email}</p>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium">Current:</span>
                          <Badge variant="outline">{request.currentRole}</Badge>
                          <span className="mx-2">→</span>
                          <span className="font-medium">Requested:</span>
                          <Badge variant="secondary">{request.requestedRole}</Badge>
                        </div>
                        {request.reason && (
                          <div className="mt-2 p-3 bg-muted rounded-lg">
                            <p className="text-sm font-medium mb-1">Reason:</p>
                            <p className="text-sm text-muted-foreground">{request.reason}</p>
                          </div>
                        )}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <span>
                            Requested: {new Date(request.requestedAt).toLocaleString()}
                          </span>
                          {request.reviewedAt && (
                            <span>
                              Reviewed: {new Date(request.reviewedAt).toLocaleString()}
                            </span>
                          )}
                          {request.reviewedBy && (
                            <span>By: {request.reviewedBy}</span>
                          )}
                        </div>
                        {request.adminNotes && (
                          <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                            <p className="text-sm font-medium mb-1">Admin Notes:</p>
                            <p className="text-sm">{request.adminNotes}</p>
                          </div>
                        )}
                      </div>
                      {request.status === "PENDING" && (
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              console.log("Approve button clicked - Request object:", request)
                              console.log("Approve button clicked - Request ID:", request.id)
                              if (!request.id) {
                                console.error("Approve button - Request missing ID!", request)
                                toast({
                                  title: "Error",
                                  description: "Request ID is missing. Please refresh the page.",
                                  variant: "destructive",
                                })
                                return
                              }
                              setSelectedRequest(request)
                              setIsApproveDialogOpen(true)
                            }}
                          >
                            <CheckCircle2 className="w-4 h-4 mr-2" />
                            Approve
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              console.log("Deny button clicked - Request object:", request)
                              console.log("Deny button clicked - Request ID:", request.id)
                              if (!request.id) {
                                console.error("Deny button - Request missing ID!", request)
                                toast({
                                  title: "Error",
                                  description: "Request ID is missing. Please refresh the page.",
                                  variant: "destructive",
                                })
                                return
                              }
                              setSelectedRequest(request)
                              setIsDenyDialogOpen(true)
                            }}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Deny
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* 2FA Reset Requests Tab (First Admin Only) */}
        {currentUser && currentUser.isFirstAdmin && (
          <TabsContent value="2fa-reset-requests" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>2FA Reset Requests</CardTitle>
                <CardDescription>
                  Review and approve/deny 2FA reset requests from users who have reached the 3-attempt limit
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading2FAResetRequests ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                  </div>
                ) : twoFactorResetRequests.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No pending 2FA reset requests
                  </div>
                ) : (
                  <div className="space-y-4">
                    {twoFactorResetRequests.map((request) => (
                      <Card key={request.id}>
                        <CardContent className="pt-6">
                          <div className="flex items-start justify-between">
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{request.username}</Badge>
                                <span className="text-sm text-muted-foreground">{request.email}</span>
                              </div>
                              <div className="text-sm">
                                <strong>Reason:</strong>
                                <p className="mt-1 text-muted-foreground">{request.reason}</p>
                              </div>
                              <div className="text-xs text-muted-foreground">
                                Requested: {new Date(request.requestedAt).toLocaleString()}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="default"
                                size="sm"
                                onClick={() => {
                                  setSelected2FAResetRequest(request)
                                  setIs2FAResetApproveDialogOpen(true)
                                }}
                              >
                                <CheckCircle2 className="w-4 h-4 mr-2" />
                                Approve
                              </Button>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  setSelected2FAResetRequest(request)
                                  setIs2FAResetDenyDialogOpen(true)
                                }}
                              >
                                <XCircle className="w-4 h-4 mr-2" />
                                Deny
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>

      {/* 2FA Reset Request Dialog */}
      <Dialog open={is2FAResetRequestDialogOpen} onOpenChange={setIs2FAResetRequestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request 2FA Reset</DialogTitle>
            <DialogDescription>
              You have reached the maximum number of direct 2FA reset attempts (3). Please provide a reason for requesting a reset. The first admin will review your request.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {userFor2FAReset && (
              <div className="space-y-2">
                <Label>User</Label>
                <p className="text-sm text-muted-foreground">
                  {userFor2FAReset.username} ({userFor2FAReset.email})
                </p>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="reset-reason">Reason *</Label>
              <Textarea
                id="reset-reason"
                value={resetRequestReason}
                onChange={(e) => setResetRequestReason(e.target.value)}
                placeholder="Please explain why you need to reset 2FA (minimum 10 characters)..."
                rows={4}
                minLength={10}
                maxLength={500}
              />
              <p className="text-xs text-muted-foreground">
                {resetRequestReason.length}/500 characters (minimum 10 required)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIs2FAResetRequestDialogOpen(false)
                setResetRequestReason("")
                setUserFor2FAReset(null)
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRequest2FAReset}
              disabled={isSubmittingResetRequest || resetRequestReason.trim().length < 10}
            >
              {isSubmittingResetRequest ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4 mr-2" />
                  Submit Request
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve 2FA Reset Request Dialog */}
      <Dialog open={is2FAResetApproveDialogOpen} onOpenChange={setIs2FAResetApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve 2FA Reset Request</DialogTitle>
            <DialogDescription>
              This will reset 2FA for {selected2FAResetRequest?.username} and send them an email notification.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIs2FAResetApproveDialogOpen(false)
                setSelected2FAResetRequest(null)
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleApprove2FAReset}
              disabled={isProcessing2FAResetRequest}
            >
              {isProcessing2FAResetRequest ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve & Reset 2FA
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deny 2FA Reset Request Dialog */}
      <Dialog open={is2FAResetDenyDialogOpen} onOpenChange={setIs2FAResetDenyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deny 2FA Reset Request</DialogTitle>
            <DialogDescription>
              Provide a reason for denying this request. {selected2FAResetRequest?.username} will receive an email notification.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="deny-reason">Reason *</Label>
              <Textarea
                id="deny-reason"
                value={deny2FAResetReason}
                onChange={(e) => setDeny2FAResetReason(e.target.value)}
                placeholder="Please provide a reason for denying this request..."
                rows={4}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIs2FAResetDenyDialogOpen(false)
                setDeny2FAResetReason("")
                setSelected2FAResetRequest(null)
              }}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeny2FAReset}
              disabled={isProcessing2FAResetRequest || !deny2FAResetReason.trim()}
            >
              {isProcessing2FAResetRequest ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Deny Request
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User: {selectedUser?.username}</DialogTitle>
            <DialogDescription>
              Update user roles, status, and 2FA settings
            </DialogDescription>
          </DialogHeader>
          {selectedUser && (() => {
            const isFirstAdmin = selectedUser.isFirstAdmin === true
            const currentUserIsFirstAdmin = currentUser && users.find(u => u.id === currentUser.id)?.isFirstAdmin === true
            const isCurrentUser = currentUser && selectedUser.id === currentUser.id
            const canModifyFirstAdmin = !isFirstAdmin || currentUserIsFirstAdmin || isCurrentUser
            
            return (
              <div className="space-y-4">
                {isFirstAdmin && !canModifyFirstAdmin && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      The first admin can only be modified by themselves. Other admins do not have access to modify the first admin.
                    </AlertDescription>
                  </Alert>
                )}
                <div className="space-y-2">
                  <Label>Roles</Label>
                  {isFirstAdmin && !canModifyFirstAdmin && (
                    <p className="text-xs text-muted-foreground">
                      The first admin's roles cannot be modified by other users.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {["USER", "DEVELOPER", "VIEWER", "ADMIN"].map((role) => (
                      <Button
                        key={role}
                        type="button"
                        variant={
                          editForm.roles.includes(role) ? "default" : "outline"
                        }
                        size="sm"
                        disabled={isFirstAdmin && !canModifyFirstAdmin}
                        onClick={() => {
                          if (isFirstAdmin && !canModifyFirstAdmin) {
                            toast({
                              title: "Access Denied",
                              description: "The first admin's roles cannot be modified by other users.",
                              variant: "destructive",
                            })
                            return
                          }
                          if (editForm.roles.includes(role)) {
                            setEditForm({
                              ...editForm,
                              roles: editForm.roles.filter((r) => r !== role),
                            })
                          } else {
                            setEditForm({
                              ...editForm,
                              roles: [...editForm.roles, role],
                            })
                          }
                        }}
                      >
                        {role}
                      </Button>
                    ))}
                  </div>
                </div>
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <Label>Account Enabled</Label>
                  {selectedUser?.isFirstAdmin && currentUser && selectedUser.id === currentUser.id && (
                    <p className="text-xs text-muted-foreground">
                      The first admin cannot disable their own account
                    </p>
                  )}
                  {isFirstAdmin && !canModifyFirstAdmin && (
                    <p className="text-xs text-muted-foreground">
                      The first admin's account status cannot be modified by other users
                    </p>
                  )}
                </div>
                <Switch
                  checked={editForm.enabled}
                  disabled={isFirstAdmin && !canModifyFirstAdmin || (selectedUser?.isFirstAdmin && currentUser && selectedUser.id === currentUser.id && !editForm.enabled)}
                  onCheckedChange={(checked) => {
                    if (isFirstAdmin && !canModifyFirstAdmin) {
                      toast({
                        title: "Access Denied",
                        description: "The first admin's account status cannot be modified by other users.",
                        variant: "destructive",
                      })
                      return
                    }
                    // Prevent disabling if user is first admin and it's their own account
                    if (!checked && selectedUser?.isFirstAdmin && currentUser && selectedUser.id === currentUser.id) {
                      toast({
                        title: "Cannot Disable Account",
                        description: "The first admin cannot disable their own account. This ensures system security and prevents lockout.",
                        variant: "destructive",
                      })
                      return
                    }
                    setEditForm({ ...editForm, enabled: checked })
                  }}
                />
              </div>
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-1">
                  <Label>2FA Enabled</Label>
                  {isFirstAdmin && !canModifyFirstAdmin && (
                    <p className="text-xs text-muted-foreground">
                      The first admin's 2FA settings cannot be modified by other users
                    </p>
                  )}
                </div>
                <Switch
                  checked={editForm.twoFactorEnabled}
                  disabled={isFirstAdmin && !canModifyFirstAdmin}
                  onCheckedChange={(checked) => {
                    if (isFirstAdmin && !canModifyFirstAdmin) {
                      toast({
                        title: "Access Denied",
                        description: "The first admin's 2FA settings cannot be modified by other users.",
                        variant: "destructive",
                      })
                      return
                    }
                    setEditForm({ ...editForm, twoFactorEnabled: checked })
                  }}
                />
              </div>
            </div>
            )
          })()}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateUser} 
              disabled={
                isSaving || 
                (editForm.roles && editForm.roles.length === 0)
              }
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password: {selectedUser?.username}</DialogTitle>
            <DialogDescription>
              Set a new password for this user
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password (min 6 characters)"
                minLength={6}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsPasswordDialogOpen(false)
                setNewPassword("")
              }}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleResetPassword} 
              disabled={
                isResettingPassword || 
                !newPassword.trim() || 
                newPassword.length < 6
              }
            >
              {isResettingPassword ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Resetting...
                </>
              ) : (
                "Reset Password"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Request Dialog */}
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve Role Request</DialogTitle>
            <DialogDescription>
              Approve the role change request for {selectedRequest?.username}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <p className="text-sm">
                  <strong>User:</strong> {selectedRequest.username} ({selectedRequest.email})
                </p>
                <p className="text-sm">
                  <strong>Current Role:</strong> {selectedRequest.currentRole}
                </p>
                <p className="text-sm">
                  <strong>Requested Role:</strong> {selectedRequest.requestedRole}
                </p>
              </div>
              {selectedRequest.reason && (
                <div className="p-4 bg-muted rounded-lg">
                  <p className="text-sm font-medium mb-2">Reason:</p>
                  <p className="text-sm text-muted-foreground">{selectedRequest.reason}</p>
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="approve-notes">Admin Notes (optional)</Label>
                <Textarea
                  id="approve-notes"
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                  placeholder="Add any notes about this approval..."
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsApproveDialogOpen(false)
                setApproveNotes("")
                setSelectedRequest(null)
              }}
            >
              Cancel
            </Button>
            <Button onClick={handleApproveRequest} disabled={isProcessingRequest}>
              {isProcessingRequest ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Approving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  Approve Request
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Deny Request Dialog */}
      <Dialog open={isDenyDialogOpen} onOpenChange={setIsDenyDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Deny Role Request</DialogTitle>
            <DialogDescription>
              Deny the role change request for {selectedRequest?.username}
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <p className="text-sm">
                  <strong>User:</strong> {selectedRequest.username} ({selectedRequest.email})
                </p>
                <p className="text-sm">
                  <strong>Requested:</strong> {selectedRequest.currentRole} → {selectedRequest.requestedRole}
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="deny-reason">Reason for Denial *</Label>
                <Textarea
                  id="deny-reason"
                  value={denyReason}
                  onChange={(e) => setDenyReason(e.target.value)}
                  placeholder="Please provide a reason for denying this request..."
                  rows={4}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  This reason will be shared with the user
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsDenyDialogOpen(false)
                setDenyReason("")
                setSelectedRequest(null)
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleDenyRequest}
              disabled={
                isProcessingRequest || 
                !denyReason.trim() || 
                denyReason.trim().length < 3
              }
              variant="destructive"
            >
              {isProcessingRequest ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Denying...
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 mr-2" />
                  Deny Request
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deleteMode === "single" && "Delete User"}
              {deleteMode === "bulk" && "Delete Selected Users"}
              {deleteMode === "all" && "Delete All Users"}
            </DialogTitle>
            <DialogDescription>
              {deleteMode === "single" && userToDelete && (
                <>Are you sure you want to delete user <strong>{userToDelete.username}</strong>? This action cannot be undone.</>
              )}
              {deleteMode === "bulk" && (
                <>Are you sure you want to delete {selectedUserIds.size} selected user(s)? This action cannot be undone.</>
              )}
              {deleteMode === "all" && (
                <>Are you sure you want to delete all users except yourself? This action cannot be undone. You will not be able to delete yourself.</>
              )}
            </DialogDescription>
          </DialogHeader>
          <Alert className="mt-4">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {deleteMode === "single" && "This will permanently delete the user account and all associated data."}
              {deleteMode === "bulk" && "This will permanently delete all selected user accounts and their associated data."}
              {deleteMode === "all" && "This will permanently delete all user accounts except your own. You cannot delete yourself."}
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false)
                setUserToDelete(null)
              }}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (deleteMode === "single") {
                  handleDeleteUser()
                } else if (deleteMode === "bulk") {
                  handleBulkDelete()
                } else {
                  handleDeleteAll()
                }
              }}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function AdminPage() {
  return (
    <RouteGuard requireAdmin>
      <AdminPageContent />
    </RouteGuard>
  )
}

