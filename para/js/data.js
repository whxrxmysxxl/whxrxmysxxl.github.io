export const DISHES = [
  { id: 'tonkotsu', kind: 'ramen', garnish: ['onion'], theme: 'naruto', name: 'Тонкоцу', price: 365, heat: 0, line: 'Кремовий свинячий бульйон, що обіймає локшину.', parts: ['Чашу, обпалена вогнем', 'Мариноване яйце', 'Норі', 'Тонка локшина'], contains: 'пшениця, яйце, соя, кунжут, свинина' },
  { id: 'miso', kind: 'ramen', garnish: ['corn', 'chili', 'onion'], theme: 'tomato', name: 'Гострий місо', price: 345, heat: 3, line: 'Червоний місо, чилі й солодка кукурудза, щоб перевести подих.', parts: ['Гострий фарш', 'Кукурудза', 'Мариноване яйце', 'Кучерява локшина'], contains: 'пшениця, яйце, соя, свинина' },
  { id: 'shio', kind: 'ramen', garnish: ['onion', 'leaf'], theme: 'shio', name: 'Веган шіо', price: 315, heat: 0, meatless: true, line: 'Прозорий овочевий бульйон, легкий, як перша ложка в холодний день.', parts: ['Смажене тофу', 'Шіїтаке', 'Бок-чой', 'Локшина без яйця'], contains: 'пшениця, соя, кунжут' },
  { id: 'shoyu', kind: 'ramen', garnish: ['onion', 'threads'], theme: 'shoyu', name: 'Шою з качкою', price: 395, heat: 1, line: 'Темний соєвий бульйон і рожева качина грудка.', parts: ['Качина грудка', 'Пагони бамбука', 'Наруто', 'Мариноване яйце'], contains: 'пшениця, яйце, соя, риба, качка' },
  { id: 'garlic', kind: 'ramen', garnish: ['garlic', 'threads'], theme: 'garlic', name: 'Чорний часник', price: 385, heat: 2, line: 'Густий бульйон з олією чорного часнику. На побачення беріть дві однакові.', parts: ['Свинячий підчеревок', 'Деревні гриби', 'Часникові чипси', 'Нитки чилі'], contains: 'пшениця, яйце, соя, свинина' },
  { id: 'gyoza', kind: 'side', garnish: ['onion', 'chili'], theme: 'steam', name: 'Гьодза', price: 185, heat: 0, line: 'Шість штук з хрусткою мереживною скоринкою. Ділиться навпіл без сварок.', parts: ['Соковита свинина', 'Мереживна скоринка', 'Соєвий соус', 'Кунжут'], contains: 'пшениця, соя, кунжут, свинина' },
  { id: 'karaage', kind: 'side', garnish: ['lemon', 'chili'], theme: 'karaage', name: 'Карааге', price: 210, heat: 1, line: 'Курка в хрусткій скоринці, лимон і майонез із чилі.', parts: ['Курка в скоринці', 'Майонез із чилі', 'Лимон', 'Свіжа капуста'], contains: 'пшениця, яйце, соя, курка' },
  { id: 'mochi', kind: 'side', garnish: ['leaf', 'lemon'], theme: 'mochi', name: 'Пара мочі', price: 165, heat: 0, meatless: true, line: 'Одне з матчею, друге з юдзу. Одразу домовтеся, кому яке.', parts: ['Матча', 'Юдзу', 'М’ятний листок', 'Ягідний соус'], contains: 'молоко' }
];

export const RAMEN = DISHES.filter(dish => dish.kind === 'ramen');
export const byId = id => DISHES.find(dish => dish.id === id);
export const HEAT = ['Не гостро', 'Ледь гостро', 'Гостро', 'Дуже гостро'];
export const TIMES = ['12:30', '14:00', '17:00', '18:30', '20:00', '21:00'];
export const PAIRS = 6;
