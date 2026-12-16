"""Read public venue menu pages; keep facts and provenance, never reviews or contact data."""
import argparse, concurrent.futures, gzip, hashlib, html, json, re, threading, time, os
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from zoneinfo import ZoneInfo

ROOT=Path(os.environ.get('SOBRALIS_MENU_WORKDIR',Path(__file__).resolve().parent))
AUDIT=ROOT/'audit'
AUDIT.mkdir(exist_ok=True)
STOP=threading.Event()
RATE_LOCK=threading.Lock()
NEXT=0.0
STATE=re.compile(r'<script\b(?=[^>]*\btype=["\']application/json["\'])(?=[^>]*\bclass=["\']state-view["\'])[^>]*>(.*?)</script>',re.S)
GROUP=re.compile(r'<(?:div|h[1-6])\b[^>]*class="business-full-items-grouped-view__title"[^>]*>(.*?)</(?:div|h[1-6])>',re.S)
ITEM=re.compile(r'<div\b[^>]*class="related-item-(?:photo|list)-view__title(?: [^"]*)?"[^>]*>(.*?)</div>',re.S)

def clean(s):
    return re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',str(s)))).strip()

def business_from_state(state,ya_id):
    # Only the requested business in the search result, never recommendations/reviews.
    for frame in state.get('stack',[]):
        for item in frame.get('results',{}).get('items',[]):
            if str(item.get('id'))==str(ya_id):return item
    return None

def parse_page(text,venue,url):
    target=re.search(r'/maps/org/[^/]+/(\d+)',url)
    match=STATE.search(text)
    if not match or not target:raise ValueError('No business state on public page')
    b=business_from_state(json.loads(match.group(1)),target.group(1))
    if not b:raise ValueError('Requested venue ID missing; no cross-venue fallback')
    groups=[]
    full=b.get('fullObjects') or {}
    if full.get('rubric')=='food':
        for g in full.get('categories',[]):
            names=list(dict.fromkeys(clean(x.get('title','')) for x in g.get('categoryItems',[]) if x.get('title')))
            if names:groups.append({'category':clean(g.get('categoryName','')),'examples':names[:3]})
    if not groups:
        matches=list(GROUP.finditer(text))
        for i,m in enumerate(matches):
            label=clean(m.group(1))
            stop=matches[i+1].start() if i+1<len(matches) else min(len(text),m.end()+250000)
            names=[]
            for im in ITEM.finditer(text[m.end():stop]):
                name=clean(im.group(1))
                if name and name not in names:names.append(name)
                if len(names)==3:break
            if label and names:groups.append({'category':label,'examples':names})
    cuisine=[];catering=[];food_flags=[]
    for f in b.get('features',[]):
        if f.get('id')=='type_cuisine' and isinstance(f.get('value'),list):
            cuisine=[{'id':x.get('id'),'name':x.get('name')} for x in f['value'] if x.get('name')]
        if f.get('id')=='type_public_catering' and isinstance(f.get('value'),list):
            catering=[{'id':x.get('id'),'name':x.get('name')} for x in f['value'] if x.get('name')]
        if f.get('id') in ['breakfast','menu for children','business_lunch'] and f.get('value') is True:food_flags.append(f['id'])
    advertised=[]
    menu_link=None
    for x in b.get('advert',{}).get('products',[]):
        title=clean(x.get('title',''))
        link=x.get('url','')
        if title.lower() in ['меню','основное меню','меню ресторана'] and urlsplit(link).scheme=='https':menu_link=link
        if x.get('price') and title:advertised.append(title)
    return {
      'venue_id':venue['id'],'name':venue['name'],'source_name':b.get('title'),'ya_id':target.group(1),
      'status':'ok','parser_version':2,'menu_groups':groups,'advertised_examples':advertised[:8],
      'cuisine':cuisine,'catering':catering,'food_flags':food_flags,
      'menu_features':[{k:f.get(k) for k in ['id','name','value']} for f in b.get('features',[]) if re.search(r'food|cuisine|beer|wine|coffee|cocktail|breakfast|menu|dessert|tea|cappuccino',f.get('id',''),re.I) and not f.get('id','').startswith('caring_for_couriers')],
      'categories':[x.get('name') for x in b.get('categories',[]) if x.get('name')],
      'official_urls':[x for x in b.get('urls',[]) if isinstance(x,str) and urlsplit(x).scheme=='https'][:3],
      'menu_url':menu_link or url,'source_url':url,
      'checked_at':datetime.now(ZoneInfo('Asia/Dushanbe')).isoformat(timespec='seconds'),
      'source_sha256':hashlib.sha256(text.encode()).hexdigest()
    }

