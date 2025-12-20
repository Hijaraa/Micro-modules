# Module pour microservice - Fonctions d'analyse des logs CI/CD
# Utilise Log Surgeon SLM pour l'analyse détaillée

import json
import re
import sys
import numpy as np
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import PeftModel
import torch
import pickle
import warnings
warnings.filterwarnings('ignore')


# Configuration du modèle
BASE_MODEL = "Qwen/Qwen2.5-1.5B-Instruct"
PEFT_MODEL = "sylvester-francis/log-surgeon-slm"

# Variables globales pour le modèle (seront initialisées au démarrage)
tokenizer = None
model = None
analyzer = None


def initialize_model():
    """Initialise le modèle Log Surgeon SLM et le tokenizer"""
    global tokenizer, model
    
    if tokenizer is not None and model is not None:
        return  # Déjà initialisé
    
    print("📥 Loading Log Surgeon SLM model...")
    
    # Charger le tokenizer
    tokenizer = AutoTokenizer.from_pretrained(PEFT_MODEL, trust_remote_code=True)
    
    # Charger le modèle de base
    print("   Loading base model...")
    base_model = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL,
        dtype=torch.float16 if torch.cuda.is_available() else torch.float32,
        device_map="auto" if torch.cuda.is_available() else None,
        resume_download=True,
        trust_remote_code=True
    )
    
    # Charger les adaptateurs LoRA
    print("   Loading LoRA adapters...")
    model = PeftModel.from_pretrained(base_model, PEFT_MODEL)
    
    # Mettre en mode évaluation
    model.eval()
    
    print("✅ Model loaded successfully!")
    print(f"   Device: {next(model.parameters()).device}")
    print(f"   Dtype: {next(model.parameters()).dtype}")


def load_behavioral_analyzer(filepath: str = "behavioral_analyzer.pkl"):
    """Charge l'analyseur comportemental depuis un fichier pickle"""
    global analyzer
    
    try:
        # S'assurer que BehavioralAnalyzer est disponible dans __main__ pour pickle
        # Cela permet de charger les pickles créés depuis un notebook (où __main__ était utilisé)
        import __main__
        if not hasattr(__main__, 'BehavioralAnalyzer'):
            __main__.BehavioralAnalyzer = BehavioralAnalyzer
        
        with open(filepath, 'rb') as f:
            analyzer = pickle.load(f)
        
        print(f"✅ BehavioralAnalyzer loaded from {filepath}")
        return analyzer
    except FileNotFoundError:
        print(f"⚠️ File {filepath} not found. Creating new BehavioralAnalyzer...")
        analyzer = BehavioralAnalyzer()
        return analyzer
    except Exception as e:
        print(f"⚠️ Error loading {filepath}: {e}. Creating new BehavioralAnalyzer...")
        # En cas d'erreur, créer un nouvel analyseur
        analyzer = BehavioralAnalyzer()
        return analyzer


def _parse_slm_output(raw_text: str) -> dict:
    """
    Parse la sortie brute du SLM pour extraire le JSON structuré.
    
    Essaie dans l'ordre :
    1. Extraire le texte entre <answer> et </answer> si présent
    2. Sinon, prendre le bloc JSON entre la première { et la dernière }
    3. Tenter json.loads() sur ce bloc
    4. Retourner un dict vide {} si le parsing échoue
    
    Args:
        raw_text: Texte brut de la sortie du modèle SLM
    
    Returns:
        dict avec les champs parsés, ou dict vide {} si le parsing échoue
    """
    if not raw_text:
        return {}
    
    # Étape 1: Essayer d'extraire entre <answer> et </answer>
    answer_match = re.search(r'<answer>(.*?)</answer>', raw_text, re.DOTALL | re.IGNORECASE)
    if answer_match:
        content = answer_match.group(1).strip()
    else:
        # Étape 2: Prendre le bloc JSON entre la première { et la dernière }
        first_brace = raw_text.find('{')
        last_brace = raw_text.rfind('}')
        
        if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
            content = raw_text[first_brace:last_brace + 1]
        else:
            return {}
    
    # Étape 3: Tenter json.loads()
    try:
        parsed = json.loads(content)
        if isinstance(parsed, dict):
            return parsed
        else:
            return {}
    except (json.JSONDecodeError, ValueError):
        return {}


