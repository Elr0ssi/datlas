import type { Dossier } from "./types";

const catalog = [
  ["timeline", "US Holocaust Memorial Museum", "https://encyclopedia.ushmm.org/content/en/article/world-war-ii-key-dates", "Chronologie de la guerre", "Timeline of the war"],
  ["war", "US Holocaust Memorial Museum", "https://encyclopedia.ushmm.org/content/en/article/world-war-ii-in-depth", "Bilan mondial et périmètre de l’estimation", "Worldwide death toll and scope of the estimate"],
  ["axis", "US Holocaust Memorial Museum", "https://encyclopedia.ushmm.org/content/en/article/axis-powers-in-world-war-ii", "Pacte tripartite, adhésions et changements de camp", "Tripartite Pact, accessions and changes in alignment"],
  ["asia", "Office of the Historian", "https://history.state.gov/milestones/1937-1945/pearl-harbor", "La guerre en Asie dès 1937", "The war in Asia from 1937"],
  ["soviet", "Office of the Historian", "https://history.state.gov/milestones/1937-1945/us-soviet", "Pacte de 1939 et alliance à partir de 1941", "1939 pact and alliance from 1941"],
  ["allies", "US diplomatic archives", "https://history.state.gov/historicaldocuments/frus1942v01/d18", "Déclaration des Nations unies de 1942 et ses signataires", "1942 Declaration by United Nations and its signatories"],
  ["france", "Ministère des Armées", "https://www.cheminsdememoire.gouv.fr/fr/enseigner-1940-1", "Armistice, Vichy, France libre et territoires de l’empire", "Armistice, Vichy, Free France and imperial territories"],
  ["resistance", "Ministère des Armées", "https://www.cheminsdememoire.gouv.fr/fr/la-france-combattante", "France combattante et Résistance", "Free France and the Resistance"],
  ["germany", "US National Archives", "https://www.archives.gov/milestone-documents/surrender-of-germany", "Acte de capitulation de l’Allemagne", "German surrender instrument"],
  ["japan", "US National Archives", "https://www.archives.gov/milestone-documents/surrender-of-japan", "Acte de capitulation du Japon", "Japanese surrender instrument"],
  ["un", "Nations unies / United Nations", "https://research.un.org/en/unmembers/founders", "Membres fondateurs", "Founding members"],
  ["charter", "Nations unies / United Nations", "https://www.un.org/en/about-us/un-charter/full-text", "Charte des Nations unies, notamment articles 23 à 27", "United Nations Charter, especially Articles 23 to 27"],
  ["holocaust", "US Holocaust Memorial Museum", "https://encyclopedia.ushmm.org/content/en/article/introduction-to-the-holocaust", "Définition et ampleur de la Shoah", "Definition and scale of the Holocaust"],
  ["league", "ONU Genève / UN Geneva", "https://www.ungeneva.org/en/about/league-of-nations/background", "Société des Nations et traité de Versailles", "League of Nations and Treaty of Versailles"],
  ["lend", "Office of the Historian", "https://history.state.gov/milestones/1937-1945/lend-lease", "Prêt-bail américain : financement et calendrier", "US Lend-Lease: financing and chronology"],
  ["covenant", "ONU Genève / UN Geneva", "https://www.ungeneva.org/en/about/league-of-nations/covenant", "Pacte de la Société des Nations : article 5 sur les votes", "League of Nations Covenant: Article 5 on voting"],
  ["transition", "ONU Genève / UN Geneva", "https://www.ungeneva.org/en/about/league-of-nations/transition", "Différences entre la Société des Nations et l’ONU", "Differences between the League of Nations and the UN"],
  ["wwi", "US National Archives", "https://www.archives.gov/topics/wwi", "Repères de la Première Guerre mondiale", "World War I milestones"],
  ["brazil", "Arquivo Nacional do Brasil", "https://querepublicaeessa.an.gov.br/index.php/que-republica-e-essa/assuntos/achados-e-perdidos/517-o-brasil-vai-a-guerra", "Participation du Brésil à la guerre", "Brazil’s participation in the war"],
  ["canada", "Veterans Affairs Canada", "https://www.veterans.gc.ca/en/remembrance/military-history/second-world-war", "Mobilisation canadienne", "Canada’s mobilisation"],
  ["india", "Imperial War Museums", "https://www.iwm.org.uk/sites/default/files/files/2024-04/blavatnik_art_film_and_photography_galleries_large_print_guide.pdf#page=105", "L’armée de l’Inde britannique", "The British Indian Army"],
];

