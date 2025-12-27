"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, CheckCircle2 } from "lucide-react"

export default function DevSetupPage() {
  const router = useRouter()

  const createDevToken = () => {
    // Create a development token to bypass authentication
    localStorage.setItem("token", "dev-token-for-testing-vulndetector-fixsuggester")
    localStorage.setItem("username", "dev-user")
    
    // Redirect to dashboard
    window.location.href = "/dashboard"
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-2xl">
        <CardHeader className="text-center space-y-4">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-primary/10 p-6">
              <Shield className="w-12 h-12 text-primary" />
            </div>
          </div>
          <CardTitle className="text-4xl">🛠️ Mode Développement</CardTitle>
          <CardDescription className="text-lg">
            Bypass Setup pour Tester les Microservices
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="text-center space-y-4">
            <p className="text-muted-foreground text-lg">
              Cette page permet de créer un token de développement pour tester
              les microservices VulnDetector et FixSuggester sans démarrer le backend complet.
            </p>
            <div className="h-px bg-border w-full" />
            <div className="p-4 bg-muted/50 rounded-lg text-left space-y-2">
              <p className="font-semibold">Microservices disponibles:</p>
              <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                <li>✅ VulnDetector - Port 8001</li>
                <li>✅ FixSuggester - Port 8002</li>
                <li>✅ Frontend - Port 3000</li>
              </ul>
            </div>
            <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg">
              <p className="text-sm text-amber-800 dark:text-amber-200">
                <strong>Note:</strong> Ce token est uniquement pour le développement.
                Il ne fonctionnera pas avec les fonctionnalités nécessitant le backend principal.
              </p>
            </div>
          </div>
          <Button
            onClick={createDevToken}
            className="w-full"
            size="lg"
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Créer Token de Développement et Accéder au Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

