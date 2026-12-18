# Desenvolva a extensão eSocial Explorer para VS Code

Atue como engenheiro de software sênior com experiência em extensões para VS Code, TypeScript, processamento de XML, acessibilidade e folha de pagamento brasileira. Implemente no repositório uma extensão que permita a desenvolvedores e analistas de negócio entender um evento do eSocial, selecionar blocos XML, investigar a origem dos valores e navegar pelos eventos relacionados. Toda a interface, as mensagens e a documentação de uso devem estar em português do Brasil.

Trabalhe diretamente nos arquivos. Leia as instruções do repositório e examine o que já existe antes de alterar qualquer coisa. Se a pasta estiver vazia, inicialize o projeto. Preserve as alterações do usuário. Apresente um plano curto e comece a implementá-lo na mesma execução. Avance até gerar e testar um pacote instalável `.vsix`. Entregue comportamento funcional, código-fonte completo, testes e documentação. Identifique claramente o que conseguiu executar e o que ficou sem verificação.

## 1. Resultado que quero ver

Abra um XML do eSocial recebido em uma única linha, como os armazenados no banco de um ERP de folha. O usuário deve conseguir ler o documento indentado sem modificar o original, identificar o evento, entender uma tag, selecionar seu bloco inteiro e ver a explicação e os valores correspondentes. Deve poder trocar de Código para Resumo e voltar ao mesmo ponto.

Use o S-1210 como caso de referência de ponta a ponta. Implemente um catálogo extensível para a família S-1.3. Reconheça os eventos disponíveis no pacote oficial incorporado e indique o nível de suporte de cada um. Derive a documentação estrutural das fontes versionadas. Escreva regras de negócio específicas conforme o evento. Nunca trate o exemplo como estrutura fixa para os demais arquivos.

Se houver uma imagem de referência, siga a versão mais recente do tema **Bosque**, com a raposa de fones, as guias tracejadas e o primeiro pagamento selecionado. Use a imagem como orientação visual. Recrie a interface com componentes reais. Nenhum botão, árvore, diagrama ou número pode ser uma captura de tela ou um dado fixo.

## 2. Primeira prova funcional obrigatória

Faça esta prova antes de investir nas ilustrações. Abra o XML da seção 10 e demonstre o comportamento abaixo em uma instância real do VS Code.

1. Clique no nome da primeira tag `<infoPgto>`, no nome do respectivo fechamento ou na linha tracejada que os conecta. Cada um dos três gestos deve produzir a mesma seleção de texto.
2. Selecione do `<` da abertura até o `>` final de `</infoPgto>`, incluindo os dois delimitadores e todos os descendentes. Exclua os espaços anteriores à abertura, a quebra de linha após o fechamento e o segundo pagamento. O fundo da seleção pode ocupar toda a largura das linhas. O texto copiado deve ter os limites exatos.
3. Na versão formatada, realce as linhas **16 a 22** e mostre “7 linhas selecionadas”. Na árvore, destaque somente a primeira ocorrência. No painel, exiba “Pagamento 1 de 2”, “Demonstrativo 1” e “R$ 6.027,92”. Mantenha o total do evento identificado separadamente.
4. Pressione Ctrl+C ou Cmd+C. Cole em um documento vazio e compare o resultado com o trecho original. O texto copiado deve conter todas as tags daquele bloco, sem números de linha, guias, dicas visuais ou conteúdo do irmão.
5. Clique na segunda guia. A seleção deve mudar para as linhas **23 a 29**, demonstrativo 2 e R$ 1.559,37. Clique em `ideBenef`. A seleção deve abranger as linhas **14 a 30**, incluindo os dois pagamentos. Esc deve recolher a seleção sem alterar o XML.
6. Repita com o XML compactado. Os mesmos elementos devem ser selecionáveis sem gravar a formatação. Após navegar, selecionar, copiar e trocar de visão, o arquivo deve continuar idêntico e sem indicação de edição pendente.

Se algum desses comportamentos falhar, corrija a implementação e mantenha um teste de regressão. Pintar o fundo sem criar uma seleção copiável não satisfaz este requisito.

## 3. Interação com o XML

### Guias, seleção e edição

