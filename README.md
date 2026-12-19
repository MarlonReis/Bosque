# eSocial Explorer · Bosque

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

Extensão local para VS Code Desktop 1.96 ou superior. Abre XMLs em duas visões, mostra o caminho e a explicação do campo selecionado e permite navegar do pagamento ao demonstrativo de origem. A versão 0.5.0 integra a marca da Foxy, a aba Resumo, o cartão de consulta e o guia de 50 eventos S-1.3. O rastreamento dos pagamentos parte do S-1210.

## Conferir o evento na aba Resumo

1. Se o arquivo reunir vários eventos, escolha um no seletor. O período, o ambiente, as conferências locais e o total pertencem ao evento em foco. A validação XSD se aplica ao documento completo.
2. No S-1210 S-1.3, pesquise um demonstrativo, uma data, uma referência ou uma origem. Use o funil para filtrar pelo evento de origem. A contagem acompanha os filtros e o total líquido continua representando o evento. Cada página contém até 50 linhas.
3. Escolha um pagamento na tabela ou na árvore de eventos para conferir o detalhe. **Ver trecho no XML** seleciona todo o grupo. **Abrir S-1200** procura o demonstrativo correspondente. O código de origem depende do tipo de pagamento. A conferência local verifica se há identificador, referência em formato reconhecido e tipo mapeado. O vínculo só pode ser conferido com o arquivo de origem.
4. Use o olho para esconder os valores na aba Resumo. Enquanto os valores estão ocultos, a pesquisa ignora essas colunas e a exportação fica desativada. A aba Código mantém o XML original. Evite compartilhar dados reais.
5. Em **Exportar**, escolha Excel ou PDF. O arquivo inclui os registros filtrados de todas as páginas e identifica o total do evento completo. A planilha tem as abas **Resumo** e **Registros**. O PDF usa páginas A4. O VS Code pede o destino antes da gravação. A demonstração usa o download do navegador.

Valores líquidos ausentes ou inválidos geram aviso de subtotal parcial. O cálculo soma os centavos válidos. Se não houver nenhum valor válido, o painel informa que faltam valores. Os códigos de retorno e as relações no fluxo indicam eventos possíveis, sem comprovar recepção pelo eSocial.

Para o leiaute S-1.3, o S-1010 mostra classificação e incidências. Os eventos S-1200, S-1202, S-1207, S-2299 e S-2399 mostram itens de remuneração quando presentes. O S-5001 separa as bases de contribuição e o S-5002 apresenta os registros de IRRF por tipo. Quando faltam os grupos específicos, o Resumo apresenta os campos preenchidos do evento.

A exportação funciona localmente e aceita até 50.000 registros por arquivo. Campos com mais de 32.767 caracteres excedem o limite de célula do Excel. Valores que excedem a precisão da planilha são preservados como texto. Caracteres fora da codificação das fontes padrão do PDF aparecem como códigos Unicode.

## Instalar e abrir

1. No VS Code, pressione Ctrl+Shift+P e execute **Extensões — Instalar do VSIX...** ou **Extensions: Install from VSIX...**. Selecione o pacote recebido. Caso prefira o terminal, use `code --install-extension esocial-explorer-0.5.0.vsix`.
2. Se o VS Code solicitar uma recarga, recarregue a janela. Abra um XML do eSocial e clique em **Abrir no Bosque** acima da primeira linha ou na barra de status. Se preferir, clique com o botão direito na aba e escolha **Reabrir editor com… → eSocial Explorer · Bosque**. A ação **Abrir no eSocial Explorer** também fica na paleta de comandos.
3. Para testar sem dados reais, abra a pasta `dados/vinculos` incluída no código-fonte e escolha `pagamento.xml`. Essa pasta contém uma origem compatível e quatro candidatas com chaves diferentes. A localização de um arquivo não comprova seu envio ao eSocial.
4. Para aplicar a paleta externa, use **Preferências → Tema de Cores → Bosque · eSocial**. O painel usa suas próprias cores. Você pode manter qualquer outro tema no restante do VS Code.

O pacote é para instalação local. A versão 0.5.0 atualiza a anterior pelo mesmo identificador. O editor padrão dos demais arquivos XML é preservado.

## Entender um valor no XML

Em **Inspecionar**, clique no nome ou no valor de um atributo, como `Id="…"`, ou de um elemento simples, como `tpAmb`. O cartão aparece junto ao campo e mostra o significado do valor com base nos dados daquela ocorrência. O painel à direita mantém o resumo do evento. No editor de texto padrão do VS Code, passe o mouse para ver a ajuda resumida.

