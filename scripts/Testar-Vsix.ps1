param(
 [string]$Pacote=(Join-Path $PSScriptRoot '..\release\esocial-explorer-0.5.1.vsix')
)
$ErrorActionPreference='Stop'
$Pacote=(Resolve-Path -LiteralPath $Pacote).Path
$cli=Get-Command code -ErrorAction Stop
$raiz=Join-Path ([System.IO.Path]::GetTempPath()) ('Bosque-'+[guid]::NewGuid().ToString('N'))
$perfil=Join-Path $raiz 'perfil'
$extensoes=Join-Path $raiz 'extensoes'
$argumentos=@('--user-data-dir',$perfil,'--extensions-dir',$extensoes)
& $cli.Source @argumentos --install-extension $Pacote
if ($LASTEXITCODE -ne 0) {throw 'Falha ao instalar o pacote no perfil de teste.'}
$instaladas=& $cli.Source @argumentos --list-extensions --show-versions
if (-not ($instaladas -match '^bosque-local\.esocial-explorer@0\.5\.0$')) {throw 'Extensão ausente no perfil de teste.'}
Write-Output "Instalado no perfil isolado $raiz"
$amostra=Join-Path $PSScriptRoot '..\dados\vinculos'
& $cli.Source @argumentos --new-window $amostra (Join-Path $amostra 'pagamento.xml')
Write-Output 'Na aba pagamento.xml, clique em Abrir no Bosque na barra de status.'

