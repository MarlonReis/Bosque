# Matriz de cobertura da versão 0.5.0

O catálogo editorial associa 50 nomes de elemento e namespace a códigos. O teste de reconhecimento utiliza eventos mínimos sintéticos. A presença de um código nesta lista não comprova conformidade oficial. O catálogo complementar aceita campos e rótulos vinculados a um pacote importado.

Todos os tipos utilizam o mesmo leitor, a árvore estrutural, a seleção e os diagnósticos de sintaxe. A coluna XSD indica a necessidade de pacote compatível e Java. A coluna “Resumo” indica a visão usada quando os grupos relevantes aparecem no XML S-1.3. Sem esses grupos, o resumo lista os campos preenchidos. A ajuda por caminho cobre a estrutura S-1.3 da NT 05/2025. O detalhe das explicações varia por campo. A coluna de regras específicas se refere a conferências automáticas. As notas de leitura das regras aparecem também onde não há validador específico. Veja [o guia contextual](Guia.md).

| Evento | Elemento | Finalidade | Ajuda | Resumo | Relações e rastreamento | XSD | Regras específicas |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-1000 | evtInfoEmpregador | Informações do Empregador | Por caminho | Campos do evento | Cadastro previsto | Importar | Sem validador específico |
| S-1005 | evtTabEstab | Estabelecimentos e obras | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1010 | evtTabRubrica | Tabela de rubricas | Por caminho | Classificação e incidências | Identificação e árvore | Importar | Sem validador específico |
| S-1020 | evtTabLotacao | Lotações tributárias | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1070 | evtTabProcesso | Processos administrativos e judiciais | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1200 | evtRemun | Remuneração de trabalhador do RGPS | Por caminho | Itens de remuneração | Origem de demonstrativo para S-1210 | Importar | Chaves de origem |
| S-1202 | evtRmnRPPS | Remuneração de servidor do RPPS | Por caminho | Itens de remuneração | Origem de demonstrativo para S-1210 | Importar | Chaves de origem |
| S-1207 | evtBenPrRP | Benefícios de entes públicos | Por caminho | Itens de remuneração | Origem de demonstrativo para S-1210 | Importar | Chaves de origem |
| S-1210 | evtPgtos | Pagamentos de Rendimentos do Trabalho | Por caminho e por pagamento | Pagamentos e total líquido | Rastreia as cinco origens e pesquisa candidatos de retorno | Importar | Datas, valor, origem, referência e recibo de retificação |
| S-1260 | evtComProd | Comercialização da produção rural | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1270 | evtContratAvNP | Avulsos não portuários | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1280 | evtInfoComplPer | Informações complementares aos eventos periódicos | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-1298 | evtReabreEvPer | Reabertura dos eventos periódicos | Por caminho | Campos do evento | Reabertura e novo fechamento | Importar | Sem validador específico |
| S-1299 | evtFechaEvPer | Fechamento dos eventos periódicos | Por caminho | Campos do evento | Retornos previstos do fechamento | Importar | Sem validador específico |
| S-2190 | evtAdmPrelim | Registro preliminar de trabalhador | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2200 | evtAdmissao | Admissão e cadastramento do vínculo | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2205 | evtAltCadastral | Alteração cadastral | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2206 | evtAltContratual | Alteração contratual | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2210 | evtCAT | Comunicação de acidente de trabalho | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2220 | evtMonit | Monitoramento da saúde | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2221 | evtToxic | Exame toxicológico de motorista profissional | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2230 | evtAfastTemp | Afastamento temporário | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2231 | evtCessao | Cessão ou exercício em outro órgão | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2240 | evtExpRisco | Condições ambientais do trabalho | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2298 | evtReintegr | Reintegração | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2299 | evtDeslig | Desligamento | Por caminho | Itens de remuneração | Origem de demonstrativo para S-1210 | Importar | Chaves de origem |
| S-2300 | evtTSVInicio | Trabalhador sem vínculo · início | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2306 | evtTSVAltContr | Trabalhador sem vínculo · alteração | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2399 | evtTSVTermino | Trabalhador sem vínculo · término | Por caminho | Itens de remuneração | Origem de demonstrativo para S-1210 | Importar | Chaves de origem |
| S-2400 | evtCdBenefIn | Beneficiário de ente público · cadastro | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2405 | evtCdBenefAlt | Beneficiário de ente público · alteração | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2410 | evtCdBenIn | Benefício de ente público · cadastro | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2416 | evtCdBenAlt | Benefício de ente público · alteração | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2418 | evtReativBen | Benefício de ente público · reativação | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2420 | evtCdBenTerm | Benefício de ente público · término | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2500 | evtProcTrab | Processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2501 | evtContProc | Tributos de processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-2555 | evtConsolidContProc | Solicitação de consolidação de tributos de processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-3000 | evtExclusao | Exclusão de eventos | Por caminho | Campos do evento | Referência ao recibo de exclusão | Importar | Sem validador específico |
| S-3500 | evtExcProcTrab | Exclusão de processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-5001 | evtBasesTrab | Contribuições sociais por trabalhador | Por caminho | Bases por tipo | Retorno possível do S-1200 | Importar | Sem validador específico |
| S-5002 | evtIrrfBenef | IRRF por trabalhador | Por caminho | Registros de IRRF | Busca da etapa anterior | Importar | Sem validador específico |
| S-5003 | evtBasesFGTS | FGTS por trabalhador | Por caminho | Campos do evento | Retorno possível do S-1200 | Importar | Sem validador específico |
| S-5011 | evtCS | Contribuições sociais consolidadas | Por caminho | Campos do evento | Busca da etapa anterior | Importar | Sem validador específico |
| S-5012 | evtIrrf | IRRF consolidado | Por caminho | Campos do evento | Busca da etapa anterior | Importar | Sem validador específico |
| S-5013 | evtFGTS | FGTS consolidado | Por caminho | Campos do evento | Busca da etapa anterior | Importar | Sem validador específico |
| S-5501 | evtTribProcTrab | Tributos consolidados de processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-5503 | evtFGTSProcTrab | FGTS por trabalhador em processo trabalhista | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-8200 | evtAnotJud | Anotação judicial do vínculo | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
| S-8299 | evtBaixa | Baixa judicial do vínculo | Por caminho | Campos do evento | Identificação e árvore | Importar | Sem validador específico |
