"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  Github, 
  Gitlab, 
  Server, 
  BarChart3, 
  Shield, 
  Zap, 
  ArrowRight, 
  CheckCircle2,
  Sparkles
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { t, getLanguage } from "@/lib/i18n"

export default function LandingPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return null
  }

  const features = [
    {
      icon: BarChart3,
      title: t("landing.features.centralized.title"),
      description: t("landing.features.centralized.desc"),
      color: "text-blue-500"
    },
    {
      icon: Zap,
      title: t("landing.features.realtime.title"),
      description: t("landing.features.realtime.desc"),
      color: "text-yellow-500"
    },
    {
      icon: Sparkles,
      title: t("landing.features.analysis.title"),
      description: t("landing.features.analysis.desc"),
      color: "text-purple-500"
    },
    {
      icon: Shield,
      title: t("landing.features.security.title"),
      description: t("landing.features.security.desc"),
      color: "text-green-500"
    }
  ]

  const platforms = [
    { name: "GitHub Actions", icon: Github, color: "text-purple-500" },
    { name: "GitLab CI", icon: Gitlab, color: "text-orange-500" },
    { name: "Jenkins", icon: Server, color: "text-blue-500" }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">SafeOps LogMiner</span>
            </div>
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />
              <Button
                variant="ghost"
                onClick={() => router.push("/auth")}
                className="text-foreground hover:bg-muted"
              >
                {t("landing.signIn")}
              </Button>
              <Button
                onClick={() => router.push("/auth")}
                className="bg-primary text-primary-foreground hover:opacity-90"
              >
                {t("landing.getStarted")}
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center space-y-8 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
              <Sparkles className="w-4 h-4" />
              <span>Intelligent CI/CD Log Management</span>
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold text-foreground leading-tight">
              {t("landing.title")}
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {t("landing.subtitle")}
            </p>
            
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {t("landing.description")}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button
                size="lg"
                onClick={() => router.push("/auth")}
                className="bg-primary text-primary-foreground hover:opacity-90 text-lg px-8 py-6 h-auto group"
              >
                {t("landing.getStarted")}
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => router.push("/auth")}
                className="border-border text-foreground hover:bg-muted text-lg px-8 py-6 h-auto"
              >
                {t("landing.signIn")}
              </Button>
            </div>

            {/* Platform Icons */}
            <div className="flex items-center justify-center gap-8 pt-8">
              {platforms.map((platform) => {
                const Icon = platform.icon
                return (
                  <div key={platform.name} className="flex flex-col items-center gap-2">
                    <div className={`w-12 h-12 rounded-lg bg-muted flex items-center justify-center ${platform.color}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-sm text-muted-foreground">{platform.name}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              {t("landing.features.title")}
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => {
              const Icon = feature.icon
              return (
                <Card 
                  key={index}
                  className="border-border bg-card shadow-sm hover:shadow-md transition-shadow group"
                >
                  <CardContent className="p-6">
                    <div className={`w-12 h-12 rounded-lg bg-muted flex items-center justify-center mb-4 ${feature.color} group-hover:scale-110 transition-transform`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-semibold text-foreground mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-4xl">
          <Card className="border-border bg-gradient-to-br from-primary/10 to-primary/5 shadow-lg">
            <CardContent className="p-12 text-center space-y-6">
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                {t("landing.cta.title")}
              </h2>
              <p className="text-lg text-muted-foreground">
                {t("landing.cta.subtitle")}
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Button
                  size="lg"
                  onClick={() => router.push("/auth")}
                  className="bg-primary text-primary-foreground hover:opacity-90 text-lg px-8 py-6 h-auto"
                >
                  {t("landing.signUp")}
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 py-8 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-sm text-muted-foreground">SafeOps LogMiner © 2025</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link href="/auth" className="hover:text-foreground transition-colors">
                {t("landing.signIn")}
              </Link>
              <Link href="/auth" className="hover:text-foreground transition-colors">
                {t("landing.signUp")}
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
