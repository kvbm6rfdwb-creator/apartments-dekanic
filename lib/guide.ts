import type { PhotoSlot } from './publicData';

/** Pages about Baška. Written in three languages; the other language versions link to the English ones. */
export const GUIDE_LOCALES = ['hr', 'en', 'de'] as const;
export type GuideLocale = (typeof GUIDE_LOCALES)[number];
export const guideLocale = (locale: string): GuideLocale =>
  ((GUIDE_LOCALES as readonly string[]).includes(locale) ? locale : 'en') as GuideLocale;

export const GUIDE_TOPICS = [
  { key: 'beaches', slug: 'beaches' },
  { key: 'gettingHere', slug: 'getting-here' },
  { key: 'thingsToDo', slug: 'things-to-do' },
] as const satisfies readonly { key: PhotoSlot; slug: string }[];
export type GuideKey = (typeof GUIDE_TOPICS)[number]['key'];

interface GuideText { title: string; description: string; intro: string; sections: { title: string; text: string; photo?: PhotoSlot }[] }

export const GUIDE: Record<GuideKey, Record<GuideLocale, GuideText>> = {
  beaches: {
    hr: {
      title: 'Plaže u Baški',
      description: 'Vela plaža u Baški, skrivene uvale Vela Luka i Oprna te savjeti kako do njih pješice, automobilom ili brodom.',
      intro: 'Baška leži u zaljevu na jugu Krka, a plaža prati gotovo cijelu njegovu obalu. Za mirniji dan u blizini su i uvale do kojih cesta ne vodi.',
      sections: [
        { title: 'Vela plaža', text: 'Glavna plaža duga je oko 1800 metara i prekrivena sitnim šljunkom. Nosi Plavu zastavu, znak za kakvoću mora i uređenost plaže. More se produbljuje postupno pa je dobar izbor i za obitelji s djecom. U sezoni se mogu unajmiti ležaljke i suncobrani, a uz plažu su tuševi i kabine.' },
        { title: 'Vela Luka', text: 'Uvala okružena golim kamenim brdima, istočno od Baške. Do nje vodi planinarska staza, a u sezoni voze i brodovi. Ako idete pješice, krenite rano i ponesite dovoljno vode i zaštitu od sunca, jer na putu gotovo nema hlada.', photo: 'cove' },
        { title: 'Oprna i Stara Baška', text: 'S druge strane brda, kod mjesta Stara Baška, nalazi se niz malih šljunčanih plaža. Najpoznatija je Oprna. Posljednji dio puta ide strmom stazom, zato obujte čvrste cipele.' },
        { title: 'Prvić', text: 'Nenaseljeni otok ispred Baške. Vidi se s plaže, a do njega se dolazi brodom.' },
      ],
    },
    en: {
      title: 'Beaches in Baška',
      description: 'Vela Plaža in Baška, the quiet coves of Vela Luka and Oprna, and how to reach them on foot, by car or by boat.',
      intro: 'Baška sits in a bay at the southern end of Krk, and its beach follows almost the whole shore. For a quieter day, there are coves nearby that no road reaches.',
      sections: [
        { title: 'Vela Plaža', text: 'The main beach is about 1,800 metres long and made of small pebbles. It holds a Blue Flag for water quality and facilities. The sea gets deeper gradually, which makes it a good choice for families with children. In season you can rent sun loungers and parasols, and there are showers and changing cabins.' },
        { title: 'Vela Luka', text: 'A cove among bare stone hills, east of Baška. A hiking trail leads there, and boats run in season. If you walk, start early and take enough water and sun protection, because there is hardly any shade on the way.', photo: 'cove' },
        { title: 'Oprna and Stara Baška', text: 'On the other side of the hills, near the village of Stara Baška, you will find a string of small pebble beaches. Oprna is the best known. The last part of the way is a steep path, so wear sturdy shoes.' },
        { title: 'Prvić', text: 'The uninhabited island opposite Baška. You can see it from the beach and get there by boat.' },
      ],
    },
    de: {
      title: 'Strände in Baška',
      description: 'Vela Plaža in Baška, die ruhigen Buchten Vela Luka und Oprna und wie Sie zu Fuß, mit dem Auto oder per Boot hinkommen.',
      intro: 'Baška liegt in einer Bucht im Süden von Krk, und der Strand folgt fast dem ganzen Ufer. Für einen ruhigeren Tag gibt es in der Nähe Buchten, zu denen keine Straße führt.',
      sections: [
        { title: 'Vela Plaža', text: 'Der Hauptstrand ist rund 1800 Meter lang und besteht aus feinem Kies. Er trägt die Blaue Flagge für Wasserqualität und Ausstattung. Das Meer wird nur langsam tiefer, das ist angenehm für Familien mit Kindern. In der Saison können Sie Liegen und Sonnenschirme mieten, außerdem gibt es Duschen und Umkleidekabinen.' },
        { title: 'Vela Luka', text: 'Eine Bucht zwischen kahlen Steinhügeln östlich von Baška. Ein Wanderweg führt hin, in der Saison fahren auch Boote. Wenn Sie zu Fuß gehen, starten Sie früh und nehmen Sie genug Wasser und Sonnenschutz mit, denn unterwegs gibt es kaum Schatten.', photo: 'cove' },
        { title: 'Oprna und Stara Baška', text: 'Auf der anderen Seite der Berge, beim Ort Stara Baška, liegt eine Reihe kleiner Kiesstrände. Oprna ist der bekannteste. Das letzte Stück ist ein steiler Pfad, tragen Sie also feste Schuhe.' },
        { title: 'Prvić', text: 'Die unbewohnte Insel gegenüber von Baška. Sie sehen sie vom Strand aus und erreichen sie mit dem Boot.' },
      ],
    },
  },
  gettingHere: {
    hr: {
      title: 'Kako doći do Baške i gdje parkirati',
      description: 'Do Baške na otoku Krku automobilom preko mosta, autobusom, trajektom ili zrakoplovom te informacije o parkiranju.',
      intro: 'Krk je s kopnom povezan mostom, pa do Baške možete doći automobilom bez čekanja trajekta.',
      sections: [
        { title: 'Automobilom', text: 'Prijeđite Krčki most i slijedite glavnu otočnu cestu D102 do kraja. Od mosta do Baške ima oko 45 kilometara. Mostarina se od lipnja 2020. više ne naplaćuje.' },
        { title: 'Autobusom', text: 'Autobusi voze iz Rijeke i Zagreba. Neke linije idu izravno u Bašku, a za druge se presjeda u gradu Krku. Vozni red mijenja se tijekom godine, zato ga provjerite kod prijevoznika, primjerice Arrive ili FlixBusa.' },
        { title: 'Trajektom', text: 'S Cresa plovi trajekt Merag–Valbiska, a s Raba trajekt Lopar–Valbiska. Valbiska je na zapadnoj obali Krka i odatle do Baške nastavljate automobilom.' },
        { title: 'Zrakoplovom', text: 'Zračna luka Rijeka nalazi se na otoku Krku, kod Omišlja. Izvan sezone ima manje letova pa provjerite i zračnu luku Zagreb.' },
        { title: 'Parkiranje', text: 'Gosti Apartmana Sara parkiraju besplatno uz kuću. Ljeti se parkirališta blizu plaže brzo popune, pa je najjednostavnije ostaviti automobil i prošetati do mora.' },
      ],
    },
    en: {
      title: 'Getting to Baška and parking',
      description: 'How to reach Baška on the island of Krk by car over the bridge, by bus, ferry or plane, and where to park.',
      intro: 'A bridge connects Krk to the mainland, so you can drive all the way to Baška without waiting for a ferry.',
      sections: [
        { title: 'By car', text: 'Cross the Krk Bridge and follow the main island road, the D102, to its end. Baška is about 45 kilometres from the bridge. There has been no bridge toll since June 2020.' },
        { title: 'By bus', text: 'Buses run from Rijeka and Zagreb. Some go straight to Baška, for others you change in Krk town. Timetables change during the year, so check with the operator, such as Arriva or FlixBus.' },
        { title: 'By ferry', text: 'Car ferries sail from Merag on Cres and from Lopar on Rab to Valbiska, on the west coast of Krk. From there you continue to Baška by car.' },
        { title: 'By plane', text: 'Rijeka Airport is on the island of Krk itself, near Omišalj. There are fewer flights outside the season, so look at Zagreb Airport too.' },
        { title: 'Parking', text: 'Guests of Apartment Sara park free of charge at the house. In summer the car parks near the beach fill up quickly, so the easiest way is to leave the car and walk to the sea.' },
      ],
    },
    de: {
      title: 'Anreise nach Baška und Parken',
      description: 'So kommen Sie nach Baška auf der Insel Krk: mit dem Auto über die Brücke, mit Bus, Fähre oder Flugzeug. Dazu Hinweise zum Parken.',
      intro: 'Eine Brücke verbindet Krk mit dem Festland. Sie können also bis nach Baška fahren, ohne auf eine Fähre zu warten.',
      sections: [
        { title: 'Mit dem Auto', text: 'Fahren Sie über die Krk-Brücke und folgen Sie der Hauptstraße D102 bis zum Ende. Von der Brücke nach Baška sind es rund 45 Kilometer. Eine Brückenmaut gibt es seit Juni 2020 nicht mehr.' },
        { title: 'Mit dem Bus', text: 'Busse fahren ab Rijeka und Zagreb. Einige fahren direkt nach Baška, bei anderen steigen Sie in der Stadt Krk um. Die Fahrpläne ändern sich im Lauf des Jahres. Prüfen Sie sie beim Anbieter, zum Beispiel Arriva oder FlixBus.' },
        { title: 'Mit der Fähre', text: 'Autofähren fahren von Merag auf Cres und von Lopar auf Rab nach Valbiska an der Westküste von Krk. Von dort geht es mit dem Auto weiter nach Baška.' },
        { title: 'Mit dem Flugzeug', text: 'Der Flughafen Rijeka liegt auf der Insel Krk selbst, bei Omišalj. Außerhalb der Saison gibt es weniger Flüge, schauen Sie dann auch nach Zagreb.' },
        { title: 'Parken', text: 'Gäste von Apartment Sara parken kostenlos am Haus. Im Sommer füllen sich die Parkplätze am Strand schnell. Am einfachsten lassen Sie das Auto stehen und gehen zu Fuß ans Meer.' },
      ],
    },
  },
  thingsToDo: {
    hr: {
      title: 'Što raditi u Baški',
      description: 'Bašćanska ploča u Jurandvoru, Put do Mjeseca i drugi izleti, planinarske i biciklističke staze oko Baške.',
      intro: 'Oko Baške ima oko 90 kilometara označenih staza, a jedan od najvažnijih hrvatskih spomenika udaljen je samo dva kilometra.',
      sections: [
        { title: 'Bašćanska ploča', text: 'Kamena ploča s glagoljičnim natpisom iz oko 1100. godine pronađena je 1851. u podu crkve svete Lucije u Jurandvoru, dva kilometra od Baške. U crkvi se danas čuva kopija, a izvornik je u Zagrebu.' },
        { title: 'Put do Mjeseca', text: 'Staza se penje na kamenu visoravan iznad mjesta, koja zbog golog krajolika podsjeća na površinu Mjeseca. S vrha se vidi cijeli zaljev. Krenite ujutro ili kasno poslijepodne i ponesite vodu.' },
        { title: 'Uz potok i kroz dolinu', text: 'Za lakši dan odaberite stazu od Zaroka do Drage Bašćanske, dugu oko 11 kilometara. Prikladna je i za početnike i obitelji s djecom, pješice ili biciklom.' },
        { title: 'Stara jezgra', text: 'Prošećite uskim ulicama i rivom te svratite u zavičajni muzej s etnografskom zbirkom.', photo: 'evening' },
      ],
    },
    en: {
      title: 'Things to do in Baška',
      description: 'The Baška Tablet in Jurandvor, the Path to the Moon and other walks, hiking and cycling trails around Baška.',
      intro: 'There are about 90 kilometres of marked trails around Baška, and one of the most important monuments in Croatia is just two kilometres away.',
      sections: [
        { title: 'The Baška Tablet', text: 'This stone slab, carved in Glagolitic script around the year 1100, was found in 1851 in the floor of St Lucy’s Church in Jurandvor, two kilometres from Baška. The church now holds a copy, and the original is in Zagreb.' },
        { title: 'The Path to the Moon', text: 'The trail climbs to a stone plateau above the town, so bare that it looks like the surface of the Moon. From the top you see the whole bay. Go in the morning or late afternoon and take water.' },
        { title: 'Through the valley', text: 'For an easier day, take the trail from Zarok to Draga Bašćanska, about 11 kilometres long. It suits beginners and families with children, on foot or by bike.' },
        { title: 'The old town', text: 'Walk the narrow streets and the waterfront, and stop at the local museum with its ethnographic collection.', photo: 'evening' },
      ],
    },
    de: {
      title: 'Aktivitäten in Baška',
      description: 'Die Tafel von Baška in Jurandvor, der Weg zum Mond und weitere Wanderungen und Radwege rund um Baška.',
      intro: 'Rund um Baška gibt es etwa 90 Kilometer markierte Wege, und eines der wichtigsten Denkmäler Kroatiens ist nur zwei Kilometer entfernt.',
      sections: [
        { title: 'Die Tafel von Baška', text: 'Die Steintafel mit glagolitischer Inschrift stammt aus der Zeit um 1100. Sie wurde 1851 im Boden der Kirche der heiligen Lucia in Jurandvor gefunden, zwei Kilometer von Baška. In der Kirche sehen Sie heute eine Kopie, das Original ist in Zagreb.' },
        { title: 'Der Weg zum Mond', text: 'Der Weg führt auf ein Steinplateau über dem Ort, das so kahl ist, dass es an die Oberfläche des Mondes erinnert. Oben sehen Sie die ganze Bucht. Gehen Sie morgens oder am späten Nachmittag und nehmen Sie Wasser mit.' },
        { title: 'Durch das Tal', text: 'Für einen leichteren Tag gibt es den etwa 11 Kilometer langen Weg von Zarok nach Draga Bašćanska. Er eignet sich für Anfänger und Familien mit Kindern, zu Fuß oder mit dem Rad.' },
        { title: 'Die Altstadt', text: 'Spazieren Sie durch die engen Gassen und am Wasser entlang und besuchen Sie das Heimatmuseum mit seiner ethnografischen Sammlung.', photo: 'evening' },
      ],
    },
  },
};