type Pair = [string, string];
const key: [Pair, Pair, Pair, string[]][] = [
  [["1939–1945","1939–1945"], ["Environ six ans, selon le repère européen","About six years from the European starting point"], ["De l’invasion de la Pologne à la capitulation officielle du Japon. La guerre sino-japonaise à grande échelle commence en 1937.","From the invasion of Poland to Japan’s formal surrender. Full-scale war between China and Japan began in 1937."], ["timeline","asia","japan"]],
  [["≈ 55 millions","≈ 55 million"], ["Morts dans le monde, estimation","Estimated deaths worldwide"], ["Ordre de grandeur publié par l’USHMM pour l’ensemble de la guerre. Ce n’est ni un décompte exhaustif ni celui des seuls morts au combat.","The US Holocaust Memorial Museum’s estimate for the war as a whole, not a complete count or an estimate of battlefield deaths alone."], ["war"]],
  [["26","26"], ["Signataires alliés initiaux en 1942","Initial Allied signatories in 1942"], ["États et gouvernements engagés à mettre leurs ressources en commun contre l’Axe et à ne pas conclure de paix séparée. D’autres adhèrent ensuite.","States and governments that pledged to pool resources against the Axis and not to make a separate peace. Others signed later."], ["allies"]],
  [["51","51"], ["Membres fondateurs de l’ONU","Founding members of the UN"], ["Le nombre de membres fondateurs en 1945, pas celui des signataires de la déclaration de 1942.","The founding membership in 1945, not the number of signatories of the 1942 wartime declaration."], ["un","charter"]],
  [["> 2,5 millions","> 2.5 million"], ["Militaires dans l’armée de l’Inde britannique","Personnel in the British Indian Army"], ["L’armée des Indes atteint cet ordre de grandeur pendant le conflit. C’est un effectif de mobilisation, pas un nombre de victimes ni l’effectif d’une bataille.","The British Indian Army grew to this size during the conflict. This is a mobilisation figure, not a death toll or the size of one battle."], ["india"]],
  [["≈ 6 millions","≈ 6 million"], ["Juifs assassinés lors de la Shoah","Jews murdered in the Holocaust"], ["Estimation de l’USHMM pour ce génocide. Ce chiffre ne s’ajoute pas au bilan mondial de la guerre.","The USHMM estimate for this genocide. Do not add it to the worldwide war death toll."], ["holocaust"]],
];

