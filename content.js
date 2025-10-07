class TextHighlighter {
    constructor() {
        this.isHighlighting = false;
        this.highlights = [];
        this.settings = {
            highlightColor: 'yellow',
            autoDefine: true,
            hideShortcutNotification: false,
            autoOpenDefinition: true
        };
        this.selectedText = '';
        this.shortcutNotificationShown = false;
        this.shortcutNotificationElement = null;
        this.init();
    }

    async init() {
        console.log('🎯 TextHighlighter iniciando...');

        // Verificar se contexto da extensão está válido
        if (!this.isExtensionContextValid()) {
            console.error('❌ Contexto da extensão inválido, aguardando...');
            this.safeTimeout(() => this.init(), 1000);
            return;
        }

        await this.loadData();
        this.setupEventListeners();
        this.restoreHighlights();
        this.injectStyles();
        this.cleanupUnsavedHighlights();

        // Verificar se todos os métodos estão disponíveis
        this.verifyMethods();

        console.log('✅ TextHighlighter inicializado:', {
            isHighlighting: this.isHighlighting,
            highlights: this.highlights.length,
            settings: this.settings
        });
    }

    // Verificar se o contexto da extensão ainda é válido
    isExtensionContextValid() {
        try {
            // Tentar acessar chrome.runtime
            if (!chrome || !chrome.runtime) {
                return false;
            }

            // Verificar se não foi invalidado
            chrome.runtime.id;
            return true;
        } catch (error) {
            console.error('❌ Contexto da extensão invalidado:', error);
            return false;
        }
    }

    verifyMethods() {
        const requiredMethods = [
            'highlightTextByContent',
            'createHighlight',
            'handleTextSelection',
            'clearAllHighlights'
        ];

        for (const method of requiredMethods) {
            if (typeof this[method] !== 'function') {
                console.error(`❌ Método ${method} não encontrado!`);
            } else {
                console.log(`✅ Método ${method} disponível`);
            }
        }
    }

    // Função utilitária para adicionar elementos ao body de forma segura
    safeAppendToBody(element, elementType = 'elemento') {
        try {
            if (!document.body) {
                console.warn(`⚠️ document.body não disponível para ${elementType}`);
                return false;
            }
            document.body.appendChild(element);
            return true;
        } catch (error) {
            console.error(`❌ Erro ao adicionar ${elementType} ao body:`, error);
            return false;
        }
    }

    async loadData() {
        try {
            const result = await chrome.storage.local.get(['highlights', 'isHighlighting', 'settings']);
            this.highlights = result.highlights || [];
            this.isHighlighting = result.isHighlighting || false;
            this.settings = result.settings || {
                highlightColor: 'yellow',
                autoDefine: true,
                hideShortcutNotification: false,
                autoOpenDefinition: true // true = popup, false = direto para highlights.html
            };
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
        }
    }

    setupEventListeners() {
        // Escutar seleção de texto com proteção contra conflitos
        document.addEventListener('mouseup', (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    return;
                }

                if (this.isHighlighting) {
                    this.handleTextSelection(e);
                }
            } catch (error) {
                console.error('❌ Erro no evento mouseup:', error);
            }
        }, { passive: true });

        // Escutar teclas de atalho com proteção
        document.addEventListener('keydown', (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    return;
                }

                // Atalho para marcar texto (Ctrl+H)
                if (e.ctrlKey && e.key === 'h' && this.isHighlighting) {
                    e.preventDefault();
                    this.handleTextSelection(e);
                }
            } catch (error) {
                console.error('❌ Erro no evento keydown:', error);
            }
        });

        // Escutar cliques em marcações existentes
        document.addEventListener('click', (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    return;
                }

                if (e.target && e.target.classList && e.target.classList.contains('text-highlight')) {
                    this.showHighlightMenu(e.target, e);
                }
            } catch (error) {
                console.error('❌ Erro no evento click:', error);
            }
        });

        // Escutar mensagens do popup com tratamento de erro
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    console.error('❌ Contexto invalidado, ignorando mensagem');
                    sendResponse({ success: false, error: 'Extension context invalidated' });
                    return false;
                }

                this.handleMessage(message, sendResponse);
                return true; // Manter conexão aberta para resposta assíncrona
            } catch (error) {
                console.error('❌ Erro ao processar mensagem:', error);
                sendResponse({ success: false, error: error.message });
                return false;
            }
        });
    }

    handleMessage(message, sendResponse) {
        console.log('📨 Mensagem recebida no content script:', message, {
            url: window.location.href,
            ready: this.ready || false,
            hasBody: !!document.body
        });

        // Verificar se o highlighter está totalmente inicializado
        if (!this.ready && message.action !== 'ping') {
            console.log('⚠️ TextHighlighter ainda não está pronto, aguardando...');

            // Tentar novamente após um pequeno delay
            this.safeTimeout(() => {
                if (this.ready) {
                    this.handleMessage(message, sendResponse);
                } else {
                    console.error('❌ TextHighlighter não conseguiu inicializar');
                    sendResponse({ success: false, error: 'TextHighlighter not ready' });
                }
            }, 1000);
            return;
        }

        try {
            switch (message.action) {
                case 'ping':
                    sendResponse({
                        success: true,
                        status: 'active',
                        url: window.location.href,
                        ready: this.ready || false
                    });
                    return;

                case 'toggleHighlighting':
                    this.isHighlighting = message.enabled;
                    this.settings = message.settings || this.settings;
                    this.updateCursor();
                    console.log('🎯 Modo de marcação alterado:', this.isHighlighting);
                    this.showMessage(
                        this.isHighlighting ? 'Modo de marcação ATIVADO - Selecione texto para marcar' : 'Modo de marcação DESATIVADO',
                        this.isHighlighting ? 'success' : 'info'
                    );
                    break;

                case 'clearHighlights':
                    this.clearAllHighlights();
                    break;

                case 'updateSettings':
                    this.settings = message.settings;
                    console.log('⚙️ Configurações atualizadas:', this.settings);
                    break;

                case 'highlightFromContext':
                    if (message.text) {
                        console.log('🎯 Destacando texto do menu de contexto:', message.text);
                        if (typeof this.highlightTextByContent === 'function') {
                            this.highlightTextByContent(message.text);
                        } else {
                            console.error('❌ highlightTextByContent não é uma função!', {
                                type: typeof this.highlightTextByContent,
                                methods: Object.getOwnPropertyNames(this.constructor.prototype)
                            });
                            // Tentar re-inicializar se necessário
                            this.init().then(() => {
                                if (typeof this.highlightTextByContent === 'function') {
                                    this.highlightTextByContent(message.text);
                                }
                            });
                        }
                    }
                    break;
            }
            sendResponse({ success: true });

        } catch (error) {
            console.error('❌ Erro ao processar mensagem:', error);
            sendResponse({ success: false, error: error.message });
        }
    }

    async handleTextSelection(e) {
        console.log('🖱️ Seleção de texto detectada');

        const selection = window.getSelection();
        const selectedText = selection.toString().trim();

        console.log('📝 Texto selecionado:', selectedText);
        console.log('🎯 Modo de marcação ativo:', this.isHighlighting);

        if (selectedText.length === 0) {
            console.log('❌ Nenhum texto selecionado');
            return;
        }

        if (!this.isHighlighting) {
            console.log('❌ Modo de marcação não está ativo');
            return;
        }

        this.selectedText = selectedText;
        const range = selection.getRangeAt(0);

        // Verificar se a seleção contém apenas texto já marcado (para remover)
        const existingHighlights = this.getHighlightsInSelection(range);

        if (existingHighlights.length > 0) {
            // Se seleção é exatamente um highlight existente, remover
            if (this.isExactHighlightSelection(range, existingHighlights)) {
                console.log('🗑️ Seleção exata de highlight - removendo');
                this.showMessage('Removendo marcação...', 'warning');
                this.removeExistingHighlight(existingHighlights[0]);
                selection.removeAllRanges();
                return;
            }

            // Se seleção contém highlights mas é maior, criar nova marcação
            if (this.isExpandedSelection(range, existingHighlights)) {
                console.log('🔄 Seleção expandida detectada - criando nova marcação');
                await this.createExpandedHighlight(range, selectedText, existingHighlights);
                selection.removeAllRanges();
                return;
            }
        }

        // Verificar se o texto já está marcado (lógica original)
        if (this.isTextAlreadyHighlighted(range)) {
            this.showMessage('Este texto já está marcado!', 'warning');
            return;
        }

        // Destacar automaticamente com cor
        console.log('🎨 Destacando automaticamente...');
        await this.createHighlightWithConfirmation(range, selectedText);

        // Limpar seleção
        selection.removeAllRanges();
    }

    isTextAlreadyHighlighted(range) {
        const parent = range.commonAncestorContainer;
        const walker = document.createTreeWalker(
            parent,
            NodeFilter.SHOW_ELEMENT,
            null,
            false
        );

        let node;
        while (node = walker.nextNode()) {
            if (node.classList && node.classList.contains('text-highlight')) {
                if (range.intersectsNode(node)) {
                    return true;
                }
            }
        }
        return false;
    }

    getHighlightsInSelection(range) {
        const highlights = [];
        const walker = document.createTreeWalker(
            range.commonAncestorContainer,
            NodeFilter.SHOW_ELEMENT,
            {
                acceptNode: function (node) {
                    if (node.classList && node.classList.contains('text-highlight')) {
                        // Verificar se o highlight intersecta com a seleção
                        if (range.intersectsNode(node)) {
                            return NodeFilter.FILTER_ACCEPT;
                        }
                    }
                    return NodeFilter.FILTER_SKIP;
                }
            },
            false
        );

        let node;
        while (node = walker.nextNode()) {
            highlights.push(node);
        }

        return highlights;
    }

    isExactHighlightSelection(range, highlights) {
        if (highlights.length !== 1) return false;

        const highlight = highlights[0];
        const selectedText = range.toString().trim();
        const highlightText = highlight.textContent.trim();

        // Verificar se a seleção é exatamente o mesmo que o highlight
        if (selectedText !== highlightText || selectedText.length === 0) {
            return false;
        }

        // Verificar se a seleção começa e termina exatamente nos limites do highlight
        const startContainer = range.startContainer;
        const endContainer = range.endContainer;

        // Se os containers são o próprio highlight ou estão dentro dele
        const isStartInHighlight = highlight.contains(startContainer) || startContainer === highlight;
        const isEndInHighlight = highlight.contains(endContainer) || endContainer === highlight;

        return isStartInHighlight && isEndInHighlight;
    }

    isExpandedSelection(range, highlights) {
        // Se a seleção é maior que qualquer highlight individual, é expandida
        const selectedText = range.toString().trim();
        return highlights.some(highlight =>
            selectedText.length > highlight.textContent.trim().length
        );
    }

    removeExistingHighlight(highlightElement) {
        // Verificar se o elemento é válido
        if (!highlightElement) {
            console.warn('⚠️ Tentativa de remover highlight nulo');
            return;
        }

        console.log('🗑️ Removendo marcação existente:', highlightElement.textContent);

        // Adicionar animação de remoção
        try {
            highlightElement.style.transition = 'all 0.3s ease';
            highlightElement.style.backgroundColor = 'rgba(255, 0, 0, 0.3)';
            highlightElement.style.transform = 'scale(0.95)';
        } catch (error) {
            console.warn('⚠️ Erro ao aplicar estilos de remoção:', error);
        }

        this.safeTimeout(() => {
            // Remover da lista de highlights salvos se existir
            const highlightId = highlightElement.getAttribute('data-highlight-id');
            if (highlightId) {
                this.highlights = this.highlights.filter(h => h.id !== highlightId);
                this.saveHighlights();
            }

            // Remover elemento do DOM
            this.removeHighlight(highlightElement);
            this.showMessage('Marcação removida!', 'success');
        }, 300);
    }

    async createExpandedHighlight(range, selectedText, existingHighlights) {
        console.log('🔄 Criando nova marcação expandida...');

        // Mostrar feedback de que está processando
        this.showMessage('Expandindo marcação...', 'info');

        // Remover highlights existentes na área selecionada primeiro
        for (const highlight of existingHighlights) {
            if (!highlight) continue; // Pular elementos nulos

            const highlightId = highlight.getAttribute('data-highlight-id');
            if (highlightId) {
                this.highlights = this.highlights.filter(h => h.id !== highlightId);
            }

            // Adicionar animação de remoção com verificação de segurança
            try {
                highlight.style.transition = 'all 0.2s ease';
                highlight.style.opacity = '0.3';
            } catch (error) {
                console.warn('⚠️ Erro ao aplicar animação de remoção:', error);
            }
        }

        // Aguardar um pouco para mostrar a animação
        await new Promise(resolve => this.safeTimeout(resolve, 200));

        // Remover elementos do DOM
        existingHighlights.forEach(highlight => {
            const parent = highlight.parentNode;
            if (parent) {
                parent.replaceChild(document.createTextNode(highlight.textContent), highlight);
                parent.normalize();
            }
        });

        // Salvar mudanças na remoção
        await this.saveHighlights();

        // Criar nova marcação com todo o texto selecionado
        await this.createHighlightWithConfirmation(range, selectedText);

        this.showMessage('Marcação expandida criada!', 'success');
    }

    async createHighlightWithConfirmation(range, text) {
        try {
            console.log('🎨 Destacando automaticamente:', text);

            // Criar elemento de marcação permanente
            const highlightSpan = document.createElement('span');
            highlightSpan.className = `text-highlight highlight-${this.settings.highlightColor}`;
            const highlightId = Date.now().toString();
            highlightSpan.setAttribute('data-highlight-id', highlightId);
            highlightSpan.title = 'Texto destacado - Clique para editar';

            // Envolver o texto selecionado
            try {
                range.surroundContents(highlightSpan);
                console.log('✅ Texto destacado automaticamente');
            } catch (surroundError) {
                console.log('⚠️ Erro ao envolver conteúdo, tentando método alternativo...');
                const extractedContent = range.extractContents();
                highlightSpan.appendChild(extractedContent);
                range.insertNode(highlightSpan);
                console.log('✅ Texto destacado usando método alternativo');
            }

            // Criar objeto de marcação
            const highlight = {
                id: highlightId,
                text: text,
                definition: '',
                explanation: '',
                url: window.location.href,
                timestamp: Date.now(),
                color: this.settings.highlightColor,
                position: this.getElementPosition(highlightSpan)
            };

            // Mostrar popup de confirmação
            this.safeTimeout(() => {
                this.showConfirmationPopup(highlightSpan, highlight);
            }, 300);

        } catch (error) {
            console.error('❌ Erro ao destacar texto:', error);
            this.showMessage('Erro ao destacar texto!', 'error');
        }
    }

    async createTemporaryHighlight(range, text) {
        try {
            console.log('🎨 Criando destaque temporário para:', text);

            // Criar elemento temporário de marcação
            const highlightSpan = document.createElement('span');
            highlightSpan.className = `text-highlight highlight-${this.settings.highlightColor} temporary`;
            highlightSpan.setAttribute('data-temp-text', text);
            highlightSpan.title = 'Pressione Ctrl+C para confirmar e adicionar descrição';

            // Aplicar estilos inline como fallback se necessário
            this.applyHighlightStyles(highlightSpan, this.settings.highlightColor, true);

            // Envolver o texto selecionado
            try {
                range.surroundContents(highlightSpan);
                console.log('✅ Destaque temporário criado');
            } catch (surroundError) {
                console.log('⚠️ Erro ao envolver conteúdo, tentando método alternativo...');
                const extractedContent = range.extractContents();
                highlightSpan.appendChild(extractedContent);
                range.insertNode(highlightSpan);
                console.log('✅ Destaque temporário criado usando método alternativo');
            }

            // Mostrar notificação sobre o atalho
            this.showMessage(`Texto destacado! Pressione Ctrl+C para confirmar`, 'info');

            // Mostrar notificação do atalho se for a primeira vez
            if (!this.shortcutNotificationShown) {
                this.safeTimeout(() => {
                    this.showShortcutNotification();
                }, 1500);
            }

            // Auto-remover destaque temporário após 30 segundos se não confirmado
            this.safeTimeout(() => {
                if (highlightSpan.classList.contains('temporary')) {
                    this.removeTemporaryHighlight(highlightSpan);
                }
            }, 30000);

        } catch (error) {
            console.error('❌ Erro ao criar destaque temporário:', error);
            this.showMessage('Erro ao destacar texto!', 'error');
        }
    }

    async handleCtrlC(tempHighlightElement) {
        try {
            const text = tempHighlightElement.getAttribute('data-temp-text');
            console.log('⚡ Ctrl+C detectado para texto:', text);

            // Remover classe temporária
            tempHighlightElement.classList.remove('temporary');

            // Gerar ID permanente
            const highlightId = Date.now().toString();
            tempHighlightElement.setAttribute('data-highlight-id', highlightId);
            tempHighlightElement.removeAttribute('data-temp-text');
            tempHighlightElement.title = 'Clique para ver/editar definição';

            // Criar objeto de marcação
            const highlight = {
                id: highlightId,
                text: text,
                definition: this.settings.autoDefine ? await this.getDefinition(text) : '',
                explanation: '',
                url: window.location.href,
                timestamp: Date.now(),
                color: this.settings.highlightColor,
                position: this.getElementPosition(tempHighlightElement)
            };

            // Salvar marcação
            this.highlights.push(highlight);
            await this.saveHighlights();

            console.log('✅ Marcação confirmada! Total:', this.highlights.length);

            // Decidir próxima ação com base na configuração
            if (this.settings.autoOpenDefinition !== false) {
                // Mostrar popup para adicionar descrição
                this.safeTimeout(() => {
                    this.showDefinitionPopup(tempHighlightElement, highlight);
                }, 300);
            } else {
                // Apenas confirmar salvamento
                this.showMessage('Marcação salva! Acesse a página de highlights para mais opções.', 'success');
            }

        } catch (error) {
            console.error('❌ Erro ao processar Ctrl+C:', error);
            this.showMessage('Erro ao confirmar marcação!', 'error');
        }
    }

    removeTemporaryHighlight(highlightElement) {
        if (highlightElement && highlightElement.parentNode) {
            const parent = highlightElement.parentNode;
            parent.replaceChild(document.createTextNode(highlightElement.textContent), highlightElement);
            parent.normalize();
            console.log('🗑️ Destaque temporário removido');
        }
    }

    async createHighlight(range, text) {
        try {
            console.log('🎨 Criando elemento de marcação para:', text);

            // Criar elemento de marcação
            const highlightSpan = document.createElement('span');
            highlightSpan.className = `text-highlight highlight-${this.settings.highlightColor}`;
            highlightSpan.setAttribute('data-highlight-id', Date.now().toString());
            highlightSpan.title = 'Clique para ver/editar definição';

            // Aplicar estilos inline como fallback se necessário
            this.applyHighlightStyles(highlightSpan, this.settings.highlightColor);

            console.log('📍 Elemento criado:', highlightSpan);

            // Envolver o texto selecionado com proteção
            try {
                range.surroundContents(highlightSpan);
                console.log('✅ Texto envolvido no elemento');
            } catch (surroundError) {
                console.log('⚠️ Erro ao envolver conteúdo, tentando método alternativo...');

                // Método alternativo: extrair conteúdo e substituir
                const extractedContent = range.extractContents();
                highlightSpan.appendChild(extractedContent);
                range.insertNode(highlightSpan);
                console.log('✅ Texto envolvido usando método alternativo');
            }

            // Verificar se o destaque está visível após criação
            this.safeTimeout(() => {
                this.verifyHighlightVisibility(highlightSpan);
            }, 50);

            // Criar objeto de marcação
            const highlight = {
                id: highlightSpan.getAttribute('data-highlight-id'),
                text: text,
                definition: this.settings.autoDefine ? await this.getDefinition(text) : '',
                explanation: '', // Campo para explicação pessoal
                url: window.location.href,
                timestamp: Date.now(),
                color: this.settings.highlightColor,
                position: this.getElementPosition(highlightSpan)
            };

            console.log('💾 Objeto de marcação criado:', highlight);

            // Salvar marcação
            this.highlights.push(highlight);
            await this.saveHighlights();

            console.log('✅ Marcação salva! Total de marcações:', this.highlights.length);

            // Mostrar notificação
            this.showMessage(`Texto marcado: "${text.substring(0, 50)}${text.length > 50 ? '...' : ''}"`, 'success');

            // Mostrar notificação do atalho Ctrl+C (apenas na primeira marcação)
            if (!this.shortcutNotificationShown) {
                this.safeTimeout(() => {
                    this.showShortcutNotification();
                }, 1500);
            }

            // Se definição automática estiver ativa, mostrar
            if (this.settings.autoDefine && highlight.definition) {
                this.safeTimeout(() => {
                    this.showDefinitionPopup(highlightSpan, highlight);
                }, 500);
            }

        } catch (error) {
            console.error('❌ Erro ao criar marcação:', error);
            this.showMessage('Erro ao criar marcação! Verifique o console para detalhes.', 'error');
        }
    }

    async getDefinition(text) {
        // Se for uma palavra única, tentar buscar definição
        const words = text.trim().split(/\s+/);

        if (words.length === 1) {
            try {
                // Usar API de dicionário simples (exemplo)
                // Em produção, você poderia usar uma API real como DictionaryAPI
                return await this.fetchDefinition(text);
            } catch (error) {
                console.error('Erro ao buscar definição:', error);
                return `Definição para "${text}" (adicione aqui uma breve explicação)`;
            }
        } else {
            // Para frases, retornar o texto completo como descrição
            return `Texto selecionado: "${text}"`;
        }
    }

    async fetchDefinition(word) {
        // Simulação de busca de definição
        // Em um projeto real, você integraria com APIs como:
        // - Free Dictionary API
        // - Oxford Dictionary API
        // - Webster API

        const definitions = {
            'javascript': 'Linguagem de programação interpretada estruturada, de script em alto nível com tipagem dinâmica fraca e multiparadigma.',
            'html': 'HyperText Markup Language - linguagem de marcação utilizada na construção de páginas web.',
            'css': 'Cascading Style Sheets - mecanismo para adicionar estilo a um documento web.',
            'api': 'Application Programming Interface - conjunto de rotinas e padrões estabelecidos por um software.',
            'dom': 'Document Object Model - interface que permite aos programas e scripts acessarem e atualizarem dinamicamente o conteúdo.'
        };

        return definitions[word.toLowerCase()] || `Definição para "${word}" (adicione aqui uma breve explicação)`;
    }

    getElementPosition(element) {
        const rect = element.getBoundingClientRect();
        return {
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height
        };
    }

    async saveHighlights() {
        try {
            await chrome.storage.local.set({ highlights: this.highlights });

            // Notificar background script
            chrome.runtime.sendMessage({
                action: 'highlightsUpdated',
                count: this.highlights.length
            });
        } catch (error) {
            console.error('Erro ao salvar marcações:', error);
        }
    }

    showHighlightMenu(element, event) {
        event.preventDefault();

        const highlightId = element.getAttribute('data-highlight-id');
        const highlight = this.highlights.find(h => h.id === highlightId);

        if (highlight) {
            this.showDefinitionPopup(element, highlight);
        }
    }

    showConfirmationPopup(highlightElement, highlight) {
        // Verificar se os parâmetros são válidos
        if (!highlightElement || !highlight) {
            console.warn('⚠️ Parâmetros inválidos para showConfirmationPopup');
            return;
        }

        // Remover popup existente
        const existingPopup = document.querySelector('.confirmation-popup');
        if (existingPopup) {
            existingPopup.remove();
        }

        // Criar popup de confirmação
        const popup = document.createElement('div');
        popup.className = 'confirmation-popup';
        popup.innerHTML = `
            <div class="popup-header">
                <h3>📝 Texto Destacado</h3>
                <button class="close-btn" type="button">×</button>
            </div>
            <div class="popup-content">
                <div class="highlighted-text">
                    <strong>"${this.escapeHtml(highlight.text)}"</strong>
                </div>
                <div class="confirmation-message">
                    <p>Deseja adicionar uma descrição para este texto destacado?</p>
                </div>
                <div class="popup-actions">
                    <button class="confirm-yes-btn" type="button">✅ Sim, adicionar descrição</button>
                    <button class="confirm-no-btn" type="button">📋 Não, salvar direto</button>
                    <button class="confirm-cancel-btn" type="button">❌ Cancelar</button>
                </div>
            </div>
        `;

        // Posicionar popup
        try {
            const rect = highlightElement.getBoundingClientRect();
            popup.style.position = 'absolute';
            popup.style.left = `${rect.left + window.scrollX}px`;
            popup.style.top = `${rect.bottom + window.scrollY + 5}px`;
            popup.style.zIndex = '10000';
        } catch (error) {
            console.warn('⚠️ Erro ao posicionar popup de confirmação:', error);
            // Posicionar no centro da tela como fallback
            popup.style.position = 'fixed';
            popup.style.left = '50%';
            popup.style.top = '50%';
            popup.style.transform = 'translate(-50%, -50%)';
            popup.style.zIndex = '10000';
        }

        // Adicionar popup de forma segura
        if (!this.safeAppendToBody(popup, 'popup de confirmação')) {
            return;
        }

        // Adicionar event listeners
        const closeBtn = popup.querySelector('.close-btn');
        const yesBtn = popup.querySelector('.confirm-yes-btn');
        const noBtn = popup.querySelector('.confirm-no-btn');
        const cancelBtn = popup.querySelector('.confirm-cancel-btn');

        // Event listener para fechar
        const closePopup = () => {
            popup.remove();
        };

        // Event listener para cancelar (manter destaque mas remover popup)
        const cancelHighlight = () => {
            this.keepHighlightWithoutSaving(highlightElement);
            closePopup();
        };

        // Event listener para SIM (abrir popup de descrição)
        const openDescriptionPopup = () => {
            closePopup();
            // Salvar antes de abrir popup de descrição
            this.saveHighlightAndOpenDescription(highlight, highlightElement);
        };

        // Event listener para NÃO (salvar direto)
        const saveDirectly = () => {
            closePopup();
            this.saveHighlightDirectly(highlight);
        };

        closeBtn.addEventListener('click', cancelHighlight);
        cancelBtn.addEventListener('click', cancelHighlight);
        yesBtn.addEventListener('click', openDescriptionPopup);
        noBtn.addEventListener('click', saveDirectly);

        // Fechar com ESC
        const handleKeyDown = (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    return;
                }

                if (e.key === 'Escape') {
                    cancelHighlight();
                    document.removeEventListener('keydown', handleKeyDown);
                }
            } catch (error) {
                console.error('❌ Erro no evento keydown:', error);
            }
        };
        document.addEventListener('keydown', handleKeyDown);
    }

    async saveHighlightAndOpenDescription(highlight, highlightElement) {
        try {
            // Salvar marcação
            this.highlights.push(highlight);
            await this.saveHighlights();

            console.log('✅ Marcação salva! Abrindo popup de descrição...');

            // Abrir popup de descrição
            this.safeTimeout(() => {
                this.showDefinitionPopup(highlightElement, highlight);
            }, 200);

        } catch (error) {
            console.error('❌ Erro ao salvar marcação:', error);
            this.showMessage('Erro ao salvar marcação!', 'error');
        }
    }

    async saveHighlightDirectly(highlight) {
        try {
            // Salvar marcação
            this.highlights.push(highlight);
            await this.saveHighlights();

            console.log('✅ Marcação salva diretamente!');
            this.showMessage('Texto destacado e salvo com sucesso!', 'success');

            // Opcionalmente, abrir página de highlights
            // chrome.tabs.create({ url: chrome.runtime.getURL('highlights.html') });

        } catch (error) {
            console.error('❌ Erro ao salvar marcação:', error);
            this.showMessage('Erro ao salvar marcação!', 'error');
        }
    }

    removeHighlight(highlightElement) {
        if (highlightElement && highlightElement.parentNode) {
            const parent = highlightElement.parentNode;
            parent.replaceChild(document.createTextNode(highlightElement.textContent), highlightElement);
            parent.normalize();
            console.log('🗑️ Destaque removido');
        }
    }

    keepHighlightWithoutSaving(highlightElement) {
        if (highlightElement && highlightElement.classList.contains('temporary')) {
            // Remove a classe 'temporary' e adiciona 'unsaved'
            highlightElement.classList.remove('temporary');
            highlightElement.classList.add('unsaved');

            // Atualizar o título para indicar que não foi salvo
            highlightElement.title = 'Texto destacado (não salvo) - Clique para salvar';

            // Adicionar evento de clique para permitir salvar depois
            const clickHandler = (e) => {
                e.preventDefault();
                e.stopPropagation();
                this.showSavePrompt(highlightElement);
            };

            highlightElement.addEventListener('click', clickHandler, { once: true });

            console.log('✅ Destaque mantido sem salvar');
            this.showMessage('Destaque mantido! Clique nele para salvar depois.', 'info');
        }
    }

    showSavePrompt(highlightElement) {
        // Remover classe unsaved quando usuário decide salvar
        highlightElement.classList.remove('unsaved');

        // Criar highlight object do elemento não salvo
        const text = highlightElement.textContent.trim();
        const highlight = {
            id: Date.now().toString(),
            text: text,
            definition: '',
            url: window.location.href,
            timestamp: Date.now(),
            color: this.settings.highlightColor,
            position: this.getElementPosition(highlightElement)
        };

        // Mostrar popup de confirmação para salvar
        this.showConfirmationPopup(highlightElement, highlight);
    }

    getElementPosition(element) {
        const rect = element.getBoundingClientRect();
        return {
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: rect.width,
            height: rect.height
        };
    }

    cleanupUnsavedHighlights() {
        // Remove destaques não salvos que podem ter restado de sessões anteriores
        const unsavedHighlights = document.querySelectorAll('.text-highlight.unsaved');
        unsavedHighlights.forEach(element => {
            this.removeHighlight(element);
        });

        if (unsavedHighlights.length > 0) {
            console.log(`🧹 Removidos ${unsavedHighlights.length} destaques não salvos da sessão anterior`);
        }
    }

    showDefinitionPopup(element, highlight) {
        // Verificar se os parâmetros são válidos
        if (!element || !highlight) {
            console.warn('⚠️ Parâmetros inválidos para showDefinitionPopup');
            return;
        }

        // Remover popup existente
        const existingPopup = document.querySelector('.highlight-popup');
        if (existingPopup) {
            existingPopup.remove();
        }

        // Criar popup
        const popup = document.createElement('div');
        popup.className = 'highlight-popup';
        popup.innerHTML = `
            <div class="popup-header">
                <h3>📝 Editar Marcação</h3>
                <button class="close-btn" type="button">×</button>
            </div>
            <div class="popup-content">
                <div class="highlighted-text">
                    <strong>"${this.escapeHtml(highlight.text)}"</strong>
                </div>
                <div class="definition-container">
                    <label for="definition-input">💡 Definição/Conceito:</label>
                    <textarea id="definition-input" rows="3" placeholder="Ex: Machine Learning é uma área da IA que permite aos computadores aprenderem...">${this.escapeHtml(highlight.definition || '')}</textarea>
                </div>
                <div class="explanation-container">
                    <label for="explanation-input">📝 Explicação Breve:</label>
                    <textarea id="explanation-input" rows="2" placeholder="Resumo pessoal ou contexto adicional...">${this.escapeHtml(highlight.explanation || '')}</textarea>
                </div>
                <div class="popup-actions">
                    <button class="save-btn" type="button">💾 Salvar</button>
                    <button class="delete-btn" type="button">🗑️ Excluir</button>
                    <button class="close-action-btn" type="button">❌ Fechar</button>
                </div>
            </div>
        `;

        // Posicionar popup
        try {
            const rect = element.getBoundingClientRect();
            popup.style.position = 'absolute';
            popup.style.left = `${rect.left + window.scrollX}px`;
            popup.style.top = `${rect.bottom + window.scrollY + 5}px`;
            popup.style.zIndex = '10000';
        } catch (error) {
            console.warn('⚠️ Erro ao posicionar popup de definição:', error);
            // Posicionar no centro da tela como fallback
            popup.style.position = 'fixed';
            popup.style.left = '50%';
            popup.style.top = '50%';
            popup.style.transform = 'translate(-50%, -50%)';
            popup.style.zIndex = '10000';
        }

        // Adicionar popup de forma segura
        if (!this.safeAppendToBody(popup, 'popup de definição')) {
            return;
        }

        // Adicionar event listeners
        const closeBtn = popup.querySelector('.close-btn');
        const saveBtn = popup.querySelector('.save-btn');
        const deleteBtn = popup.querySelector('.delete-btn');
        const closeActionBtn = popup.querySelector('.close-action-btn');
        const definitionInput = popup.querySelector('#definition-input');
        const explanationInput = popup.querySelector('#explanation-input');

        // Event listener para fechar
        const closePopup = () => {
            popup.remove();
        };

        closeBtn.addEventListener('click', closePopup);
        closeActionBtn.addEventListener('click', closePopup);

        // Event listener para salvar
        saveBtn.addEventListener('click', () => {
            const definition = definitionInput.value.trim();
            const explanation = explanationInput.value.trim();
            this.saveDefinition(highlight.id, definition, explanation);
            closePopup();
        });

        // Event listener para excluir
        deleteBtn.addEventListener('click', () => {
            if (confirm('Tem certeza que deseja excluir esta marcação?')) {
                this.deleteHighlight(highlight.id);
                closePopup();
            }
        });

        // Fechar com ESC
        const handleKeyDown = (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    document.removeEventListener('keydown', handleKeyDown);
                    return;
                }

                if (e.key === 'Escape') {
                    closePopup();
                    document.removeEventListener('keydown', handleKeyDown);
                }
            } catch (error) {
                console.error('❌ Erro no event listener keydown:', error);
                document.removeEventListener('keydown', handleKeyDown);
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        // Focar no textarea com verificação de contexto
        this.safeTimeout(() => {
            if (definitionInput && document.contains(definitionInput)) {
                definitionInput.focus();
                definitionInput.setSelectionRange(definitionInput.value.length, definitionInput.value.length);
            }
        }, 100);
    }

    // Método seguro para setTimeout que verifica contexto
    safeTimeout(callback, delay) {
        const timeoutId = setTimeout(() => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    console.warn('⚠️ Contexto invalidado, cancelando timeout');
                    return;
                }
                callback();
            } catch (error) {
                console.error('❌ Erro em safeTimeout:', error);
            }
        }, delay);

        return timeoutId;
    }

    async saveDefinition(highlightId, definition, explanation = '') {
        const highlight = this.highlights.find(h => h.id === highlightId);
        if (highlight) {
            highlight.definition = definition;
            highlight.explanation = explanation;
            await this.saveHighlights();

            this.showMessage('Marcação atualizada com sucesso!', 'success');
        }
    }

    async deleteHighlight(highlightId) {
        // Remover do array
        this.highlights = this.highlights.filter(h => h.id !== highlightId);

        // Remover elemento do DOM
        const element = document.querySelector(`[data-highlight-id="${highlightId}"]`);
        if (element) {
            const parent = element.parentNode;
            parent.replaceChild(document.createTextNode(element.textContent), element);
            parent.normalize();
        }

        await this.saveHighlights();

        this.showMessage('Marcação excluída!', 'success');
    }

    clearAllHighlights() {
        // Remover todos os elementos de marcação
        const highlights = document.querySelectorAll('.text-highlight');
        highlights.forEach(element => {
            const parent = element.parentNode;
            parent.replaceChild(document.createTextNode(element.textContent), element);
            parent.normalize();
        });

        this.highlights = [];
        this.showMessage('Todas as marcações foram removidas!', 'info');
    }

    async highlightTextByContent(text) {
        try {
            console.log('🔍 Procurando texto na página:', text);

            // Encontrar todas as ocorrências do texto na página
            const walker = document.createTreeWalker(
                document.body,
                NodeFilter.SHOW_TEXT,
                {
                    acceptNode: function (node) {
                        // Ignorar scripts, styles e elementos já marcados
                        const parent = node.parentElement;
                        if (!parent) return NodeFilter.FILTER_REJECT;

                        const tagName = parent.tagName.toLowerCase();
                        if (['script', 'style', 'noscript'].includes(tagName)) {
                            return NodeFilter.FILTER_REJECT;
                        }

                        if (parent.classList.contains('text-highlight')) {
                            return NodeFilter.FILTER_REJECT;
                        }

                        return node.textContent.includes(text) ?
                            NodeFilter.FILTER_ACCEPT :
                            NodeFilter.FILTER_REJECT;
                    }
                }
            );

            let node;
            let found = false;

            while (node = walker.nextNode()) {
                const content = node.textContent;
                const index = content.indexOf(text);

                if (index !== -1) {
                    console.log('✅ Texto encontrado, criando marcação...');

                    // Criar range para o texto encontrado
                    const range = document.createRange();
                    range.setStart(node, index);
                    range.setEnd(node, index + text.length);

                    // Verificar se já está marcado
                    if (!this.isTextAlreadyHighlighted(range)) {
                        await this.createHighlight(range, text);
                        found = true;
                        break; // Marcar apenas a primeira ocorrência
                    }
                }
            }

            if (!found) {
                this.showMessage(`Texto "${text}" não encontrado na página`, 'warning');
                console.log('❌ Texto não encontrado:', text);
            }

        } catch (error) {
            console.error('❌ Erro ao destacar texto:', error);
            this.showMessage('Erro ao destacar texto do menu de contexto', 'error');
        }
    }

    restoreHighlights() {
        // Esta função seria mais complexa em uma implementação real
        // pois precisaria localizar o texto original na página
        // Para simplicidade, vamos apenas mostrar um indicador
        if (this.highlights.length > 0) {
            console.log(`${this.highlights.length} marcações encontradas para esta página`);
        }
    }

    updateCursor() {
        try {
            if (!document.body) {
                console.warn('⚠️ document.body não disponível');
                return;
            }

            if (this.isHighlighting) {
                document.body.style.cursor = 'text';
                document.body.classList.add('highlighting-mode');
            } else {
                document.body.style.cursor = 'default';
                document.body.classList.remove('highlighting-mode');
            }
        } catch (error) {
            console.warn('⚠️ Erro ao atualizar cursor:', error);
        }
    }

    injectStyles() {
        if (document.getElementById('text-highlighter-styles')) return;

        const style = document.createElement('style');
        style.id = 'text-highlighter-styles';
        style.textContent = `
            /* CSS com alta especificidade para evitar conflitos */
            span.text-highlight[data-highlight-id] {
                cursor: pointer !important;
                border-radius: 2px !important;
                transition: all 0.2s ease !important;
                padding: 1px 2px !important;
                margin: 0 !important;
                border: none !important;
                outline: none !important;
                text-decoration: none !important;
                font-style: inherit !important;
                font-weight: inherit !important;
                font-size: inherit !important;
                line-height: inherit !important;
                font-family: inherit !important;
                color: inherit !important;
                text-shadow: none !important;
                box-shadow: none !important;
                background-clip: padding-box !important;
                display: inline !important;
                position: relative !important;
                z-index: 1 !important;
            }
            
            span.text-highlight[data-highlight-id]:hover {
                opacity: 0.8 !important;
                transform: scale(1.02) !important;
            }
            
            /* Destaque temporário - aguardando confirmação */
            span.text-highlight.temporary[data-temp-text] {
                animation: pulse-highlight 1.5s infinite !important;
                border: 2px dashed rgba(0, 0, 0, 0.3) !important;
                position: relative !important;
                background-color: rgba(255, 255, 0, 0.3) !important;
            }
            
            span.text-highlight.temporary[data-temp-text]::after {
                content: "Ctrl+C" !important;
                position: absolute !important;
                top: -25px !important;
                right: -10px !important;
                background: #333 !important;
                color: white !important;
                padding: 2px 6px !important;
                border-radius: 4px !important;
                font-size: 10px !important;
                font-weight: bold !important;
                z-index: 1000 !important;
                animation: bounce-tooltip 2s infinite !important;
                font-family: Arial, sans-serif !important;
                line-height: 1 !important;
                white-space: nowrap !important;
            }
            
            @keyframes pulse-highlight {
                0%, 100% { opacity: 0.7 !important; }
                50% { opacity: 1 !important; }
            }
            
            /* Destaque não salvo - cancelado mas mantido */
            span.text-highlight.unsaved {
                border: 2px dotted rgba(128, 128, 128, 0.5) !important;
                opacity: 0.8 !important;
                position: relative !important;
                cursor: pointer !important;
                background-color: rgba(200, 200, 200, 0.3) !important;
            }
            
            span.text-highlight.unsaved::before {
                content: "💾" !important;
                position: absolute !important;
                top: -20px !important;
                right: -5px !important;
                font-size: 12px !important;
                z-index: 1000 !important;
                animation: float-icon 2s infinite ease-in-out !important;
                line-height: 1 !important;
            }
            
            span.text-highlight.unsaved:hover {
                opacity: 1 !important;
                border-color: rgba(128, 128, 128, 0.8) !important;
            }
            
            @keyframes float-icon {
                0%, 100% { transform: translateY(0px) !important; }
                50% { transform: translateY(-3px) !important; }
            }
            
            @keyframes bounce-tooltip {
                0%, 20%, 50%, 80%, 100% { transform: translateY(0) !important; }
                40% { transform: translateY(-5px) !important; }
                60% { transform: translateY(-3px) !important; }
            }
            
            /* Cores dos destaques com alta especificidade */
            span.text-highlight.highlight-yellow[data-highlight-id] { 
                background-color: #fff59d !important; 
                background-image: linear-gradient(120deg, #fff59d 0%, #fff176 100%) !important;
            }
            span.text-highlight.highlight-green[data-highlight-id] { 
                background-color: #c8e6c9 !important; 
                background-image: linear-gradient(120deg, #c8e6c9 0%, #a5d6a7 100%) !important;
            }
            span.text-highlight.highlight-blue[data-highlight-id] { 
                background-color: #bbdefb !important; 
                background-image: linear-gradient(120deg, #bbdefb 0%, #90caf9 100%) !important;
            }
            span.text-highlight.highlight-pink[data-highlight-id] { 
                background-color: #f8bbd9 !important; 
                background-image: linear-gradient(120deg, #f8bbd9 0%, #f48fb1 100%) !important;
            }
            span.text-highlight.highlight-orange[data-highlight-id] { 
                background-color: #ffcc80 !important; 
                background-image: linear-gradient(120deg, #ffcc80 0%, #ffb74d 100%) !important;
            }
            
            .highlighting-mode * {
                cursor: text !important;
            }
            
            .highlight-popup {
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                padding: 0;
                min-width: 300px;
                max-width: 400px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
                z-index: 10000;
            }
            
            .popup-header {
                background: #f5f5f5;
                padding: 10px 15px;
                border-bottom: 1px solid #ddd;
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-radius: 8px 8px 0 0;
            }
            
            .popup-header h3 {
                margin: 0;
                font-size: 16px;
                color: #333;
            }
            
            .close-btn {
                background: none;
                border: none;
                font-size: 18px;
                cursor: pointer;
                color: #666;
                padding: 0;
                width: 20px;
                height: 20px;
            }
            
            .popup-content {
                padding: 15px;
            }
            
            .highlighted-text {
                margin-bottom: 10px;
                padding: 8px;
                background: #f9f9f9;
                border-radius: 4px;
                border-left: 3px solid #007cba;
            }
            
            .definition-container label,
            .explanation-container label {
                display: block;
                margin-bottom: 5px;
                font-weight: 500;
                color: #333;
            }
            
            .definition-container textarea,
            .explanation-container textarea {
                width: 100%;
                border: 1px solid #ddd;
                border-radius: 4px;
                padding: 8px;
                font-family: inherit;
                font-size: 13px;
                resize: vertical;
                margin-bottom: 10px;
            }
            
            .explanation-container {
                margin-top: 10px;
            }
            
            .explanation-container label {
                color: #555;
            }
            
            .explanation-container textarea {
                border-color: #e0e0e0;
                background-color: #fafafa;
            }
            
            .popup-actions {
                margin-top: 15px;
                display: flex;
                gap: 10px;
            }
            
            .popup-actions button {
                padding: 8px 15px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 12px;
                font-weight: 500;
                flex: 1;
            }
            
            .save-btn {
                background: #007cba;
                color: white;
            }
            
            .delete-btn {
                background: #dc3545;
                color: white;
            }
            
            /* 📋 Popup de Confirmação */
            .confirmation-popup {
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                box-shadow: 0 4px 20px rgba(0,0,0,0.15);
                padding: 0;
                min-width: 350px;
                max-width: 450px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
                z-index: 10000;
            }
            
            .confirmation-message {
                text-align: center;
                margin: 15px 0;
                color: #555;
                font-size: 15px;
            }
            
            .confirmation-popup .popup-actions {
                display: flex;
                flex-direction: column;
                gap: 10px;
                margin-top: 20px;
            }
            
            .confirmation-popup .popup-actions button {
                padding: 12px 20px;
                border: none;
                border-radius: 6px;
                cursor: pointer;
                font-size: 14px;
                font-weight: 500;
                transition: all 0.2s ease;
            }
            
            .confirm-yes-btn {
                background: linear-gradient(135deg, #28a745, #20c997);
                color: white;
            }
            
            .confirm-yes-btn:hover {
                background: linear-gradient(135deg, #218838, #1fa08b);
                transform: translateY(-1px);
            }
            
            .confirm-no-btn {
                background: linear-gradient(135deg, #007bff, #0056b3);
                color: white;
            }
            
            .confirm-no-btn:hover {
                background: linear-gradient(135deg, #0056b3, #004085);
                transform: translateY(-1px);
            }
            
            .confirm-cancel-btn {
                background: #f8f9fa;
                color: #6c757d;
                border: 1px solid #dee2e6;
            }
            
            .confirm-cancel-btn:hover {
                background: #e9ecef;
                color: #495057;
            }
            
            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 12px 20px;
                border-radius: 6px;
                color: white;
                font-weight: 500;
                z-index: 10001;
                animation: slideIn 0.3s ease;
            }
            
            .notification.success { background: #28a745; }
            .notification.error { background: #dc3545; }
            .notification.warning { background: #ffc107; color: #333; }
            .notification.info { background: #17a2b8; }
            
            @keyframes slideIn {
                from {
                    transform: translateX(100%);
                    opacity: 0;
                }
                to {
                    transform: translateX(0);
                    opacity: 1;
                }
            }

            /* 🔔 Notificação de Atalho Ctrl+C */
            .shortcut-notification {
                position: fixed;
                top: 80px;
                right: 20px;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 16px 20px;
                border-radius: 12px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
                font-weight: 500;
                box-shadow: 0 10px 25px rgba(102, 126, 234, 0.3);
                z-index: 10002;
                max-width: 320px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                opacity: 0;
                transform: translateX(100%) scale(0.8);
                transition: all 0.4s cubic-bezier(0.68, -0.55, 0.265, 1.55);
            }

            .shortcut-notification.show {
                opacity: 1;
                transform: translateX(0) scale(1);
            }

            .shortcut-notification.hide {
                opacity: 0;
                transform: translateX(100%) scale(0.8);
            }

            .shortcut-notification-header {
                display: flex;
                align-items: center;
                margin-bottom: 8px;
            }

            .shortcut-notification-icon {
                font-size: 18px;
                margin-right: 8px;
                animation: pulse 2s infinite;
            }

            .shortcut-notification-title {
                font-weight: 600;
                font-size: 15px;
            }

            .shortcut-notification-message {
                line-height: 1.4;
                color: rgba(255, 255, 255, 0.9);
                margin-bottom: 10px;
            }

            .shortcut-notification-shortcut {
                display: inline-flex;
                align-items: center;
                background: rgba(255, 255, 255, 0.2);
                padding: 4px 8px;
                border-radius: 6px;
                font-family: 'Courier New', monospace;
                font-weight: bold;
                margin: 0 4px;
            }

            .shortcut-notification-close {
                position: absolute;
                top: 8px;
                right: 8px;
                background: none;
                border: none;
                color: rgba(255, 255, 255, 0.7);
                cursor: pointer;
                font-size: 16px;
                width: 24px;
                height: 24px;
                border-radius: 50%;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: all 0.2s ease;
            }

            .shortcut-notification-close:hover {
                background: rgba(255, 255, 255, 0.1);
                color: white;
            }

            .shortcut-notification-actions {
                display: flex;
                gap: 8px;
                margin-top: 12px;
            }

            .shortcut-notification-btn {
                padding: 6px 12px;
                border: none;
                border-radius: 6px;
                font-size: 12px;
                font-weight: 500;
                cursor: pointer;
                transition: all 0.2s ease;
                flex: 1;
            }

            .shortcut-notification-btn.primary {
                background: rgba(255, 255, 255, 0.9);
                color: #667eea;
            }

            .shortcut-notification-btn.primary:hover {
                background: white;
                transform: translateY(-1px);
            }

            .shortcut-notification-btn.secondary {
                background: rgba(255, 255, 255, 0.1);
                color: white;
                border: 1px solid rgba(255, 255, 255, 0.3);
            }

            .shortcut-notification-btn.secondary:hover {
                background: rgba(255, 255, 255, 0.2);
            }

            @keyframes pulse {
                0%, 100% { transform: scale(1); }
                50% { transform: scale(1.1); }
            }
        `;

        // Adicionar estilos de forma segura
        try {
            if (document.head) {
                document.head.appendChild(style);
                console.log('✅ Estilos CSS injetados com alta especificidade');
            } else {
                console.warn('⚠️ document.head não disponível, aguardando...');
                this.safeTimeout(() => this.injectStyles(), 100);
                return;
            }
        } catch (error) {
            console.error('❌ Erro ao injetar estilos:', error);
            return;
        }

        // Verificar se os estilos foram aplicados corretamente
        this.safeTimeout(() => {
            this.diagnoseCSS();
        }, 100);
    }

    diagnoseCSS() {
        try {
            const testElement = document.createElement('span');
            testElement.className = 'text-highlight highlight-yellow';
            testElement.setAttribute('data-highlight-id', 'test');
            testElement.textContent = 'Teste';
            testElement.style.position = 'absolute';
            testElement.style.top = '-1000px';
            testElement.style.left = '-1000px';

            // Adicionar elemento de teste de forma segura
            if (!this.safeAppendToBody(testElement, 'elemento de teste CSS')) {
                return;
            }

            const computedStyle = window.getComputedStyle(testElement);
            const backgroundColor = computedStyle.backgroundColor;
            const backgroundImage = computedStyle.backgroundImage;

            console.log('🔍 Diagnóstico CSS:', {
                backgroundColor,
                backgroundImage,
                hasHighlightClass: testElement.classList.contains('text-highlight'),
                hasColorClass: testElement.classList.contains('highlight-yellow'),
                hasDataId: testElement.hasAttribute('data-highlight-id')
            });

            document.body.removeChild(testElement);

            // Se o background não está sendo aplicado, tentar método alternativo
            if (backgroundColor === 'rgba(0, 0, 0, 0)' || backgroundColor === 'transparent') {
                console.warn('⚠️ CSS pode estar sendo sobrescrito, aplicando estilos inline como fallback');
                this.enableInlineStylingFallback = true;
            }

        } catch (error) {
            console.error('❌ Erro no diagnóstico CSS:', error);
        }
    }

    verifyHighlightVisibility(highlightElement) {
        try {
            if (!highlightElement || !highlightElement.parentNode) {
                console.warn('⚠️ Elemento de destaque não encontrado no DOM');
                return;
            }

            const computedStyle = window.getComputedStyle(highlightElement);
            const backgroundColor = computedStyle.backgroundColor;
            const backgroundImage = computedStyle.backgroundImage;

            console.log('🔍 Verificando visibilidade do destaque:', {
                text: highlightElement.textContent,
                backgroundColor,
                backgroundImage,
                opacity: computedStyle.opacity,
                display: computedStyle.display,
                visibility: computedStyle.visibility
            });

            // Se o background não está sendo aplicado corretamente
            if (backgroundColor === 'rgba(0, 0, 0, 0)' || backgroundColor === 'transparent') {
                console.warn('⚠️ Destaque pode não estar visível, forçando estilos inline');

                // Forçar aplicação de estilos inline
                const color = this.settings.highlightColor;
                const isTemporary = highlightElement.classList.contains('temporary');
                this.applyHighlightStyles(highlightElement, color, isTemporary);

                // Verificar novamente após um breve delay
                this.safeTimeout(() => {
                    const newComputedStyle = window.getComputedStyle(highlightElement);
                    console.log('🔄 Após forçar estilos inline:', {
                        backgroundColor: newComputedStyle.backgroundColor,
                        backgroundImage: newComputedStyle.backgroundImage
                    });
                }, 100);
            } else {
                console.log('✅ Destaque visível corretamente');
            }

        } catch (error) {
            console.error('❌ Erro ao verificar visibilidade do destaque:', error);
        }
    }

    applyHighlightStyles(element, color, isTemporary = false) {
        // Sempre aplicar estilos inline como fallback para garantir visibilidade
        const colors = {
            yellow: { bg: '#fff59d', gradient: 'linear-gradient(120deg, #fff59d 0%, #fff176 100%)' },
            green: { bg: '#c8e6c9', gradient: 'linear-gradient(120deg, #c8e6c9 0%, #a5d6a7 100%)' },
            blue: { bg: '#bbdefb', gradient: 'linear-gradient(120deg, #bbdefb 0%, #90caf9 100%)' },
            pink: { bg: '#f8bbd9', gradient: 'linear-gradient(120deg, #f8bbd9 0%, #f48fb1 100%)' },
            orange: { bg: '#ffcc80', gradient: 'linear-gradient(120deg, #ffcc80 0%, #ffb74d 100%)' }
        };

        const colorData = colors[color] || colors.yellow;

        // Estilos base sempre aplicados
        element.style.setProperty('background-color', colorData.bg, 'important');
        element.style.setProperty('background-image', colorData.gradient, 'important');
        element.style.setProperty('cursor', 'pointer', 'important');
        element.style.setProperty('border-radius', '2px', 'important');
        element.style.setProperty('padding', '1px 2px', 'important');
        element.style.setProperty('margin', '0', 'important');
        element.style.setProperty('border', 'none', 'important');
        element.style.setProperty('outline', 'none', 'important');
        element.style.setProperty('text-decoration', 'none', 'important');
        element.style.setProperty('position', 'relative', 'important');
        element.style.setProperty('z-index', '1', 'important');
        element.style.setProperty('display', 'inline', 'important');
        element.style.setProperty('transition', 'all 0.2s ease', 'important');

        // Estilos específicos para destaque temporário
        if (isTemporary) {
            element.style.setProperty('border', '2px dashed rgba(0, 0, 0, 0.3)', 'important');
            element.style.setProperty('animation', 'pulse-highlight 1.5s infinite', 'important');
        }

        // Log para debug
        console.log(`🎨 Estilos aplicados inline para cor ${color}:`, {
            backgroundColor: element.style.backgroundColor,
            backgroundImage: element.style.backgroundImage,
            isTemporary
        });
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showMessage(message, type = 'info') {
        // Remover notificação existente
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();

        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;

        // Adicionar notificação de forma segura
        if (!this.safeAppendToBody(notification, 'notificação')) {
            return;
        }

        this.safeTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }

    /**
     * 🔔 Exibe notificação sobre o atalho Ctrl+C
     */
    showShortcutNotification() {
        // Verifica se já foi mostrado ou se está desabilitado
        if (this.shortcutNotificationShown || this.settings.hideShortcutNotification) {
            return;
        }

        this.createShortcutNotificationElement();
        this.displayShortcutNotification();
        this.shortcutNotificationShown = true;

        console.log('🔔 Notificação de atalho Ctrl+C exibida');
    }

    /**
     * 🎨 Cria o elemento HTML da notificação de atalho
     */
    createShortcutNotificationElement() {
        // Remove notificação existente se houver
        if (this.shortcutNotificationElement) {
            this.shortcutNotificationElement.remove();
        }

        const notification = document.createElement('div');
        notification.className = 'shortcut-notification';
        notification.innerHTML = `
            <button class="shortcut-notification-close" title="Fechar" aria-label="Fechar notificação">×</button>
            
            <div class="shortcut-notification-header">
                <span class="shortcut-notification-icon">⚡</span>
                <span class="shortcut-notification-title">Dica Rápida!</span>
            </div>
            
            <div class="shortcut-notification-message">
                O texto foi destacado! Agora pressione 
                <span class="shortcut-notification-shortcut">Ctrl + C</span>
                para confirmar e adicionar ao resumo.
            </div>
            
            <div class="shortcut-notification-actions">
                <button class="shortcut-notification-btn primary">Entendi!</button>
                <button class="shortcut-notification-btn secondary">Não mostrar mais</button>
            </div>
        `;

        this.setupShortcutNotificationEvents(notification);
        this.shortcutNotificationElement = notification;

        // Adicionar notificação de forma segura
        if (!this.safeAppendToBody(notification, 'notificação de atalho')) {
            return;
        }
    }

    /**
     * 🎮 Configura os event listeners da notificação de atalho
     */
    setupShortcutNotificationEvents(notification) {
        const closeBtn = notification.querySelector('.shortcut-notification-close');
        const primaryBtn = notification.querySelector('.shortcut-notification-btn.primary');
        const secondaryBtn = notification.querySelector('.shortcut-notification-btn.secondary');

        // Fechar notificação
        const closeNotification = () => {
            this.hideShortcutNotification();
        };

        // Não mostrar mais
        const dontShowAgain = async () => {
            this.settings.hideShortcutNotification = true;
            await chrome.storage.local.set({ settings: this.settings });
            this.hideShortcutNotification();
        };

        closeBtn.addEventListener('click', closeNotification);
        primaryBtn.addEventListener('click', closeNotification);
        secondaryBtn.addEventListener('click', dontShowAgain);

        // Fechar com ESC
        const handleKeyDown = (e) => {
            try {
                // Verificar se contexto ainda é válido
                if (!this.isExtensionContextValid()) {
                    document.removeEventListener('keydown', handleKeyDown);
                    return;
                }

                if (e.key === 'Escape') {
                    closeNotification();
                    document.removeEventListener('keydown', handleKeyDown);
                }
            } catch (error) {
                console.error('❌ Erro no event listener keydown:', error);
                document.removeEventListener('keydown', handleKeyDown);
            }
        };
        document.addEventListener('keydown', handleKeyDown);

        // Auto-fechar após 10 segundos
        this.safeTimeout(() => {
            if (this.shortcutNotificationElement) {
                closeNotification();
            }
        }, 10000);
    }

    /**
     * 📺 Exibe a notificação com animação
     */
    displayShortcutNotification() {
        if (!this.shortcutNotificationElement) return;

        // Trigger reflow para garantir que a animação funcione
        this.shortcutNotificationElement.offsetHeight;

        // Adicionar classe show para animar
        this.shortcutNotificationElement.classList.add('show');
    }

    /**
     * 🚫 Esconde a notificação com animação
     */
    hideShortcutNotification() {
        if (!this.shortcutNotificationElement) return;

        this.shortcutNotificationElement.classList.add('hide');

        this.safeTimeout(() => {
            if (this.shortcutNotificationElement) {
                this.shortcutNotificationElement.remove();
                this.shortcutNotificationElement = null;
            }
        }, 400);
    }
}

