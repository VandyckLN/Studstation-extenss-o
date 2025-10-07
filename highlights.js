class HighlightsManager {
    constructor() {
        this.highlights = [];
        this.filteredHighlights = [];
        this.selectedHighlights = new Set();
        this.currentEditId = null;
        this.init();
    }

    async init() {
        await this.loadHighlights();
        this.setupEventListeners();
        this.updateUI();
        this.hideLoading();
    }

    async loadHighlights() {
        try {
            const result = await chrome.storage.local.get(['highlights']);
            this.highlights = result.highlights || [];
            this.filteredHighlights = [...this.highlights];
        } catch (error) {
            console.error('Erro ao carregar marcações:', error);
            this.highlights = [];
            this.filteredHighlights = [];
        }
    }

    setupEventListeners() {
        // Busca
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterHighlights(e.target.value, document.getElementById('colorFilter').value);
        });

        // Filtro de cor
        document.getElementById('colorFilter').addEventListener('change', (e) => {
            this.filterHighlights(document.getElementById('searchInput').value, e.target.value);
        });

        // Seleção
        document.getElementById('selectAllBtn').addEventListener('click', () => {
            this.toggleSelectAll();
        });

        document.getElementById('deleteSelectedBtn').addEventListener('click', () => {
            this.deleteSelected();
        });

        // Exportação
        document.getElementById('exportJsonBtn').addEventListener('click', () => {
            this.exportData('json');
        });

        document.getElementById('exportWordBtn').addEventListener('click', () => {
            this.exportData('word');
        });

        document.getElementById('exportXmlBtn').addEventListener('click', () => {
            this.exportData('xml');
        });

        // Começar a marcar
        document.getElementById('startHighlightingBtn')?.addEventListener('click', () => {
            this.startHighlighting();
        });

        // Modal
        document.getElementById('saveEditBtn').addEventListener('click', () => {
            this.saveEdit();
        });

        // Fechar modal com ESC
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeEditModal();
            }
        });

        // Fechar modal clicando fora
        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.closeEditModal();
            }
        });
    }

    filterHighlights(searchTerm, colorFilter) {
        const search = searchTerm.toLowerCase().trim();

        this.filteredHighlights = this.highlights.filter(highlight => {
            const matchesSearch = !search ||
                highlight.text.toLowerCase().includes(search) ||
                (highlight.definition && highlight.definition.toLowerCase().includes(search)) ||
                highlight.url.toLowerCase().includes(search);

            const matchesColor = !colorFilter || highlight.color === colorFilter;

            return matchesSearch && matchesColor;
        });

        this.renderHighlights();
        this.updateStats();
    }

    toggleSelectAll() {
        const btn = document.getElementById('selectAllBtn');

        if (this.selectedHighlights.size === this.filteredHighlights.length && this.filteredHighlights.length > 0) {
            // Desselecionar todos
            this.selectedHighlights.clear();
            btn.innerHTML = '<span class="btn-icon">☑️</span> Selecionar Todos';
        } else {
            // Selecionar todos
            this.selectedHighlights.clear();
            this.filteredHighlights.forEach(highlight => {
                this.selectedHighlights.add(highlight.id);
            });
            btn.innerHTML = '<span class="btn-icon">❌</span> Desselecionar Todos';
        }

        this.updateSelectionUI();
    }

    async deleteSelected() {
        if (this.selectedHighlights.size === 0) return;

        const count = this.selectedHighlights.size;
        if (!confirm(`Deseja excluir ${count} marcação(ões) selecionada(s)?`)) return;

        try {
            // Remover do array
            this.highlights = this.highlights.filter(h => !this.selectedHighlights.has(h.id));

            // Salvar no storage
            await chrome.storage.local.set({ highlights: this.highlights });

            // Limpar seleção
            this.selectedHighlights.clear();

            // Atualizar filtro
            this.filterHighlights(
                document.getElementById('searchInput').value,
                document.getElementById('colorFilter').value
            );

            this.showNotification(`${count} marcação(ões) excluída(s) com sucesso!`, 'success');
        } catch (error) {
            console.error('Erro ao excluir marcações:', error);
            this.showNotification('Erro ao excluir marcações!', 'error');
        }
    }

    async editHighlight(highlightId) {
        const highlight = this.highlights.find(h => h.id === highlightId);
        if (!highlight) return;

        this.currentEditId = highlightId;

        // Preencher modal
        document.getElementById('editText').value = highlight.text;
        document.getElementById('editDefinition').value = highlight.definition || '';
        document.getElementById('editColor').value = highlight.color;

        // Mostrar modal
        document.getElementById('editModal').style.display = 'flex';
        document.getElementById('editDefinition').focus();
    }

    async saveEdit() {
        if (!this.currentEditId) return;

        const highlight = this.highlights.find(h => h.id === this.currentEditId);
        if (!highlight) return;

        try {
            // Atualizar dados
            highlight.definition = document.getElementById('editDefinition').value;
            highlight.color = document.getElementById('editColor').value;

            // Salvar no storage
            await chrome.storage.local.set({ highlights: this.highlights });

            // Fechar modal
            this.closeEditModal();

            // Atualizar UI
            this.renderHighlights();

            this.showNotification('Marcação atualizada com sucesso!', 'success');
        } catch (error) {
            console.error('Erro ao salvar marcação:', error);
            this.showNotification('Erro ao salvar marcação!', 'error');
        }
    }

    closeEditModal() {
        document.getElementById('editModal').style.display = 'none';
        this.currentEditId = null;
    }

    async deleteHighlight(highlightId) {
        try {
            this.highlights = this.highlights.filter(h => h.id !== highlightId);
            await chrome.storage.local.set({ highlights: this.highlights });

            this.filterHighlights(
                document.getElementById('searchInput').value,
                document.getElementById('colorFilter').value
            );

            this.showNotification('Marcação excluída com sucesso!', 'success');
        } catch (error) {
            console.error('Erro ao excluir marcação:', error);
            this.showNotification('Erro ao excluir marcação!', 'error');
        }
    }

    visitHighlight(url) {
        chrome.tabs.create({ url: url });
    }

    renderHighlights() {
        const container = document.getElementById('highlightsList');
        const emptyState = document.getElementById('emptyState');

        if (this.filteredHighlights.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'flex';
            return;
        }

        emptyState.style.display = 'none';

        container.innerHTML = this.filteredHighlights.map(highlight => `
            <div class="highlight-item ${this.selectedHighlights.has(highlight.id) ? 'selected' : ''}">
                <div class="highlight-header">
                    <input type="checkbox" class="highlight-checkbox" 
                           data-id="${highlight.id}" 
                           ${this.selectedHighlights.has(highlight.id) ? 'checked' : ''}>
                    <div class="highlight-text highlight-${highlight.color}">
                        "${highlight.text}"
                    </div>
                    <div class="highlight-actions">
                        <button class="action-btn edit-btn" data-id="${highlight.id}">
                            ✏️ Editar
                        </button>
                        <button class="action-btn visit-btn" data-url="${highlight.url}">
                            🔗 Visitar
                        </button>
                        <button class="action-btn delete-btn" data-id="${highlight.id}">
                            🗑️ Excluir
                        </button>
                    </div>
                </div>
                
                ${highlight.definition ? `
                    <div class="highlight-definition">
                        ${this.escapeHtml(highlight.definition)}
                    </div>
                ` : ''}
                
                <div class="highlight-meta">
                    <a href="${highlight.url}" class="highlight-url" target="_blank" title="${highlight.url}">
                        ${this.getDomain(highlight.url)}
                    </a>
                    <span class="highlight-date">
                        ${new Date(highlight.timestamp).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        })}
                    </span>
                </div>
            </div>
        `).join('');

        // Adicionar event listeners para checkboxes
        container.querySelectorAll('.highlight-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const id = e.target.dataset.id;
                if (e.target.checked) {
                    this.selectedHighlights.add(id);
                } else {
                    this.selectedHighlights.delete(id);
                }
                this.updateSelectionUI();
            });
        });

        // Adicionar event listeners para botões de ação
        container.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                this.editHighlight(id);
            });
        });

        container.querySelectorAll('.visit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const url = e.target.dataset.url;
                this.visitHighlight(url);
            });
        });

        container.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = e.target.dataset.id;
                if (confirm('Tem certeza que deseja excluir esta marcação?')) {
                    this.deleteHighlight(id);
                }
            });
        });
    }

    updateSelectionUI() {
        // Atualizar botão de seleção
        const selectBtn = document.getElementById('selectAllBtn');
        const deleteBtn = document.getElementById('deleteSelectedBtn');

        if (this.selectedHighlights.size === 0) {
            deleteBtn.disabled = true;
            deleteBtn.innerHTML = '<span class="btn-icon">🗑️</span> Excluir Selecionados';
        } else {
            deleteBtn.disabled = false;
            deleteBtn.innerHTML = `<span class="btn-icon">🗑️</span> Excluir Selecionados (${this.selectedHighlights.size})`;
        }

        // Atualizar visual dos itens
        document.querySelectorAll('.highlight-item').forEach(item => {
            const checkbox = item.querySelector('.highlight-checkbox');
            if (checkbox && this.selectedHighlights.has(checkbox.dataset.id)) {
                item.classList.add('selected');
            } else {
                item.classList.remove('selected');
            }
        });

        // Atualizar botão de selecionar todos
        if (this.selectedHighlights.size === this.filteredHighlights.length && this.filteredHighlights.length > 0) {
            selectBtn.innerHTML = '<span class="btn-icon">❌</span> Desselecionar Todos';
        } else {
            selectBtn.innerHTML = '<span class="btn-icon">☑️</span> Selecionar Todos';
        }
    }

    updateStats() {
        const totalWords = this.highlights.reduce((sum, h) => sum + h.text.split(/\s+/).length, 0);
        const uniqueDomains = new Set(this.highlights.map(h => this.getDomain(h.url))).size;
        const daySpan = this.calculateDaySpan();

        document.getElementById('totalHighlights').textContent = this.highlights.length;
        document.getElementById('totalWords').textContent = totalWords;
        document.getElementById('totalSites').textContent = uniqueDomains;
        document.getElementById('daysActive').textContent = daySpan;
    }

    calculateDaySpan() {
        if (this.highlights.length === 0) return 0;

        const timestamps = this.highlights.map(h => h.timestamp).sort();
        const firstDay = new Date(timestamps[0]).setHours(0, 0, 0, 0);
        const lastDay = new Date(timestamps[timestamps.length - 1]).setHours(0, 0, 0, 0);

        return Math.ceil((lastDay - firstDay) / (1000 * 60 * 60 * 24)) + 1;
    }

    async exportData(format) {
        if (this.highlights.length === 0) {
            this.showNotification('Não há marcações para exportar!', 'warning');
            return;
        }

        try {
            let content, filename, mimeType;

            switch (format) {
                case 'json':
                    content = JSON.stringify({
                        highlights: this.highlights,
                        exportDate: new Date().toISOString(),
                        totalHighlights: this.highlights.length,
                        totalWords: this.highlights.reduce((sum, h) => sum + h.text.split(/\s+/).length, 0)
                    }, null, 2);
                    filename = `marcacoes-${Date.now()}.json`;
                    mimeType = 'application/json';
                    break;

                case 'xml':
                    content = this.generateXML();
                    filename = `marcacoes-${Date.now()}.xml`;
                    mimeType = 'application/xml';
                    break;

                case 'word':
                    content = this.generateRTF();
                    filename = `marcacoes-${Date.now()}.rtf`;
                    mimeType = 'application/rtf';
                    break;
            }

            this.downloadFile(content, filename, mimeType);
            this.showNotification(`Arquivo ${format.toUpperCase()} exportado com sucesso!`, 'success');
        } catch (error) {
            console.error('Erro ao exportar:', error);
            this.showNotification('Erro ao exportar arquivo!', 'error');
        }
    }

    generateXML() {
        let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
        xml += '<marcacoes>\n';
        xml += `  <metadata>\n`;
        xml += `    <total>${this.highlights.length}</total>\n`;
        xml += `    <data_exportacao>${new Date().toISOString()}</data_exportacao>\n`;
        xml += `    <total_palavras>${this.highlights.reduce((sum, h) => sum + h.text.split(/\s+/).length, 0)}</total_palavras>\n`;
        xml += `  </metadata>\n`;
        xml += '  <itens>\n';

        this.highlights.forEach((highlight, index) => {
            xml += '    <item>\n';
            xml += `      <id>${index + 1}</id>\n`;
            xml += `      <texto><![CDATA[${highlight.text}]]></texto>\n`;
            xml += `      <definicao><![CDATA[${highlight.definition || ''}]]></definicao>\n`;
            xml += `      <url><![CDATA[${highlight.url}]]></url>\n`;
            xml += `      <timestamp>${highlight.timestamp}</timestamp>\n`;
            xml += `      <data>${new Date(highlight.timestamp).toISOString()}</data>\n`;
            xml += `      <cor>${highlight.color}</cor>\n`;
            xml += `      <dominio><![CDATA[${this.getDomain(highlight.url)}]]></dominio>\n`;
            xml += '    </item>\n';
        });

        xml += '  </itens>\n';
        xml += '</marcacoes>';
        return xml;
    }

    generateRTF() {
        let rtf = '{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Times New Roman;}}';
        rtf += '\\f0\\fs24 ';
        rtf += '\\b RESUMO DE MARCAÇÕES DE TEXTO\\b0\\par\\par';
        rtf += `Data de exportação: ${new Date().toLocaleDateString('pt-BR')}\\par`;
        rtf += `Total de marcações: ${this.highlights.length}\\par`;
        rtf += `Total de palavras: ${this.highlights.reduce((sum, h) => sum + h.text.split(/\s+/).length, 0)}\\par\\par`;

        this.highlights.forEach((highlight, index) => {
            rtf += `\\b ${index + 1}. ${this.escapeRTF(highlight.text)}\\b0\\par`;
            if (highlight.definition) {
                rtf += `\\i Definição: \\i0 ${this.escapeRTF(highlight.definition)}\\par`;
            }
            rtf += `\\i URL: \\i0 ${this.escapeRTF(highlight.url)}\\par`;
            rtf += `\\i Data: \\i0 ${new Date(highlight.timestamp).toLocaleDateString('pt-BR')}\\par`;
            rtf += `\\i Cor: \\i0 ${highlight.color}\\par\\par`;
        });

        rtf += '}';
        return rtf;
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async startHighlighting() {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            await chrome.tabs.sendMessage(tab.id, {
                action: 'toggleHighlighting',
                enabled: true
            });

            // Fechar esta aba e focar na aba ativa
            chrome.tabs.update(tab.id, { active: true });
            chrome.tabs.remove(await chrome.tabs.getCurrent().then(tab => tab.id));
        } catch (error) {
            console.error('Erro ao iniciar marcação:', error);
            this.showNotification('Erro ao iniciar marcação!', 'error');
        }
    }

    updateUI() {
        this.renderHighlights();
        this.updateStats();
        this.updateSelectionUI();
    }

    hideLoading() {
        document.getElementById('loadingState').style.display = 'none';
    }

    generateAIPrompt() {
        try {
            // Obter todas as marcações ou apenas as selecionadas
            const highlights = this.selectedHighlights.length > 0 ?
                this.highlights.filter(h => this.selectedHighlights.includes(h.id)) :
                this.highlights;

            if (highlights.length === 0) {
                this.showNotification('Nenhuma marcação encontrada para gerar o prompt!', 'error');
                return;
            }

            // Mostrar modal de escolha
            this.showAIOptionsModal(highlights);

        } catch (error) {
            console.error('Erro ao gerar prompt de IA:', error);
            this.showNotification('Erro ao gerar prompt de IA!', 'error');
        }
    }

    showAIOptionsModal(highlights) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay ai-options-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 550px;">
                <div class="modal-header">
                    <h3>🤖 Geração de Resumo com IA</h3>
                    <span class="close-modal">&times;</span>
                </div>
                <div class="modal-body">
                    <p><strong>📊 ${highlights.length} marcações encontradas</strong></p>
                    <p>Escolha como deseja gerar seu resumo de estudos:</p>
                    
                    <div class="ai-options">
                        <button class="btn btn-ai generate-auto-btn" style="width: 100%; margin: 15px 0; padding: 15px;">
                            ✨ Geração de Resumo com IA (Auto)
                            <small style="display: block; font-size: 12px; opacity: 0.8; margin-top: 5px;">IA cria o resumo automaticamente usando DeepSeek</small>
                        </button>
                        
                        <button class="btn btn-secondary generate-manual-btn" style="width: 100%; margin: 15px 0; padding: 15px;">
                            📝 Gerar Prompt para Resumo
                            <small style="display: block; font-size: 12px; opacity: 0.8; margin-top: 5px;">Copia prompt otimizado para usar em qualquer IA</small>
                        </button>
                    </div>
                    
                    <div class="ai-info" style="margin-top: 20px; padding: 15px; background: #e8f4fd; border-radius: 8px; border-left: 4px solid #2196F3;">
                        <p style="margin: 0; font-size: 13px; color: #1565C0;">
                            <strong>🧠 Powered by DeepSeek AI</strong><br>
                            IA open source de alta qualidade para resumos educacionais precisos e estruturados.
                        </p>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Adicionar event listeners sem usar onclick inline
        this.setupModalCloseListeners(modal);

        // Event listeners para os botões específicos
        const generateAutoBtn = modal.querySelector('.generate-auto-btn');
        if (generateAutoBtn) {
            generateAutoBtn.addEventListener('click', () => {
                this.generateAutomaticSummary();
            });
        }

        const generateManualBtn = modal.querySelector('.generate-manual-btn');
        if (generateManualBtn) {
            generateManualBtn.addEventListener('click', () => {
                this.generateManualPrompt();
            });
        }
    }

    setupModalCloseListeners(modal) {
        // Fechar ao clicar fora do modal
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        // Fechar com tecla ESC
        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                modal.remove();
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);

        // Fechar com botão X
        const closeBtn = modal.querySelector('.close-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.remove();
                document.removeEventListener('keydown', escapeHandler);
            });
        }
    } async loadSavedApiKey() {
        try {
            const result = await chrome.storage.local.get(['geminiApiKey']);
            if (result.geminiApiKey) {
                const input = document.getElementById('gemini-api-key');
                if (input) {
                    input.value = result.geminiApiKey;
                }
            }
        } catch (error) {
            console.warn('Erro ao carregar chave API:', error);
        }
    }

    setupAIProviderListeners() {
        const providerSelect = document.getElementById('ai-provider');
        const apiConfigSection = document.getElementById('api-config-section');
        const apiHelpText = document.getElementById('api-help-text');

        if (!providerSelect || !apiConfigSection || !apiHelpText) return;

        providerSelect.addEventListener('change', (e) => {
            const provider = e.target.value;

            if (provider === 'demo') {
                apiConfigSection.style.display = 'none';
            } else {
                apiConfigSection.style.display = 'block';
                this.updateAPIHelp(provider, apiHelpText);
            }
        });
    }

    updateAPIHelp(provider, helpElement) {
        const helpTexts = {
            deepseek: `
                <strong>DeepSeek API (Recomendado - Open Source)</strong><br>
                <a href="https://platform.deepseek.com/api_keys" target="_blank">🔗 Obter chave gratuita do DeepSeek</a><br>
                • Modelo: deepseek-chat<br>
                • Gratuito: 10M tokens/mês<br>
                • Open source e muito eficiente
            `,
            gemini: `
                <strong>Google Gemini API</strong><br>
                <a href="https://aistudio.google.com/app/apikey" target="_blank">🔗 Obter chave gratuita do Gemini</a><br>
                • Modelo: gemini-pro<br>
                • Gratuito: 60 requests/minuto<br>
                • Integração com Google Workspace
            `,
            openai: `
                <strong>OpenAI API</strong><br>
                <a href="https://platform.openai.com/api-keys" target="_blank">🔗 Obter chave da OpenAI</a><br>
                • Modelo: gpt-3.5-turbo<br>
                • Pago: $0.002/1K tokens<br>
                • Mais popular e versátil
            `,
            claude: `
                <strong>Anthropic Claude API</strong><br>
                <a href="https://console.anthropic.com/" target="_blank">🔗 Obter chave da Anthropic</a><br>
                • Modelo: claude-3-haiku<br>
                • Pago: $0.25/1M tokens<br>
                • Excelente para textos longos
            `
        };

        helpElement.innerHTML = helpTexts[provider] || '';
    }

    async loadSavedAIConfig() {
        try {
            const result = await chrome.storage.local.get(['aiProvider', 'aiApiKey']);

            const providerSelect = document.getElementById('ai-provider');
            const apiKeyInput = document.getElementById('api-key-input');
            const apiConfigSection = document.getElementById('api-config-section');
            const apiHelpText = document.getElementById('api-help-text');

            if (result.aiProvider && providerSelect) {
                providerSelect.value = result.aiProvider;

                if (result.aiProvider !== 'demo') {
                    apiConfigSection.style.display = 'block';
                    this.updateAPIHelp(result.aiProvider, apiHelpText);
                }
            }

            if (result.aiApiKey && apiKeyInput) {
                apiKeyInput.value = result.aiApiKey;
            }
        } catch (error) {
            console.warn('Erro ao carregar configuração de IA:', error);
        }
    }

    async saveApiKey() {
        try {
            const providerSelect = document.getElementById('ai-provider');
            const apiKeyInput = document.getElementById('api-key-input');

            const provider = providerSelect?.value || 'demo';
            const apiKey = apiKeyInput?.value?.trim() || '';

            await chrome.storage.local.set({
                aiProvider: provider,
                aiApiKey: apiKey
            });

            console.log('Configuração de IA salva:', { provider, hasKey: !!apiKey });
        } catch (error) {
            console.warn('Erro ao salvar configuração de IA:', error);
        }
    }

    async generateAutomaticSummary() {
        try {
            // Fechar modal de opções
            const modal = document.querySelector('.modal-overlay');
            if (modal) modal.remove();

            // Mostrar loading
            this.showLoadingModal('Gerando resumo com DeepSeek AI...');

            // Obter marcações
            const highlights = this.selectedHighlights.length > 0 ?
                this.highlights.filter(h => this.selectedHighlights.includes(h.id)) :
                this.highlights;

            if (!highlights || highlights.length === 0) {
                this.hideLoadingModal();
                this.showNotification('❌ Nenhuma marcação encontrada para gerar resumo.', 'error');
                return;
            }

            // Preparar dados para a IA
            const highlightData = highlights.map(h => ({
                text: h.text,
                definition: h.definition || '',
                url: h.url,
                color: h.color
            }));

            let summary;
            let provider = 'DeepSeek AI';

            try {
                // Chave API do DeepSeek (incluída diretamente)
                const API_KEY = 'sk-40dfc71a0f2f4103bbe0afc55bb36616';

                // Tentar chamar API do DeepSeek
                summary = await this.callDeepSeekAPI(highlightData, API_KEY);

            } catch (apiError) {
                console.warn('API DeepSeek falhou, usando modo demonstração:', apiError.message);

                // Fallback para modo demonstração
                provider = 'Demo AI (Modo Offline)';
                summary = this.generateDemoSummaryFromHighlights(highlightData);

                // Atualizar loading message
                this.showLoadingModal('Gerando resumo em modo demonstração...');

                // Simular delay para parecer mais realista
                await new Promise(resolve => setTimeout(resolve, 2000));
            }

            // Fechar loading
            this.hideLoadingModal();

            // Mostrar resultado
            this.showSummaryResult(summary, provider);

        } catch (error) {
            console.error('Erro ao gerar resumo automático:', error);
            this.hideLoadingModal();

            // Fallback final para modo manual se tudo falhar
            this.showNotification('⚠️ Erro na geração automática. Gerando prompt manual...', 'warning');
            setTimeout(() => {
                this.generateManualPrompt();
            }, 1000);
        }
    }

    generateManualPrompt() {
        try {
            // Fechar modal de opções
            const modal = document.querySelector('.modal-overlay');
            if (modal) modal.remove();

            // Obter marcações
            const highlights = this.selectedHighlights.length > 0 ?
                this.highlights.filter(h => this.selectedHighlights.includes(h.id)) :
                this.highlights;

            if (!highlights || highlights.length === 0) {
                this.showNotification('❌ Nenhuma marcação encontrada para gerar prompt.', 'error');
                return;
            }

            // Criar prompt otimizado
            const prompt = this.createOptimizedPrompt(highlights);

            // Copiar para clipboard
            navigator.clipboard.writeText(prompt).then(() => {
                this.showPromptResult(prompt, false);
                this.showNotification('✅ Prompt copiado para a área de transferência!', 'success');
            }).catch(error => {
                console.error('Erro ao copiar prompt:', error);
                this.showPromptResult(prompt, true);
                this.showNotification('⚠️ Erro ao copiar. Use Ctrl+C para copiar manualmente.', 'warning');
            });

        } catch (error) {
            console.error('Erro ao gerar prompt manual:', error);
            this.showNotification('❌ Erro ao gerar prompt: ' + error.message, 'error');
        }
    }

    createOptimizedPrompt(highlights) {
        const highlightsByDomain = {};
        const highlightsByColor = {};

        highlights.forEach(highlight => {
            const domain = this.getDomain(highlight.url);
            if (!highlightsByDomain[domain]) {
                highlightsByDomain[domain] = [];
            }
            highlightsByDomain[domain].push(highlight);

            if (!highlightsByColor[highlight.color]) {
                highlightsByColor[highlight.color] = [];
            }
            highlightsByColor[highlight.color].push(highlight);
        });

        let prompt = `# 🧠 PROMPT AVANÇADO PARA GERAÇÃO DE RESUMO DE ESTUDOS

## 🎯 CONTEXTO E OBJETIVO
Você é um especialista em educação, síntese de conhecimento e criação de materiais didáticos. Sua missão é analisar ${highlights.length} marcações de estudo cuidadosamente coletadas e transformá-las em um resumo estruturado, prático e educativo.

## 📋 INSTRUÇÕES DETALHADAS

### ✅ O QUE FAZER:
1. **ANÁLISE PROFUNDA:** Identifique temas principais, subtemas e conexões
2. **ESTRUTURAÇÃO LÓGICA:** Organize o conhecimento em hierarquia clara
3. **EXEMPLOS PRÁTICOS:** Para cada conceito, forneça casos reais de aplicação
4. **CONEXÕES EXPLÍCITAS:** Mostre como diferentes conceitos se relacionam
5. **DIRECIONAMENTO PRÁTICO:** Sugira próximos passos e recursos específicos
6. **FORMATAÇÃO RICA:** Use Markdown, emojis e estrutura visual

### 🎨 FORMATAÇÃO OBRIGATÓRIA:
- **Títulos claros** com emojis descritivos
- **Exemplos reais** em blocos destacados
- **Listas organizadas** para facilitar leitura
- **Blocos de código** quando aplicável
- **Linguagem didática** e acessível

## 📊 DADOS COLETADOS

### � **ESTATÍSTICAS GERAIS:**
- **Total de marcações:** ${highlights.length}
- **Domínios estudados:** ${Object.keys(highlightsByDomain).length}
- **Cores utilizadas:** ${Object.keys(highlightsByColor).length}
- **Período de estudo:** ${new Date(Math.min(...highlights.map(h => h.timestamp))).toLocaleDateString()} a ${new Date(Math.max(...highlights.map(h => h.timestamp))).toLocaleDateString()}

### 🎨 **DISTRIBUIÇÃO POR CATEGORIA (CORES):**
`;

        // Mostrar distribuição por cores
        Object.entries(highlightsByColor).forEach(([color, colorHighlights]) => {
            const colorInfo = this.getColorInfo(color);
            prompt += `- **${colorInfo.emoji} ${colorInfo.name}:** ${colorHighlights.length} marcações
  - *Significado:* ${colorInfo.meaning}
`;
        });

        prompt += `
## 📚 **CONTEÚDO DETALHADO POR FONTE:**

`;

        // Adicionar conteúdo por domínio
        Object.entries(highlightsByDomain).forEach(([domain, domainHighlights]) => {
            prompt += `### 🌐 **FONTE:** ${domain}
**Marcações coletadas:** ${domainHighlights.length}

`;
            domainHighlights.forEach((highlight, index) => {
                const colorInfo = this.getColorInfo(highlight.color);
                prompt += `**${index + 1}.** ${colorInfo.emoji} **"${highlight.text}"**
   - **Categoria:** ${colorInfo.name}
   - **Página:** ${highlight.title || 'Documento web'}`;

                if (highlight.definition && highlight.definition.trim()) {
                    prompt += `
   - **Nota/Definição:** ${highlight.definition}`;
                }

                prompt += `
   - **URL:** ${highlight.url}

`;
            });
        });

        prompt += `
---

## 🎯 **ESTRUTURA OBRIGATÓRIA DO RESUMO A SER GERADO:**

### 1. 📖 **RESUMO EXECUTIVO**
- Síntese clara dos temas estudados
- Principais áreas de conhecimento identificadas
- Contexto geral dos estudos
- **Exemplo esperado:** "Este material aborda [área], focando em [temas específicos] com aplicação em [contextos]"

### 2. 🔑 **CONCEITOS-CHAVE DETALHADOS**
Para cada conceito principal:
\`\`\`
**[Nome do Conceito]**
- **Definição:** [Explicação clara e objetiva]
- **Exemplo Real:** [Caso concreto de aplicação no mundo real]
- **Importância:** [Por que é relevante para os estudos]
- **Aplicação Prática:** [Como pode ser utilizado]
\`\`\`

### 3. 🔗 **CONEXÕES E RELAÇÕES**
- Como os conceitos se interconectam
- Progressão lógica entre temas
- **Exemplo:** "A [tecnologia A] se relaciona com [conceito B] porque..."
- Dependências e pré-requisitos

### 4. 💡 **INSIGHTS E APRENDIZADOS-CHAVE**
Para cada insight:
- **Insight identificado:** [O que foi descoberto]
- **Caso de uso real:** [Exemplo concreto de aplicação]
- **Impacto prático:** [Benefícios e resultados esperados]

### 5. 📚 **EXEMPLOS PRÁTICOS DETALHADOS**
Para temas principais:
\`\`\`
**Cenário:** [Situação real de aplicação]
**Implementação:**
1. [Passo 1 específico]
2. [Passo 2 específico]
3. [Passo 3 específico]
**Resultado:** [O que se espera alcançar]
**Desafios:** [Possíveis dificuldades]
**Soluções:** [Como contornar obstáculos]
\`\`\`

### 6. 🎯 **ROADMAP DE ESTUDOS PERSONALIZADO**
- **Próximos temas** a estudar (baseado nas marcações)
- **Recursos específicos** (livros, cursos, documentações)
- **Projetos práticos** para fixar conhecimento
- **Cronograma sugerido** de aprendizado
- **Marcos de progresso** para acompanhar evolução

### 7. 📊 **ANÁLISE POR CATEGORIA**
Baseado nas cores das marcações:
`;

        Object.entries(highlightsByColor).forEach(([color, colorHighlights]) => {
            const colorInfo = this.getColorInfo(color);
            prompt += `- **${colorInfo.emoji} ${colorInfo.name} (${colorHighlights.length} itens):**
  - [Análise específica desta categoria]
  - [Padrões identificados]
  - [Recomendações específicas]
`;
        });

        prompt += `
---

## ⚡ **CRITÉRIOS DE QUALIDADE OBRIGATÓRIOS:**
- ✅ **Cada conceito deve ter pelo menos 1 exemplo real**
- ✅ **Conexões entre temas devem ser explícitas**
- ✅ **Sugestões de estudo devem ser específicas e práticas**
- ✅ **Incluir casos de empresas, projetos ou situações reais**
- ✅ **Linguagem clara e didática**
- ✅ **Estrutura visual com Markdown**
- ✅ **Foco na aplicabilidade prática**
- ✅ **Progressão lógica do conhecimento**

## 🌟 **RESULTADO ESPERADO:**
Um resumo **acionável** e **aplicável** que serve como:
- 📖 Material de revisão eficiente
- 🗺️ Mapa de conhecimento organizado  
- 🎯 Guia prático de implementação
- 📚 Roadmap personalizado de estudos
- 💡 Fonte de insights e conexões

**IMPORTANTE:** Este resumo será usado para estudos ativos, então priorize conteúdo que o estudante possa **usar imediatamente** em projetos reais.

---
*Prompt gerado automaticamente pela Extensão de Estudos | ${new Date().toLocaleString('pt-BR')}*
*Total de marcações analisadas: ${highlights.length} | Domínios: ${Object.keys(highlightsByDomain).length}*`;

        return prompt;
    }

    getColorEmoji(color) {
        const colorMap = {
            'yellow': '🟡',
            'green': '🟢',
            'blue': '🔵',
            'pink': '🟣',
            'orange': '🟠'
        };
        return colorMap[color] || '⚪';
    }

    generateManualPromptOriginal() {
        try {
            // Obter todas as marcações ou apenas as selecionadas
            const highlights = this.selectedHighlights.length > 0 ?
                this.highlights.filter(h => this.selectedHighlights.includes(h.id)) :
                this.highlights;

            if (highlights.length === 0) {
                this.showNotification('Nenhuma marcação encontrada para gerar o prompt!', 'error');
                return;
            }

            // Agrupar por domínio/URL para melhor organização
            const highlightsByDomain = {};
            highlights.forEach(highlight => {
                const domain = this.getDomain(highlight.url);
                if (!highlightsByDomain[domain]) {
                    highlightsByDomain[domain] = [];
                }
                highlightsByDomain[domain].push(highlight);
            });

            // Gerar o prompt otimizado para IA
            let prompt = this.createAIPrompt(highlightsByDomain, highlights);

            // Copiar para área de transferência
            navigator.clipboard.writeText(prompt).then(() => {
                this.showNotification('🤖 Prompt de IA copiado para área de transferência!', 'success');
            }).catch(error => {
                console.error('Erro ao copiar prompt:', error);
                // Fallback: mostrar em modal
                this.showPromptModal(prompt);
            });

        } catch (error) {
            console.error('Erro ao gerar prompt de IA:', error);
            this.showNotification('Erro ao gerar prompt de IA!', 'error');
        }
    }

    showLoadingModal(message = 'Gerando Resumo com IA...') {
        // Remover modal existente se houver
        const existingModal = document.querySelector('.loading-modal');
        if (existingModal) {
            existingModal.remove();
        }

        const modal = document.createElement('div');
        modal.className = 'modal-overlay loading-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 400px; text-align: center;">
                <div class="modal-body">
                    <div class="loading-animation" style="margin: 20px 0;">
                        <div class="spinner" style="
                            width: 60px; 
                            height: 60px; 
                            border: 4px solid #f3f3f3; 
                            border-top: 4px solid #667eea; 
                            border-radius: 50%; 
                            animation: spin 1s linear infinite;
                            margin: 0 auto 20px;
                        "></div>
                    </div>
                    <h3>🤖 ${message}</h3>
                    <p>Analisando suas marcações e criando um resumo educacional personalizado.</p>
                    <p><small>Isso pode levar alguns segundos...</small></p>
                </div>
            </div>
        `;

        // Adicionar animação CSS
        if (!document.getElementById('spinner-animation')) {
            const style = document.createElement('style');
            style.id = 'spinner-animation';
            style.textContent = `
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }

        document.body.appendChild(modal);
    }

    hideLoadingModal() {
        const modal = document.querySelector('.loading-modal');
        if (modal) modal.remove();
    }

    async callAIAPI(prompt) {
        try {
            // Obter configuração salva
            const result = await chrome.storage.local.get(['aiProvider', 'aiApiKey']);
            const provider = result.aiProvider || 'demo';
            const apiKey = result.aiApiKey;

            if (provider === 'demo' || !apiKey) {
                // Usar serviço demo limitado
                return await this.callDemoAI(prompt);
            }

            // Chamar API específica do provedor
            switch (provider) {
                case 'deepseek':
                    return await this.callDeepSeekAPI(prompt, apiKey);
                case 'gemini':
                    return await this.callGeminiAPI(prompt, apiKey);
                case 'openai':
                    return await this.callOpenAIAPI(prompt, apiKey);
                case 'claude':
                    return await this.callClaudeAPI(prompt, apiKey);
                default:
                    throw new Error(`Provedor ${provider} não suportado`);
            }

        } catch (error) {
            console.error('Erro na chamada da API:', error);
            throw new Error(`Falha ao conectar com a IA: ${error.message}`);
        }
    }

    async callDeepSeekAPI(highlightData, apiKey) {
        // Criar prompt otimizado para o DeepSeek
        const prompt = this.createAIPromptForDeepSeek(highlightData);

        const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'deepseek-chat',
                messages: [
                    {
                        role: 'system',
                        content: `Você é um especialista em educação, síntese de conhecimento e criação de materiais didáticos. Sua missão é analisar marcações de estudo e criar resumos estruturados, educativos e práticos.

DIRETRIZES PARA CRIAÇÃO DO RESUMO:

1. **FOQUE NA APLICAÇÃO PRÁTICA:** Para cada conceito, sempre inclua exemplos reais e casos de uso concretos
2. **SEJA DIDÁTICO:** Use linguagem clara, progressive disclosure e estruture o conhecimento de forma lógica
3. **INCLUA EXEMPLOS DETALHADOS:** Não apenas mencione conceitos, mas mostre como eles funcionam na prática com cenários reais
4. **CONECTE CONHECIMENTOS:** Identifique e explique relações entre diferentes conceitos estudados
5. **FORNEÇA DIRECIONAMENTO:** Sugira próximos passos específicos e recursos para aprofundamento
6. **USE FORMATAÇÃO RICA:** Markdown, emojis e estrutura visual para facilitar o aprendizado
7. **PRIORIZE CASOS REAIS:** Sempre que possível, use exemplos de empresas, projetos ou situações do mundo real

ESTRUTURA OBRIGATÓRIA:
- Resumo executivo com contexto
- Conceitos-chave com definições e exemplos reais
- Conexões entre temas com casos práticos
- Insights aplicáveis com implementações sugeridas
- Projetos práticos para fixação
- Roadmap de estudos personalizado

Lembre-se: este resumo será usado para estudos ativos, então priorize conteúdo ACIONÁVEL e APLICÁVEL.`
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 4096,
                stream: false
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`DeepSeek API Error: ${response.status} - ${errorData}`);
        }

        const data = await response.json();

        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('Resposta inválida da API DeepSeek');
        }

        return data.choices[0].message.content;
    }

    createAIPromptForDeepSeek(highlightData) {
        const highlightsByDomain = {};
        const highlightsByColor = {};

        // Organizar dados por domínio e cor
        highlightData.forEach(highlight => {
            const domain = this.getDomain(highlight.url);
            if (!highlightsByDomain[domain]) {
                highlightsByDomain[domain] = [];
            }
            highlightsByDomain[domain].push(highlight);

            if (!highlightsByColor[highlight.color]) {
                highlightsByColor[highlight.color] = [];
            }
            highlightsByColor[highlight.color].push(highlight);
        });

        let prompt = `# 📚 ANÁLISE AVANÇADA DE MARCAÇÕES DE ESTUDO

## 📊 DADOS COLETADOS
- **Total de marcações:** ${highlightData.length}
- **Domínios estudados:** ${Object.keys(highlightsByDomain).length}
- **Cores utilizadas:** ${Object.keys(highlightsByColor).length}

## 🎨 DISTRIBUIÇÃO POR CATEGORIA (CORES)
`;

        // Mostrar distribuição por cores com significado
        Object.entries(highlightsByColor).forEach(([color, colorHighlights]) => {
            const colorInfo = this.getColorInfo(color);
            prompt += `### ${colorInfo.emoji} ${colorInfo.name} (${colorHighlights.length} marcações)
**Significado:** ${colorInfo.meaning}

`;
        });

        prompt += `## 📝 CONTEÚDO DETALHADO POR FONTE

`;

        // Adicionar conteúdo detalhado por domínio
        Object.entries(highlightsByDomain).forEach(([domain, domainHighlights]) => {
            prompt += `### 🌐 **FONTE:** ${domain}
**Marcações coletadas:** ${domainHighlights.length}

`;
            domainHighlights.forEach((highlight, index) => {
                const colorInfo = this.getColorInfo(highlight.color);
                prompt += `**${index + 1}.** ${colorInfo.emoji} **"${highlight.text}"**
   - **Categoria:** ${colorInfo.name}
   - **Contexto:** Extraído de ${highlight.title || 'página web'}`;

                if (highlight.definition && highlight.definition.trim()) {
                    prompt += `
   - **Definição/Nota:** ${highlight.definition}`;
                }

                prompt += `
   - **URL:** ${highlight.url}

`;
            });
        });

        prompt += `
## 🎯 INSTRUÇÕES ESPECÍFICAS PARA GERAÇÃO DO RESUMO

### 📋 ESTRUTURA OBRIGATÓRIA DO RESUMO:

#### 1. **📖 RESUMO EXECUTIVO** 
- Crie uma síntese clara dos temas principais estudados
- **Inclua:** Principais áreas de conhecimento identificadas
- **Exemplo:** "Este material aborda conceitos de [área], com foco em [temas específicos]"

#### 2. **🔑 CONCEITOS-CHAVE IDENTIFICADOS**
Para cada conceito principal encontrado:
- **Nome do conceito**
- **Definição clara e objetiva**
- **Exemplo prático real:** Forneça um caso concreto de aplicação
- **Importância:** Por que este conceito é relevante

**Exemplo de formato:**
\`\`\`
**Machine Learning**
- *Definição:* Técnica de IA que permite sistemas aprenderem automaticamente
- *Exemplo real:* Sistema de recomendação da Netflix que sugere filmes baseado no histórico
- *Importância:* Fundamental para automação inteligente e personalização
\`\`\`

#### 3. **🔗 CONEXÕES E RELAÇÕES ENTRE CONCEITOS**
- Identifique como os conceitos se relacionam
- **Exemplo prático:** "A programação orientada a objetos se conecta com design patterns porque..."
- Mostre a progressão lógica entre temas

#### 4. **💡 INSIGHTS E APRENDIZADOS-CHAVE**
Para cada insight importante:
- **Insight identificado**
- **Caso de uso real:** Exemplo concreto onde isso se aplica
- **Impacto prático:** Como isso pode ser utilizado

#### 5. **📚 EXEMPLOS PRÁTICOS DETALHADOS**
Para cada tema principal, forneça:
- **Cenário real de aplicação**
- **Passo a passo de implementação** (se aplicável)
- **Resultados esperados**
- **Possíveis desafios**

**Exemplo:**
\`\`\`
**Aplicação de APIs REST:**
- *Cenário:* Desenvolver app de e-commerce
- *Implementação:* 
  1. Criar endpoint para listagem de produtos
  2. Implementar autenticação JWT
  3. Adicionar sistema de carrinho
- *Resultado:* Sistema escalável e seguro
- *Desafios:* Gerenciamento de estado e cache
\`\`\`

#### 6. **🎯 SUGESTÕES DE ESTUDO E PRÓXIMOS PASSOS**
- **Temas para aprofundar** (baseado nas marcações)
- **Recursos específicos** (livros, cursos, projetos)
- **Projetos práticos sugeridos** para fixar o conhecimento
- **Sequência lógica de aprendizado**

#### 7. **📊 ANÁLISE POR CATEGORIA DE MARCAÇÃO**
Baseado nas cores das marcações:
- **Amarelo (Conceitos importantes):** [análise específica]
- **Verde (Conceitos principais):** [análise específica]  
- **Azul (Exemplos práticos):** [análise específica]
- **Rosa (Dúvidas/revisões):** [análise específica]
- **Laranja (Ações/tarefas):** [análise específica]

### 🎨 FORMATAÇÃO ESPERADA:
- Use **Markdown** para estruturação
- Inclua **emojis** para melhor visualização
- Utilize **blocos de código** para exemplos técnicos
- Mantenha **linguagem clara e educativa**
- **Foque na aplicação prática** dos conceitos

### 🔍 CRITÉRIOS DE QUALIDADE:
- Cada conceito deve ter pelo menos 1 exemplo real
- Conexões entre temas devem ser explícitas
- Sugestões de estudo devem ser específicas e práticas
- O resumo deve ser **acionável** e **aplicável**

**IMPORTANTE:** Este resumo será usado para estudos, então priorize:
- **Clareza didática**
- **Exemplos concretos**
- **Aplicabilidade prática**
- **Progressão lógica do conhecimento**`;

        return prompt;
    }

    getColorInfo(color) {
        const colorMap = {
            'yellow': {
                emoji: '🟡',
                name: 'Conceitos Importantes',
                meaning: 'Informações fundamentais e conceitos-chave que precisam ser memorizados'
            },
            'green': {
                emoji: '🟢',
                name: 'Conceitos Principais',
                meaning: 'Temas centrais e pilares do conhecimento estudado'
            },
            'blue': {
                emoji: '🔵',
                name: 'Exemplos Práticos',
                meaning: 'Casos de uso, implementações e aplicações reais dos conceitos'
            },
            'pink': {
                emoji: '🟣',
                name: 'Dúvidas e Revisões',
                meaning: 'Pontos que precisam ser revistos ou esclarecidos'
            },
            'orange': {
                emoji: '🟠',
                name: 'Ações e Tarefas',
                meaning: 'Itens práticos, exercícios e atividades a serem realizadas'
            }
        };
        return colorMap[color] || {
            emoji: '⚪',
            name: 'Outros',
            meaning: 'Marcações diversas'
        };
    }

    async callGeminiAPI(prompt, apiKey) {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{
                        text: prompt
                    }]
                }],
                generationConfig: {
                    temperature: 0.7,
                    topK: 40,
                    topP: 0.95,
                    maxOutputTokens: 4096,
                }
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Gemini API Error: ${response.status} - ${errorData}`);
        }

        const data = await response.json();

        if (!data.candidates || !data.candidates[0] || !data.candidates[0].content) {
            throw new Error('Resposta inválida da API Gemini');
        }

        return data.candidates[0].content.parts[0].text;
    }

    async callOpenAIAPI(prompt, apiKey) {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 4096
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`OpenAI API Error: ${response.status} - ${errorData}`);
        }

        const data = await response.json();

        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            throw new Error('Resposta inválida da API OpenAI');
        }

        return data.choices[0].message.content;
    }

    async callClaudeAPI(prompt, apiKey) {
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': apiKey,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 4096,
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            throw new Error(`Claude API Error: ${response.status} - ${errorData}`);
        }

        const data = await response.json();

        if (!data.content || !data.content[0] || !data.content[0].text) {
            throw new Error('Resposta inválida da API Claude');
        }

        return data.content[0].text;
    } async callDemoAI(prompt) {
        // Simular chamada de API para demonstração
        return new Promise((resolve) => {
            setTimeout(() => {
                const demoSummary = this.generateDemoSummary(prompt);
                resolve(demoSummary);
            }, 2000); // Simular delay da API
        });
    }

    generateDemoSummaryFromHighlights(highlightData) {
        // Organizar dados por domínio
        const highlightsByDomain = {};
        highlightData.forEach(highlight => {
            const domain = this.getDomain(highlight.url);
            if (!highlightsByDomain[domain]) {
                highlightsByDomain[domain] = [];
            }
            highlightsByDomain[domain].push(highlight);
        });

        const totalHighlights = highlightData.length;
        const totalDomains = Object.keys(highlightsByDomain).length;
        const totalWords = highlightData.reduce((sum, h) => sum + h.text.split(' ').length, 0);

        // Contar por cores
        const colorCounts = {};
        highlightData.forEach(h => {
            colorCounts[h.color] = (colorCounts[h.color] || 0) + 1;
        });

        let summary = `# 📚 Resumo de Estudos Gerado Automaticamente

