"""Build an offline VS Code extension from the same sources as the studio."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
from xml.etree import ElementTree
root = Path(__file__).resolve().parents[1]
ext = root / 'vscode'
pkg = json.loads((ext/'package.json').read_text())
version = pkg['version']
assert version == json.loads((root/'package.json').read_text())['version']
target = root / 'releases' / ('kuolang-'+version+'.vsix')
target.parent.mkdir(exist_ok=True)
manifest = f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
<Metadata>
<Identity Language="ru-RU" Id="kuolang" Version="{version}" Publisher="kuolang"/>
<DisplayName>Kuolang · Голубь</DisplayName>
<Description xml:space="preserve">{pkg["description"]}</Description>
<Categories>Programming Languages</Categories>
<Properties><Property Id="Microsoft.VisualStudio.Code.Engine" Value="{pkg['engines']['vscode']}"/></Properties>
</Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
<Dependencies/>
<Assets><Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/></Assets>
</PackageManifest>'''
types = '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'+''.join(
 f'<Default Extension="{k}" ContentType="{v}"/>' for k,v in {
 'json':'application/json','js':'application/javascript','cjs':'application/javascript',
 'vsixmanifest':'text/xml'}.items())+'</Types>'
files={'extension.vsixmanifest':manifest,'[Content_Types].xml':types,'extension/kuolang.js':(root/'dist/kuolang.js').read_bytes()}
for name in ['package.json','extension.cjs','language.json','syntaxes/kuolang.tmLanguage.json','snippets/kuolang.json']:
 data=(ext/name).read_bytes()
 if name.endswith('.json'):json.loads(data)
 files['extension/'+name]=data
with ZipFile(target,'w') as z:
 for path,data in files.items():z.writestr(ZipInfo(path),data,compress_type=ZIP_DEFLATED)
with ZipFile(target) as z:
 assert z.testzip() is None
 ElementTree.fromstring(z.read('extension.vsixmanifest'))
 ElementTree.fromstring(z.read('[Content_Types].xml'))
 assert z.read('extension/kuolang.js')==(root/'dist/kuolang.js').read_bytes()
print(target)
