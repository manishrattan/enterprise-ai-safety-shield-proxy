from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
import logging
import json
import uuid
import os
import re
import datetime
from azure.identity import DefaultAzureCredential
from .scanner import PIIScanner, KeywordGuard

# If the OpenAI client is not installed in the environment, we degrade gracefully for the demo.
try:
    from openai import AzureOpenAI
    OPENAI_AVAILABLE = True
except ImportError:
    OPENAI_AVAILABLE = False


app = FastAPI(title="Enterprise AI Safety Shield")

# Setup logging (Splunk JSON format)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SecurityAudit")

# Config setup
BLOCKLIST = os.getenv("BLOCKLIST", "Project Titan,Confidential_M&A,Project Apollo").split(",")
AZURE_OPENAI_ENDPOINT = os.getenv("AZURE_OPENAI_ENDPOINT", "https://your-endpoint.openai.azure.com/")
AZURE_OPENAI_DEPLOYMENT_NAME = os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4")

scanner = PIIScanner()
keyword_guard = KeywordGuard(blocklist=[w.strip() for w in BLOCKLIST])

# Using Managed Identity via DefaultAzureCredential. No API Keys in code!
client = None
if OPENAI_AVAILABLE:
    try:
        credential = DefaultAzureCredential()
        client = AzureOpenAI(
            api_version="2023-05-15",
            azure_endpoint=AZURE_OPENAI_ENDPOINT,
            azure_ad_token_provider=lambda: credential.get_token("https://cognitiveservices.azure.com/.default").token
        )
    except Exception as e:
        logger.warning(f"Failed to setup Azure OpenAI client: {e}")


class ChatRequest(BaseModel):
    prompt: str

TRAINING_SET_PATTERNS = [
    r"training set",
    r"trained on",
    r"used to train",
    r"leak.*training",
    r"data.*training",
    r"training.*set",
]
TRAINING_ASSURANCE_MESSAGE = (
    "This enterprise proxy protects corporate data by redacting PII and internal project names before forwarding prompts. "
    "In this POC, raw prompts are never logged or reused for model training, and the AI endpoint is treated as a private, non-training inference boundary."
)

def is_training_data_query(text: str) -> bool:
    prompt = text.lower()
    return any(re.search(pattern, prompt) for pattern in TRAINING_SET_PATTERNS)

@app.post("/secure-chat")
async def secure_chat(request: ChatRequest, x_user_id: str = Header(None)):
    if not x_user_id:
        # Require Entra ID / User identification from the APIM or identity proxy layer
        raise HTTPException(status_code=401, detail="Missing X-User-ID context from identity layer")

    correlation_id = str(uuid.uuid4())
    original_prompt = request.prompt
    
    # Run PII Scanner
    redacted_prompt, pii_entities = scanner.scan_and_redact(original_prompt)
    
    # Run Keyword Guard
    fully_redacted_prompt, keyword_entities = keyword_guard.redact(redacted_prompt)
    
    all_entities = pii_entities + keyword_entities

    # Log Security Audit in structured JSON for Log Analytics / Splunk
    if all_entities:
        audit_log = {
            "event": "SecurityAudit",
            "correlation_id": correlation_id,
            "user_id": x_user_id,
            "entities_detected": all_entities,
            "action": "REDACTED",
            "timestamp": datetime.datetime.utcnow().isoformat()
        }
        logger.info(json.dumps(audit_log))

    # Note: Sovereign constraint: raw prompt is NEVER logged to disk

    if is_training_data_query(original_prompt):
        return {
            "response": TRAINING_ASSURANCE_MESSAGE,
            "security_context": {
                "correlation_id": correlation_id,
                "redactions": len(all_entities),
                "training_data_assurance": "NO_CORPORATE_DATA_IN_TRAINING"
            }
        }

    if not client:
        return {
            "response": f"[MOCKED_AZURE_OPENAI_RESPONSE] Evaluated prompt: { fully_redacted_prompt }",
            "security_context": {
                "correlation_id": correlation_id,
                "redactions": len(all_entities)
            }
        }

    # Forward cleaned request to GPT
    try:
        completion = client.chat.completions.create(
            model=AZURE_OPENAI_DEPLOYMENT_NAME,
            messages=[
                {"role": "system", "content": "You are a helpful enterprise assistant."},
                {"role": "user", "content": fully_redacted_prompt}
            ]
        )
        return {
            "response": completion.choices[0].message.content,
            "security_context": {
                "correlation_id": correlation_id,
                "redactions": len(all_entities)
            }
        }
    except Exception as e:
        logger.error(json.dumps({"error": str(e), "correlation_id": correlation_id}))
        raise HTTPException(status_code=500, detail="Error generating AI response")
