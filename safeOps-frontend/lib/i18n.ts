/**
 * Internationalization (i18n) Support
 * Supports French (FR) and English (EN)
 */

export type Language = 'en' | 'fr'

const translations = {
  en: {
    // Landing Page
    landing: {
      title: "SafeOps LogMiner",
      subtitle: "Intelligent CI/CD Log Collection & Analysis Platform",
      description: "Centralize, analyze, and monitor logs from GitHub Actions, GitLab CI, and Jenkins in one powerful platform.",
      getStarted: "Get Started",
      signIn: "Sign In",
      signUp: "Sign Up",
      features: {
        title: "Why Choose SafeOps LogMiner?",
        centralized: {
          title: "Centralized Collection",
          desc: "Collect logs from all your CI/CD platforms in one place"
        },
        realtime: {
          title: "Real-time Monitoring",
          desc: "Monitor your pipelines and workflows in real-time with webhooks"
        },
        analysis: {
          title: "Advanced Analysis",
          desc: "Parse, analyze, and extract insights from your logs"
        },
        security: {
          title: "Security First",
          desc: "Detect secrets and security issues in your logs"
        }
      },
      cta: {
        title: "Ready to get started?",
        subtitle: "Join thousands of developers using SafeOps LogMiner"
      }
    },
    // Common
    common: {
      loading: "Loading...",
      error: "Error",
      success: "Success",
      cancel: "Cancel",
      save: "Save",
      delete: "Delete",
      edit: "Edit",
      view: "View",
      close: "Close",
      back: "Back",
      next: "Next",
      previous: "Previous",
      search: "Search",
      filter: "Filter",
      refresh: "Refresh"
    },
    // Statistics
    stats: {
      title: "Statistics",
      subtitle: "Overview of collected logs and performance metrics",
      totalLogs: "Total Logs",
      successRate: "Success Rate",
      failureRate: "Failure Rate",
      avgDuration: "Avg Duration",
      platformBreakdown: "Platform Breakdown",
      successExecutions: "Successful executions",
      failedExecutions: "Failed executions",
      averageExecutionTime: "Average execution time",
      allCollectedLogs: "All collected logs"
    }
  },
  fr: {
    // Landing Page
    landing: {
      title: "SafeOps LogMiner",
      subtitle: "Plateforme Intelligente de Collecte et d'Analyse de Logs CI/CD",
      description: "Centralisez, analysez et surveillez les logs de GitHub Actions, GitLab CI et Jenkins dans une plateforme puissante.",
      getStarted: "Commencer",
      signIn: "Se Connecter",
      signUp: "S'inscrire",
      features: {
        title: "Pourquoi Choisir SafeOps LogMiner?",
        centralized: {
          title: "Collecte Centralisée",
          desc: "Collectez les logs de toutes vos plateformes CI/CD en un seul endroit"
        },
        realtime: {
          title: "Surveillance en Temps Réel",
          desc: "Surveillez vos pipelines et workflows en temps réel avec des webhooks"
        },
        analysis: {
          title: "Analyse Avancée",
          desc: "Analysez, parsez et extrayez des insights de vos logs"
        },
        security: {
          title: "Sécurité d'Abord",
          desc: "Détectez les secrets et problèmes de sécurité dans vos logs"
        }
      },
      cta: {
        title: "Prêt à commencer?",
        subtitle: "Rejoignez des milliers de développeurs utilisant SafeOps LogMiner"
      }
    },
    // Common
    common: {
      loading: "Chargement...",
      error: "Erreur",
      success: "Succès",
      cancel: "Annuler",
      save: "Enregistrer",
      delete: "Supprimer",
      edit: "Modifier",
      view: "Voir",
      close: "Fermer",
      back: "Retour",
      next: "Suivant",
      previous: "Précédent",
      search: "Rechercher",
      filter: "Filtrer",
      refresh: "Actualiser"
    },
    // Statistics
    stats: {
      title: "Statistiques",
      subtitle: "Vue d'ensemble des logs collectés et métriques de performance",
      totalLogs: "Total des Logs",
      successRate: "Taux de Réussite",
      failureRate: "Taux d'Échec",
      avgDuration: "Durée Moyenne",
      platformBreakdown: "Répartition par Plateforme",
      successExecutions: "Exécutions réussies",
      failedExecutions: "Exécutions échouées",
      averageExecutionTime: "Temps d'exécution moyen",
      allCollectedLogs: "Tous les logs collectés"
    }
  }
} as const

let currentLanguage: Language = 'en'

export function setLanguage(lang: Language) {
  currentLanguage = lang
  if (typeof window !== 'undefined') {
    localStorage.setItem('language', lang)
  }
}

export function getLanguage(): Language {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem('language') as Language
    if (stored && (stored === 'en' || stored === 'fr')) {
      currentLanguage = stored
      return stored
    }
  }
  return currentLanguage
}

export function t(key: string): string {
  const keys = key.split('.')
  let value: any = translations[currentLanguage]
  
  for (const k of keys) {
    value = value?.[k]
    if (value === undefined) {
      // Fallback to English
      value = translations.en
      for (const k2 of keys) {
        value = value?.[k2]
      }
      break
    }
  }
  
  return typeof value === 'string' ? value : key
}

// Initialize language on load
if (typeof window !== 'undefined') {
  getLanguage()
}