const milestones: [Pair, Pair, Pair, string[]][] = [
  [["1937","1937"], ["La guerre s’étend entre le Japon et la Chine","War expands between Japan and China"], ["Le conflit sino-japonais prend une dimension nationale : le repère européen de 1939 ne suffit pas à dater le début de la guerre en Asie.","The Sino-Japanese conflict becomes a full-scale war: a European starting date of 1939 does not tell the whole story in Asia."], ["asia"]],
  [["1939","1939"], ["La guerre commence en Europe","War begins in Europe"], ["L’Allemagne nazie envahit la Pologne. Le Royaume-Uni et la France déclarent la guerre à l’Allemagne. L’URSS entre ensuite en Pologne orientale après le pacte germano-soviétique.","Nazi Germany invades Poland. The United Kingdom and France declare war on Germany. After the German-Soviet pact, the Soviet Union enters eastern Poland."], ["timeline","soviet"]],
  [["1940","1940"], ["La France se divise ; l’Axe se formalise","France is divided; the Axis formalises its alliance"], ["L’armistice ouvre la voie au régime de Vichy, qui collabore avec l’occupant. La France libre poursuit la lutte. L’Allemagne, l’Italie et le Japon signent le pacte tripartite.","The armistice opens the way for the Vichy government, which collaborates with Germany. Free France continues fighting. Germany, Italy and Japan sign the Tripartite Pact."], ["france","axis"]],
  [["1941","1941"], ["Les théâtres de guerre se rejoignent","The theatres of war converge"], ["L’Allemagne envahit l’URSS, qui rejoint la coalition alliée. Les États-Unis entrent en guerre contre le Japon et l’Allemagne.","Germany invades the Soviet Union, which joins the Allied coalition. The United States enters the war against Japan and Germany."], ["timeline","soviet","asia"]],
  [["1942","1942"], ["Les Alliés formalisent leur engagement","The Allies formalise their commitment"], ["Vingt-six signataires fixent un objectif commun et s’engagent à ne pas conclure de paix séparée. Leur déclaration annonce la coopération internationale sans encore créer l’ONU.","Twenty-six initial signatories agree on a common goal and pledge not to make a separate peace. The declaration anticipates post-war cooperation but does not yet create the UN."], ["allies","charter"]],
  [["1943","1943"], ["L’Italie signe un armistice","Italy signs an armistice"], ["Le gouvernement italien conclut un armistice avec les Alliés ; l’Allemagne occupe une partie du territoire et soutient un régime fasciste dans le nord.","The Italian government reaches an armistice with the Allies. Germany occupies part of Italy and backs a fascist regime in the north."], ["axis"]],
  [["1944","1944"], ["Les occupations reculent en Europe","Occupation recedes across Europe"], ["La libération progresse en Europe occidentale et l’URSS avance à l’est. La Roumanie change de camp ; la Finlande conclut un armistice avec l’URSS.","Liberation advances in Western Europe while the Soviet Union advances from the east. Romania changes sides. Finland concludes an armistice with the Soviet Union."], ["timeline","axis"]],
  [["Mai 1945","May 1945"], ["La guerre se termine en Europe","The war ends in Europe"], ["La capitulation allemande met fin au conflit européen. La guerre se poursuit encore en Asie et dans le Pacifique.","Germany’s surrender ends the European conflict. The war continues in Asia and the Pacific."], ["germany","japan"]],
  [["Septembre 1945","September 1945"], ["Le Japon capitule officiellement","Japan formally surrenders"], ["L’acte de capitulation du 2 septembre clôt officiellement la guerre. La Charte de l’ONU, déjà signée à San Francisco, entre en vigueur en octobre.","The surrender instrument signed on 2 September formally ends the war. The UN Charter, already signed in San Francisco, enters into force in October."], ["japan","un","charter"]],
];

