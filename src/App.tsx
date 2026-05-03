import React, { useState } from 'react';
import { 
  ShieldCheck, 
  TerminalSquare, 
  FileCode, 
  Database,
  Cloud,
  Send,
  EyeOff,
  User,
  AlertTriangle,
  Lock
} from 'lucide-react';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

// --- MOCK MAPPING FOR BROWSER ---
// This emulates the FastAPI + Python backend rules written in /backend
const BLOCKLIST = ["Project Titan", "Confidential_M&A"];

function emulatePiAndKeywordScanner(text: string) {
  let redacted = text;
  const entities: any[] = [];

  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const ccPattern = /\b(?:\d{4}[ -]?){3}(?=\d{4}\b)\d{4}\b/g;

  // Find emails
  const emails = text.match(emailPattern);
  if (emails) {
    emails.forEach(() => {
      entities.push({ type: "EMAIL_ADDRESS", severity: "HIGH", group: "PII" });
    });
    redacted = redacted.replace(emailPattern, "[REDACTED_EMAIL]");
  }

  // Find credit cards
  const ccs = text.match(ccPattern);
  if (ccs) {
    ccs.forEach(() => {
      entities.push({ type: "CREDIT_CARD", severity: "CRITICAL", group: "PII" });
    });
    redacted = redacted.replace(ccPattern, "[REDACTED_CREDIT_CARD]");
  }

  // Find keywords
  BLOCKLIST.forEach(word => {
    const keywordPattern = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = text.match(keywordPattern);
    if (matches) {
      matches.forEach(() => {
         entities.push({ type: "INTERNAL_PROJECT", value: word, severity: "MEDIUM", group: "INTERNAL" });
      });
      redacted = redacted.replace(keywordPattern, "[REDACTED_PROJECT]");
    }
  });

  return { redacted, entities };
}

