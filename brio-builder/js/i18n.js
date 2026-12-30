/* Start pages in other languages. Each one is a full page in its language (names of the builds, levels, themes, questions),
   and its cards open the English build pages. The words are the ones people type into search engines in that language:
   see seo/keywords.md. To add a language, copy one block and translate it; gen.js and view.js pick it up by themselves. */
(function (root) {
  const IDS = ['motorbike', 'grabber', 'crane', 'digger', 'gears', 'stethoscope', 'snail', 'wheelbarrow', 'owl', 'cooker', 'smiths', 'cuckoo', 'highwheeler',
    'flower', 'submarine', 'forklift', 'cablecar', 'rover', 'swingbridge', 'scale', 'skateboard', 'crawler', 'rabbit', 'sailcar', 'gokart', 'clockwork',
    'racecar', 'robot', 'plane', 'train', 'tractor', 'helicopter', 'firetruck', 'excavator', 'rocket',
    'garbagetruck', 'binlorry', 'dino', 'trex', 'steamer', 'ship', 'fishingrod'];
  const N = s => { const L = s.split('|'); if (L.length !== IDS.length) throw Error('names: ' + L.length); return Object.fromEntries(L.map((n, i) => [IDS[i], n])); };
  const LANGS = {
    de: {
      name: 'Deutsch', lang: 'de', og: 'de_DE',
      title: 'BRIO Builder Ideen und Bauanleitungen: kostenlos, Schritt für Schritt | Boltwood',
      desc: 'Kostenlose BRIO Builder Anleitungen in 3D: Kran, Radlader, Motorrad, Autos, Tiere und Maschinen zum Nachbauen. Jedes Modell drehen, in Bewegung sehen und Schritt für Schritt bauen.',
      h1: 'Bauideen für BRIO Builder',
      lead: 'Kostenlose Bauanleitungen in 3D für das große Kindergartenset. Jedes Modell drehen, in Bewegung sehen und Schritt für Schritt nachbauen.',
      nav: ['Alle Modelle', 'Teile'], all: 'Alle',
      levels: { easy: ['Leicht', 'Leichte Modelle', 'Wenige Teile, schnell gebaut.'], medium: ['Mittel', 'Mittlere Modelle', 'Mehr Teile und ein paar Schritte mehr.'], hard: ['Schwer', 'Schwere Modelle', 'Viele Teile und viel Bewegung.'] },
      pcs: '{n} Teile', alt: '{name} aus BRIO Builder Teilen',
      themeTitle: 'Ideen nach Thema', themes: ['Autos und Fahrzeuge', 'Baustelle', 'Tiere', 'Maschinen und Rollenspiel'],
      setTitle: 'Ideen nach Set', sets: ['Starter Set (49 Teile)', 'Konstruktionsset (136 Teile)', 'Kindergartenset (271 Teile)'], setAll: 'Alle Modelle auf dieser Seite.', kit: { starter: 'Starter Set', construction: 'Konstruktionsset', creative: 'Kindergartenset' },
      faqTitle: 'Gut zu wissen', links: { pieces: 'Teile', brio: 'Anleitungsseite' },
      faq: [
        ['Was kann man mit BRIO Builder bauen?', 'Viel mehr, als das Heft in der Packung zeigt: Autos und andere Fahrzeuge, Kran und Radlader, Tiere, Maschinen mit Zahnrädern und Kurbeln und Dinge fürs Rollenspiel wie einen Herd und eine Waage.'],
        ['Welches Set brauche ich?', 'Bei jedem Modell steht das kleinste Set, das alle Teile dafür enthält: Starter Set (49 Teile), Konstruktionsset (136 Teile) oder Kindergartenset (271 Teile). Ein BRIO Builder Kindergartenset mit 271 Teilen (Nummer 34606) reicht für jedes Modell hier. Du hast ein kleineres Set oder es fehlen Teile? Trage unter {pieces} ein, was du hast, und die Seite zeigt, welche Modelle trotzdem gehen.'],
        ['Wie funktionieren die Anleitungen?', 'Modell öffnen und auf „Build it“ tippen. Jeder Schritt zeigt die nötigen Teile und schiebt sie in 3D an ihren Platz. Das Modell lässt sich mit dem Finger drehen. Die Texte der Schritte sind noch auf Englisch, Bilder und 3D zeigen aber alles.'],
        ['Gibt es die Anleitung als PDF zum Ausdrucken?', 'Ja. Jedes Modell hat einen Druck-Knopf („Print these steps“). Im Druckfenster „Als PDF speichern“ wählen.'],
        ['Wo finde ich die Original-Anleitungen von BRIO?', 'BRIO stellt die Hefte seiner Sets als PDF auf der eigenen {brio} bereit.'],
        ['Ab welchem Alter ist BRIO Builder?', 'BRIO empfiehlt Builder ab 3 Jahren. Am besten mit den leichten Modellen anfangen.']
      ],
      foot: ['Inoffizielle Fanseite, nicht von BRIO erstellt oder geprüft. BRIO und BRIO Builder sind Marken ihres Inhabers.', 'Kleinteile. Nicht für Kinder unter 3 Jahren.', 'Anleitungen von BRIO'],
      contact: { nav: 'Kontakt', title: 'Schreib mir', text: 'Fehlt dir ein Modell? Hast du eins gebaut und möchtest etwas dazu sagen, oder kommst du bei einem Schritt nicht weiter? Schick mir eine E-Mail, am besten auf Englisch.', ask: 'Neues Modell wünschen', on: 'Modell kommentieren', other: 'Etwas anderes', copy: 'Adresse kopieren', done: 'Kopiert' },
      tested: 'Getestet', miss: 'Teile fehlen',
      names: N('Motorrad|Greifzange|Kran|Radlader|Zahnradmaschine|Stethoskop|Schnecke|Schubkarre|Eule|Herd|Zwei Schmiede|Kuckucksuhr|Hochrad|Blumen-Zeichenmaschine|U-Boot|Gabelstapler als Handyhalter|Seilbahn|Mars-Rover|Drehbrücke|Waage|Skateboard|Geländewagen|Hüpfender Hase|Segelwagen|Gokart|Zahnrad-Auto|Rennauto|Roboter|Düsenflugzeug|Dampflok|Traktor|Hubschrauber|Feuerwehrauto|Bagger|Rakete|Müllwagen|Kleiner Müllwagen|Langhals-Dinosaurier|T-Rex|Raddampfer|Segelschiff|Angel')
    },
    sv: {
      name: 'Svenska', lang: 'sv', og: 'sv_SE',
      title: 'BRIO Builder idéer, ritningar och instruktioner: gratis, steg för steg | Boltwood',
      desc: 'Gratis BRIO Builder ritningar i 3D: lyftkran, hjullastare, motorcykel, bilar, djur och maskiner att bygga. Vrid varje modell, se den röra sig och bygg steg för steg.',
      h1: 'Byggidéer för BRIO Builder',
      lead: 'Gratis bygginstruktioner i 3D för den stora byggsatsen. Vrid varje modell, se den röra sig och bygg steg för steg.',
      nav: ['Alla byggen', 'Delar'], all: 'Alla',
      levels: { easy: ['Lätt', 'Lätta byggen', 'Få delar, snabbt byggt.'], medium: ['Medel', 'Medelsvåra byggen', 'Fler delar och några fler steg.'], hard: ['Svår', 'Svåra byggen', 'Många delar och mycket som rör sig.'] },
      pcs: '{n} delar', alt: '{name} av BRIO Builder-delar',
      themeTitle: 'Idéer efter tema', themes: ['Bilar och fordon', 'Byggarbetsplats', 'Djur', 'Maskiner och låtsaslek'],
      setTitle: 'Idéer per byggsats', sets: ['Starter Set (49 delar)', 'Construction Set (136 delar)', 'Creative Set (271 delar)'], setAll: 'Alla byggen på den här sidan.',
      faqTitle: 'Bra att veta', links: { pieces: 'Delar', brio: 'instruktionssida' },
      faq: [
        ['Vad kan man bygga med BRIO Builder?', 'Mycket mer än häftet i lådan visar: bilar och andra fordon, lyftkran och hjullastare, djur, maskiner med kugghjul och vevar och saker för låtsaslek som en spis och en våg.'],
        ['Vilket set behöver jag?', 'Vid varje bygge står den minsta sats som har alla delar: Starter Set (49 delar), Construction Set (136 delar) eller Creative Set (271 delar). Ett BRIO Builder Creative Set med 271 delar (nummer 34606) räcker till alla byggen här. Har du en mindre byggsats eller saknas några delar? Fyll i vad du har under {pieces}, så visar sidan vilka byggen som fungerar ändå.'],
        ['Hur fungerar instruktionerna?', 'Öppna ett bygge och tryck på ”Build it”. Varje steg visar delarna du behöver och flyttar dem på plats i 3D. Dra i modellen för att vrida den. Stegens texter är än så länge på engelska, men bilderna och 3D-vyn visar allt.'],
        ['Kan jag skriva ut ritningarna eller spara dem som PDF?', 'Ja. Varje bygge har en utskriftsknapp (”Print these steps”). Välj ”Spara som PDF” i utskriftsfönstret.'],
        ['Var finns BRIOs egna instruktioner?', 'BRIO har häftena till sina set som PDF på sin egen {brio}.'],
        ['Från vilken ålder passar BRIO Builder?', 'BRIO rekommenderar Builder från 3 år. Börja gärna med de lätta byggena.']
      ],
      foot: ['Inofficiell fansida, inte gjord eller godkänd av BRIO. BRIO och BRIO Builder är varumärken som tillhör sin ägare.', 'Smådelar. Inte för barn under 3 år.', 'BRIOs egna instruktioner'],
      contact: { nav: 'Kontakt', title: 'Skriv till mig', text: 'Saknar du ett bygge? Har du byggt något och vill berätta om det, eller har du fastnat på ett steg? Skicka ett mejl till mig, helst på engelska.', ask: 'Önska ett nytt bygge', on: 'Kommentera ett bygge', other: 'Något annat', copy: 'Kopiera adressen', done: 'Kopierad' },
      tested: 'Testad', miss: 'Delar saknas',
      names: N('Motorcykel|Gripklo|Lyftkran|Hjullastare|Kugghjulsmaskin|Stetoskop|Snigel|Skottkärra|Uggla|Spis|Två smeder|Gökur|Höghjuling|Blomritare|Ubåt|Gaffeltruck som mobilhållare|Linbana|Marsbil|Svängbro|Våg|Skateboard|Terrängbil|Hoppande kanin|Segelbil|Gokart|Kugghjulsbil|Racerbil|Robot|Jetplan|Ånglok|Traktor|Helikopter|Brandbil|Grävmaskin|Raket|Sopbil|Liten sopbil|Långhalsad dinosaurie|T. rex|Hjulångare|Segelfartyg|Metspö')
    },
    fi: {
      name: 'Suomi', lang: 'fi', og: 'fi_FI',
      title: 'BRIO Builder ohjeet ja ideat: ilmaiset rakennusohjeet vaihe vaiheelta | Boltwood',
      desc: 'Ilmaiset BRIO Builder ohjeet 3D:nä: nosturi, pyöräkuormaaja, moottoripyörä, autoja, eläimiä ja koneita rakennussetistä. Käännä mallia, katso sen liikkuvan ja rakenna vaihe vaiheelta.',
      h1: 'BRIO Builder: ideat ja ohjeet',
      lead: 'Ilmaiset 3D-rakennusohjeet isolle rakennussetille. Käännä mallia, katso sen liikkuvan ja rakenna vaihe vaiheelta.',
      nav: ['Kaikki mallit', 'Osat'], all: 'Kaikki',
      levels: { easy: ['Helppo', 'Helpot mallit', 'Vähän osia, nopea rakentaa.'], medium: ['Keskitaso', 'Keskitason mallit', 'Enemmän osia ja muutama vaihe lisää.'], hard: ['Vaikea', 'Vaikeat mallit', 'Paljon osia ja paljon liikkuvaa.'] },
      pcs: '{n} osaa', alt: '{name} BRIO Builder -osista',
      themeTitle: 'Ideat aiheittain', themes: ['Autot ja ajoneuvot', 'Rakennustyömaa', 'Eläimet', 'Koneet ja roolileikit'],
      setTitle: 'Ideat setin mukaan', sets: ['Starter Set (49 osaa)', 'Construction Set (136 osaa)', 'Creative Set (271 osaa)'], setAll: 'Kaikki tämän sivun mallit.',
      faqTitle: 'Hyvä tietää', links: { pieces: 'Osat', brio: 'ohjesivullaan' },
      faq: [
        ['Mitä BRIO Builderilla voi rakentaa?', 'Paljon enemmän kuin pakkauksen vihko näyttää: autoja ja muita ajoneuvoja, nosturin ja pyöräkuormaajan, eläimiä, koneita hammasrattailla ja kammilla sekä roolileikkeihin lieden ja vaa’an.'],
        ['Minkä setin tarvitsen?', 'Jokaisen mallin kohdalla lukee pienin setti, jossa on kaikki siihen tarvittavat osat: Starter Set (49 osaa), Construction Set (136 osaa) tai Creative Set (271 osaa). Yksi BRIO Builder iso rakennussetti, jossa on 271 osaa (numero 34606), riittää kaikkiin tämän sivun malleihin. Onko sinulla pienempi setti tai puuttuuko osia? Merkitse kohtaan {pieces}, mitä sinulla on, niin sivu näyttää, mitkä mallit onnistuvat silti.'],
        ['Miten ohjeet toimivat?', 'Avaa malli ja paina ”Build it”. Jokainen vaihe näyttää tarvittavat osat ja siirtää ne paikoilleen 3D:nä. Mallia voi kääntää vetämällä. Vaiheiden tekstit ovat toistaiseksi englanniksi, mutta kuvat ja 3D-näkymä näyttävät kaiken.'],
        ['Voiko ohjeet tulostaa tai tallentaa PDF:nä?', 'Kyllä. Jokaisessa mallissa on tulostuspainike (”Print these steps”). Valitse tulostusikkunassa ”Tallenna PDF:nä”.'],
        ['Mistä löydän BRIOn omat ohjeet?', 'BRIO tarjoaa settiensä vihkot PDF-tiedostoina omalla {brio}.'],
        ['Minkä ikäisille BRIO Builder sopii?', 'BRIO suosittelee Builderia 3-vuotiaasta alkaen. Aloita helpoista malleista.']
      ],
      foot: ['Epävirallinen fanisivu, jota BRIO ei ole tehnyt eikä hyväksynyt. BRIO ja BRIO Builder ovat omistajansa tavaramerkkejä.', 'Pieniä osia. Ei alle 3-vuotiaille.', 'BRIOn omat ohjeet'],
      contact: { nav: 'Yhteys', title: 'Kirjoita minulle', text: 'Puuttuuko jokin malli? Rakensitko mallin ja haluat kertoa siitä, tai jäitkö jumiin johonkin vaiheeseen? Lähetä minulle sähköpostia, mieluiten englanniksi.', ask: 'Toivo uutta mallia', on: 'Kommentoi mallia', other: 'Muu asia', copy: 'Kopioi osoite', done: 'Kopioitu' },
      tested: 'Testattu', miss: 'Osia puuttuu',
      names: N('Moottoripyörä|Tarttumapihdit|Nosturi|Pyöräkuormaaja|Hammasrataskone|Stetoskooppi|Etana|Kottikärryt|Pöllö|Liesi|Kaksi seppää|Käkikello|Vanhan ajan polkupyörä|Kukkapiirturi|Sukellusvene|Trukki puhelintelineenä|Köysirata|Mars-mönkijä|Kääntösilta|Vaaka|Skeittilauta|Maastoauto|Hyppivä pupu|Purjeauto|Mikroauto|Hammasratasauto|Kilpa-auto|Robotti|Suihkukone|Höyryjuna|Traktori|Helikopteri|Paloauto|Kaivinkone|Raketti|Roska-auto|Pieni roska-auto|Pitkäkaulainen dinosaurus|T. rex|Siipiratasalus|Purjelaiva|Onkivapa')
    },
    da: {
      name: 'Dansk', lang: 'da', og: 'da_DK',
      title: 'BRIO Builder idéer og byggevejledninger: gratis, trin for trin | Boltwood',
      desc: 'Gratis BRIO Builder vejledninger i 3D: kran, gummiged, motorcykel, biler, dyr og maskiner til byggesættet. Drej hver model, se den bevæge sig, og byg trin for trin.',
      h1: 'Byggeidéer til BRIO Builder',
      lead: 'Gratis byggevejledninger i 3D til det store byggesæt. Drej hver model, se den bevæge sig, og byg trin for trin.',
      nav: ['Alle modeller', 'Dele'], all: 'Alle',
      levels: { easy: ['Let', 'Lette modeller', 'Få dele, hurtigt bygget.'], medium: ['Mellem', 'Mellemsvære modeller', 'Flere dele og lidt flere trin.'], hard: ['Svær', 'Svære modeller', 'Mange dele og meget, der bevæger sig.'] },
      pcs: '{n} dele', alt: '{name} af BRIO Builder-dele',
      themeTitle: 'Idéer efter tema', themes: ['Biler og køretøjer', 'Byggeplads', 'Dyr', 'Maskiner og rolleleg'],
      setTitle: 'Idéer efter sæt', sets: ['Starter Set (49 dele)', 'Construction Set (136 dele)', 'Creative Set (271 dele)'], setAll: 'Alle modeller på denne side.',
      faqTitle: 'Godt at vide', links: { pieces: 'Dele', brio: 'vejledningsside' },
      faq: [
        ['Hvad kan man bygge med BRIO Builder?', 'Meget mere, end hæftet i æsken viser: biler og andre køretøjer, kran og gummiged, dyr, maskiner med tandhjul og håndsving og ting til rolleleg som et komfur og en vægt.'],
        ['Hvilket sæt skal jeg bruge?', 'Ved hver model står det mindste sæt, der har alle delene: Starter Set (49 dele), Construction Set (136 dele) eller Creative Set (271 dele). Ét BRIO Builder kreativt sæt med 271 dele (nummer 34606) er nok til alle modeller her. Har du et mindre byggesæt, eller mangler der dele? Skriv under {pieces}, hvad du har, så viser siden, hvilke modeller der stadig kan bygges.'],
        ['Hvordan virker vejledningerne?', 'Åbn en model, og tryk på ”Build it”. Hvert trin viser de dele, du skal bruge, og flytter dem på plads i 3D. Træk i modellen for at dreje den. Teksterne til trinene er indtil videre på engelsk, men billederne og 3D-visningen viser det hele.'],
        ['Kan jeg printe vejledningen eller gemme den som PDF?', 'Ja. Hver model har en printknap (”Print these steps”). Vælg ”Gem som PDF” i printvinduet.'],
        ['Hvor finder jeg BRIOs egne vejledninger?', 'BRIO har hæfterne til sine sæt som PDF på sin egen {brio}.'],
        ['Fra hvilken alder er BRIO Builder?', 'BRIO anbefaler Builder fra 3 år. Start med de lette modeller.']
      ],
      foot: ['Uofficiel fanside, ikke lavet eller godkendt af BRIO. BRIO og BRIO Builder er varemærker, der tilhører deres ejer.', 'Små dele. Ikke til børn under 3 år.', 'BRIOs egne vejledninger'],
      contact: { nav: 'Kontakt', title: 'Skriv til mig', text: 'Mangler du en model? Har du bygget en og vil fortælle om den, eller sidder du fast i et trin? Send mig en e-mail, helst på engelsk.', ask: 'Ønsk en ny model', on: 'Kommentér en model', other: 'Noget andet', copy: 'Kopiér adressen', done: 'Kopieret' },
      tested: 'Testet', miss: 'Dele mangler',
      names: N('Motorcykel|Gribetang|Kran|Gummiged|Tandhjulsmaskine|Stetoskop|Snegl|Trillebør|Ugle|Komfur|To smede|Kukur|Væltepeter|Blomstertegner|Ubåd|Gaffeltruck som mobilholder|Svævebane|Marsbil|Svingbro|Vægt|Skateboard|Terrænbil|Hoppende kanin|Sejlbil|Gokart|Tandhjulsbil|Racerbil|Robot|Jetfly|Damplokomotiv|Traktor|Helikopter|Brandbil|Gravemaskine|Raket|Skraldebil|Lille skraldebil|Langhalset dinosaur|T. rex|Hjuldamper|Sejlskib|Fiskestang')
    },
    no: {
      name: 'Norsk', lang: 'nb', og: 'nb_NO',
      title: 'BRIO Builder ideer og byggeoppskrifter: gratis, steg for steg | Boltwood',
      desc: 'Gratis BRIO Builder oppskrifter i 3D: heisekran, hjullaster, motorsykkel, biler, dyr og maskiner til byggesettet. Snu hver modell, se den bevege seg og bygg steg for steg.',
      h1: 'Byggeideer til BRIO Builder',
      lead: 'Gratis bruksanvisninger i 3D til det store byggesettet. Snu hver modell, se den bevege seg og bygg steg for steg.',
      nav: ['Alle modeller', 'Deler'], all: 'Alle',
      levels: { easy: ['Lett', 'Lette modeller', 'Få deler, raskt bygget.'], medium: ['Middels', 'Middels vanskelige modeller', 'Flere deler og noen flere steg.'], hard: ['Vanskelig', 'Vanskelige modeller', 'Mange deler og mye som beveger seg.'] },
      pcs: '{n} deler', alt: '{name} av BRIO Builder-deler',
      themeTitle: 'Ideer etter tema', themes: ['Biler og kjøretøy', 'Byggeplass', 'Dyr', 'Maskiner og rollelek'],
      setTitle: 'Ideer etter sett', sets: ['Starter Set (49 deler)', 'Construction Set (136 deler)', 'Creative Set (271 deler)'], setAll: 'Alle modellene på denne siden.',
      faqTitle: 'Greit å vite', links: { pieces: 'Deler', brio: 'side med bruksanvisninger' },
      faq: [
        ['Hva kan man bygge med BRIO Builder?', 'Mye mer enn heftet i esken viser: biler og andre kjøretøy, heisekran og hjullaster, dyr, maskiner med tannhjul og sveiver og ting til rollelek som en komfyr og en vekt.'],
        ['Hvilket sett trenger jeg?', 'Ved hver modell står det minste settet som har alle delene: Starter Set (49 deler), Construction Set (136 deler) eller Creative Set (271 deler). Ett BRIO Builder Creative Set med 271 deler (nummer 34606) holder til alle modellene her. Har du et mindre byggesett, eller mangler det deler? Skriv inn hva du har under {pieces}, så viser siden hvilke modeller som fortsatt går.'],
        ['Hvordan virker oppskriftene?', 'Åpne en modell og trykk på «Build it». Hvert steg viser delene du trenger og flytter dem på plass i 3D. Dra i modellen for å snu den. Tekstene til stegene er foreløpig på engelsk, men bildene og 3D-visningen viser alt.'],
        ['Kan jeg skrive ut bruksanvisningen eller lagre den som PDF?', 'Ja. Hver modell har en utskriftsknapp («Print these steps»). Velg «Lagre som PDF» i utskriftsvinduet.'],
        ['Hvor finner jeg BRIOs egne bruksanvisninger?', 'BRIO har heftene til settene sine som PDF på sin egen {brio}.'],
        ['Fra hvilken alder passer BRIO Builder?', 'BRIO anbefaler Builder fra 3 år. Begynn gjerne med de lette modellene.']
      ],
      foot: ['Uoffisiell fanside, ikke laget eller godkjent av BRIO. BRIO og BRIO Builder er varemerker som tilhører eieren.', 'Små deler. Ikke for barn under 3 år.', 'BRIOs egne bruksanvisninger'],
      contact: { nav: 'Kontakt', title: 'Skriv til meg', text: 'Savner du en modell? Har du bygget en og vil si noe om den, eller står du fast på et trinn? Send meg en e-post, helst på engelsk.', ask: 'Ønsk deg en ny modell', on: 'Kommenter en modell', other: 'Noe annet', copy: 'Kopier adressen', done: 'Kopiert' },
      tested: 'Testet', miss: 'Deler mangler',
      names: N('Motorsykkel|Gripeklo|Heisekran|Hjullaster|Tannhjulsmaskin|Stetoskop|Snegl|Trillebår|Ugle|Komfyr|To smeder|Gjøkur|Veltepetter|Blomstertegner|Ubåt|Gaffeltruck som mobilholder|Taubane|Marsbil|Svingbro|Vekt|Skateboard|Terrengbil|Hoppende kanin|Seilbil|Gokart|Tannhjulsbil|Racerbil|Robot|Jetfly|Damplokomotiv|Traktor|Helikopter|Brannbil|Gravemaskin|Rakett|Søppelbil|Liten søppelbil|Langhalset dinosaur|T. rex|Hjuldamper|Seilskip|Fiskestang')
    },
    nl: {
      name: 'Nederlands', lang: 'nl', og: 'nl_NL',
      title: 'BRIO Builder voorbeelden en bouwtekeningen: gratis, stap voor stap | Boltwood',
      desc: 'Gratis BRIO Builder voorbeelden in 3D: hijskraan, shovel, motor, auto’s, dieren en machines om na te bouwen. Draai elk model, zie het bewegen en bouw het stap voor stap.',
      h1: 'Bouwideeën voor BRIO Builder',
      lead: 'Gratis bouwinstructies in 3D voor de grote Creative Set. Draai elk model, zie het bewegen en bouw het stap voor stap na.',
      nav: ['Voorbeelden', 'Onderdelen'], all: 'Alles',
      levels: { easy: ['Makkelijk', 'Makkelijke modellen', 'Weinig onderdelen, snel gebouwd.'], medium: ['Middel', 'Gemiddelde modellen', 'Meer onderdelen en een paar stappen extra.'], hard: ['Moeilijk', 'Moeilijke modellen', 'Veel onderdelen en veel dat beweegt.'] },
      pcs: '{n} onderdelen', alt: '{name} van BRIO Builder',
      themeTitle: 'Ideeën per thema', themes: ['Auto’s en voertuigen', 'Bouwplaats', 'Dieren', 'Machines en rollenspel'],
      setTitle: 'Ideeën per set', sets: ['Starter Set (49 onderdelen)', 'Construction Set (136 onderdelen)', 'Creative Set (271 onderdelen)'], setAll: 'Alle modellen op deze pagina.',
      faqTitle: 'Goed om te weten', links: { pieces: 'Onderdelen', brio: 'instructiepagina' },
      faq: [
        ['Wat kun je bouwen met BRIO Builder?', 'Veel meer dan het boekje in de doos laat zien: auto’s en andere voertuigen, een hijskraan en een shovel, dieren, machines met tandwielen en zwengels en dingen voor rollenspel, zoals een fornuis en een weegschaal.'],
        ['Welke set heb ik nodig?', 'Bij elk model staat de kleinste set die alle onderdelen heeft: Starter Set (49 onderdelen), Construction Set (136 onderdelen) of Creative Set (271 onderdelen). Eén BRIO Builder Creative Set met 271 onderdelen (nummer 34606) is genoeg voor elk model hier. Heb je een kleinere set of ben je onderdelen kwijt? Vul onder {pieces} in wat je hebt, dan laat de site zien welke modellen nog lukken.'],
        ['Hoe werken de instructies?', 'Open een model en tik op ‘Build it’. Elke stap toont de onderdelen die je nodig hebt en schuift ze in 3D op hun plaats. Sleep om het model te draaien. De teksten bij de stappen zijn voorlopig in het Engels, maar de afbeeldingen en de 3D-weergave laten alles zien.'],
        ['Kan ik de bouwtekening printen of als pdf bewaren?', 'Ja. Elk model heeft een printknop (‘Print these steps’). Kies in het printvenster ‘Opslaan als pdf’.'],
        ['Waar vind ik de handleidingen van BRIO zelf?', 'BRIO biedt de boekjes van zijn sets als pdf aan op zijn eigen {brio}.'],
        ['Vanaf welke leeftijd is BRIO Builder?', 'BRIO raadt Builder aan vanaf 3 jaar. Begin met de makkelijke modellen.']
      ],
      foot: ['Onofficiële fansite, niet gemaakt of goedgekeurd door BRIO. BRIO en BRIO Builder zijn merken van hun eigenaar.', 'Kleine onderdelen. Niet voor kinderen onder 3 jaar.', 'Instructies van BRIO zelf'],
      contact: { nav: 'Contact', title: 'Schrijf me', text: 'Mis je een model? Heb je er een gebouwd en wil je er iets over kwijt, of kom je bij een stap niet verder? Stuur me een e-mail, liefst in het Engels.', ask: 'Vraag een nieuw model aan', on: 'Reageer op een model', other: 'Iets anders', copy: 'Adres kopiëren', done: 'Gekopieerd' },
      tested: 'Getest', miss: 'Onderdelen ontbreken',
      names: N('Motor|Grijper|Hijskraan|Shovel|Tandwielmachine|Stethoscoop|Slak|Kruiwagen|Uil|Fornuis|Twee smeden|Koekoeksklok|Hoge bi|Bloementekenmachine|Onderzeeër|Heftruck als telefoonhouder|Kabelbaan|Marsrover|Draaibrug|Weegschaal|Skateboard|Terreinwagen|Springend konijn|Zeilwagen|Kart|Tandwielauto|Raceauto|Robot|Straalvliegtuig|Stoomtrein|Tractor|Helikopter|Brandweerauto|Graafmachine|Raket|Vuilniswagen|Kleine vuilniswagen|Langnekdinosaurus|T. rex|Raderstoomboot|Zeilschip|Hengel')
    },
    fr: {
      name: 'Français', lang: 'fr', og: 'fr_FR',
      title: 'Idées et notices BRIO Builder : modèles gratuits, étape par étape | Boltwood',
      desc: 'Notices BRIO Builder gratuites en 3D : grue, chargeuse, moto, voitures, animaux et machines à construire. Faites tourner chaque modèle, regardez-le bouger et construisez-le étape par étape.',
      h1: 'Idées de construction pour BRIO Builder',
      lead: 'Des notices de montage gratuites en 3D pour le grand coffret créatif. Faites tourner chaque modèle, regardez-le bouger et construisez-le étape par étape.',
      nav: ['Tous les modèles', 'Pièces'], all: 'Tout',
      levels: { easy: ['Facile', 'Modèles faciles', 'Peu de pièces, vite construit.'], medium: ['Moyen', 'Modèles moyens', 'Plus de pièces et quelques étapes de plus.'], hard: ['Difficile', 'Modèles difficiles', 'Beaucoup de pièces et beaucoup de mouvement.'] },
      pcs: '{n} pièces', alt: '{name} en BRIO Builder',
      themeTitle: 'Idées par thème', themes: ['Voitures et véhicules', 'Chantier', 'Animaux', 'Machines et jeux d’imitation'],
      setTitle: 'Idées par coffret', sets: ['Starter Set (49 pièces)', 'Construction Set (136 pièces)', 'Creative Set (271 pièces)'], setAll: 'Tous les modèles de ce site.',
      faqTitle: 'Bon à savoir', links: { pieces: 'Pièces', brio: 'page de notices' },
      faq: [
        ['Que peut-on construire avec BRIO Builder ?', 'Bien plus que ce que montre le livret de la boîte : des voitures et d’autres véhicules, une grue et une chargeuse, des animaux, des machines à engrenages et à manivelles, et de quoi jouer à faire semblant, comme une cuisinière et une balance.'],
        ['Quel coffret faut-il ?', 'Chaque modèle indique le plus petit coffret qui contient toutes ses pièces : Starter Set (49 pièces), Construction Set (136 pièces) ou Creative Set (271 pièces). Un seul BRIO Builder Creative Set de 271 pièces (référence 34606) suffit pour tous les modèles de ce site. Vous avez un coffret plus petit ou il vous manque des pièces ? Indiquez ce que vous avez dans {pieces} et le site montre quels modèles restent possibles.'],
        ['Comment fonctionnent les notices ?', 'Ouvrez un modèle et touchez « Build it ». Chaque étape montre les pièces nécessaires et les met en place en 3D. Faites glisser le modèle pour le tourner. Les textes des étapes sont pour l’instant en anglais, mais les images et la vue 3D montrent tout.'],
        ['Peut-on imprimer la notice ou l’enregistrer en PDF ?', 'Oui. Chaque modèle a un bouton d’impression (« Print these steps »). Choisissez « Enregistrer au format PDF » dans la fenêtre d’impression.'],
        ['Où trouver les notices officielles de BRIO ?', 'BRIO propose les livrets de ses coffrets en PDF sur sa propre {brio}.'],
        ['À partir de quel âge ?', 'BRIO recommande Builder à partir de 3 ans. Commencez par les modèles faciles.']
      ],
      foot: ['Site de fan non officiel, ni réalisé ni approuvé par BRIO. BRIO et BRIO Builder sont des marques de leur propriétaire.', 'Petites pièces. Ne convient pas aux enfants de moins de 3 ans.', 'Notices officielles de BRIO'],
      contact: { nav: 'Contact', title: 'Écrivez-moi', text: 'Il manque un modèle ? Vous en avez construit un et souhaitez en parler, ou vous êtes bloqué à une étape ? Envoyez-moi un e-mail, de préférence en anglais.', ask: 'Demander un modèle', on: 'Commenter un modèle', other: 'Autre sujet', copy: 'Copier l’adresse', done: 'Copié' },
      tested: 'Testé', miss: 'Pièces manquantes',
      names: N('Moto|Pince|Grue|Chargeuse|Machine à engrenages|Stéthoscope|Escargot|Brouette|Hibou|Cuisinière|Deux forgerons|Horloge à coucou|Grand-bi|Machine à dessiner des fleurs|Sous-marin|Chariot élévateur porte-téléphone|Téléphérique|Rover martien|Pont tournant|Balance|Skateboard|Tout-terrain|Lapin sauteur|Char à voile|Kart|Voiture à engrenages|Voiture de course|Robot|Avion à réaction|Train à vapeur|Tracteur|Hélicoptère|Camion de pompiers|Pelleteuse|Fusée|Camion-poubelle|Petit camion-poubelle|Dinosaure à long cou|T. rex|Bateau à aubes|Voilier|Canne à pêche')
    },
    ja: {
      name: '日本語', lang: 'ja', og: 'ja_JP',
      title: 'ブリオ ビルダーの作り方と作品例：無料の3D説明書 | Boltwood',
      desc: 'ブリオ ビルダーの作品例と作り方を無料で紹介。クレーン、ホイールローダー、バイク、車、動物、歯車マシンなど。3Dでモデルを回して動きを確かめ、手順どおりに組み立てられます。',
      h1: 'ブリオ ビルダー 作品例と作り方',
      lead: 'クリエイティブセットで作れる作品を、無料の3D説明書で紹介します。モデルを回して動きを確かめ、1ステップずつ組み立てられます。',
      nav: ['すべての作品', 'パーツ'], all: 'すべて',
      levels: { easy: ['かんたん', 'かんたんな作品', 'パーツが少なく、すぐ作れます。'], medium: ['ふつう', 'ふつうの作品', 'パーツもステップも少し増えます。'], hard: ['むずかしい', 'むずかしい作品', 'パーツが多く、たくさん動きます。'] },
      pcs: '{n}ピース', alt: 'ブリオ ビルダーで作った{name}',
      themeTitle: 'テーマでさがす', themes: ['車と乗りもの', '工事現場', 'どうぶつ', '機械とごっこ遊び'],
      setTitle: 'セットでさがす', sets: ['スターターセット（49ピース）', 'コンストラクションセット（136ピース）', 'クリエイティブセット（271ピース）'], setAll: 'このページの作品はすべて作れます。', kit: { starter: 'スターターセット', construction: 'コンストラクションセット', creative: 'クリエイティブセット' },
      faqTitle: 'よくある質問', links: { pieces: 'パーツのページ', brio: '公式ページ' },
      faq: [
        ['ブリオ ビルダーで何が作れますか？', '箱に入っている冊子よりずっとたくさん作れます。車などの乗りもの、クレーンやホイールローダー、動物、歯車やクランクで動く機械、コンロやはかりなどのごっこ遊びの道具まで。'],
        ['どのセットが必要ですか？', 'それぞれの作品に、必要なパーツがすべてそろう一番小さいセットを表示しています（スターターセット49ピース、コンストラクションセット136ピース、クリエイティブセット271ピース）。ブリオ ビルダー クリエイティブセット（271ピース、品番34606）がひとつあれば、ここにある作品はすべて作れます。小さいセットをお持ちの場合や、パーツが足りない場合は、{pieces}に手持ちの数を入力すると、作れる作品がわかります。'],
        ['説明書の使い方は？', '作品を開いて「Build it」を押します。ステップごとに必要なパーツが表示され、3Dで正しい位置に動きます。モデルはドラッグで回せます。各ステップの文章は今のところ英語ですが、画像と3Dで手順がわかります。'],
        ['説明書を印刷したり、PDFで保存できますか？', 'はい。各作品に印刷ボタン（「Print these steps」）があります。印刷画面で「PDFに保存」を選んでください。'],
        ['ブリオ公式の説明書はどこにありますか？', '各セットの冊子は、ブリオの{brio}からPDFでダウンロードできます。'],
        ['何歳から遊べますか？', 'ブリオはビルダーを3歳から推奨しています。まずは「かんたん」な作品からどうぞ。']
      ],
      foot: ['BRIOが作成・承認したものではない、非公式のファンサイトです。BRIOおよびBRIO Builderは権利者の商標です。', '小さな部品があります。3歳未満のお子さまには与えないでください。', 'ブリオ公式の説明書'],
      contact: { nav: 'お問い合わせ', title: 'メールを送る', text: '作ってほしい作品はありますか？作品への感想や、作り方で分からないところがあれば、メールでお知らせください。できれば英語でお願いします。', ask: '新しい作品をリクエスト', on: '作品へのコメント', other: 'その他', copy: 'アドレスをコピー', done: 'コピーしました' },
      tested: 'テスト済み', miss: 'パーツ不足',
      names: N('バイク|マジックハンド|クレーン|ホイールローダー|歯車マシン|聴診器|かたつむり|手押し車|ふくろう|コンロ|ふたりのかじ屋|はと時計|だるま自転車|お花のお絵かきマシン|潜水艦|フォークリフトのスマホスタンド|ロープウェイ|火星探査車|旋回橋|はかり|スケートボード|オフロード車|ぴょんぴょんうさぎ|帆で走る車|ゴーカート|歯車カー|レーシングカー|ロボット|ジェット機|蒸気機関車|トラクター|ヘリコプター|消防車|ショベルカー|ロケット|ごみ収集車|小さなごみ収集車|首の長い恐竜|ティラノサウルス|外輪船|帆船|つりざお')
    }
  };
  const api = { LANGS, IDS };
  if (typeof module !== 'undefined') module.exports = api; else root.I18N = api;
})(this);