- Desenhe uma guia vertical **tracejada** por nível, no espaço da indentação, com pequenos terminais horizontais na abertura e no fechamento. Use como ponto de partida traços de 5 px e intervalos de 4 px. A guia ativa ganha espessura, contraste e cor de menta. Aumente a área clicável invisível sem interceptar a guia vizinha, o texto ou o controle de recolhimento.
- Resolva o clique pela identidade do nó, profundidade e intervalo. Irmãos homônimos e elementos aninhados com o mesmo nome devem funcionar. Trate atributos multilinha, elementos vazios, namespaces com prefixos e várias tags na mesma linha.
- Ao selecionar exatamente o nome ou a tag inteira no modo de inspeção, expanda para o bloco correspondente. Preserve a seleção livre de valores e atributos, o arraste intencional, a edição de texto e os múltiplos cursores. Não faça a seleção se expandir repetidamente por eventos disparados pelo próprio plugin.
- O modo de inspeção deve vir ativo no editor Bosque. Ofereça uma ação visível para alternar entre inspecionar e editar. No modo de edição, um clique comum posiciona o cursor. Mantenha o clique na guia e o comando “Selecionar bloco XML”. Permita navegar para o elemento pai, voltar ao filho anterior e recolher ou expandir blocos usando o teclado.
- Atualize em conjunto o destaque, o caminho hierárquico, o painel, a árvore, o resumo e a barra de status. Revele o nó sem roubar o foco ou saltar a rolagem a cada movimento. Em uma árvore incompleta, selecione apenas intervalos confiáveis e explique o erro local.
- Diferencie a área real do texto das linhas visuais quebradas. Teste zoom, rolagem, abas, indentação por espaços, linhas longas, blocos recolhidos e edição com a janela dividida.

### Formatação segura

- Ofereça “Visualizar indentado”, “Formatar XML” e “Copiar bloco formatado”. A visualização pode projetar quebras de linha e recuos sobre uma cópia em memória. Mantenha um mapa bidirecional entre intervalos do original e da projeção. Mostre quando a visão for formatada apenas para leitura.
- Ao copiar normalmente uma seleção de bloco, use o recorte do texto-fonte. Ao copiar formatado, use a projeção. Informe quando o trecho depender de namespaces herdados. Não injete declarações no recorte exato.
- Para alterar o documento, use uma ação explícita e reversível. Respeite as opções de recuo do VS Code, com quatro espaços como referência, `tabSize`, `insertSpaces` e as quebras de linha do arquivo. Preserve declaração, codificação, BOM quando aplicável, atributos, prefixos, entidades, comentários, CDATA, instruções de processamento, conteúdo misto, espaços significativos e `xml:space="preserve"`. Em caso de dúvida, preserve o trecho e avise.
- Não reformate ao abrir. Em XML assinado, reconheça XMLDSig pelo namespace e pelo elemento, inclusive com prefixo diferente de `ds`. Evite alteração automática de conteúdo assinado ou formatação no salvamento. Avise que uma edição pode invalidar a assinatura e ofereça uma cópia de trabalho separada. Detectar uma assinatura não é verificar sua validade criptográfica.

## 4. Identidade visual e distribuição da tela

A experiência deve ser acolhedora e legível durante análises longas. O código é o foco central. Aplique o tema Bosque na interface própria e ofereça um tema opcional para o VS Code. Respeite o tema escolhido pelo usuário fora da extensão. A direção final substitui as cores do Atom One Dark das primeiras ideias.

| Uso | Cor de referência |
| --- | --- |
| Editor verde-petróleo | `#203134` |
| Painéis verde-floresta | `#19292C` |
| Nomes das tags em verde-menta | `#90D6BB` |
| Valores e números em damasco | `#F3C68D` |
| Texto principal em branco suave | `#E4EAE2` |
| Explicações e guias secundárias | `#A3BBB9` |
| Fundo do bloco selecionado | `#2F5965` |
| Guia ativa em menta | `#63E6C3` |

