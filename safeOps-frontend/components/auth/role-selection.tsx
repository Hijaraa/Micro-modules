"use client"

import { useState } from "react"
import { Code, User, Eye, CheckCircle2, ArrowRight } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type RoleType = "DEVELOPER" | "USER" | "VIEWER"

interface RoleOption {
  value: RoleType
  title: string
  description: string
  icon: React.ReactNode
  features: string[]
  badge?: string
}

const roles: RoleOption[] = [
  {
    value: "DEVELOPER",
    title: "Developer",
    description: "Full access to logs, webhooks, and CI/CD integrations",
    icon: <Code className="w-8 h-8" />,
    features: [
      "Collect logs from GitHub, GitLab, Jenkins",
      "Configure webhooks and integrations",
      "Upload and manage logs",
      "Delete logs and manage data",
      "View statistics and analytics",
    ],
    badge: "Most Popular",
  },
  {
    value: "USER",
    title: "User",
    description: "Standard access to view and upload logs",
    icon: <User className="w-8 h-8" />,
    features: [
      "View logs and statistics",
      "Upload logs manually",
      "Manage your own account",
      "Request role upgrades",
    ],
  },
  {
    value: "VIEWER",
    title: "Viewer",
    description: "Read-only access to logs and statistics",
    icon: <Eye className="w-8 h-8" />,
    features: [
      "View logs and statistics",
      "Read-only access",
      "No modifications allowed",
      "Perfect for stakeholders",
    ],
  },
]

interface RoleSelectionProps {
  onSelect: (role: RoleType) => void
  selectedRole?: RoleType
}

export function RoleSelection({ onSelect, selectedRole }: RoleSelectionProps) {
  return (
    <div className="w-full max-w-6xl mx-auto space-y-8">
      <div className="text-center space-y-3">
        <h2 className="text-4xl md:text-5xl font-bold text-foreground">Choose Your Role</h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Select the role that best matches your needs. You can request a role change later.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {roles.map((role) => {
          const isSelected = selectedRole === role.value
          return (
            <Card
              key={role.value}
              className={cn(
                "cursor-pointer transition-all duration-300 hover:shadow-xl border-2 h-full flex flex-col",
                isSelected
                  ? "border-primary bg-primary/5 shadow-xl scale-[1.02] ring-2 ring-primary/20"
                  : "border-border hover:border-primary/50 hover:shadow-lg"
              )}
              onClick={() => onSelect(role.value)}
            >
              <CardHeader className="relative pb-4">
                {role.badge && (
                  <Badge className="absolute -top-3 right-4 bg-primary text-primary-foreground shadow-md">
                    {role.badge}
                  </Badge>
                )}
                <div className="flex items-center justify-center w-20 h-20 rounded-xl bg-primary/10 text-primary mb-6 mx-auto shadow-sm">
                  {role.icon}
                </div>
                <CardTitle className="text-center text-2xl font-bold mb-2">{role.title}</CardTitle>
                <CardDescription className="text-center text-base">{role.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <ul className="space-y-3 flex-1 mb-6">
                  {role.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                      <span className="text-sm text-muted-foreground leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-4 border-t border-border">
                  <Button
                    className={cn(
                      "w-full text-base py-6",
                      isSelected
                        ? "bg-primary text-primary-foreground hover:opacity-90"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    )}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSelect(role.value)
                    }}
                  >
                    {isSelected ? (
                      <>
                        Continue with {role.title}
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </>
                    ) : (
                      `Select ${role.title}`
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

