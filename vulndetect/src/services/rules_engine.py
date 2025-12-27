import re
from typing import List, Dict
from sqlalchemy.orm import Session
from ..models.rule import Rule
from ..models.vulnerability import Vulnerability, SeverityEnum, StatusEnum


class RulesEngineService:
    def __init__(self, db: Session):
        self.db = db
        self._pattern_cache: Dict[int, re.Pattern] = {}

    def load_rules(self) -> List[Rule]:
        """Load all enabled rules from the database."""
        return self.db.query(Rule).filter(Rule.enabled == True).all()

    def compile_patterns(self, rules: List[Rule]) -> Dict[int, re.Pattern]:
        """Compile all regex patterns once and cache them by rule_id."""
        for rule in rules:
            if rule.id not in self._pattern_cache:
                try:
                    self._pattern_cache[rule.id] = re.compile(rule.pattern, re.IGNORECASE | re.MULTILINE)
                except re.error as e:
                    # Log error but continue with other rules
                    print(f"Error compiling pattern for rule {rule.name}: {e}")
        return self._pattern_cache

    def scan_log(self, log_content: str, rules: List[Rule]) -> List[Vulnerability]:
        """Scan log content against all rules and return list of vulnerabilities."""
        vulnerabilities = []
        lines = log_content.split('\n')
        patterns = self.compile_patterns(rules)

        for rule in rules:
            if rule.id not in patterns:
                continue

            pattern = patterns[rule.id]

            for line_idx, line in enumerate(lines, start=1):
                matches = pattern.finditer(line)
                for match in matches:
                    matched_content = match.group(0)

                    # Extract context (3 lines before and after)
                    context_lines = []
                    # line_idx is 1-indexed, convert to 0-indexed: line_idx - 1
                    # We want 3 lines before: max(0, (line_idx - 1) - 3)
                    # We want current line + 3 after: min(len(lines), line_idx + 3)
                    start_idx = max(0, line_idx - 4)  # line_idx - 1 - 3 = line_idx - 4
                    end_idx = min(len(lines), line_idx + 3)  # line_idx + 3 (exclusive in range)

                    for ctx_idx in range(start_idx, end_idx):
                        context_lines.append(f"{ctx_idx + 1}: {lines[ctx_idx]}")

                    context = '\n'.join(context_lines) if context_lines else None

                    vulnerability = Vulnerability(
                        log_id="",  # Will be set by caller
                        rule_id=rule.id,
                        severity=SeverityEnum(rule.severity.value),
                        line_number=line_idx,
                        context=context,
                        matched_content=matched_content,
                        status=StatusEnum.OPEN
                    )
                    vulnerabilities.append(vulnerability)

        return vulnerabilities

    def calculate_score(self, vulnerabilities: List[Vulnerability]) -> float:
        """Calculate security score based on vulnerabilities found."""
        score = 10.0

        for vuln in vulnerabilities:
            if vuln.severity == SeverityEnum.CRITICAL:
                score -= 2.0
            elif vuln.severity == SeverityEnum.HIGH:
                score -= 1.0
            elif vuln.severity == SeverityEnum.MEDIUM:
                score -= 0.5
            elif vuln.severity == SeverityEnum.LOW:
                score -= 0.2

        return max(0.0, score)

    def determine_risk_level(self, score: float) -> str:
        """Determine risk level based on score."""
        if score >= 8.0:
            return "LOW"
        elif score >= 6.0:
            return "MEDIUM"
        elif score >= 4.0:
            return "HIGH"
        else:
            return "CRITICAL"