type Actor = [Pair, string, Pair, string[]];
const camps: [Pair, Actor[]][] = [
  [["Alliés · une coalition qui s’élargit","Allies · a widening coalition"], [
    [["Royaume-Uni","United Kingdom"],"🇬🇧",["En guerre contre l’Allemagne dès 1939, il accueille des gouvernements en exil et reste au cœur de la coordination alliée.","At war with Germany from 1939, it hosted governments in exile and remained central to Allied coordination."],["timeline","france","allies"]],
    [["Pologne","Poland"],"🇵🇱",["Envahie en 1939, elle reste engagée côté allié par son gouvernement en exil et figure parmi les signataires de 1942.","Invaded in 1939, it remained on the Allied side through its government in exile and was among the initial signatories in 1942."],["timeline","allies"]],
    [["France libre et Résistance","Free France and the Resistance"],"🇫🇷",["La France libre poursuit la guerre depuis l’étranger ; la Résistance agit en France occupée. Des territoires de l’empire contribuent à cet effort.","Free France continued the war from abroad; the Resistance operated inside occupied France. Territories of the French empire contributed to the war effort."],["france","resistance"]],
    [["Union soviétique","Soviet Union"],"",["Après le pacte de non-agression de 1939 avec Berlin, l’URSS rejoint les Alliés en 1941, une fois envahie par l’Allemagne.","After its 1939 non-aggression pact with Berlin, the Soviet Union joined the Allies when Germany invaded it in 1941."],["soviet","allies"]],
    [["États-Unis","United States"],"🇺🇸",["Ils passent du soutien matériel à l’engagement direct en 1941, en Europe comme dans le Pacifique.","They moved from material support to active participation in 1941, both in Europe and the Pacific."],["asia","soviet","allies"]],
    [["Chine (République de Chine, à l’époque)","China (then the Republic of China)"],"",["Elle combat le Japon depuis 1937 à grande échelle, signe la déclaration de 1942 et fait partie des fondateurs de l’ONU.","It fought Japan on a large scale from 1937, signed the 1942 declaration and was a founding member of the UN."],["asia","allies","un"]],
    [["Canada","Canada"],"🇨🇦",["Il entre en guerre en 1939, mobilise plus d’un million de personnes en uniforme et contribue notamment à l’effort allié dans l’Atlantique et en Europe.","It entered the war in 1939, mobilised more than one million people in uniform and contributed to Allied efforts in the Atlantic and Europe."],["canada"]],
    [["Inde britannique","British India"],"",["L’armée des Indes fournit des effectifs à l’effort allié, dans le contexte de la domination coloniale britannique.","The Indian Army supplied personnel to the Allied war effort under British colonial rule."],["india","allies"]],
    [["Brésil","Brazil"],"🇧🇷",["Il entre en guerre en 1942 et envoie un corps expéditionnaire qui combat en Italie aux côtés des Alliés à partir de 1944.","Brazil entered the war in 1942 and sent an expeditionary force that fought alongside the Allies in Italy from 1944."],["brazil"]],
  ]],
  [["Axe · membres du pacte tripartite","Axis · parties to the Tripartite Pact"], [
    [["Allemagne nazie","Nazi Germany"],"🇩🇪",["Le régime nazi mène une guerre de conquête en Europe. Il est responsable, avec des alliés et des collaborateurs, de la Shoah.","The Nazi regime waged a war of conquest in Europe. With allies and collaborators, it perpetrated the Holocaust."],["axis","war","holocaust"]],
    [["Japon impérial","Imperial Japan"],"🇯🇵",["Il poursuit un projet impérial en Asie et dans le Pacifique, en guerre contre la Chine puis les États-Unis et d’autres Alliés.","It pursued imperial expansion in Asia and the Pacific, fighting China and later the United States and other Allies."],["axis","asia","japan"]],
    [["Italie fasciste","Fascist Italy"],"🇮🇹",["Membre fondateur de l’Axe jusqu’à l’armistice de 1943. Un régime fasciste soutenu par l’Allemagne subsiste ensuite dans le nord.","A founding member of the Axis until Italy’s 1943 armistice. A German-backed fascist regime remained in the north."],["axis"]],
    [["Hongrie","Hungary"],"🇭🇺",["Elle rejoint le pacte en 1940 ; sa trajectoire est liée à la révision des frontières et aux relations avec Berlin.","It joined the pact in 1940, an alignment tied to territorial revisions and its relationship with Berlin."],["axis"]],
    [["Roumanie","Romania"],"🇷🇴",["Elle rejoint le pacte en 1940 puis rompt avec l’Axe et rejoint le camp allié en 1944.","It joined the pact in 1940, then broke with the Axis and joined the Allied side in 1944."],["axis"]],
    [["Bulgarie","Bulgaria"],"🇧🇬",["Elle rejoint le pacte en 1941. Le changement de gouvernement en 1944 s’accompagne d’une rupture avec l’Allemagne.","It joined the pact in 1941. A change of government in 1944 brought a break with Germany."],["axis"]],
    [["État slovaque","Slovak State"],"",["Il rejoint le pacte en 1940. Il ne faut pas le confondre avec la Slovaquie actuelle.","It joined the pact in 1940 and should not be confused with present-day Slovakia."],["axis"]],
    [["État indépendant de Croatie","Independent State of Croatia"],"",["Ce régime créé pendant la guerre rejoint le pacte en 1941. Il ne correspond pas à la Croatie actuelle.","This wartime regime joined the pact in 1941. It is not equivalent to present-day Croatia."],["axis"]],
  ]],
  [["Statuts distincts · pas un troisième camp","Distinct roles · not a third camp"], [
    [["Régime de Vichy","Vichy regime"],"🇫🇷",["Le gouvernement installé après la défaite collabore avec l’Allemagne nazie. Il ne représente ni la France libre ni la Résistance.","The government formed after the defeat collaborated with Nazi Germany. It represented neither Free France nor the Resistance."],["france","resistance"]],
    [["Finlande","Finland"],"🇫🇮",["Elle combat l’URSS aux côtés de l’Allemagne sans signer le pacte tripartite, puis conclut un armistice avec l’URSS en 1944.","It fought the Soviet Union alongside Germany without signing the Tripartite Pact, then reached an armistice with the Soviet Union in 1944."],["axis"]],
  ]],
];

