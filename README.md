# Enterprise AI Safety Shield Proxy

![Azure](https://img.shields.io/badge/azure-%230072C6.svg?style=for-the-badge&logo=microsoftazure&logoColor=white)
![Python](https://img.shields.io/badge/python-3670A0?style=for-the-badge&logo=python&logoColor=ffdd54)
![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![Security](https://img.shields.io/badge/Security-Zero%20Trust-red?style=for-the-badge&logo=shield)

An enterprise-grade, VNET-integrated proxy layer designed to secure Generative AI (LLM) interactions. This "Safety Shield" sits between corporate employees and Azure OpenAI, providing real-time redaction of Personally Identifiable Information (PII) and highly confidential internal codenames, ensuring sensitive corporate data never leaves the private trust boundary.

---

## 🏗 Architecture (Tier 3 Azure Standard)

This system follows a strict Tier 3 Enterprise Architecture, ensuring complete network isolation, robust identity management, and comprehensive auditability.

```mermaid
graph TD
    subgraph Identity
        Entra[Microsoft Entra ID]
    end

    subgraph "Tier 1: Web (Public/Internal Network)"
        UI[Azure Static Web Apps<br/>React Dashboard]
    end

    subgraph "Tier 2: App (VNet Isolated)"
        ACA[Azure Container Apps]
        Proxy[FastAPI Proxy Controller]
        Scanner[PII Detection Engine]
        Guard[Keyword Blocklist]
        
        ACA --- Proxy
        Proxy --- Scanner
        Proxy --- Guard
    end

    subgraph "Tier 3: Data & AI (Private Endpoints Only)"
        AOAI[Azure OpenAI Service<br/>Private Endpoint]
        KV[Azure Key Vault<br/>Managed Identity]
        LA[Log Analytics &<br/>App Insights]
    end

    Entra -.->|OAuth2/OIDC Token| UI
    UI ==>|HTTPS + X-User-ID| Proxy
    Proxy ==>|Fetch Secrets| KV
    Scanner -.->|Security Audit JSON| LA
    Proxy ==>|Sanitized Prompt| AOAI
    AOAI ==>|LLM Response| Proxy
    Proxy ==>|Clean Response| UI
```

---

## 📸 Screenshots

### Live Demo / Security Simulator
*(Shows the real-time interception of PII and internal project keywords)*
![Security Simulator Mockup](https://raw.githubusercontent.com/microsoft/fluentui-system-icons/master/assets/Shield%20Lock/SVG/ic_fluent_shield_lock_48_regular.svg)
*Figure 1: The Safety Shield intercepts an email, a credit card number, and the internal codename "Project Titan", generating a secure audit log before hitting the LLM.*

---

## 📋 MASTER SPEC: SECURE ENTERPRISE AI PROXY (VNET ISOLATED)

### 1. Goal
To build a "Shield" between corporate employees and Generative AI models. The system must redact PII and internal project names in real-time within a private trust boundary.

### 2. Tier 3 Architecture (Azure Standard)
- **Web Tier:** Azure Static Web Apps (SWA).
- **App Tier (The Shield):** Python FastAPI on Azure Container Apps. 
  - *Requirement:* Must be VNET-integrated.
- **Data Tier:** Azure Cosmos DB for NoSQL (Ephemeral session storage).
- **AI Tier:** Azure OpenAI Service (Private Endpoint only).

### 3. The "Shield" Logic (Real-Time Sanitization)
- **PII Redaction:** Use `presidio-analyzer` or Azure AI Language service to identify/mask:
  - Person Names, Emails, SSNs, Credit Cards, IP Addresses.
- **Corporate Guardrails:** A config-driven blocklist of internal codenames (e.g., "Project Titan") that must be masked as `[REDACTED_PROJECT]` before the prompt is forwarded to the LLM.
- **Sovereignty Rule:** Raw employee input must NEVER be logged to disk or sent to a public AI endpoint.

### 3.1 CEO Assurance Flow
- **Training-data questions** such as "Will my corporate data leak into the AI training set?" are detected by the proxy.
- The proxy returns a clear enterprise assurance message instead of forwarding the raw prompt to the model.
- This ensures the POC explicitly addresses the CEO problem statement while preserving redaction, audit, and sovereignty controls.

### 4. Security & Compliance
- **Identity:** All requests must be authenticated via **Microsoft Entra ID**.
- **Secret Management:** Use Azure Key Vault + Managed Identity. No API keys in code.
- **Audit:** Structured JSON logs for Splunk/Log Analytics containing detection metadata (e.g., "PII detected: Email"), but NOT the actual email string.

---

## 🗂 Directory Structure

* **`/src`**: Tier 1 Web - The React front-end dashboard and proxy flow simulator.
* **`/backend`**: Tier 2 App - The `FastAPI` application containing the `PIIScanner` and `KeywordGuard`.
* **`/infra`**: Azure Infrastructure-as-Code (`main.bicep`) to deploy the secure Container App environment, Log Analytics workspace, and Azure OpenAI instance.

---

## 🚀 Deployment Guide

The infrastructure is defined entirely in Bicep (`/infra/main.bicep`). 

1. Ensure you have the [Azure CLI](https://docs.microsoft.com/en-us/cli/azure/install-azure-cli) installed and authenticated.
2. Deploy the baseline infrastructure:

```bash
az deployment group create \
  --resource-group <Your-Resource-Group> \
  --template-file ./infra/main.bicep \
  --parameters envPrefix=prod-shield
```

3. **VNET Integration Note:** The provided Bicep file includes placeholders for VNET integration. For a true Tier 3 deployment, update `containerAppEnv` to include an internal load balancer mapped to your private subnet parameters.

---

## 🛡️ Security Audit Logs (Splunk Format)

When a violation is detected, a structured JSON payload is omitted directly to App Insights/Log Analytics, designed for immediate Splunk ingestion. **Raw PII is never logged.**

```json
{
  "event": "SecurityAudit",
  "correlation_id": "uuid-7f8a9b2",
  "user_id": "user_77a9",
  "entities_detected": [
    { "type": "EMAIL_ADDRESS", "severity": "HIGH", "group": "PII" },
    { "type": "INTERNAL_PROJECT", "value": "Project Titan", "severity": "MEDIUM", "group": "INTERNAL" }
  ],
  "action": "REDACTED",
  "timestamp": "2026-05-03T23:00:00Z"
}
```
