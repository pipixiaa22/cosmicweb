# Refresh the title subset with: uv run --with fonttools --with brotli scripts/font.py
from pathlib import Path
from tempfile import TemporaryDirectory
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.subset import Subsetter
from fontTools.merge import Merger
from shutil import copyfile

src=Path('node_modules/@fontsource-variable/noto-sans-sc')
chars=set(map(ord,'让画面，开口说话。在线气泡体验从一句对白到整篇漫画常见问题下格交给你编辑器'))
with TemporaryDirectory() as tmp:
    subsets=[]
    for path in sorted((src/'files').glob('*.woff2')):
        font=TTFont(path)
        use=chars.intersection(font.getBestCmap())
        if not use:continue
        chars-=use
        sub=Subsetter()
        sub.populate(unicodes=use)
        sub.subset(font)
        instantiateVariableFont(font,{'wght':900},inplace=True)
        for key in ('GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE','STAT','DSIG'):
            if key in font:del font[key]
        font.flavor=None
        output=str(Path(tmp)/f'{len(subsets)}.ttf')
        font.save(output)
        subsets.append(output)
    assert not chars,chars
    final=Merger().merge(subsets)
    final.flavor='woff2'
    final.save('public/title.woff2')
copyfile(src/'LICENSE','public/noto-license.txt')
copyfile(src.parent/'outfit'/'LICENSE','public/outfit-license.txt')
