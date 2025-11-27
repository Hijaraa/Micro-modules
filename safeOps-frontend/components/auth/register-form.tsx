"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

/**
 * RegisterForm component - redirects to /register page for role selection
 * This component is kept for backward compatibility but immediately redirects
 */
export function RegisterForm() {
  const router = useRouter()
  
  useEffect(() => {
    // Immediately redirect to role selection page
    router.push("/register")
  }, [router])
  
  return (
    <div className="space-y-6">
      <div className="text-center py-8">
        <p className="text-muted-foreground">Redirecting to role selection...</p>
      </div>
    </div>
  )
}