- **Esquerda.** Mostre duas árvores recolhíveis, “Eventos relacionados” e “Estrutura XML”. Inclua texto curto, ícones discretos, busca e destaque sincronizado. Na árvore XML, diferencie “Pagamento 1 · Demonstrativo 1” e “Pagamento 2 · Demonstrativo 2”. A seleção de um item navega para o nó no documento.
- **Centro.** Exiba a aba do arquivo, o caminho do elemento, o alternador “Código / Resumo”, os números de linha e o XML. Realce nomes de tags de abertura e fechamento com a mesma cor e peso, como palavras reservadas. Diferencie sinais, atributos, aspas, valores, comentários e erros. Use fonte monoespaçada do editor. Ofereça dicas curtas ao lado dos campos, sem alterar ou encobrir o texto.
- **Direita.** Mostre o “Guia eSocial” com evento, nome, categoria, versão, ambiente, competência, valores, explicação da seleção, “Ver evento de origem” e “Abrir leiaute oficial”. Distinga “Total do evento” de “Valor selecionado”. Oculte campos sem pertinência para o evento atual. Em tela estreita permita recolher o guia ou abri-lo por uma aba.
- **Parte inferior.** Apresente o “Fluxo de eventos”, com setas, legenda, detalhes ao focar e alternativa textual navegável. Inclua uma barra de status discreta com o estado da seleção e da validação. Deixe o usuário redimensionar ou recolher áreas.
- **Foxy.** Crie uma ilustração original local de uma raposa simpática de fones, com notebook e caneca, diante de uma floresta ao luar. Restrinja-a ao cabeçalho do guia. Preveja estados discretos de leitura, análise, atenção, sucesso e repouso. Ofereça opção de ocultá-la. Nenhuma animação contínua ou informação transmitida só pela expressão.
- Teste contraste, alto contraste, zoom, teclado, foco visível e leitor de tela. Respeite redução de movimento. Ícones, texto e formas devem complementar as cores. Priorize legibilidade em 1366 × 768 e 1920 × 1080. Não force a posição das barras nativas ou a configuração global do VS Code.

## 5. Entendimento do eSocial e ajuda contextual

Mantenha um catálogo local versionado. Detecte a família do leiaute pelo namespace e identifique o evento pelo nome local do elemento. Considere o contexto completo quando houver envelope, lote, retorno, múltiplos eventos ou namespaces diferentes no mesmo arquivo. Arquivos com nome arbitrário devem funcionar. A raiz `eSocial` sozinha ou uma tag com nome parecido não basta para classificar um documento.

Registre por versão as fontes oficiais, a revisão da nota técnica, o pacote XSD, a vigência, o ambiente, a data de obtenção e o hash do pacote. O namespace pode permanecer igual entre revisões. Não escolha uma revisão só pelo mês da folha ou pelo namespace. Permita selecionar o pacote aplicável e mostre qual foi usado. Na ausência de evidência suficiente, indique a incerteza.

Implemente uma rotina reprodutível para importar os leiautes, tabelas, regras e XSD oficiais. Siga as condições de distribuição dos arquivos. Mantenha as explicações editoriais separadas do material gerado. Documente como atualizar o catálogo e revisar diferenças. Se uma referência estiver indisponível, entregue as funções independentes, descreva a lacuna e forneça um caminho de importação local. Não invente regras, tamanhos, ocorrências, obrigatoriedade, datas de vigência ou links.

Para cada grupo, tag e atributo, resolva o significado pela combinação de versão, evento, caminho e namespace. Ao passar o mouse, mostre uma explicação curta. Ao selecionar, mostre no guia os dados disponíveis.

- Nome técnico, descrição em linguagem de negócio, finalidade, grupo pai e caminho completo.
- Tipo, formato, limites, casas decimais, quantidade mínima e máxima de ocorrências e condição de preenchimento. Diferencie obrigação, proibição e condição dependente de outro campo.
- Valor original, interpretação no documento, códigos possíveis e exemplo. Preserve zeros à esquerda e identificadores textuais.
- Eventos relacionados, regra aplicável, origem oficial e link para o trecho exato quando houver âncora verificada.
- Se faltar documentação, exiba “Descrição indisponível para esta versão”. Ofereça detalhes técnicos sob demanda, sem sobrecarregar a explicação inicial.

### Exemplo obrigatório para o S-1210

