# Editor diagramů – stav plátna a ukládání

[English version](DIAGRAM_LAYER.md)

Diagram zobrazuje vybrané pojmy ze slovníku. Přesunutím uzlu se změní jeho poloha v diagramu. Úprava vztahu může navíc připravit změnu ve slovníku. **Uložit návrh** zapíše rozvržení i rozpracované změny do diagramu. **Propsat do slovníku** nejprve uloží diagram a poté požádá backend o promítnutí změn do slovníku.

## Načtení diagramu

[Stránka diagramu](../src/app/dictionary/%5Bslug%5D/diagram/%5Bid%5D/page.tsx) předá identifikátor slovníku a číslo diagramu komponentě [DictionaryDiagramWrapper](../src/components/dictionaryDiagram/DictionaryDiagramWrapper.tsx). Ta načte detail diagramu i slovníku. Pro cizí pojmy určené jen ke čtení sesbírá jedinečná IRI a dohledá názvy zdrojových slovníků. Po načtení údajů o uživateli povolí úpravy vlastníkovi slovníku a administrátorovi.

[Inicializace](../src/components/dictionaryDiagram/hooks/useDiagramInitialization.ts) proběhne jednou pro danou dvojici `slug:id`. Čeká na dokončení aktualizace dat. Pokud by plátno vzniklo ze starých dat v mezipaměti, mohla by na něm chybět právě založená vlastnost.

| Stav na serveru                                 | Chování editoru                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Verze nula, žádné uzly ani hrany                | Sestaví první náhled z pojmů slovníku. Po změření uzlů je rozmístí pomocí Dagre. |
| Alespoň jeden uzel či hrana nebo nenulová verze | Obnoví uložené rozvržení. Záměrně vyprázdněný a uložený diagram zůstane prázdný. |
| Chybí data diagramu nebo slovníku               | Zobrazí chybu a nabídne opakované načtení.                                       |

Odkaz s koncovkou `#concept=<IRI zakódované pro URL>` zaměří konkrétní pojem. Pokud na plátně chybí, zkontrolujte zvlášť detail slovníku, členství v diagramu a odpověď s údaji o cizích pojmech.

## Práce na plátně

[DiagramBuilder](../src/components/dictionaryDiagram/components/DiagramBuilder/DiagramBuilder.tsx) vytváří kontext React Flow. [DiagramCanvas](../src/components/dictionaryDiagram/components/DiagramBuilder/DiagramCanvas.tsx) obsluhuje interakce, zobrazení a export PNG/SVG. [Reducer](../src/components/dictionaryDiagram/model/diagram.ts) udržuje uzly, hrany a rozpracované změny označované v API jako `overlays`. Změny z React Flow aplikuje na aktuální pole. Při odstranění hrany odvodí potřebnou úpravu z původní hrany.

[Historie](../src/components/dictionaryDiagram/hooks/withHistory.ts) slučuje celý přesun uzlu do jednoho kroku. Pouhý výběr prvku krok nepřidá. Uchovává až 100 minulých stavů. Inicializace a potvrzení uloženého stavu nastaví nový výchozí bod. Při odchodu ze stránky editor kontroluje, zda historie obsahuje minulé stavy. Při obnovení stránky lze o neuložené změny přijít.

## Přidávání vlastností

Do diagramu lze přidat jen vlastnost z aktuálního slovníku a přiřadit ji jen k vlastní třídě. Záložka **Jiné slovníky** vyhledává jen třídy a vztahy. Bez filtru posílá dva souběžné dotazy na `/api/search` s typy `CLASS` a `RELATIONSHIP`. Po výběru filtru se dotazuje pouze na zvolený typ. Při [přetažení](../src/components/dictionaryDiagram/hooks/useConceptDrop.ts) editor vyhledá vlastnost podle přesného IRI mezi pojmy aktuálního slovníku.

Dříve uložené odkazy na cizí vlastnosti zůstávají v `visibleProperties`. Lze je odebrat bez změny zdrojového slovníku. Po odebrání je nelze znovu přidat z nabídky.

Detail diagramu může vrátit cizí vlastnost jako `stale`, protože ji nenajde v místním slovníku. Při načtení proto editor dohledá údaje přes `POST /api/ontology/concepts/resolve`. Při výpadku služby odkaz zachová. Pokud služba odpoví, ale dané IRI nezná, zůstane u položky příznak z detailu diagramu.

## Uložit návrh a Propsat do slovníku

Obě akce řídí [DictionaryDiagramHeader](../src/components/dictionaryDiagram/DictionaryDiagramHeader.tsx). Cesty v tabulce navazují na `/api/diagram/{ontologySlug}/{diagramId}` na backendu.

| Požadavek                          | Účel                                                                 |
| ---------------------------------- | -------------------------------------------------------------------- |
| `GET /detail`                      | Načte diagram s údaji o pojmech, verzí a seznamem čekajících změn.   |
| `PUT /layout`                      | Odešle verzi, úplný seznam uzlů a hran a změněné položky `overlays`. |
| `POST /materialize`                | Promítne uložené strukturální změny do pojmů slovníku.               |
| `POST /materialize?onConflict=...` | Zopakuje převzetí podle volby uživatele při konfliktu.               |

1. Dokud má obecný vztah druh `obecny` a chybí mu `vztahIri`, editor uložení zastaví. Vztah je potřeba dokončit nebo odstranit.
2. U neplatných odkazů nabídne editor volbu, zda je ponechat. Při odstranění vyřadí dotčené uzly, vlastnosti a hrany. Rozpracované změny ruší položkou obsahující pouze `conceptIri`. Pro cizí třídy a odkazované vlastnosti tuto položku neposílá.
3. Funkce `buildDiagramLayoutDto` převede identifikátory z plátna na identifikátory pojmů. Přidá polohu, rodiče, sbalení, viditelné a skryté vlastnosti i ohyby hran. Vynechané položky `overlays` zůstávají na serveru beze změny. Při souběžných úpravách zkontrolujte pole `version`.
4. Pokud uložení selže, další požadavek se neodešle. Po úspěchu editor obnoví data diagramu a upraví historii. Jen akce **Propsat do slovníku** pokračuje požadavkem POST.
5. [Dialog konfliktů](../src/components/dictionaryDiagram/MaterializationConflictDialog.tsx) nabízí vlastní změny (`ACCEPT_MINE`) nebo cizí změny (`ACCEPT_THEIRS`). Při výběru jiného diagramu posílá i `winnerDiagramId`. V těle odpovědi ověřte konflikty, neúspěšné změny (`failed`) i přeskočené neplatné odkazy (`skippedStale`), a to i při HTTP 200.

## Kontrola po změně editoru

Na testovacím slovníku přesuňte uzel, vyzkoušejte krok zpět i vpřed, uložte diagram a znovu ho otevřete. Ověřte polohu a prázdnou historii. Potom změňte vztah, uložte diagram a zkontrolujte čekající změny. Po převzetí ověřte detail slovníku. Při neúspěšném uložení nesmí následovat POST. U exportu porovnejte celý diagram a viditelný výřez po přiblížení včetně popisků a šipek hran.

Podrobnosti o ukládání popisuje backend v souborech `docs/DIAGRAM_LAYER_CS.md` a `docs/DIAGRAM_LAYER_API_CS.md`.
