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
  GitBranch,
  Github,
  Gitlab,
  Code,
  BookOpen,
  Award,
  MessageSquare,
  Play,
  Download,
  Star,
  TrendingUp,
  AlertTriangle,
  Database,
  Webhook,
  LineChart,
  Settings,
  Bell,
  Filter,
  Eye
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import Image from "next/image"

export default function LandingPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [isCheckingSetup, setIsCheckingSetup] = useState(true)

  useEffect(() => {
    setMounted(true)

    // Always check setup status first.
    // If the database was reset but the browser still has an old token, we must redirect to /setup.
    const checkSetup = async () => {
      try {
        const response = await fetch("/api/setup/check", {
          cache: "no-store",
        })
        const data = await response.json()
        
        if (data.needsSetup === true) {
          // Clear any stale auth state
          localStorage.removeItem("token")
          localStorage.removeItem("username")
          localStorage.removeItem("rememberMe")
          window.location.href = "/setup"
          return
        }

        // If setup is complete and user has a token, keep showing the landing page (marketing)
        // (Dashboard redirects are handled elsewhere.)
      } catch (error) {
        window.location.href = "/setup"
      } finally {
        setIsCheckingSetup(false)
      }
    }

    checkSetup()
  }, [])

  if (!mounted || isCheckingSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-gray-600 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-300">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-black text-white" style={{ colorScheme: 'light' }}>
      {/* Navigation - Exact ProApp Style */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/95 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-6 lg:px-12">
          <div className="flex items-center justify-between h-16">
            <Link href="/" className="flex items-center">
              <span className="text-2xl font-bold italic" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontStyle: 'italic',
                fontWeight: 700
              }}>SafeOps.</span>
            </Link>
            
            <div className="hidden md:flex items-center gap-8 text-sm text-white">
              <Link href="/" className="hover:text-gray-300 transition-colors">
                Home
              </Link>
              <Link href="#offerings" className="hover:text-gray-300 transition-colors flex items-center gap-1">
                Offerings
                <ArrowRight className="w-3 h-3 rotate-[-90deg]" />
              </Link>
              <Link href="#blogs" className="hover:text-gray-300 transition-colors">
                Blogs
              </Link>
              <Link href="#premium" className="hover:text-gray-300 transition-colors">
                Premium
              </Link>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                onClick={() => router.push("/register")}
                className="bg-white text-black hover:bg-gray-200 text-sm px-6"
              >
                Download SafeOps <ArrowRight className="ml-1 w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Exact ProApp Style with Black Background */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden bg-black min-h-screen">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Left Side - Text Content */}
            <div className="relative z-10">
              {/* 3D Ring Background Element - Using actual image */}
              <div className="absolute -left-32 -top-32 w-[500px] h-[500px] opacity-40">
                <Image
                  src="/Holographic-3D-shape-08-2.webp"
                  alt="3D Holographic Shape"
                  width={500}
                  height={500}
                  className="w-full h-full object-contain"
                  style={{
                    transform: 'perspective(1000px) rotateY(-15deg) rotateX(10deg)',
                  }}
                  priority
                />
              </div>
          
          {/* Main Headline */}
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 text-white leading-tight relative z-10" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 700,
                letterSpacing: '-0.02em'
              }}>
                Log Management made
            <br />
                Accessible and Affordable.
          </h1>
          
              {/* Sub-headline */}
              <p className="text-xl md:text-2xl text-gray-300 mb-8 relative z-10" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 400
              }}>
                Your Digital Log Management Platform to upskill your DevOps career.
              </p>

              {/* Product Hunt Badge */}
              <div className="mb-6 relative z-10">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-amber-800 rounded text-white text-sm">
                  <div className="w-5 h-5 bg-white rounded flex items-center justify-center">
                    <span className="text-amber-800 font-bold text-xs">PH</span>
                  </div>
                  <span>PRODUCT HUNT #4 Product of the Day</span>
                </div>
              </div>

              {/* Rating Stars */}
              <div className="flex items-center gap-2 mb-2 relative z-10">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
                <span className="text-white ml-2">4.7 Rated on App Store & Google Play</span>
              </div>
            </div>

            {/* Right Side - Phone Mockups - Using actual hero image */}
            <div className="relative z-10">
              <div className="relative w-full h-[600px]">
                <Image
                  src="/hero-1-p-800.webp"
                  alt="SafeOps LogMiner Mobile App Preview"
                  width={800}
                  height={600}
                  className="w-full h-full object-contain"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Bottom Stats Section */}
          <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-5xl md:text-6xl font-bold mb-2" style={{ 
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>
                <span className="text-white">80</span>
                <span style={{ 
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>+</span>
              </div>
              <div className="text-base text-gray-300">CI/CD Platforms</div>
            </div>
            <div>
              <div className="text-5xl md:text-6xl font-bold mb-2" style={{ 
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>
                <span className="text-white">10K</span>
                <span style={{ 
                  background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>+</span>
              </div>
              <div className="text-base text-gray-300">Active Pipelines</div>
            </div>
            <div>
              <div className="text-5xl md:text-6xl font-bold mb-2" style={{ 
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>
                <span className="text-white">250</span>
                <span style={{ 
                  background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>+</span>
              </div>
              <div className="text-base text-gray-300">Security Rules</div>
            </div>
            <div>
              <div className="text-5xl md:text-6xl font-bold mb-2" style={{ 
                fontFamily: 'system-ui, -apple-system, sans-serif'
              }}>
                <span className="text-white">300K</span>
                <span style={{ 
                  background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>+</span>
              </div>
              <div className="text-base text-gray-300">Logs Processed</div>
            </div>
          </div>
        </div>
      </section>

      {/* Become a Future-Proof DevOps Engineer - Exact ProApp Style */}
      <section className="py-20 px-6 bg-black relative overflow-hidden">
        <div className="max-w-7xl mx-auto relative z-10">
          {/* 3D Shape on the right */}
          <div className="absolute right-0 top-1/2 -translate-y-1/2 w-96 h-96 opacity-30 -z-0">
            <Image
              src="/Holographic-3D-shape-01-3-p-500.webp"
              alt="3D Holographic Shape"
              width={500}
              height={500}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="relative z-10">
            <h2 className="text-4xl md:text-5xl font-bold text-center mb-4 text-white" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 700
            }}>
              Become a Future-Proof DevOps Engineer
            </h2>
            <p className="text-xl text-gray-300 text-center mb-16 max-w-3xl mx-auto" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 400
            }}>
              SafeOps LogMiner is built for anyone and everyone who wants to start their DevOps journey, 
              secure their CI/CD pipelines, or just want to upskill their DevOps practices. 
              It is a platform created by DevOps Engineers for DevOps Engineers.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Card 1 - Fun & Interactive Learning */}
              <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{
                backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)',
              }}>
                <div className="relative z-10">
                  <div className="mb-5">
                    <Image
                      src="/bite_size_content.webp"
                      alt="Bite-sized Learning"
                      width={100}
                      height={100}
                      className="w-24 h-24 object-contain"
                    />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700
                  }}>
                    Efficient Log Analysis with Quick Insights
                  </h3>
                  <p className="text-gray-300 text-sm leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400
                  }}>
                    Analyze more by extracting the maximum amount of information from your logs in minimum time.
                  </p>
                </div>
              </div>

              {/* Card 2 - Validate Learning */}
              <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{
                backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(16, 185, 129, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(59, 130, 246, 0.1) 0%, transparent 50%)',
              }}>
                <div className="relative z-10">
                  <div className="mb-5">
                    <Image
                      src="/quizzes.webp"
                      alt="Security Validation"
                      width={100}
                      height={100}
                      className="w-24 h-24 object-contain"
                    />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700
                  }}>
                    Validate your Pipeline Security with Security Scans
                  </h3>
                  <p className="text-gray-300 text-sm leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400
                  }}>
                    Run security scans after you collect logs to upskill your pipeline security and detect vulnerabilities early.
                  </p>
                </div>
              </div>

              {/* Card 3 - Earn Certificates */}
              <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{
                backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(139, 92, 246, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 50%)',
              }}>
                <div className="relative z-10">
                  <div className="mb-5">
                    <Image
                      src="/shareable_certificate.webp"
                      alt="Certificates"
                      width={100}
                      height={100}
                      className="w-24 h-24 object-contain"
                    />
                  </div>
                  <h3 className="text-xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700
                  }}>
                    Earn Security Reports and Secure your Dream Infrastructure
                  </h3>
                  <p className="text-gray-300 text-sm leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400
                  }}>
                    Become a Pro Certified DevOps Engineer and share your secure pipeline practices with your Professional Network.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI-Powered Section - Exact ProApp Style */}
      <section className="py-20 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="rounded-3xl p-12 md:p-16 relative overflow-hidden" style={{
            background: 'linear-gradient(180deg, #8b5cf6 0%, #ec4899 100%)',
          }}>
            {/* Geometric Pattern Overlay */}
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: `
                repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px),
                repeating-linear-gradient(90deg, transparent, transparent 2px, rgba(255,255,255,0.1) 2px, rgba(255,255,255,0.1) 4px)
              `,
              backgroundSize: '40px 40px'
            }}></div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center relative z-10">
              {/* Left Side - Text Content */}
              <div className="relative z-20">
                {/* Badge */}
                <div className="mb-6">
                  <div className="inline-block px-4 py-2 bg-black/40 rounded-lg backdrop-blur-sm border border-white/10">
                    <span className="text-white text-sm font-semibold uppercase tracking-wide" style={{ 
                      fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                      fontWeight: 600
                    }}>AI-POWERED</span>
                  </div>
                </div>

                {/* Main Title */}
                <h2 className="text-5xl md:text-6xl lg:text-7xl font-bold mb-6 text-white" style={{ 
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacing: '-0.02em'
                }}>
                  LOG ANALYZER 2.0
                </h2>

                {/* Subtitle */}
                <p className="text-xl md:text-2xl text-white mb-2 leading-relaxed" style={{ 
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontWeight: 400
                }}>
                  Your AI-powered Log Analyzer is available 24/7.
                </p>
                <p className="text-xl md:text-2xl text-white mb-8 leading-relaxed" style={{ 
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontWeight: 400
                }}>
                  Get ready to boost your pipeline monitoring journey anytime, anywhere!
                </p>

                {/* Call to Action Text */}
                <p className="text-white text-lg font-semibold mb-6" style={{ 
                  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                  fontWeight: 600
                }}>
                  Download the App Now.
                </p>

                {/* App Download Buttons */}
                <div className="flex flex-col sm:flex-row gap-4">
                  <a href="#" className="inline-block transition-transform hover:scale-105">
                    <Image
                      src="/app-store.png"
                      alt="Download on the App Store"
                      width={180}
                      height={60}
                      className="h-14 w-auto object-contain"
                    />
                  </a>
                  <a href="#" className="inline-block transition-transform hover:scale-105">
                    <Image
                      src="/google_play.png"
                      alt="GET IT ON Google Play"
                      width={180}
                      height={60}
                      className="h-14 w-auto object-contain"
                    />
                  </a>
                </div>
              </div>

              {/* Right Side - Phone Mockup */}
              <div className="relative flex items-center justify-center lg:justify-end lg:pr-8">
                <div className="relative z-10" style={{ transform: 'rotate(-8deg)' }}>
                  <Image
                    src="/Mentor-Phone-p-500.png"
                    alt="SafeOps LogMiner Mobile App"
                    width={500}
                    height={500}
                    className="w-full max-w-sm lg:max-w-lg object-contain drop-shadow-2xl"
                    priority
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* More than just Log Collection - Exact ProApp Style */}
      <section className="py-20 px-6 bg-black relative overflow-hidden" id="features">
        <div className="max-w-7xl mx-auto relative z-10">
          {/* 3D Swirl Background - Top Left */}
          <div className="absolute -left-32 -top-32 w-96 h-96 opacity-20 -z-0">
            <Image
              src="/Holographic-3D-shape-15-2.webp"
              alt="3D Swirl Shape"
              width={500}
              height={500}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Header Section */}
          <div className="relative z-10 mb-16">
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-center mb-6 text-white" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 700
            }}>
              More than just Log Collection
            </h2>
            <p className="text-xl text-white text-center max-w-3xl mx-auto leading-relaxed" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 400
            }}>
              Learn from webhook monitoring and one-to-one analysis conducted by DevOps Experts. 
              Or just monitor at your pace with log collection and security scanning.
            </p>
          </div>

          {/* Feature Cards - 2x2 Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
            {/* Card 1 - Log Collection */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden hover:border-gray-700 transition-colors">
              <div className="mb-6">
                <Image
                  src="/courses-p-800.webp"
                  alt="Log Collection"
                  width={800}
                  height={800}
                  className="w-full h-48 object-contain"
                />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 700
              }}>
                Log Collection
              </h3>
              <p className="text-gray-300 leading-relaxed" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 400
              }}>
                80+ collection methods with built-in parsers after every collection to help you analyze at your pace.
              </p>
            </div>

            {/* Card 2 - Webhook Monitoring */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden hover:border-gray-700 transition-colors">
              <div className="mb-6">
                <Image
                  src="/workshop_1-p-800.webp"
                  alt="Webhook Monitoring"
                  width={800}
                  height={800}
                  className="w-full h-48 object-contain"
                />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 700
              }}>
                Webhook Monitoring
              </h3>
              <p className="text-gray-300 leading-relaxed" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 400
              }}>
                Attend our weekly webhook monitoring sessions on the latest trending CI/CD topics by DevOps Experts.
              </p>
            </div>

            {/* Card 3 - Expert Analysis */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden hover:border-gray-700 transition-colors">
              <div className="mb-6">
                <Image
                  src="/mentorship-p-800.webp"
                  alt="Expert Analysis"
                  width={800}
                  height={800}
                  className="w-full h-48 object-contain"
                />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 700
              }}>
                Expert Analysis
              </h3>
              <p className="text-gray-300 leading-relaxed" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 400
              }}>
                Get analyzed by DevOps experts and prepare yourself for secure pipeline practices.
              </p>
            </div>

            {/* Card 4 - Security Scanning */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden hover:border-gray-700 transition-colors">
              <div className="mb-6">
                <Image
                  src="/challenges-p-800.webp"
                  alt="Security Scanning"
                  width={800}
                  height={800}
                  className="w-full h-48 object-contain"
                />
              </div>
              <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 700
              }}>
                Security Scanning
              </h3>
              <p className="text-gray-300 leading-relaxed" style={{ 
                fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                fontWeight: 400
              }}>
                Challenge yourself and even your team with 25+ exciting security scanning rules.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Evergrowing list of Resources - Exact ProApp Style */}
      <section className="py-20 px-6 bg-black relative overflow-hidden" id="resources" style={{ animation: 'none !important' }}>
        <div className="max-w-7xl mx-auto relative z-10" style={{ animation: 'none !important', transform: 'none !important' }}>
          {/* 3D Swirl Background - Top Right */}
          <div className="absolute -right-32 -top-32 w-96 h-96 opacity-20 -z-0">
            <Image
              src="/Holographic-3D-shape-34-2-p-500.webp"
              alt="3D Swirl Shape"
              width={500}
              height={500}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Header Section */}
          <div className="relative z-10 mb-16" style={{ animation: 'none !important', transform: 'none !important' }}>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-center mb-6 text-white" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 700,
              animation: 'none !important',
              transform: 'none !important'
            }}>
              Evergrowing list of DevOps Resources
            </h2>
            <p className="text-xl text-white text-center max-w-3xl mx-auto leading-relaxed" style={{ 
              fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
              fontWeight: 400,
              animation: 'none !important',
              transform: 'none !important'
            }}>
              A handpicked collection of DevOps resources, log management glossary, and blogs to learn from.
            </p>
          </div>

          {/* Content Cards - 2x2 Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10" style={{ animation: 'none !important', transform: 'none !important', transition: 'none !important' }}>
            {/* Card 1 - Top Left: DevOps Resources */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{ animation: 'none !important', transform: 'none !important', transition: 'none !important', willChange: 'auto' }}>
              <div className="flex flex-col md:flex-row items-center gap-6" style={{ animation: 'none !important', transform: 'none !important' }}>
                <div className="flex-1" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    DevOps Resources
                  </h3>
                  <p className="text-gray-300 leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    A unique collection of best DevOps resources for the pipeline learners.
                  </p>
                </div>
                <div className="flex-shrink-0" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <Image
                    src="/resources-p-500.webp"
                    alt="DevOps Resources"
                    width={500}
                    height={500}
                    className="w-48 h-48 object-contain"
                    style={{ animation: 'none !important', transform: 'none !important' }}
                  />
                </div>
              </div>
            </div>

            {/* Empty space - Top Right */}
            <div className="hidden md:block"></div>

            {/* Card 2 - Bottom Left: Glossary */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{ animation: 'none !important', transform: 'none !important', transition: 'none !important', willChange: 'auto' }}>
              <div className="flex flex-col md:flex-row items-center gap-6" style={{ animation: 'none !important', transform: 'none !important' }}>
                <div className="flex-1" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    Glossary
                  </h3>
                  <p className="text-gray-300 leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    Your go-to DevOps dictionary to learn new terms and get familiar with the jargon used in the CI/CD industry.
                  </p>
                </div>
                <div className="flex-shrink-0" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <Image
                    src="/glossary-p-500.webp"
                    alt="Glossary"
                    width={500}
                    height={500}
                    className="w-48 h-48 object-contain"
                    style={{ animation: 'none !important', transform: 'none !important' }}
                  />
                </div>
              </div>
            </div>

            {/* Card 3 - Bottom Right: DevOps Blogs */}
            <div className="bg-gray-900/50 rounded-2xl p-8 border border-gray-800 relative overflow-hidden" style={{ animation: 'none !important', transform: 'none !important', transition: 'none !important', willChange: 'auto' }}>
              <div className="flex flex-col md:flex-row items-center gap-6" style={{ animation: 'none !important', transform: 'none !important' }}>
                <div className="flex-1" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <h3 className="text-2xl font-bold text-white mb-4" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 700,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    DevOps Blogs
                  </h3>
                  <p className="text-gray-300 leading-relaxed" style={{ 
                    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
                    fontWeight: 400,
                    animation: 'none !important',
                    transform: 'none !important'
                  }}>
                    Handcrafted list of best tips and tricks for DevOps engineers.
                  </p>
                </div>
                <div className="flex-shrink-0" style={{ animation: 'none !important', transform: 'none !important' }}>
                  <Image
                    src="/Group-3093-p-500.webp"
                    alt="DevOps Blogs"
                    width={500}
                    height={500}
                    className="w-48 h-48 object-contain"
                    style={{ animation: 'none !important', transform: 'none !important' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials - ProApp Style */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-4">
            Hear what our users have to say.
              </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 text-center mb-16">
            What the community of DevOps engineers and teams think about SafeOps LogMiner.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
            </div>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  "Best monitoring experience, log collection is quite easy, UI is easy to navigate and eye pleasing, 
                  content super easy to understand, NO jargon. I would highly recommend this platform."
                </p>
                <div className="font-semibold">Sarah Johnson</div>
                <div className="text-sm text-gray-500">DevOps Lead</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
              </div>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  "It's undoubtedly a fantastic platform for DevOps engineers. Excellent User Interface and Experience 
                  with each feature and its material! The first platform is this one, Whose subscription I immediately 
                  accept after trying the platform."
                </p>
                <div className="font-semibold">Michael Chen</div>
                <div className="text-sm text-gray-500">Senior DevOps Engineer</div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
            </div>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  "This platform is great for beginners that are just getting into the DevOps space. 
                  Their features are simplified and easy to understand too! I just started using it a few days 
                  but I'm satisfied. Good Job! I definitely recommend."
                </p>
                <div className="font-semibold">Emily Rodriguez</div>
                <div className="text-sm text-gray-500">Junior DevOps Engineer</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Learn from CI/CD Platforms - ProApp Style */}
      <section className="py-20 px-6 bg-gray-50 dark:bg-gray-950" id="platforms">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-4">
            Learn from more than 75+ CI/CD Platforms
          </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 text-center mb-16 max-w-3xl mx-auto">
            Choose what you want to monitor from 1000+ CI/CD integrations and accelerate your pipeline security growth.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {[
              { name: "GitHub Actions", icon: Github, bgClass: "bg-blue-100 dark:bg-blue-900/30", iconClass: "text-blue-600 dark:text-blue-400" },
              { name: "GitLab CI", icon: Gitlab, bgClass: "bg-orange-100 dark:bg-orange-900/30", iconClass: "text-orange-600 dark:text-orange-400" },
              { name: "Jenkins", icon: Server, bgClass: "bg-blue-100 dark:bg-blue-900/30", iconClass: "text-blue-600 dark:text-blue-400" },
              { name: "CircleCI", icon: Code, bgClass: "bg-purple-100 dark:bg-purple-900/30", iconClass: "text-purple-600 dark:text-purple-400" },
              { name: "Travis CI", icon: Code, bgClass: "bg-green-100 dark:bg-green-900/30", iconClass: "text-green-600 dark:text-green-400" },
              { name: "Azure DevOps", icon: Server, bgClass: "bg-blue-100 dark:bg-blue-900/30", iconClass: "text-blue-600 dark:text-blue-400" },
              { name: "AWS CodePipeline", icon: Server, bgClass: "bg-orange-100 dark:bg-orange-900/30", iconClass: "text-orange-600 dark:text-orange-400" },
              { name: "Bamboo", icon: Server, bgClass: "bg-blue-100 dark:bg-blue-900/30", iconClass: "text-blue-600 dark:text-blue-400" },
              { name: "TeamCity", icon: Server, bgClass: "bg-purple-100 dark:bg-purple-900/30", iconClass: "text-purple-600 dark:text-purple-400" },
              { name: "Drone CI", icon: Code, bgClass: "bg-green-100 dark:bg-green-900/30", iconClass: "text-green-600 dark:text-green-400" },
              { name: "Concourse", icon: Code, bgClass: "bg-green-100 dark:bg-green-900/30", iconClass: "text-green-600 dark:text-green-400" },
              { name: "Tekton", icon: Code, bgClass: "bg-purple-100 dark:bg-purple-900/30", iconClass: "text-purple-600 dark:text-purple-400" }
            ].map((platform, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader>
                  <div className={`w-12 h-12 rounded-lg ${platform.bgClass} flex items-center justify-center mb-4`}>
                    <platform.icon className={`w-6 h-6 ${platform.iconClass}`} />
                </div>
                  <CardTitle className="text-lg">{platform.name}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Some upcoming exciting features - ProApp Style */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-bold text-center mb-4">
            Some upcoming exciting features
            </h2>
          <p className="text-xl text-gray-600 dark:text-gray-400 text-center mb-16">
            We don't stop; neither we want you to.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>MasterClass</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  A series of video courses created by DevOps industry veterans.
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pipeline Jobs</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  We are building a job board to help you find your dream job in DevOps.
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Engineer Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Verified DevOps engineer profile to show off your skills and accomplishments.
                </CardDescription>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>DevOps Cohort</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Exclusive batches of DevOps learners for offline pipeline learning.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Final CTA - ProApp Style */}
      <section className="py-20 px-6 bg-gradient-to-b from-blue-50 to-white dark:from-gray-950 dark:to-black">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-6">
            Start Your DevOps Journey With SafeOps LogMiner!
          </h2>
            <Button
              size="lg"
              onClick={() => router.push("/register")}
            className="bg-blue-600 hover:bg-blue-700 text-white text-lg px-10 py-6 h-auto rounded-lg mt-8"
            >
              Get Started
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
        </div>
      </section>

      {/* Footer - ProApp Style */}
      <footer className="border-t border-gray-200 dark:border-gray-800 py-12 px-6 bg-gray-50 dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-12 mb-12">
            <div>
              <h4 className="font-semibold mb-4 text-sm">Product</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#features" className="hover:text-gray-900 dark:hover:text-gray-100">Features</Link></li>
                <li><Link href="#platforms" className="hover:text-gray-900 dark:hover:text-gray-100">Platforms</Link></li>
                <li><Link href="#resources" className="hover:text-gray-900 dark:hover:text-gray-100">Resources</Link></li>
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
                <li><Link href="#about" className="hover:text-gray-900 dark:hover:text-gray-100">About</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Blog</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Careers</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4 text-sm">Legal</h4>
              <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Privacy Policy</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Terms of Use</Link></li>
                <li><Link href="#" className="hover:text-gray-900 dark:hover:text-gray-100">Help Desk</Link></li>
              </ul>
            </div>
          </div>
          
          <div className="pt-8 border-t border-gray-200 dark:border-gray-800">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <p className="text-sm text-gray-600 dark:text-gray-400 text-center md:text-left">
                Upskill your career in DevOps
              </p>
              <div className="flex items-center gap-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => router.push("/register")}
                  className="text-sm"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download App
                </Button>
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-4">
              Copyright © 2025 SafeOps LogMiner. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
