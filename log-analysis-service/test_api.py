"""
Script de test pour l'API SafeOps Log Analysis
Teste que l'API appelle correctement le modèle et retourne les résultats attendus
"""

import requests
import json
import time
from datetime import datetime

# Configuration
API_BASE_URL = "http://localhost:8000"
MAX_RETRIES = 30  # Attendre jusqu'à 30 secondes pour le démarrage
RETRY_DELAY = 1   # Attendre 1 seconde entre les tentatives

def wait_for_service():
    """Attend que le service soit prêt"""
    print("⏳ Attente du démarrage du service...")
    for i in range(MAX_RETRIES):
        try:
            response = requests.get(f"{API_BASE_URL}/health", timeout=2)
            if response.status_code == 200:
                print("✅ Service prêt!")
                return True
        except requests.exceptions.RequestException:
            pass
        time.sleep(RETRY_DELAY)
        print(f"   Tentative {i+1}/{MAX_RETRIES}...")
    return False

def test_health_endpoint():
    """Teste l'endpoint de santé"""
    print("\n📋 Test 1: Endpoint de santé")
    try:
        response = requests.get(f"{API_BASE_URL}/")
        print(f"   Status: {response.status_code}")
        data = response.json()
        print(f"   Réponse: {json.dumps(data, indent=2, ensure_ascii=False)}")
        return response.status_code == 200
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        return False

def test_health_check():
    """Teste l'endpoint /health"""
    print("\n📋 Test 2: Health check détaillé")
    try:
        response = requests.get(f"{API_BASE_URL}/health")
        print(f"   Status: {response.status_code}")
        data = response.json()
        print(f"   Réponse: {json.dumps(data, indent=2, ensure_ascii=False)}")
        return response.status_code == 200 and data.get('status') == 'healthy'
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        return False

def test_analyze_with_error():
    """Teste l'analyse avec un log contenant des erreurs"""
    print("\n📋 Test 3: Analyse d'un log avec erreurs")
    
    test_data = {
        "log_content": """[2024-01-15 10:00:00] Step: Install dependencies
npm ERR! code ENOTFOUND
npm ERR! syscall getaddrinfo
ERROR: npm install failed
npm ERR! network request failed
Duration: 45.2 seconds""",
        "job_id": "test-job-error-001",
        "platform": "GitHub Actions",
        "timestamp": datetime.now().isoformat(),
        "pipeline_name": "test-pipeline"
    }
    
    try:
        print(f"   Envoi de la requête...")
        response = requests.post(
            f"{API_BASE_URL}/analyze",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=60  # 60 secondes pour l'analyse
        )
        
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n   ✅ Analyse réussie!")
            print(f"\n   Résultats:")
            print(f"   - Anomalie détectée: {data.get('is_anomaly')}")
            print(f"   - Score d'anomalie: {data.get('anomaly_score')}")
            print(f"   - Classification: {data.get('diagnostic', {}).get('classification')}")
            print(f"   - Sévérité: {data.get('diagnostic', {}).get('severity')}")
            print(f"   - Cause racine: {data.get('diagnostic', {}).get('root_cause', 'N/A')[:100]}...")
            print(f"   - Métriques:")
            metrics = data.get('metrics', {})
            print(f"     * Durée: {metrics.get('duration_seconds', 0)}s")
            print(f"     * Erreurs: {metrics.get('error_count', 0)}")
            print(f"     * Avertissements: {metrics.get('warning_count', 0)}")
            
            print(f"\n   Réponse complète (JSON):")
            print(json.dumps(data, indent=2, ensure_ascii=False))
            
            # Vérifications
            assert data.get('is_anomaly') == True, "Une anomalie devrait être détectée"
            assert data.get('anomaly_score', 0) >= 0, "Le score d'anomalie devrait être >= 0"
            assert 'diagnostic' in data, "Le diagnostic devrait être présent"
            assert 'metrics' in data, "Les métriques devraient être présentes"
            
            print(f"\n   ✅ Tous les tests de validation ont réussi!")
            return True
        else:
            print(f"   ❌ Erreur HTTP: {response.status_code}")
            print(f"   Réponse: {response.text}")
            return False
            
    except requests.exceptions.Timeout:
        print(f"   ⚠️ Timeout - L'analyse prend trop de temps (>60s)")
        return False
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        import traceback
        traceback.print_exc()
        return False

def test_analyze_with_normal_log():
    """Teste l'analyse avec un log normal (sans erreurs)"""
    print("\n📋 Test 4: Analyse d'un log normal (sans erreurs)")
    
    test_data = {
        "log_content": """[2024-01-15 11:00:00] Starting build...
[2024-01-15 11:00:01] Installing dependencies...
[2024-01-15 11:00:45] Dependencies installed successfully
[2024-01-15 11:00:46] Running tests...
[2024-01-15 11:02:30] All tests passed
[2024-01-15 11:02:31] Build completed successfully
Duration: 151.2 seconds
Memory used: 1024 MB
CPU usage: 45%""",
        "job_id": "test-job-normal-001",
        "platform": "GitHub Actions",
        "timestamp": datetime.now().isoformat(),
        "pipeline_name": "test-pipeline"
    }
    
    try:
        print(f"   Envoi de la requête...")
        response = requests.post(
            f"{API_BASE_URL}/analyze",
            json=test_data,
            headers={"Content-Type": "application/json"},
            timeout=60
        )
        
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"\n   ✅ Analyse réussie!")
            print(f"   - Anomalie détectée: {data.get('is_anomaly')}")
            print(f"   - Score d'anomalie: {data.get('anomaly_score')}")
            print(f"   - Classification: {data.get('diagnostic', {}).get('classification')}")
            
            return True
        else:
            print(f"   ❌ Erreur HTTP: {response.status_code}")
            print(f"   Réponse: {response.text}")
            return False
            
    except Exception as e:
        print(f"   ❌ Erreur: {e}")
        return False

def main():
    """Fonction principale de test"""
    print("=" * 60)
    print("🧪 Tests de l'API SafeOps Log Analysis")
    print("=" * 60)
    
    # Attendre que le service soit prêt
    if not wait_for_service():
        print("\n❌ Le service n'est pas disponible après l'attente.")
        print("   Assurez-vous que le service est démarré avec: python main.py")
        return
    
    # Exécuter les tests
    results = []
    
    results.append(("Health endpoint", test_health_endpoint()))
    results.append(("Health check", test_health_check()))
    results.append(("Analyse avec erreurs", test_analyze_with_error()))
    results.append(("Analyse log normal", test_analyze_with_normal_log()))
    
    # Résumé
    print("\n" + "=" * 60)
    print("📊 Résumé des tests")
    print("=" * 60)
    
    for test_name, result in results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status} - {test_name}")
    
    total = len(results)
    passed = sum(1 for _, result in results if result)
    
    print(f"\nTotal: {passed}/{total} tests réussis")
    
    if passed == total:
        print("\n🎉 Tous les tests ont réussi!")
    else:
        print(f"\n⚠️ {total - passed} test(s) ont échoué")

if __name__ == "__main__":
    main()