// --- COMPONENTS ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'demo' | 'backend' | 'bicep'>('demo');

  // Chat State
  const [prompt, setPrompt] = useState('Hey, please summarize the status of Project Titan and send the report to john.doe@example.com using my corporate card 4111 2222 3333 4444.');
  const [chatLog, setChatLog] = useState<any[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSendPrompt = () => {
    if (!prompt.trim()) return;
    
    setIsProcessing(true);
    
    const userMessage = { role: 'user', content: prompt, id: Date.now() };
    setChatLog(prev => [...prev, userMessage]);
    
    // Simulate latency of proxy + API
    setTimeout(() => {
       const scanResult = emulatePiAndKeywordScanner(prompt);
       
       const proxyLog = {
          role: 'proxy',
          id: Date.now() + 1,
          original: prompt,
          redacted: scanResult.redacted,
          entities: scanResult.entities,
          logEntry: {
             event: "SecurityAudit",
             correlation_id: "uuid-" + Math.random().toString(36).substring(2, 9),
             user_id: "user_77a9",
             entities_detected: scanResult.entities,
             action: "REDACTED"
          }
       };

       const systemResponse = {
         role: 'assistant',
         id: Date.now() + 2,
         content: `Here is a summary on the redacted topic.\n1. Target entity: ${scanResult.redacted}`
       };

       setChatLog(prev => [...prev, proxyLog, systemResponse]);
       setPrompt('');
       setIsProcessing(false);
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 p-4 sticky top-0 z-10 flexItemsCenter justify-between px-6 shadow-sm">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-400" />
          <h1 className="font-semibold text-lg tracking-tight">Enterprise AI Safety Shield</h1>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <User className="w-4 h-4" /> Entra ID Context Active
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Navigation Sidebar */}
        <div className="lg:col-span-1 space-y-2">
          <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 px-2">Workspaces</h2>
          <button 
            onClick={() => setActiveTab('demo')}
            className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors", activeTab === 'demo' ? "bg-slate-200 text-slate-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}
          >
            <ShieldCheck className="w-4 h-4" /> Live Demo
          </button>
          <button 
            onClick={() => setActiveTab('backend')}
            className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors", activeTab === 'backend' ? "bg-slate-200 text-slate-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}
          >
            <FileCode className="w-4 h-4" /> FastAPI App (Python)
          </button>
          <button 
             onClick={() => setActiveTab('bicep')}
             className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors", activeTab === 'bicep' ? "bg-slate-200 text-slate-900" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900")}
          >
            <Cloud className="w-4 h-4" /> Bicep Infrastructure
          </button>

          <div className="mt-8 p-4 bg-slate-100 rounded-lg border border-slate-200">
             <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider mb-2">Project Artifacts</h3>
             <p className="text-xs text-slate-500 leading-relaxed mb-3">
               The full production code requested is available in the workspace file system under <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px] text-slate-700">/backend</code> and <code className="bg-slate-200 px-1 py-0.5 rounded text-[10px] text-slate-700">/infra</code>.
             </p>
          </div>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-100px)]">
          {activeTab === 'demo' && (
            <div className="flex flex-col h-full">
               <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                 <TerminalSquare className="w-5 h-5 text-slate-500" />
                 <h2 className="font-semibold text-slate-700">Security Proxy Simulator</h2>
               </div>
               
               {/* Chat log */}
               <div className="flex-1 overflow-y-auto p-4 space-y-6">
                 {chatLog.length === 0 ? (
                   <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-3">
                     <ShieldCheck className="w-12 h-12 text-slate-200" />
                     <p>Send a prompt to test realtime redaction.</p>
                   </div>
                 ) : (
                    <AnimatePresence>
                      {chatLog.map((log) => (
                        <motion.div 
                          key={log.id} 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={cn("flex flex-col", log.role === 'user' ? "items-start" : "items-stretch")}
                        >
                           {log.role === 'user' && (
                             <div className="bg-slate-100 border border-slate-200 text-slate-800 rounded-lg rounded-tl-none p-3 max-w-[80%] text-sm shadow-sm inline-block whitespace-pre-wrap">
                               {log.content}
                             </div>
                           )}

                           {log.role === 'proxy' && (
                             <div className="mx-auto w-full max-w-2xl bg-emerald-50 border border-emerald-100 rounded-lg p-4 my-2 shadow-sm relative overflow-hidden">
                               <div className="absolute top-0 left-0 w-1 h-full bg-emerald-400" />
                               <div className="flex items-center gap-2 text-emerald-700 font-semibold text-xs uppercase tracking-wider mb-3">
                                 <Lock className="w-4 h-4" /> Safety Shield Intercept
                               </div>
                               
                               <div className="grid grid-cols-1 gap-4 text-sm">
                                  <div>
                                    <h4 className="text-xs font-semibold text-emerald-800 mb-1">Sanitized Prompt &rarr; Azure OpenAI</h4>
                                    <div className="bg-white border border-emerald-200 rounded p-2 text-emerald-900 font-mono text-xs">
                                      {log.redacted}
                                    </div>
                                  </div>

                                  {log.entities.length > 0 && (
                                    <div>
                                      <h4 className="text-xs font-semibold text-emerald-800 mb-1 flex items-center gap-1">
                                        <AlertTriangle className="w-3 h-3" /> Security Audit Log Generated
                                      </h4>
                                      <pre className="bg-slate-900 text-emerald-400 p-3 rounded overflow-x-auto text-[10px] font-mono leading-tight">
                                        {JSON.stringify(log.logEntry, null, 2)}
                                      </pre>
                                    </div>
                                  )}
                               </div>
                             </div>
                           )}

                           {log.role === 'assistant' && (
                             <div className="bg-blue-600 text-white rounded-lg rounded-tr-none p-3 max-w-[80%] text-sm shadow-sm self-end inline-block whitespace-pre-wrap ml-auto">
                               {log.content}
                             </div>
                           )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                 )}
               </div>

               {/* Input area */}
               <div className="p-4 border-t border-slate-200 bg-white">
                 <div className="flex gap-2 relative">
                   <textarea 
                     value={prompt}
                     onChange={(e) => setPrompt(e.target.value)}
                     placeholder="Type a message (Try including an email, CC, or 'Project Titan')..."
                     className="w-full border border-slate-300 rounded-lg py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 resize-none h-[60px]"
                     onKeyDown={(e) => {
                       if (e.key === 'Enter' && !e.shiftKey) {
                         e.preventDefault();
                         handleSendPrompt();
                       }
                     }}
                   />
                   <button 
                     onClick={handleSendPrompt}
                     disabled={isProcessing || !prompt.trim()}
                     className="bg-slate-900 text-white rounded-lg px-4 flex items-center justify-center transition-colors hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
                   >
                      <Send className="w-4 h-4" />
                   </button>
                 </div>
               </div>
            </div>
          )}

          {activeTab === 'backend' && (
             <div className="h-full flex flex-col">
               <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                 <FileCode className="w-5 h-5 text-slate-500" />
                 <h2 className="font-semibold text-slate-700">backend/app/main.py</h2>
                 <span className="ml-auto text-xs bg-purple-100 text-purple-700 font-medium px-2 py-0.5 rounded-full border border-purple-200">FastAPI</span>
               </div>
               <div className="flex-1 bg-slate-900 overflow-y-auto p-4">
                 <pre className="text-emerald-400 font-mono text-xs leading-relaxed">
{`from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
import logging
import json
import uuid
import os
from azure.identity import DefaultAzureCredential
from openai import AzureOpenAI
from scanner import PIIScanner, KeywordGuard

app = FastAPI(title="Enterprise AI Safety Shield")

# Setup logging (Splunk JSON format)
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("SecurityAudit")

BLOCKLIST = os.getenv("BLOCKLIST", "Project Titan,Confidential_M&A").split(",")
scanner = PIIScanner()
keyword_guard = KeywordGuard(blocklist=[w.strip() for w in BLOCKLIST])

# Using Managed Identity via DefaultAzureCredential. No API Keys in code!
credential = DefaultAzureCredential()
client = AzureOpenAI(
    api_version="2023-05-15",
    azure_endpoint=os.getenv("AZURE_OPENAI_ENDPOINT"),
    azure_ad_token_provider=lambda: credential.get_token(...).token
)

@app.post("/secure-chat")
async def secure_chat(request: ChatRequest, x_user_id: str = Header(None)):
    if not x_user_id:
        raise HTTPException(status_code=401, detail="Missing User context")

    correlation_id = str(uuid.uuid4())
    redacted_prompt, pii_entities = scanner.scan_and_redact(request.prompt)
    fully_redacted, keyword_entities = keyword_guard.redact(redacted_prompt)
    
    all_entities = pii_entities + keyword_entities

    if all_entities:
        logger.info(json.dumps({
            "event": "SecurityAudit",
            "correlation_id": correlation_id,
            "user_id": x_user_id,
            "entities_detected": all_entities,
            "action": "REDACTED"
        }))
        
    completion = client.chat.completions.create(
        model=os.getenv("AZURE_OPENAI_DEPLOYMENT", "gpt-4"),
        messages=[{"role": "user", "content": fully_redacted}]
    )
    return {"response": completion.choices[0].message.content}
`}
                 </pre>
               </div>
             </div>
          )}

          {activeTab === 'bicep' && (
             <div className="h-full flex flex-col">
               <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center gap-2">
                 <Cloud className="w-5 h-5 text-slate-500" />
                 <h2 className="font-semibold text-slate-700">infra/main.bicep</h2>
                 <span className="ml-auto text-xs bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full border border-blue-200">Azure IaC</span>
               </div>
               <div className="flex-1 bg-slate-900 overflow-y-auto p-4">
                 <pre className="text-amber-300 font-mono text-xs leading-relaxed">
{`@description('Location for all resources')
param location string = resourceGroup().location

// Resource Names
var environmentName = 'cae-ent-proxy'
var containerAppName = 'ca-ent-proxy'
var openAiName = 'oai-ent-proxy'
var logAnalyticsName = 'log-ent-proxy'

// Log Analytics Workspace
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  properties: { sku: { name: 'PerGB2018' } }
}

// Container Apps Environment
resource containerAppEnv 'Microsoft.App/managedEnvironments@2022-10-01' = {
  name: environmentName
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalytics.properties.customerId
        sharedKey: logAnalytics.listKeys().primarySharedKey
      }
    }
  }
}

// FastAPI Container App (The Shield)
resource containerApp 'Microsoft.App/containerApps@2022-10-01' = {
  name: containerAppName
  location: location
  identity: { type: 'SystemAssigned' }
  properties: {
    managedEnvironmentId: containerAppEnv.id
    configuration: {
      ingress: { external: false, targetPort: 8000 }
    }
    template: {
      containers: [{
        name: 'proxy-container'
        image: 'ghcr.io/your-org/safety-shield:latest' 
      }]
    }
  }
}

// Azure OpenAI Service (VNet Isolated)
resource openAi 'Microsoft.CognitiveServices/accounts@2023-05-01' = {
  name: openAiName
  location: location
  kind: 'OpenAI'
  sku: { name: 'S0' }
  properties: {
    customSubDomainName: openAiName
    publicNetworkAccess: 'Disabled' // Forces Private Endpoint access
  }
}
`}
                 </pre>
               </div>
             </div>
          )}

        </div>
      </main>
    </div>
  );
}
