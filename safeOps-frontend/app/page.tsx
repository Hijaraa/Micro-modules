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
  Sparkles,
  Bug,
  FileText,
  TrendingUp,
  GitPullRequest,
  Lock,
  Search,
  Download,
  Activity,
  Users,
  Eye,
  FileCheck,
  Star,
  Twitter,
  Linkedin,
  Youtube,
  Play,
  Clock,
  Code
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { ThemeToggle } from "@/components/theme-toggle"
import { LanguageSwitcher } from "@/components/language-switcher"
import { landingPageData } from "@/data/landing-content"
import { cn } from "@/lib/utils"

// Icon mapping
const iconMap: Record<string, any> = {
  Github,
  Gitlab,
  Server,
  Shield,
  Bug,
  Zap,
  FileText,
  TrendingUp,
  GitPullRequest,
  Lock,
  Search,
  Download,
  Activity,
  Users,
  Eye,
  FileCheck,
  Twitter,
  Linkedin,
  Youtube
}

export default function LandingPage() {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    setMounted(true)
    
    // Scroll to top button visibility
    const handleScroll = () => {
      setIsVisible(window.scrollY > 300)
    }
    window.addEventListener("scroll", handleScroll)

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  if (!mounted) {
    return null
  }

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const { hero, problem, solution, howItWorks, featuresGrid, integrations, useCases, pricing, socialProof, security, finalCta, footer } = landingPageData

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/40 bg-background/80 backdrop-blur-xl">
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
                Sign In
              </Button>
              <Button
                onClick={() => router.push("/auth")}
                className="bg-primary text-primary-foreground hover:opacity-90"
              >
                Get Started
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Security Section - MOVED TO FIRST */}
      <section className="pt-32 pb-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{security.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {security.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {security.description}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {security.features.map((feature, index) => {
              const Icon = iconMap[feature.icon] || Shield
              return (
                <Card key={index} className="border-border bg-card">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="text-center">
            <h3 className="text-xl font-semibold mb-6">Certifications & Compliance</h3>
            <div className="flex flex-wrap items-center justify-center gap-6">
              {security.certifications.map((cert, index) => (
                <Badge key={index} variant="outline" className="px-4 py-2 text-sm">
                  {cert.name}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Hero Section */}
      <section className="pt-20 pb-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center space-y-8 animate-fade-up">
            <Badge variant="outline" className="px-4 py-2 text-sm font-medium border-primary/20 bg-primary/10">
              {hero.badge}
            </Badge>
            
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-foreground leading-tight tracking-tight">
              {hero.headline}
              <br />
              <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                {hero.subheadline}
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
              {hero.description}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Button
                size="lg"
                onClick={() => router.push(hero.cta.primary.href)}
                className="bg-primary text-primary-foreground hover:opacity-90 text-lg px-8 py-6 h-auto group"
              >
                {hero.cta.primary.text}
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => router.push(hero.cta.secondary.href)}
                className="border-border text-foreground hover:bg-muted text-lg px-8 py-6 h-auto"
              >
                <Play className="mr-2 w-5 h-5" />
                {hero.cta.secondary.text}
              </Button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-12">
              {hero.stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-foreground mb-2">
                    {stat.value}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{problem.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {problem.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {problem.description}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {problem.issues.map((issue, index) => (
              <Card key={index} className="border-border bg-card hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="text-4xl mb-4">{issue.icon}</div>
                  <CardTitle className="text-xl">{issue.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">{issue.description}</p>
                  <Badge variant="secondary" className="text-xs">
                    {issue.stats}
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{solution.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {solution.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {solution.description}
            </p>
          </div>
          
          <div className="space-y-12">
            {solution.features.map((feature, index) => (
              <Card key={index} className={cn(
                "border-border bg-card overflow-hidden",
                index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse",
                "flex flex-col md:flex"
              )}>
                <div className="flex-1 p-8">
                  <div className="text-4xl mb-4">{feature.icon}</div>
                  <CardTitle className="text-2xl mb-4">{feature.title}</CardTitle>
                  <CardDescription className="text-lg mb-6">
                    {feature.description}
                  </CardDescription>
                  <ul className="space-y-2">
                    {feature.benefits.map((benefit, i) => (
                      <li key={i} className="flex items-center gap-2 text-muted-foreground">
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex-1 bg-muted/30 flex items-center justify-center p-8">
                  <div className="w-full h-64 bg-gradient-to-br from-primary/20 to-primary/5 rounded-lg flex items-center justify-center">
                    <div className="text-6xl opacity-50">{feature.icon}</div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{howItWorks.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {howItWorks.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {howItWorks.description}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {howItWorks.steps.map((step, index) => (
              <Card key={index} className="border-border bg-card relative">
                <div className="absolute -top-4 -left-4 w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-xl">
                  {step.step}
                </div>
                <CardHeader>
                  <div className="flex items-center justify-between mb-2">
                    <CardTitle className="text-xl">{step.title}</CardTitle>
                    <Badge variant="secondary" className="text-xs">
                      <Clock className="w-3 h-3 mr-1" />
                      {step.time}
                    </Badge>
                  </div>
                  <CardDescription className="text-base">
                    {step.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {step.code && (
                    <div className="bg-muted p-4 rounded-lg mb-4 font-mono text-sm overflow-x-auto">
                      <pre className="whitespace-pre-wrap">{step.code}</pre>
                    </div>
                  )}
                  {step.features && (
                    <ul className="space-y-2">
                      {step.features.map((feature, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  )}
                  {step.metrics && (
                    <ul className="space-y-2">
                      {step.metrics.map((metric, i) => (
                        <li key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <CheckCircle2 className="w-4 h-4 text-primary" />
                          {metric}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{featuresGrid.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {featuresGrid.title}
            </h2>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuresGrid.features.map((feature, index) => {
              const Icon = iconMap[feature.icon] || BarChart3
              return (
                <Card key={index} className="border-border bg-card hover:shadow-lg transition-all hover:scale-105">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <CardTitle className="text-lg">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription>{feature.description}</CardDescription>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Integrations Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{integrations.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {integrations.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {integrations.description}
            </p>
          </div>
          
          <div className="space-y-12">
            {integrations.categories.map((category, index) => (
              <div key={index}>
                <h3 className="text-xl font-semibold mb-6">{category.name}</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {category.tools.map((tool, i) => (
                    <Card key={i} className="border-border bg-card hover:shadow-md transition-shadow">
                      <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center mb-4">
                          <div className="text-2xl opacity-50">🔗</div>
                        </div>
                        <div className="font-medium mb-2">{tool.name}</div>
                        <Badge variant={tool.status === "Available" ? "default" : "secondary"} className="text-xs">
                          {tool.status}
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{useCases.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {useCases.title}
            </h2>
          </div>
          
          <div className="space-y-8">
            {useCases.cases.map((useCase, index) => (
              <Card key={index} className="border-border bg-card">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="text-4xl">{useCase.avatar}</div>
                    <div className="flex-1">
                      <CardTitle className="text-2xl mb-2">{useCase.persona}</CardTitle>
                      <CardDescription className="text-base mb-4">
                        <strong>Challenge:</strong> {useCase.challenge}
                      </CardDescription>
                      <CardDescription className="text-base mb-4">
                        <strong>Solution:</strong> {useCase.solution}
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <h4 className="font-semibold mb-3">Results:</h4>
                    <ul className="space-y-2">
                      {useCase.results.map((result, i) => (
                        <li key={i} className="flex items-center gap-2 text-muted-foreground">
                          <CheckCircle2 className="w-5 h-5 text-primary" />
                          {result}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Separator className="my-6" />
                  <div className="bg-muted/30 p-6 rounded-lg">
                    <p className="text-lg italic mb-4">"{useCase.quote.text}"</p>
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                        <Users className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <div className="font-semibold">{useCase.quote.author}</div>
                        <div className="text-sm text-muted-foreground">
                          {useCase.quote.role} at {useCase.quote.company}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-6 bg-muted/30">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{pricing.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {pricing.title}
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              {pricing.description}
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
            {pricing.plans.map((plan, index) => (
              <Card 
                key={index} 
                className={cn(
                  "border-border bg-card relative",
                  plan.highlighted && "border-primary border-2 shadow-lg scale-105"
                )}
              >
                {plan.highlighted && plan.badge && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <Badge className="bg-primary">{plan.badge}</Badge>
                  </div>
                )}
                <CardHeader>
                  <CardTitle className="text-2xl mb-2">{plan.name}</CardTitle>
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-4xl font-bold">{plan.price}</span>
                    <span className="text-muted-foreground">/{plan.period}</span>
                  </div>
                  <CardDescription className="text-base">
                    {plan.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 mb-6">
                    {plan.features.map((feature, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-5 h-5 text-primary mt-0.5 shrink-0" />
                        <span className="text-sm text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>
                  <Button 
                    className={cn(
                      "w-full",
                      plan.highlighted ? "bg-primary text-primary-foreground" : "bg-secondary"
                    )}
                    onClick={() => router.push("/auth")}
                  >
                    {plan.cta}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* FAQ */}
          <div className="max-w-3xl mx-auto">
            <h3 className="text-2xl font-bold text-center mb-8">Frequently Asked Questions</h3>
            <Accordion type="single" collapsible className="w-full">
              {pricing.faq.map((item, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">{item.q}</AccordionTrigger>
                  <AccordionContent>{item.a}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </div>
      </section>

      {/* Social Proof Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="text-center mb-16">
            <Badge variant="outline" className="mb-4">{socialProof.badge}</Badge>
            <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-4">
              {socialProof.title}
            </h2>
          </div>
          
          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
            {socialProof.stats.metrics.map((metric, index) => {
              const Icon = iconMap[metric.icon] || Activity
              return (
                <Card key={index} className="border-border bg-card text-center">
                  <CardContent className="p-6">
                    <Icon className="w-8 h-8 text-primary mx-auto mb-4" />
                    <div className="text-3xl font-bold mb-2">{metric.value}</div>
                    <div className="text-sm text-muted-foreground">{metric.label}</div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          {/* Testimonials */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {socialProof.testimonials.map((testimonial, index) => (
              <Card key={index} className="border-border bg-card">
                <CardContent className="p-6">
                  <div className="flex gap-1 mb-4">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-muted-foreground mb-6 italic">"{testimonial.quote}"</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                      <Users className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">{testimonial.author}</div>
                      <div className="text-sm text-muted-foreground">
                        {testimonial.role} at {testimonial.company}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>


      {/* Final CTA Section */}
      <section className="py-20 px-6">
        <div className="container mx-auto max-w-4xl">
          <Card className="border-border bg-gradient-to-br from-primary/10 to-primary/5 shadow-lg">
            <CardContent className="p-12 text-center space-y-6">
              <Badge variant="outline" className="mb-4">{finalCta.badge}</Badge>
              <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                {finalCta.title}
              </h2>
              <p className="text-lg text-muted-foreground">
                {finalCta.description}
              </p>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-8">
                {finalCta.stats.map((stat, index) => (
                  <div key={index} className="text-sm text-muted-foreground">
                    {stat}
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Button
                  size="lg"
                  onClick={() => router.push("/auth")}
                  className="bg-primary text-primary-foreground hover:opacity-90 text-lg px-8 py-6 h-auto"
                >
                  {finalCta.cta.primary}
                  <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => router.push("/auth")}
                  className="text-lg px-8 py-6 h-auto"
                >
                  {finalCta.cta.secondary}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Scroll to Top Button */}
      {isVisible && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-8 right-8 z-50 w-12 h-12 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-transform flex items-center justify-center"
          aria-label="Scroll to top"
        >
          <ArrowRight className="w-5 h-5 rotate-[-90deg]" />
        </button>
      )}

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 py-12 px-6">
        <div className="container mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 mb-8">
            <div className="lg:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-primary-foreground" />
                </div>
                <span className="text-xl font-bold">{footer.company.name}</span>
              </div>
              <p className="text-sm text-muted-foreground mb-2">{footer.company.tagline}</p>
              <p className="text-sm text-muted-foreground">{footer.company.description}</p>
              <div className="flex gap-4 mt-6">
                {footer.social.map((social, index) => {
                  const Icon = iconMap[social.icon] || Github
                  return (
                    <Link
                      key={index}
                      href={social.href}
                      className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center hover:bg-primary/10 transition-colors"
                      aria-label={social.label}
                    >
                      <Icon className="w-5 h-5 text-muted-foreground" />
                    </Link>
                  )
                })}
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {footer.links.product.map((link, index) => (
                  <li key={index}>
                    <Link href={link.href} className="hover:text-foreground transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Resources</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {footer.links.resources.map((link, index) => (
                  <li key={index}>
                    <Link href={link.href} className="hover:text-foreground transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                {footer.links.company.map((link, index) => (
                  <li key={index}>
                    <Link href={link.href} className="hover:text-foreground transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          
          <Separator className="my-8" />
          
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="text-sm text-muted-foreground">
              {footer.copyright}
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              {footer.links.legal.map((link, index) => (
                <Link key={index} href={link.href} className="hover:text-foreground transition-colors">
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
