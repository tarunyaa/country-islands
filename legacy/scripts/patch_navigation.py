#!/usr/bin/env python3
"""Route one preserved AS2 room navigation through the existing JS bridge.

Does not overwrite the preservation library. Requires trusted local JPEXS+Java.
"""
import argparse
import hashlib
import json
import struct
import subprocess
import tempfile
import zlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
SOURCE_HASH='cc47d6e30387483ee2d0b7b5f8e9333b517ec263934b4cf7858e5f0f63058ffa'
p=argparse.ArgumentParser()
p.add_argument('--java',default='/private/tmp/poptropica-jre/jdk-21.0.13.1+2-jre/Contents/Home/bin/java')
p.add_argument('--ffdec',default='/private/tmp/poptropica-ffdec/ffdec.jar')
p.add_argument('--output',type=Path,default=ROOT/'compat/char.swf')
a=p.parse_args()
source=ROOT/'library/content/www.poptropica.com/char.swf'
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
if a.output.resolve()==source.resolve():raise ValueError('Output must not overwrite the preserved original')
if digest(source)!=SOURCE_HASH:raise ValueError('Unexpected original char.swf; refusing to patch')
command=[a.java,'-jar',a.ffdec]
def run(*args):
    subprocess.run(command+list(map(str,args)),check=True,capture_output=True)
def swf_tags(path):
    data=path.read_bytes()
    if data[:3]==b'CWS':body=zlib.decompress(data[8:])
    elif data[:3]==b'FWS':body=data[8:]
    else:raise ValueError('Unsupported SWF compression')
    rect_bytes=((body[0]>>3)*4+5+7)//8
    position=rect_bytes+4
    header=body[:position]
    tags=[]
    while position<len(body):
        value=struct.unpack_from('<H',body,position)[0]
        position+=2
        code,length=value>>6,value&63
        if length==63:
            length=struct.unpack_from('<I',body,position)[0]
            position+=4
        tags.append((code,body[position:position+length]))
        position+=length
    return data[:4],header,tags
old='Push register11, "_self", register12, 3, register6, "getURL"\nCallMethod\nPop'
new='Push "gameplay", register5, register4, "POSTToBase", 4, "flash"\nGetVariable\nPush "external"\nGetMember\nPush "ExternalInterface"\nGetMember\nPush "call"\nCallMethod\nPop'
with tempfile.TemporaryDirectory(prefix='poptropica-nav-') as temp:
    temp=Path(temp)
    run('-format','script:pcode','-export','script',temp/'pcode',source)
    script=temp/'pcode/scripts/frame_1/DoAction.pcode'
    text=script.read_text()
    if text.count(old)!=1:raise ValueError('Expected exactly one room-navigation call')
    script.write_text(text.replace(old,new))
    a.output.parent.mkdir(parents=True,exist_ok=True)
    run('-replace',source,a.output,'/frame_1/DoAction',script)
    run('-export','script',temp/'check',a.output)
    check=(temp/'check/scripts/frame_1/DoAction.as').read_text()
    if check.count('flash.external.ExternalInterface.call("POSTToBase",room,island,"gameplay");')!=1:
        raise ValueError('Patched instruction failed independent decompilation')
before,after=swf_tags(source),swf_tags(a.output)
if before[:2]!=after[:2] or len(before[2])!=len(after[2]):
    raise ValueError('Unexpected SWF header or tag-count change')
changed=[index for index,(first,second) in enumerate(zip(before[2],after[2])) if first!=second]
if len(changed)!=1 or before[2][changed[0]][0]!=12 or after[2][changed[0]][0]!=12:
    raise ValueError('Expected only one DoAction tag to differ')
if digest(source)!=SOURCE_HASH:raise ValueError('Original char.swf changed during patching')
archive=json.loads((ROOT/'library-manifest.json').read_text())
try:output_path=str(a.output.resolve().relative_to(ROOT))
except ValueError:output_path=str(a.output.resolve())
manifest={'source':'library/content/www.poptropica.com/char.swf','sourceSha256':SOURCE_HASH,'sourceArchive':{'url':archive['source']['url'],'sha256':archive['archive']['sha256']},'output':output_path,'sha256':digest(a.output),'method':'JPEXS AS1/2 pcode reassembly; one navigation call substitution','tool':'JPEXS 26.5.0','change':'doNewSceneLoad AS2 branch: MovieClip.getURL POST to ExternalInterface POSTToBase(room,island,gameplay)','scope':'Navigation compatibility only; original library untouched; no quest/save flags changed','structureValidation':{'tags':len(before[2]),'changedTagIndex':changed[0],'changedTagCode':12,'otherTagBodiesUnchanged':True},'runtimeValidation':'pending'}
a.output.with_suffix('.manifest.json').write_text(json.dumps(manifest,indent=2))
print(json.dumps(manifest,indent=2))
