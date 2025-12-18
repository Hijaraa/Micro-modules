
# Module pour microservice - Fonctions d'analyse des logs CI/CD
# À copier dans votre microservice

import json
import re
import numpy as np
from datetime import datetime
from typing import Dict, Any, List
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import PeftModel
import torch

# ... (copier toutes les fonctions du notebook ici)
