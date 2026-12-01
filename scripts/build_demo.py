"""Package the fictional Pages demo from the exact production frontend build."""
from pathlib import Path
import re
import shutil
root=Path(__file__).resolve().parents[1];source=root/'frontend/dist';out=root/'website/demo'
assert (source/'index.html').is_file(),'Build frontend before packaging the demo'
for name in ['assets','fonts','icons']:
 target=out/name
 if target.exists():
  assert target.resolve().parent == out.resolve(), 'Invalid generated demo directory'
  shutil.rmtree(target)
 shutil.copytree(source/name,target)
shutil.copy2(source/'workspace-mark.svg',out/'workspace-mark.svg')
html=re.sub(r'<title>[^<]*</title>','<title>CHRONOS 演示 · 全部为虚构数据</title>',(source/'index.html').read_text('utf-8'),count=1)
html=html.replace('<head>','<head>\n    <script src="./demo-data.js"></script>')
html=html.replace('<body>','<body>\n<div style="position:relative;z-index:30;padding:7px 16px;text-align:center;font:12px/1.6 system-ui;background:#edf2f8;color:#26364c">公开演示 · 全部为虚构数据 · 修改仅在本页内存中生效 · <a href="../">返回项目介绍</a></div>')
(out/'index.html').write_text(html,'utf-8')
print('Fictional demo packaged; no live API or runtime configuration copied.')