const analysis: [Pair, Pair[], string[]][] = [
  [["1937 ou 1939 : pourquoi les deux dates comptent","1937 or 1939: why both dates matter"], [
    ["1939 répond à la question « quand la guerre européenne commence-t-elle ? ». Pour la Chine, 1937 marque déjà une guerre de grande ampleur contre le Japon. Les deux dates décrivent des théâtres différents.","1939 answers the question “When did the war in Europe begin?” For China, 1937 already marks the start of full-scale war with Japan. The dates describe different theatres."],
    ["En 1941, l’URSS puis les États-Unis combattent l’Axe. Les fronts restent géographiquement distincts, mais les États coordonnent leurs ressources et leurs décisions. En 1942, les engagements contre une paix séparée donnent une forme écrite à cette interdépendance.","In 1941, the Soviet Union and then the United States went to war with the Axis. The fronts remained geographically distinct, but countries coordinated resources and decisions. The 1942 pledge against a separate peace put that interdependence in writing."],
  ],["asia","timeline","soviet","allies"]],
  [["Les drapeaux ne racontent pas toute l’histoire","Flags do not tell the whole story"], [
    ["Les cartes couvrent les principaux acteurs et quelques statuts révélateurs. Les drapeaux sont des repères géographiques actuels ; aucun drapeau contemporain n’est affiché pour l’URSS, la République de Chine de l’époque ni les régimes sans équivalent direct.","The cards cover major actors and particularly revealing cases. Flags are present-day geographic identifiers. No modern flag is shown for the Soviet Union, wartime Republic of China or regimes with no direct present-day equivalent."],
    ["L’URSS rejoint la coalition alliée après avoir été envahie en 1941. La France libre et Vichy agissent en sens opposés. Et une guerre mondiale ne signifie pas que tous les peuples mobilisés ont choisi d’y entrer : l’Inde britannique en est un exemple.","The Soviet Union joined the Allied coalition after Germany invaded it in 1941. Free France and Vichy took opposing paths. Nor did a global war mean that all peoples mobilised chose to enter it, as British India shows."],
  ],["soviet","france","resistance","india","axis"]],
  [["Le rôle du financement avant l’entrée en guerre","How financing mattered before US entry into the war"], [
    ["Avant décembre 1941, la question américaine n’est pas seulement de savoir s’il faut combattre : il faut aussi décider comment aider le Royaume-Uni à payer les approvisionnements dont il a besoin. Le prêt-bail, adopté en mars 1941, desserre cet obstacle financier sans faire entrer immédiatement les États-Unis dans la guerre.","Before December 1941, the US faced two questions: whether to fight and how to help Britain pay for the supplies it needed. Lend-Lease, enacted in March 1941, eased that financial constraint without immediately bringing the United States into the war."],
    ["C’est une distinction utile pour lire les camps : l’aide décrit un flux de ressources, l’entrée en guerre une décision politique et militaire. Le même pays peut faire l’un longtemps avant l’autre.","This distinction helps explain how sides formed: aid is a flow of resources; entering the war is a political and military decision. The same country can do one well before the other."],
  ],["lend"]],
  [["Le bilan humain : ce que le total ne dit pas","What the death toll does not tell us"], [
    ["L’USHMM publie une estimation d’environ 55 millions de morts pour l’ensemble de la guerre. Les périmètres et les documents disponibles diffèrent suivant les sources. Il ne faut pas confondre les morts au combat, les conséquences indirectes et les victimes de persécutions.","The US Holocaust Memorial Museum cites an estimated 55 million deaths worldwide. The underlying records and definitions vary across sources. Battlefield deaths, indirect effects and victims of persecution are not interchangeable."],
    ["La Shoah désigne le génocide de six millions de Juifs d’Europe perpétré par le régime nazi et ses alliés et collaborateurs. Ce chiffre documente un crime spécifique ; on ne l’ajoute pas au total mondial comme s’il comptait un ensemble distinct de victimes. Le régime nazi a également persécuté et tué des millions d’autres personnes.","The Holocaust was the genocide of six million European Jews carried out by the Nazi regime and its allies and collaborators. The figure documents a specific crime; it should not be added to the worldwide total as though it counted a separate set of victims. The Nazi regime also persecuted and murdered millions of other people."],
  ],["war","holocaust"]],
  [["La paix ne se signe pas le même jour partout","The war did not end everywhere on the same day"], [
    ["La capitulation allemande en mai arrête la guerre en Europe ; l’acte japonais de septembre fixe le repère de clôture mondiale. Une capitulation ne dit pas à elle seule comment reconstruire, organiser les occupations ou définir des règles internationales.","Germany’s surrender in May ended the war in Europe; the Japanese instrument in September marks its formal worldwide end. A surrender does not by itself determine how to rebuild, organise occupations or define international rules."],
    ["Les signataires de 1942 et les 51 membres fondateurs de l’ONU de 1945 ne désignent pas la même chose. L’un est un engagement de guerre ; l’autre, une organisation instituée par une charte.","The 1942 signatories and the 51 UN founding members in 1945 are not the same group. One signed a wartime pledge; the other founded an organisation through a charter."],
    ["Le système ne supprime pas le désaccord entre États : il change l’endroit où celui-ci peut bloquer une décision. La Société des Nations posait l’unanimité comme règle générale. À l’ONU, l’Assemblée vote à la majorité selon la question ; au Conseil de sécurité, les cinq permanents conservent la possibilité de bloquer des décisions de fond.","The new system did not remove disagreements between states; it changed where a disagreement could block a decision. The League generally required unanimity. In the UN, the Assembly votes by a majority that varies with the question, while the five permanent members of the Security Council can block substantive decisions."],
  ],["germany","japan","allies","charter","un","covenant","transition"]],
];

