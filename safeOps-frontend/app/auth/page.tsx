"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { AuthLayout } from "@/components/auth/auth-layout"
import { LoginForm } from "@/components/auth/login-form"
import { RegisterForm } from "@/components/auth/register-form"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { LanguageSwitcher } from "@/components/language-switcher"
import { ThemeToggle } from "@/components/theme-toggle"

export default function AuthPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("login")

  useEffect(() => {
    // Check if user has token first - if yes, skip setup check
    const token = localStorage.getItem("token")
    if (token) {
      console.log("Auth page - Token exists, skipping setup check")
      return
    }
    
    // No token - check if setup is needed
    const checkSetup = async () => {
      try {
        console.log("Auth page - No token, checking setup status")
        const response = await fetch("/api/setup/check")
        const data = await response.json()
        
        if (data.needsSetup === true) {
          // Redirect to setup if needed - use hard redirect
          console.log("Auth page - Setup needed, redirecting to /setup")
          window.location.href = "/setup"
        }
      } catch (error) {
        console.error("Auth page - Setup check error:", error)
      }
    }

    checkSetup()
  }, [router])

  // Redirect to register page when register tab is selected
  useEffect(() => {
    if (activeTab === "register") {
      router.push("/register")
    }
  }, [activeTab, router])

  return (
    <AuthLayout>
      <div className="w-full space-y-6">
        {/* Header with back button and controls */}
        <div className="flex items-center justify-between">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Home
            </Button>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-8 rounded-full bg-muted/60 p-1">
            <TabsTrigger
              value="login"
              className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-full transition-all"
            >
              Login
            </TabsTrigger>
            <TabsTrigger
              value="register"
              className="data-[state=active]:bg-background data-[state=active]:shadow-sm rounded-full transition-all"
            >
              Register
            </TabsTrigger>
          </TabsList>

          <TabsContent value="login">
            <LoginForm />
          </TabsContent>

          <TabsContent value="register">
            <RegisterForm />
          </TabsContent>
        </Tabs>
      </div>
    </AuthLayout>
  )
}
