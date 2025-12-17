# 🧪 Tester le PDF Amélioré dans Postman

## 🚀 Guide Rapide

### Étape 1 : Vérifier que le Backend est en cours d'exécution

```powershell
# Dans un terminal
cd ReportGenerator
mvn spring-boot:run
```

Attendez le message : `Started ReportGeneratorApplication`

---

### Étape 2 : Générer un Rapport de Test

```powershell
# Dans un autre terminal
cd ReportGenerator
.\test-generate-report.ps1
```

**Notez le `Report ID` affiché**, par exemple : `7f5f3d92-a410-4a12-8d9f-f0113661e92d`

---

### Étape 3 : Tester dans Postman

#### Option A : Utiliser la Collection Postman

1. **Ouvrir Postman**

2. **Importer la Collection** :
   - Cliquez sur **"Import"**
   - Sélectionnez : `ReportGenerator.postman_collection.json`
   - La collection "ReportGenerator API" apparaît

3. **Créer un Environnement** :
   - Cliquez sur **"Environments"** (icône œil)
   - Cliquez sur **"+"** pour créer un nouvel environnement
   - Nom : `ReportGenerator`
   - Ajoutez les variables :
     - `base_url` = `http://localhost:8085`
     - `report_id` = `[VOTRE_REPORT_ID]` (remplacez par l'ID du rapport généré)

4. **Sélectionner l'Environnement** :
   - Dans le menu déroulant en haut à droite, sélectionnez `ReportGenerator`

5. **Tester le PDF** :
   - Dans la collection, allez à : **Reports > Get Report by ID (PDF)**
   - Cliquez sur **"Send and Download"** (bouton à côté de Send)
   - Le PDF sera téléchargé automatiquement

---

#### Option B : Requête Manuelle

1. **Créer une nouvelle requête GET** :
   ```
   GET http://localhost:8085/api/reports/{REPORT_ID}?format=pdf
   ```
   
   Remplacez `{REPORT_ID}` par votre ID de rapport

2. **Ajouter le Header** :
   ```
   Accept: application/pdf
   ```

3. **Envoyer et Télécharger** :
   - Cliquez sur **"Send and Download"**
   - Le PDF sera sauvegardé dans votre dossier de téléchargements

---

## ✅ Vérifications dans Postman

### Response Status
- ✅ **200 OK** : Succès
- ❌ **404 Not Found** : Vérifiez le `report_id`
- ❌ **500 Internal Server Error** : Vérifiez les logs du backend

### Response Headers
Vérifiez que vous voyez :
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="report_xxx.pdf"
```

### Response Body
- Le body doit être en **binaire** (non lisible en texte)
- Dans Postman, vous verrez : `[Binary data - 12345 bytes]`

---

## 🎨 Vérifications du PDF Amélioré

Ouvrez le PDF téléchargé et vérifiez :

### ✅ Page 1 : Page de Garde
- [ ] Fond coloré (gris foncé/bleu)
- [ ] Titre "DevOps Security Report" en grand et centré
- [ ] Nom du projet dans une boîte colorée
- [ ] Date de génération visible
- [ ] Report ID visible en bas

### ✅ Page 2 : Table des Matières
- [ ] Titre "Table of Contents"
- [ ] Liste numérotée (1, 2, 3, 4, 5...)
- [ ] Numéros de page indiqués
- [ ] En-tête avec nom du projet
- [ ] Pied de page avec "Page 2"

### ✅ Page 3 : Executive Summary
- [ ] Section numérotée "1. Executive Summary"
- [ ] Barre colorée à gauche du titre
- [ ] **Boîte Security Score** :
  - Couleur verte si score ≥ 80
  - Couleur jaune si score 60-79
  - Couleur orange si score 40-59
  - Couleur rouge si score < 40
- [ ] **Boîte Total Vulnerabilities**
- [ ] **4 boîtes de sévérité** :
  - Critical (rouge)
  - High (orange)
  - Medium (jaune)
  - Low (vert)

### ✅ Page 4 : Project Information
- [ ] Section "2. Project Information"
- [ ] Informations formatées :
  - Project Name
  - Platform
  - Pipeline ID
  - Branch
  - Commit SHA
  - Generated date

### ✅ Page 5+ : Vulnerabilities Details
- [ ] Section "3. Vulnerabilities Details"
- [ ] **Tableau formaté** avec :
  - En-tête coloré (bleu/gris)
  - Colonnes : Type, Severity, Line, Value (Masked)
  - Lignes alternées (gris clair/blanc)
  - **Couleurs dans la colonne Severity** :
    - CRITICAL en rouge
    - HIGH en orange
    - MEDIUM en jaune
    - LOW en vert

### ✅ Recommendations
- [ ] Section "4. Recommendations"
- [ ] Boîtes jaunes avec bordures
- [ ] Numérotation (1, 2, 3...)
- [ ] Texte lisible

### ✅ Pipeline Evolution History
- [ ] Section "5. Pipeline Evolution History"
- [ ] Tableau avec en-tête
- [ ] Colonnes : Date, Score, Total, Critical, High, Medium, Low
- [ ] Maximum 10 entrées affichées

### ✅ En-têtes et Pieds de Page (toutes les pages sauf page de garde)
- [ ] En-tête avec :
  - Nom du projet à gauche
  - "DevOps Security Report" à droite
  - Ligne de séparation
- [ ] Pied de page avec :
  - Numéro de page centré

---

## 📸 Exemple de Requête Postman

### Configuration de la Requête

**Method:** `GET`

**URL:**
```
http://localhost:8085/api/reports/7f5f3d92-a410-4a12-8d9f-f0113661e92d?format=pdf
```

**Headers:**
```
Accept: application/pdf
```

**Params (Query):**
- `format` = `pdf`

---

## 🔧 Dépannage

### Problème : "404 Not Found"
**Solutions :**
1. Vérifiez que le `report_id` est correct
2. Vérifiez que le backend est en cours d'exécution
3. Testez d'abord : `GET http://localhost:8085/api/reports/project/test-project`

### Problème : "500 Internal Server Error"
**Solutions :**
1. Vérifiez les logs du backend
2. Vérifiez que le répertoire `reports/pdf/` existe
3. Vérifiez les permissions d'écriture

### Problème : PDF corrompu ou vide
**Solutions :**
1. Régénérez le rapport
2. Vérifiez les logs pour les erreurs
3. Vérifiez que le PDF a été généré : `reports/pdf/report_xxx.pdf`

### Problème : PDF ne s'affiche pas correctement
**Solutions :**
1. Utilisez un lecteur PDF moderne (Adobe Reader, Chrome, Edge)
2. Vérifiez que le PDF n'est pas corrompu
3. Téléchargez à nouveau

---

## 📊 Comparaison Avant/Après

### ❌ Avant (Structure Simple)
- Une seule page
- Texte simple sans formatage
- Pas de couleurs
- Pas de tableaux
- Pas de structure claire

### ✅ Après (Structure Améliorée)
- **Page de garde professionnelle**
- **Table des matières**
- **Sections numérotées**
- **Couleurs pour les métriques**
- **Tableaux formatés**
- **En-têtes et pieds de page**
- **Gestion des pages multiples**
- **Mise en page professionnelle**

---

## 🎯 Test Rapide (3 Étapes)

1. **Générer un rapport** :
   ```powershell
   .\test-generate-report.ps1
   ```

2. **Copier le Report ID** depuis la sortie

3. **Dans Postman** :
   - `GET http://localhost:8085/api/reports/{REPORT_ID}?format=pdf`
   - Cliquer sur **"Send and Download"**
   - Ouvrir le PDF et vérifier la structure améliorée !

---

## 📝 Checklist Complète

- [ ] Backend en cours d'exécution
- [ ] Rapport généré avec succès
- [ ] Report ID copié
- [ ] Postman configuré
- [ ] PDF téléchargé
- [ ] Page de garde vérifiée
- [ ] Table des matières vérifiée
- [ ] Executive Summary avec boîtes colorées
- [ ] Tableau des vulnérabilités formaté
- [ ] Recommendations avec boîtes jaunes
- [ ] Pipeline History avec tableau
- [ ] En-têtes et pieds de page présents

---

**🎉 Le PDF est maintenant beaucoup plus professionnel !**

Testez-le et dites-moi ce que vous en pensez ! 🚀

