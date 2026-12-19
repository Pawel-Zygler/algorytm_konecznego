<!-- Plik generowany: node scripts/v3/gen_widoki.mjs. Nie edytuj ręcznie, zmieniaj docs/v3/dane/stwierdzenia.json albo reguły. -->
# Przypisanie 131 stwierdzeń do planu migracji

Każde stwierdzenie trafia do PR04 (dane v3 w runtime) i PR08 (pytanie do tekstu w etapie LLM). Kolumna „PR” to PR, który wprowadza jego logikę: węzły rysunku 1 → PR05, stwierdzenia z wetem → PR06, quincunx → PR09, czas → PR10, pozostałe sygnały (zgodność kolumn, przewaga w mieszance, dowody w karcie wyniku) → PR07. Opis PR-ów: `../PLAN-MIGRACJI.md`, część 3.

| id | wyznacznik | stwierdzenie | weta | diagram | reguły | PR |
|---|---|---|---|---|---|---|
| TP-01 | Trójprawo | Monogamia jest prawną zasadą małżeństwa (wielożeństwo jest prawnie zakazane). | łac | — | prawo R-01; prawo R-07; prawo tab. H | PR06 weta |
| TP-02 | Trójprawo | Małżeństwo monogamiczne jest dożywotnie (nierozerwalne, prawo nie zna rozwodu). | łac | — | prawo R-07; prawo tab. H | PR06 weta |
| TP-03 | Trójprawo | Prawo dopuszcza pełną poligamię (wiele równorzędnych żon). | łac | rys. 1 | prawo R-05; prawo tab. H; ustroj R3.6; uzupelnienia S-11 | PR05 rys. 1: kandydat |
| TP-04 | Trójprawo | Półpoligamia: obok żony głównej prawo dopuszcza drugą żonę lub konkubinę z powo… | — | rys. 1 | prawo R-06; ustroj R3.6 | PR05 rys. 1: kandydat |
| TP-05 | Trójprawo | Żona nie jest własnością męża i może sama posiadać majątek; kobieta współtworzy… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| TP-06 | Trójprawo | Dzieci są własnością ojca (syn nie osiąga pełnoletności ani własności za życia… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| TP-07 | Trójprawo | Rodzina jest wyemancypowana z rodu (ustrój rodzinowy: pełnoletność syna, własny… | łac | — | prawo R-08; prawo R-09; prawo tab. H; ustroj R3.6 | PR06 weta |
| TP-08 | Trójprawo | Zrzeszenie trwa w ustroju rodowym (cywilizacja „rodowa”). | — | — | prawo R-15 | PR07 przewaga w mieszance i sygnały |
| TP-09 | Trójprawo | Własność osobista (zwłaszcza ziemi) jest pełna, dziedziczna i nienaruszalna prz… | łac | — | prawo tab. H | PR06 weta |
| TP-10 | Trójprawo | Władca (głowa państwa) jest zwierzchnim właścicielem ziemi i ludzi; własność po… | — | — | prawo R-13 | PR07 przewaga w mieszance i sygnały |
| TP-11 | Trójprawo | Ideałem majątkowym jest majątek nieruchomy (ziemia) trwały w rodzinie, a nie ma… | — | — | prawo R-18 | PR07 przewaga w mieszance i sygnały |
| TP-12 | Trójprawo | Ziemią rozporządza wspólnota przez czasowe używalności i periodyczne podziały (… | — | — | prawo R-14 | PR07 przewaga w mieszance i sygnały |
| TP-13 | Trójprawo | Prawo spadkowe zna testament (swobodne rozporządzenie majątkiem na wypadek śmie… | — | — | prawo R-15 | PR07 przewaga w mieszance i sygnały |
| TP-14 | Trójprawo | Spadek przypada zstępnym (dzieciom) przed braćmi i rodem (linia rodzinna, nie p… | — | — | prawo R-16 | PR07 przewaga w mieszance i sygnały |
| TP-15 | Trójprawo | Istnieją dziedziczne nazwiska rodzinne. | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| TP-16 | Trójprawo | Obowiązek posiadania męskiego potomka kształtuje prawo małżeńskie (druga żona,… | — | — | prawo R-10 | PR07 przewaga w mieszance i sygnały |
| TP-17 | Trójprawo | Małżeństwo jest aktem sakralnym/publicznym, a nie tylko kontraktem cywilnym mię… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| TP-18 | Trójprawo | W zrzeszeniu obowiązuje jedno, jednolite trójprawo (jedna metoda prawa familijn… | — | — | prawo R-19 | PR07 przewaga w mieszance i sygnały |
| TP-19 | Trójprawo | Całe trójprawo wywodzi się z przepisu religijnego (prawa objawionego). | — | — | prawo R-01 | PR07 przewaga w mieszance i sygnały |
| PP-01 | Prawo publiczne i prywatne | Prawo publiczne jest odrębne od prywatnego i nie jest jego pochodną ani go nie… | łac, biz, tur, chi | — | prawo R-09; prawo R-23; prawo R-28; prawo tab. H | PR06 weta |
| PP-02 | Prawo publiczne i prywatne | Prawo publiczne jest rozszerzonym prawem prywatnym: władca rządzi państwem jak… | łac, tur | rys. 1 | prawo R-24; prawo tab. H | PR05 rys. 1: kandydat |
| PP-03 | Prawo publiczne i prywatne | Państwo pochłania prawo prywatne aż po rodzinę (monizm prawa publicznego). | łac, biz | rys. 1 | prawo R-25; prawo tab. H; ustroj R7.6b | PR05 rys. 1: kandydat |
| PP-04 | Prawo publiczne i prywatne | Głowa państwa jest jedynym źródłem prawa. | łac | rys. 1 | prawo R-24; prawo tab. H | PR05 rys. 1: kandydat |
| PP-05 | Prawo publiczne i prywatne | Źródłem prawa jest społeczeństwo (stany, samorządy, prawo zwyczajowe), a prawo… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-06 | Prawo publiczne i prywatne | Źródłem prawa są księgi święte i ich kapłani lub uczeni (rabin, bramini). | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-07 | Prawo publiczne i prywatne | Źródłem prawa jest nauka szkół prawniczych (uczeni-juryści interpretujący tekst… | — | — | prawo R-24 | PR07 przewaga w mieszance i sygnały |
| PP-08 | Prawo publiczne i prywatne | Prawo jest sakralne: wynika z nakazu religijnego i obejmuje wszystkie kategorie… | łac, żyd, bra | rys. 1 | prawo R-02; prawo R-12; prawo R-31; prawo tab. H; uzupelnienia S-10; uzupelnienia S-11 | PR05 rys. 1: kandydat |
| PP-09 | Prawo publiczne i prywatne | Cywilizacja jest areligijna (prawo i porządek publiczny nie opierają się na rel… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-10 | Prawo publiczne i prywatne | Przepisów prawa nie wolno znosić ani zmieniać; mogą jedynie przestać obowiązywa… | — | — | prawo R-32 | PR07 przewaga w mieszance i sygnały |
| PP-11 | Prawo publiczne i prywatne | Prawo jest aposterioryczne: sankcjonuje istniejące przekonania etyczne i wyrast… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-12 | Prawo publiczne i prywatne | Społeczeństwo (stany, kasty, rody, gminy) ma autonomię wobec państwa w swoich s… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-13 | Prawo publiczne i prywatne | Społeczeństwo ma wpływ na państwo: siła społeczna przechodzi w polityczną, a pa… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-14 | Prawo publiczne i prywatne | Istnieje legalna opozycja i prawo oporu wobec władzy w imię prawa lub sił ducho… | — | — | prawo R-28 | PR07 przewaga w mieszance i sygnały |
| PP-15 | Prawo publiczne i prywatne | Prawo prywatne ma własne źródła, niezależne od władzy: władca nie może czynić o… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-16 | Prawo publiczne i prywatne | Źródłem prawa jest etyka (prawo nadaje sankcję przymusu normom etycznym), a nie… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| PP-17 | Prawo publiczne i prywatne | Prawo publiczne opiera się na stałym prawie wojennym: ustrój obozowy, organizac… | tur | rys. 1 | prawo R-24; prawo tab. H | PR05 rys. 1: kandydat |
| PP-18 | Prawo publiczne i prywatne | Autonomia kast: państwo nie ma głosu w sprawach kastowych, a społeczeństwo nie… | bra | rys. 1 | prawo R-27; prawo tab. H | PR05 rys. 1: kandydat |
| PP-19 | Prawo publiczne i prywatne | Prawo publiczne wywodzi się z prywatnego prawa religijnego (księga zawiera tylk… | — | rys. 1 | prawo R-24; uzupelnienia S-11 | PR05 rys. 1: kandydat |
| PP-20 | Prawo publiczne i prywatne | Następcę władzy (głowy państwa lub rodu) wyznacza dowolnie poprzednik, niezależ… | — | — | uzupelnienia U-07 | PR07 przewaga w mieszance i sygnały |
| PP-21 | Prawo publiczne i prywatne | Karanie należy do sądów publicznych; zemsta rodowa (msta) jest zniesiona. | — | — | uzupelnienia U-08 | PR07 przewaga w mieszance i sygnały |
| PP-22 | Prawo publiczne i prywatne | Ustawodawstwo jest skąpe i wyrasta z prawa zwyczajowego; nie dąży do przewidzen… | — | — | uzupelnienia U-09 | PR07 przewaga w mieszance i sygnały |
| PP-23 | Prawo publiczne i prywatne | Obcy (niewyznawca, nieczłonek rodu) jest poza prawem albo poza prawem publiczny… | — | — | uzupelnienia U-10 | PR07 przewaga w mieszance i sygnały |
| QX-01 | Quincunx | Zrzeszenie uprawia wszystkie pięć kategorii bytu (zdrowie, dobrobyt, dobro, pra… | — | — | etyka QX-R2 | PR09 quincunx i współmierność |
| QX-02 | Quincunx | Etyka (dobro moralne) ma hegemonię nad pozostałymi kategoriami: w kolizji rozst… | łac | — | etyka QX-R4 | PR06 weta |
| QX-03 | Quincunx | Wszystkie kategorie bytu (łącznie z higieną, gospodarką, państwem) obejmuje pra… | łac, żyd, bra, chi | — | etyka QX-R5 | PR06 weta |
| QX-04 | Quincunx | Kategorie duchowe idą przed cielesnymi, ale ciało (zdrowie, dobrobyt, piękno ci… | — | — | tylko macierz (S-06) | PR09 quincunx i współmierność |
| QX-05 | Quincunx | Dbałość o zdrowie jest obowiązkiem etycznym i publicznym, a lecznictwo opiera s… | — | — | etyka QX-R6 | PR09 quincunx i współmierność |
| QX-06 | Quincunx | Higiena (czystość, pokarmy, choroby) jest regulowana przepisem religijnym (higi… | — | — | etyka QX-R6 | PR09 quincunx i współmierność |
| QX-07 | Quincunx | Życie ludzkie słabych jest chronione: etyka nie dopuszcza dzieciobójstwa (porzu… | łac | — | etyka QX-R7; uzupelnienia U-03 | PR06 weta |
| QX-08 | Quincunx | Dążenie do dobrobytu jest obowiązkiem moralnym, a dobrobyt płynie z własnej pro… | — | — | etyka QX-R8 | PR09 quincunx i współmierność |
| QX-09 | Quincunx | Praca fizyczna jest szanowana; praca umysłowa i fizyczna nie tworzą dwóch wrogi… | — | — | etyka QX-R8 | PR09 quincunx i współmierność |
| QX-10 | Quincunx | Prawda przyrodzona (nauka) jest ceniona jako abstrakt, dla niej samej, a nie ty… | — | — | etyka QX-R9 | PR09 quincunx i współmierność |
| QX-11 | Quincunx | Prawda nadprzyrodzona (religia objawiona) jest uznana i stanowi część kategorii… | — | — | tylko macierz (S-06) | PR09 quincunx i współmierność |
| QX-12 | Quincunx | Piękno jest rozwinięte jako samodzielna kategoria we wszystkich sztukach, a pię… | — | — | etyka QX-R10 | PR09 quincunx i współmierność |
| QX-13 | Quincunx | Między działami quincunxa panuje współmierność: wszystkie kategorie uprawia się… | łac, biz, tur, żyd, bra, ara, chi | rys. 1 | etyka QX-R11; uzupelnienia S-06 | PR05 rys. 1: kandydat |
| QX-14 | Quincunx | Kategorie rozwijają się równocześnie i harmonijnie; żadna nie ma przerostu kosz… | — | — | etyka QX-R12 | PR09 quincunx i współmierność |
| QX-15 | Quincunx | Metoda stawia najwięcej wymagań moralnych: najwięcej obowiązków (także w życiu… | — | — | tylko macierz (S-06) | PR09 quincunx i współmierność |
| QX-16 | Quincunx | Zrzeszenie przejmuje od innej cywilizacji technikę i dobrobyt bez jej wymagań e… | — | — | etyka QX-R14 | PR09 quincunx i współmierność |
| ET-01 | Etyka w życiu publicznym | Jedna etyka obowiązuje w życiu prywatnym i publicznym (polityka, państwo, urząd… | łac, biz | — | etyka ET-R1; etyka ET-R2; etyka MIX-6; uzupelnienia S-09 | PR06 weta |
| ET-02 | Etyka w życiu publicznym | Władza i życie publiczne są zwolnione od etyki (bezetyczność życia publicznego)… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| ET-03 | Etyka w życiu publicznym | Etyka obejmuje wszystkich ludzi jako bliźnich (także obcych), a nie tylko człon… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| ET-04 | Etyka w życiu publicznym | Prawo wywodzi się z etyki: jest sankcją dojrzałych norm etycznych (prawo aposte… | — | — | etyka ET-R3; etyka MIX-6 | PR07 przewaga w mieszance i sygnały |
| ET-05 | Etyka w życiu publicznym | O tym, co moralne, rozstrzyga władza państwowa (etyka wiernopoddańcza; moralnoś… | — | — | etyka ET-R5 | PR07 przewaga w mieszance i sygnały |
| ET-06 | Etyka w życiu publicznym | Źródłem prawa jest społeczeństwo (stany, samorząd, zwyczaj), a nie władca ani k… | — | — | etyka ET-R4 | PR07 przewaga w mieszance i sygnały |
| ET-07 | Etyka w życiu publicznym | Głowa państwa (wola władcy) jest jedynym źródłem prawa. | — | — | etyka ET-R4 | PR07 przewaga w mieszance i sygnały |
| ET-08 | Etyka w życiu publicznym | Źródłem prawa są księgi religijne i ich znawcy (kapłani, rabini, szkoły prawnic… | — | — | etyka ET-R4 | PR07 przewaga w mieszance i sygnały |
| ET-09 | Etyka w życiu publicznym | Zgodność z prawem uchodzi za czyste sumienie, a formułki prawne i zręczność wob… | — | — | etyka ET-R6; etyka MIX-6 | PR07 przewaga w mieszance i sygnały |
| ET-10 | Etyka w życiu publicznym | Władca panuje nad sumieniami: głowa państwa rozstrzyga sprawy religijne i narzu… | łac | — | etyka ET-R7 | PR06 weta |
| ET-11 | Etyka w życiu publicznym | Uznaje się prawo do życia według sumienia także wbrew władzy (prawo oporu siły… | — | — | etyka ET-R8 | PR07 przewaga w mieszance i sygnały |
| ET-12 | Etyka w życiu publicznym | Sumienie jest autonomiczne: jednostka sama tworzy własny ideał dobra niezależni… | — | — | etyka ET-R9 | PR07 przewaga w mieszance i sygnały |
| ET-13 | Etyka w życiu publicznym | Uznaje się obowiązki człowieka względem samego siebie. | — | — | etyka ET-R10 | PR07 przewaga w mieszance i sygnały |
| ET-14 | Etyka w życiu publicznym | Personalizm: osobisty stosunek do Boga i osobista odpowiedzialność („indywidual… | łac | — | etyka ET-R10 | PR06 weta |
| ET-15 | Etyka w życiu publicznym | Odpowiedzialność jest osobista: każdy odpowiada sam za swój czyn, a nie tylko z… | — | — | etyka ET-R10 | PR07 przewaga w mieszance i sygnały |
| ET-16 | Etyka w życiu publicznym | Stosunek do Boga jest gromadny: człowiek staje przed bóstwem jako członek zbior… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| ET-17 | Etyka w życiu publicznym | Zrzeszenie dąży do jedności w rozmaitości (organizm), a nie do jednostajności n… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| ET-18 | Etyka w życiu publicznym | Urządzenia i prawo wyprowadza się z doświadczenia i tradycji (aposterioryzm), a… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| ET-19 | Etyka w życiu publicznym | Obowiązuje etyka katolicka (w życiu prywatnym i publicznym) razem z uznaniem na… | łac | — | uzupelnienia U-01; uzupelnienia U-02 | PR06 weta |
| ET-20 | Etyka w życiu publicznym | Prawdomówność obowiązuje także w życiu publicznym (państwo, polityka, propagand… | — | — | uzupelnienia U-04 | PR07 przewaga w mieszance i sygnały |
| ET-21 | Etyka w życiu publicznym | Obowiązuje czynne zwalczanie zła, także publicznego, a nie tylko unikanie go (o… | — | — | uzupelnienia U-05 | PR07 przewaga w mieszance i sygnały |
| SD-01 | Supremacja sił duchowych / religia i Kościół | Siły duchowe (Kościół, moralność, nauka) są wyemancypowane od sił fizycznych (w… | łac, biz, tur | rys. 1 | ustroj R1.1; ustroj R1.2; ustroj R1.3; ustroj R1.4; ustroj R1.5; uzupelnienia S-03; uzupelnienia S-08 | PR05 rys. 1: kandydat |
| SD-02 | Supremacja sił duchowych / religia i Kościół | Rozstrzyga siła fizyczna („siła przed prawem”, „kult pięści i kieski”): kto ma… | łac | — | uzupelnienia S-08 | PR06 weta |
| SD-03 | Supremacja sił duchowych / religia i Kościół | Organizacja religijna (Kościół) jest niezależna od władzy państwowej: sama obsa… | łac | — | ustroj R2.3; ustroj R2.4; uzupelnienia S-09 | PR06 weta |
| SD-04 | Supremacja sił duchowych / religia i Kościół | Głowa państwa jest zwierzchnikiem religii: zwołuje sobory, rozstrzyga dogmaty,… | łac, biz | rys. 2 | ustroj R2.1; ustroj R2.2; ustroj R2.7; ustroj R7.3; ustroj R7.6; uzupelnienia S-07 | PR06 weta |
| SD-05 | Supremacja sił duchowych / religia i Kościół | Władca decyduje o wyznaniu poddanych (cuius regio, eius religio); sumienie publ… | łac | — | tylko macierz (S-06) | PR06 weta |
| SD-06 | Supremacja sił duchowych / religia i Kościół | Państwo nawraca przymusem („nawracanie mieczem”) albo narzuca jednolitość relig… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| SD-07 | Supremacja sił duchowych / religia i Kościół | Kościół lub autorytet religijny może publicznie upominać i krytykować władcę, a… | łac | — | ustroj R1.4; ustroj R2.4 | PR06 weta |
| SD-08 | Supremacja sił duchowych / religia i Kościół | Krytyk władcy (duchowny, moralista, opozycjonista) zostaje zabity lub zniszczon… | łac | rys. 2 | ustroj R2.4; ustroj R2.5; ustroj R2.6; ustroj R7.3; uzupelnienia U-13 | PR06 weta |
| SD-09 | Supremacja sił duchowych / religia i Kościół | Uznaje się prawo, a nawet obowiązek, oporu wobec władzy w imię racji duchowych… | łac | — | tylko macierz (S-06) | PR06 weta |
| SD-10 | Supremacja sił duchowych / religia i Kościół | Władza głowy państwa ma uzasadnienie sakralne (władca wcieleniem lub emanacją b… | łac | — | ustroj R2.6; ustroj R2.7; uzupelnienia U-06 | PR06 weta |
| SD-11 | Supremacja sił duchowych / religia i Kościół | Cywilizacja jest sakralna: prawo religijne (objawione) obejmuje wszystkie kateg… | łac, żyd, bra, chi | rys. 1 | ustroj R0.1; ustroj R0.2; ustroj R0.4; ustroj R0.5; uzupelnienia S-10; uzupelnienia S-11 | PR05 rys. 1: kandydat |
| SD-12 | Supremacja sił duchowych / religia i Kościół | Cywilizacja jest półsakralna: religia daje prawo prywatne (Koran), z którego sz… | ara | rys. 1 | ustroj R0.3; ustroj R0.5; ustroj R3.5; uzupelnienia S-11 | PR05 rys. 1: kandydat |
| SD-13 | Supremacja sił duchowych / religia i Kościół | Cywilizacja jest areligijna: religia nie kształtuje metody życia zbiorowego, a… | żyd, bra | rys. 1 | ustroj R0.6 | PR05 rys. 1: kandydat |
| SD-14 | Supremacja sił duchowych / religia i Kościół | Kapłani lub uczeni w religii są źródłem prawa i sprawują władzę nad życiem publ… | — | — | ustroj R0.2; ustroj R2.8 | PR07 przewaga w mieszance i sygnały |
| SD-15 | Supremacja sił duchowych / religia i Kościół | Religia jest uniwersalna: zwraca się do wszystkich ludów i prowadzi misje, a ni… | — | — | ustroj R2.10 | PR07 przewaga w mieszance i sygnały |
| SD-16 | Supremacja sił duchowych / religia i Kościół | Religia dopuszcza wątpliwość i rozumowe badanie (także prawd wiary), a nauka mo… | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| SD-17 | Supremacja sił duchowych / religia i Kościół | Cztery postulaty Kościoła nie są odrzucane (dożywotnia monogamia, dążenie do zn… | łac | — | ustroj R2.9; uzupelnienia U-08; uzupelnienia S-03 | PR06 weta |
| SD-18 | Supremacja sił duchowych / religia i Kościół | Religia ujmuje władcę lub kastę jako emanację bóstwa (emanatyzm), a nie jako st… | — | — | uzupelnienia U-06 | PR07 przewaga w mieszance i sygnały |
| US-01 | Ustrój zbiorowości | Ustrój obozowy: zbiorowość jest zorganizowana jak armia („ludy-pułki”), a organ… | tur | rys. 1 | ustroj R0.6; ustroj R3.1; ustroj R3.2; ustroj R3.5; ustroj R7.6; ustroj R7.6a; ustroj R7.6b | PR05 rys. 1: kandydat |
| US-02 | Ustrój zbiorowości | Prawo wojenne obowiązuje także w czasie pokoju. | — | — | ustroj R3.2 | PR07 przewaga w mieszance i sygnały |
| US-03 | Ustrój zbiorowości | Państwo trwa tylko, dopóki podbija; bez wojny społeczność gnije. | — | — | ustroj R3.2 | PR07 przewaga w mieszance i sygnały |
| US-04 | Ustrój zbiorowości | Władca jest właścicielem państwa, ludzi i mienia; własność i wolność poddanych… | łac | rys. 1 | ustroj R3.7; ustroj R7.6; ustroj R7.6a; ustroj R7.6b | PR05 rys. 1: kandydat |
| US-05 | Ustrój zbiorowości | Zbiorowość tworzą ludzie werbowani niezależnie od pochodzenia, którzy po kilku… | — | — | ustroj R3.3 | PR07 przewaga w mieszance i sygnały |
| US-06 | Ustrój zbiorowości | Organizacja społeczna kończy się na rodzie (lub kaście): zbiorowość nie wyszła… | łac, bra, chi | — | ustroj R3.5; ustroj R3.6 | PR06 weta |
| US-07 | Ustrój zbiorowości | Państwo wyrosło wprost z rodu: władca jest arcypatriarchą, a państwo wielką rod… | — | rys. 2 | ustroj R0.6; ustroj R2.7; ustroj R3.5 | PR07 przewaga w mieszance i sygnały |
| US-08 | Ustrój zbiorowości | Społeczność stała się społeczeństwem: jest zróżnicowana zawodowo i warstwowo. | — | — | tylko macierz (S-06) | PR07 przewaga w mieszance i sygnały |
| US-09 | Ustrój zbiorowości | Społeczeństwo organizuje się samodzielnie, bez zgody i kontroli państwa (odrębn… | łac | — | ustroj R4.1; ustroj R4.3; ustroj R4.4 | PR06 weta |
| US-10 | Ustrój zbiorowości | Społeczeństwo ma głos w państwie: siła społeczna przechodzi w polityczną, a pań… | łac | — | ustroj R1.5; ustroj R4.2; ustroj R4.3 | PR06 weta |
| US-11 | Ustrój zbiorowości | Państwo jest celem, a społeczeństwo środkiem (statolatria). | łac, biz | — | ustroj R4.5 | PR06 weta |
| US-12 | Ustrój zbiorowości | Etatyzm: państwu wolno wszystko, a reguluje ono wszystkie dziedziny życia (omni… | łac | — | ustroj R3.7; ustroj R4.6; ustroj R7.6 | PR06 weta |
| US-13 | Ustrój zbiorowości | Państwo opiera się na biurokracji: administracji mianowanej, centralistycznej i… | łac | — | ustroj R0.6; ustroj R4.4; ustroj R4.7 | PR06 weta |
| US-14 | Ustrój zbiorowości | Naród w sensie Konecznego: dobrowolne zrzeszenie cywilizacyjne, wyrosłe ze społ… | biz, tur, żyd, bra, ara, chi | — | ustroj R1.5; ustroj R5.1; ustroj R5.2; ustroj R5.3 | PR06 weta |
| US-15 | Ustrój zbiorowości | Jedność zbiorowości osiąga się przez ujednostajnienie: jedno prawo, jedna admin… | łac | — | ustroj R2.10; ustroj R5.4 | PR06 weta |
| US-16 | Ustrój zbiorowości | Jedność w rozmaitości: wspólna metoda i cel przy różnorodności odmian, samorząd… | łac | — | ustroj R2.10; ustroj R5.4 | PR06 weta |
| US-17 | Ustrój zbiorowości | Zbiorowość (zwłaszcza państwo) jest urządzona jako mechanizm: z planu, utrzymyw… | łac | — | ustroj R4.8; ustroj R5.5; ustroj R5.6 | PR06 weta |
| US-18 | Ustrój zbiorowości | Zbiorowość jest podzielona na dziedziczne, sakralnie ustalone kasty z własną au… | bra | rys. 1 | ustroj R0.2; ustroj R3.5 | PR05 rys. 1: kandydat |
| US-19 | Ustrój zbiorowości | Społeczeństwo nie ma legalnej drogi wpływu na państwo i umie tylko robić rewolu… | — | — | ustroj R4.8 | PR07 przewaga w mieszance i sygnały |
| US-20 | Ustrój zbiorowości | Treść ma pierwszeństwo przed formą (obrzędem, procedurą, literą przepisu). | — | — | uzupelnienia U-11 | PR07 przewaga w mieszance i sygnały |
| US-21 | Ustrój zbiorowości | Władza i urzędnicy odpowiadają przed społeczeństwem lub prawem. | — | — | uzupelnienia U-12 | PR07 przewaga w mieszance i sygnały |
| CZ-01 | Stosunek do czasu | Zbiorowość mierzy czas (czasomiernictwo: pory, kwadry księżyca, liczenie lat). | — | — | tylko macierz (S-06) | PR10 stosunek do czasu |
| CZ-02 | Stosunek do czasu | Zbiorowość liczy czas cyklami (np. cykl 60-letni), które powracają, zamiast pro… | — | — | ustroj R6.2 | PR10 stosunek do czasu |
| CZ-03 | Stosunek do czasu | Zbiorowość ma kalendarz (uporządkowany rok z rachubą świąt i terminów). | — | — | ustroj R6.2 | PR10 stosunek do czasu |
| CZ-04 | Stosunek do czasu | Kalendarz ustala władza państwowa jako narzędzie rządzenia (obok rytuału i muzy… | — | — | ustroj R6.2 | PR10 stosunek do czasu |
| CZ-05 | Stosunek do czasu | Zbiorowość ma erę: liczy lata od stałego punktu wyjścia. | — | — | ustroj R6.2; ustroj R6.3 | PR10 stosunek do czasu |
| CZ-06 | Stosunek do czasu | Zbiorowość prowadzi chronologię krytyczną: datuje wydarzenia i sprawdza tradycj… | — | — | tylko macierz (S-06) | PR10 stosunek do czasu |
| CZ-07 | Stosunek do czasu | Zbiorowość ma historyzm: świadomość historyczną, z której wyciąga wnioski na pr… | łac, żyd, bra | — | ustroj R6.3; ustroj R6.4; ustroj R6.5; ustroj R6.6 | PR06 weta |
| CZ-08 | Stosunek do czasu | „Termin” jest kryterium działania: działania mają wyznaczony czas wykonania, a… | — | — | ustroj R6.7 | PR10 stosunek do czasu |
| CZ-09 | Stosunek do czasu | Czas jest „kapitalizowany”: oszczędza się go i użytkuje wielokrotnie, a strata… | — | — | ustroj R6.7 | PR10 stosunek do czasu |
| CZ-10 | Stosunek do czasu | Z opanowania czasu wyrasta etyka: pilność, oszczędność, przezorność i obowiązek… | — | — | ustroj R6.7 | PR10 stosunek do czasu |
| CZ-11 | Stosunek do czasu | Spuścizna jest święta i nienaruszalna: niczego nie wolno dodać ani ująć, normy… | łac | — | ustroj R0.7; ustroj R6.6 | PR06 weta |
| CZ-12 | Stosunek do czasu | Pamięć o przeszłości ma postać kultu przodków bez historyczności (genealogia be… | — | — | ustroj R6.8 | PR10 stosunek do czasu |
| CZ-13 | Stosunek do czasu | Nazwiska są dziedziczne (pomost do historyzmu, związany z emancypacją rodziny). | — | — | tylko macierz (S-06) | PR10 stosunek do czasu |
