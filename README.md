<p align="center">
  <img src="media/bosque-logo.png" alt="Foxy, mascote do eSocial Explorer · Bosque" width="300">
</p>

<h1 align="center">eSocial Explorer · Bosque</h1>

<p align="center">
  <strong>Leia, confira e entenda XMLs do eSocial direto no VS Code.</strong><br>
  Resumo do evento, explicação de cada campo, navegação do pagamento até o demonstrativo de origem e exportação para Excel ou PDF — tudo localmente.
</p>

<p align="center">
  <img alt="Versão" src="https://img.shields.io/badge/vers%C3%A3o-0.5.1-6fdc9f?style=flat-square">
  <img alt="VS Code" src="https://img.shields.io/badge/VS%20Code-%E2%89%A5%201.96-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white">
  <img alt="Leiaute" src="https://img.shields.io/badge/leiaute-S--1.3%20%C2%B7%20NT%2005%2F2025-f5a524?style=flat-square">
  <img alt="Privacidade" src="https://img.shields.io/badge/processamento-100%25%20local-2f6f55?style=flat-square">
</p>

<p align="center">
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/codeql.yml"><img alt="CodeQL" src="https://github.com/MarlonReis/Bosque/actions/workflows/codeql.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml"><img alt="Cobertura do núcleo: linhas, ramos e funções" src="https://img.shields.io/badge/core_coverage-100%25-brightgreen"></a>
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml"><img alt="Mutação do núcleo" src="https://img.shields.io/badge/mutation_core-100%25-brightgreen"></a>
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml"><img alt="Testes" src="https://img.shields.io/badge/tests-69_passing-success"></a>
  <a href="https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml"><img alt="Dependências de produção" src="https://img.shields.io/badge/prod_audit-0_vulnerabilities-brightgreen"></a>
  <a href="LICENSE.txt"><img alt="Licença" src="https://img.shields.io/badge/license-custom-yellow"></a>
</p>

<p align="center">
  <img src="images/demo.gif" alt="Demonstração: resumo do S-1210, ocultar valores, ver trecho no XML, cartão de consulta do campo e navegação até o S-1200" width="960">
</p>

---

## ✨ O que ele faz

| | Recurso | Para que serve |
| --- | --- | --- |
| 📊 | **Aba Resumo** | Total líquido, pagamentos, conferências locais e validação XSD do evento em foco, com busca, filtros e paginação. |
| 🔎 | **Cartão de consulta** | Clique em qualquer campo (`tpPgto`, `vrLiq`, `Id`…) e veja o que o valor significa *naquela* ocorrência. |
| 🔗 | **Pagamento → origem** | Do S-1210 ao S-1200 correspondente com um clique, procurando nos arquivos da pasta. |
| 🌳 | **Árvores e fluxo** | Eventos relacionados, estrutura XML navegável e o fluxo S-1000 → S-1200 → S-1210 → S-1299 → retornos. |
| 🧭 | **Seleção estrutural** | Clique na tag ou na guia tracejada para selecionar o bloco exato; suba ao pai, volte ao filho, recolha blocos. |
| 📤 | **Exportação** | Excel (abas *Resumo* e *Registros*) ou PDF A4 com os registros filtrados. |
| ✅ | **Validação XSD** | Validação local com os esquemas oficiais que você escolher (requer Java 11+). |
| 🛡️ | **Privacidade** | Nada sai da sua máquina. Identificadores pessoais podem ser mascarados nos painéis e o olho esconde valores. |

O guia integrado cobre **50 eventos do leiaute S-1.3**, com **2.736 caminhos**, **118 regras** comentadas e referências a **29 tabelas**, disponível offline.

## 🖼️ Telas

### Resumo do evento
Confira o total, os pagamentos e as conferências antes de abrir o código.

![Aba Resumo de um S-1210 com dois pagamentos, total líquido de R$ 7.587,29 e painel lateral do Demonstrativo 2](images/resumo.png)

