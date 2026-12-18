# Verificação do eSocial Explorer · Bosque 0.5.0

## Entrega

O instalador local `release/esocial-explorer-0.5.0.vsix` contém 36 entradas. A identificação é `bosque-local.esocial-explorer`. O ícone do manifesto usa a Foxy e o README inclui a marca horizontal. O arquivo `release/Bosque-0.5.0.html` abre uma demonstração com dois documentos sintéticos em modo de leitura.

O SHA-256 do VSIX é `577940e4073e10343c7cd8cb5c56fb9dcb2c8c48b7f9420824e61292503ab5c6`.

![Resumo com o segundo pagamento selecionado](Resumo.png)

## O que foi verificado

A compilação local usa Node.js 24.24.0 e o empacotador Python do projeto. A conferência comparou as pastas `dist`, `media` e `vendor` extraídas do VSIX com o código empacotado, verificou o manifesto, os arquivos da marca e a integridade do ZIP. Os testes usam Linux x64, Java 21 e Chromium incorporado ao Qt WebEngine.

| Verificação | Resultado |
| --- | --- |
| Lógica e integração com API simulada | 43 testes aprovados, incluindo dados ausentes, totais, vínculos, versão do documento, campos, guia, modelos de resumo, exportação e esquemas XSD de controle |
| Interface do editor | Testes de seleção e cópia com XML indentado, CRLF, prefixo e linha única. Verificação dos cartões, troca de aba, edição, privacidade, filtros e atualização de XSD |
| Demonstração | O pagamento 2 seleciona a segunda ocorrência de infoPgto, abre o demonstrativo 2 no S-1200 e retorna à ocorrência de origem |
| Tamanhos de janela | Resumo exercitado de 350 × 430 a 1920 × 1080 em oito tamanhos |
| Excel | Leitura por openpyxl, moeda numérica, duas abas, cabeçalho fixo, filtros e conteúdo literal. Casos com 1, 2 e 155 registros |
| PDF | Leitura por PyMuPDF, total do evento identificado e repetição do cabeçalho. O arquivo com 155 registros contém sete páginas |
| Exportação filtrada | Arquivos gerados pelo botão da demonstração, capturados antes do download e reabertos com o filtro do segundo demonstrativo. A tabela traz R$ 1.559,37 e o total do evento permanece R$ 7.587,29 |

Os resultados de [testes de lógica](testes-node.txt), [interface](testes-interface.txt) e [medições locais](medicoes.txt) acompanham o código. O programa de medição inclui a construção do resumo e a busca por um demonstrativo. Os tempos dependem da máquina e não incluem o desenho da tela.

## Limites

O VS Code Desktop e a ferramenta de verificação estática TypeScript não estavam disponíveis nesta execução. A instalação no produto, o diálogo nativo de gravação e a execução integral no Extension Development Host ficam pendentes. Os testes exercitaram a ponte com uma API simulada e os componentes de interface em Chromium. A demonstração inclui apenas dados locais de teste. A validação fiscal do exemplo e o acesso ao portal oficial não fazem parte desta verificação.

Para instalar em um perfil isolado no Windows, execute `scripts/Testar-Vsix.ps1` com o comando `code` no caminho. Para executar os testes do host, veja [as instruções do projeto](../README.md). A pasta [dados](../dados) contém os cenários sintéticos.
