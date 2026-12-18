# Entender um XML com o Bosque 0.5.0

A ficha do campo parte da ocorrência selecionada. O nome técnico, a descrição em português e as informações de preenchimento dependem do evento, do namespace e da sequência de grupos até o campo. No S-1210 com dois pagamentos, o botão de demonstrativo do segundo pagamento leva ao identificador do segundo bloco.

## Conferir antes de abrir o código

![Resumo da versão 0.5.0 em execução](Resumo.png)

O pagamento selecionado representa R$ 1.559,37 dos R$ 7.587,29 declarados no exemplo. O topo mostra o evento completo e o painel lateral acompanha a seleção. Ao buscar “Demonstrativo 2”, a lista passa a indicar 1/2 e o total permanece igual. Selecione o olho para ocultar os valores ou o funil para limitar a origem.

Selecione **Ver trecho no XML** para destacar a ocorrência completa. Ao voltar ao Resumo, a seleção inicial acompanha a posição no XML. Para conferir o demonstrativo correspondente em outro arquivo, clique em **Abrir S-1200**. Na demonstração, use **Voltar** para retomar o S-1210. No VS Code, a busca entre arquivos requer uma pasta confiável.

O resultado de **Validação XSD** fica pendente até que um pacote compatível seja escolhido e a validação seja executada. Os resultados exibidos ao lado das datas e dos demonstrativos são conferências locais. Quando há vários eventos, o estado do XSD vale para o documento inteiro.

## Cartão de consulta

Clique no atributo ou em um elemento com valor no modo de inspeção. O nome em amarelo indica a origem do cartão. Para uma comparação, fixe o cartão pelo alfinete e mova-o pelo cabeçalho. Clicar em outro campo atualiza a ficha lateral sem substituir a consulta fixada. Ao mudar o arquivo, editar ou alternar para Resumo, a consulta se fecha.

**Copiar Id** copia a chave original, inclusive a inscrição mascarada na tela. **Copiar valor** copia o conteúdo do campo. A seleção de blocos e a cópia do XML original por Ctrl+C continuam disponíveis em separado.

![Cartão do identificador em um S-1210 com dados sintéticos](Cartao-Id.png)

## Um roteiro de leitura

1. Abra `dados/edicao/S1210_uma_linha.xml` e escolha **Abrir no Bosque**.
2. Clique em `xmlns`. Confira o tipo de evento e a família de leiaute. Clique no atributo `Id` para ver a geração, a sequência e a comparação com a inscrição.
3. Clique em `tpAmb`. O valor 2 indica produção restrita. O arquivo não traz prova de envio ao governo.
4. Clique em `tpPgto` no segundo pagamento. O código 1 indica a remuneração do S-1200. Escolha **Ver detalhes** e use as ligações para conferir `perRef`, `ideDmDev` e `dtPgto` do mesmo pagamento.
5. Em `vrLiq`, abra **Ver detalhes** e confira R$ 1.559,37 e o total declarado de R$ 7.587,29. Para conferir a composição, abra o demonstrativo de origem e revise proventos e descontos. Os exemplos são reduzidos e usam identificadores sintéticos.
6. Clique em uma guia tracejada para selecionar um grupo. Em **Ficha do grupo**, confira chaves e filhos. Use as seções de códigos, formato e regras para aprofundar a análise.

## O que acompanha a instalação