def collect(venue):
    global NEXT
    path=AUDIT/(str(venue['id'])+'.json')
    if path.exists():return json.loads(path.read_text())
    maps=venue.get('maps_url') or ''
    if not re.search(r'^https://yandex\.ru/maps/org/[^/]+/\d+/?',maps):
        result={'venue_id':venue['id'],'name':venue['name'],'status':'no_maps_url'}
    elif STOP.is_set():return None
    else:
        url=maps.split('?')[0].rstrip('/')+'/menu/'
        with RATE_LOCK:
            now=time.monotonic()
            if NEXT>now:time.sleep(NEXT-now)
            NEXT=time.monotonic()+0.35
        if STOP.is_set():return None
        try:
            req=Request(url,headers={'User-Agent':'Sobralis educational venue-menu audit','Accept-Encoding':'gzip'})
            with urlopen(req,timeout=22) as response:
                raw=response.read(5000000)
                if response.headers.get('Content-Encoding')=='gzip':raw=gzip.decompress(raw)
                text=raw.decode('utf-8')
                if re.search(r'<title>[^<]*(?:captcha|робот|проверка)',text,re.I) or 'showcaptcha' in response.url:
                    STOP.set();raise ValueError('Access check; audit stopped without bypass')
                result=parse_page(text,venue,url)
        except HTTPError as e:
            if e.code in [401,403,429]:STOP.set()
            result={'venue_id':venue['id'],'name':venue['name'],'status':'http_error','code':e.code,'source_url':url}
        except Exception as e:
            result={'venue_id':venue['id'],'name':venue['name'],'status':'error','reason':str(e)[:160],'source_url':url}
    path.write_text(json.dumps(result,ensure_ascii=False,indent=2))
    return result

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--limit',type=int,default=0);parser.add_argument('--workers',type=int,default=6);args=parser.parse_args()
    rows=json.loads((ROOT/'venues_before.json').read_text())
    pending=[v for v in rows if not (AUDIT/(str(v['id'])+'.json')).exists()]
    if args.limit:pending=pending[:args.limit]
    print(json.dumps({'pending':len(pending),'cached':len(rows)-len([v for v in rows if not (AUDIT/(str(v['id'])+'.json')).exists()])}),flush=True)
    done=0;counts={'ok':0,'menu':0,'cuisine':0,'errors':0};start=time.monotonic()
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as executor:
        iterator=iter(pending);futures={}
        for _ in range(args.workers):
            v=next(iterator,None)
            if v:futures[executor.submit(collect,v)]=v['id']
        while futures:
            completed,_=concurrent.futures.wait(futures,return_when=concurrent.futures.FIRST_COMPLETED)
            for f in completed:
                futures.pop(f);value=f.result()
                if value:
                    done+=1
                    if value.get('status')=='ok':
                        counts['ok']+=1
                        counts['menu']+=bool(value.get('menu_groups') or value.get('advertised_examples'))
                        counts['cuisine']+=bool(value.get('cuisine'))
                    else:counts['errors']+=1
                if not STOP.is_set():
                    v=next(iterator,None)
                    if v:futures[executor.submit(collect,v)]=v['id']
            if done and (done%20==0 or not futures):print(json.dumps({'done':done,'seconds':round(time.monotonic()-start),**counts,'stopped':STOP.is_set()}),flush=True)
    print('Finished',json.dumps(counts),'stopped=',STOP.is_set(),flush=True)

if __name__=='__main__':main()