def analyze_log_with_slm(log_content: str, platform: str = "CI/CD") -> Dict[str, Any]:
    """
    Analyse un log CI/CD avec Log Surgeon SLM
    
    Args:
        log_content: Contenu brut du log CI/CD
        platform: Plateforme (GitHub Actions, GitLab CI, Jenkins, etc.)
    
    Returns:
        dict avec: failure_region, root_cause, error_classification, fix_suggestions, etc.
    """
    global tokenizer, model
    
    if tokenizer is None or model is None:
        raise RuntimeError("Model not initialized. Call initialize_model() first.")
    
    # Construire le prompt
    prompt = f"""<role>You are a senior CI/CD diagnostics assistant.</role>

<log>
{log_content[:2000]}  # Limiter la taille pour éviter les tokens excessifs
</log>

<task>Analyze the log above. Identify the failure region, determine root cause, classify the error, and suggest fixes.</task>

<output_format>
Respond with valid JSON only in this format:
{{
  "failure_region": "specific lines or section where failure occurred",
  "root_cause": "detailed root cause analysis",
  "error_classification": "one of: CONFIG_ERROR, DEPENDENCY_ERROR, NETWORK_ERROR, CREDENTIALS_ERROR, TEST_FAILURE, LINT_ERROR, INFRASTRUCTURE_ERROR, TIMEOUT",
  "fix_suggestions": ["suggestion 1", "suggestion 2", "suggestion 3"],
  "severity": "low|medium|high|critical",
  "affected_components": ["component1", "component2"]
}}
</output_format>"""

    # Tokeniser
    inputs = tokenizer(prompt, return_tensors="pt", truncation=True, max_length=2048)
    
    # Déplacer sur le bon device
    if torch.cuda.is_available():
        inputs = {k: v.to(model.device) for k, v in inputs.items()}
    
    # Générer la réponse
    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=512,
            temperature=0.3,
            do_sample=True,
            pad_token_id=tokenizer.eos_token_id
        )
    
    # Décoder
    result_text = tokenizer.decode(outputs[0], skip_special_tokens=True)
    
    # Parser la sortie avec la fonction robuste
    parsed_output = _parse_slm_output(result_text)
    
    # Si le parsing a réussi, utiliser les valeurs parsées
    if parsed_output:
        result_json = {
            "failure_region": parsed_output.get("failure_region", "Unable to determine"),
            "root_cause": parsed_output.get("root_cause", "No root cause identified"),
            "error_classification": parsed_output.get("error_classification", "UNKNOWN"),
            "fix_suggestions": parsed_output.get("fix_suggestions", []),
            "severity": parsed_output.get("severity", "medium"),
            "affected_components": parsed_output.get("affected_components", [])
        }
    else:
        # Si le parsing a échoué, créer une structure par défaut
        result_json = {
            "failure_region": "Unable to parse",
            "root_cause": "Failed to parse model output",
            "error_classification": "UNKNOWN",
            "fix_suggestions": ["Review the log manually"],
            "severity": "medium",
            "affected_components": []
        }
    
    # Stocker le texte brut pour un parsing ultérieur si nécessaire
    result_json['raw_output'] = result_text
    
    # Ajouter des métadonnées
    result_json['platform'] = platform
    result_json['analysis_timestamp'] = datetime.now().isoformat()
    result_json['log_length'] = len(log_content)
    
    return result_json


