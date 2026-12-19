"""Alternativa local sem dependências de npm. Executar depois de npm run compile."""
from pathlib import Path
from html import escape
import zipfile,json,xml.etree.ElementTree as ET,os
root=Path(__file__).resolve().parents[1]
os.chdir(root)
p=json.loads(Path('package.json').read_text())
out=Path('release')
out.mkdir(exist_ok=True)
dest=out / (p['name']+'-'+p['version']+'.vsix')
metadata=f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
<Metadata>
 <Identity Language="en-US" Id="{p['name']}" Version="{p['version']}" Publisher="{p['publisher']}"/>
 <DisplayName>{escape(p['displayName'])}</DisplayName>
 <Description xml:space="preserve">{escape(p['description'])}</Description>
 <Tags>esocial,xml,bosque,folha</Tags>
 <Categories>{','.join(p['categories'])}</Categories><GalleryFlags>Public</GalleryFlags>
 <Properties>
  <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{escape(p['engines']['vscode'])}"/>
  <Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/>
  <Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/>
  <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace"/>
  <Property Id="Microsoft.VisualStudio.Code.LocalizedLanguages" Value=""/>
  <Property Id="Microsoft.VisualStudio.Services.EnableMarketplaceQnA" Value="false"/>
 </Properties>
 <Icon>extension/media/foxy.png</Icon>
 <License>extension/LICENSE.txt</License>
</Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
<Dependencies/>
<Assets>
 <Asset Type="Microsoft.VisualStudio.Services.Icons.Default" Path="extension/media/foxy.png" Addressable="true"/>
 <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
 <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
 <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE.txt" Addressable="true"/>
</Assets></PackageManifest>'''
ct={'png':'image/png','json':'application/json','js':'application/javascript','md':'text/markdown','txt':'text/plain','class':'application/java-vm','java':'text/plain','svg':'image/svg+xml','css':'text/css','webp':'image/webp','html':'text/html','vsixmanifest':'text/xml'}
types='<?xml version="1.0" encoding="utf-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+''.join(f'<Default Extension="{a}" ContentType="{b}"/>' for a,b in ct.items())+'</Types>'
import re
def readme_links(text):
 """Converte links relativos do README em URLs do GitHub, como o vsce faz, para a página da extensão."""
 repo=p.get('repository',{}); repo=repo.get('url','') if isinstance(repo,dict) else repo
 base=repo.removesuffix('.git').rstrip('/')
 if not base.startswith('https://github.com/'):return text
 def fix(path):
  if re.match(r'^(?:[a-z]+:|#|//)',path,re.I):return path
  kind='raw' if re.search(r'\.(?:png|gif|jpe?g|webp)$',path.split('#')[0],re.I) else 'blob'
  return f'{base}/{kind}/HEAD/'+path.removeprefix('./')
 text=re.sub(r'(\]\()([^)\s]+)',lambda m:m.group(1)+fix(m.group(2)),text)
 return re.sub(r'(src=")([^"]+)',lambda m:m.group(1)+fix(m.group(2)),text)
files=[Path(a) for a in ('package.json','README.md','LICENSE.txt','THIRD_PARTY.md')]
for folder in ('vendor','media','dist'):
 files.extend(sorted(a for a in Path(folder).rglob('*') if a.is_file() and not a.is_symlink()))
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
 def add(name,b):
  info=zipfile.ZipInfo(name,(2026,1,1,0,0,0))
  info.external_attr=0o100644<<16
  z.writestr(info,b,compress_type=zipfile.ZIP_DEFLATED)
 add('[Content_Types].xml',types)
 add('extension.vsixmanifest',metadata)
 for f in files:
  assert f.suffix[1:] in ct
  data=f.read_bytes()
  if f.name=='README.md':data=readme_links(data.decode('utf-8')).encode('utf-8')
  add('extension/'+f.as_posix(),data)
with zipfile.ZipFile(dest) as z:
 assert z.testzip() is None
 tree=ET.fromstring(z.read('extension.vsixmanifest'))
 ET.fromstring(z.read('[Content_Types].xml'))
 for asset in tree.findall('.//{*}Asset'):assert asset.attrib['Path'] in z.namelist()
 for name in [p['main'],p['contributes']['themes'][0]['path'],p['contributes']['viewsContainers']['activitybar'][0]['icon']]:
  assert 'extension/'+name.removeprefix('./') in z.namelist()
 assert all(not ('dados/' in name or 'test/' in name or '../' in name) for name in z.namelist())
 print(dest,'·',len(z.namelist()),'itens ·',dest.stat().st_size,'bytes')

