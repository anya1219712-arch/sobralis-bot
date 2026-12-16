import json, unittest
from build_catalog import summary, cuisine_key, kitchen, dietary
from collect_public_menus import parse_page

class CatalogTests(unittest.TestCase):
    def test_exact_identity(self):
        state={'stack':[{'results':{'items':[{'id':'22','title':'Not this place','fullObjects':{'rubric':'food','categories':[]}}, {'id':'11','title':'Actual','features':[{'id':'type_cuisine','value':[{'id':'italian_cuisine','name':'итальянская'}]}],'fullObjects':{'rubric':'food','categories':[{'categoryName':'Пицца','categoryItems':[{'title':'Маргарита'}]}]}}]}}]}
        page='<script type="application/json" class="state-view">'+json.dumps(state)+'</script>'
        got=parse_page(page,{'id':1,'name':'Actual'},'https://yandex.ru/maps/org/actual/11/menu/')
        self.assertEqual(got['source_name'],'Actual');self.assertEqual(got['menu_groups'][0]['category'],'Пицца')
        with self.assertRaises(ValueError):parse_page(page,{'id':2,'name':'Wrong'},'https://yandex.ru/maps/org/wrong/33/menu/')
    def test_generic_and_merch(self):
        h,q=summary({'menu_groups':[{'category':'Мерч','examples':['Футболка']},{'category':'Без категории','examples':['Капучино','Круассан']}]})
        self.assertEqual(q,'published');self.assertIn('кофе',h);self.assertNotIn('категории',h);self.assertNotIn('футболка',h)
    def test_no_food_is_not_menu(self):
        self.assertEqual(summary({'menu_groups':[{'category':'Аксессуары','examples':['Свечи']}]}),('краткое меню пока не добавлено','unpublished'))
    def test_limited_is_distinct(self):
        self.assertEqual(summary({'menu_features':[{'id':'coffee_to_go','value':True}]}),('кофе с собой','limited'))
    def test_nothing_invented(self):
        self.assertEqual(summary({}),('краткое меню пока не добавлено','unpublished'))
        self.assertIsNone(cuisine_key('no_cuisine'));self.assertIsNone(cuisine_key('national_cuisine'))
    def test_full_cafe_and_coffee(self):
        source={'categories':['Кафе'],'cuisine':[{'id':'italian_cuisine','name':'итальянская'}]}
        self.assertTrue(kitchen(source,{'name':'Кафе','kind':'coffee'}))
        self.assertFalse(kitchen(source,{'name':'Дринкит','kind':'coffee'}))
        self.assertFalse(kitchen({'cuisine':[{'id':'no_cuisine'}]}, {'name':'Бар','kind':'bar'}))
    def test_unrelated_words(self):
        self.assertNotIn('десерты',summary({'menu_groups':[{'category':'Горячее','examples':['Печень']} ]})[0])
    def test_explicit_vegetarian(self):
        self.assertEqual(dietary({'cuisine':[{'id':'vegetarian_cuisine','name':'вегетарианская'}]})[0],['vegetarian'])
    def test_explicit_vegan(self):
        self.assertEqual(dietary({'menu_groups':[{'category':'Vegan friendly','examples':['Капучино Альт']} ]})[0],['vegetarian','vegan'])
    def test_no_inference_from_ingredients(self):
        self.assertEqual(dietary({'cuisine':[{'id':'lean_cuisine_','name':'постная'}],'menu_groups':[{'category':'Овощи / Vegetables','examples':['Салат','Картофель']} ]})[0],[])
    def test_conflicting_vegan_section(self):
        self.assertEqual(dietary({'menu_groups':[{'category':'ВЕГАН','examples':['Токпокки с моцареллой']} ]})[0],[])
    def test_mixed_section_is_not_vegan(self):
        self.assertEqual(dietary({'menu_groups':[{'category':'Веганское / вегетарианское','examples':['Вегетарианский сэндвич']} ]})[0],['vegetarian'])
    def test_explicit_item_not_entire_section(self):
        self.assertEqual(dietary({'menu_groups':[{'category':'Основное меню','examples':['Веганский штрудель','Пицца с ветчиной']} ]})[0],['vegetarian','vegan'])
    def test_negative_label(self):
        self.assertEqual(dietary({'menu_groups':[{'category':'Not vegan','examples':['Сыр']} ]})[0],[])

if __name__=='__main__':unittest.main()
