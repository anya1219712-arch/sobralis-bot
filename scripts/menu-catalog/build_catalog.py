"""Build a compact, sourced menu catalog from observed public menu facts."""
import collections, json, re, unicodedata, os
from pathlib import Path

ROOT=Path(os.environ.get('SOBRALIS_MENU_WORKDIR',Path(__file__).resolve().parent))
DATE='2026-12-17'
NO_FOOD={'магазин цветов','магазин табака и курительных принадлежностей','компьютерный клуб','дом культуры','концертный зал','настольные и интеллектуальные игры'}
COFFEE_BRANDS=re.compile(r'^(?:surf coffee(?:\s+[xх×]\s+.*)?|дринкит|drinkit|skuratov(?: coffee| на усиевича)?|скуратов(?: кофе)?|cofix|даблби|double b|stars coffee|правда кофе|one plus coffee|one and double|bodro coffee|bodrero|abc coffee roasters|coffee bean|кофепорт|кофестанция|pims|one price coffee)$',re.I)
LABEL_RULES=[
 (r'суши','суши'),(r'ролл','роллы'),(r'хинкал','хинкали'),(r'хачапури','хачапури'),
 (r'пицц|пиццет','пицца'),(r'паст[аы]','паста'),(r'ризотто','ризотто'),(r'стейк','стейки'),
 (r'бургер','бургеры'),(r'морепродукт|устриц|кревет|краб','морепродукты'),(r'рыб|лосос|форел','рыбные блюда'),
 (r'мяс|птиц|гриль|шашлык|ребр|рёбр','мясные блюда'),(r'рам[еэ]н','рамен'),(r'вок|лапш','лапша'),
 (r'суп|борщ|бульон','супы'),(r'салат','салаты'),(r'завтрак|каш[аи]|яичниц|омлет|бенедикт','завтраки'),
 (r'горяч(?:ее|ие блюда)|основные блюда','горячие блюда'),(r'холодные закуск|закуски|антипасти|тапас','закуски'),
 (r'десерт|торт|пирожн|морожен|сорбе|пудинг|чизкейк|печенье|мадлен|маффин|сладкое','десерты'),
 (r'круассан|выпечк|хлеб|булоч|пирог|бейгл|фокачч','выпечка'),(r'сэндвич|с[еэ]ндвич|тост|брускет','сэндвичи и тосты'),
 (r'пельмен|вареник','пельмени и вареники'),(r'поке|боул','поке и боулы'),(r'дим.?сам|г[её]дза','гёдза и дим-самы'),
 (r'блин|вафл','блины и вафли'),(r'мангал|хоспер','блюда на огне'),(r'детское меню','детское меню'),
 (r'кофе|капучино|латте|американо|эспрессо|раф\b|фильтр','кофе'),(r'чай|чаи|пуэр|тизан','чай'),(r'матча|маття','матча'),(r'какао|шоколад','какао и шоколад'),
 (r'коктейл|милкшейк','коктейли'),(r'пиво|крафт','пиво'),(r'сидр','сидр'),(r'вин[оа]|игрист|шампанск','вино'),(r'настойк','настойки'),
 (r'лимонад|сок|смузи|не кофе|безалкоголь|напитк|фреш|компот|вода','напитки')
]
COMPILED=[(re.compile(pattern,re.I),label) for pattern,label in LABEL_RULES]
RANK={label:i for i,(_,label) in enumerate(LABEL_RULES)}
BAD_CATEGORY=re.compile(r'подар|для дома|at home|сувенир|сертификат|духи|банкеты|сигар|кальян|табак|товары|мерч|аксессуар|свечи|футболк|топпинг|добавки|дополнительно',re.I)
GENERIC_CATEGORY=re.compile(r'^(?:без категории|еда|меню|основное меню|кухня|классика|холодная классика|сеты|прочее|избранное|полезнее|авторские|на компанию|спешл)$|сезон|новинк|новогод|зимн|летн|осен|весен|популярн|спецпредлож|министерств',re.I)
OTHER_FOOD=re.compile(r'гарнир|соус|снек|джин|ром\b|водка|виски|текила|коньяк|овощ|ланч|обед|рис|фраппе|чебурек|сашими|стритфуд|ликер|вермут|хот-дог|мезе|колбас|крылья|тако|шот|миди|икра|гунк|донбур|карри|хумус|фалафел|фалафель|плов|пирожк|кондитер|старт[её]р|аперитив',re.I)
MAIN_FOOD=re.compile(r'суп|паст[аы]|пицц|горячее|горячие блюда|основные блюда|стейк|мясо|рыба|хинкал|хачапури|суши|роллы|пельмен|вареник|вок|рам[еэ]н|бургер',re.I)
FORBIDDEN_CUISINE={'no','national','none','unknown'}

def norm(s):return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',str(s)).lower().replace('ё','е')).strip()