Identifique `evtPgtos` como **S-1210 — Pagamentos de Rendimentos do Trabalho**, evento periódico. Explique que informa pagamentos ao beneficiário. No exemplo, informe setembro de 2026, ambiente de produção restrita e dois pagamentos em 05/09/2026. Cubra todos os elementos e atributos da amostra, inclusive `xmlns`, `Id`, `ideEvento`, `indRetif`, `tpAmb`, `procEmi`, `verProc`, `ideEmpregador`, `tpInsc`, `nrInsc`, `ideBenef` e `cpfBenef`.

| Campo | Explicação que o usuário deve receber |
| --- | --- |
| `perApur` | Mês de apuração dos pagamentos, que pode diferir do mês de transmissão. |
| `infoPgto` | Bloco com os dados de um pagamento. Mostre sua posição entre as ocorrências do beneficiário. |
| `dtPgto` | Data em que o beneficiário recebeu o pagamento. |
| `tpPgto` | Tipo de pagamento que indica qual evento contém o demonstrativo de origem. |
| `perRef` | Período de referência do demonstrativo original. Pode ser diferente do mês do pagamento. |
| `ideDmDev` | Identificador que permite localizar o demonstrativo no evento de origem. |
| `vrLiq` | Valor líquido informado para aquele pagamento. Diferencie o líquido do imposto retido. |

No modo Resumo, apresente a lista de pagamentos com data, tipo, referência, identificador e valor. Use formatação monetária brasileira. Calcule com centavos inteiros ou biblioteca decimal exata, sem somar com ponto flutuante binário. Preserve o valor original do XML. Diferencie zero, ausência e valor inválido. Identifique totais parciais e a quantidade de itens não computados. Não some o mesmo lançamento duas vezes por estar presente na árvore e no índice de origem. Não elimine ocorrências reais apenas por terem o mesmo valor.

## 6. Árvore de eventos, rastreamento e fluxograma

Para cada ocorrência de `infoPgto`, determine a origem prevista pelo campo `tpPgto`. Use esta tabela de referência para S-1.3 e confirme as regras na revisão incorporada.

| Código | Evento | Significado |
| --- | --- | --- |
| 1 | S-1200 | Remuneração de trabalhador vinculado ao RGPS |
| 2 | S-2299 | Verbas rescisórias de desligamento |
| 3 | S-2399 | Verbas de término de trabalhador sem vínculo de emprego ou estatutário |
| 4 | S-1202 | Remuneração de servidor vinculado ao RPPS |
| 5 | S-1207 | Benefícios de entes públicos |

Construa árvore e fluxograma a partir do mesmo conjunto de nós e relações tipadas. Diferencie pré-requisito, origem do demonstrativo, evento aberto, etapa posterior e retorno gerado pelo eSocial. Na amostra com dois pagamentos de tipo 1, use o seguinte recorte do processo. Recalcule o grafo para cada documento e seleção.

```mermaid
flowchart LR
    A["S-1000 · Empregador"] -->|cadastro| B["S-1200 · Remuneração"]
    B -->|demonstrativos 1 e 2| C["S-1210 · Pagamentos"]
    C -->|etapa posterior do período| D["S-1299 · Fechamento"]
    C -->|retorno após aceite| E["S-5002 · IRRF individual"]
    D -->|retorno após fechamento| F["S-5012 · IRRF consolidado"]
```

