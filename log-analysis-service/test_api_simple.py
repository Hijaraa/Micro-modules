"""
Script de test simple et rapide pour l'API
"""

import requests
import json

API_URL = "http://localhost:8000/analyze"

# Test avec un log contenant des erreurs
test_data = {
    "log_content": """ERROR: npm install failed
npm ERR! code ENOTFOUND
npm ERR! network request failed""",
    "job_id": "test-001",
    "platform": "GitHub Actions"
}

print("🚀 Test de l'API...")
print(f"📤 Envoi de la requête à {API_URL}")

try:
    response = requests.post(API_URL, json=test_data, timeout=60)
    
    print(f"\n📥 Status: {response.status_code}")
    
    if response.status_code == 200:
        result = response.json()
        print("\n✅ Succès! Résultats:")
        print(f"   - Anomalie: {result.get('is_anomaly')}")
        print(f"   - Score: {result.get('anomaly_score')}")
        print(f"   - Classification: {result.get('diagnostic', {}).get('classification')}")
        print(f"   - Sévérité: {result.get('diagnostic', {}).get('severity')}")
        print(f"\n📋 Réponse complète:")
        print(json.dumps(result, indent=2, ensure_ascii=False))
    else:
        print(f"\n❌ Erreur: {response.status_code}")
        print(response.text)
        
except requests.exceptions.ConnectionError:
    print("❌ Impossible de se connecter au service.")
    print("   Assurez-vous que le service est démarré: python main.py")
except Exception as e:
    print(f"❌ Erreur: {e}")


