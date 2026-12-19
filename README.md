<p align="center">
  <img src="media/bosque-logo.png" alt="Foxy, mascote do eSocial Explorer · Bosque" width="300">
</p>

<<<<<<< HEAD
[![CI](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml)
[![CodeQL](https://github.com/MarlonReis/Bosque/actions/workflows/codeql.yml/badge.svg?branch=main)](https://github.com/MarlonReis/Bosque/actions/workflows/codeql.yml)
[![Cobertura das linhas centrais](https://img.shields.io/badge/core_lines-100%25-brightgreen)](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml)
[![Mutação do núcleo](https://img.shields.io/badge/mutation_core-100%25-brightgreen)](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml)
[![Testes](https://img.shields.io/badge/tests-45_passing-success)](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml)
[![Dependências de produção](https://img.shields.io/badge/prod_audit-0_vulnerabilities-brightgreen)](https://github.com/MarlonReis/Bosque/actions/workflows/ci.yml)
[![VS Code](https://img.shields.io/badge/VS_Code-%3E%3D1.96-blue)](https://code.visualstudio.com/)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933)](https://nodejs.org/)
[![Licença](https://img.shields.io/badge/license-custom-yellow)](LICENSE.txt)

<img src="media/bosque-logo.png" alt="Foxy eSocial Explorer · Bosque" width="358">
=======
<h1 align="center">eSocial Explorer · Bosque</h1>
>>>>>>> b330d2b (doc: change the doc)

<p align="center">
  <strong>Leia, confira e entenda XMLs do eSocial direto no VS Code.</strong><br>
  Resumo do evento, explicação de cada campo, navegação do pagamento até o demonstrativo de origem e exportação para Excel ou PDF — tudo localmente.
</p>

<p align="center">
  <img alt="Versão" src="https://img.shields.io/badge/vers%C3%A3o-0.5.0-6fdc9f?style=flat-square">
  <img alt="VS Code" src="https://img.shields.io/badge/VS%20Code-%E2%89%A5%201.96-007ACC?style=flat-square&logo=visualstudiocode&logoColor=white">
  <img alt="Leiaute" src="https://img.shields.io/badge/leiaute-S--1.3%20%C2%B7%20NT%2005%2F2025-f5a524?style=flat-square">
  <img alt="Privacidade" src="https://img.shields.io/badge/processamento-100%25%20local-2f6f55?style=flat-square">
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

- **Pelo VSIX:** `Ctrl+Shift+P` → **Extensions: Install from VSIX...** e escolha o arquivo `esocial-explorer-0.5.0.vsix`.
- **Pelo terminal:**

  ```bash
  code --install-extension esocial-explorer-0.5.0.vsix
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

<<<<<<< HEAD
## Escopo financeiro e de navegação

O resumo soma em centavos inteiros os valores líquidos presentes em cada ocorrência. Um valor ausente ou inválido deixa o subtotal parcial. Com o exemplo, o total líquido é R$ 7.587,29. Esse número não representa imposto. A visão do fluxo distingue pagamentos, eventos de origem, fechamento e retornos previstos.

A localização dos demonstrativos considera ambiente, inscrição, pessoa, período e identificador. O filtro de desligamento usa o mês da data correspondente. Não se utiliza o período interno de diferenças retroativas como substituto automático do período do demonstrativo. Uma referência de retificação ou exclusão sinaliza uma ocorrência para conferência. A extensão não determina sozinha a vigência jurídica de um evento nem a ordem completa dos recibos.

## Esquemas e validação

A leitura, o resumo e a navegação funcionam sem Java. **A validação XSD requer Java 11 ou superior**, disponível em JAVA_HOME ou no PATH, uma pasta confiável e os XSD correspondentes. A extensão usa o validador JAXP local. Nenhum esquema é obtido automaticamente.

1. Acesse a [documentação técnica oficial](https://www.gov.br/esocial/pt-br/documentacao-tecnica). Escolha uma revisão adequada à data e ao ambiente. O namespace S-1.3, por si só, não distingue todas as revisões.
2. Descompacte os arquivos da revisão em uma pasta própria e preserve as dependências. Não misture revisões. Se necessário, inclua a dependência local de XMLDSig indicada no pacote.
3. Execute **eSocial Explorer: Escolher pasta de esquemas XSD**. Escolha a pasta raiz dos arquivos descompactados. A escolha fica em `esocialExplorer.catalogPath` nas configurações pessoais.
4. Clique em **Validar**. Confira o estado do XSD, os diagnósticos do painel e o pacote indicado nos detalhes técnicos. Em caso de instalação posterior do Java, reinicie o VS Code. Sem esquema correspondente, o resultado permanece não verificado.

A validação XSD considera o documento inteiro. Um envelope que não tenha seu próprio XSD fica sem validação integral. A análise posicional local usa SAX e verificações adicionais. Regras cadastrais, de assinatura criptográfica, tributárias e de recepção pelo governo exigem verificação independente. Em um arquivo com assinatura detectada, o editor Bosque oferece uma cópia separada. Qualquer alteração pode invalidar a assinatura. Não use os exemplos sintéticos para transmissão.

## Privacidade e opções

O XML é processado localmente. A extensão não envia XML, identificadores ou valores, não lê certificados e não acessa o banco da folha. A consulta externa ao portal e a atualização pela rede dependem de uma ação explícita. A leitura de uma ficha usa o guia local. Em modo restrito, a busca entre arquivos e o validador externo são desativados. O mascaramento se aplica aos identificadores nos detalhes, não ao XML original ou ao texto copiado.

Pesquise `esocialExplorer` nas configurações. Ajuste guias, dicas, mascote estática, inspeção inicial, mascaramento, tamanho da tabulação, formatador nativo, intervalo de análise, limite por arquivo e escopo de busca. O padrão é de 5 MiB por arquivo e até 450 arquivos no diretório. A busca também inclui documentos XML abertos. Para isolar um cenário, feche cópias de teste em outras pastas. O analisador interrompe entradas com mais de 150 níveis ou 160 mil elementos. A árvore interna limita a quantidade de itens simultâneos e permite filtrar por nome.

## Desenvolvimento

Abra a pasta do código-fonte com Node.js 24 e Python 3 instalados. O editor e o parser vêm empacotados localmente, com versões e hashes em `scripts/vendor.sha256`. Use `npm run compile` e F5. O build local remove anotações TypeScript com a API do Node. O verificador de tipos é separado. Rode `npm ci` para instalar exatamente as ferramentas registradas no lockfile. A compilação local e os testes de domínio não exigem essas ferramentas.

| Comando | Finalidade |
| --- | --- |
| `npm run preview` | Gerar a demonstração local na pasta release |
| `npm run compile` | Gerar JavaScript local a partir de src |
| `npm run typecheck` | Verificar tipos com TypeScript estrito após instalar dependências |
| `npm run lint` | Conferir sintaxe, manifesto e padrões de segurança do projeto |
| `npm test` | Testar domínio, ponte simulada e validador local, exigindo 100% de cobertura de linhas nos módulos centrais |
| `npm run test:mutation` | Executar Stryker no núcleo financeiro, exigindo 100% de mutantes mortos |
| `npm run bench` | Medir processamento e busca por intervalo em entradas compactadas |
| `npm run test:ui` | Rodar Playwright após instalar Chromium com `npx playwright install chromium` ou definir CHROMIUM_PATH |
| `npm run test:host` | Executar o teste do Extension Development Host. VSCODE_EXECUTABLE_PATH permite indicar o executável local |
| `npm run package` | Empacotar pelo vsce quando disponível |
| `npm run package:offline` | Empacotar localmente com a biblioteca padrão do Python 3 |
=======
| Evento | O que o Resumo mostra |
| --- | --- |
| **S-1210** | Pagamentos, total líquido, conferências e vínculo com o demonstrativo de origem |
| **S-1010** | Classificação e incidências da rubrica |
| **S-1200, S-1202, S-1207, S-2299, S-2399** | Itens de remuneração, quando presentes |
| **S-5001** | Bases de contribuição separadas |
| **S-5002** | Registros de IRRF por tipo |
| Demais eventos S-1.3 | Campos preenchidos do evento, com o guia de cada campo |
>>>>>>> b330d2b (doc: change the doc)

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
npm run compile     # gera dist/ a partir de src/
npm test            # testes de domínio, ponte e validador
npm run preview     # gera a demonstração HTML em release/
npm run package     # empacota o VSIX (vsce)
```

Pressione `F5` no VS Code para abrir o Extension Development Host. Veja todos os comandos no [manual](docs/Manual.md#desenvolvimento).

---

<p align="center">
  <sub>Projeto independente, sem vínculo oficial com o governo brasileiro ou com a TOTVS. Licença em <a href="LICENSE.txt">LICENSE.txt</a>.</sub>
</p>
