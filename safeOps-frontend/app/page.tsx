"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { 
  ArrowRight,
  Shield,
  Zap,
  BarChart3,
  Lock,
  Search,
  Activity,
  Users,
  CheckCircle2,
  Server,
  FileText,
  GitBranch
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"

export default function LandingPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [isCheckingSetup, setIsCheckingSetup] = useState(true)
  const [scrollY, setScrollY] = useState(0)

  useEffect(() => {
    setMounted(true)
    
    // Check if user has token first - if yes, skip setup check
    const token = localStorage.getItem("token")
    if (token) {
      setIsCheckingSetup(false)
      return
    }
    
    // No token - check if setup is needed
    const checkSetup = async () => {
      try {
        const response = await fetch("/api/setup/check", {
          cache: "no-store",
        })
        const data = await response.json()
        
        if (data.needsSetup === true) {
          window.location.href = "/setup"
          return
        }
      } catch (error) {
        window.location.href = "/setup"
      } finally {
        setIsCheckingSetup(false)
      }
    }

    checkSetup()
    
    // Handle scroll for parallax effects
    const handleScroll = () => {
      setScrollY(window.scrollY)
    }
    window.addEventListener("scroll", handleScroll)

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  if (!mounted || isCheckingSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-black">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-gray-300 border-t-gray-900 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-gray-100">
      {/* Navigation - Apple Style */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 dark:bg-black/80 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex items-center justify-between h-14">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-semibold tracking-tight">SafeOps</span>
            </Link>
            
            <div className="hidden md:flex items-center gap-8 text-sm">
              <Link href="#features" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
                Features
              </Link>
              <Link href="#security" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
                Security
              </Link>
              <Link href="#integrations" className="hover:text-gray-600 dark:hover:text-gray-400 transition-colors">
                Integrations
              </Link>
            </div>
            
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <ThemeToggle />
              <Button
                variant="ghost"
                onClick={() => router.push("/auth")}
                className="text-sm hover:bg-gray-100 dark:hover:bg-gray-900"
              >
                Sign In
              </Button>
              <Button
                onClick={() => router.push("/register")}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-6"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Apple Style */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto text-center">
          {/* Badge */}
          <div className="mb-6 animate-fade-up">
            <span className="inline-block px-4 py-1.5 text-sm font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 rounded-full">
              LogMiner Platform
            </span>
          </div>
          
          {/* Main Headline */}
          <h1 className="text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-6 animate-fade-up animation-delay-100">
            SafeOps
            <br />
            <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
              LogMiner
            </span>
          </h1>
          
          {/* Subheadline */}
          <p className="text-2xl md:text-3xl lg:text-4xl font-semibold text-gray-600 dark:text-gray-400 mb-4 max-w-3xl mx-auto animate-fade-up animation-delay-200">
            Powerful log management.
            <br />
            <span className="text-gray-900 dark:text-gray-100">Simplified for teams.</span>
          </p>
          
          {/* Description */}
          <p className="text-xl text-gray-500 dark:text-gray-500 max-w-2xl mx-auto mb-12 animate-fade-up animation-delay-300">
            Collect, analyze, and monitor logs from all your applications in one unified platform. 
            Built for developers, trusted by teams.
          </p>
          
          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16 animate-fade-up animation-delay-400">
            <Button
              size="lg"
              onClick={() => router.push("/register")}
              className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-8 py-6 h-auto rounded-full shadow-lg hover:shadow-xl transition-all"
            >
              Get Started
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => router.push("/auth")}
              className="border-2 border-gray-300 dark:border-gray-700 text-lg px-8 py-6 h-auto rounded-full hover:bg-gray-50 dark:hover:bg-gray-900 transition-all"
            >
              Sign In
            </Button>
          </div>

          {/* Hero Visual - Placeholder for product image */}
          <div className="relative max-w-6xl mx-auto animate-fade-up animation-delay-500">
            <div 
              className="relative w-full h-[500px] md:h-[600px] rounded-3xl overflow-hidden bg-gradient-to-br from-blue-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-gray-800 dark:to-gray-900 shadow-2xl"
              style={{
                transform: `translateY(${scrollY * 0.3}px)`,
                transition: 'transform 0.1s ease-out'
              }}
            >
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center space-y-4">
                  <div className="w-32 h-32 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center shadow-2xl">
                    <BarChart3 className="w-16 h-16 text-white" />
                  </div>
                  <p className="text-gray-600 dark:text-gray-400 text-lg">Dashboard Preview</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features - Apple Style */}
      <section className="py-32 px-6 bg-gray-50 dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-5xl md:text-6xl font-bold tracking-tight mb-4">
              Powerful features.
              <br />
              <span className="text-gray-600 dark:text-gray-400">Intuitive design.</span>
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                icon: Search,
                title: "Smart Search",
                description: "Find logs instantly with powerful full-text search and filtering."
              },
              {
                icon: Activity,
                title: "Real-time Monitoring",
                description: "Monitor your applications in real-time with live log streaming."
              },
              {
                icon: Shield,
                title: "Enterprise Security",
                description: "Bank-level encryption and role-based access control."
              },
              {
                icon: Zap,
                title: "Lightning Fast",
                description: "Process millions of logs per second with optimized performance."
              }
            ].map((feature, index) => (
              <div 
                key={index}
                className="text-center space-y-4 animate-fade-up"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center mb-4">
                  <feature.icon className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-2xl font-semibold">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-lg leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Showcase - Apple Style */}
      <section className="py-32 px-6" id="features">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-32">
            <div className="space-y-6">
              <h2 className="text-5xl md:text-6xl font-bold tracking-tight">
                Collect logs from
                <br />
                <span className="text-gray-600 dark:text-gray-400">anywhere.</span>
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed">
                Connect your applications, servers, and services in minutes. 
                Support for all major platforms and frameworks.
              </p>
              <ul className="space-y-4">
                {[
                  "REST API integration",
                  "Webhook support",
                  "File-based collection",
                  "Docker & Kubernetes"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-lg">
                    <CheckCircle2 className="w-6 h-6 text-blue-600 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative h-[400px] rounded-3xl bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 overflow-hidden shadow-2xl">
              <div className="absolute inset-0 flex items-center justify-center">
                <Server className="w-32 h-32 text-blue-600 opacity-50" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="relative h-[400px] rounded-3xl bg-gradient-to-br from-purple-50 to-blue-50 dark:from-gray-800 dark:to-gray-900 overflow-hidden shadow-2xl order-2 lg:order-1">
              <div className="absolute inset-0 flex items-center justify-center">
                <BarChart3 className="w-32 h-32 text-purple-600 opacity-50" />
              </div>
            </div>
            <div className="space-y-6 order-1 lg:order-2">
              <h2 className="text-5xl md:text-6xl font-bold tracking-tight">
                Analyze with
                <br />
                <span className="text-gray-600 dark:text-gray-400">intelligence.</span>
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-400 leading-relaxed">
                Powerful analytics and visualization tools to understand your data. 
                Create custom dashboards and reports.
              </p>
              <ul className="space-y-4">
                {[
                  "Advanced query builder",
                  "Custom dashboards",
                  "Alert rules & notifications",
                  "Export & reporting"
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3 text-lg">
                    <CheckCircle2 className="w-6 h-6 text-purple-600 flex-shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section - Apple Style */}
      <section className="py-32 px-6 bg-gray-50 dark:bg-gray-950" id="security">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            Security built in.
            <br />
            <span className="text-gray-600 dark:text-gray-400">Not bolted on.</span>
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto mb-16">
            Enterprise-grade security features to protect your data and comply with regulations.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-5xl mx-auto">
            {[
              {
                icon: Lock,
                title: "End-to-End Encryption",
                description: "All data encrypted in transit and at rest"
              },
              {
                icon: Users,
                title: "Role-Based Access",
                description: "Fine-grained permissions and access control"
              },
              {
                icon: Shield,
                title: "Compliance Ready",
                description: "SOC 2, GDPR, and HIPAA compliant"
              }
            ].map((item, index) => (
              <div key={index} className="space-y-4">
                <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
                  <item.icon className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-2xl font-semibold">{item.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-lg">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations - Apple Style */}
      <section className="py-32 px-6" id="integrations">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-5xl md:text-6xl font-bold tracking-tight mb-4">
              Works with your
              <br />
              <span className="text-gray-600 dark:text-gray-400">existing tools.</span>
            </h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">
              Integrate with popular platforms and services you already use.
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-8">
            {[
              { name: "GitHub", icon: GitBranch },
              { name: "GitLab", icon: GitBranch },
              { name: "Docker", icon: Server },
              { name: "Kubernetes", icon: Server },
              { name: "AWS", icon: Server },
              { name: "Azure", icon: Server }
            ].map((integration, index) => (
              <div 
                key={index}
                className="flex flex-col items-center justify-center p-8 rounded-2xl bg-gray-50 dark:bg-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              >
                <integration.icon className="w-12 h-12 text-gray-600 dark:text-gray-400 mb-3" />
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                  {integration.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA - Apple Style */}
      <section className="py-32 px-6 bg-gradient-to-b from-gray-50 to-white dark:from-gray-950 dark:to-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-5xl md:text-6xl font-bold tracking-tight mb-6">
            Ready to get started?
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 mb-12 max-w-2xl mx-auto">
            Join thousands of teams using SafeOps LogMiner to manage their logs.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              onClick={() => router.push("/register")}
              className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-10 py-6 h-auto rounded-full shadow-lg hover:shadow-xl transition-all"
            >
              Get Started
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => router.push("/auth")}
              className="border-2 border-gray-300 dark:border-gray-700 text-lg px-10 py-6 h-auto rounded-full hover:bg-gray-50 dark:hover:bg-gray-900 transition-all"
            >
              Sign In
            </Button>
          </div>
        </div>
      </section>

      {/* Footer - Apple Style */}
      <footer className="border-t border-gray-200 dark:border-gray-800 py-12 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-12">
            <div>
              <h4 className="font-semibold mb-4 text-sm">Product</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#features" className="hover:text-gray-900 dark:hover:text-gray-100">Features</Link></li>
                <li><Link href="#security" className="hover:text-gray-900 dark:hover:text-gray-100">Security</Link></li>
                <li><Link href="#integrations" className="hover:text-gray-900 dark:hover:text-gray-100">Integrations</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm">Resources</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Documentation</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">API Reference</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Support</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm">Company</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">About</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Blog</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Careers</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm">Legal</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Privacy</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Terms</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-200 dark:border-gray-800">
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center">
              Copyright © 2025 SafeOps LogMiner. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
