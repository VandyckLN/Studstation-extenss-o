# 📚 Marcador de Texto e Gerador de Resumos

Uma extensão para Google Chrome que permite marcar texto em páginas web e criar resumos organizados para estudos.

## 🚀 Funcionalidades

### ✨ Marcação de Texto

- **Seleção Intuitiva**: Selecione qualquer texto em páginas web e marque-o instantaneamente
- **Múltiplas Cores**: 5 cores diferentes de marcação (amarelo, verde, azul, rosa, laranja)
- **Modo de Marcação**: Ative/desative o modo de marcação através do popup ou menu de contexto
- **Atalhos**: Use Ctrl+H para marcar texto selecionado rapidamente

### 📖 Definições Automáticas

- **Definição Inteligente**: Para palavras únicas, busca definições automaticamente
- **Frases Completas**: Para múltiplas palavras, copia o texto completo como descrição
- **Edição Manual**: Adicione ou edite definições personalizadas para qualquer marcação
- **Glossário**: Sistema de glossário integrado para termos importantes

### 📋 Organização e Visualização

- **Dashboard Completo**: Visualize todas suas marcações em uma interface organizada
- **Busca Avançada**: Filtre marcações por texto, definição ou site
- **Filtros por Cor**: Organize marcações por categoria usando cores
- **Estatísticas**: Acompanhe seu progresso com métricas detalhadas

### 📤 Exportação Multi-formato

- **JSON**: Formato estruturado para backup e análise
- **Word (RTF)**: Documento formatado para impressão e estudos
- **XML**: Formato padrão para intercâmbio de dados

### 🎯 Interface Amigável

- **Popup Interativo**: Controle rápido através do ícone da extensão
- **Menu de Contexto**: Opções acessíveis através do botão direito
- **Notificações**: Feedback visual para todas as ações
- **Design Responsivo**: Interface adaptável para diferentes tamanhos de tela

## 🔧 Instalação

### Modo Desenvolvedor

1. **Clone ou baixe** este repositório
2. **Abra o Chrome** e navegue para `chrome://extensions/`
3. **Ative o "Modo do desenvolvedor"** no canto superior direito
4. **Clique em "Carregar sem compactação"**
5. **Selecione a pasta** do projeto
6. **A extensão será instalada** e aparecerá na barra de ferramentas

### Estrutura do Projeto

```
marcador-texto/
├── manifest.json          # Configuração da extensão
├── popup.html             # Interface do popup
├── popup.css              # Estilos do popup
├── popup.js               # Lógica do popup
├── content.js             # Script de conteúdo para páginas web
├── background.js          # Service worker
├── styles.css             # Estilos para páginas web
├── highlights.html        # Página de visualização
├── highlights.css         # Estilos da página de visualização
├── highlights.js          # Lógica da página de visualização
├── icons/                 # Ícones da extensão
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md              # Este arquivo
```

## 🎮 Como Usar

### 1. Ativando a Marcação

- **Clique no ícone** da extensão na barra de ferramentas
- **Pressione "Ativar Marcação"** no popup
- Ou **clique com o botão direito** na página e selecione "Alternar modo de marcação"

### 2. Marcando Texto

- **Selecione o texto** que deseja marcar
- O texto será **automaticamente destacado** (verifique se o modo está ativo)
- Uma **definição será gerada** automaticamente (se configurado)
- **Clique na marcação** para editar a definição

#### 🔧 Solução de Problemas na Marcação

Se a marcação não funcionar:

1. **Abra o Console** (F12 → Console) para ver logs de debug
2. **Recarregue a página** onde quer marcar texto
3. **Ative o modo** de marcação novamente
4. **Verifique** se aparecem mensagens no console como:
   - "🎯 TextHighlighter inicializado"
   - "🎯 Modo de marcação alterado: true"
   - "🖱️ Seleção de texto detectada"

### 3. Gerenciando Marcações

- **Clique no ícone** da extensão
- **Pressione "Ver Marcações"** para abrir o dashboard
- **Use a busca** para encontrar marcações específicas
- **Filtre por cor** para organizar por categoria

### 4. Exportando Dados

- **Abra o dashboard** de marcações
- **Escolha o formato** de exportação desejado
- **Clique no botão** correspondente (JSON, Word ou XML)
- O arquivo será **baixado automaticamente**

## ⚙️ Configurações

### Popup da Extensão

- **Cor do marcador**: Escolha a cor padrão para novas marcações
- **Definir automaticamente**: Ative/desative definições automáticas

### Menu de Contexto

