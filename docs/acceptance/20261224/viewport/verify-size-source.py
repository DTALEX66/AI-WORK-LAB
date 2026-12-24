import hashlib,json,re,sys
from pathlib import Path
manifest=json.loads((Path(__file__).parent/'manifest.json').read_text())
css=Path(sys.argv[1]).read_text()
changes=[('width:min(94vw,100rem);max-width:none;max-height:93vh', 'width:94vw;max-width:none;max-height:93vh'), ('max-height:clamp(20rem,calc(100vh - 22rem),44rem);overflow:auto', 'max-height:max(20rem,calc(100vh - 22rem));overflow:auto'), ('max-height:42rem;overflow:auto', 'max-height:max(42rem,calc(100vh - 22rem));overflow:auto'), ('max-height:41rem;overflow:auto', 'max-height:max(41rem,calc(100vh - 22rem));overflow:auto'), ('max-height:24rem;overflow:auto', 'max-height:max(24rem,calc(100vh - 40rem));overflow:auto'), ('overflow-wrap:anywhere;max-height:32rem;font-family:system-ui', 'overflow-wrap:anywhere;max-height:max(32rem,calc(100vh - 35rem));font-family:system-ui'), ('max-height:min(62vh,52rem);overflow:auto', 'max-height:62vh;overflow:auto'), ('max-height:min(58vh,44rem);overflow:auto', 'max-height:58vh;overflow:auto'), ('max-height:min(56vh,36rem);overflow:auto', 'max-height:56vh;overflow:auto'), ('max-height:min(53vh,40rem);overflow:auto', 'max-height:53vh;overflow:auto')]
for index,(old,new) in enumerate(changes):
    assert old not in css, f'fixed cap still present: {old}'
    assert css.count(new)==[1, 1, 2, 2, 1, 1, 1, 1, 1, 1][index],(new,css.count(new))
assert hashlib.sha256(css.encode()).hexdigest()==manifest['new_sha256']
# Arithmetic contract: independent scalar evaluation at default, full HD and 1440/2160p.
# This is NOT browser layout, visual, cascade or actual device evidence.
for h in [840,1080,1440,2160]:
    prev=[min(max(320,h-352),704),672,656,384,512,min(.62*h,832),min(.58*h,704),min(.56*h,576),min(.53*h,640)]
    now=[max(320,h-352),max(672,h-352),max(656,h-352),max(384,h-640),max(512,h-560),.62*h,.58*h,.56*h,.53*h]
    assert all(x>=y for x,y in zip(now,prev))
    print(h,'old',prev,'new',now)
for w in [1536,1920,2560,3840]:
    assert .94*w >= min(.94*w,1600)
    print(w,'review old',min(.94*w,1600),'new',.94*w)
print('PASS fixed-cap source assertions and arithmetic contract; browser not run')