class BehavioralAnalyzer:
    """
    Analyse comportementale des logs CI/CD pour détecter :
    - Exécutions inhabituelles
    - Jobs qui changent de comportement
    - Délais anormaux
    - Écarts par rapport à l'historique
    """
    
    def __init__(self):
        self.history = []  # Historique des analyses
        self.job_patterns = {}  # Patterns par job/pipeline
    
    def extract_metrics(self, log_content: str, analysis_result: Dict) -> Dict[str, Any]:
        """Extrait les métriques comportementales d'un log"""
        metrics = {
            'duration_seconds': self._extract_duration(log_content),
            'error_count': self._count_errors(log_content),
            'warning_count': self._count_warnings(log_content),
            'step_count': self._count_steps(log_content),
            'network_calls': self._count_network_calls(log_content),
            'download_size_mb': self._extract_download_size(log_content),
            'cpu_usage': self._extract_cpu_usage(log_content),
            'memory_usage_mb': self._extract_memory_usage(log_content),
        }
        
        # Ajouter les infos de l'analyse SLM
        metrics['error_classification'] = analysis_result.get('error_classification', 'UNKNOWN')
        metrics['severity'] = analysis_result.get('severity', 'medium')
        metrics['has_failure'] = analysis_result.get('error_classification') != 'UNKNOWN'
        
        return metrics
    
    def _extract_duration(self, log: str) -> float:
        """Extrait la durée d'exécution en secondes"""
        patterns = [
            r'Duration:\s*(\d+\.?\d*)\s*seconds?',
            r'Took\s+(\d+\.?\d*)\s*seconds?',
            r'Time:\s*(\d+\.?\d*)\s*s',
            r'(\d+\.?\d*)\s*seconds?\s*\(total\)'
        ]
        for pattern in patterns:
            match = re.search(pattern, log, re.IGNORECASE)
            if match:
                return float(match.group(1))
        return 0.0
    
    def _count_errors(self, log: str) -> int:
        """Compte le nombre d'erreurs"""
        error_patterns = [r'ERROR', r'FAILED', r'Exception', r'Error:', r'FATAL']
        count = 0
        for pattern in error_patterns:
            count += len(re.findall(pattern, log, re.IGNORECASE))
        return count
    
    def _count_warnings(self, log: str) -> int:
        """Compte le nombre d'avertissements"""
        return len(re.findall(r'WARNING|WARN', log, re.IGNORECASE))
    
    def _count_steps(self, log: str) -> int:
        """Compte le nombre d'étapes dans le pipeline"""
        return len(re.findall(r'Step\s+\d+|##\[.*\]', log))
    
    def _count_network_calls(self, log: str) -> int:
        """Compte les appels réseau"""
        patterns = [r'GET\s+http', r'POST\s+http', r'curl', r'wget', r'fetch']
        count = 0
        for pattern in patterns:
            count += len(re.findall(pattern, log, re.IGNORECASE))
        return count
    
    def _extract_download_size(self, log: str) -> float:
        """Extrait la taille des téléchargements en MB"""
        patterns = [
            r'(\d+\.?\d*)\s*MB',
            r'(\d+\.?\d*)\s*MiB',
            r'Downloaded\s+(\d+\.?\d*)\s*MB'
        ]
        total = 0.0
        for pattern in patterns:
            matches = re.findall(pattern, log, re.IGNORECASE)
            total += sum(float(m) for m in matches)
        return total
    
    def _extract_cpu_usage(self, log: str) -> float:
        """Extrait l'utilisation CPU"""
        match = re.search(r'CPU[:\s]+(\d+\.?\d*)%', log, re.IGNORECASE)
        if match:
            return float(match.group(1))
        return 0.0
    
    def _extract_memory_usage(self, log: str) -> float:
        """Extrait l'utilisation mémoire en MB"""
        patterns = [
            r'Memory[:\s]+(\d+\.?\d*)\s*MB',
            r'(\d+\.?\d*)\s*MB\s*used'
        ]
        for pattern in patterns:
            match = re.search(pattern, log, re.IGNORECASE)
            if match:
                return float(match.group(1))
        return 0.0
    
    def detect_behavioral_anomalies(self, current_metrics: Dict, job_id: str) -> Dict[str, Any]:
        """
        Détecte les anomalies comportementales en comparant avec l'historique
        """
        anomalies = {
            'is_anomaly': False,
            'anomaly_score': 0.0,
            'detected_issues': [],
            'behavioral_changes': []
        }
        
        # Si on a de l'historique pour ce job
        if job_id in self.job_patterns:
            historical = self.job_patterns[job_id]
            
            # Comparer avec les moyennes historiques
            for metric, current_value in current_metrics.items():
                if isinstance(current_value, (int, float)) and metric in historical:
                    hist_mean = historical[metric].get('mean', 0)
                    hist_std = historical[metric].get('std', 1)
                    
                    if hist_std > 0:
                        z_score = abs((current_value - hist_mean) / hist_std)
                        
                        # Anomalie si z-score > 2 (écart de 2 écarts-types)
                        if z_score > 2:
                            anomalies['is_anomaly'] = True
                            anomalies['anomaly_score'] = max(anomalies['anomaly_score'], min(z_score / 2, 1.0))
                            anomalies['detected_issues'].append(f"{metric}: {current_value:.2f} (normal: {hist_mean:.2f} ± {hist_std:.2f})")
                            
                            # Détecter les changements de comportement
                            if z_score > 3:
                                anomalies['behavioral_changes'].append({
                                    'metric': metric,
                                    'current': current_value,
                                    'expected': hist_mean,
                                    'deviation': z_score,
                                    'type': 'behavioral_change'
                                })
        
        return anomalies
    
    def update_history(self, job_id: str, metrics: Dict):
        """Met à jour l'historique avec les nouvelles métriques"""
        if job_id not in self.job_patterns:
            self.job_patterns[job_id] = {}
        
        for metric, value in metrics.items():
            if isinstance(value, (int, float)):
                if metric not in self.job_patterns[job_id]:
                    self.job_patterns[job_id][metric] = {'values': []}
                
                self.job_patterns[job_id][metric]['values'].append(value)
                
                # Garder seulement les 100 dernières valeurs
                if len(self.job_patterns[job_id][metric]['values']) > 100:
                    self.job_patterns[job_id][metric]['values'] = self.job_patterns[job_id][metric]['values'][-100:]
                
                # Recalculer moyenne et écart-type
                values = self.job_patterns[job_id][metric]['values']
                self.job_patterns[job_id][metric]['mean'] = np.mean(values)
                self.job_patterns[job_id][metric]['std'] = np.std(values) if len(values) > 1 else 0.0