// Função para detectar e adaptar-se a diferentes tipos de páginas
function detectPageEnvironment() {
    const environment = {
        isSPA: false,
        hasFrameworks: false,
        hasCSP: false,
        isSecure: window.location.protocol === 'https:',
        domain: window.location.hostname,
        conflicts: []
    };

    // Detectar frameworks JavaScript populares
    if (window.React || document.querySelector('[data-reactroot]')) {
        environment.hasFrameworks = true;
        environment.conflicts.push('React');
    }
    if (window.Vue || document.querySelector('[data-v-]')) {
        environment.hasFrameworks = true;
        environment.conflicts.push('Vue');
    }
    if (window.angular || document.querySelector('[ng-app]')) {
        environment.hasFrameworks = true;
        environment.conflicts.push('Angular');
    }

    // Detectar SPA
    if (window.history && window.history.pushState) {
        environment.isSPA = true;
    }

    // Detectar CSP
    try {
        const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
        if (meta) environment.hasCSP = true;
    } catch (e) { }

    console.log('🌐 Ambiente da página detectado:', environment);
    return environment;
}

// Inicialização adaptativa baseada no ambiente
function adaptiveInitialization() {
    const env = detectPageEnvironment();

    // Para SPAs, aguardar mais tempo e observar mudanças
    if (env.isSPA || env.hasFrameworks) {
        console.log('📱 SPA/Framework detectado, usando inicialização adaptativa...');

        // Aguardar mais tempo para carregamento completo
        const safeTimeout = (callback, delay) => {
            const timeoutId = setTimeout(() => {
                try {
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
            initializeHighlighter();

            // Observar mudanças na página para SPAs
            if (window.MutationObserver) {
                const observer = new MutationObserver((mutations) => {
                    // Verificar se textHighlighter ainda existe após mudanças
                    if (!window.textHighlighter && mutations.some(m => m.addedNodes.length > 0)) {
                        console.log('🔄 Re-inicializando após mudanças na página...');
                        safeTimeout(initializeHighlighter, 1000);
                    }
                });

                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            }
        }, 2000);
    } else {
        // Para páginas estáticas, inicialização normal
        initializeHighlighter();
    }
}

// Múltiplas estratégias de inicialização para máxima compatibilidade
function initializeWithFallbacks() {
    let initialized = false;

    // Função auxiliar segura para setTimeout
    const safeFallbackTimeout = (callback, delay) => {
        const timeoutId = setTimeout(() => {
            try {
                if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                    callback();
                }
            } catch (error) {
                console.warn('⚠️ Contexto invalidado durante timeout:', error);
            }
        }, delay);
        return timeoutId;
    };

    // Estratégia 1: DOM já carregado
    if (document.readyState === 'complete') {
        adaptiveInitialization();
        initialized = true;
    }

    // Estratégia 2: DOM interactive
    if (document.readyState === 'interactive' && !initialized) {
        safeFallbackTimeout(adaptiveInitialization, 500);
        initialized = true;
    }

    // Estratégia 3: DOMContentLoaded
    if (!initialized) {
        document.addEventListener('DOMContentLoaded', () => {
            if (!window.textHighlighter) {
                adaptiveInitialization();
            }
        });
    }

    // Estratégia 4: window.onload como fallback final
    window.addEventListener('load', () => {
        if (!window.textHighlighter) {
            console.log('🔄 Fallback final: inicializando no window.onload');
            safeFallbackTimeout(adaptiveInitialization, 1000);
        }
    });

    // Estratégia 5: Para casos extremos, tentar após 5 segundos
    safeFallbackTimeout(() => {
        if (!window.textHighlighter) {
            console.log('⚠️ Tentativa final de inicialização após 5s...');
            initializeHighlighter();
        }
    }, 5000);
}

// Garantir que o DOM esteja carregado antes da inicialização
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeWithFallbacks);
} else {
    initializeWithFallbacks();
}

