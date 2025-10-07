# Instruções de Instalação - Extensão Marcador de Texto

## 📋 Pré-requisitos

- Google Chrome versão 88 ou superior
- Conhecimento básico para instalar extensões em modo desenvolvedor

## 🔧 Instalação em Modo Desenvolvedor

### Passo 1: Preparar os Arquivos

1. **Baixe ou clone** este projeto para seu computador
2. **Extraia os arquivos** se necessário
3. **Certifique-se** de que todos os arquivos estão na pasta do projeto

### Passo 2: Acessar Extensões do Chrome

1. **Abra o Google Chrome**
2. **Digite** `chrome://extensions/` na barra de endereços
3. **Pressione Enter**

### Passo 3: Ativar Modo Desenvolvedor

1. **Localize** o botão "Modo do desenvolvedor" no canto superior direito
2. **Clique** para ativar (o botão deve ficar azul)

### Passo 4: Carregar a Extensão

1. **Clique** no botão "Carregar sem compactação"
2. **Navegue** até a pasta do projeto
3. **Selecione** a pasta que contém o arquivo `manifest.json`
4. **Clique** em "Selecionar pasta"

### Passo 5: Verificar Instalação

1. **Confirme** que a extensão aparece na lista
2. **Verifique** se o ícone aparece na barra de ferramentas
3. **Teste** clicando no ícone da extensão

## 🎯 Primeiro Uso

### Configuração Inicial

1. **Clique** no ícone da extensão
2. **Configure** suas preferências no popup
3. **Escolha** a cor padrão de marcação
4. **Ative** as definições automáticas se desejar

### Teste Básico

1. **Navegue** para qualquer página web
2. **Clique** no ícone da extensão
3. **Ative** o modo de marcação
4. **Selecione** um texto na página
5. **Verifique** se o texto foi marcado

## ⚠️ Solução de Problemas

### Extensão não aparece

- **Verifique** se o modo desenvolvedor está ativado
- **Confirme** que selecionou a pasta correta
- **Recarregue** a página de extensões (F5)

### Erro ao carregar

- **Verifique** se o arquivo `manifest.json` está presente
- **Confirme** que não há erros de sintaxe nos arquivos
- **Consulte** o console de erros na página de extensões

### Marcações não funcionam

- **Recarregue** a página web atual
- **Verifique** se a extensão está ativada
- **Confirme** que o modo de marcação está ativo

### Popup não abre

- **Clique** no ícone da extensão
- **Verifique** se não há pop-ups bloqueados
- **Recarregue** a extensão se necessário

## 🔄 Atualizações

### Para atualizar a extensão:

1. **Baixe** a nova versão
2. **Substitua** os arquivos antigos
3. **Clique** no botão de recarregar (🔄) na página de extensões
4. **Teste** as novas funcionalidades

## 🗑️ Desinstalação

### Para remover a extensão:

1. **Acesse** `chrome://extensions/`
2. **Localize** a extensão "Marcador de Texto"
3. **Clique** em "Remover"
4. **Confirme** a remoção

### Limpar dados (opcional):

1. **Antes de remover**, exporte suas marcações
2. **Os dados locais** serão removidos com a extensão
3. **Use** a funcionalidade de exportação para backup

## 🔐 Permissões Necessárias

A extensão solicita as seguintes permissões:

### activeTab

- **Finalidade**: Acessar a aba ativa para marcar texto
- **Uso**: Permite injetar scripts de marcação

### storage

- **Finalidade**: Salvar marcações e configurações
- **Uso**: Armazenamento local no navegador

### contextMenus

- **Finalidade**: Adicionar opções no menu do botão direito
- **Uso**: Acesso rápido às funcionalidades

### scripting

- **Finalidade**: Executar scripts nas páginas web
- **Uso**: Implementar sistema de marcação

### host_permissions

- **Finalidade**: Funcionar em todos os sites
- **Uso**: Marcar texto em qualquer página web

## 📊 Uso de Dados

### Armazenamento Local

- **Todas as marcações** são salvas localmente
- **Nenhum dado** é enviado para servidores externos
- **Você tem controle total** sobre suas informações

### Privacidade

- **Não coletamos** dados pessoais
- **Não rastreamos** navegação
- **Não compartilhamos** informações com terceiros

## 🚀 Recursos Avançados

### Atalhos de Teclado

- **Ctrl+H**: Marcar texto selecionado (quando modo ativo)
- **ESC**: Fechar popups e modais
- **Tab**: Navegar pelos elementos da interface

### Menu de Contexto

- **Botão direito** → "Marcar texto selecionado"
- **Botão direito** → "Definir rapidamente"
- **Botão direito** → "Alternar modo de marcação"

### Exportação Avançada

- **JSON**: Para backup e análise
- **Word (RTF)**: Para estudos e impressão
- **XML**: Para intercâmbio de dados

## 💡 Dicas de Uso

### Organização

- **Use cores diferentes** para categorizar marcações
- **Adicione definições** detalhadas para melhor compreensão
- **Exporte regularmente** para backup

### Produtividade

- **Ative definições automáticas** para palavras únicas
- **Use filtros** no dashboard para encontrar marcações
- **Aproveite** as estatísticas para acompanhar progresso

### Boas Práticas

- **Seja específico** nas marcações
- **Revise e edite** definições regularmente
- **Organize** por cores temáticas
- **Faça backup** dos dados importantes

---

**🎓 Aproveite seus estudos com a extensão Marcador de Texto!**
