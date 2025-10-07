# Integração com Múltiplas IAs Generativas 🤖

## Visão Geral

A extensão agora suporta múltiplos provedores de IA generativa, oferecendo flexibilidade e opções para diferentes necessidades e orçamentos.

## Provedores Suportados

### 🧠 DeepSeek (Recomendado - Open Source)

- **Modelo**: deepseek-chat
- **Endpoint**: https://api.deepseek.com/v1/chat/completions
- **Gratuito**: 10M tokens/mês
- **Vantagens**:
  - Open source
  - Muito eficiente
  - Excelente custo-benefício
  - Boa qualidade para textos educacionais

### 🤖 Google Gemini

- **Modelo**: gemini-pro
- **Endpoint**: https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent
- **Gratuito**: 60 requests/minuto
- **Vantagens**:
  - Integração com Google Workspace
  - Boa para múltiplos idiomas
  - Interface familiar

### 💭 OpenAI ChatGPT

- **Modelo**: gpt-3.5-turbo
- **Endpoint**: https://api.openai.com/v1/chat/completions
- **Custo**: $0.002/1K tokens
- **Vantagens**:
  - Mais popular e versátil
  - Excelente qualidade
  - Ampla base de conhecimento

### 📚 Anthropic Claude

- **Modelo**: claude-3-haiku-20240307
- **Endpoint**: https://api.anthropic.com/v1/messages
- **Custo**: $0.25/1M tokens
- **Vantagens**:
  - Excelente para textos longos
  - Muito seguro e confiável
  - Ótimo para análise educacional

## Como Configurar

### 1. DeepSeek (Recomendado)

1. Acesse: https://platform.deepseek.com/api_keys
2. Crie uma conta gratuita
3. Gere uma nova API key
4. Cole na extensão e selecione "DeepSeek"

### 2. Google Gemini

1. Acesse: https://aistudio.google.com/app/apikey
2. Faça login com sua conta Google
3. Clique em "Create API Key"
4. Cole na extensão e selecione "Google Gemini"

### 3. OpenAI

1. Acesse: https://platform.openai.com/api-keys
2. Crie uma conta e adicione créditos
3. Gere uma nova API key
4. Cole na extensão e selecione "OpenAI ChatGPT"

### 4. Anthropic Claude

1. Acesse: https://console.anthropic.com/
2. Crie uma conta e adicione créditos
3. Gere uma nova API key
4. Cole na extensão e selecione "Anthropic Claude"

## Interface Atualizada

### Modal de Configuração

- **Seletor de Provedor**: Dropdown com todas as opções
- **Campo de API**: Aparece dinamicamente baseado na seleção
- **Ajuda Contextual**: Links e informações específicas de cada provedor
- **Modo Demo**: Sempre disponível sem configuração

### Funcionalidades

- **Salvamento Automático**: Configurações persistem entre sessões
- **Fallback Inteligente**: Se API falhar, usa modo demo
- **Tratamento de Erros**: Mensagens específicas por provedor
- **Validação**: Verifica formato e disponibilidade das APIs

## Implementação Técnica

### Estrutura de Dados

```javascript
// Configuração salva no Chrome Storage
{
  aiProvider: 'deepseek', // 'demo', 'deepseek', 'gemini', 'openai', 'claude'
  aiApiKey: 'sk-...' // Chave API correspondente
}
```

### Funções Principais

- `setupAIProviderListeners()`: Configura eventos da interface
- `updateAPIHelp()`: Atualiza texto de ajuda dinamicamente
- `loadSavedAIConfig()`: Carrega configurações salvas
- `saveApiKey()`: Salva provedor e chave
- `callAIAPI()`: Router principal para APIs
- `callDeepSeekAPI()`: Implementação específica DeepSeek
- `callGeminiAPI()`: Implementação específica Gemini
- `callOpenAIAPI()`: Implementação específica OpenAI
- `callClaudeAPI()`: Implementação específica Claude

### Tratamento de Erros

Cada provedor tem tratamento específico:

- **Timeout**: 30 segundos por padrão
- **Rate Limiting**: Mensagens explicativas
- **Chave Inválida**: Orientação para correção
- **Rede**: Fallback para modo demo

## Comparação de Custos

### Para 1000 Resumos/Mês

- **DeepSeek**: Gratuito (até 10M tokens)
- **Gemini**: Gratuito (até 1.8K requests/hora)
- **OpenAI**: ~$5-10 (dependendo do tamanho)
- **Claude**: ~$1-5 (mais eficiente em tokens)

### Para Estudantes

**Recomendação**: DeepSeek

- Completamente gratuito
- Excelente qualidade
- Open source
- 10M tokens/mês suficientes para uso intensivo

### Para Uso Profissional

**Recomendação**: Claude ou OpenAI

- Maior confiabilidade
- Melhor suporte
- Funcionalidades avançadas

## Segurança e Privacidade

### Armazenamento de Chaves

- **Local Storage**: Chaves ficam apenas no browser
- **Criptografia**: Chrome Storage automaticamente criptografado
- **Não Compartilhamento**: Dados nunca enviados para terceiros

### Dados Enviados

- **Apenas Marcações**: Só texto marcado é enviado
- **Sem Metadados**: URLs e dados pessoais removidos
- **Anonimização**: Nenhuma identificação pessoal

### Conformidade

- **GDPR**: Dados processados localmente
- **LGPD**: Usuário controla todos os dados
- **SOC2**: Provedores certificados

## Troubleshooting

### Erro: "API Key Inválida"

1. Verifique se copiou a chave completa
2. Confirme se é para o provedor correto
3. Teste a chave na documentação oficial

### Erro: "Rate Limit"

1. DeepSeek: Aguarde ou use conta premium
2. Gemini: Aguarde reset (1 hora)
3. OpenAI/Claude: Adicione créditos

### Erro: "Conexão Falhou"

1. Verifique conexão com internet
2. Teste com modo demo
3. Tente outro provedor

### Resumo de Baixa Qualidade

1. DeepSeek: Geralmente excelente
2. Gemini: Bom para textos curtos
3. OpenAI: Consistentemente bom
4. Claude: Melhor para textos complexos

## Roadmap Futuro

### Versão 1.4

- **Modelos Locais**: Ollama, LM Studio
- **Personalização**: Templates por disciplina
- **Batch Processing**: Múltiplos resumos simultâneos

### Versão 1.5

- **Multimodal**: Suporte a imagens
- **Streaming**: Respostas em tempo real
- **Fine-tuning**: Modelos personalizados

A integração com múltiplas IAs garante que todos os usuários tenham acesso a resumos de alta qualidade, independente do orçamento ou preferências técnicas.