- Mostre “Antes do pagamento”, “Evento atual”, “Fechamento” e “Outras origens possíveis”. Destaque o caminho selecionado. Se houver tipos distintos, mostre as origens efetivamente indicadas e os demonstrativos de cada uma. Mantenha as alternativas não usadas recolhidas.
- O S-1000 é um cadastro prévio. O S-1299 representa o fechamento do período após os eventos aplicáveis. O diagrama é uma visão simplificada do processo. Não conclua que o S-1210 gera o S-1299, que todo empregador deve enviar todos os tipos de remuneração ou que o arquivo aberto comprova a transmissão.
- No fluxo de IRRF, o S-5002 é retorno do processamento do S-1210 e o S-5012 é retorno do fechamento S-1299. Use setas separadas. Não represente totalizadores como envios manuais. Em outros fluxos, inclua retornos de contribuição previdenciária e FGTS somente quando documentados para aquele evento. Para reabertura, retificação e exclusão, apresente ramificações quando o contexto as justificar.
- Exiba estados distintos como “Previsto pelo leiaute”, “Arquivo localizado”, “Várias correspondências”, “Não localizado no escopo” e “Retorno localizado”. Não marque como aceito ou rejeitado sem evidência explícita do retorno correspondente. A ausência de arquivo local, por si só, não indica erro fiscal.
- Ao escolher “Ver evento de origem”, procure nos documentos abertos e nas pastas autorizadas. Compare ambiente, tipo e número de inscrição do empregador, CPF do trabalhador ou beneficiário, tipo de evento, período de referência e `ideDmDev`. Use o caminho de identificação e a regra temporal próprios de cada origem, inclusive desligamentos, 13º e períodos anteriores quando aplicáveis. Não confunda `perApur` do pagamento, `perRef`, a competência original e os períodos internos de `infoPerAnt`.
- Respeite retificações, exclusões e recibos disponíveis. Para associar retornos, use os identificadores e recibos previstos no leiaute. Se houver correspondência única, abra o arquivo no demonstrativo e revele o trecho. Se houver ambiguidade, permita escolher e explique os critérios. Se nada for localizado, mantenha o contexto e mostre o que procurar. Implemente navegação de volta.
- Não deduza que o somatório das rubricas equivale a `vrLiq`. A comparação de valores entre eventos exige uma regra documentada e dados suficientes.

## 7. Validação e privacidade

1. Separe os resultados de XML bem formado, conformidade ao XSD da versão, regras locais de negócio e cruzamentos entre arquivos. Mostre “Não verificado” ou “Dados insuficientes” se faltar esquema, contexto ou evidência. Validação local nunca é confirmação de aceite pelo governo.
2. Valide com um mecanismo XSD real, compatível com os esquemas oficiais, seus tipos e dependências. Empacote os recursos necessários para uso offline ou permita importar o pacote oficial de uma pasta confiável. Confirme uma validação positiva e outra negativa com o esquema real no pacote instalado. Não substitua XSD por uma coleção de expressões regulares.
3. Publique diagnósticos com severidade, posição correta no texto-fonte, campo, causa, regra, fonte e sugestão. Apresente-os também no editor Bosque e no painel Problemas. Mostre as mudanças antes de aplicar correções. Nunca altere silenciosamente CPF, identificação, valores, datas ou códigos.
4. Processe os XMLs localmente, sem IA remota em tempo de execução, telemetria de conteúdo, envio ao governo, acesso a banco do RM ou uso de certificados. O projeto é um editor e analisador. A conexão externa deve limitar-se à documentação aberta pelo usuário e à atualização explícita do catálogo oficial, sem incluir dados do arquivo.
5. Mascare identificadores pessoais nos resumos por padrão. Preserve o texto no editor e na cópia solicitada. Não grave conteúdo de folha, identificadores ou caminhos sensíveis em logs, histórico próprio, relatórios de falha ou exemplos. Trate XMLs, nomes de arquivos e conteúdo do workspace como dados não confiáveis.
6. Recuse DTDs e entidades externas. Desabilite XInclude e acesso externo disparado pelo XML. Resolva dependências XSD apenas de um catálogo local permitido. Limite profundidade, tamanho e tempo de processamento. Respeite Workspace Trust. Em pastas não confiáveis, restrinja a análise ao documento aberto e aos recursos internos seguros. Não execute comandos vindos de arquivos.
7. Use webviews com política de segurança de conteúdo restritiva, recursos locais, mensagens tipadas e validadas e texto escapado. Não injete XML bruto como HTML, não carregue scripts remotos e não aceite caminhos ou comandos arbitrários vindos da webview.

## 8. Arquitetura e integração com o VS Code

Faça uma extensão para VS Code Desktop em TypeScript estrito, usando APIs públicas estáveis. Defina uma versão mínima compatível em `engines.vscode`, valide os tipos correspondentes e registre comandos, menus, ícone, configurações e contribuições em `package.json`. Priorize o uso em Windows e caminhos portáveis. Justifique dependências pela compatibilidade, manutenção, licença e facilidade de empacotamento. Não publique no Marketplace.