- **Fixar cartão** mantém a consulta na tela. Arraste o cabeçalho para movê-la e navegue até outro campo para comparar com o guia lateral.
- **Ver regra completa** abre a seção da regra na ficha lateral. O conteúdo depende da referência ativa. A base integrada fornece orientações editoriais e a importação oficial pode acrescentar o texto da fonte. Nos demais campos, **Ver detalhes** dá acesso à ficha.
- **Copiar Id** e **Copiar valor** enviam o valor do campo, sem o nome, aspas ou tags, para a área de transferência. A cópia contém o valor completo mesmo com a máscara ativada. A leitura de elementos simples desconsidera espaços nas extremidades e interpreta entidades XML.
- **Alt+I** abre a consulta pelo teclado. **Tab** acessa os comandos. **Esc** e o botão de fechar dispensam o cartão. Um clique fora também fecha o cartão solto. A mudança de modo ou a atualização do XML descarta a consulta anterior.

A demonstração HTML abre em **Resumo** com o segundo pagamento selecionado e dados fictícios. Clique em **Código** para consultar os atributos. A extensão instalada mantém a abertura habitual no primeiro pagamento, quando disponível. Para repetir o exemplo, suba até a segunda linha e clique em `Id`. A máscara no código vale para o atributo sensível enquanto o cartão está aberto. O restante do XML continua visível. Evite compartilhar a tela com dados reais.

1. No S-1210 de demonstração, clique em `tpPgto`. Veja o significado do código 1 e confira o número do demonstrativo e a referência da mesma ocorrência.
2. Escolha **Ver detalhes** e clique em **ideDmDev** nos campos relacionados. **Ver evento de origem** procura o S-1200 correspondente entre os documentos acessíveis.
3. Clique em `vrLiq` e abra **Ver detalhes**. Confira a parcela, o total dos pagamentos e quais informações de folha faltam para explicar o cálculo.
4. Clique em `Id` na abertura do evento. O guia separa inscrição, data, hora e sequência, preservando a máscara na ficha. A data da chave identifica a geração.
5. Nos elementos com filhos, use **Ficha do grupo**. Explore **Formato e preenchimento**, **Códigos do campo** e **Regras do leiaute**, quando disponíveis. O rodapé identifica a referência usada.

A referência integrada é a **S-1.3 consolidada até a NT 05/2025**. Acompanha o pacote para consulta offline. São 2.736 caminhos de elementos, grupos e atributos, 118 regras com notas de conferência e referências a 29 tabelas. Os nomes e as orientações são editoriais. A cobertura de códigos e vigências de anexos externos é parcial. Não há reprodução integral do Manual de Orientação, das notas ou das matrizes de compatibilidade. A ficha apresenta o que o XML permite concluir. A seleção de uma rubrica ou a fórmula do ERP pode exigir registros de origem.

### Atualizar o guia

Em uma área confiável, abra o menu de três pontos e use **Atualizar documentação** ou procure **Atualizar documentação do eSocial** na paleta de comandos. Selecione uma das opções abaixo.

- **Baixar do portal oficial · NT 08/2026** solicita o leiaute, as tabelas e as regras em HTML no portal do governo. Depende de conectividade e da estrutura publicada. A transferência ao vivo desta revisão ainda precisa de confirmação em ambiente com acesso ao portal.
- **Importar HTML locais da S-1.3** lê os arquivos `index.html`, `tabelas.html` e `regras.html` de uma pasta. Use o conteúdo dos três documentos da mesma revisão. Páginas intermediárias que contêm apenas o link de download não servem como fonte.
- **Usar a referência integrada · NT 05/2025** remove a atualização local do guia e restaura a referência do pacote.

O importador verifica versão, estrutura e cobertura mínima antes da troca. Uma importação aceita acrescenta o texto associado a cada caminho em **Descrição e validação da fonte**. Uma importação rejeitada mantém a base anterior. A revisão da documentação e a escolha de esquemas XSD são independentes. Compare a referência exibida com a revisão da sua folha. A identificação S-1.3 sozinha não fixa a nota técnica.

## Conferir o visual Bosque

O título do arquivo e a alternância entre Código e Resumo ficam no centro. A árvore da esquerda e o guia da direita acompanham o elemento selecionado. No início da inspeção de um S-1210 S-1.3 sem problemas detectados, com um único evento e sem posição salva, o Bosque seleciona o primeiro pagamento disponível. O arquivo permanece como foi aberto.

O exemplo em `dados/edicao/S1210_uma_linha.xml` mostra duas ocorrências de `infoPgto`. No recuo padrão, confira as linhas 16 a 22 e 23 a 29. O total líquido é R$ 7.587,29. Clique no segundo demonstrativo, na guia tracejada ou em uma tag para sincronizar a seleção. Em **Resumo**, escolha uma linha e clique em **Ver trecho no XML** para selecionar o bloco. Clique no código de origem para procurar o documento relacionado.

