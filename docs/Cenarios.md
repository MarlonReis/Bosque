# Dados de teste eSocial Explorer

## Como interpretar os exemplos

Use cada pasta como um cenário isolado. As cópias de um mesmo evento servem a testes diferentes. Nenhum arquivo deve ser transmitido. O CPF de zeros foi escolhido para distinguir os exemplos de dados de produção. Os XMLs são testes de leitura ou de erros e não representam aprovação cadastral, validação completa pelo XSD nem retorno do governo.

### Editor e seleção

Em `dados/edicao`, abra um arquivo por vez. Compare os intervalos e o texto selecionado com `dados/selecao-esperada.json`. As posições começam em zero e contam unidades UTF-16 do documento original. O fim é exclusivo. As linhas mostradas ao usuário começam em 1. Leia os arquivos sem normalizar quebras de linha. Use o SHA-256 para detectar conversões acidentais de LF e CRLF antes dos testes. Se o sistema operacional normalizar as quebras ao ler a área de transferência, teste os intervalos originais separadamente.

| Arquivo | Resultado esperado |
| --- | --- |
| S1210.xml | Selecione as linhas 16–22, 23–29 e 14–30, respectivamente para os pagamentos 1, 2 e o grupo pai. |
| S1210_uma_linha.xml | Selecione exatamente cada trecho na mesma linha. No modo indentado, confira a correspondência com o texto-fonte. |
| S1210_prefixo.xml | Resolva todos os nomes com o prefixo `es:` e preserve o prefixo ao copiar. |
| S1210_CRLF.xml | Ignore as tags aparentes no comentário, preserve o caractere suplementar e respeite CRLF. O primeiro bloco começa na linha 17. |

### Rastreamento

Abra apenas `dados/vinculos` como escopo de busca. Parta de `pagamento.xml`. O único candidato local para ambos os demonstrativos é `origem_reduzida.xml`. Os outros quatro candidatos têm chaves parecidas, mas diferem em período, empregador, pessoa ou ambiente. Estes S-1200 são documentos estruturais reduzidos para testar o índice. Não confunda a correspondência das chaves com validade do documento. Teste a ambiguidade acrescentando uma cópia com outro Id numa pasta temporária. Teste a ausência removendo o candidato somente da cópia de trabalho.

### Diagnósticos

| Arquivo em dados/diagnosticos | Resultado esperado |
| --- | --- |
| falta_fechamento.xml | Exiba erro de estrutura sem travar ou selecionar um irmão incorreto. |
| valor_invalido.xml | Indique o segundo valor inválido e identifique R$ 6.027,92 como subtotal parcial. |
| zero.xml | O primeiro valor é zero. O total aritmético é R$ 1.559,37. Avalie a regra de negócio separadamente. |
| origem_mista.xml | O primeiro pagamento aponta para S-2299 e o segundo para S-1200. |
| xml_comum.xml | Não identificar um evento eSocial apenas pelos nomes das tags. |