const rows: [Pair, Pair, Pair, string[]][] = [
  [["Durée conventionnelle","Conventional duration"],["Environ quatre ans, de 1914 à l’armistice de 1918.","About four years, from 1914 to the armistice in 1918."],["Environ six ans, de septembre 1939 à septembre 1945 ; la guerre sino-japonaise s’étend dès 1937.","About six years, from September 1939 to September 1945; full-scale war in China began in 1937."],["wwi","timeline","asia","japan"]],
  [["Entrée en guerre des États-Unis","US entry into the war"],["1917, après une première phase de neutralité.","1917, after an initial period of neutrality."],["1941, après une période de soutien matériel.","1941, after a period of material support."],["wwi","lend"]],
  [["Institution créée après-guerre","Post-war institution"],["Société des Nations, liée au traité de Versailles de 1919.","League of Nations, established through the 1919 Treaty of Versailles."],["Organisation des Nations unies, dont la Charte entre en vigueur en 1945.","United Nations, whose Charter entered into force in 1945."],["league","charter"]],
  [["Qui peut bloquer une décision ?","Who can block a decision?"],["La Société des Nations applique en principe l’unanimité des membres représentés à l’Assemblée ou au Conseil, sauf exceptions.","The League generally required unanimity of members represented in its Assembly or Council, subject to exceptions."],["L’ONU n’exige pas l’unanimité générale. Au Conseil de sécurité, un vote négatif d’un membre permanent peut bloquer une décision de fond.","The UN does not require general unanimity. In the Security Council, a negative vote by a permanent member can block a substantive decision."],["covenant","charter","transition"]],
];
const reading: [Pair, Pair, Pair, Pair, string[]][] = [
  [
    [
      "Choisir la bonne date",
      "Choose the right date"
    ],
    [
      "1937, 1939 et 1941 répondent à trois questions",
      "1937, 1939 and 1941 answer three questions"
    ],
    [
      "1937 marque le passage à une guerre de grande ampleur entre la Chine et le Japon. 1939 marque le début de la guerre en Europe. En 1941, l’Allemagne envahit l’URSS et les États-Unis entrent en guerre : les deux théâtres s’inscrivent désormais dans un même conflit mondial.",
      "1937 marks the start of full-scale war between China and Japan. 1939 marks the start of war in Europe. In 1941, Germany invaded the Soviet Union and the United States entered the war, tying both theatres into a global conflict."
    ],
    [
      "Pour lire une date de début, demandez-vous : début où, pour qui, et à quelle échelle ?",
      "Before using a start date, ask: where, for whom and on what scale?"
    ],
    [
      "asia",
      "timeline",
      "soviet"
    ]
  ],
  [
    [
      "Distinguer soutien et entrée en guerre",
      "Separate support from entry into war"
    ],
    [
      "Les États-Unis aident leurs futurs alliés avant de combattre",
      "The US supported its future allies before entering the war"
    ],
    [
      "Le Royaume-Uni manque de devises pour payer ses achats. Le prêt-bail américain permet de poursuivre l’approvisionnement sans exiger un paiement immédiat. Le programme débute en mars 1941, avant l’entrée en guerre américaine en décembre.",
      "Britain was running short of foreign currency to pay for imports. Lend-Lease kept supplies moving without requiring immediate payment. The US programme began in March 1941, before the country entered the war in December."
    ],
    [
      "Une coalition se construit aussi avec du financement et des livraisons, avant même une alliance militaire formelle.",
      "Financing and supplies can help build a coalition before a formal military alliance exists."
    ],
    [
      "lend",
      "allies"
    ]
  ],
  [
    [
      "Voir au-delà des drapeaux",
      "Look beyond the flags"
    ],
    [
      "L’Inde britannique mobilise sans être un État indépendant",
      "British India mobilised without being an independent state"
    ],
    [
      "L’armée de l’Inde britannique atteint plus de 2,5 millions d’hommes. Le chiffre révèle le poids de l’empire dans l’effort allié, mais il ne signifie pas que l’Inde décide d’entrer en guerre en tant qu’État souverain.",
      "The British Indian Army grew to more than 2.5 million men. That figure reveals how much the Allied effort drew on empire; it does not mean that India decided to enter the war as a sovereign state."
    ],
    [
      "Sur une carte historique, distinguez le lieu de recrutement, l’autorité politique et le camp militaire.",
      "On a historical map, distinguish where people were recruited, who held political authority and which side they served."
    ],
    [
      "india",
      "allies"
    ]
  ],
  [
    [
      "Lire le bilan humain",
      "Read the human toll"
    ],
    [
      "Environ 55 millions : un ordre de grandeur, pas un registre",
      "About 55 million: an estimate, not a complete register"
    ],
    [
      "Le musée de l’Holocauste des États-Unis donne environ 55 millions de morts pour l’ensemble de la guerre. Les victimes de la Shoah relèvent d’un génocide spécifique ; elles ne forment pas un groupe à ajouter au bilan mondial.",
      "The US Holocaust Memorial Museum estimates about 55 million deaths for the war as a whole. Holocaust victims were the victims of a specific genocide, not a separate group to add to the global toll."
    ],
    [
      "Avant de comparer deux bilans, vérifiez les dates et si les chiffres couvrent les civils, les militaires ou les décès indirects.",
      "Before comparing totals, check the dates and whether they cover civilians, military personnel or indirect deaths."
    ],
    [
      "war",
      "holocaust"
    ]
  ],
  [
    [
      "Comprendre l’après-guerre",
      "Understand the postwar order"
    ],
    [
      "1942 : s’engager à tenir ensemble. 1945 : instituer des règles.",
      "1942: pledge to stay together. 1945: establish rules."
    ],
    [
      "En 1942, les premiers signataires s’engagent notamment à ne pas faire de paix séparée. En 1945, la Charte institue une organisation permanente. Elle donne au Conseil de sécurité la responsabilité principale du maintien de la paix et un statut particulier à cinq membres permanents.",
      "In 1942, the initial signatories pledged, among other things, not to make a separate peace. In 1945, the Charter created a standing organisation. It gave the Security Council primary responsibility for maintaining peace and a special status to five permanent members."
    ],
    [
      "26 signataires puis 51 fondateurs : les deux nombres ne comptent pas les membres d’une même institution qui s’agrandit.",
      "26 signatories, then 51 founders: these are not headcounts for one institution as it grew."
    ],
    [
      "allies",
      "charter",
      "un",
      "transition"
    ]
  ]
];

