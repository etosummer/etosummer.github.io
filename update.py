import re, datetime
from pathlib import Path
from urllib.request import urlopen
from urllib.error import HTTPError

base='https://summer-kino26.minordance16.chatgpt.site/'
def download(name,limit):
    with urlopen(base+name,timeout=30) as r:
        data=r.read(limit+1)
        if not data or len(data)>limit: raise ValueError(name)
        return data
def parse(text):
    ids=set()
    for line in text.splitlines():
        date,score,key,title=line.split(' ',3)
        assert datetime.date.fromisoformat(date).year>=2026
        assert re.fullmatch(r'10|[1-9]',score) and re.fullmatch(r's?[0-9]+',key)
        assert 0<len(title)<500 and key.lstrip('s') not in ids
        ids.add(key.lstrip('s'))
    return ids
if __name__=='__main__':
    target=Path('ratings.txt')
    old=target.read_text()
    data=download('ratings.txt',2000000).decode('utf8')
    ids=parse(data)
    assert parse(old)<=ids and set(old.splitlines())<=set(data.splitlines())
    for key in ids:
        if any(Path('.').glob(key+'.*')): continue
        for ext in ['webp','jpg']:
            path=Path(key+'.'+ext)
            try: image=download('posters/'+str(path),10000000)
            except HTTPError as e:
                if e.code==404: continue
                raise
            if image.startswith(b'RIFF') and image[8:12]==b'WEBP' or image.startswith(bytes.fromhex('ffd8ff')):
                path.write_bytes(image)
                break
    target.write_text(data)
