# Module pour microservice - Fonctions d'analyse des logs CI/CD
# � copier dans votre microservice

import json
import re
import numpy as np
from datetime import datetime
from typing import Dict, Any, List
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import PeftModel
import torch

# Ajouter ces imports au d�but du module
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
import joblib
import os

# Variables globales pour Isolation Forest
isolation_forest = None
scaler = None
metrics_history = []

def initialize_isolation_forest():
    """Initialise Isolation Forest avec param�tres par d�faut"""
    global isolation_forest, scaler

    isolation_forest = IsolationForest(
        contamination=0.1,
        random_state=42,
        n_estimators=100,
        max_samples='auto',
        n_jobs=-1
    )

    scaler = StandardScaler()

    # Essayer de charger un mod�le sauvegard�
    model_path = 'models/isolation_forest_model.joblib'
    scaler_path = 'models/isolation_forest_scaler.joblib'

    if os.path.exists(model_path) and os.path.exists(scaler_path):
        isolation_forest = joblib.load(model_path)
        scaler = joblib.load(scaler_path)
        print(" Isolation Forest charg� depuis les fichiers sauvegard�s")
    else:
        print(" Isolation Forest initialis� (utilisera r�gles heuristiques jusqu'� entra�nement)")

# Appeler l'initialisation au chargement du module
initialize_isolation_forest()

# ... (copier toutes les fonctions du notebook ici)
# Inclure: analyze_log_with_slm, BehavioralAnalyzer, analyze_cicd_log_complete, 
# detect_cicd_anomaly, detect_anomaly_with_isolation_forest, extract_metrics_for_isolation_forest,
# detect_cicd_anomaly_with_ml, etc.