O arquivo `release/Bosque-0.5.0.html`, incluído no ZIP, usa a mesma interface com dois documentos sintéticos de leitura. Abra o HTML no navegador, teste **Abrir S-1200** e use **Voltar** para retornar ao pagamento. As funções de edição, validação e pesquisa na pasta estão disponíveis na extensão instalada.

Para dar mais espaço ao XML, você pode ocultar a barra lateral nativa do VS Code com Ctrl+B. A partir de 900 pixels úteis, a aba do Bosque exibe os três painéis. Em larguras menores, o ícone à esquerda da aba abre as árvores. Abaixo de 720 pixels, o ícone à direita abre o guia. A barra entre o editor e o fluxo aceita arraste e as setas acima e abaixo com foco. Um clique duplo restaura a altura automática.

## Inspeção e edição

| Ação | Resultado |
| --- | --- |
| Clicar no nome de uma tag ou na guia tracejada | Seleciona o intervalo exato do elemento, incluindo abertura e fechamento |
| Ctrl+C ou Cmd+C | Copia o texto do XML original, inclusive quando a projeção estiver indentada |
| Menu de três pontos → Copiar bloco formatado | Copia a apresentação com o recuo |
| Alt+↑, Alt+↓, Alt+Enter | Seleciona pai, volta ao filho ou seleciona o bloco atual no editor Bosque |
| Alt+← ou seta ao lado do número da linha | Alterna o recolhimento do bloco |
| Esc | Fecha o cartão aberto. Se não houver cartão, desfaz a seleção visual |
| Editar | Passa para o texto original editável. Um clique normal volta a posicionar o cursor |
| Inspecionar | Volta à leitura indentada |
| Menu de três pontos → Formatar XML | Solicita uma alteração reversível no documento. Não salva o arquivo por conta própria |
| Resumo | Apresenta o evento, registros filtráveis, conferências e exportação em Excel e PDF |
| Ver evento de origem | Pesquisa entre documentos abertos e arquivos das pastas confiáveis |
| Fluxo de eventos | Mostra relações previstas e permite pesquisar candidatos locais |

As teclas de comando do VS Code são combinações em duas etapas. Pressione Ctrl+K e, em seguida, Ctrl+Alt+X para selecionar um bloco, Ctrl+Alt+P para selecionar o pai ou Ctrl+Alt+O para localizar a origem. Use Cmd em vez de Ctrl no macOS. Os mesmos comandos estão disponíveis na paleta. Use as ações dos painéis se o sistema operacional interceptar alguma combinação.

As guias tracejadas clicáveis, a Foxy, as dicas, os painéis e o fluxo integrado ficam no editor Bosque. No editor nativo, a extensão fornece comandos de seleção e rastreamento, ajuda, símbolos, dicas e dobramento de código para os eventos reconhecidos. O formatador nativo é opcional para evitar conflito com outras extensões. O ícone de raposa na barra de atividades abre as árvores nativas. No modo estreito, use os botões nas extremidades do cabeçalho para mostrar os painéis.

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

Se alterar o validador Java, recompile com `java scripts/Compile.java` em um JDK compatível com o alvo 11. Para gerar metadados suplementares ligados ao pacote XSD, execute `npm run catalog -- pasta-xsd "revisão" AAAA-MM-DD ambiente leiaute.html tabelas.html regras.html` após a compilação. Use uma pasta nova a cada revisão. A rotina lê os XSD, registra os hashes e gera `catalogo.json`. O importador HTML incorpora descrições que consegue associar sem ambiguidade por nome e grupo pai. Tabelas e regras sem associação ficam no inventário de fontes, para revisão manual. É possível fornecer um JSON suplementar com os mapas `eventos` e `campos` ligados por namespace e caminho. Confira as diferenças antes de trocar de versão.

Para acrescentar um evento, atualize o mapa em `src/domain.ts`, a extração por caminho, as relações e os testes. Os recursos do editor são compartilhados. O relatório e a matriz do código-fonte detalham a cobertura desta versão.

### Perfil isolado no Windows

Com o comando `code` disponível, o script `scripts/Testar-Vsix.ps1` instala o pacote em um diretório temporário de usuário e extensões, confirma a versão presente e abre a pasta de exemplos. Ele não modifica o perfil habitual nem remove dados pessoais. O script do código-fonte aceita o caminho do pacote pelo parâmetro `-Pacote`. A instalação por esse perfil é opcional.
