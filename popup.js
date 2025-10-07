class PopupManager {
    constructor() {
        this.isHighlighting = false;
        this.highlights = [];
        this.init();
    }

    // Verificar se contexto da extensão está válido
    isExtensionContextValid() {
        try {
            // Tentar acessar chrome.runtime
            if (!chrome || !chrome.runtime) {
                return false;
            }
            // Tentar acessar a propriedade id para verificar se está válido
            chrome.runtime.id;
            return true;
        } catch (error) {
            console.error('❌ Contexto da extensão inválido:', error);
            return false;
        }
    }

    async init() {
        console.log('🚀 Popup inicializando...');

        // Verificar contexto antes de continuar
        if (!this.isExtensionContextValid()) {
            console.error('❌ Contexto da extensão inválido no popup');
            return;
        }

        await this.loadData();
        this.setupEventListeners();
        this.updateUI();

        // Verificar se o content script está ativo na aba atual
        await this.checkContentScript();
    }

    async checkContentScript() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tab) {
                // Tentar enviar uma mensagem de ping
                await chrome.tabs.sendMessage(tab.id, { action: 'ping' });
                console.log('✅ Content script está ativo');
            }
        } catch (error) {
            console.log('⚠️ Content script não está ativo, será injetado quando necessário');
        }
    }

    async loadData() {
        try {
            // Verificar contexto antes de acessar chrome API
            if (!this.isExtensionContextValid()) {
                throw new Error('Contexto da extensão inválido');
            }

            const result = await chrome.storage.local.get(['highlights', 'isHighlighting', 'settings']);
            this.highlights = result.highlights || [];
            this.isHighlighting = result.isHighlighting || false;
            this.settings = result.settings || {
                highlightColor: 'yellow',
                autoDefine: true
            };
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
            this.highlights = [];
            this.isHighlighting = false;
            this.settings = { highlightColor: 'yellow', autoDefine: true };
        }
    }

    setupEventListeners() {
        // Toggle de marcação
        document.getElementById('toggleHighlight').addEventListener('click', () => {
            this.toggleHighlighting();
        });

        // Ver marcações
        document.getElementById('viewHighlights').addEventListener('click', () => {
            this.openHighlightsView();
        });

        // Limpar tudo
        document.getElementById('clearAll').addEventListener('click', () => {
            this.clearAllHighlights();
        });

        // Botões de exportação
        document.querySelectorAll('.btn-export').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const format = e.target.closest('.btn-export').dataset.format;
                this.exportHighlights(format);
            });
        });

        // Configurações
        document.getElementById('highlightColor').addEventListener('change', (e) => {
            this.updateSetting('highlightColor', e.target.value);
        });

        document.getElementById('autoDefine').addEventListener('change', (e) => {
            this.updateSetting('autoDefine', e.target.checked);
        });
    }

    async toggleHighlighting() {
        this.isHighlighting = !this.isHighlighting;

        try {
            console.log('🎯 Alternando modo de marcação para:', this.isHighlighting);

            // Verificar contexto antes de acessar chrome API
            if (!this.isExtensionContextValid()) {
                throw new Error('Contexto da extensão inválido');
            }

            // Salvar estado
            await chrome.storage.local.set({ isHighlighting: this.isHighlighting });

            // Enviar mensagem para o content script
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab) {
                console.error('❌ Nenhuma aba ativa encontrada');
                return;
            }

            console.log('📤 Enviando mensagem para aba:', tab.id);

            const response = await chrome.tabs.sendMessage(tab.id, {
                action: 'toggleHighlighting',
                enabled: this.isHighlighting,
                settings: this.settings
            });

            console.log('📥 Resposta do content script:', response);

            this.updateUI();
        } catch (error) {
            console.error('❌ Erro ao alternar marcação:', error);

            // Se der erro, pode ser que a página não tenha o content script
            // Tentar injetar o script
            try {
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                await chrome.scripting.executeScript({
                    target: { tabId: tab.id },
                    files: ['content.js']
                });

                // Tentar novamente após injetar
                await chrome.tabs.sendMessage(tab.id, {
                    action: 'toggleHighlighting',
                    enabled: this.isHighlighting,
                    settings: this.settings
                });

                this.updateUI();
                console.log('✅ Script injetado e marcação ativada');
            } catch (injectionError) {
                console.error('❌ Erro ao injetar script:', injectionError);
                alert('Erro: Não foi possível ativar a marcação nesta página. Recarregue a página e tente novamente.');
            }
        }
    }

    async clearAllHighlights() {
        if (confirm('Tem certeza que deseja limpar todas as marcações?')) {
            try {
                // Verificar contexto antes de acessar chrome API
                if (!this.isExtensionContextValid()) {
                    throw new Error('Contexto da extensão inválido');
                }

                this.highlights = [];
                await chrome.storage.local.set({ highlights: [] });

                // Notificar content script
                try {
                    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                    await chrome.tabs.sendMessage(tab.id, { action: 'clearHighlights' });
                } catch (error) {
                    console.error('Erro ao limpar marcações:', error);
                }
            } catch (error) {
                console.error('❌ Erro ao limpar todas as marcações:', error);
                alert('Erro ao limpar marcações. Contexto da extensão pode estar inválido.');
            }

            this.updateUI();
        }
    }

    async updateSetting(key, value) {
        try {
            // Verificar contexto antes de acessar chrome API
            if (!this.isExtensionContextValid()) {
                throw new Error('Contexto da extensão inválido');
            }

            this.settings[key] = value;
            await chrome.storage.local.set({ settings: this.settings });

            // Notificar content script sobre mudança de configuração
            try {
                const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
                await chrome.tabs.sendMessage(tab.id, {
                    action: 'updateSettings',
                    settings: this.settings
                });
            } catch (error) {
                console.error('Erro ao atualizar configurações:', error);
            }
        } catch (error) {
            console.error('❌ Erro ao atualizar configuração:', error);
        }
    }

    updateUI() {
        // Atualizar estatísticas
        document.getElementById('totalHighlights').textContent = this.highlights.length;
        document.getElementById('totalWords').textContent = this.getTotalWords();

        // Atualizar botão de marcação
        const toggleBtn = document.getElementById('toggleHighlight');
        if (this.isHighlighting) {
            toggleBtn.textContent = '⏸️ Desativar Marcação';
            toggleBtn.classList.add('active');
        } else {
            toggleBtn.textContent = '✨ Ativar Marcação';
            toggleBtn.classList.remove('active');
        }

        // Atualizar configurações
        document.getElementById('highlightColor').value = this.settings.highlightColor;
        document.getElementById('autoDefine').checked = this.settings.autoDefine;
    }

    getTotalWords() {
        return this.highlights.reduce((total, highlight) => {
            return total + highlight.text.split(/\s+/).length;
        }, 0);
    }

    openHighlightsView() {
        try {
            // Verificar contexto antes de acessar chrome API
            if (!this.isExtensionContextValid()) {
                throw new Error('Contexto da extensão inválido');
            }

            chrome.tabs.create({ url: chrome.runtime.getURL('highlights.html') });
        } catch (error) {
            console.error('❌ Erro ao abrir página de highlights:', error);
            alert('Erro ao abrir página de highlights. Contexto da extensão pode estar inválido.');
        }
    }

    async exportHighlights(format) {
        if (this.highlights.length === 0) {
            alert('Não há marcações para exportar!');
            return;
        }

        try {
            let content, filename, mimeType;

            switch (format) {
                case 'json':
                    content = JSON.stringify(this.highlights, null, 2);
                    filename = 'marcacoes.json';
                    mimeType = 'application/json';
                    break;

                case 'xml':
                    content = this.generateXML();
                    filename = 'marcacoes.xml';
                    mimeType = 'application/xml';
                    break;

                case 'word':
                    content = this.generateWordDocument();
                    filename = 'marcacoes.docx';
                    mimeType = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                    break;
            }

            this.downloadFile(content, filename, mimeType);
        } catch (error) {
            console.error('Erro ao exportar:', error);
            alert('Erro ao exportar arquivo!');
        }
    }

    generateXML() {
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += '<marcacoes>\n';
        xml += `  <metadata>\n`;
        xml += `    <total>${this.highlights.length}</total>\n`;
        xml += `    <data_exportacao>${new Date().toISOString()}</data_exportacao>\n`;
        xml += `  </metadata>\n`;
        xml += '  <itens>\n';

        this.highlights.forEach((highlight, index) => {
            xml += '    <item>\n';
            xml += `      <id>${index + 1}</id>\n`;
            xml += `      <texto><![CDATA[${highlight.text}]]></texto>\n`;
            xml += `      <definicao><![CDATA[${highlight.definition || ''}]]></definicao>\n`;
            xml += `      <url><![CDATA[${highlight.url}]]></url>\n`;
            xml += `      <timestamp>${highlight.timestamp}</timestamp>\n`;
            xml += `      <cor>${highlight.color}</cor>\n`;
            xml += '    </item>\n';
        });

        xml += '  </itens>\n';
        xml += '</marcacoes>';
        return xml;
    }

    generateWordDocument() {
        // Gerar documento Word simples (RTF format)
        let rtf = '{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Times New Roman;}}';
        rtf += '\\f0\\fs24 ';
        rtf += '\\b RESUMO DE MARCAÇÕES\\b0\\par\\par';
        rtf += `Data de exportação: ${new Date().toLocaleDateString('pt-BR')}\\par`;
        rtf += `Total de marcações: ${this.highlights.length}\\par\\par`;

        this.highlights.forEach((highlight, index) => {
            rtf += `\\b ${index + 1}. ${highlight.text}\\b0\\par`;
            if (highlight.definition) {
                rtf += `Definição: ${highlight.definition}\\par`;
            }
            rtf += `URL: ${highlight.url}\\par`;
            rtf += `Data: ${new Date(highlight.timestamp).toLocaleDateString('pt-BR')}\\par\\par`;
        });

        rtf += '}';
        return rtf;
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);

        chrome.downloads.download({
            url: url,
            filename: filename
        }, () => {
            URL.revokeObjectURL(url);
        });
    }
}

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    new PopupManager();
});

// Escutar mensagens do background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateHighlights') {
        window.location.reload(); // Recarregar popup para atualizar dados
    }
});