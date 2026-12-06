/* STARTELF career data. Amounts are in-game euros. Time is tracked in calendar days. */
globalThis.StartelfLifeData = (() => {
  "use strict";
  const advisorLevels = [
    ["Nachwuchsberater", 0, 0, 3], ["Regionaler Spielerberater", 12, 14, 5],
    ["Nationaler Spielerberater", 26, 28, 7], ["Internationaler Spielerberater", 43, 46, 9],
    ["Elite-Spielerberater", 62, 64, 12], ["Weltklasse-Spielerberater", 80, 80, 15],
  ];
  const advisorNames = [
    ["Lena Gruber","Martin Kern","Nina Auer"], ["Sara Hofer","David Steiner","Noah Berger"],
    ["Eva Moser","Adrian Novak","Lea König"], ["Sofia Mendes","Matteo Silva","Lina Fischer"],
    ["Isabel Laurent","Rafael Costa","Amira Benali"], ["Giulia Moretti","Daniel Reyes","Maya Laurent"],
  ];
  const advisors = advisorLevels.flatMap(([label, fame, reputation, fee], tier) =>
    advisorNames[tier].map((name, style) => ({
      id: tier * 3 + style, name, label, tier, fame, reputation, fee: fee + (style === 1 ? 1 : 0),
      negotiation: 23 + tier * 12 + [8, 2, 0][style],
      domestic: 27 + tier * 10 + [0, 11, 3][style],
      international: 8 + tier * 15 + [3, 0, 9][style],
      sponsor: 16 + tier * 13 + [3, 0, 10][style],
      contracts: 22 + tier * 12 + [11, 4, 0][style],
      market: 4 + tier * 3 + [1, 0, 2][style],
      avatar: tier * 3 + style,
    }))
  );

  const sponsorGroups = [
    ["Sportartikel", ["Sohlenwerk","Aventis Sport"], 12, 75],
    ["Automobil", ["Vela Motors","Montara Automotive"], 28, 250],
    ["Getränke", ["Bergquell","Pulse Drinks"], 16, 95],
    ["Uhren", ["Zeitform","Maison Orval"], 42, 600],
    ["Mode", ["Studio Grinta","Atelier Cervo"], 28, 230],
    ["Technologie", ["Kern Digital","Orbit Motion"], 33, 330],
    ["Luxus", ["Maison Valence","Auréon Privé"], 66, 2400],
    ["Regional", ["Alpenmarkt","Heimatkorn"], 4, 30],
  ];
  const sponsors = sponsorGroups.flatMap(([group, names, fame, pay], i) => names.map((name, j) => ({
    id: i*2+j, group, name, fame:fame+j*13, games:3+i%3*3+j*6,
    reputation: Math.max(0, fame-6+j*8), month:Math.round(pay*(1+j*1.6)),
    signing: Math.round(pay*(1+j*2)), goal: Math.round(pay*(.10+j*.13)), title: pay*(2+j*4),
    posts: (i===7&&!j)?0:j+1, exclusive: j===1||i===6, months:6+j*6,
  })));

  const goods = [
    ["rental","Immobilien","Kleine Mietwohnung",95,34,2,0,1,"Kompakter Rückzugsort mit kurzen Wegen zum Training."],
    ["condo","Immobilien","Eigentumswohnung",19500,130,6,0,3,"Eigene vier Wände mit ruhigem Schlafbereich."],
    ["apartment","Immobilien","Modernes Apartment",42000,245,8,2,4,"Helle Räume und ein ruhiger Rückzugsort nach Auswärtsspielen."],
    ["house","Immobilien","Einfamilienhaus",95000,390,11,3,5,"Mehr Platz und Privatsphäre für längere Zeiten beim Verein."],
    ["villa","Immobilien","Villa",270000,1200,14,6,7,"Eine repräsentative Adresse mit Garten."],
    ["lux-villa","Immobilien","Luxusvilla",720000,2600,16,8,8,"Viel Privatsphäre, eigener Pool und geschützter Außenbereich."],
    ["penthouse","Immobilien","Penthouse",1150000,3900,17,11,8,"Große Terrasse und Blick auf die Stadt."],
    ["estate","Immobilien","Luxus-Anwesen",3600000,9800,20,14,10,"Separater Gästebereich und ein großer privater Park."],
    ["used-car","Fahrzeuge","Gebrauchtwagen",1600,38,2,0,1,"Zuverlässiger Wagen für Training und kurze Auswärtsfahrten."],
    ["city-car","Fahrzeuge","Kleinwagen",7400,68,4,0,2,"Wendig im Stadionverkehr und sparsam im Unterhalt."],
    ["sedan","Fahrzeuge","Mittelklassewagen",18500,120,5,0,3,"Komfortables Fahrzeug für längere Strecken."],
    ["suv","Fahrzeuge","SUV",43000,245,6,2,4,"Platz für Familie und Trainingsausrüstung."],
    ["sport","Fahrzeuge","Sportwagen",125000,650,8,6,4,"Sportliches Coupé, das im Stadtbild auffällt."],
    ["supercar","Fahrzeuge","Supersportwagen",350000,1950,10,10,4,"Seltener Supersportwagen mit hohem Unterhalt."],
    ["limo","Fahrzeuge","Luxusfahrzeug",690000,3400,12,10,6,"Reisekomfort mit geräuschgedämmtem Innenraum."],
    ["jet","Fahrzeuge","Privatjet",5100000,34000,13,16,8,"Eigene Reisemöglichkeit mit hohen Hangar- und Betriebskosten."],
    ["watch","Luxus","Luxusuhr",8900,22,3,4,0,"Mechanische Uhr für Veranstaltungen und Pressetermine."],
    ["jewelry","Luxus","Schmuck",19900,48,4,6,0,"Edle Schmuckstücke für öffentliche Auftritte."],
    ["designer","Luxus","Designerkleidung",4900,32,3,4,0,"Ein abgestimmtes Outfit für Interviews und Preisverleihungen."],
    ["electronics","Luxus","Unterhaltungselektronik",890,12,4,0,1,"Kleine Auszeit nach intensiven Trainingswochen."],
    ["holiday","Luxus","Luxusurlaub",12500,0,9,2,4,"Siebentägige Auszeit mit einmaligem Erholungseffekt."],
    ["yacht","Luxus","Yacht",2400000,14000,10,13,6,"Eigene Yacht mit Liegeplatz und laufender Wartung."],
    ["gym","Luxus","Privates Fitnessstudio",78000,520,5,0,6,"Trainingsgeräte direkt am Wohnort."],
  ].map(([id,group,name,price,upkeep,mood,fame,comfort,description])=>({
    id,group,name,price,upkeep,mood,fame,comfort,description,resell:id!=="rental"&&id!=="holiday",
  }));

  const facilities = [
    ["gym","Privates Fitnessstudio",52000,460,[2,6]], ["artificial","Kunstrasenplatz",95000,650,[1,5,6]],
    ["grass","Naturrasenplatz",165000,1150,[1,2,5]], ["tech","Techniktrainingsbereich",74000,480,[1,3,6]],
    ["shots","Schusstrainingsanlage",109000,790,[0,3,4]], ["sprint","Sprintstrecke",70000,410,[2,6]],
    ["physio","Physiotherapiebereich",118000,1300,[]], ["recovery","Regenerationszentrum",170000,1750,[]],
    ["cold","Kältekammer",260000,2200,[]], ["pool","Schwimmbad",196000,1850,[]],
    ["lab","Leistungsdiagnostikzentrum",310000,2900,[0,2,6]],
  ].map(([id,name,price,upkeep,skills])=>({id,name,price,upkeep,skills}));

  const injuries = [
    ["bruise","Leichte Prellung",2,6,0,14], ["tight","Muskelverhärtung",3,9,0,13],
    ["strain","Muskelzerrung",9,23,1,16], ["tear","Muskelfaserriss",20,42,1,10],
    ["sprain","Verstauchung",8,31,1,12], ["ligament","Bänderriss",35,88,2,6],
    ["meniscus","Meniskusverletzung",36,100,2,4], ["acl","Kreuzbandriss",170,270,3,1],
    ["fracture","Knochenbruch",42,125,2,3],
  ].map(([id,name,min,max,severity,weight])=>({id,name,min,max,severity,weight}));
  const specialists = [
    {id:"club-medicine",name:"Vereinsmedizin",price:0,quality:41,days:1,prevention:6},
    {id:"sports-physio",name:"Sportphysio",price:125,quality:63,days:3,prevention:13},
    {id:"rehab",name:"Reha-Spezialist",price:490,quality:82,days:6,prevention:22},
    {id:"sports-medicine",name:"Sportmedizinisches Zentrum",price:1050,quality:95,days:10,prevention:33},
  ];
  const roles=["Nachwuchsspieler","Reservespieler","Rotationsspieler","Stammspieler","Leistungsträger","Schlüsselspieler","Führungsspieler","Vizekapitän","Mannschaftskapitän"];
  const relations=["Rivalität","Schlechtes Verhältnis","Neutral","Gutes Verhältnis","Freundschaft","Bester Freund"];
  const legends=["Unbekannter Spieler","Bekannter Spieler","Beliebter Spieler","Publikumsliebling","Fanidol","Vereinsikone","Vereinslegende","Unsterbliche Vereinslegende"];
  const honors=["Erste Fanbanner","Ein eigener Fangesang","Choreografie im Heimstadion","Trikot der Saison","Ehrung vor dem Heimspiel","Aufnahme in die Vereins-Hall-of-Fame","Enthüllung einer Statue"];
  const phases=["Nachwuchsspieler","Aufstrebender Profi","Etablierter Profi","Weltstar","Fußballlegende"];

  const awards = [
    {id:"ballon",name:"Ballon d’Or",scope:"world",ceremony:[10,28]},
    {id:"best",name:"Weltfußballer des Jahres",scope:"world",ceremony:[12,15]},
    {id:"golden-boy",name:"Golden Boy",scope:"young-europe",ceremony:[11,24]},
    {id:"shoe",name:"Goldener Schuh",scope:"europe",ceremony:[9,17]},
    {id:"league-player",name:"Spieler des Jahres einer Liga",scope:"league",ceremony:[8,5]},
    {id:"young-player",name:"Nachwuchsspieler des Jahres",scope:"young-league",ceremony:[8,14]},
    {id:"scorer",name:"Torjägerkrone",scope:"league",ceremony:[8,5]},
    {id:"assists",name:"Vorlagenkönig",scope:"league",ceremony:[8,5]},
    {id:"tournament",name:"Spieler des Turniers",scope:"tournament"},
    {id:"team-season",name:"Mannschaft der Saison",scope:"league",ceremony:[8,8],team:true},
    {id:"team-year",name:"Mannschaft des Jahres",scope:"world",ceremony:[12,15],team:true},
    {id:"goal",name:"Tor des Jahres",scope:"goal",ceremony:[12,15]},
    {id:"club-player",name:"Vereinsspieler des Jahres",scope:"club",ceremony:[8,10]},
  ];

  const questions = {
    finalWin:["Wie hat sich der entscheidende Moment im Finale angefühlt?","Was hat euch den Titel gebracht?","Wem widmest du diesen Sieg?","Wie wird die Mannschaft heute feiern?"],
    finalLoss:["Wie gehst du mit der Niederlage im Finale um?","An welcher Stelle ist das Finale gekippt?","Was sagst du den Fans nach diesem Abend?","Was nimmst du aus dem verlorenen Finale mit?"],
    win:["Was war der Schlüssel zum Sieg?","Welche Szene hat das Spiel entschieden?","Wie zufrieden bist du mit deinem Beitrag zum Sieg?","Was bedeutet dieses Ergebnis für die Mannschaft?"],
    loss:["Was hat euch heute zum Punktgewinn gefehlt?","Wie wollt ihr auf diese Niederlage reagieren?","Was sagst du den Fans nach dem Abpfiff?","Was muss die Mannschaft bis zum nächsten Spiel verbessern?"],
    exceptional:["Wie erklärst du deine starke Leistung?","Was hat heute in deinem Spiel besonders gut funktioniert?","Wer hat dir in den entscheidenden Szenen geholfen?","Wie hältst du dieses Niveau?"],
    signing:["Was hat dich am neuen Verein überzeugt?","Mit welchen Erwartungen gehst du in das erste Training?","Welche Rolle willst du dir im neuen Kader erarbeiten?","Was möchtest du den neuen Fans sagen?"],
    prize:["Was bedeutet dir diese Auszeichnung?","Wer hat den größten Anteil an deiner Entwicklung?","Wie motiviert dich der Preis für deine nächste Saison?","Welcher Moment hat zur Auszeichnung beigetragen?"],
    conflict:["Wie wollt ihr die Spannungen in der Mannschaft lösen?","Was kannst du selbst zur Aussprache beitragen?","Wie stellt ihr das gemeinsame Ziel wieder in den Mittelpunkt?","Hat es bereits ein Gespräch gegeben?"],
    rumour:["Wie gehst du mit dem konkreten Angebot um?","Was muss ein neuer Verein dir sportlich bieten?","Wie reagierst du auf die Berichte über dieses Angebot?","Wann willst du eine Entscheidung treffen?"],
    national:["Was bedeutet dir dein erster Einsatz im Nationalteam?","Wie hast du die Hymne vor dem ersten Einsatz erlebt?","Was hat dir beim Debüt geholfen?","Worauf bist du nach deinem Debüt stolz?"],
  };
  const answers=[
    ["Bescheiden","Ich arbeite weiter und bin dankbar für die Unterstützung.",{trust:2,media:2,fans:1,discipline:2}],
    ["Selbstbewusst","Ich traue mir mehr Verantwortung zu und will es auf dem Platz zeigen.",{lead:3,fame:2,board:1}],
    ["Mannschaftsorientiert","Wir tragen das gemeinsam. Jeder hat seinen Teil dazu beigetragen.",{chem:4,trust:2,fans:2,lead:2}],
    ["Arrogant","Ich erwarte mehr Kredit für meinen eigenen Beitrag.",{fame:4,media:-4,chem:-4,discipline:-4,board:-2}],
    ["Kritisch","Wir müssen intern offen über Fehler und Verbesserungen sprechen.",{media:1,trust:-2,chem:-2,board:-2}],
    ["Emotional","Der Moment bedeutet mir viel. Die Fans haben uns getragen.",{fans:4,mood:2,media:1}],
  ];

  const events = [
    ["minutes","Kampf um Einsatzzeit","Du hast in den letzten Wochen wenig gespielt.",[["Um meinen Platz kämpfen",{motivation:4,training:1}],["Mit dem Trainer sprechen",{trust:3,lead:1}],["Vereinswechsel prüfen",{seek:1,trust:-1}],["Öffentlich mehr Einsatzzeit fordern",{fame:4,trust:-5,discipline:-4}]]],
    ["target","Interesse eines Spitzenvereins","Ein Verein mit starker sportlicher Perspektive hat ein konkretes Angebot gemacht.",[["Das Angebot prüfen",{contract:1}],["Ruhig bleiben",{media:2,loyalty:1}],["Meine Wechselabsicht offenlegen",{fame:3,trust:-4}]]],
    ["friction","Streit im Kader","Dein Verhältnis zu einem Mitspieler ist angespannt.",[["Die Aussprache suchen",{relationship:8,lead:3}],["Den Trainer vermitteln lassen",{trust:2,relationship:4}],["Dem Streit aus dem Weg gehen",{chem:-3,relationship:-3}]]],
    ["criticism","Kritik vom Trainer","Deine jüngsten Auftritte lagen unter den Erwartungen.",[["Die Hinweise umsetzen",{trust:4,motivation:2}],["Ein klärendes Gespräch führen",{lead:2,trust:1}],["Öffentlich widersprechen",{trust:-6,fame:3,discipline:-3}]]],
    ["praise","Lob aus dem Vereinsumfeld","Deine jüngsten Leistungen fallen im Verein positiv auf.",[["Mich für das Lob bedanken",{fans:3,media:2}],["Die Mannschaft erwähnen",{chem:4,lead:1}],["Das Lob als Ansporn nehmen",{motivation:4}]]],
    ["sponsor","Anfrage eines Sponsors","Dein aktuelles Profil passt zu einem verfügbaren Sponsor.",[["Angebote anschauen",{sponsors:1}],["Mich auf den Sport konzentrieren",{trust:2,motivation:2}],["Die Anfrage ansprechen",{fame:2,media:1}]]],
    ["agent","Rat deines Beraters","Dein Berater möchte über deinen nächsten Karriereschritt sprechen.",[["Einen neuen Klub prüfen lassen",{seek:1}],["Über den aktuellen Vertrag sprechen",{renew:1}],["Den Fokus auf die Rückrunde legen",{trust:2,loyalty:3}]]],
    ["fans","Die Fans fordern deine Chance","Dein Rückhalt ist größer als deine aktuelle Rolle im Team.",[["Den Fans danken",{fans:4,media:2}],["Meine Chance im Training suchen",{trust:3,motivation:2}],["Den Druck öffentlich erhöhen",{trust:-5,fame:3}]]],
    ["injured-rival","Chance in der Aufstellung","Ein Konkurrent fällt aus. In der Aufstellung ist ein Platz offen.",[["Mich für die Startelf anbieten",{trust:4,motivation:3}],["Dem Mitspieler Unterstützung anbieten",{relationship:5,chem:3}],["Die Entscheidung abwarten",{mood:2}]]],
    ["rumours","Gerüchte um deine Zukunft","Ein konkretes Vertragsangebot macht in den Medien die Runde.",[["Bei den Fakten bleiben",{media:3,discipline:2}],["Ein Interview geben",{interview:1}],["Das Wechselinteresse bestätigen",{fame:4,trust:-3}]]],
    ["scout","Unter Beobachtung","Deine Spielzeit und Leistungen machen dich zum Kandidaten für eine Nominierung.",[["Das als Motivation nehmen",{motivation:4,nation:3}],["Den Verein in den Vordergrund stellen",{trust:3,chem:2}],["Meine Ambitionen öffentlich machen",{fame:3,media:1}]]],
    ["return","Kontakt zum früheren Verein","Du hast ein Angebot von einem deiner früheren Vereine erhalten.",[["Den Vertrag ansehen",{contract:1}],["Dem Verein persönlich danken",{fans:4,media:2}],["Abstand zu den Gerüchten halten",{discipline:2}]]],
    ["charity","Einladung zum Benefizspiel","Der Verein veranstaltet ein Wohltätigkeitsspiel und bittet um deine Teilnahme.",[["Beim Benefizspiel mitmachen",{energy:-12,fans:5,rep:3}],["Die Aktion mit einem Beitrag unterstützen",{post:1,fans:2}],["Wegen der Belastung absagen",{energy:6}]]],
    ["contract","Gespräch über den Vertrag","Dein aktueller Vertrag läuft in absehbarer Zeit aus.",[["Eine Verlängerung ansprechen",{renew:1}],["Den Markt beobachten",{seek:1}],["Bis Saisonende abwarten",{loyalty:2,discipline:1}]]],
    ["private","Zeit für das Privatleben","Deine Zufriedenheit ist nach einer anstrengenden Phase gesunken.",[["Einen freien Tag nehmen",{mood:6,energy:10}],["Mit einem Mitspieler sprechen",{relationship:5,mood:3}],["Den Trainingsrhythmus beibehalten",{motivation:3,mood:-2}]]],
    ["friend","Einladung eines Mitspielers","Ein Mitspieler mit gutem Verhältnis lädt dich ein, gemeinsam etwas zu unternehmen.",[["Die Einladung annehmen",{relationship:7,chem:2,mood:3}],["Ein gemeinsames Training vorschlagen",{relationship:4,trust:2,energy:-5}],["Für dieses Mal absagen",{energy:2}]]],
    ["captain","Ansprache im Training","Nach einer schwierigen Phase verlangt die Mannschaftsführung mehr Einsatz.",[["Die Verantwortung annehmen",{lead:4,chem:3}],["Die Trainingsleistung steigern",{trust:3,motivation:3}],["Den Ton kritisieren",{chem:-4,media:-1}]]],
    ["position","Eine andere Rolle im Spiel","Die Ausrichtung des aktuellen Trainers eröffnet eine andere Einsatzposition.",[["Die neue Position ausprobieren",{position:1,trust:3}],["Meine bisherige Position behalten",{motivation:2}],["Mehr Einzeltraining anfragen",{trust:2,training:1}]]],
    ["board","Gespräch mit der Vereinsführung","Die Vereinsführung möchte deine Perspektive persönlich besprechen.",[["Meine Ziele mit dem Verein teilen",{board:4,loyalty:3}],["Über eine Verlängerung sprechen",{renew:1}],["Meine internationale Perspektive ansprechen",{board:-1,seek:1}]]],
    ["callup","Ein Platz im Aufgebot","Du stehst für ein kommendes Spiel im Umfeld der Nationalmannschaft zur Verfügung.",[["Mich auf das Spiel vorbereiten",{nation:4,energy:5}],["Das Team loben",{chem:3,media:2}],["Meine Freude öffentlich teilen",{post:1,fame:3}]]],
    ["injury-crisis","Nach der Verletzung","Das medizinische Team bespricht mit dir, wie du die nächsten Tage angehst.",[["Dem Reha-Plan folgen",{medical:1,motivation:3}],["Zusätzliche Ruhe einplanen",{energy:8,fatigue:-6}],["Den Rückschlag als Ansporn nehmen",{motivation:5,mood:-2}]]],
    ["derby-reaction","Das Derby wirkt nach","Das jüngste Derby sorgt im Verein und bei den Fans für Gesprächsstoff.",[["Die Fans in den Mittelpunkt stellen",{fans:5,media:2}],["Das Team zusammenhalten",{chem:4,lead:2}],["Den Fokus aufs nächste Spiel richten",{motivation:3,discipline:2}]]],
    ["transfer-start","Dein erster Tag beim neuen Verein","Der Verein begrüßt dich und will wissen, wie du dich im neuen Umfeld einbringen möchtest.",[["Zuerst den Kader kennenlernen",{chem:5,mood:2}],["Im Training überzeugen",{trust:3,motivation:4}],["Ein klares sportliches Ziel setzen",{lead:3,fame:2}]]],
    ["milestone","Ein Meilenstein deiner Karriere","Deine sportliche Entwicklung wird im Vereinsumfeld besonders wahrgenommen.",[["Deinen Mitspielern danken",{chem:4,fans:2}],["Die Ehrung annehmen",{fame:3,mood:3}],["Auf das nächste Ziel blicken",{motivation:4,lead:2}]]],
    ["training-followup","Die Arbeit im Training zeigt Wirkung","Dein Trainer greift euer letztes Gespräch auf. Deine Form hat sich verbessert.",[["So weiterarbeiten",{trust:4,motivation:3}],["Nach einer größeren Rolle fragen",{lead:4,trust:1}],["Die Mannschaft loben",{chem:4,media:2}]]],
    ["sponsor-pressure","Gespräch über deine Sponsorenzusagen","Ein Sponsor wartet darauf, dass du deinen Verpflichtungen wieder regelmäßiger nachkommst.",[["Offene Aktivitäten prüfen",{sponsors:1,discipline:3}],["Die Partnerschaft intern besprechen",{rep:1,media:2}],["Sportlich wieder Konstanz zeigen",{motivation:4}]]],
    ["rehab","Schritt zurück auf den Platz","Die Rehabilitation läuft und deine nächste Belastungsstufe steht an.",[["Die Reha-Einheit absolvieren",{rehab:1}],["Heute zusätzliche Ruhe nehmen",{energy:8,mood:3}],["Das Comeback besprechen",{medical:1}]]],
  ].map(([id,title,body,choices])=>({id,title,body,choices}));
  const channels=["Eine persönliche Nachricht erreicht dich.","Im Vereinsumfeld kommt das Thema auf.","Du wirst nach dem letzten Training darauf angesprochen.","In deinem Postfach wartet eine Nachricht."];
  const eventTones=["Wie reagierst du?","Du kannst selbst entscheiden, wie es weitergeht.","Jetzt ist deine Einschätzung gefragt.","Wählst du einen direkten oder einen ruhigen Umgang damit?"];

  return Object.freeze({advisors,sponsors,goods,facilities,injuries,specialists,roles,relations,legends,honors,phases,awards,questions,answers,events,channels,eventTones});
})();