const questions: [Pair, Pair, string[]][] = [
  [["Quand commence et quand finit la Seconde Guerre mondiale ?","When did World War II start and end?"],["On la date généralement du 1er septembre 1939, début de la guerre en Europe, au 2 septembre 1945, signature de la capitulation japonaise. La guerre sino-japonaise à grande échelle commence dès 1937.","It is usually dated from 1 September 1939, when the war in Europe began, to Japan’s formal surrender on 2 September 1945. Full-scale war between China and Japan began in 1937."],["timeline","asia","japan"]],
  [["Quels sont les principaux pays de l’Axe et des Alliés ?","Who were the main Axis and Allied powers?"],["L’Allemagne nazie, l’Italie fasciste et le Japon impérial fondent l’Axe. Le Royaume-Uni, l’URSS à partir de 1941, les États-Unis, la Chine et la France combattante figurent parmi les acteurs majeurs côté allié.","Nazi Germany, Fascist Italy and Imperial Japan founded the Axis. The United Kingdom, the Soviet Union from 1941, the United States, China and the Free French were major Allied actors."],["axis","allies","france","resistance"]],
  [["Combien de personnes sont mortes pendant la Seconde Guerre mondiale ?","How many people died in World War II?"],["L’USHMM donne un ordre de grandeur d’environ 55 millions de morts dans le monde. C’est une estimation pour l’ensemble du conflit, pas un chiffre exact ni le bilan d’un seul théâtre.","The US Holocaust Memorial Museum estimates around 55 million deaths worldwide. This is an estimate for the whole conflict, not an exact figure or the toll of one theatre."],["war"]],
  [["Pourquoi le 8 mai ne marque-t-il pas la fin de la guerre dans le monde ?","Why was VE Day not the worldwide end of the war?"],["Le 8 mai est le repère commémoré en France pour la fin de la guerre en Europe. Le Japon accepte la capitulation en août puis la signe officiellement le 2 septembre 1945.","Victory in Europe Day commemorates the end of the war against Germany. Japan accepted surrender in August and formally signed on 2 September 1945."],["germany","japan"]],
];

