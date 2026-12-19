/* Leckék – a SzE-learning előadásjegyzetek gondolatmenete alapján, saját szavakkal.
   Felépítés (kutatás alapján): kidolgozott példa lépésenként → „befejezendő” (fakuló) példa → visszakérdezés → generált gyakorlás.
   Blokktípusok: p (szöveg), key (szabály), ex (kidolgozott példa, lépésenként felfedve), fade (befejezendő példa),
   check (azonnali visszajelzésű kérdés), calc (a megoldó kiírja a hivatalos megoldást), graph (ábra),
   widget (interaktív), table, drill (generált feladat). */
window.LESSONS = {
  komb: [
    { id: 'helyek', title: 'Helyek kitöltése', mins: 6, blocks: [
      { t: 'p', html: 'A kombinatorikai kérdés mindig az, hogy <b>hányféleképpen</b> lehet valamit megtenni. A jegyzet szándékosan nem a „permutáció, variáció” neveket tanítja, hanem egy módszert: <b>helyről helyre</b> megszámoljuk, hány lehetőség marad, és a számokat összeszorozzuk.' },
      { t: 'ex', title: '5 ember, 5 szék', steps: [
        'Az első székre még bárki ülhet: <b>5</b> lehetőség.',
        'Bárki ült is le, a második székre <b>4</b> ember marad.',
        'Ugyanígy a harmadikra 3, a negyedikre 2, az ötödikre 1.',
        'Összesen 5·4·3·2·1 = <b>120</b>. Ezt röviden 5!-nak („5 faktoriális”) írjuk.',
      ] },
      { t: 'key', html: 'n különböző dolgot <b>n!</b>-féleképpen lehet sorba rendezni. Megállapodás: 0! = 1.' },
      { t: 'ex', title: 'Valódi hétjegyű szám a 0,1,…,6 jegyekből (mindegyik egyszer)', steps: [
        'A „valódi” szám nem kezdődhet 0-val, ezért az <b>első helyet töltjük ki először</b>: 6 lehetőség.',
        'A második helyre megint 6 jegy jöhet (a 0 már igen, az elsőként leírt jegy nem).',
        'Utána 5, 4, 3, 2, 1 lehetőség marad.',
        'Összesen 6·6·5·4·3·2·1 = 6·6! = <b>4320</b>.',
      ] },
      { t: 'fade', title: 'Most te fejezed be: a 3. és 4. helyen páratlan jegy áll', steps: [
        'A megkötött helyekkel kezdünk: a 3. helyre páratlan jegy kell (1, 3, 5) → 3 lehetőség.',
        'A 4. helyre is páratlan kell, egy már elfogyott → 2 lehetőség.',
        'Az 1. helyre se a 0, se a két leírt páratlan jegy nem jöhet → 4 lehetőség.',
        'A 2. helyre (itt a 0 már jöhet) szintén 4 lehetőség, majd az 5., 6., 7. helyre 3, 2, 1.',
      ], ask: { q: 'Hány ilyen hétjegyű szám van?', type: 'expr', answer: '576', explain: '3·2·4·4·3·2·1 = 576.' } },
      { t: 'check', q: 'Az 1,2,…,8 számjegyekből hány valódi négyjegyű szám készíthető, ha minden jegy legfeljebb egyszer szerepel?', type: 'expr', answer: '1680', explain: '8·7·6·5 = 1680 (itt nincs 0, így az első helyre is 8 lehetőség van).' },
      { t: 'drill', gen: 'komb-szam' },
    ] },
    { id: 'ismetles', title: 'Sorozatok ismétléssel és anélkül', mins: 5, blocks: [
      { t: 'ex', title: 'Négyjegyű számok az 1,…,7 jegyekből, ismétléssel', steps: [
        'Mind a négy helyre 7 jegy közül választhatunk, mert egy jegy többször is szerepelhet.',
        '7·7·7·7 = 7^4 = <b>2401</b>.',
        'Ha páros szám kell: az utolsó jegy 2, 4 vagy 6 (3 lehetőség), a többi három helyre 7-7 → 7^3·3 = <b>1029</b>.',
      ] },
      { t: 'key', html: 'k hosszú sorozat n különböző elemből:<br>• ismétléssel: <b>n^k</b><br>• ismétlés nélkül: <b>n·(n−1)·…·(n−k+1)</b>' },
      { t: 'ex', title: 'Ajándékok kisorsolása (15 megfejtő, TV, DVD, könyv)', steps: [
        'Mindenki legfeljebb 1 ajándékot nyerhet: a TV-t 15, a DVD-t 14, a könyvet 13 ember kaphatja → 15·14·13 = <b>2730</b>.',
        'Ha valaki több ajándékot is nyerhet: mindhárom ajándéknál 15 lehetőség → 15^3 = 3375.',
        'A díjak <b>különbözők</b>, ezért számít, ki melyiket kapja — ez sorozat, nem kiválasztás.',
      ] },
      { t: 'check', q: '20 ember között 4 különböző díjat osztanak ki, egy ember több díjat is kaphat. Hányféleképpen?', type: 'expr', answer: '20^4', explain: 'Mind a 4 díjnál 20 lehetőség: 20^4 = 160 000.' },
      { t: 'drill', gen: 'komb-dij' },
    ] },
    { id: 'kivalasztas', title: 'Kiválasztás: n alatt k', mins: 7, blocks: [
      { t: 'ex', title: 'Ötöslottó: hányféle eredmény lehet?', steps: [
        'Húzásonként számolva: 90·89·88·87·86 lehetőség.',
        'De a lottónál a húzás sorrendje nem számít: ugyanazt az 5 számot 5! sorrendben is kihúzhatták.',
        'Ezért minden eredményt 5!-szor számoltunk: 90·89·88·87·86 / 5! = <b>43 949 268</b>.',
      ] },
      { t: 'key', html: 'C(n,k) = n·(n−1)·…·(n−k+1) / k! („n alatt a k”).<br>n különböző dologból k darabot (sorrend nélkül) <b>C(n,k)</b>-féleképpen választhatunk ki.' },
      { t: 'ex', title: 'Pontosan 3 találat egy szelvénnyel', steps: [
        'A megjelölt 5 számból 3-at húznak ki: C(5,3) lehetőség.',
        'A többi 85 számból 2-t: C(85,2) lehetőség.',
        'Bármelyik 3-ast is találjuk el, a maradék kettő mindig C(85,2)-féle → szorzat: C(5,3)·C(85,2).',
      ] },
      { t: 'check', q: 'Hány esetben lesz pontosan 2 találatunk az ötöslottón (egy szelvény)?', type: 'expr', answer: 'C(5,2)*C(85,3)', explain: 'A mi 5 számunkból 2, a többi 85-ből 3: C(5,2)·C(85,3).' },
      { t: 'ex', title: '1. mintavizsga, 1b', steps: [
        'Pontosan 2 db 20-nál kisebb: az 1–19 közti 19 számból 2 → C(19,2).',
        'Pontosan 1 db 50-nél nagyobb: az 51–90 közti 40 számból 1 → C(40,1).',
        'A maradék 2 szám a 20–50 közti 31 számból → C(31,2).',
        'Szorzat: C(19,2)·C(31,2)·C(40,1). (Az összeadás tipikus ZH-hiba!)',
      ] },
      { t: 'check', q: '3 egyforma TV-t sorsolnak ki 50 ember között, mindenki legfeljebb 1-et kaphat. Hányféleképpen?', type: 'choice', options: ['C(50,3)', '50·49·48', '50^3'], answer: 'C(50,3)', explain: 'A TV-k egyformák, csak az számít, KIK kapnak — kiválasztás.' },
      { t: 'drill', gen: 'komb-lotto' },
    ] },
    { id: 'azonos', title: 'Azonos elemek sorba rendezése', mins: 5, blocks: [
      { t: 'ex', title: 'Hány 9 betűs „szó” készíthető az A,A,B,B,B,C,C,C,C betűkből?', steps: [
        'Színezzük ki az azonos betűket, mintha különbözők volnának: 9! szó.',
        'Így minden szót többször számoltunk: a két A-t 2!, a három B-t 3!, a négy C-t 4! sorrendben írhattuk.',
        '9!/(2!·3!·4!) = <b>1260</b>.',
      ] },
      { t: 'ex', title: 'Valódi 10-jegyű szám a 0,0,0,1,1,1,1,2,2,2 jegyekből', steps: [
        'Különböztessük meg a jegyeket. Első helyre csak a 7 nem-0 jegy jöhet, utána 9, 8, … → 7·9!.',
        'Leosztunk az azonosakkal: 3! (0-k), 4! (1-esek), 3! (2-esek).',
        '7·9!/(3!·4!·3!) = <b>2940</b>.',
      ] },
      { t: 'check', q: 'Hány (nem feltétlenül értelmes) 10 betűs szó alkotható a LEHETETLEN szó betűiből?', type: 'expr', answer: '10!/(4!*2!*2!)', explain: 'E: 4, L: 2, T: 2, H: 1, N: 1 → 10!/(4!·2!·2!) = 37 800.' },
      { t: 'drill', gen: 'komb-anagramma' },
    ] },
    { id: 'komplementer', title: 'Komplementer és esetszétválasztás', mins: 6, blocks: [
      { t: 'key', html: '„Van benne…”, „legalább egy…” → <b>összes − egy sincs</b>. Gyakran sokkal rövidebb, mint az esetek összeadása.' },
      { t: 'ex', title: 'Négyjegyű számok 1,…,8-ból (ismétlés nélkül), amelyekben van 3-as', steps: [
        'Összes: 8·7·6·5 = 1680.',
        '3-as nélkül (7 jegyből): 7·6·5·4 = 840.',
        'Van benne 3-as: 1680 − 840 = <b>840</b>.',
      ] },
      { t: 'ex', title: 'Kovács úr nyer valamit (15 ember, 3 különböző ajándék)', steps: [
        'I. megoldás: összes 15·14·13 = 2730, Kovács nélkül 14·13·12 = 2184 → 2730 − 2184 = 546.',
        'II. megoldás (esetszétválasztás): Kovács a TV-t, a DVD-t vagy a könyvet nyeri; mindhárom esetben a másik két ajándék 14·13 = 182-féle → 3·182 = 546.',
      ] },
      { t: 'ex', title: '2. mintavizsga, 1a: hétjegyű számok, melyekben a jegyek szorzata 0', steps: [
        'A szorzat pontosan akkor 0, ha van 0 jegy.',
        'Összes valódi hétjegyű: 9·10^6. Amelyikben nincs 0: 9^7.',
        'Eredmény: 9·10^6 − 9^7.',
      ] },
      { t: 'check', q: 'Hány valódi ötjegyű számban van 4-es számjegy?', type: 'expr', answer: '37512', explain: 'Összes 9·10^4 = 90 000, 4-es nélkül 8·9^4 = 52 488 → 37 512.' },
    ] },
    { id: 'szetoszt', title: 'Egyforma dolgok szétosztása', mins: 7, blocks: [
      { t: 'ex', title: 'Fagyikehely: 3 fajtából 5 gombóc (a sorrend nem számít)', steps: [
        'Kódoljuk 0-1 sorozattal: minden fajtához egy 1-es, utána annyi 0, ahány gombóc abból van.',
        'Pl. 2 csoki, 1 eper, 2 vanília: 1 00 1 0 1 00 → 10010100.',
        'Minden kehelynek egy olyan sorozat felel meg, ami 1-gyel kezdődik, és 3 db 1-est, 5 db 0-t tartalmaz (és fordítva).',
        'Az első hely biztos 1-es, a maradék 7 helyből kell az 5 nulla helyét kiválasztani: C(7,5) = <b>21</b>.',
      ] },
      { t: 'key', html: 'n fajtából k darab, ismétléssel, sorrend nélkül: <b>C(n+k−1, k)</b>.<br>Ugyanez: k egyforma tárgy n ember (doboz) között: C(k+n−1, n−1).' },
      { t: 'ex', title: '10 000 Ft szétosztása 5 ember között (legkisebb egység 5 Ft)', steps: [
        '10 000 Ft = 2000 db 5 forintos „egyforma tárgy”, 5 ember között.',
        'C(2000+5−1, 5−1) = C(2004,4) = C(2004,2000).',
        'Ha mindenki legalább 1000 Ft-ot kap: előre kiosztunk 5·200 egységet, a maradék 1000 egység: C(1004,4) = C(1004,1000).',
      ] },
      { t: 'check', q: '5 pár egyforma zoknit 6 fiókos szekrénybe rakunk. Hányféleképpen?', type: 'expr', answer: 'C(10,5)', explain: 'k = 5 tárgy, n = 6 fiók: C(5+6−1, 5) = C(10,5) = 252.' },
      { t: 'drill', gen: 'komb-szetoszt' },
    ] },
  ],

  szam: [
    { id: 'kongr', title: 'Oszthatóság, maradék, kongruencia', mins: 6, blocks: [
      { t: 'p', html: '<b>a | b</b> (a osztója b-nek), ha van olyan c egész, hogy b = a·c. Maradékos osztás: a = q·m + r, ahol 0 ≤ r < m.' },
      { t: 'key', html: '<b>a ≡ b mod (m)</b> pontosan akkor, ha m | a − b, vagyis a és b ugyanazt a maradékot adja m-mel osztva.<br>Kongruenciák összeadhatók, szorozhatók, hatványozhatók (ugyanazzal a modulussal).' },
      { t: 'ex', title: 'Trükk: 40399997 maradéka 2020-szal osztva', steps: [
        '2020·20000 = 40 400 000, és 40 399 997 = 40 400 000 − 3.',
        'Tehát 40399997 ≡ −3 ≡ 2017 mod (2020).',
        'Ezért 40399997^27 ≡ 2017^27 mod (2020) — a hatványozásnál már a kicsi számmal dolgozunk.',
      ] },
      { t: 'check', q: 'Igaz-e, hogy 17 ≡ −3 mod (5)?', type: 'yesno', answer: 'igen', explain: '17 − (−3) = 20, és 5 | 20.' },
      { t: 'check', q: 'Mennyi 1111111 maradéka 231-gyel osztva?', type: 'int', answer: '1', explain: '231·4810 = 1 111 110, tehát a maradék 1.' },
    ] },
    { id: 'euklidesz', title: 'Legnagyobb közös osztó, Euklideszi-algoritmus', mins: 6, blocks: [
      { t: 'key', html: 'lnko(a, b) = lnko(b, a mod b). Ezt ismételjük, amíg a második szám 0 nem lesz; ekkor az első szám az lnko.' },
      { t: 'ex', title: 'lnko(33, 211)', steps: [
        '(33, 211) → (211, 33 mod 211 = 33)',
        '(211, 33) → (33, 211 mod 33 = 13)',
        '(33, 13) → (13, 7) → (7, 6) → (6, 1) → (1, 0)',
        'A második szám 0 lett, így lnko(33, 211) = <b>1</b>.',
      ] },
      { t: 'widget', w: 'euclid', a: 84, b: 120 },
      { t: 'check', q: 'Mennyi lnko(84, 120)?', type: 'int', answer: '12', explain: '(84,120) → (120,84) → (84,36) → (36,12) → (12,0).' },
    ] },
    { id: 'modeuk', title: 'Módosított Euklideszi-algoritmus', mins: 8, blocks: [
      { t: 'p', html: 'A cél: olyan x, y egészek, melyekre <b>lnko(a,b) = a·x + b·y</b>. A táblázat oszlopai: a | b | ⌊a/b⌋ | lnko | x | y. Lefelé az Euklideszi-algoritmust futtatjuk, felfelé visszafelé számoljuk x-et és y-t.' },
      { t: 'key', html: 'Utolsó sor (d, 0): x = 1, y = 0 (mert d = d·1 + 0·0).<br>Felfelé: <b>x = az alatta lévő y</b>, <b>y = alatta lévő x − ⌊a/b⌋·alatta lévő y</b>.' },
      { t: 'calc', kind: 'euk', a: 33, b: 211 },
      { t: 'p', html: 'Miért működik? Ha az alsó sorban d = b·x′ + (a mod b)·y′, és a mod b = a − ⌊a/b⌋·b, akkor átrendezve d = a·y′ + b·(x′ − ⌊a/b⌋·y′).' },
      { t: 'fade', title: 'Számold ki a (13, 7) sort!', steps: [
        'A (13, 7) sorban ⌊13/7⌋ = 1.',
        'Az alatta lévő (7, 6) sorban x = 1, y = −1.',
        'x = az alatta lévő y = −1.',
      ], ask: { q: 'Mennyi lesz y ebben a sorban?', type: 'int', answer: '2', explain: 'y = 1 − 1·(−1) = 2. Ellenőrzés: 13·(−1) + 7·2 = 1.' } },
      { t: 'drill', gen: 'szam-euk' },
    ] },
    { id: 'linkong', title: 'Lineáris kongruencia és diofantikus egyenlet', mins: 8, blocks: [
      { t: 'key', html: 'ax ≡ b mod (m) ⇔ m | ax − b ⇔ <b>b = a·x + m·y′</b> (diofantikus egyenlet).<br>Megoldás pontosan akkor van, ha <b>lnko(a, m) | b</b>. Ha x₀ megoldás, akkor minden x₀ + C·m/lnko(a,m) is az.' },
      { t: 'ex', title: '33x ≡ 1 mod (211)', steps: [
        'Átírva: 1 = 33x + 211y′.',
        'A módosított Euklidesz (33; 211)-re: 1 = 33·32 + 211·(−5).',
        'Tehát x = 32 megoldás, és minden x = 32 + C·211 is az.',
        'Ellenőrzés: 33·32 = 1056 = 5·211 + 1 ✓',
      ] },
      { t: 'calc', kind: 'cong', a: 49, b: 279, m: 3000, shift: 123 },
      { t: 'check', q: 'Adj meg egy x-et, melyre 7x ≡ 1 mod (26)!', type: 'congx', a: 7, b: 1, m: 26, explain: 'x = 15: 7·15 = 105 = 4·26 + 1. (Bármely 15 + 26C jó.)' },
      { t: 'check', q: 'Van-e megoldása a 22x ≡ 23 mod (242) kongruenciának?', type: 'yesno', answer: 'nem', explain: 'lnko(22, 242) = 22, ami nem osztója 23-nak.' },
      { t: 'drill', gen: 'szam-kong' },
      { t: 'drill', gen: 'szam-dio' },
    ] },
    { id: 'hatvany', title: 'Moduláris hatványozás', mins: 7, blocks: [
      { t: 'key', html: '1. Az alapot redukáld: a ≡ r mod (m).<br>2. Ismételt négyzetre emelés: r, r^2, r^4, r^8, … — <b>minden lépés után maradékot veszel</b>.<br>3. A kitevőt kettőhatványok összegére bontod, és a megfelelő maradékokat szorzod (közben is redukálva).' },
      { t: 'calc', kind: 'pow', a: 40399997, e: 27, m: 2020 },
      { t: 'check', q: 'Mennyi 3^13 maradéka 7-tel osztva?', type: 'int', answer: '3', explain: '3^2 = 9 ≡ 2, 3^4 ≡ 4, 3^8 ≡ 16 ≡ 2; 13 = 8+4+1 → 2·4·3 = 24 ≡ 3.' },
      { t: 'drill', gen: 'szam-pow' },
    ] },
    { id: 'rsa', title: 'RSA', mins: 8, blocks: [
      { t: 'ex', title: 'Kulcsgenerálás', steps: [
        'Két prím: p, q. N = p·q, és (p−1)(q−1).',
        'e: 1 < e < (p−1)(q−1), lnko(e, (p−1)(q−1)) = 1.',
        'd: e·d ≡ 1 mod ((p−1)(q−1)), 1 ≤ d < (p−1)(q−1) — módosított Euklidesszel.',
        'Nyilvános kulcs: P = (N, e). Titkos kulcs: S = (N, d).',
      ] },
      { t: 'key', html: 'Kódolás: P(M) = M^e mod N, S(M) = M^d mod N, és <b>S(P(M)) = P(S(M)) = M</b>.<br>„A titkos kulccsal kódolva C-t kapjuk” → az eredetit a NYILVÁNOS kulccsal kapjuk vissza (és fordítva).' },
      { t: 'calc', kind: 'rsa', p: 13, q: 31, e: 37, msg: 7, op: 'e' },
      { t: 'check', q: 'p = 5, q = 11, e = 3. Mennyi d?', type: 'int', answer: '27', explain: '(p−1)(q−1) = 40, 3·27 = 81 = 2·40 + 1.' },
      { t: 'check', q: 'A titkos kulccsal kódolt üzenet C. Hogyan kapjuk vissza az eredetit?', type: 'choice', options: ['C^e mod N', 'C^d mod N', 'C mod (p−1)(q−1)'], answer: 'C^e mod N', explain: 'P(S(M)) = M, vagyis a nyilvános kulcsot (e) kell alkalmazni.' },
      { t: 'drill', gen: 'szam-rsa' },
    ] },
  ],

  folyam: [
    { id: 'halozat', title: 'Hálózat és folyam', mins: 5, blocks: [
      { t: 'p', html: '<b>Hálózat</b>: irányított gráf egy s forrással és egy t nyelővel, minden élen c kapacitással. <b>Folyam</b>: minden élre egy f érték, ahol 0 ≤ f ≤ c, és minden belső pontba ugyanannyi folyik be, mint ki. A folyam <b>értéke</b> az s-ből kifolyó mennyiség.' },
      { t: 'graph', key: 'g35', flows: [7, 5, 7, 5, 0, 0, 7, 5] },
      { t: 'check', q: 'Mennyi az ábrán látható folyam értéke?', type: 'int', answer: '12', explain: 's-ből kifolyó: 7 + 5 = 12 (ugyanennyi érkezik t-be: 7 + 5).' },
      { t: 'check', q: 'Lehet-e folyam, ha az A pontba 7 folyik be, de csak 6 folyik ki?', type: 'yesno', answer: 'nem', explain: 'Belső pontban a be- és kifolyó mennyiségnek meg kell egyeznie (megmaradás).' },
    ] },
    { id: 'vagas', title: 'Vágás és értéke', mins: 6, blocks: [
      { t: 'key', html: 'Vágás: X ponthalmaz, melyre s ∈ X és t ∉ X. Értéke: az <b>X-ből kilépő</b> élek kapacitásainak összege. Minden folyam értéke ≤ minden vágás értéke.' },
      { t: 'graph', key: 'mv1net', X: ['s', 'A', 'D'] },
      { t: 'ex', title: '1. mintavizsga 3a: az (s, A, D) vágás', steps: [
        'X = {s, A, D}. Kilépő élek: (s,I) 9, (s,F) 2, (s,G) 3, (D,F) 6, (A,B) 10, (A,I) 6.',
        'A (D,A) él X-en belül marad, nem számít. X-be belépő él itt nincs, de az sem számítana.',
        '9 + 2 + 3 + 6 + 10 + 6 = <b>36</b>.',
      ] },
      { t: 'check', q: 'A 2. mintavizsga hálózatában mennyi az (s, B, C) vágás értéke?', type: 'int', answer: '50', graph: 'mv2net', explain: '(s,A) 10 + (s,D) 6 + (s,F) 12 + (B,E) 8 + (C,E) 3 + (C,t) 11 = 50.' },
      { t: 'drill', gen: 'folyam-vagas' },
    ] },
    { id: 'javito', title: 'Javító út', mins: 8, blocks: [
      { t: 'key', html: 'Javító út: s-ből t-be menő út, az élek irányát nem kell követni.<br>• <b>Előre él</b> (az út irányában): f < c kell, szabad kapacitás c − f.<br>• <b>Hátra él</b> (az út irányával szemben): f > 0 kell, ennyit „vissza lehet venni”.<br>δ = a minimum ezek közül; előre élen +δ, hátra élen −δ.' },
      { t: 'p', html: 'Próbáld ki: kattints a pontokra s-től t-ig. A hátra élek akkor kellenek, ha egy korábbi út „rossz helyre” küldte a folyamot.' },
      { t: 'widget', w: 'ff', key: 'g35' },
      { t: 'check', q: 'Egy javító úton az előre élek szabad kapacitásai 4, 7 és 2, a hátra él folyama 3. Mennyi δ?', type: 'int', answer: '2', explain: 'δ = min(4, 7, 2, 3) = 2.' },
      { t: 'drill', gen: 'folyam-epit' },
    ] },
    { id: 'ff', title: 'Ford–Fulkerson, max. folyam = min. vágás', mins: 8, blocks: [
      { t: 'ex', title: 'Az algoritmus', steps: [
        'Kezdetben minden élen 0 a folyam.',
        'Amíg van javító út: keress egyet (a vizsgán az elsőt megadják), számold ki δ-t, és módosítsd a folyamot.',
        'Ha nincs több javító út, a folyam maximális.',
        'X = azok a pontok, ahova s-ből még javító úton el lehet jutni. Ez minimális vágás, és értéke = a max. folyam értéke.',
      ] },
      { t: 'calc', kind: 'ff', key: 'mv1net', first: 's,A,B,C,E,t' },
      { t: 'check', q: 'A maximális folyam 15, egy vágás értéke 19. Minimális-e ez a vágás?', type: 'yesno', answer: 'nem', explain: 'Minimális vágás értéke = max. folyam értéke = 15 < 19.' },
      { t: 'drill', gen: 'folyam-max' },
    ] },
  ],

  graf: [
    { id: 'alap', title: 'Alapfogalmak, fokszámtétel', mins: 6, blocks: [
      { t: 'p', html: 'Gráf: G = (V, E), V a pontok, E az élek halmaza. Hurokél: két vége ugyanaz; párhuzamos élek: ugyanaz a két végpont. <b>Egyszerű gráf</b>: nincs hurok- és párhuzamos él. Egy pont <b>fokszáma</b> a rá illeszkedő élek száma (a hurok 2-t ad). <b>Kₙ</b>: n pontú teljes gráf, bármely két pont szomszédos.' },
      { t: 'key', html: 'A fokszámok összege = 2·(élek száma). Következmény: a páratlan fokú pontok száma páros.<br>Kₙ: n(n−1)/2 éle van, minden pont foka n−1.' },
      { t: 'check', q: 'Hány éle van K10-nek?', type: 'int', answer: '45', explain: '10·9/2 = 45.' },
      { t: 'check', q: 'Létezik-e gráf az (5,4,3,3,2) fokszámokkal?', type: 'yesno', answer: 'nem', explain: 'Az összeg 17, páratlan — nem lehet 2·|E|.' },
      { t: 'p', html: 'Séta: egymás utáni élek sorozata; <b>út</b>: nincs ismétlődő pont; <b>kör</b>: zárt, a kezdőponton kívül nincs ismétlődés. Összefüggő: bármely két pont között van út.' },
    ] },
    { id: 'matrix', title: 'Szomszédsági és illeszkedési mátrix', mins: 6, blocks: [
      { t: 'key', html: 'Szomszédsági mátrix: n×n, az i. sor j. eleme az i és j közti élek száma. Egyszerű gráfban: <b>1-esek száma = 2|E| = fokszámösszeg</b>, <b>0-k száma = n² − 2|E|</b> (a főátló is 0!).<br>Illeszkedési mátrix: n×m, minden oszlopban két 1-es (az él két vége).' },
      { t: 'ex', title: '1. mintavizsga 4a', steps: [
        '10 pont, fokszámok (8,8,8,8,8,8,9,9,x,x+2), a szomszédsági mátrixban 18 db 0 van.',
        'A mátrixnak 100 eleme van, így 100 − 18 = 82 db 1-es van.',
        '82 = fokszámösszeg = 48 + 18 + x + (x + 2) = 68 + 2x.',
        '<b>x = 7</b>.',
      ] },
      { t: 'check', q: 'Egy 20 pontú egyszerű gráfban minden pont foka 5. Hány 0 van a szomszédsági mátrixban?', type: 'int', answer: '300', explain: '400 − 20·5 = 300.' },
      { t: 'drill', gen: 'graf-fokszam' },
    ] },
    { id: 'prufer', title: 'Fák és a Prüfer-kód', mins: 9, blocks: [
      { t: 'p', html: '<b>Fa</b>: összefüggő, körmentes gráf. Egy n pontú fának pontosan n−1 éle van, és (n ≥ 2 esetén) legalább két elsőfokú pontja (levele). <b>Feszítőfa</b>: a gráf összes pontját tartalmazó részfa.' },
      { t: 'key', html: '<b>Kódolás</b>: hagyd el a legkisebb sorszámú elsőfokú pontot, és írd fel a <b>szomszédját</b>; ismételd, amíg egy pont marad. A kód hossza n−1, az utolsó tag n.<br><b>Dekódolás</b>: vᵢ = a legkisebb sorszám, ami nem szerepel a (v₁,…,vᵢ₋₁, uᵢ,…,uₙ₋₁) sorozatban; a fa élei (uᵢ, vᵢ).' },
      { t: 'calc', kind: 'prufDec', code: '2,9,3,5,5,9,6,9' },
      { t: 'calc', kind: 'prufEnc', n: 9, edges: '(2,1),(9,2),(3,4),(5,3),(5,7),(9,5),(6,8),(9,6)' },
      { t: 'key', html: '<b>Cayley-tétel</b>: az {1, …, n} pontokon n^{n−2} különböző fa adható meg (a Prüfer-kód kölcsönösen egyértelmű).' },
      { t: 'check', q: 'Hány fa adható meg az 1, …, 8 pontokon?', type: 'expr', answer: '8^6', explain: 'Cayley: 8^(8−2) = 8^6.' },
      { t: 'drill', gen: 'graf-prufer-dek' },
      { t: 'drill', gen: 'graf-prufer-kod' },
    ] },
    { id: 'euler', title: 'Euler- és Hamilton-kör', mins: 8, blocks: [
      { t: 'key', html: '<b>Euler-kör</b>: minden élen pontosan egyszer átmenő körséta. Összefüggő gráfban pontosan akkor van, ha <b>minden fok páros</b>. Euler-út: a páratlan fokú pontok száma 0 vagy 2.' },
      { t: 'key', html: '<b>Hamilton-kör</b>: minden ponton pontosan egyszer átmenő kör. Nincs rá „akkor és csak akkor” feltétel, csak elégséges és kizáró tételek:<br>• <b>Dirac</b>: n ≥ 3 pontú egyszerű gráfban, ha minden fok ≥ n/2, akkor van Hamilton-kör.<br>• Ha k pont elhagyása után <b>több mint k</b> komponens marad, nincs Hamilton-kör.<br>• A másodfokú pontok mindkét éle kötelező — ha ezek már egy kisebb kört zárnak, nincs Hamilton-kör.' },
      { t: 'graph', key: 'mv2g' },
      { t: 'ex', title: '2. mintavizsga 5c: nincs Hamilton-kör', steps: [
        'Másodfokú pontok: A, C, G, F. Mindkét élüknek benne kell lennie egy Hamilton-körben: (A,B), (A,D), (B,C), (C,F), (D,G), (G,H), (H,F).',
        'Ezek már egy kört zárnak: B − A − D − G − H − F − C − B, ami nem tartalmazza E-t → <b>nincs Hamilton-kör</b>.',
        'Komponens-érvvel: B, D, H elhagyása után 4 komponens marad ({A}, {E}, {G}, {C, F}), ami több, mint 3.',
      ] },
      { t: 'check', q: 'Van-e Euler-kör a K7 gráfban?', type: 'yesno', answer: 'igen', explain: 'Minden fok 6, páros, és K7 összefüggő.' },
      { t: 'check', q: 'Az ötpontú körben minden fok 2 < 5/2, mégis van Hamilton-kör. Ellentmond ez a Dirac-tételnek?', type: 'yesno', answer: 'nem', explain: 'A Dirac-tétel csak elégséges feltétel, a megfordítása nem igaz.' },
      { t: 'drill', gen: 'graf-kn' },
    ] },
  ],

  logika: [
    { id: 'muveletek', title: 'Kijelentések és logikai műveletek', mins: 6, blocks: [
      { t: 'p', html: 'Kijelentés: olyan kijelentő mondat, amelyről eldönthető, hogy igaz (i) vagy hamis (h). |A| az A logikai értéke.' },
      { t: 'table', head: ['A', 'B', '¬A', 'A ∧ B', 'A ∨ B', 'A → B', 'A ↔ B'], rows: [['i', 'i', 'h', 'i', 'i', 'i', 'i'], ['i', 'h', 'h', 'h', 'i', 'h', 'h'], ['h', 'i', 'i', 'h', 'i', 'i', 'h'], ['h', 'h', 'i', 'h', 'h', 'i', 'i']] },
      { t: 'key', html: 'Az implikáció <b>csak akkor hamis</b>, ha az előtag igaz és az utótag hamis. Hamis előtagból bármi „következik”: „ha délelőtt esik, akkor uszodába megyek” — ha nem esik, az állítás akármit csinálok is, igaz marad.' },
      { t: 'check', q: '„Ha a 100 osztható 3-mal, akkor a 100 osztható 7-tel.” Igaz?', type: 'yesno', answer: 'igen', explain: 'Az előtag hamis, így az implikáció igaz.' },
      { t: 'check', q: '„A 10 páros akkor és csak akkor, ha a 9 osztható 4-gyel.” Igaz?', type: 'yesno', answer: 'nem', explain: 'i ↔ h = h.' },
    ] },
    { id: 'tabla', title: 'Értéktábla és azonosságok', mins: 7, blocks: [
      { t: 'key', html: '<b>De Morgan</b>: ¬(A ∨ B) ≡ ¬A ∧ ¬B, ¬(A ∧ B) ≡ ¬A ∨ ¬B.<br><b>Disztributivitás</b>: A ∨ (B ∧ C) ≡ (A ∨ B) ∧ (A ∨ C), A ∧ (B ∨ C) ≡ (A ∧ B) ∨ (A ∧ C).<br>Továbbá: A → B ≡ ¬A ∨ B, A ↔ B ≡ (A → B) ∧ (B → A), ¬¬A ≡ A.' },
      { t: 'p', html: 'Írj be egy formulát, és nézd meg az értéktábláját. A sorok sorrendje a jegyzetben: i i i, i i h, i h i, … (az első változó változik a leglassabban).' },
      { t: 'widget', w: 'tt', f: 'p ∨ (q ∧ r); (p ∨ q) ∧ (p ∨ r)' },
      { t: 'drill', gen: 'logika-ekv' },
      { t: 'drill', gen: 'logika-tabla' },
    ] },
    { id: 'formal', title: 'Szöveg → formula', mins: 6, blocks: [
      { t: 'table', head: ['Mondat', 'Formula'], rows: [['ha A, akkor B', 'A → B'], ['A csak akkor, ha B', 'A → B'], ['A akkor és csak akkor, ha B', 'A ↔ B'], ['A és B közül legalább az egyik', 'A ∨ B'], ['legfeljebb az egyik', '¬(A ∧ B)'], ['sem A, sem B', '¬A ∧ ¬B'], ['nem igaz, hogy ha A, akkor B', 'A ∧ ¬B']] },
      { t: 'p', html: 'Tipp: a vizsgán a változókat érdemes a szöveg „ártatlan / nyer” alakjára választani, ahogy a hivatalos megoldás is: p: A ártatlan, q: B ártatlan, r: C ártatlan. Ekkor „C bűnös” = ¬r.' },
      { t: 'drill', gen: 'logika-formal' },
    ] },
    { id: 'kovet', title: 'Következtetési szabály', mins: 8, blocks: [
      { t: 'key', html: 'F₁, …, Fₙ ⊨ G (G logikai következménye a premisszáknak), ha <b>minden</b> olyan interpretációban, ahol az összes premissza igaz, G is igaz.<br>Nem helyes, ha van <b>ellenpélda</b>: egy sor, ahol minden premissza igaz, de G hamis.' },
      { t: 'ex', title: '1. mintavizsga 5a: a rablás', steps: [
        'p: A ártatlan, q: B ártatlan, r: C ártatlan.',
        '1. „B akkor és csak akkor ártatlan, ha C ártatlan”: q ↔ r. 2. „Ha C bűnös, A is bűnös”: ¬r → ¬p. 3. „Legfeljebb az egyik bűnös”: p ∨ q.',
        'Kérdés: q ↔ r; ¬r → ¬p; p ∨ q ⊨ ¬q ?',
        'Értéktáblával: |p| = |q| = |r| = i esetén mindhárom premissza igaz, ¬q hamis → <b>nem következik</b>.',
      ] },
      { t: 'calc', kind: 'ent', prem: 'q<->r; ¬r->¬p; p v q', concl: '¬q' },
      { t: 'drill', gen: 'logika-kovet' },
    ] },
    { id: 'dnf', title: 'Diszjunktív normálforma', mins: 6, blocks: [
      { t: 'key', html: 'Teljes DNF az értéktáblából: minden <b>igaz</b> sorhoz egy konjunkció, amiben a változó negálatlanul szerepel, ha i, negálva, ha h. A konjunkciókat ∨ köti össze.' },
      { t: 'calc', kind: 'dnf', f: '(p->q)<->(q v r)' },
      { t: 'check', q: 'Hány tagú a (p ∧ q) → ¬r teljes DNF-je?', type: 'int', answer: '7', explain: 'Csak a p = q = r = i sorban hamis, a többi 7 sor igaz.' },
      { t: 'drill', gen: 'logika-tabla' },
    ] },
  ],

  algo: [
    { id: 'kruskal', title: 'Minimális feszítőfa: Kruskal', mins: 7, blocks: [
      { t: 'p', html: 'Súlyozott gráfban a <b>minimális súlyú feszítőfa</b> az a feszítőfa, amelynek éleinek összsúlya a legkisebb.' },
      { t: 'key', html: '<b>Kruskal</b>: az összes pontból álló, él nélküli gráfból indul. Az éleket súly szerint növekvő sorrendben nézi, és hozzáveszi, ha <b>nem keletkezik kör</b>. n−1 él után kész.' },
      { t: 'widget', w: 'algo', kind: 'kruskal', key: 'mv2g' },
      { t: 'check', q: 'A 2. mintavizsga gráfjában melyik élt veszi hozzá elsőként a Kruskal-algoritmus?', type: 'choice', options: ['(D,G)', '(H,F)', '(D,E)', '(A,B)'], answer: '(D,G)', explain: '(D,G) súlya 2, ez a legkisebb.' },
      { t: 'drill', gen: 'algo-kruskal' },
    ] },
    { id: 'prim', title: 'Minimális feszítőfa: Prim', mins: 6, blocks: [
      { t: 'key', html: '<b>Prim</b>: egyetlen pontból indul, és mindig a fából <b>kilépő</b> (egyik vége a fában, másik nem) legkisebb súlyú élt veszi hozzá, az új ponttal együtt. A Kruskal erdőt épít, ami a végén összeáll; a Prim végig egy fát növeszt.' },
      { t: 'widget', w: 'algo', kind: 'prim', key: 'mv1g', start: 'G' },
      { t: 'p', html: 'A vizsgán így írd: „A Prim algoritmus abból a gráfból indul ki, amelyik egyedül a G pontot tartalmazza. Az 1. lépésben hozzáveszi a (G,D) élt és a D pontot, a 2. lépésben …”' },
      { t: 'drill', gen: 'algo-prim' },
    ] },
    { id: 'dijkstra', title: 'Legrövidebb utak: Dijkstra', mins: 10, blocks: [
      { t: 'key', html: 'Kezdetben d(s) = 0, a többi ∞, S = az összes pont. Minden iterációban:<br>1. S-ből kivesszük a <b>legkisebb d értékű</b> v pontot („közelít”).<br>2. v minden S-beli u szomszédjára: ha d(v) + c(v,u) < d(u), akkor d(u) := d(v) + c(v,u), és u szülője v.<br>Amíg |S| > 1. A táblázatban a „6A” jelentése: érték 6, szülő A.' },
      { t: 'widget', w: 'algo', kind: 'dijkstra', key: 'mv1g', start: 'A' },
      { t: 'check', q: 'Az 1. mintavizsga gráfjában az A-ból indulva az első iteráció után (A kivéve) melyik pontot veszi ki a 2. iterációban?', type: 'choice', options: ['B', 'D', 'C', 'G'], answer: 'B', explain: 'A után d(B) = 6, d(D) = 8, a többi ∞ — B a legkisebb.' },
      { t: 'drill', gen: 'algo-dijkstra' },
    ] },
    { id: 'hamilton', title: 'Hamilton-kör a vizsgán', mins: 4, blocks: [
      { t: 'p', html: 'A 6. feladat gyakran kérdezi: „Létezik-e a gráfban Hamilton-kör? Indokolja!” (2 pont).' },
      { t: 'ex', title: 'Ha van: adj meg egyet', steps: ['1. mintavizsga: A − B − E − C − F − H − G − D − A. Elég felírni és ellenőrizni, hogy minden pont pontosan egyszer szerepel.'] },
      { t: 'ex', title: 'Ha nincs: indokolj', steps: ['k pont elhagyásával több mint k komponens → nincs (pl. a 2. mintavizsga gráfjában B, D, H elhagyásával 4 komponens marad).', 'Vagy: a másodfokú pontok éleinek benne kell lenniük; ha ezek már egy kisebb kört zárnak, nincs Hamilton-kör.'] },
      { t: 'check', q: 'Egy 10 pontú egyszerű gráfban minden pont foka legalább 5. Biztosan van benne Hamilton-kör?', type: 'yesno', answer: 'igen', explain: 'Dirac-tétel: fok ≥ n/2 = 5.' },
      { t: 'drill', gen: 'algo-tav' },
    ] },
  ],
};
