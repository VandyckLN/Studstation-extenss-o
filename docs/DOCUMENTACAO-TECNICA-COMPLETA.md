# 📚 DOCUMENTAÇÃO TÉCNICA COMPLETA - EXTENSÃO MARCADOR DE TEXTO

**Versão:** 2.0 - Design System Moderno  
**Data de Atualização:** 7 de outubro de 2025  
**Manifest:** V3 (Chrome Extension)  

---

## 📋 ÍNDICE

1. [Visão Geral do Projeto](#visão-geral-do-projeto)
2. [Arquitetura do Sistema](#arquitetura-do-sistema)
3. [Estrutura de Arquivos](#estrutura-de-arquivos)
4. [Classes e Funções Principais](#classes-e-funções-principais)
5. [APIs e Integração Externa](#apis-e-integração-externa)
6. [Convenções de Código](#convenções-de-código)
7. [Políticas de Uso](#políticas-de-uso)
8. [Funcionalidades Implementadas](#funcionalidades-implementadas)
9. [Sistema de Design](#sistema-de-design)
10. [Instalação e Deploy](#instalação-e-deploy)

---

## 🎯 VISÃO GERAL DO PROJETO

### **Objetivo Principal**
Extensão Chrome para marcar textos em páginas web, gerar definições automáticas e criar resumos organizados para estudos com IA integrada.

### **Tecnologias Utilizadas**
- **HTML5** - Estrutura semântica
- **CSS3** - Grid, Flexbox, gradientes, animações
- **JavaScript ES6+** - Classes, async/await, arrow functions
- **Chrome Extension APIs** - storage, tabs, contextMenus, scripting
- **API DeepSeek** - Geração de definições e resumos com IA
- **LocalStorage** - Armazenamento persistente local

### **Funcionalidades Core**
- ✅ Marcação de texto em 5 cores diferentes
- ✅ Definições automáticas com IA (DeepSeek API)
- ✅ Sistema de fallback para modo offline
- ✅ Exportação em múltiplos formatos (JSON, Word, XML)
- ✅ Interface moderna com glassmorphism
- ✅ Dashboard completo com estatísticas
- ✅ Busca e filtros avançados

---

## 🏗️ ARQUITETURA DO SISTEMA

### **Padrão Arquitetural**
- **MVC Pattern** - Separação clara entre Model, View e Controller
- **Event-Driven** - Comunicação via mensagens entre componentes
- **Component-Based** - Classes ES6 encapsulando funcionalidades

### **Fluxo de Dados**
```
User Action → Content Script → Background Script → Storage API → UI Update
     ↓
Chrome Extension APIs ← DeepSeek API ← Fallback System
```

### **Componentes Principais**

#### **1. Background Script (background.js)**
- **Responsabilidade:** Gerenciamento global da extensão
- **Persistência:** Service Worker (Manifest V3)
- **Funções:** Context menus, badge updates, storage management

#### **2. Content Script (content.js)**  
- **Responsabilidade:** Interação com páginas web
- **Escopo:** Injetado em todas as abas
- **Funções:** Marcação de texto, DOM manipulation, event handling

#### **3. Popup Interface (popup.js)**
- **Responsabilidade:** Interface de controle rápido
- **Escopo:** Popup da extensão
- **Funções:** Toggle features, quick actions, settings

#### **4. Dashboard (highlights.js)**
- **Responsabilidade:** Visualização completa e gerenciamento
- **Escopo:** Página dedicada da extensão
- **Funções:** CRUD highlights, export, AI integration

---

## 📁 ESTRUTURA DE ARQUIVOS

```
d:\AulasFacul\New-project\
├── 📄 manifest.json              # Configuração da extensão
├── 🎨 CORE FILES
│   ├── background.js             # Service Worker principal
│   ├── content.js               # Script de interação com páginas
│   ├── popup.html               # Interface popup
│   ├── popup.css                # Estilos do popup
│   ├── popup.js                 # Lógica do popup
│   ├── highlights.html          # Dashboard principal
│   ├── highlights.css           # Estilos do dashboard
│   ├── highlights.js            # Lógica do dashboard
│   └── styles.css               # Estilos globais
├── 🖼️ icons/
│   ├── icon16.png               # Ícone 16x16
│   ├── icon48.png               # Ícone 48x48
│   └── icon128.png              # Ícone 128x128
└── 📚 DOCUMENTATION/
    ├── README.md                # Documentação principal
    ├── INSTALL.md               # Guia de instalação
    └── [Arquivos de documentação específica]
```

---

## 🔧 CLASSES E FUNÇÕES PRINCIPAIS

### **1. BackgroundManager (background.js)**

#### **Classe Principal**
```javascript
class BackgroundManager {
    constructor() {
        this.init();
    }
}
```

#### **Métodos Principais**

##### **`init()`**
- **Propósito:** Inicialização do background script
- **Funcionalidade:** Setup de event listeners, context menus, storage defaults
- **Política:** Executa automaticamente no carregamento da extensão

##### **`handleMessage(message, sender, sendResponse)`**
- **Propósito:** Gerenciar comunicação entre componentes
- **Parâmetros:** 
  - `message` - Objeto com action e dados
  - `sender` - Informações do remetente
  - `sendResponse` - Callback para resposta
- **Política:** Sempre retorna `true` para manter canal aberto

##### **`updateBadge(tabId)`**
- **Propósito:** Atualizar badge com contagem de highlights
- **Funcionalidade:** Conta highlights da página atual
- **Política:** Executa automaticamente em mudanças de aba

##### **`createContextMenus()`**
- **Propósito:** Criar menus de contexto (botão direito)
- **Funcionalidade:** Adiciona opções de marcação no menu
- **Política:** Executa uma vez na inicialização

### **2. TextHighlighter (content.js)**

#### **Classe Principal**
```javascript
class TextHighlighter {
    constructor() {
        this.isHighlighting = false;
        this.highlights = [];
        this.settings = {};
        this.init();
    }
}
```

#### **Métodos Principais**

##### **`init()`**
- **Propósito:** Inicialização do content script
- **Funcionalidade:** Load data, event listeners, restore highlights
- **Política:** Verifica contexto válido antes de executar

##### **`handleTextSelection(event)`**
- **Propósito:** Processar seleção de texto pelo usuário
- **Funcionalidade:** Captura texto selecionado e cria highlight
- **Política:** Só executa se modo de marcação estiver ativo

##### **`createHighlight(text, range, color)`**
- **Propósito:** Criar nova marcação
- **Parâmetros:**
  - `text` - Texto selecionado
  - `range` - Range DOM do texto
  - `color` - Cor da marcação (yellow, green, blue, pink, orange)
- **Retorno:** ID único do highlight criado
- **Política:** Valida texto antes de criar

##### **`highlightTextByContent(text, color)`**
- **Propósito:** Marcar texto específico na página
- **Funcionalidade:** Busca e marca todas as ocorrências
- **Política:** Ignora elementos já marcados

##### **`restoreHighlights()`**
- **Propósito:** Restaurar highlights da página atual
- **Funcionalidade:** Reaplica marcações salvas no storage
- **Política:** Executa automaticamente no carregamento

##### **`clearAllHighlights()`**
- **Propósito:** Remover todas as marcações da página
- **Funcionalidade:** Remove elementos DOM e limpa storage
- **Política:** Requer confirmação do usuário

##### **`isExtensionContextValid()`**
- **Propósito:** Verificar se contexto da extensão está válido
- **Retorno:** Boolean indicando validade
- **Política:** Usado como safety check em todas as operações

### **3. PopupManager (popup.js)**

#### **Classe Principal**
```javascript
class PopupManager {
    constructor() {
        this.isHighlighting = false;
        this.highlights = [];
        this.init();
    }
}
```

#### **Métodos Principais**

##### **`init()`**
- **Propósito:** Inicialização do popup
- **Funcionalidade:** Load data, setup events, update UI
- **Política:** Verifica contexto antes de executar

##### **`toggleHighlighting()`**
- **Propósito:** Alternar modo de marcação
- **Funcionalidade:** Ativa/desativa highlighting global
- **Política:** Comunica com content script via mensagens

##### **`loadData()`**
- **Propósito:** Carregar dados do storage
- **Funcionalidade:** Busca highlights, settings e estado
- **Política:** Usa valores padrão em caso de erro

##### **`updateUI()`**
- **Propósito:** Atualizar interface do popup
- **Funcionalidade:** Atualiza estatísticas e estado dos botões
- **Política:** Executa após mudanças de dados

##### **`exportHighlights(format)`**
- **Propósito:** Exportar highlights em formato específico
- **Parâmetros:** `format` - 'json', 'word', 'xml'
- **Funcionalidade:** Gera arquivo para download
- **Política:** Valida dados antes de exportar

### **4. HighlightsManager (highlights.js)**

#### **Classe Principal**
```javascript
class HighlightsManager {
    constructor() {
        this.highlights = [];
        this.filteredHighlights = [];
        this.init();
    }
}
```

#### **Métodos Principais**

##### **`init()`**
- **Propósito:** Inicialização do dashboard
- **Funcionalidade:** Setup completo da interface
- **Política:** Carrega dados e configura eventos

##### **`loadHighlights()`**
- **Propósito:** Carregar e exibir highlights
- **Funcionalidade:** Busca dados do storage e renderiza
- **Política:** Ordena por data (mais recentes primeiro)

##### **`renderHighlights(highlightsToRender)`**
- **Propósito:** Renderizar lista de highlights
- **Funcionalidade:** Cria elementos DOM para cada highlight
- **Política:** Usa template HTML consistente

##### **`filterHighlights()`**
- **Propósito:** Filtrar highlights por critérios
- **Funcionalidade:** Aplica filtros de busca e cor
- **Política:** Debounce de 300ms para otimização

##### **`generateAutomaticSummary()`**
- **Propósito:** Gerar resumo automático com IA
- **Funcionalidade:** Integração com DeepSeek API
- **Política:** Fallback para modo demo se API falhar

##### **`generateDemoSummaryFromHighlights(highlights)`**
- **Propósito:** Gerar resumo demo sem API
- **Funcionalidade:** Análise local dos highlights
- **Política:** Usado quando API não está disponível

##### **`exportToFormat(format)`**
- **Propósito:** Exportar em formato específico
- **Funcionalidade:** Converte dados para JSON/Word/XML
- **Política:** Valida dados antes da exportação

---

## 🔌 APIs E INTEGRAÇÃO EXTERNA

### **Chrome Extension APIs**

#### **chrome.storage.local**
- **Uso:** Armazenamento persistente de dados
- **Estrutura de Dados:**
```javascript
{
  highlights: Array,     // Lista de marcações
  settings: Object,      // Configurações do usuário
  isHighlighting: Boolean, // Estado do modo de marcação
  stats: Object         // Estatísticas de uso
}
```

#### **chrome.tabs**
- **Uso:** Comunicação com abas ativas
- **Métodos Utilizados:**
  - `query()` - Buscar abas
  - `sendMessage()` - Enviar mensagens
  - `onActivated` - Listener para mudanças de aba

#### **chrome.contextMenus**
- **Uso:** Menu de contexto (botão direito)
- **Funcionalidade:** Opções de marcação rápida

#### **chrome.runtime**
- **Uso:** Comunicação entre componentes
- **Métodos:** `onMessage`, `sendMessage`

### **DeepSeek API Integration**

#### **Endpoint:** `https://api.deepseek.com/v1/chat/completions`

#### **Autenticação:**
- **Método:** Bearer Token
- **Token:** Configurável via interface

#### **Estrutura da Requisição:**
```javascript
{
  model: "deepseek-chat",
  messages: [
    {
      role: "system",
      content: "Você é um assistente especializado em criar resumos de estudo..."
    },
    {
      role: "user", 
      content: `Analise estas marcações: ${highlightsText}`
    }
  ],
  temperature: 0.7,
  max_tokens: 1000
}
```

#### **Sistema de Fallback:**
- **Erro 402 (Payment Required):** Ativa modo demo
- **Erro de Rede:** Usa análise local
- **Token Inválido:** Mostra instruções de configuração

#### **Modo Demo (Fallback):**
```javascript
generateDemoSummaryFromHighlights(highlights) {
    // Análise local sem API
    // Categorização por cores
    // Contagem de palavras
    // Geração de estatísticas
}
```

---

## 📝 CONVENÇÕES DE CÓDIGO

### **JavaScript (ES6+)**

#### **Nomenclatura:**
- **Classes:** `PascalCase` (ex: `TextHighlighter`)
- **Métodos:** `camelCase` (ex: `handleTextSelection`)
- **Variáveis:** `camelCase` (ex: `isHighlighting`)
- **Constantes:** `UPPER_SNAKE_CASE` (ex: `DEFAULT_COLOR`)

#### **Estrutura de Classes:**
```javascript
class ClassName {
    constructor() {
        // Inicialização de propriedades
        this.init();
    }

    async init() {
        // Setup inicial
        await this.loadData();
        this.setupEventListeners();
    }

    // Métodos públicos primeiro
    publicMethod() {}

    // Métodos privados depois
    _privateMethod() {}

    // Getters e setters
    get property() {}
    set property(value) {}
}
```

#### **Error Handling:**
```javascript
async methodName() {
    try {
        // Código principal
        if (!this.isExtensionContextValid()) {
            throw new Error('Contexto inválido');
        }
        // Lógica da função
    } catch (error) {
        console.error('❌ Erro em methodName:', error);
        // Fallback ou recovery
    }
}
```

#### **Async/Await Pattern:**
```javascript
async loadData() {
    try {
        const result = await chrome.storage.local.get(['key']);
        this.data = result.key || defaultValue;
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        this.data = defaultValue;
    }
}
```

### **CSS**

#### **Metodologia BEM:**
```css
.block {}
.block__element {}
.block--modifier {}
.block__element--modifier {}
```

#### **Variáveis CSS:**
```css
:root {
    --primary-color: #667eea;
    --secondary-color: #764ba2;
    --border-radius: 12px;
    --transition: all 0.3s ease;
}
```

#### **Estrutura de Arquivos CSS:**
```css
/* 1. Variáveis */
:root { }

/* 2. Reset e base */
* { }
body { }

/* 3. Layout components */
.container { }
.header { }

/* 4. UI components */
.btn { }
.modal { }

/* 5. Utilities */
.hidden { }
.loading { }

/* 6. Animations */
@keyframes fadeIn { }
```

### **HTML**

#### **Estrutura Semântica:**
```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Título Descritivo</title>
</head>
<body>
    <header role="banner">
        <h1>Título Principal</h1>
    </header>
    <main role="main">
        <section>Conteúdo</section>
    </main>
</body>
</html>
```

#### **Acessibilidade:**
```html
<button aria-label="Fechar modal" aria-describedby="close-help">
    <span id="close-help" class="sr-only">
        Pressione para fechar a janela
    </span>
</button>
```

---

## 🔐 POLÍTICAS DE USO

### **Segurança**

#### **Content Security Policy (CSP):**
```json
{
  "content_security_policy": {
    "extension_pages": "script-src 'self'; object-src 'self'"
  }
}
```

#### **Validação de Entrada:**
```javascript
validateInput(text) {
    if (typeof text !== 'string') return false;
    if (text.length > MAX_TEXT_LENGTH) return false;
    if (/<script|javascript:/i.test(text)) return false;
    return true;
}
```

#### **Sanitização de HTML:**
```javascript
sanitizeHTML(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
}
```

### **Privacidade**

#### **Dados Coletados:**
- ✅ Textos marcados pelo usuário
- ✅ Configurações de preferência
- ✅ Estatísticas de uso local
- ❌ Não coleta dados pessoais identificáveis
- ❌ Não rastreia atividade fora da extensão

#### **Armazenamento:**
- **Local:** Chrome Storage API (sincronizado com conta Google)
- **Remoto:** Apenas API DeepSeek para geração de resumos
- **Tempo de Retenção:** Dados permanecem até remoção manual

#### **Compartilhamento:**
- ❌ Nenhum dado é compartilhado com terceiros
- ❌ Nenhum analytics ou tracking
- ✅ Código aberto e auditável

### **Permissões Chrome**

#### **activeTab:**
- **Propósito:** Interagir com aba ativa quando usuário clica na extensão
- **Limitação:** Apenas aba atual, não todas as abas

#### **storage:**
- **Propósito:** Salvar marcações e configurações
- **Limitação:** Dados ficam na máquina do usuário

#### **contextMenus:**
- **Propósito:** Adicionar opções no menu de contexto
- **Limitação:** Apenas para funcionalidade da extensão

#### **scripting:**
- **Propósito:** Injetar scripts para marcação de texto
- **Limitação:** Apenas quando usuário ativa funcionalidade

### **Política de API Externa**

#### **DeepSeek API:**
- **Uso:** Geração de resumos e definições
- **Dados Enviados:** Apenas textos marcados (anônimos)
- **Fallback:** Modo offline se API indisponível
- **Rate Limiting:** Respeitado automaticamente

#### **Configuração de Token:**
```javascript
// Token é armazenado localmente e criptografado
async setApiToken(token) {
    const encryptedToken = await this.encrypt(token);
    await chrome.storage.local.set({ apiToken: encryptedToken });
}
```

---

## ⚙️ FUNCIONALIDADES IMPLEMENTADAS

### **1. Marcação de Texto**

#### **Cores Disponíveis:**
- 🟨 **Amarelo** (`highlight-yellow`) - Padrão, informações importantes
- 🟩 **Verde** (`highlight-green`) - Conceitos principais
- 🟦 **Azul** (`highlight-blue`) - Exemplos e casos práticos
- 🟪 **Rosa** (`highlight-pink`) - Dúvidas e revisões
- 🟧 **Laranja** (`highlight-orange`) - Ações e tarefas

#### **Métodos de Marcação:**
1. **Modo Ativo:** Toggle no popup + seleção de texto
2. **Menu Contexto:** Botão direito + "Marcar Texto"
3. **Atalho:** Ctrl+H (configurável)

#### **Estrutura de Dados:**
```javascript
{
    id: "timestamp_unique",
    text: "Texto selecionado",
    definition: "Definição automática ou manual",
    url: "https://exemplo.com",
    title: "Título da página",
    timestamp: 1696723200000,
    color: "yellow",
    position: {
        startOffset: 100,
        endOffset: 150,
        containerXPath: "//div[@id='content']/p[1]"
    }
}
```

### **2. Definições Automáticas**

#### **Lógica de Definição:**
```javascript
async generateDefinition(text) {
    const words = text.trim().split(/\s+/);
    
    if (words.length === 1) {
        // Palavra única: buscar definição via API
        return await this.getDefinitionFromAPI(text);
    } else {
        // Múltiplas palavras: usar texto completo
        return text;
    }
}
```

#### **Fallback System:**
1. **DeepSeek API** (primário)
2. **Definição demo** (secundário)
3. **Texto original** (último recurso)

### **3. Dashboard de Visualização**

#### **Componentes Principais:**
- **Header:** Título + estatísticas gerais
- **Stats Cards:** Métricas com ícones animados
- **Filtros:** Busca por texto + filtro por cor
- **Lista de Highlights:** Grid responsivo
- **Export Section:** Botões de exportação
- **AI Summary:** Geração de resumos automáticos

#### **Filtros Implementados:**
```javascript
filterHighlights() {
    const searchTerm = this.searchInput.value.toLowerCase();
    const colorFilter = this.colorFilter.value;
    
    this.filteredHighlights = this.highlights.filter(highlight => {
        const matchesSearch = !searchTerm || 
            highlight.text.toLowerCase().includes(searchTerm) ||
            highlight.definition.toLowerCase().includes(searchTerm) ||
            highlight.url.toLowerCase().includes(searchTerm);
            
        const matchesColor = !colorFilter || 
            highlight.color === colorFilter;
            
        return matchesSearch && matchesColor;
    });
}
```

### **4. Sistema de Exportação**

#### **Formatos Suportados:**

##### **JSON:**
```javascript
{
    "exportData": {
        "timestamp": "2025-10-07T10:30:00.000Z",
        "totalHighlights": 15,
        "highlights": [...]
    }
}
```

##### **Word (RTF):**
```rtf
{\rtf1\ansi\deff0 
{\fonttbl{\f0 Times New Roman;}}
{\colortbl;\red255\green255\blue0;\red0\green255\blue0;}
\f0\fs24 Resumo de Estudos\par
\cf1\highlight1 Texto marcado em amarelo\cf0\par
}
```

##### **XML:**
```xml
<?xml version="1.0" encoding="UTF-8"?>
<highlights>
    <highlight id="1696723200000" color="yellow">
        <text>Texto marcado</text>
        <definition>Definição do texto</definition>
        <url>https://exemplo.com</url>
        <timestamp>2025-10-07T10:30:00.000Z</timestamp>
    </highlight>
</highlights>
```

### **5. Integração com IA**

#### **Prompts Utilizados:**

##### **Para Definições:**
```javascript
const definitionPrompt = `
Como um especialista em educação, forneça uma definição clara e concisa para o termo "${term}".
A definição deve ser:
- Clara e objetiva (máximo 100 palavras)
- Adequada para estudantes
- Em português brasileiro
- Focada no contexto acadêmico
`;
```

##### **Para Resumos:**
```javascript
const summaryPrompt = `
Analise as seguintes marcações de estudo e crie um resumo organizado:

${highlightsText}

Por favor, organize o resumo em:
1. **Conceitos Principais** (baseado em marcações verdes)
2. **Informações Importantes** (baseado em marcações amarelas)
3. **Exemplos Práticos** (baseado em marcações azuis)
4. **Pontos de Atenção** (baseado em marcações rosa/laranja)
5. **Resumo Executivo** (síntese geral)

Use formatação markdown e seja conciso.
`;
```

---

## 🎨 SISTEMA DE DESIGN

### **Design System Unificado**

#### **Paleta de Cores:**
```css
:root {
    /* Primary Gradient */
    --primary-gradient: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    
    /* Surface Colors */
    --surface-light: #f8fafc;
    --surface-medium: #e2e8f0;
    --surface-dark: #cbd5e1;
    
    /* Text Colors */
    --text-primary: #1e293b;
    --text-secondary: #64748b;
    --text-muted: #94a3b8;
    
    /* Semantic Colors */
    --success: #22c55e;
    --warning: #facc15;
    --danger: #e53e3e;
    --info: #3b82f6;
    
    /* Highlight Colors */
    --highlight-yellow: linear-gradient(135deg, #fff9c4 0%, #fef08a 100%);
    --highlight-green: linear-gradient(135deg, #dcfce7 0%, #bbf7d0 100%);
    --highlight-blue: linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%);
    --highlight-pink: linear-gradient(135deg, #fce7f3 0%, #f9a8d4 100%);
    --highlight-orange: linear-gradient(135deg, #fed7aa 0%, #fdba74 100%);
}
```

#### **Typography Scale:**
```css
:root {
    --font-xs: 12px;      /* Captions, labels */
    --font-sm: 14px;      /* Body text, buttons */
    --font-base: 16px;    /* Base body text */
    --font-lg: 18px;      /* Subheadings */
    --font-xl: 24px;      /* Section headings */
    --font-2xl: 32px;     /* Page titles */
    --font-3xl: 36px;     /* Display text */
}
```

#### **Spacing Scale:**
```css
:root {
    --space-1: 4px;       /* Tiny gaps */
    --space-2: 8px;       /* Small gaps */
    --space-3: 12px;      /* Default gaps */
    --space-4: 16px;      /* Medium gaps */
    --space-5: 20px;      /* Large gaps */
    --space-6: 24px;      /* XL gaps */
    --space-8: 32px;      /* XXL gaps */
}
```

#### **Border Radius Scale:**
```css
:root {
    --radius-sm: 6px;     /* Small elements */
    --radius-base: 8px;   /* Default radius */
    --radius-md: 12px;    /* Medium elements */
    --radius-lg: 16px;    /* Large elements */
    --radius-xl: 20px;    /* XL elements */
    --radius-full: 50%;   /* Circular */
}
```

### **Component Styles**

#### **Buttons:**
```css
.btn {
    padding: 14px 24px;
    border-radius: var(--radius-md);
    font-weight: 600;
    font-size: var(--font-sm);
    border: none;
    cursor: pointer;
    transition: all 0.3s ease;
    position: relative;
    overflow: hidden;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

.btn::before {
    content: "";
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
    transition: left 0.6s ease;
}

.btn:hover::before {
    left: 100%;
}
```

#### **Cards:**
```css
.card {
    background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
    border-radius: var(--radius-lg);
    padding: var(--space-6);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.05);
    border: 2px solid var(--surface-medium);
    transition: all 0.3s ease;
}

.card:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}
```

#### **Stats Icons:**
```css
.stat-icon {
    font-size: 36px;
    width: 72px;
    height: 72px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--primary-gradient);
    border-radius: var(--radius-xl);
    color: white;
    box-shadow: 0 8px 24px rgba(102, 126, 234, 0.3);
    position: relative;
    transition: all 0.3s ease;
}

.stat-icon::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: var(--radius-xl);
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.2) 0%, transparent 50%);
    pointer-events: none;
}
```

### **Animation Library:**

#### **Entrance Animations:**
```css
@keyframes fadeIn {
    from { opacity: 0; transform: translateY(20px) scale(0.95); }
    to { opacity: 1; transform: translateY(0) scale(1); }
}

@keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
}

@keyframes bounce {
    0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
    40% { transform: translateY(-4px); }
    60% { transform: translateY(-2px); }
}
```

#### **Interaction Animations:**
```css
@keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.1); }
}

@keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
}

@keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-10px); }
}
```

---

## 📦 INSTALAÇÃO E DEPLOY

### **Pré-requisitos**
- **Chrome:** Versão 88+ (Manifest V3 support)
- **Node.js:** Opcional (para desenvolvimento)
- **Git:** Para versionamento

### **Instalação Local**

#### **1. Clone do Repositório:**
```bash
git clone https://github.com/usuario/marcador-texto.git
cd marcador-texto
```

#### **2. Carregamento no Chrome:**
1. Abra `chrome://extensions/`
2. Ative "Modo do desenvolvedor"
3. Clique "Carregar sem compactação"
4. Selecione a pasta do projeto
5. Extensão aparecerá na barra de ferramentas

#### **3. Configuração Inicial:**
1. Clique no ícone da extensão
2. Configure API token (opcional)
3. Ajuste preferências de cor
4. Teste em uma página web

### **Estrutura do Manifest.json**
```json
{
    "manifest_version": 3,
    "name": "Marcador de Texto",
    "version": "2.0.0",
    "description": "Marque textos e crie resumos com IA",
    
    "permissions": [
        "activeTab",
        "storage",
        "contextMenus",
        "scripting"
    ],
    
    "background": {
        "service_worker": "background.js"
    },
    
    "content_scripts": [{
        "matches": ["<all_urls>"],
        "js": ["content.js"],
        "css": ["styles.css"]
    }],
    
    "action": {
        "default_popup": "popup.html",
        "default_title": "Marcador de Texto"
    },
    
    "icons": {
        "16": "icons/icon16.png",
        "48": "icons/icon48.png",
        "128": "icons/icon128.png"
    }
}
```

### **Deploy para Chrome Web Store**

#### **1. Preparação:**
- Testes completos em múltiplos sites
- Validação de permissões
- Screenshots promocionais
- Descrição detalhada

#### **2. Empacotamento:**
```bash
# Criar arquivo .zip com todos os arquivos
zip -r extension.zip * -x "*.git*" "*.md" "node_modules/*"
```

#### **3. Submissão:**
1. Acesse Chrome Web Store Developer Dashboard
2. Crie nova extensão
3. Upload do arquivo .zip
4. Preencha metadados
5. Aguarde revisão (1-3 dias)

### **Versionamento**

#### **Semantic Versioning:**
- **MAJOR.MINOR.PATCH**
- **Major:** Quebra compatibilidade
- **Minor:** Novas funcionalidades
- **Patch:** Correções de bugs

#### **Changelog Exemplo:**
```markdown
## [2.0.0] - 2025-10-07
### Added
- Integração com DeepSeek API
- Sistema de fallback offline
- Design system moderno
- Glassmorphism UI

### Changed
- Migração para Manifest V3
- Refatoração completa do CSS
- Melhoria na arquitetura de classes

### Fixed
- Correção de erros de contexto
- Melhoria na performance
- Validação de dados aprimorada
```

---

## 🔧 MANUTENÇÃO E DEBUGGING

### **Logs e Debugging**

#### **Console Patterns:**
```javascript
// Sucesso
console.log('✅ Operação realizada com sucesso');

// Avisos
console.warn('⚠️ Aviso sobre comportamento inesperado');

// Erros
console.error('❌ Erro crítico:', error);

// Info
console.info('ℹ️ Informação relevante');

// Debug
console.debug('🔍 Debug detalhado:', data);
```

#### **Error Boundaries:**
```javascript
class SafeComponent {
    async executeWithErrorHandling(operation, fallback) {
        try {
            return await operation();
        } catch (error) {
            console.error(`❌ Erro em ${operation.name}:`, error);
            return fallback ? fallback() : null;
        }
    }
}
```

### **Performance Monitoring**

#### **Métricas Coletadas:**
- Tempo de inicialização
- Número de highlights por página
- Uso de memória
- Frequência de uso da API

#### **Otimizações Implementadas:**
- Debounce em filtros (300ms)
- Lazy loading de elementos
- Virtualização de listas longas
- Caching de definições

### **Teste e Validação**

#### **Testes Manuais:**
1. **Funcionalidade básica:** Marcar/desmarcar texto
2. **API Integration:** Teste com/sem token
3. **Fallback system:** Desconectar internet
4. **Performance:** Páginas com muito texto
5. **Compatibilidade:** Diferentes sites

#### **Validação de Dados:**
```javascript
validateHighlight(highlight) {
    const required = ['id', 'text', 'url', 'timestamp', 'color'];
    return required.every(field => highlight[field] !== undefined);
}
```

---

**📝 Documentação Técnica Completa**  
**Versão:** 2.0 - Design System Moderno  
**Última Atualização:** 7 de outubro de 2025  
**Autor:** GitHub Copilot  
**Licença:** MIT License