### Cartão de consulta do campo
No modo **Inspecionar**, clique no nome ou valor de um campo. O cartão explica o valor, o formato e o motivo — e pode ser fixado para comparação.

![Cartão de consulta do campo tpPgto explicando que o código 1 direciona ao S-1200](images/cartao.png)

### Código, guias e fluxo de eventos
O bloco selecionado fica destacado, as dicas aparecem ao lado das tags e o fluxo mostra onde o evento se encaixa.

![Visão Código com o segundo infoPgto selecionado, dicas ao lado das tags e fluxo de eventos](images/codigo.png)

## 🚀 Começando

### 1. Instale

- **Pelo VSIX:** `Ctrl+Shift+P` → **Extensions: Install from VSIX...** e escolha o arquivo `esocial-explorer-0.5.1.vsix`.
- **Pelo terminal:**

  ```bash
  code --install-extension esocial-explorer-0.5.1.vsix
  ```

### 2. Abra um XML do eSocial

Abra o arquivo e use uma das opções:

- clique em **Abrir no Bosque** acima da primeira linha ou na barra de status;
- clique com o botão direito na aba → **Reabrir editor com… → eSocial Explorer · Bosque**;
- ou execute **eSocial Explorer: Abrir no eSocial Explorer** na paleta de comandos.

> 💡 Sem dados reais à mão? Abra a pasta [`dados/vinculos`](dados/vinculos) do código-fonte e escolha `pagamento.xml`. Para o exemplo de dois pagamentos, use [`dados/edicao/S1210_uma_linha.xml`](dados/edicao/S1210_uma_linha.xml) (total líquido de R$ 7.587,29).

### 3. Explore

1. Na aba **Resumo**, escolha um pagamento para ver o detalhe no painel lateral.
2. Clique em **Ver trecho no XML** para selecionar o bloco no código.
3. Clique em `tpPgto`, `vrLiq` ou `Id` para abrir o cartão de consulta.
4. Use **Abrir S-1200** ou **Ver evento de origem** para localizar o demonstrativo e **Voltar** para retornar.
5. Em **Exportar**, gere Excel ou PDF com os registros filtrados.

> Opcional: aplique a paleta da extensão em **Preferências → Tema de Cores → Bosque · eSocial**.

## ⌨️ Atalhos

| Ação | Teclas |
| --- | --- |
| Selecionar bloco XML | `Ctrl+K` `Ctrl+Alt+X` |
| Selecionar elemento pai | `Ctrl+K` `Ctrl+Alt+P` |
| Ver evento de origem | `Ctrl+K` `Ctrl+Alt+O` |
| Pai / filho / bloco atual (no Bosque) | `Alt+↑` / `Alt+↓` / `Alt+Enter` |
| Recolher ou expandir bloco | `Alt+←` |
| Abrir o cartão de consulta | `Alt+I` |
| Fechar cartão ou desfazer seleção | `Esc` |
| Copiar o XML original do bloco | `Ctrl+C` |

No macOS, use `Cmd` no lugar de `Ctrl`. Todos os comandos também estão na paleta, na categoria **eSocial Explorer**.

## 📑 Eventos com resumo detalhado

| Evento | O que o Resumo mostra |
| --- | --- |
| **S-1210** | Pagamentos, total líquido, conferências e vínculo com o demonstrativo de origem |
| **S-1010** | Classificação e incidências da rubrica |
| **S-1200, S-1202, S-1207, S-2299, S-2399** | Itens de remuneração, quando presentes |
| **S-5001** | Bases de contribuição separadas |
| **S-5002** | Registros de IRRF por tipo |
| Demais eventos S-1.3 | Campos preenchidos do evento, com o guia de cada campo |

## ✅ Validação XSD

A leitura, o resumo e a navegação funcionam **sem Java**. Para validar contra os esquemas oficiais:

