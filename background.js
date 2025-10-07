class BackgroundManager {
    constructor() {
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.createContextMenus();
        this.setupStorageDefaults();
    }

    setupEventListeners() {
        // Escutar instalação da extensão
        chrome.runtime.onInstalled.addListener((details) => {
            this.handleInstallation(details);
        });

        // Escutar mensagens dos content scripts e popup
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            this.handleMessage(message, sender, sendResponse);
            return true; // Manter canal aberto para resposta assíncrona
        });

        // Escutar cliques no menu de contexto
        chrome.contextMenus.onClicked.addListener((info, tab) => {
            this.handleContextMenuClick(info, tab);
        });

        // Escutar mudanças de aba
        chrome.tabs.onActivated.addListener((activeInfo) => {
            this.updateBadge(activeInfo.tabId);
        });

        // Escutar atualizações de aba
        chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
            if (changeInfo.status === 'complete') {
                this.updateBadge(tabId);
            }
        });
    }

    async handleInstallation(details) {
        if (details.reason === 'install') {
            // Primeira instalação
            await this.setupInitialData();

            // Abrir página de boas-vindas
            chrome.tabs.create({
                url: chrome.runtime.getURL('welcome.html')
            });
        } else if (details.reason === 'update') {
            // Atualização da extensão
            console.log('Extensão atualizada para versão:', chrome.runtime.getManifest().version);
        }
    }

    async setupInitialData() {
        const defaultData = {
            highlights: [],
            isHighlighting: false,
            settings: {
                highlightColor: 'yellow',
                autoDefine: true,
                exportFormat: 'json',
                showNotifications: true
            },
            stats: {
                totalHighlights: 0,
                totalWords: 0,
                sessionsCount: 0,
                lastUsed: Date.now()
            }
        };

        await chrome.storage.local.set(defaultData);
    }

    async setupStorageDefaults() {
        const stored = await chrome.storage.local.get(['settings', 'stats']);

        if (!stored.settings) {
            await chrome.storage.local.set({
                settings: {
                    highlightColor: 'yellow',
                    autoDefine: true,
                    exportFormat: 'json',
                    showNotifications: true
                }
            });
        }

        if (!stored.stats) {
            await chrome.storage.local.set({
                stats: {
                    totalHighlights: 0,
                    totalWords: 0,
                    sessionsCount: 0,
                    lastUsed: Date.now()
                }
            });
        }
    }

    createContextMenus() {
        // Remover menus existentes
        chrome.contextMenus.removeAll(() => {
            // Criar menu principal
            chrome.contextMenus.create({
                id: 'highlightText',
                title: '✨ Marcar texto selecionado',
                contexts: ['selection']
            });

            chrome.contextMenus.create({
                id: 'separator1',
                type: 'separator',
                contexts: ['selection']
            });

            chrome.contextMenus.create({
                id: 'quickDefine',
                title: '📖 Definir rapidamente',
                contexts: ['selection']
            });

            chrome.contextMenus.create({
                id: 'addToGlossary',
                title: '📚 Adicionar ao glossário',
                contexts: ['selection']
            });

            chrome.contextMenus.create({
                id: 'separator2',
                type: 'separator',
                contexts: ['page']
            });

            chrome.contextMenus.create({
                id: 'toggleHighlighting',
                title: '🎯 Alternar modo de marcação',
                contexts: ['page']
            });

            chrome.contextMenus.create({
                id: 'showHighlights',
                title: '📋 Ver todas as marcações',
                contexts: ['page']
            });
        });
    }

    async handleContextMenuClick(info, tab) {
        try {
            switch (info.menuItemId) {
                case 'highlightText':
                    await this.highlightSelectedText(info, tab);
                    break;

                case 'quickDefine':
                    await this.quickDefineText(info, tab);
                    break;

                case 'addToGlossary':
                    await this.addToGlossary(info, tab);
                    break;

                case 'toggleHighlighting':
                    await this.toggleHighlightingMode(tab);
                    break;

                case 'showHighlights':
                    this.showAllHighlights();
                    break;
            }
        } catch (error) {
            console.error('Erro ao processar menu de contexto:', error);
        }
    }

    async highlightSelectedText(info, tab) {
        const selectedText = info.selectionText.trim();
        if (!selectedText) return;

        // Enviar comando para content script
        await chrome.tabs.sendMessage(tab.id, {
            action: 'highlightFromContext',
            text: selectedText
        });
    }

    async quickDefineText(info, tab) {
        const selectedText = info.selectionText.trim();
        if (!selectedText) return;

        // Buscar definição
        const definition = await this.getQuickDefinition(selectedText);

        // Enviar para content script mostrar popup
        await chrome.tabs.sendMessage(tab.id, {
            action: 'showQuickDefinition',
            text: selectedText,
            definition: definition
        });
    }

    async addToGlossary(info, tab) {
        const selectedText = info.selectionText.trim();
        if (!selectedText) return;

        // Adicionar ao glossário (storage separado)
        const result = await chrome.storage.local.get(['glossary']);
        const glossary = result.glossary || [];

        const entry = {
            id: Date.now().toString(),
            term: selectedText,
            definition: '',
            url: tab.url,
            timestamp: Date.now()
        };

        glossary.push(entry);
        await chrome.storage.local.set({ glossary });

        // Notificar usuário
        await chrome.tabs.sendMessage(tab.id, {
            action: 'showNotification',
            message: `"${selectedText}" adicionado ao glossário!`,
            type: 'success'
        });
    }

    async toggleHighlightingMode(tab) {
        const result = await chrome.storage.local.get(['isHighlighting']);
        const newState = !result.isHighlighting;

        await chrome.storage.local.set({ isHighlighting: newState });

        // Notificar content script
        await chrome.tabs.sendMessage(tab.id, {
            action: 'toggleHighlighting',
            enabled: newState
        });
    }

    showAllHighlights() {
        chrome.tabs.create({
            url: chrome.runtime.getURL('highlights.html')
        });
    }

    async getQuickDefinition(text) {
        // Implementação simples de definições
        const definitions = {
            'javascript': 'Linguagem de programação interpretada de alto nível',
            'html': 'Linguagem de marcação para criação de páginas web',
            'css': 'Linguagem de estilo para formatar documentos HTML',
            'api': 'Interface de Programação de Aplicações',
            'json': 'JavaScript Object Notation - formato de dados',
            'xml': 'eXtensible Markup Language - linguagem de marcação',
            'dom': 'Document Object Model - modelo de objetos do documento'
        };

        return definitions[text.toLowerCase()] || `Definição para "${text}" (adicione uma descrição personalizada)`;
    }

    async handleMessage(message, sender, sendResponse) {
        try {
            switch (message.action) {
                case 'highlightsUpdated':
                    await this.updateStats(message.count);
                    await this.updateBadge(sender.tab.id);
                    break;

                case 'getHighlights':
                    const result = await chrome.storage.local.get(['highlights']);
                    sendResponse({ highlights: result.highlights || [] });
                    break;

                case 'exportData':
                    await this.exportData(message.format);
                    break;

                case 'clearAllData':
                    await this.clearAllData();
                    sendResponse({ success: true });
                    break;
            }
        } catch (error) {
            console.error('Erro ao processar mensagem:', error);
            sendResponse({ error: error.message });
        }
    }

    async updateStats(highlightCount) {
        const result = await chrome.storage.local.get(['stats', 'highlights']);
        const stats = result.stats || {};
        const highlights = result.highlights || [];

        const totalWords = highlights.reduce((sum, highlight) => {
            return sum + highlight.text.split(/\s+/).length;
        }, 0);

        stats.totalHighlights = highlightCount;
        stats.totalWords = totalWords;
        stats.lastUsed = Date.now();

        await chrome.storage.local.set({ stats });
    }

    async updateBadge(tabId) {
        try {
            const result = await chrome.storage.local.get(['highlights']);
            const highlights = result.highlights || [];

            // Filtrar marcações da aba atual
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.url) return;

            const pageHighlights = highlights.filter(h => {
                if (!h || !h.url) return false;
                return h.url === tab.url || h.url.startsWith(tab.url.split('#')[0]);
            });

            const count = pageHighlights.length;

            if (count > 0) {
                chrome.action.setBadgeText({
                    text: count.toString(),
                    tabId: tabId
                });
                chrome.action.setBadgeBackgroundColor({
                    color: '#4CAF50',
                    tabId: tabId
                });
            } else {
                chrome.action.setBadgeText({
                    text: '',
                    tabId: tabId
                });
            }
        } catch (error) {
            console.error('Erro ao atualizar badge:', error);
        }
    }

    async exportData(format) {
        const result = await chrome.storage.local.get(['highlights', 'glossary', 'stats']);

        const exportData = {
            highlights: result.highlights || [],
            glossary: result.glossary || [],
            stats: result.stats || {},
            exportDate: new Date().toISOString(),
            version: chrome.runtime.getManifest().version
        };

        let content, filename, mimeType;

        switch (format) {
            case 'json':
                content = JSON.stringify(exportData, null, 2);
                filename = `marcador-backup-${Date.now()}.json`;
                mimeType = 'application/json';
                break;

            default:
                throw new Error('Formato de exportação não suportado');
        }

        // Criar download
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);

        await chrome.downloads.download({
            url: url,
            filename: filename
        });

        URL.revokeObjectURL(url);
    }

    async clearAllData() {
        await chrome.storage.local.clear();
        await this.setupStorageDefaults();

        // Notificar todas as abas
        const tabs = await chrome.tabs.query({});
        for (const tab of tabs) {
            try {
                await chrome.tabs.sendMessage(tab.id, {
                    action: 'clearHighlights'
                });
            } catch (error) {
                // Ignorar erros para abas que não têm content script
            }
        }
    }
}

// Inicializar background manager
new BackgroundManager();