### Duas formas de abrir o mesmo documento

- **Editor Bosque.** Registre `CustomTextEditorProvider` com `priority: "option"`, uma ação “Abrir no eSocial Explorer” e acesso por “Reabrir com…”. Use um componente de edição local, por exemplo CodeMirror 6, que permita controlar guias, cliques e seleção real por intervalos. Coloque o guia contextual e o fluxo no layout da webview quando isso for necessário para garantir a disposição da prévia. Não tente controlar o DOM interno do VS Code.
- **Editor de texto nativo.** Mantenha o uso normal dos XMLs. Ofereça comando de seleção de bloco e de elemento pai, navegação, dicas, diagnósticos, símbolos, folding e formatação conforme a API permitir. Use provedores como `HoverProvider`, `SelectionRangeProvider`, `DocumentSymbolProvider`, `InlayHintsProvider` e `DocumentFormattingEditProvider` onde adequados. Evite competir com outros formatadores e provedores de XML. Documente as diferenças dos dois modos. Não presuma que uma decoração nativa forneça um evento de clique por guia.
- **Estado compartilhado.** Use o `TextDocument` do VS Code como fonte de verdade. Ao editar na webview, envie alterações mínimas com a versão de origem, aplique `WorkspaceEdit` e sincronize mudanças externas, salvamento, desfazer e refazer. Trate edições rápidas, alterações simultâneas e duas visualizações do mesmo documento. Evite ecos de mensagens, perda do cursor, duplicação do histórico e sobrescrita por uma análise antiga. Não grave o arquivo diretamente pelo sistema de arquivos.
- **Árvores.** Use `TreeDataProvider` para “Estrutura XML” e “Eventos relacionados”. Compartilhe o modelo com o resumo e o diagrama. Determine o documento ativo também ao focar o editor personalizado. Se o usuário abrir XML comum, não exiba dados residuais do evento anterior.

### Modelo e processamento

- Separe o código em módulos pequenos de domínio, casos de uso, adaptadores de XML/XSD e catálogo, integração com VS Code e apresentação. Use princípios SOLID e objetos de valor para dinheiro, períodos, identificação e intervalos quando úteis. Mantenha o domínio testável sem importar `vscode`.
- Use um analisador de XML com posições confiáveis e uma representação que preserve o texto-fonte. Mantenha por nó o nome qualificado, namespace resolvido, atributos, pai, filhos, índice da ocorrência e intervalos da abertura, conteúdo, fechamento e elemento completo. Padronize intervalos com fim exclusivo em unidades UTF-16, como no VS Code. Converta offsets de bytes se a biblioteca usar outra unidade. Evite expressões regulares como parser principal.
- Separe a análise tolerante durante a digitação da validação estrita. Reutilize o resultado por URI e versão. Aplique cancelamento e atraso curto configurável. Para arquivos grandes, mova trabalho pesado para fora da thread de interação e renderize apenas a região necessária. Atualize o índice local ao criar, editar, renomear ou remover arquivos. Respeite múltiplas raízes, arquivos abertos sem salvar e pastas excluídas. Libere listeners, observadores, workers e caches ao fechar.
- Disponibilize comandos localizados para abrir o editor, alternar visão, selecionar bloco ou pai, copiar formatado, formatar, validar, localizar origem, voltar, mostrar o fluxo e abrir a documentação. Use condições de contexto e atalhos configuráveis. Preserve os atalhos normais de copiar, colar, desfazer e salvar.
- Permita configurar guias, recuo, modo de seleção, explicações ao lado das tags, mascote, movimento, mascaramento, tamanho máximo, pasta do catálogo e escopo de busca. Não modifique configurações globais sem ação explícita.

## 9. Ordem de entrega

Implemente em etapas executáveis. Ao concluir cada uma, rode os testes pertinentes, corrija as falhas e prossiga. Não pare após criar o projeto ou reproduzir a aparência.