1. Instale **Java 11+** (em `JAVA_HOME` ou no `PATH`).
2. Baixe e descompacte os XSD da revisão desejada na [documentação técnica do eSocial](https://www.gov.br/esocial/pt-br/documentacao-tecnica). Não misture revisões.
3. Execute **eSocial Explorer: Escolher pasta de esquemas XSD** e aponte para a pasta.
4. Clique em **Validar**.

Nenhum esquema é baixado automaticamente. Regras cadastrais, de assinatura e de recepção pelo governo exigem verificação independente.

## ⚙️ Configurações

Pesquise `esocialExplorer` nas configurações do VS Code.

| Configuração | Padrão | Descrição |
| --- | --- | --- |
| `esocialExplorer.mask` | `true` | Mascarar identificadores pessoais nos painéis |
| `esocialExplorer.inspect` | `true` | Abrir o Bosque em modo de inspeção (clique para selecionar) |
| `esocialExplorer.hints` | `true` | Mostrar descrições ao lado das tags |
| `esocialExplorer.guides` | `true` | Desenhar guias tracejadas |
| `esocialExplorer.fox` | `true` | Mostrar a ilustração da Foxy |
| `esocialExplorer.scope` | `workspace` | Buscar vínculos na área de trabalho ou só nos documentos abertos |
| `esocialExplorer.maxMB` | `5` | Limite de leitura por arquivo (MiB) |
| `esocialExplorer.maxFiles` | `450` | Máximo de arquivos na busca de vínculos |
| `esocialExplorer.tabSize` | `0` | Tamanho do recuo (0 herda o editor) |
| `esocialExplorer.delay` | `130` | Intervalo entre análises (ms) |
| `esocialExplorer.nativeFormatting` | `false` | Registrar o formatador no editor nativo |
| `esocialExplorer.catalogPath` | — | Pasta dos esquemas XSD |

## 🛡️ Privacidade

- O XML é processado **localmente**. A extensão não envia XML, identificadores ou valores e não lê certificados.
- Acesso à rede só acontece por ação explícita (atualizar a documentação ou abrir o portal oficial).
- Em área de trabalho não confiável, a busca entre arquivos e o validador externo ficam desativados.
- A máscara vale para os painéis; o XML original e o texto copiado permanecem completos.

## ⚠️ Limites importantes

- Os vínculos e códigos de retorno indicam relações **possíveis**; não comprovam recepção pelo eSocial.
- Os nomes e orientações do guia são editoriais. Compare a referência exibida com a revisão da sua folha.
- Alterar um XML assinado invalida a assinatura. O Bosque oferece uma cópia de trabalho nesses casos.
- Os exemplos em `dados/` são sintéticos e não devem ser transmitidos.

## 📚 Documentação completa

- [Manual detalhado](docs/Manual.md) — todos os fluxos, exportação, atualização do guia e desenvolvimento
- [Guia de leitura de um XML](docs/Guia.md) — roteiro passo a passo com o exemplo S-1210
- [Cobertura](docs/Cobertura.md) e [Cenários](docs/Cenarios.md)
- [Recursos de terceiros](THIRD_PARTY.md)

## 🛠️ Desenvolvimento

Requisitos: **Node.js 24** e **Python 3** (Java 11+ para o validador).

```bash
npm ci                 # instala as ferramentas do lockfile
npm run compile        # gera dist/ a partir de src/
npm test               # testes com 100% de linhas, ramos e funções no núcleo
npm run test:mutation  # Stryker nos 6 módulos do núcleo (100% de mutantes mortos)
npm run preview        # gera a demonstração HTML em release/
npm run package        # empacota o VSIX (vsce)
```

Pressione `F5` no VS Code para abrir o Extension Development Host. Veja todos os comandos no [manual](docs/Manual.md#desenvolvimento).

---

<p align="center">
  <sub>Projeto independente, sem vínculo oficial com o governo brasileiro ou com a TOTVS. Licença em <a href="LICENSE.txt">LICENSE.txt</a>.</sub>
</p>