def cuisine_key(source_id):
    raw=source_id.strip().removesuffix('_cuisine').removesuffix('_')
    key={'authors':'author','meat':'bbq','sea':'seafood','home':'home','lean':'lean'}.get(raw,raw)
    return key if re.fullmatch(r'[a-z][a-z_]{0,21}',key) and key not in FORBIDDEN_CUISINE and key not in ['constructor','prototype'] else None

def summary(data, prefer_drinks=False):
    groups=data.get('menu_groups') or []
    labels=[]
    for group in groups:
        category=unicodedata.normalize('NFKC',group.get('category','')).strip()
        if not category or BAD_CATEGORY.search(category):continue
        matches=[label for regex,label in COMPILED if regex.search(category)]
        # A plain food category gets concrete classes only when its item names support them.
        if not matches and GENERIC_CATEGORY.search(category):
            matches=list(dict.fromkeys(label for title in group.get('examples',[]) for regex,label in COMPILED if regex.search(title)))
        for label in matches:
            if label not in labels:labels.append(label)
        if not matches and len(category)<=35 and OTHER_FOOD.search(category) and not GENERIC_CATEGORY.search(category):
            labels.append(category[0].lower()+category[1:])
    # Keep four useful food groups, or drinks for a coffee/bar menu, avoiding a long dish list.
    ordered=sorted(dict.fromkeys(labels),key=lambda x:RANK.get(x,18))
    if prefer_drinks:
        drinks=[x for x in ordered if re.search(r'кофе|чай|матча|какао|коктейл|пиво|сидр|вино|настойк|напитк',x)]
        food=[x for x in ordered if x not in drinks]
        ordered=drinks[:2]+food[:2]+drinks[2:]+food[2:]
    if ordered:return ', '.join(ordered[:4]),'published'
    examples=data.get('advertised_examples') or []
    if examples:
        names=[]
        for name in examples:
            if BAD_CATEGORY.search(name):continue
            if not any(regex.search(name) for regex,label in COMPILED) and not OTHER_FOOD.search(name):continue
            names.append(name[:58].strip())
            if len(names)==2:break
        if names:return '; '.join(names),'published'
    flags=data.get('menu_features') or []
    facts=[]
    for f in flags:
        if f.get('value') is True:
            value={'coffee_to_go':'кофе с собой','breakfast':'завтраки','business_lunch':'бизнес-ланчи','menu for children':'детское меню','craft_beer':'крафтовое пиво'}.get(f.get('id'))
            if value and value not in facts:facts.append(value)
    for flag in data.get('food_flags') or []:
        value={'breakfast':'завтраки','business_lunch':'бизнес-ланчи','menu for children':'детское меню'}.get(flag)
        if value and value not in facts:facts.append(value)
    if facts:return ', '.join(facts[:4]),'limited'
    return 'краткое меню пока не добавлено','unpublished'

def kitchen(data,venue):
    if COFFEE_BRANDS.fullmatch(norm(venue['name'])):return False
    cuisines=data.get('cuisine') or []
    if any(x.get('id','').strip()=='no_cuisine' for x in cuisines):return False
    cats=[norm(c) for c in data.get('categories') or []]
    if cats and cats[0] in NO_FOOD:return False
    if venue.get('category') in NO_FOOD:return False
    primary=cats[0] if cats else norm(venue.get('category') or '')
    if primary in ['ресторан','пиццерия','суши-бар','хэндролл-бар','чайхана','столовая','быстрое питание']:return True
    groups=data.get('menu_groups') or []
    if any(MAIN_FOOD.search(g.get('category','')) for g in groups):return True
    if primary=='кафе' and any(cuisine_key(x.get('id','')) for x in cuisines):return True
    return venue.get('kind')=='restaurant'

def diet_tags(text):
    text=norm(text)
    if re.search(r'не\s+(?:веган|вегетариан)|non[- ]?(?:vegan|vegetarian)|not\s+(?:vegan|vegetarian)',text):return []
    vegan=bool(re.search(r'\bvegan\b|\bвеган\w*',text))
    vegetarian=bool(re.search(r'\bvegetarian\b|\bвегетариан\w*',text))
    # A mixed section does not establish that any particular item is vegan.
    return ['vegan'] if vegan and not vegetarian else ['vegetarian'] if vegetarian else []

def diet_conflict(text,key):
    text=norm(text)
    if re.search(r'растительн|веган|соев|vegan|plant[- ]based',text):return False
    pattern=r'говядин|свинин|куриц|бекон|ветчин|лосос|тун[её]ц|кревет|морепродукт|\bchicken\b|\bbeef\b|\bfish\b'
    if key=='vegan':pattern+=r'|моцарелл|пармезан|сливочн|\bсыр\b|молочн|яйц|\bмед\b|\bcheese\b|\begg\b|\bhoney\b'
    return bool(re.search(pattern,text))