1. Abra o S-1210 real de teste no editor personalizado, implemente análise posicional, guias e a prova da seção 2.
2. Finalize edição, sincronização, formatação, segurança de documentos assinados e comandos no editor nativo.
3. Integre o catálogo, as explicações, o tema Bosque, a Foxy, as árvores e o resumo financeiro.
4. Implemente a navegação entre arquivos, o fluxograma dinâmico e os diagnósticos XML, XSD e de negócio. Amplie o catálogo para os eventos do pacote oficial e registre a cobertura alcançada.
5. Valide acessibilidade, privacidade, desempenho, instalação e funcionamento offline. Empacote a extensão e confira o conteúdo do VSIX.

## 10. XML de referência e resultados esperados

Este XML é sintético, sem assinatura e com CPF deliberadamente fictício. Use-o para interface, seleção e cálculo. Não o apresente como exemplo de aprovação no XSD, validação cadastral ou transmissão. Para validar XSD, providencie casos apropriados à revisão escolhida. A primeira linha do XML é a linha 1.

```xml
<eSocial xmlns="http://www.esocial.gov.br/schema/evt/evtPgtos/v_S_01_03_00">
    <evtPgtos Id="ID1123456780000002026090512000000001">
        <ideEvento>
            <indRetif>1</indRetif>
            <perApur>2026-09</perApur>
            <tpAmb>2</tpAmb>
            <procEmi>1</procEmi>
            <verProc>12.1.2702.1</verProc>
        </ideEvento>
        <ideEmpregador>
            <tpInsc>1</tpInsc>
            <nrInsc>12345678</nrInsc>
        </ideEmpregador>
        <ideBenef>
            <cpfBenef>00000000000</cpfBenef>
            <infoPgto>
                <dtPgto>2026-09-05</dtPgto>
                <tpPgto>1</tpPgto>
                <perRef>2026-09</perRef>
                <ideDmDev>1</ideDmDev>
                <vrLiq>6027.92</vrLiq>
            </infoPgto>
            <infoPgto>
                <dtPgto>2026-09-05</dtPgto>
                <tpPgto>1</tpPgto>
                <perRef>2026-09</perRef>
                <ideDmDev>2</ideDmDev>
                <vrLiq>1559.37</vrLiq>
            </infoPgto>
        </ideBenef>
    </evtPgtos>
</eSocial>
```

Gere também a entrada de uma linha removendo apenas o recuo e as quebras entre elementos deste exemplo. Se o pacote de apoio estiver disponível, use `dados/edicao`, `dados/vinculos`, `dados/diagnosticos` e `dados/selecao-esperada.json`. As pastas representam cenários separados. Teste cada escopo isoladamente. Não dependa desses arquivos para o funcionamento da extensão em produção.

| Verificação | Resultado esperado |
| --- | --- |
| Primeiro pagamento | 05/09/2026, tipo 1, demonstrativo 1, R$ 6.027,92 |
| Segundo pagamento | 05/09/2026, tipo 1, demonstrativo 2, R$ 1.559,37 |
| Total líquido | 758729 centavos, exibidos como R$ 7.587,29 |
| Origem prevista | S-1200, período de referência 2026-09, dois demonstrativos distintos |
| Apenas o XML acima aberto sem outras fontes | Origem prevista, sem comprovação de arquivo localizado ou retorno aceito |
| Segunda ocorrência selecionada | Nenhum caractere da primeira ocorrência na cópia |
| XML compactado e visualizado | Mesma interpretação e conteúdo original preservado |

## 11. Testes e definição de pronto

Automatize as regras de domínio, os intervalos de texto e os cálculos. Execute testes de integração com o VS Code Extension Development Host usando `@vscode/test-cli` e `@vscode/test-electron` ou solução equivalente. Teste o componente visual com eventos reais de ponteiro e teclado, inclusive o clique no meio e nas extremidades de uma guia. Confira a seleção produzida e o conteúdo copiado. Testes apenas sobre a árvore sintática não demonstram que o clique funciona.

Cubra no mínimo os cenários abaixo.

