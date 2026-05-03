@description('Location for all resources')
param location string = resourceGroup().location

@description('Environment prefix identifier')
param envPrefix string = 'ent-proxy'

// Resource Names
var environmentName = 'cae-${envPrefix}'
var containerAppName = 'ca-${envPrefix}'
var openAiName = 'oai-${envPrefix}'
var logAnalyticsName = 'log-${envPrefix}'
var appInsightsName = 'appi-${envPrefix}'
var keyVaultName = 'kv-${envPrefix}'

// 1. Log Analytics Workspace (Backend for App Insights)
resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: logAnalyticsName
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
  }
}

// 2. Application Insights (Monitors Security Violation Events)
resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

// 3. Container Apps Environment (VNet integration could be set here for VNet Isolation)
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
    // Note: Provide 'vnetConfiguration' properties here for true VNet integration 
    // internalLoadBalancerEnabled: true
  }
}

// 4. Key Vault (Secrets Management via Managed Identity)
resource keyVault 'Microsoft.KeyVault/vaults@2023-02-01' = {
  name: keyVaultName
  location: location
  properties: {
    sku: {
      family: 'A'
      name: 'standard'
    }
    tenantId: subscription().tenantId
    enableRbacAuthorization: true
  }
}

// 5. FastAPI Container App
resource containerApp 'Microsoft.App/containerApps@2022-10-01' = {
  name: containerAppName
  location: location
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    managedEnvironmentId: containerAppEnv.id
    configuration: {
      ingress: {
        external: false // SWA should be the only entry point; ACA should be internal
        targetPort: 8000
      }
    }
    template: {
      containers: [
        {
          name: 'proxy-container'
          image: 'ghcr.io/your-org/safety-shield:latest' 
          env: [
            {
              name: 'APPINSIGHTS_INSTRUMENTATIONKEY'
              value: appInsights.properties.InstrumentationKey
            }
          ]
        }
      ]
    }
  }
}

// 6. Azure OpenAI Service 
resource openAi 'Microsoft.CognitiveServices/accounts@2023-05-01' = {
  name: openAiName
  location: location
  kind: 'OpenAI'
  sku: {
    name: 'S0' // S0 for production
  }
  properties: {
    customSubDomainName: openAiName
    publicNetworkAccess: 'Disabled' // Forces Private Endpoint access
  }
}

output acaFqdn string = containerApp.properties.configuration.ingress.fqdn
output instrumentationKey string = appInsights.properties.InstrumentationKey