function initializeHighlighter() {
    try {
        console.log('🚀 Inicializando TextHighlighter...', {
            readyState: document.readyState,
            url: window.location.href,
            timestamp: new Date().toISOString()
        });

        // Verificar se já existe uma instância
        if (window.textHighlighter) {
            console.log('⚠️ TextHighlighter já existe, verificando integridade...');

            // Verificar se a instância ainda é válida
            if (typeof window.textHighlighter.handleMessage === 'function') {
                console.log('✅ Instância existente é válida');
                return window.textHighlighter;
            } else {
                console.log('⚠️ Instância corrompida, recriando...');
                window.textHighlighter = null;
            }
        }

        // Verificar se o body existe
        if (!document.body) {
            console.log('⚠️ Body não encontrado, aguardando...');
            setTimeout(initializeHighlighter, 100);
            return;
        }

        // Criar nova instância
        window.textHighlighter = new TextHighlighter();

        // Aguardar inicialização completa
        window.textHighlighter.init().then(() => {
            console.log('✅ TextHighlighter totalmente inicializado para:', window.location.hostname);

            // Tornar funções disponíveis globalmente
            if (typeof window.textHighlighter.saveDefinition === 'function') {
                window.saveDefinition = window.textHighlighter.saveDefinition.bind(window.textHighlighter);
            }
            if (typeof window.textHighlighter.deleteHighlight === 'function') {
                window.deleteHighlight = window.textHighlighter.deleteHighlight.bind(window.textHighlighter);
            }

            // Sinalizar que está pronto
            window.textHighlighter.ready = true;

        }).catch(error => {
            console.error('❌ Erro na inicialização do TextHighlighter:', error);
        });

        return window.textHighlighter;

    } catch (error) {
        console.error('❌ Erro crítico na inicialização:', error);

        // Função auxiliar segura para retry
        const safeRetryTimeout = (callback, delay) => {
            const timeoutId = setTimeout(() => {
                try {
                    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
                        callback();
                    }
                } catch (error) {
                    console.warn('⚠️ Contexto invalidado durante retry:', error);
                }
            }, delay);
            return timeoutId;
        };

        // Tentar novamente após 2 segundos
        safeRetryTimeout(() => {
            if (!window.textHighlighter) {
                console.log('🔄 Tentando inicialização novamente...');
                initializeHighlighter();
            }
        }, 2000);
    }
}