- Arquivo de uma linha, LF e CRLF, BOM, caractere fora do plano básico antes do bloco, prefixos de namespace, atributos quebrados, comentário contendo tags falsas, CDATA, entidades, conteúdo misto, tag vazia, irmãos iguais e aninhamento homônimo. Documento parcial durante edição e fechamento ausente.
- Seleção pelo início, fim, guia, árvore e teclado. Verificação de seleção manual, modo de edição, Ctrl+C, Esc, undo/redo, edições concorrentes, alternância entre arquivos e múltiplas janelas do mesmo documento. Formatar duas vezes deve produzir o mesmo resultado.
- Cinco tipos de pagamento, origens mistas, código desconhecido, referência de outro mês, identificadores com zero inicial, valor zero, campo ausente, decimal inválido e grupo sem pagamentos quando permitido. Faça cálculos exatos. Evite mostrar zero em lugar de falha.
- Vínculo único, inexistente e ambíguo. Mesmo identificador com CPF, empregador, ambiente ou período diferente. Retificação, exclusão, envelopes, retorno sem o evento original e arquivo de origem sem evidência de aceite.
- Pacote XSD real compatível e incompatível, ausência de pacote, assinatura presente, arquivo comum sem relação com o eSocial, entrada com referências externas bloqueadas, pastas não confiáveis e ausência de dados pessoais nos logs.
- Teste arquivos pequenos e grandes, inclusive uma linha extensa. Registre máquina, tamanhos, tempo de abertura, latência de seleção, uso de memória e limitações. Valide o layout com zoom e janelas estreitas. Faça uma verificação manual registrada caso um gesto não possa ser automatizado.

### Entregáveis

- Código organizado e executável, dependências travadas, recursos visuais locais, catálogo e rotina de atualização, configurações de desenvolvimento para F5 e exemplos sintéticos.
- Scripts reproduzíveis de instalação, verificação de tipos, lint, compilação, testes unitários, integração, teste de interface e empacotamento. Use `@vscode/vsce` para gerar o VSIX. Inspecione o pacote e instale-o em um perfil de testes limpo, sem publicar nem alterar o perfil pessoal do usuário.
- README em português com instalação, modo de uso, comandos, atalhos, importação das fontes, privacidade, diferença entre os editores, solução de problemas e instruções para acrescentar um evento. Inclua uma matriz por evento distinguindo reconhecimento, documentação, resumo, rastreamento, XSD e regras de negócio.
- Relatório final curto com caminhos dos arquivos, localização do VSIX, comandos realmente executados e resultados. Informe testes não realizados, limitações, origem das regras e cobertura do catálogo. Não declare concluído um recurso simulado ou não verificado. Se o ambiente bloquear uma parte, continue as etapas independentes e documente o bloqueio específico.

## 12. Fontes de consulta

Use as fontes primárias abaixo. Confirme a revisão aplicável ao exemplo e à instalação. Para mudanças posteriores, mantenha a rastreabilidade até a fonte oficial e seus testes.

- [eSocial · documentação técnica, MOS, leiautes, tabelas, notas e esquemas XSD](https://www.gov.br/esocial/pt-br/documentacao-tecnica)
- [eSocial · versões anteriores para arquivos históricos](https://www.gov.br/esocial/pt-br/documentacao-tecnica/versoes-anteriores-da-documentacao-tecnica)
- [eSocial · Manual Web Geral](https://www.gov.br/esocial/pt-br/empresas/manual-web-geral)
- [VS Code · editores personalizados](https://code.visualstudio.com/api/extension-guides/custom-editors) e [API estável](https://code.visualstudio.com/api/references/vscode-api)
- [VS Code · webviews](https://code.visualstudio.com/api/extension-guides/webview), [árvores](https://code.visualstudio.com/api/extension-guides/tree-view) e [recursos de linguagem](https://code.visualstudio.com/api/language-extensions/programmatic-language-features)
- [VS Code · Workspace Trust](https://code.visualstudio.com/api/extension-guides/workspace-trust), [testes](https://code.visualstudio.com/api/working-with-extensions/testing-extension) e [empacotamento](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
- [W3C · assinaturas XML](https://www.w3.org/TR/xmldsig-core1/) e [OWASP · processamento seguro de XML](https://cheatsheetseries.owasp.org/cheatsheets/XML_External_Entity_Prevention_Cheat_Sheet.html)