## 🎯 Visão Geral

Este resumo foi gerado automaticamente com base nas suas ${totalHighlights} marcações de texto coletadas em ${totalDomains} site(s) diferentes, totalizando aproximadamente ${totalWords} palavras estudadas.

## 📊 Estatísticas do Estudo

### 📈 Distribuição por Cores
`;

        // Adicionar estatísticas por cor
        Object.entries(colorCounts).forEach(([color, count]) => {
            const colorName = this.getColorName(color);
            const emoji = this.getColorEmoji(color);
            summary += `- ${emoji} **${colorName}**: ${count} marcações\n`;
        });

        summary += `\n## 🌐 Conteúdo por Fonte

`;

        // Adicionar conteúdo organizado por domínio
        Object.entries(highlightsByDomain).forEach(([domain, domainHighlights]) => {
            summary += `### 📖 ${domain}\n`;
            summary += `*${domainHighlights.length} marcações encontradas*\n\n`;

            // Mostrar algumas marcações principais
            const mainHighlights = domainHighlights.slice(0, 5); // Primeiras 5
            mainHighlights.forEach((highlight, index) => {
                const emoji = this.getColorEmoji(highlight.color);
                summary += `**${index + 1}.** ${emoji} ${highlight.text}\n`;
                if (highlight.definition && highlight.definition.trim()) {
                    summary += `   💡 *Definição:* ${highlight.definition}\n`;
                }
                summary += `\n`;
            });

            if (domainHighlights.length > 5) {
                summary += `   *... e mais ${domainHighlights.length - 5} marcações*\n\n`;
            }
        });

        summary += `## 🎯 Conceitos Principais Identificados

Com base na análise das suas marcações, foram identificados os seguintes padrões de estudo:

`;

        // Identificar palavras-chave mais comuns
        const allWords = highlightData.flatMap(h =>
            h.text.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(word => word.length > 3)
        );

        const wordFreq = {};
        allWords.forEach(word => {
            wordFreq[word] = (wordFreq[word] || 0) + 1;
        });

        const topWords = Object.entries(wordFreq)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 8)
            .map(([word]) => word);

        if (topWords.length > 0) {
            summary += `### 🔑 Termos Frequentes
${topWords.map(word => `- **${word.charAt(0).toUpperCase() + word.slice(1)}**`).join('\n')}

`;
        }

        summary += `### 📝 Temas de Estudo
`;

        // Identificar temas baseados nos domínios
        const domains = Object.keys(highlightsByDomain);
        domains.forEach(domain => {
            if (domain.includes('wiki')) {
                summary += `- 📖 **Pesquisa Enciclopédica** (${domain})\n`;
            } else if (domain.includes('edu') || domain.includes('academic')) {
                summary += `- 🎓 **Conteúdo Acadêmico** (${domain})\n`;
            } else if (domain.includes('doc') || domain.includes('manual')) {
                summary += `- 📚 **Documentação Técnica** (${domain})\n`;
            } else {
                summary += `- 🌐 **Estudo Web** (${domain})\n`;
            }
        });

        summary += `
## 💡 Insights e Recomendações

### 🔍 Padrões Identificados
- **Volume de estudo**: ${totalHighlights} marcações indicam um estudo ${totalHighlights > 20 ? 'intensivo' : totalHighlights > 10 ? 'moderado' : 'inicial'}
- **Diversidade de fontes**: ${totalDomains} site(s) demonstra(m) ${totalDomains > 3 ? 'ampla' : totalDomains > 1 ? 'boa' : 'limitada'} variedade de recursos
- **Organização**: Uso de ${Object.keys(colorCounts).length} cores diferentes mostra sistema de categorização

### 📖 Sugestões para Próximos Estudos
1. **Revisar marcações** destacadas em ${Object.keys(colorCounts)[0] || 'amarelo'} (mais utilizadas)
2. **Conectar conceitos** entre diferentes fontes estudadas
3. **Expandir pesquisa** em tópicos com poucas marcações
4. **Criar flashcards** a partir das definições marcadas

## 🎓 Conclusão

Seu padrão de estudo mostra ${totalHighlights > 15 ? 'dedicação significativa' : 'bom engajamento'} com o material. Continue utilizando o sistema de cores para organizar diferentes tipos de informação e considere adicionar mais definições às suas marcações para facilitar futuras revisões.

---

*📊 Resumo gerado automaticamente pela Extensão de Estudos*  
*🤖 Modo Demonstração - Para resumos personalizados com IA, configure uma chave API*  
*📅 Gerado em: ${new Date().toLocaleString('pt-BR')}*`;

        return summary;
    }

    showSummaryResult(summary, provider = 'DeepSeek AI') {
        this.hideLoadingModal();

        const modal = document.createElement('div');
        modal.className = 'modal-overlay summary-result';

        // Escape do summary para uso seguro em HTML
        const escapedSummary = summary.replace(/`/g, '\\`').replace(/\$/g, '\\$');

        modal.innerHTML = `
            <div class="modal-content" style="max-width: 1000px; max-height: 90vh; overflow-y: auto;">
                <div class="modal-header">
                    <h3>📚 Resumo Gerado por ${provider}</h3>
                    <span class="close-modal">&times;</span>
                </div>
                <div class="modal-body">
                    <div class="ai-badge" style="
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        color: white;
                        padding: 8px 16px;
                        border-radius: 20px;
                        font-size: 12px;
                        display: inline-block;
                        margin-bottom: 15px;
                        font-weight: 500;
                    ">
                        🤖 Powered by ${provider}
                    </div>
                    
                    <div class="summary-content" style="
                        background: #f8f9fa; 
                        padding: 20px; 
                        border-radius: 8px; 
                        margin: 15px 0;
                        line-height: 1.6;
                        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                        border-left: 4px solid #667eea;
                    ">
                        ${this.formatSummaryForDisplay(summary)}
                    </div>
                    
                    <div class="summary-actions" style="margin-top: 20px; text-align: center;">
                        <button class="btn btn-primary copy-summary-btn" style="margin: 5px;">
                            📋 Copiar Resumo
                        </button>
                        <button class="btn btn-secondary download-summary-btn" style="margin: 5px;">
                            💾 Baixar como Markdown
                        </button>
                        <button class="btn btn-ai regenerate-summary-btn" style="margin: 5px;">
                            🔄 Gerar Novamente
                        </button>
                        <button class="btn btn-light close-summary-btn" style="margin: 5px;">
                            ❌ Fechar
                        </button>
                    </div>
                    
                    <div class="summary-footer" style="
                        margin-top: 20px; 
                        padding: 15px; 
                        background: #e8f4fd; 
                        border-radius: 8px; 
                        font-size: 12px; 
                        color: #1565C0;
                        text-align: center;
                    ">
                        💡 <strong>Dica:</strong> Use este resumo como base para seus estudos. Você pode editá-lo e complementá-lo conforme necessário.
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Configurar event listeners
        this.setupModalCloseListeners(modal);

        // Event listeners para botões de ação
        const copySummaryBtn = modal.querySelector('.copy-summary-btn');
        if (copySummaryBtn) {
            copySummaryBtn.addEventListener('click', () => {
                this.copySummary(summary);
            });
        }

        const downloadSummaryBtn = modal.querySelector('.download-summary-btn');
        if (downloadSummaryBtn) {
            downloadSummaryBtn.addEventListener('click', () => {
                this.downloadSummary(summary);
            });
        }

        const regenerateSummaryBtn = modal.querySelector('.regenerate-summary-btn');
        if (regenerateSummaryBtn) {
            regenerateSummaryBtn.addEventListener('click', () => {
                modal.remove();
                this.generateAutomaticSummary();
            });
        }

        const closeSummaryBtn = modal.querySelector('.close-summary-btn');
        if (closeSummaryBtn) {
            closeSummaryBtn.addEventListener('click', () => {
                modal.remove();
            });
        }
    }

    formatSummaryForDisplay(summary) {
        // Converter markdown básico para HTML
        return summary
            .replace(/^# (.*$)/gm, '<h1 style="color: #2d3748; border-bottom: 2px solid #667eea; padding-bottom: 10px;">$1</h1>')
            .replace(/^## (.*$)/gm, '<h2 style="color: #4a5568; margin-top: 25px; margin-bottom: 15px;">$1</h2>')
            .replace(/^### (.*$)/gm, '<h3 style="color: #718096; margin-top: 20px; margin-bottom: 10px;">$1</h3>')
            .replace(/^\\*\\*(.*?)\\*\\*/gm, '<strong style="color: #2d3748;">$1</strong>')
            .replace(/^\\*(.*?)$/gm, '<em>$1</em>')
            .replace(/^- (.*$)/gm, '<li style="margin: 5px 0;">$1</li>')
            .replace(/^\\d+\\. (.*$)/gm, '<li style="margin: 5px 0; list-style-type: decimal;">$1</li>')
            .replace(/\\n\\n/g, '</p><p style="margin: 15px 0;">')
            .replace(/^(?!<[h|l|p])/gm, '<p style="margin: 15px 0;">')
            .replace(/(?<!>)$/gm, '</p>');
    }

    copySummary(summary) {
        navigator.clipboard.writeText(summary).then(() => {
            this.showNotification('📋 Resumo copiado para área de transferência!', 'success');
        }).catch(error => {
            console.error('Erro ao copiar resumo:', error);
            this.showNotification('Erro ao copiar resumo!', 'error');
        });
    }

    downloadSummary(summary) {
        const filename = `resumo-estudos-${new Date().toISOString().split('T')[0]}.md`;
        const blob = new Blob([summary], { type: 'text/markdown;charset=utf-8' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        this.showNotification('💾 Resumo baixado como Markdown!', 'success');
    }

    createAIPrompt(highlightsByDomain, highlights) {
        const totalHighlights = highlights.length;
        const totalDomains = Object.keys(highlightsByDomain).length;

        let prompt = `# Instrução para Geração de Resumo de Estudos

Você é um assistente especializado em educação e criação de resumos otimizados para estudantes. Com base nas marcações de texto fornecidas abaixo, crie um resumo abrangente e didático seguindo estas diretrizes:

## Contexto dos Dados
- **Total de marcações:** ${totalHighlights}
- **Fontes diferentes:** ${totalDomains}
- **Data de coleta:** ${new Date().toLocaleDateString('pt-BR')}

## Instruções Específicas:
1. **Estruture o conteúdo de forma hierárquica** com tópicos e subtópicos
2. **Mantenha o contexto educacional** focando no aprendizado
3. **Use linguagem clara e didática** apropriada para estudantes
4. **Destaque conceitos-chave** e suas definições
5. **Crie conexões entre os diferentes tópicos** quando relevante
6. **Inclua exemplos práticos** quando possível
7. **Organize por temas ou disciplinas** se aplicável

## Marcações para Análise:

`;

        // Adicionar marcações organizadas por domínio
        Object.entries(highlightsByDomain).forEach(([domain, domainHighlights], index) => {
            prompt += `### Fonte ${index + 1}: ${domain}\n`;
            prompt += `*Total de marcações: ${domainHighlights.length}*\n\n`;

            domainHighlights.forEach((highlight, highlightIndex) => {
                prompt += `**Marcação ${highlightIndex + 1}:**\n`;
                prompt += `- **Texto:** "${highlight.text}"\n`;

                if (highlight.definition && highlight.definition.trim()) {
                    prompt += `- **Definição/Contexto:** ${highlight.definition}\n`;
                }

                prompt += `- **Categoria:** ${this.getColorName(highlight.color)}\n`;
                prompt += `- **Data:** ${new Date(highlight.timestamp).toLocaleDateString('pt-BR')}\n`;
                prompt += `- **URL:** ${highlight.url}\n\n`;
            });
        });

        prompt += `## Formato do Resumo Esperado:

**Título:** [Título descritivo do conteúdo estudado]

**1. Visão Geral**
- Introdução ao tema principal
- Contextualização dos conceitos

**2. Conceitos Fundamentais**
- Definições principais
- Termos-chave e significados

**3. Desenvolvimento do Conteúdo**
- Explicação detalhada dos tópicos
- Relações entre conceitos
- Exemplos e aplicações

**4. Pontos de Destaque**
- Informações cruciais para memorização
- Conceitos que requerem atenção especial

**5. Resumo Executivo**
- Síntese dos pontos principais
- Takeaways para revisão

**6. Sugestões de Estudo**
- Áreas que merecem aprofundamento
- Recursos adicionais recomendados

## Instruções Finais:
- Mantenha fidelidade ao conteúdo original das marcações
- Adapte a linguagem para facilitar a compreensão
- Use formatação Markdown para melhor organização
- Inclua elementos visuais como listas, destaques e separadores
- Priorize a utilidade educacional do resumo

---

*Agora, por favor, analise todas as marcações fornecidas e crie um resumo educacional completo e otimizado para estudos.*`;

        return prompt;
    }

    getColorName(color) {
        const colorNames = {
            'yellow': 'Amarelo (Destaque Geral)',
            'green': 'Verde (Importante)',
            'blue': 'Azul (Informação)',
            'pink': 'Rosa (Conceito)',
            'orange': 'Laranja (Atenção)'
        };
        return colorNames[color] || color;
    }

    showPromptResult(prompt, copyError = false) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay prompt-result';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px; max-height: 90vh;">
                <div class="modal-header">
                    <h3>📝 Prompt Otimizado para IA</h3>
                    <span class="close-modal">&times;</span>
                </div>
                <div class="modal-body">
                    ${copyError ?
                `<div class="alert" style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin-bottom: 15px;">
                            <strong>⚠️ Atenção:</strong> Não foi possível copiar automaticamente. Use Ctrl+C para copiar o prompt abaixo.
                        </div>` :
                `<div class="alert" style="background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin-bottom: 15px;">
                            <strong>✅ Sucesso:</strong> Prompt copiado para a área de transferência!
                        </div>`
            }
                    
                    <p><strong>Use este prompt em qualquer IA generativa:</strong></p>
                    <ul style="margin: 10px 0; padding-left: 20px;">
                        <li>🤖 ChatGPT (OpenAI)</li>
                        <li>🧠 Claude (Anthropic)</li>
                        <li>💎 Gemini (Google)</li>
                        <li>🔬 DeepSeek</li>
                        <li>⚡ Outros modelos de IA</li>
                    </ul>
                    
                    <div style="margin: 20px 0;">
                        <label style="display: block; margin-bottom: 8px; font-weight: bold;">
                            📄 Prompt Gerado:
                        </label>
                        <textarea 
                            id="promptTextarea"
                            readonly 
                            style="
                                width: 100%; 
                                height: 350px; 
                                margin: 10px 0; 
                                padding: 15px; 
                                border-radius: 8px; 
                                border: 1px solid #ddd; 
                                font-family: 'Courier New', monospace; 
                                font-size: 12px;
                                line-height: 1.4;
                                background: #f8f9fa;
                                resize: vertical;
                            "
                        >${prompt}</textarea>
                    </div>
                    
                    <div class="modal-actions" style="text-align: center; margin-top: 20px;">
                        <button class="btn btn-primary copy-prompt-btn" style="margin: 5px;">
                            📋 Copiar Novamente
                        </button>
                        <button class="btn btn-secondary select-prompt-btn" style="margin: 5px;">
                            🎯 Selecionar Tudo
                        </button>
                        <button class="btn btn-light close-prompt-btn" style="margin: 5px;">
                            ❌ Fechar
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Configurar event listeners
        this.setupModalCloseListeners(modal);

        // Guardar o prompt para funções auxiliares
        this.currentPrompt = prompt;

        // Event listeners para botões de ação
        const copyPromptBtn = modal.querySelector('.copy-prompt-btn');
        if (copyPromptBtn) {
            copyPromptBtn.addEventListener('click', () => {
                this.copyPromptAgain();
            });
        }

        const selectPromptBtn = modal.querySelector('.select-prompt-btn');
        if (selectPromptBtn) {
            selectPromptBtn.addEventListener('click', () => {
                this.selectAllPrompt();
            });
        }

        const closePromptBtn = modal.querySelector('.close-prompt-btn');
        if (closePromptBtn) {
            closePromptBtn.addEventListener('click', () => {
                modal.remove();
            });
        }

        // Event listener para o textarea
        const textarea = modal.querySelector('#promptTextarea');
        if (textarea) {
            textarea.addEventListener('click', () => {
                textarea.select();
            });
        }
    }

    copyPromptAgain() {
        if (this.currentPrompt) {
            navigator.clipboard.writeText(this.currentPrompt).then(() => {
                this.showNotification('✅ Prompt copiado novamente!', 'success');
            }).catch(error => {
                console.error('Erro ao copiar:', error);
                this.showNotification('❌ Erro ao copiar. Use Ctrl+C manualmente.', 'error');
            });
        }
    }

    selectAllPrompt() {
        const textarea = document.getElementById('promptTextarea');
        if (textarea) {
            textarea.select();
            textarea.setSelectionRange(0, 99999); // Para dispositivos móveis
            this.showNotification('🎯 Texto selecionado! Use Ctrl+C para copiar.', 'info');
        }
    }

    showPromptModal(prompt) {
        // Criar modal para mostrar o prompt
        const modal = document.createElement('div');
        modal.className = 'modal-overlay prompt-modal';
        modal.innerHTML = `
            <div class="modal-content" style="max-width: 900px; max-height: 80vh;">
                <div class="modal-header">
                    <h3>🤖 Prompt Gerado para IA</h3>
                    <span class="close-modal">&times;</span>
                </div>
                <div class="modal-body">
                    <p><strong>Prompt copiado para área de transferência!</strong></p>
                    <p>Você pode usar este prompt em qualquer IA generativa (ChatGPT, Claude, Gemini, etc.):</p>
                    <textarea readonly style="width: 100%; height: 400px; margin: 10px 0; padding: 15px; border-radius: 8px; border: 1px solid #ddd; font-family: monospace; font-size: 12px;">${prompt}</textarea>
                    <div class="modal-actions">
                        <button class="btn btn-primary copy-prompt-modal-btn">
                            📋 Copiar Novamente
                        </button>
                        <button class="btn btn-secondary close-prompt-modal-btn">
                            Fechar
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Configurar event listeners
        this.setupModalCloseListeners(modal);

        // Event listeners para botões
        const copyBtn = modal.querySelector('.copy-prompt-modal-btn');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText(prompt).then(() => {
                    this.showNotification('✅ Prompt copiado novamente!', 'success');
                }).catch(err => {
                    console.error('Erro ao copiar:', err);
                    this.showNotification('❌ Erro ao copiar. Use Ctrl+C manualmente.', 'error');
                });
            });
        }

        const closeBtn = modal.querySelector('.close-prompt-modal-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                modal.remove();
            });
        }
    }

    showNotification(message, type = 'info') {
        // Remover notificação existente
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.position = 'fixed';
        notification.style.top = '20px';
        notification.style.right = '20px';
        notification.style.zIndex = '10000';

        document.body.appendChild(notification);

        // Método seguro para setTimeout com verificação de contexto
        const safeTimeout = (callback, delay) => {
            const timeoutId = setTimeout(() => {
                try {
                    // Verificar se contexto ainda é válido
                    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                        callback();
                    }
                } catch (error) {
                    console.warn('⚠️ Contexto invalidado durante timeout:', error);
                }
            }, delay);
            return timeoutId;
        };

        safeTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 4000);
    }

    getDomain(url) {
        try {
            return new URL(url).hostname;
        } catch {
            return url;
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    escapeRTF(text) {
        return text.replace(/\\/g, '\\\\').replace(/\{/g, '\\{').replace(/\}/g, '\\}');
    }
}

// Funções globais para uso nos elementos HTML
window.closeEditModal = () => {
    if (window.highlightsManager) {
        window.highlightsManager.closeEditModal();
    }
};

window.editHighlight = (id) => {
    if (window.highlightsManager) {
        window.highlightsManager.editHighlight(id);
    }
};

window.deleteHighlight = (id) => {
    if (window.highlightsManager) {
        window.highlightsManager.deleteHighlight(id);
    }
};

window.visitHighlight = (url) => {
    if (window.highlightsManager) {
        window.highlightsManager.visitHighlight(url);
    }
};

window.generateAIPrompt = () => {
    if (window.highlightsManager) {
        window.highlightsManager.generateAIPrompt();
    }
};

// Inicializar quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', () => {
    window.highlightsManager = new HighlightsManager();
    console.log('✅ HighlightsManager inicializado');

    // Adicionar event listener para o botão de IA
    const aiButton = document.getElementById('generateAIPromptBtn');
    if (aiButton) {
        aiButton.addEventListener('click', () => {
            window.highlightsManager.generateAIPrompt();
        });
    }

    // Event listeners para o modal de edição
    const closeEditModalBtn = document.getElementById('closeEditModalBtn');
    if (closeEditModalBtn) {
        closeEditModalBtn.addEventListener('click', () => {
            if (window.highlightsManager && typeof window.highlightsManager.closeEditModal === 'function') {
                window.highlightsManager.closeEditModal();
            } else {
                // Fallback para fechar modal
                const modal = document.getElementById('editModal');
                if (modal) modal.style.display = 'none';
            }
        });
    }

    const cancelEditBtn = document.getElementById('cancelEditBtn');
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', () => {
            if (window.highlightsManager && typeof window.highlightsManager.closeEditModal === 'function') {
                window.highlightsManager.closeEditModal();
            } else {
                // Fallback para fechar modal
                const modal = document.getElementById('editModal');
                if (modal) modal.style.display = 'none';
            }
        });
    }

    // Fechar modal ao clicar fora
    const editModal = document.getElementById('editModal');
    if (editModal) {
        editModal.addEventListener('click', (e) => {
            if (e.target === editModal) {
                if (window.highlightsManager && typeof window.highlightsManager.closeEditModal === 'function') {
                    window.highlightsManager.closeEditModal();
                } else {
                    editModal.style.display = 'none';
                }
            }
        });
    }

    // Fechar modal com tecla ESC
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const editModal = document.getElementById('editModal');
            if (editModal && editModal.style.display !== 'none') {
                if (window.highlightsManager && typeof window.highlightsManager.closeEditModal === 'function') {
                    window.highlightsManager.closeEditModal();
                } else {
                    editModal.style.display = 'none';
                }
            }
        }
    });
});