A base editorial usa os [leiautes S-1.3 consolidados até a NT 05/2025](https://www.gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-v-s-1-3-cons-nt-05-2025), o [anexo de tabelas](https://www.gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-v-s-1-3-cons-nt-05-2025/tabelas.html) e o [anexo de regras](https://www.gov.br/esocial/pt-br/documentacao-tecnica/leiautes-esocial-v-s-1-3-cons-nt-05-2025/regras.html).

| Item | Cobertura local | Como interpretar |
| --- | --- | --- |
| Eventos | 50 | Nome e tipo, com detalhamento adicional para pagamentos |
| Caminhos | 2.736 | 698 grupos, 1.929 elementos de dados e 109 caminhos de atributos. A raiz XML e o namespace têm tratamento próprio |
| Nomes | 863 rótulos de campos e grupos | O mesmo nome pode aparecer em vários eventos |
| Códigos enumerados | 2.651 combinações de caminho e valor | A contagem inclui repetições em caminhos diferentes e exclui listas externas |
| Regras | 118 identificadores com orientação de conferência | As notas resumem o que conferir. A execução de cada regra pelo governo pode utilizar outros eventos e cadastros |
| Tabelas | 29 referências | Índices parciais e vigências quando disponíveis. As tabelas de compatibilidade entre diversas colunas não são simuladas como uma lista simples |
| Tabelas com rótulos de folha | 01, 03, 08, 19 e 21 | Categoria, natureza da rubrica, classificação tributária, motivo de desligamento e incidência de IRRF. A existência de um código histórico não garante sua vigência |

A base está em `vendor/leiaute.json` e `vendor/codigos.json`. As orientações de regra ficam em `src/knowledge.ts`. O interpretador em `media/explain.js` é comum ao editor Bosque e à ajuda ao passar o mouse no editor de texto. O painel completo oferece informações adicionais. Quando falta uma definição do valor, mantém o conteúdo declarado e informa a limitação. Em caminhos sem correspondência, não transfere a definição de outro grupo.

## Como a ficha interpreta o valor

| Campo | O que pode ser apurado localmente | Informação adicional necessária |
| --- | --- | --- |
| Id | Componentes da chave e comparação com o declarante | Recibo para comprovar recepção |
| indRetif e nrRecibo | Intenção de corrigir um envio e presença da referência | Histórico de exclusões e retificações |
| tpPgto, perRef e ideDmDev | Origem indicada e demonstrativo associado | XML de origem para comprovar a correspondência |
| vrLiq | Valor por pagamento e soma dos líquidos | Memória de cálculo da folha |
| natRubr, tpRubr e codIncIRRF | Natureza, tipo e tratamento declarado no S-1010 | Parametrização e enquadramento da verba na vigência |
| valor no S-5002 | O código tpInfoIR do mesmo grupo distingue rendimento, retenção e outras parcelas | Eventos de origem para reconciliar valores |
| tpValor | A leitura muda entre a base previdenciária do S-5001 e o FGTS do S-5003 | Composição por rubrica e competência |

## Atualizações

O [portal de documentação técnica](https://www.gov.br/esocial/pt-br/documentacao-tecnica) publica separadamente o manual, os leiautes e os esquemas XSD. A versão do sistema em `verProc` e o namespace do XML não determinam uma nota técnica. Confirme a referência no rodapé da ficha.

Em uma pasta confiável, use **Atualizar documentação do eSocial**. A opção pela rede procura três arquivos públicos da NT 08/2026. A opção pela pasta lê `index.html`, `tabelas.html` e `regras.html` da mesma revisão S-1.3. O importador procura linhas estruturadas nos três documentos, confere marcadores de versão e chaves de controle, verifica cobertura mínima e só então grava uma nova cópia. A leitura extrai texto, sem executar os scripts das páginas. A revisão importada é indicada por nome e um trecho da impressão SHA-256 do conjunto.

Quando a estrutura é reconhecida, as descrições e condições importadas aparecem na ficha, assim como textos de regras e entradas de tabela associados. Uma mudança de estrutura no portal pode impedir a importação ou a associação de parte dos dados. A extensão preserva a referência anterior se a importação falhar. A atualização foi exercitada com HTML simulado. A transferência da NT 08/2026 requer verificação com o portal ao vivo.

Os rótulos e as orientações de negócio continuam editoriais. Os documentos importados fornecem a especificação estrutural ativa. O pacote não reproduz o Manual de Orientação completo nem calcula os tributos devidos. Para o XSD, use **Escolher pasta de esquemas XSD** e a revisão correspondente. A validação de estrutura não garante aceite do eSocial.

## Privacidade

Os pedidos de atualização pela rede usam endereços fixos de documentos do governo. A extensão não anexa dados do XML a esses pedidos. Identificadores sensíveis reconhecidos são mascarados por padrão na ficha. O código XML e a cópia mantêm o conteúdo original. Use dados sintéticos para compartilhar capturas.