function version(i: 0|1): Dossier["fr"] {
  return {
    slug: ["seconde-guerre-mondiale","world-war-ii"][i],
    title: ["Seconde Guerre mondiale : dates, camps et bilan","World War II: timeline, alliances and human cost"][i],
    kicker: ["Histoire · 1939–1945","History · 1939–1945"][i],
    description: ["Comprendre la Seconde Guerre mondiale : chronologie de 1937 à 1945, rôles des Alliés et de l’Axe, bilan humain et comparaison avec 1914–1918.","Understand World War II from 1937 to 1945: how it became global, who fought for the Allies and Axis, its human cost, and how it differed from World War I."][i],
    summary: [
      "En Europe, la guerre commence en 1939. En Asie, le Japon et la Chine se battent déjà à grande échelle depuis 1937. En 1941, l’invasion de l’URSS par l’Allemagne et l’entrée en guerre des États-Unis relient ces conflits. Pour comprendre pourquoi la guerre est mondiale, il faut suivre les pays et les empires qui s’y engagent, pas seulement les dates européennes.",
      "In Europe, the war began in 1939. In Asia, Japan and China had already been at war on a large scale since 1937. Germany’s invasion of the Soviet Union and the United States’ entry in 1941 connected these conflicts. Understanding why the war was global means following the countries and empires drawn into it, rather than looking only at the European timeline."
    ][i],
    stats: key.map(([value,label,detail,refs])=>({value:value[i],label:label[i],detail:detail[i],refs})),
    timeline: milestones.map(([date,title,text,refs])=>({date:date[i],title:title[i],text:text[i],refs})),
    groups: camps.map(([title,actors])=>({title:title[i],actors:actors.map(([name,flag,role,refs])=>({name:name[i],flag:flag||undefined,role:role[i],refs}))})),
    sections: analysis.map(([title,paragraphs,refs])=>({title:title[i],paragraphs:paragraphs.map(p=>p[i]),refs})),
    reading: reading.map(([note,title,explanation,check,refs])=>({note:note[i],title:title[i],explanation:explanation[i],check:check[i],refs})),
    comparison:{
      title:["1914–1918 et 1939–1945 : que compare-t-on ?","World War I and World War II: what can we compare?"][i],
      intro:["Les deux guerres dépassent l’Europe. Pour les comparer, regardez à quel moment les États-Unis entrent dans le conflit, puis comment les vainqueurs tentent d’organiser la paix.","Both wars extended beyond Europe. Compare when the United States entered each war, then how the victors tried to organise peace."][i],
      columns: i===0 ? ["Repère","Première Guerre mondiale","Seconde Guerre mondiale"] : ["Measure","World War I","World War II"],
      rows:rows.map(([label,a,b,refs])=>({label:label[i],a:a[i],b:b[i],refs})),
      note:["On compare des repères historiques, pas des taux de mortalité. Les débuts locaux, les armistices et les traités ne correspondent pas toujours aux mêmes bornes.","This compares historical milestones, not mortality rates. Local starts, armistices and treaties do not always use the same boundaries."][i],
    },
    faq:questions.map(([question,answer,refs])=>({question:question[i],answer:answer[i],refs})),
    sources:catalog.map(([id,label,url,fr,en])=>({id,label,url,detail:i===0?fr:en})),
  };
}

export const wwii: Dossier = { fr: version(0), en: version(1) };