- **Marcar texto selecionado**: Marca rapidamente o texto selecionado
- **Definir rapidamente**: Mostra definição sem marcar
- **Adicionar ao glossário**: Adiciona termo ao glossário pessoal

## 📊 Estatísticas Disponíveis

- **Total de Marcações**: Número total de textos marcados
- **Palavras Marcadas**: Contagem total de palavras
- **Sites Visitados**: Número de domínios diferentes
- **Dias Ativos**: Período de uso da extensão

## 🎨 Cores de Marcação

- **🟡 Amarelo**: Conceitos importantes
- **🟢 Verde**: Definições e explicações
- **🔵 Azul**: Exemplos e casos práticos
- **🩷 Rosa**: Dúvidas e questões
- **🟠 Laranja**: Resumos e conclusões

## 🔐 Privacidade e Segurança

- **Dados Locais**: Todas as informações são armazenadas localmente no navegador
- **Sem Servidor**: Não enviamos dados para servidores externos
- **Backup Manual**: Exporte seus dados quando quiser
- **Controle Total**: Você tem controle completo sobre suas marcações

## 🚀 Recursos Avançados

### API de Definições

A extensão pode ser facilmente integrada com APIs de dicionário como:

- Free Dictionary API
- Oxford Dictionary API
- Webster Dictionary API

### Sincronização

Para sincronizar entre dispositivos, pode-se implementar:

- Chrome Storage Sync
- Google Drive API
- Dropbox API

### Análise de Texto

Funcionalidades futuras podem incluir:

- Análise de sentimento
- Extração de palavras-chave
- Geração de resumos automáticos

## 🛠️ Desenvolvimento

### Tecnologias Utilizadas

- **HTML5**: Estrutura das páginas
- **CSS3**: Estilos e animações
- **JavaScript ES6+**: Lógica da aplicação
- **Chrome Extension API**: Integração com o navegador
- **Storage API**: Armazenamento local

### Estrutura de Dados

```javascript
// Formato de uma marcação
{
  id: "1634567890123",
  text: "Texto marcado",
  definition: "Definição ou descrição",
  url: "https://exemplo.com/pagina",
  timestamp: 1634567890123,
  color: "yellow",
  position: { x: 100, y: 200, width: 150, height: 20 }
}
```

## � Documentação Técnica

### 📖 Documentação Completa

Para desenvolvedores e usuários avançados, consulte nossa **[Documentação Técnica Completa](docs/DOCUMENTACAO-TECNICA-COMPLETA.md)** que inclui:

- 🏗️ **Arquitetura Detalhada** - Classes, métodos e fluxo de dados
- 🔧 **APIs e Integrações** - Chrome Extension APIs e DeepSeek IA
- 📝 **Convenções de Código** - Padrões e boas práticas
- 🔐 **Políticas de Segurança** - Privacidade e validação de dados
- 🎨 **Sistema de Design** - Componentes e estilos unificados
- 📦 **Guia de Deploy** - Instalação e publicação

### 📁 Estrutura de Documentação

```
docs/
├── DOCUMENTACAO-TECNICA-COMPLETA.md  # Documentação principal
├── INSTALL.md                        # Guia de instalação detalhado
├── IMPLEMENTACAO-FINALIZADA.md       # Log de implementações
├── OTIMIZACAO-DESIGN-COMPLETA.md     # Melhorias visuais
└── [Outros arquivos técnicos]        # Documentos específicos
```

## �🐛 Solução de Problemas

### Marcações não aparecem

- Verifique se a extensão está ativada
- Recarregue a página web
- Verifique as permissões da extensão

### Exportação não funciona

- Verifique se há marcações salvas
- Certifique-se de que downloads estão permitidos
- Tente com um formato diferente

### Performance lenta

- Limite o número de marcações por página
- Use filtros para reduzir a quantidade exibida
- Limpe marcações antigas periodicamente

## 📝 Licença

Este projeto é de código aberto e está disponível sob a licença MIT.

## 🤝 Contribuições

Contribuições são bem-vindas! Sinta-se à vontade para:

- Reportar bugs
- Sugerir funcionalidades
- Enviar pull requests
- Melhorar a documentação

## 📞 Suporte

Para dúvidas ou suporte:

- Abra uma issue no repositório
- Consulte a [documentação técnica](docs/DOCUMENTACAO-TECNICA-COMPLETA.md)
- Verifique os logs do console para erros

---

**Desenvolvido com ❤️ para facilitar seus estudos!**  
**Versão 2.0** - _Design System Moderno com IA Integrada_