def analyze_cicd_log_complete(log_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyse complète d'un log CI/CD avec SLM + analyse comportementale
    
    Args:
        log_data: {
            'log_content': str,  # Contenu brut du log
            'job_id': str,        # Identifiant du job/pipeline
            'platform': str,      # GitHub Actions, GitLab CI, Jenkins
            'timestamp': str,     # Timestamp de l'exécution
            'pipeline_name': str # Nom du pipeline
        }
    
    Returns:
        {
            'slm_analysis': {...},      # Résultat de l'analyse SLM
            'behavioral_metrics': {...}, # Métriques comportementales
            'behavioral_anomalies': {...}, # Anomalies comportementales détectées
            'summary': {...}            # Résumé global
        }
    """
    global analyzer
    
    if analyzer is None:
        raise RuntimeError("BehavioralAnalyzer not initialized. Call load_behavioral_analyzer() first.")
    
    log_content = log_data.get('log_content', '')
    job_id = log_data.get('job_id', 'unknown')
    platform = log_data.get('platform', 'CI/CD')
    
    # 1. Analyse avec Log Surgeon SLM
    slm_result = analyze_log_with_slm(log_content, platform)
    
    # 2. Extraction des métriques comportementales
    metrics = analyzer.extract_metrics(log_content, slm_result)
    
    # 3. Détection d'anomalies comportementales
    behavioral_anomalies = analyzer.detect_behavioral_anomalies(metrics, job_id)
    
    # 4. Mise à jour de l'historique
    analyzer.update_history(job_id, metrics)
    
    # 5. Créer le résumé
    summary = {
        'job_id': job_id,
        'platform': platform,
        'has_error': slm_result.get('error_classification') != 'UNKNOWN',
        'error_type': slm_result.get('error_classification', 'NONE'),
        'severity': slm_result.get('severity', 'medium'),
        'is_behavioral_anomaly': behavioral_anomalies.get('is_anomaly', False),
        'overall_anomaly_score': max(
            behavioral_anomalies.get('anomaly_score', 0.0),
            0.8 if slm_result.get('severity') == 'critical' else 0.0,
            0.6 if slm_result.get('severity') == 'high' else 0.0
        ),
        'recommendations': slm_result.get('fix_suggestions', []),
        'error_count': metrics.get('error_count', 0)
    }
    
    return {
        'slm_analysis': slm_result,
        'behavioral_metrics': metrics,
        'behavioral_anomalies': behavioral_anomalies,
        'summary': summary,
        'timestamp': datetime.now().isoformat()
    }


def detect_cicd_anomaly(log_data: dict) -> dict:
    """
    Version avec détection directe pour garantir le succès du microservice.
    
    Args:
        log_data: {
            'log_content': str,  # Contenu brut du log
            'job_id': str,        # Identifiant du job/pipeline
            'platform': str,      # GitHub Actions, GitLab CI, Jenkins (optionnel)
            'timestamp': str,     # Timestamp de l'exécution (optionnel)
            'pipeline_name': str # Nom du pipeline (optionnel)
        }
    
    Returns:
        {
            'is_anomaly': bool,
            'anomaly_score': float,
            'diagnostic': {...},
            'behavioral_analysis': {...},
            'metrics': {...},
            'job_info': {...}
        }
    """
    # 1. Analyse via le moteur (IA + Comportement)
    result = analyze_cicd_log_complete(log_data)
    
    # 2. Sécurité : On compte les erreurs nous-mêmes si le moteur a échoué
    log_content = log_data.get('log_content', "")
    direct_error_count = len(re.findall(r'error|failed|failure|npm ERR', log_content, re.I))
    
    # 3. Récupération du diagnostic IA avec parsing robuste
    slm_info = result.get('slm_analysis', {})
    
    # Essayer de parser le texte brut si disponible pour obtenir les vraies valeurs
    raw_output = slm_info.get('raw_output', '')
    parsed = _parse_slm_output(raw_output) if raw_output else {}
    
    # Initialiser le diagnostic avec les valeurs de slm_info (fallback)
    diagnostic = {
        'classification': slm_info.get('error_classification', 'NONE'),
        'root_cause': slm_info.get('root_cause', 'No critical error detected by AI'),
        'severity': slm_info.get('severity', 'low'),
        'fix_suggestions': slm_info.get('fix_suggestions', [])
    }
    
    # Si le parsing a réussi, utiliser les valeurs parsées (priorité)
    if parsed:
        diagnostic['classification'] = parsed.get('error_classification', diagnostic['classification'])
        diagnostic['root_cause'] = parsed.get('root_cause', diagnostic['root_cause'])
        diagnostic['severity'] = parsed.get('severity', diagnostic['severity'])
        diagnostic['fix_suggestions'] = parsed.get('fix_suggestions', diagnostic['fix_suggestions'])
        
        # Normaliser classification: si c'est "NONE" ou "UNKNOWN", garder "UNKNOWN"
        if diagnostic['classification'] in ['NONE', 'UNKNOWN']:
            diagnostic['classification'] = 'UNKNOWN'

    # 4. PASSERELLE DE SÉCURITÉ (Mise à jour pour forcer True)
    is_behavioral = result.get('summary', {}).get('is_behavioral_anomaly', False)
    
    # Si erreurs trouvées directement mais pas classées par l'IA
    if direct_error_count > 0:
        if diagnostic['classification'] == 'NONE' or diagnostic['severity'] == 'low':
            diagnostic['classification'] = 'LOG_SURGEON_DETECTED_ERROR'
            diagnostic['severity'] = 'high'
            diagnostic['root_cause'] = f"Found {direct_error_count} error patterns in logs."

    # 4. Mettre à jour les métriques avec les valeurs parsées
    metrics = result.get('behavioral_metrics', {}).copy()
    if parsed:
        metrics['error_classification'] = parsed.get('error_classification', metrics.get('error_classification', 'UNKNOWN'))
        metrics['severity'] = parsed.get('severity', metrics.get('severity', 'medium'))
        # Mettre à jour has_failure basé sur la vraie classification
        metrics['has_failure'] = metrics['error_classification'] not in ['UNKNOWN', 'NONE']
    
    # 5. Récupérer error_count depuis les métriques (comptage regex des erreurs textuelles)
    error_count = metrics.get('error_count', 0)
    behavioral_analysis = result.get('behavioral_anomalies', {})
    is_behavioral_anomaly = behavioral_analysis.get('is_anomaly', False)
    
    # 6. Si pas d'erreurs textuelles ET pas d'anomalie comportementale, forcer is_anomaly = False
    # Cette logique ignore ce que le SLM a dit (même s'il parle d'INFRASTRUCTURE_ERROR)
    # car les preuves textuelles et comportementales indiquent qu'il n'y a pas d'erreur
    if error_count == 0 and not is_behavioral_anomaly:
        # Forcer les valeurs "pas d'erreur" et ignorer complètement la classification du SLM
        is_anomaly = False
        diagnostic['classification'] = 'NONE'
        diagnostic['severity'] = 'low'
        diagnostic['root_cause'] = 'No failure detected in logs'
        diagnostic['fix_suggestions'] = []  # Pas de suggestions si pas d'erreur
        metrics['has_failure'] = False
        # Mettre à jour aussi les métriques pour cohérence
        metrics['error_classification'] = 'NONE'
        metrics['severity'] = 'low'
    else:
        # 7. Résultat final normal (il y a des erreurs ou anomalies détectées)
        is_anomaly = (direct_error_count > 0) or is_behavioral_anomaly or (diagnostic['severity'] in ['high', 'critical'])

    return {
        'is_anomaly': is_anomaly,
        'anomaly_score': result.get('summary', {}).get('overall_anomaly_score', 0.0) if is_anomaly else 0.0,
        'diagnostic': diagnostic,
        'behavioral_analysis': behavioral_analysis,
        'metrics': metrics,
        'job_info': {'job_id': log_data['job_id'], 'timestamp': datetime.now().isoformat()}
    }





