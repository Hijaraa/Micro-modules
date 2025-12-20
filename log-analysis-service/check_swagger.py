"""
Script rapide pour vérifier que Swagger fonctionne
"""

import requests
import sys

def check_swagger():
    """Vérifie que Swagger est accessible"""
    base_url = "http://localhost:8000"
    
    endpoints_to_check = [
        ("/", "Root endpoint"),
        ("/docs", "Swagger UI"),
        ("/redoc", "ReDoc"),
        ("/openapi.json", "OpenAPI schema"),
        ("/health", "Health check"),
    ]
    
    print("🔍 Vérification de l'API...")
    print("=" * 60)
    
    all_ok = True
    
    for endpoint, description in endpoints_to_check:
        url = f"{base_url}{endpoint}"
        try:
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                print(f"✅ {description:20} - {url}")
            else:
                print(f"⚠️  {description:20} - {url} (Status: {response.status_code})")
                all_ok = False
        except requests.exceptions.ConnectionError:
            print(f"❌ {description:20} - Service non accessible")
            print(f"   Assurez-vous que le service est démarré: python main.py")
            all_ok = False
            break
        except Exception as e:
            print(f"❌ {description:20} - Erreur: {e}")
            all_ok = False
    
    print("=" * 60)
    
    if all_ok:
        print("\n🎉 Tous les endpoints sont accessibles!")
        print("\n📚 Accédez à Swagger UI: http://localhost:8000/docs")
        print("📖 Accédez à ReDoc: http://localhost:8000/redoc")
    else:
        print("\n⚠️  Certains endpoints ne sont pas accessibles")
        sys.exit(1)

if __name__ == "__main__":
    check_swagger()


