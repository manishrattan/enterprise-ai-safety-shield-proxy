import re
from typing import List, Dict

# Note: In a production enterprise implementation, you would use Microsoft Presidio Analyzer
# `from presidio_analyzer import AnalyzerEngine`
# This is a functional regex-based mock matching the specifications

class PIIScanner:
    def __init__(self):
        # Spacy or Presidio setup would be here
        # self.analyzer = AnalyzerEngine()
        pass

    def scan_and_redact(self, text: str) -> tuple[str, List[Dict]]:
        entities_detected = []
        redacted_text = text
        
        # Email Redaction
        email_pattern = r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}'
        if re.search(email_pattern, redacted_text):
            entities_detected.append({"entity_group": "PII", "type": "EMAIL_ADDRESS", "severity": "HIGH"})
        redacted_text = re.sub(email_pattern, '[REDACTED_EMAIL]', redacted_text)

        # SSN Redaction
        ssn_pattern = r'\b\d{3}-\d{2}-\d{4}\b'
        if re.search(ssn_pattern, redacted_text):
            entities_detected.append({"entity_group": "PII", "type": "SSN", "severity": "HIGH"})
        redacted_text = re.sub(ssn_pattern, '[REDACTED_SSN]', redacted_text)

        # IP Address Redaction
        ip_pattern = r'\b(?:\d{1,3}\.){3}\d{1,3}\b'
        if re.search(ip_pattern, redacted_text):
            entities_detected.append({"entity_group": "PII", "type": "IP_ADDRESS", "severity": "MEDIUM"})
        redacted_text = re.sub(ip_pattern, '[REDACTED_IP]', redacted_text)

        # CC Redaction
        cc_pattern = r'\b(?:\d{4}[ -]?){3}(?=\d{4}\b)\d{4}\b'
        if re.search(cc_pattern, redacted_text):
            entities_detected.append({"entity_group": "PII", "type": "CREDIT_CARD", "severity": "CRITICAL"})
        redacted_text = re.sub(cc_pattern, '[REDACTED_CREDIT_CARD]', redacted_text)

        # Presidio mapping typically:
        # results = self.analyzer.analyze(text=text, entities=["PERSON", "EMAIL_ADDRESS", "CREDIT_CARD"], language='en')
        
        return redacted_text, entities_detected

class KeywordGuard:
    def __init__(self, blocklist: List[str]):
        self.blocklist = blocklist
        
    def redact(self, text: str) -> tuple[str, List[Dict]]:
        entities_detected = []
        redacted_text = text
        for word in self.blocklist:
            # Case insensitive exact phrase match
            pattern = re.compile(rf'\b{re.escape(word)}\b', re.IGNORECASE)
            if pattern.search(redacted_text):
                entities_detected.append({"entity_group": "INTERNAL", "type": "INTERNAL_PROJECT", "value": word, "severity": "MEDIUM"})
            redacted_text = pattern.sub('[REDACTED_PROJECT]', redacted_text)
            
        return redacted_text, entities_detected