def dietary(data):
    found=set();evidence=[];conflicts=[]
    for c in data.get('cuisine') or []:
        key={'vegetarian_cuisine':'vegetarian','vegan_cuisine':'vegan'}.get(c.get('id'))
        if key:found.add(key);evidence.append({'key':key,'type':'cuisine','label':c['name']})
    for group in data.get('menu_groups') or []:
        category=group.get('category','');examples=group.get('examples') or []
        for key in diet_tags(category):
            if any(diet_conflict(title,key) for title in examples):
                conflicts.append({'key':key,'category':category,'reason':'conflicting item name'});continue
            found.add(key);evidence.append({'key':key,'type':'menu_category','label':category})
        for title in examples:
            for key in diet_tags(title):
                if not diet_conflict(title,key):found.add(key);evidence.append({'key':key,'type':'item_label','label':title})
    if 'vegan' in found:found.add('vegetarian')
    return [k for k in ['vegetarian','vegan'] if k in found],evidence,conflicts

def build():
    rows=json.loads((ROOT/'venues_before.json').read_text())
    entries={};labels={'italian':'Итальянская','european':'Европейская','bbq':'Мясная / барбекю','georgian':'Грузинская','mexican':'Мексиканская','chinese':'Китайская'}
    stats=collections.Counter();gaps=[];audit_rows=[]
    for venue in rows:
        path=ROOT/'audit'/(str(venue['id'])+'.json')
        d=json.loads(path.read_text()) if path.exists() else {'status':'pending'}
        is_kitchen=kitchen(d,venue)
        highlights,status=summary(d, prefer_drinks=venue.get('kind')=='bar' or (venue.get('kind')=='coffee' and not is_kitchen))
        not_food=norm(venue.get('category') or '') in NO_FOOD
        if not_food:highlights,status='меню питания не заявлено','not_food';is_kitchen=False
        diets,diet_evidence,diet_conflicts=dietary(d) if not not_food else ([],[],[])
        keys=[]
        if is_kitchen:
            for c in d.get('cuisine') or []:
                key=cuisine_key(c.get('id',''))
                if key:
                    title=c.get('name','').strip()
                    if title:labels.setdefault(key,title[0].upper()+title[1:])
                    if key not in keys:keys.append(key)
        # Stable compact entry. Menus are matched by venue identity in the runtime resolver.
        primary=norm((d.get('categories') or [venue.get('category') or ''])[0])
        browse=venue.get('kind') or 'other'
        if primary=='ресторан':browse='restaurant'
        elif is_kitchen and (primary=='кафе' or browse=='coffee'):browse='cafe'
        elif browse=='coffee':browse='coffee'
        entry={'n':venue['name'],'y':d.get('ya_id') or '', 'h':highlights,'q':status,'k':is_kitchen,'c':keys,'b':browse}
        if diets:entry['d']=diets
        if d.get('menu_url') and d['menu_url']!=d.get('source_url'):entry['u']=d['menu_url']
        entries[str(venue['id'])]=entry
        stats[status]+=1;stats['kitchen']+=is_kitchen;stats['cuisine']+=bool(keys);stats['cached']+=path.exists()
        stats['kind_'+browse]+=1
        for key in diets:stats['diet_'+key]+=1
        if status in ['unpublished','limited']:gaps.append({'id':venue['id'],'name':venue['name'],'status':status,'official_urls':d.get('official_urls',[]),'menu_url':d.get('source_url') or venue.get('maps_url')})
        audit_rows.append({'id':venue['id'],'name':venue['name'],'status':status,'highlights':highlights,'cuisine_keys':keys,'kitchen':is_kitchen,'browse_kind':browse,'diet_keys':diets,'diet_evidence':diet_evidence,'diet_conflicts':diet_conflicts,'source':d.get('source_url'),'sha256':d.get('source_sha256'),'checked_at':d.get('checked_at')})
    out=Path(os.environ.get('SOBRALIS_MENU_REPO',ROOT/'repo'))/'supabase/functions/sobralis/venue-menu-catalog.ts'
    out.write_text('/** Public menu facts, refreshed '+DATE+'. Source audit is kept separately. */\nexport const CATALOG_DATE = '+json.dumps(DATE)+';\nexport const CATALOG_CUISINES: Record<string,string> = '+json.dumps(labels,ensure_ascii=False,separators=(',',':'))+';\nexport interface CatalogEntry { n:string; y:string; h:string; q:string; k:boolean; c:string[]; b:string; u?:string; d?:string[]; }\nexport const MENU_CATALOG: Record<string,CatalogEntry> = '+json.dumps(entries,ensure_ascii=False,separators=(',',':'))+';\n')
    (ROOT/'catalog-audit.json').write_text(json.dumps(audit_rows,ensure_ascii=False,indent=2))
    (ROOT/'menu-gaps.json').write_text(json.dumps(gaps,ensure_ascii=False,indent=2))
    (ROOT/'coverage.json').write_text(json.dumps({'total':len(rows),'date':DATE,'stats':dict(stats),'cuisines':labels},ensure_ascii=False,indent=2))
    print(json.dumps({'total':len(rows),**stats,'file_bytes':out.stat().st_size},ensure_ascii=False))

if __name__=='__main__':build()
