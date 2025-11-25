export const landingPageData = {
  // ============================================
  //            HERO SECTION
  // ============================================
  hero: {
    badge: "🚀 Now Available",
    headline: "Secure Your CI/CD Pipeline",
    subheadline: "With Intelligence",
    description: "SafeOps LogMiner automatically collects, analyzes, and secures logs from GitHub Actions, GitLab CI, and Jenkins. Detect vulnerabilities before they reach production.",
    cta: {
      primary: {
        text: "Start Free Trial",
        href: "/auth"
      },
      secondary: {
        text: "Watch Demo",
        href: "#demo"
      }
    },
    heroImage: {
      type: "dashboard-preview",
      alt: "SafeOps Dashboard Preview",
    },
    stats: [
      { value: "10,000+", label: "Pipelines Secured" },
      { value: "50,000+", label: "Vulnerabilities Detected" },
      { value: "99.9%", label: "Uptime SLA" },
      { value: "24/7", label: "Support" }
    ]
  },

  // ============================================
  //          PROBLEM SECTION
  // ============================================
  problem: {
    badge: "The Challenge",
    title: "CI/CD Security is Broken",
    description: "Traditional security tools miss critical vulnerabilities in your deployment pipeline.",
    issues: [
      {
        icon: "🔓",
        title: "Exposed Secrets",
        description: "API keys and tokens leak into logs and are never detected until it's too late.",
        stats: "73% of breaches involve exposed credentials"
      },
      {
        icon: "⚠️",
        title: "Blind Spots",
        description: "You can't see what's happening in your CI/CD pipeline across multiple platforms.",
        stats: "Average detection time: 197 days"
      },
      {
        icon: "🐌",
        title: "Manual Reviews",
        description: "Security teams waste hours manually reviewing pipeline logs for issues.",
        stats: "12 hours/week spent on manual reviews"
      },
      {
        icon: "❌",
        title: "No Remediation",
        description: "Even when vulnerabilities are found, fixing them takes too long.",
        stats: "Mean time to remediate: 38 days"
      }
    ]
  },

  // ============================================
  //          SOLUTION SECTION
  // ============================================
  solution: {
    badge: "The SafeOps Way",
    title: "Automated Security for Modern DevOps",
    description: "Real-time log analysis, vulnerability detection, and automatic remediation in one platform.",
    features: [
      {
        icon: "🔍",
        title: "Smart Log Collection",
        description: "Automatically collect logs from GitHub Actions, GitLab CI, and Jenkins in real-time.",
        benefits: [
          "Zero configuration webhooks",
          "Supports all major CI/CD platforms",
          "Secure encrypted storage"
        ],
        image: "/features/log-collection.png"
      },
      {
        icon: "🛡️",
        title: "AI-Powered Analysis",
        description: "Machine learning models detect secrets, vulnerabilities, and anomalies instantly.",
        benefits: [
          "50+ vulnerability patterns",
          "Secret detection (API keys, tokens, passwords)",
          "Anomaly detection with ML"
        ],
        image: "/features/ai-analysis.png"
      },
      {
        icon: "⚡",
        title: "Instant Alerts",
        description: "Get notified immediately when critical issues are detected in your pipeline.",
        benefits: [
          "Slack, Email, and Webhook notifications",
          "Customizable severity levels",
          "Integration with incident management"
        ],
        image: "/features/alerts.png"
      },
      {
        icon: "🔧",
        title: "Auto Remediation",
        description: "Automatically fix common vulnerabilities with one-click pull requests.",
        benefits: [
          "Automatic PR creation",
          "Pre-configured security fixes",
          "Compliance with OWASP & CIS"
        ],
        image: "/features/auto-fix.png"
      }
    ]
  },

  // ============================================
  //        HOW IT WORKS SECTION
  // ============================================
  howItWorks: {
    badge: "Simple Setup",
    title: "Get Started in Minutes",
    description: "No complex configuration. No steep learning curve. Just connect and go.",
    steps: [
      {
        step: 1,
        title: "Connect Your CI/CD",
        description: "Add webhook URLs to GitHub, GitLab, or Jenkins. Copy-paste, done.",
        illustration: "connection-diagram",
        time: "2 minutes",
        code: `# Add to GitHub Actions
POST https://api.safeops.io/webhooks/github
X-Hub-Signature-256: your-secret`
      },
      {
        step: 2,
        title: "Configure Rules",
        description: "Choose from 50+ pre-configured security rules or create your own.",
        illustration: "rules-config",
        time: "3 minutes",
        features: [
          "OWASP Top 10 CI/CD",
          "SLSA Framework",
          "CIS Benchmarks",
          "Custom regex patterns"
        ]
      },
      {
        step: 3,
        title: "Monitor & Fix",
        description: "Watch real-time dashboards and fix issues with one-click pull requests.",
        illustration: "dashboard-view",
        time: "Ongoing",
        metrics: [
          "Real-time vulnerability count",
          "Security score trends",
          "Mean time to remediate",
          "Compliance status"
        ]
      }
    ]
  },

  // ============================================
  //          FEATURES GRID
  // ============================================
  featuresGrid: {
    badge: "Everything You Need",
    title: "Built for Modern DevOps Teams",
    features: [
      {
        icon: "Github",
        title: "GitHub Actions",
        description: "Native integration with GitHub Actions workflows"
      },
      {
        icon: "Gitlab",
        title: "GitLab CI",
        description: "Full support for GitLab pipelines and jobs"
      },
      {
        icon: "Server",
        title: "Jenkins",
        description: "Connect to any Jenkins instance, on-prem or cloud"
      },
      {
        icon: "Shield",
        title: "Secret Detection",
        description: "Find exposed API keys, tokens, and credentials"
      },
      {
        icon: "Bug",
        title: "Vulnerability Scanning",
        description: "Detect security issues in dependencies and configs"
      },
      {
        icon: "Zap",
        title: "Real-time Alerts",
        description: "Instant notifications via Slack, Email, or Webhook"
      },
      {
        icon: "FileText",
        title: "Compliance Reports",
        description: "SARIF, PDF, and HTML reports for audits"
      },
      {
        icon: "TrendingUp",
        title: "Analytics Dashboard",
        description: "Track security metrics and trends over time"
      },
      {
        icon: "GitPullRequest",
        title: "Auto-Remediation",
        description: "Automatic pull requests to fix vulnerabilities"
      },
      {
        icon: "Lock",
        title: "Role-Based Access",
        description: "Fine-grained permissions for teams"
      },
      {
        icon: "Search",
        title: "Advanced Search",
        description: "Query logs with powerful filters and regex"
      },
      {
        icon: "Download",
        title: "Export Anywhere",
        description: "Export logs as JSON, CSV, or raw text"
      }
    ]
  },

  // ============================================
  //          INTEGRATIONS
  // ============================================
  integrations: {
    badge: "Integrations",
    title: "Works With Your Favorite Tools",
    description: "Seamlessly integrate with the tools you already use every day.",
    categories: [
      {
        name: "CI/CD Platforms",
        tools: [
          { name: "GitHub Actions", logo: "/logos/github.svg", status: "Available" },
          { name: "GitLab CI", logo: "/logos/gitlab.svg", status: "Available" },
          { name: "Jenkins", logo: "/logos/jenkins.svg", status: "Available" },
          { name: "CircleCI", logo: "/logos/circleci.svg", status: "Coming Soon" },
          { name: "Travis CI", logo: "/logos/travis.svg", status: "Coming Soon" }
        ]
      },
      {
        name: "Notifications",
        tools: [
          { name: "Slack", logo: "/logos/slack.svg", status: "Available" },
          { name: "Microsoft Teams", logo: "/logos/teams.svg", status: "Available" },
          { name: "Email", logo: "/logos/email.svg", status: "Available" },
          { name: "PagerDuty", logo: "/logos/pagerduty.svg", status: "Coming Soon" }
        ]
      },
      {
        name: "Security Tools",
        tools: [
          { name: "Snyk", logo: "/logos/snyk.svg", status: "Available" },
          { name: "SonarQube", logo: "/logos/sonarqube.svg", status: "Available" },
          { name: "Trivy", logo: "/logos/trivy.svg", status: "Coming Soon" },
          { name: "OWASP ZAP", logo: "/logos/zap.svg", status: "Coming Soon" }
        ]
      },
      {
        name: "Development",
        tools: [
          { name: "VS Code", logo: "/logos/vscode.svg", status: "Available" },
          { name: "JetBrains IDEs", logo: "/logos/jetbrains.svg", status: "Coming Soon" },
          { name: "Jira", logo: "/logos/jira.svg", status: "Available" },
          { name: "Linear", logo: "/logos/linear.svg", status: "Coming Soon" }
        ]
      }
    ]
  },

  // ============================================
  //          USE CASES
  // ============================================
  useCases: {
    badge: "Use Cases",
    title: "Built for Every Team",
    cases: [
      {
        persona: "Security Engineers",
        avatar: "🛡️",
        challenge: "Manually reviewing thousands of pipeline logs for security issues",
        solution: "Automated vulnerability detection with instant alerts",
        results: [
          "95% reduction in manual review time",
          "Detect secrets in real-time",
          "Compliance reports in minutes"
        ],
        quote: {
          text: "SafeOps cut our security review time from 12 hours to 30 minutes per week.",
          author: "Sarah Chen",
          role: "Security Lead",
          company: "TechCorp"
        }
      },
      {
        persona: "DevOps Teams",
        avatar: "⚙️",
        challenge: "No visibility into what's happening across multiple CI/CD platforms",
        solution: "Unified dashboard for GitHub, GitLab, and Jenkins",
        results: [
          "Single pane of glass for all pipelines",
          "Real-time monitoring and alerts",
          "Faster incident response"
        ],
        quote: {
          text: "We finally have visibility into our entire CI/CD ecosystem in one place.",
          author: "Michael Rodriguez",
          role: "DevOps Manager",
          company: "CloudScale"
        }
      },
      {
        persona: "Compliance Officers",
        avatar: "📋",
        challenge: "Proving compliance with SOC 2, ISO 27001, and other frameworks",
        solution: "Automated compliance reporting with audit trails",
        results: [
          "SOC 2 ready in weeks, not months",
          "Automated SARIF reports",
          "Complete audit trail"
        ],
        quote: {
          text: "SafeOps made our SOC 2 audit painless with automated compliance reports.",
          author: "David Kim",
          role: "Compliance Director",
          company: "FinTech Inc"
        }
      },
      {
        persona: "Engineering Leaders",
        avatar: "👔",
        challenge: "Balancing speed of delivery with security requirements",
        solution: "Shift-left security without slowing down deployments",
        results: [
          "No impact on deployment velocity",
          "Catch issues before production",
          "Measurable security improvement"
        ],
        quote: {
          text: "We ship 10x faster now because security is automated, not a bottleneck.",
          author: "Emily Watson",
          role: "VP of Engineering",
          company: "StartupX"
        }
      }
    ]
  },

  // ============================================
  //          PRICING
  // ============================================
  pricing: {
    badge: "Simple Pricing",
    title: "Plans That Scale With You",
    description: "Start free, upgrade when you need more. No hidden fees.",
    plans: [
      {
        name: "Free",
        price: "$0",
        period: "forever",
        description: "Perfect for personal projects and small teams",
        features: [
          "Up to 100 pipeline runs/month",
          "1 CI/CD platform integration",
          "Basic vulnerability detection",
          "7-day log retention",
          "Email support",
          "Community access"
        ],
        cta: "Start Free",
        highlighted: false
      },
      {
        name: "Pro",
        price: "$49",
        period: "per user/month",
        description: "For growing teams that need more power",
        features: [
          "Unlimited pipeline runs",
          "All CI/CD platforms (GitHub, GitLab, Jenkins)",
          "Advanced vulnerability detection",
          "90-day log retention",
          "Auto-remediation with PR creation",
          "Slack & Email notifications",
          "Priority support",
          "SARIF reports",
          "Custom rules"
        ],
        cta: "Start 14-Day Trial",
        highlighted: true,
        badge: "Most Popular"
      },
      {
        name: "Enterprise",
        price: "Custom",
        period: "contact us",
        description: "For organizations with advanced security needs",
        features: [
          "Everything in Pro",
          "Unlimited users",
          "Unlimited log retention",
          "On-premise deployment",
          "SSO (SAML, OAuth)",
          "Custom integrations",
          "Dedicated support engineer",
          "SLA guarantee (99.9%)",
          "Advanced analytics",
          "White-label options"
        ],
        cta: "Contact Sales",
        highlighted: false
      }
    ],
    faq: [
      {
        q: "Can I change plans later?",
        a: "Yes! Upgrade or downgrade anytime. Changes take effect immediately."
      },
      {
        q: "What payment methods do you accept?",
        a: "We accept all major credit cards, PayPal, and invoice billing for Enterprise."
      },
      {
        q: "Is there a free trial?",
        a: "Yes! Pro plan includes a 14-day free trial. No credit card required."
      },
      {
        q: "What happens to my data if I cancel?",
        a: "You can export all your data anytime. We retain data for 30 days after cancellation."
      }
    ]
  },

  // ============================================
  //          SOCIAL PROOF
  // ============================================
  socialProof: {
    badge: "Trusted By",
    title: "Join 1,000+ Teams Securing Their Pipelines",
    logos: [
      { name: "GitHub", logo: "/logos/customers/github.svg" },
      { name: "GitLab", logo: "/logos/customers/gitlab.svg" },
      { name: "Atlassian", logo: "/logos/customers/atlassian.svg" },
      { name: "Stripe", logo: "/logos/customers/stripe.svg" },
      { name: "Shopify", logo: "/logos/customers/shopify.svg" },
      { name: "Coinbase", logo: "/logos/customers/coinbase.svg" }
    ],
    testimonials: [
      {
        quote: "SafeOps has become an essential part of our security workflow. It's like having a security engineer watching every deployment.",
        author: "Alex Johnson",
        role: "CTO",
        company: "CloudNative Inc",
        avatar: "/avatars/alex.jpg",
        rating: 5
      },
      {
        quote: "The auto-remediation feature alone saved us hundreds of hours. Pull requests are created automatically with fixes.",
        author: "Priya Patel",
        role: "Senior DevOps Engineer",
        company: "FinTech Solutions",
        avatar: "/avatars/priya.jpg",
        rating: 5
      },
      {
        quote: "We detected and fixed a critical API key leak within 5 minutes of it appearing in logs. SafeOps paid for itself on day one.",
        author: "Marcus Williams",
        role: "Security Architect",
        company: "Global Bank Corp",
        avatar: "/avatars/marcus.jpg",
        rating: 5
      }
    ],
    stats: {
      title: "By The Numbers",
      metrics: [
        { value: "10,000+", label: "Pipelines Monitored", icon: "Activity" },
        { value: "50,000+", label: "Vulnerabilities Detected", icon: "Shield" },
        { value: "1,000+", label: "Teams Protected", icon: "Users" },
        { value: "99.9%", label: "Uptime SLA", icon: "Zap" }
      ]
    }
  },

  // ============================================
  //          SECURITY & COMPLIANCE
  // ============================================
  security: {
    badge: "Enterprise Security",
    title: "Built With Security in Mind",
    description: "Your data is encrypted, compliant, and always under your control.",
    features: [
      {
        icon: "Lock",
        title: "End-to-End Encryption",
        description: "All data is encrypted at rest (AES-256) and in transit (TLS 1.3)"
      },
      {
        icon: "Shield",
        title: "SOC 2 Type II Certified",
        description: "Independently audited for security, availability, and confidentiality"
      },
      {
        icon: "FileCheck",
        title: "GDPR & CCPA Compliant",
        description: "Full compliance with global data privacy regulations"
      },
      {
        icon: "Server",
        title: "On-Premise Options",
        description: "Deploy on your infrastructure for maximum control"
      },
      {
        icon: "Eye",
        title: "Audit Logs",
        description: "Complete audit trail of all actions and access"
      },
      {
        icon: "Users",
        title: "SSO & MFA",
        description: "SAML, OAuth, and multi-factor authentication support"
      }
    ],
    certifications: [
      { name: "SOC 2 Type II", logo: "/certs/soc2.svg" },
      { name: "ISO 27001", logo: "/certs/iso27001.svg" },
      { name: "GDPR", logo: "/certs/gdpr.svg" },
      { name: "HIPAA", logo: "/certs/hipaa.svg" }
    ]
  },

  // ============================================
  //          CTA SECTION
  // ============================================
  finalCta: {
    badge: "Ready to Get Started?",
    title: "Secure Your Pipeline Today",
    description: "Join 1,000+ teams using SafeOps to detect and fix vulnerabilities automatically.",
    stats: [
      "✅ Free 14-day trial",
      "✅ No credit card required",
      "✅ Setup in 5 minutes",
      "✅ Cancel anytime"
    ],
    cta: {
      primary: "Start Free Trial",
      secondary: "Schedule Demo"
    }
  },

  // ============================================
  //          FOOTER
  // ============================================
  footer: {
    company: {
      name: "SafeOps",
      tagline: "Secure Your CI/CD Pipeline",
      description: "Automated security for modern DevOps teams. Detect vulnerabilities, fix issues, and stay compliant."
    },
    links: {
      product: [
        { label: "Features", href: "/features" },
        { label: "Integrations", href: "/integrations" },
        { label: "Pricing", href: "/pricing" },
        { label: "Changelog", href: "/changelog" },
        { label: "Roadmap", href: "/roadmap" }
      ],
      resources: [
        { label: "Documentation", href: "/docs" },
        { label: "API Reference", href: "/api" },
        { label: "Tutorials", href: "/tutorials" },
        { label: "Blog", href: "/blog" },
        { label: "Community", href: "/community" }
      ],
      company: [
        { label: "About Us", href: "/about" },
        { label: "Careers", href: "/careers" },
        { label: "Contact", href: "/contact" },
        { label: "Partners", href: "/partners" },
        { label: "Press Kit", href: "/press" }
      ],
      legal: [
        { label: "Privacy Policy", href: "/privacy" },
        { label: "Terms of Service", href: "/terms" },
        { label: "Security", href: "/security" },
        { label: "Compliance", href: "/compliance" },
        { label: "Cookie Policy", href: "/cookies" }
      ]
    },
    social: [
      { icon: "Github", href: "https://github.com/safeops", label: "GitHub" },
      { icon: "Twitter", href: "https://twitter.com/safeops", label: "Twitter" },
      { icon: "Linkedin", href: "https://linkedin.com/company/safeops", label: "LinkedIn" },
      { icon: "Youtube", href: "https://youtube.com/@safeops", label: "YouTube" }
    ],
    copyright: "© 2025 SafeOps. All rights reserved."
  }
};

