import type { FootprintSourceRow } from '../../types/footprint-source.ts'

export const footprintSources: FootprintSourceRow[] = [
  {
    id: '9b28c822-dd23-484f-a66d-0101fc5cf361',
    ruleName: 'transport . voiture',
    title: 'Voiture',
    titleEn: 'Car',
    display: 'always',
    average: 1292,
    impact: {
      title: "L'impact de la voiture sur le climat",
      titleEn: 'The climate impact of cars',
      text: "Les émissions de la voiture viennent de deux sources :\n\n- ⛽ L'**énergie** utilisée à chaque kilomètre, qui dépend du poids du véhicule et du type de moteur\n- 🏭 La **construction du véhicule**, amortie sur sa durée de vie\n\nL'empreinte de construction d'une petite voiture électrique est **très vite compensée à l'usage**, comparé à une voiture thermique.",
      textEn:
        "Car emissions come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime\n\nThe construction footprint of a small electric car is **quickly offset through use**, compared with a petrol or diesel car.",
      equivalence: {
        reference: {
          impactCo2Slug: 'voiturethermique',
          quantity: 1000,
          label: '1 000 km',
          labelEn: '1,000 km',
          subLabel: 'en voiture thermique, seul',
          subLabelEn: 'in a petrol or diesel car, alone',
        },
        equivalents: [
          {
            impactCo2Slug: 'voitureelectrique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture électrique, seul',
            subLabelEn: 'in an electric car, alone',
          },
          {
            impactCo2Slug: 'tgv-paris-marseille',
            unit: { one: 'aller-retour', other: 'allers-retours' },
            unitEn: { one: 'return trip', other: 'return trips' },
            subLabel: 'Paris–Marseille en TGV',
            subLabelEn: 'Paris–Marseille by high-speed train',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'b6aec6ad-1f3b-41c0-8426-2a97b4b6033f',
    ruleName: 'transport . avion',
    title: 'Avion',
    titleEn: 'Plane',
    display: 'always',
    average: 933,
    impact: {
      title: "L'impact de l'avion sur le climat",
      titleEn: 'The climate impact of flying',
      text: "Les émissions de l'avion viennent de deux sources :\n\n- ⛽ Le **kérosène** brûlé à chaque kilomètre, et lors des phases de décollage et d'atterrissage\n- 🏭 La **fabrication de l'avion**, répartie sur sa durée de vie\n\nLe prix des billets, souvent bien plus abordable que le train, **ne tient pas compte de ce coût écologique**.",
      textEn:
        'Flying emissions come from two sources:\n\n- ⛽ The **kerosene** burnt for every kilometre, and during take-off and landing\n- 🏭 **Manufacturing the plane**, spread over its lifetime\n\nTicket prices, often much cheaper than the train, **do not account for this environmental cost**.',
      equivalence: {
        reference: {
          impactCo2Slug: 'avion-pny',
          quantity: 1,
          label: '1 aller-retour',
          labelEn: '1 return trip',
          subLabel: 'Paris–New York en avion',
          subLabelEn: 'Paris–New York by plane',
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture thermique, seul',
            subLabelEn: 'in a petrol or diesel car, alone',
          },
          {
            impactCo2Slug: 'tgv-paris-berlin',
            unit: { one: 'aller-retour', other: 'allers-retours' },
            unitEn: { one: 'return trip', other: 'return trips' },
            subLabel: 'Paris–Berlin en TGV',
            subLabelEn: 'Paris–Berlin by high-speed train',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'acd6a7bb-135b-4b7e-abf1-b165c45e0901',
    ruleName: 'transport . deux roues',
    title: 'Deux-roues motorisé',
    titleEn: 'Motorised two-wheeler',
    display: 'positive',
    average: 36,
    impact: {
      title: "L'impact des deux-roues sur le climat",
      titleEn: 'The climate impact of motorised two-wheelers',
      text: "Les émissions d'un deux-roues viennent de deux sources :\n\n- ⛽ L'**énergie** utilisée à chaque kilomètre, qui dépend du poids du véhicule et du type de moteur\n- 🏭 La **construction du véhicule**, amortie sur sa durée de vie",
      textEn:
        "Emissions from a motorised two-wheeler come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime",
      equivalence: {
        reference: {
          impactCo2Slug: 'scooter',
          quantity: 1000,
          label: '1 000 km',
          labelEn: '1,000 km',
          subLabel: 'en scooter thermique',
          subLabelEn: 'on a petrol scooter',
        },
        equivalents: [
          {
            impactCo2Slug: 'veloelectrique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en vélo électrique',
            subLabelEn: 'on an electric bike',
          },
          {
            impactCo2Slug: 'metro',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en métro',
            subLabelEn: 'by metro',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '45d92642-d827-4f67-b32e-13cedfafcb5d',
    ruleName: 'page de fin . transport . autres déplacements',
    title: 'Transports en commun et vélo',
    titleEn: 'Public transport and cycling',
    display: 'positive',
    average: 125,
    impact: {
      title: "L'impact sur le climat",
      titleEn: 'The climate impact',
      text: "L'empreinte carbone des transports en commun et du vélo est nettement moins élevée que celle des autres modes de déplacement. En France :\n\n- 🚆 les trains roulent surtout à **l'électricité**, produite principalement par des centrales nucléaires et des énergies renouvelables\n- 🚌 de nombreux bus roulent au **biogaz**, un combustible issu de la méthanisation des biodéchets",
      textEn:
        'Public transport and cycling have a much lower carbon footprint than other ways of getting around. In France:\n\n- 🚆 trains mostly run on **electricity**, mainly produced by nuclear power plants and renewable energy\n- 🚌 many buses run on **biogas**, a fuel made by the anaerobic digestion of biowaste',
      equivalence: {
        reference: {
          impactCo2Slug: 'tgv',
          quantity: 1000,
          label: '1 000 km',
          labelEn: '1,000 km',
          subLabel: 'en TGV',
          subLabelEn: 'by high-speed train',
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture thermique, seul',
            subLabelEn: 'in a petrol or diesel car, alone',
          },
          {
            impactCo2Slug: 'cafe',
            unit: { one: 'café', other: 'cafés' },
            unitEn: { one: 'coffee', other: 'coffees' },
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '05129c17-94b2-439e-8daa-e78f5cb16297',
    ruleName: 'page de fin . logement . vacances',
    title: 'Hébergement en vacances',
    titleEn: 'Holiday accommodation',
    display: 'positive',
    average: 65,
    impact: {
      title: "L'impact de vos vacances sur le climat",
      titleEn: 'The climate impact of your holidays',
      text: "Comme tous les logements, les hébergements construits pour accueillir les touristes consomment de l'énergie pour **le chauffage, la climatisation et l'eau chaude**.",
      textEn:
        'Like all housing, accommodation built for tourists uses energy for **heating, air conditioning and hot water**.',
      equivalence: {
        reference: {
          impactCo2Slug: 'hotel',
          quantity: 7,
          label: '1 semaine',
          labelEn: '1 week',
          subLabel: "à l'hôtel",
          subLabelEn: 'in a hotel',
        },
        equivalents: [
          {
            impactCo2Slug: 'camping',
            unit: { one: 'nuit', other: 'nuits' },
            unitEn: { one: 'night', other: 'nights' },
            subLabel: 'au camping',
            subLabelEn: 'camping',
          },
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'meal', other: 'meals' },
            subLabel: 'avec du bœuf',
            subLabelEn: 'with beef',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '321b0c53-0b70-4063-86b7-cd033e90b593',
    ruleName: 'page de fin . alimentation . part viande',
    title: 'Viande',
    titleEn: 'Meat',
    display: 'always',
    average: 655,
    impact: {
      title: "L'impact de la viande sur le climat",
      titleEn: 'The climate impact of meat',
      text: "L'empreinte carbone de la viande vient :\n\n- 🌾 de l'énergie nécessaire pour produire **l'alimentation des élevages**\n- 🐄 du **méthane** (gaz à effet de serre très puissant) émis par la rumination des bovins et des ovins\n\nL'empreinte carbone d'une portion de viande **varie de 1 à 5** selon le type de viande consommée !",
      textEn:
        'The carbon footprint of meat comes from:\n\n- 🌾 the energy needed to produce **livestock feed**\n- 🐄 **methane** (a very powerful greenhouse gas) released by cattle and sheep as they ruminate\n\nThe carbon footprint of a portion of meat **varies from 1 to 5** depending on the type of meat!',
      equivalence: {
        reference: {
          impactCo2Slug: 'repasavecduboeuf',
          quantity: 1,
          label: '1 repas',
          labelEn: '1 meal',
          subLabel: 'avec du bœuf',
          subLabelEn: 'with beef',
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecdupoulet',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'meal', other: 'meals' },
            subLabel: 'avec du poulet',
            subLabelEn: 'with chicken',
          },
          {
            impactCo2Slug: 'repasvegetarien',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'vegetarian meal', other: 'vegetarian meals' },
            subLabel: 'végétariens',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '82b7f39d-8252-40af-85ae-1cd2eb60805b',
    ruleName: 'page de fin . alimentation . part poisson',
    title: 'Poisson',
    titleEn: 'Fish',
    display: 'positive',
    average: 109,
    impact: {
      title: "L'impact du poisson sur le climat",
      titleEn: 'The climate impact of fish',
      text: "L'empreinte carbone du poisson vient :\n\n- 🌾 de l'énergie nécessaire pour produire **l'alimentation des poissons d'élevage**\n- 🚢 du **carburant** utilisé par les bateaux de pêche\n\nNotre calculateur utilise une moyenne pour les poissons blancs et pour les poissons gras.",
      textEn:
        'The carbon footprint of fish comes from:\n\n- 🌾 the energy needed to produce **feed for farmed fish**\n- 🚢 the **fuel** used by fishing boats\n\nOur calculator uses an average for white fish and for oily fish.',
      equivalence: {
        reference: {
          impactCo2Slug: 'saumon',
          quantity: 1,
          label: '1 kg de saumon',
          labelEn: '1 kg of salmon',
          subLabel: "ou de truite d'élevage",
          subLabelEn: 'or farmed trout',
        },
        equivalents: [
          {
            impactCo2Slug: 'sardines',
            unit: { one: 'kg', other: 'kg' },
            unitEn: { one: 'kg', other: 'kg' },
            subLabel: 'de sardines',
            subLabelEn: 'of sardines',
          },
          {
            impactCo2Slug: 'tofu',
            unit: { one: 'kg', other: 'kg' },
            unitEn: { one: 'kg', other: 'kg' },
            subLabel: 'de tofu nature',
            subLabelEn: 'of plain tofu',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '81649afc-3585-4f68-b0e0-b04b01c74b09',
    ruleName: 'alimentation . déchets',
    title: 'Déchets',
    titleEn: 'Waste',
    display: 'positive',
    average: 165,
    impact: {
      title: "L'impact des déchets sur le climat",
      titleEn: 'The climate impact of waste',
      text: 'Chaque Français jette près de **250 kg** de déchets par an dans sa poubelle grise : ils sont enfouis ou incinérés, ce qui émet du CO2. Pourtant **80 %** de ces déchets pourraient être valorisés autrement, en particulier **les biodéchets** (1/3 du total en moyenne), qui peuvent être compostés ou déposés dans un bac de collecte pour être transformés en biogaz après méthanisation.',
      textEn:
        'Each French person throws nearly **250 kg** of waste a year into their general waste bin: it is buried or incinerated, which emits CO2. Yet **80%** of this waste could be put to better use, especially **biowaste** (a third of the total on average), which can be composted or put in a collection bin to be turned into biogas through anaerobic digestion.',
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '684ed9d9-299a-4f97-8610-679d6de8c1b9',
    ruleName: 'page de fin . alimentation . aliments végétariens',
    title: 'Aliments végétariens',
    titleEn: 'Vegetarian food',
    display: 'positive',
    average: 593,
    impact: {
      title: "L'impact des aliments végétariens sur le climat",
      titleEn: 'The climate impact of vegetarian food',
      text: "Manger plusieurs fois par semaine des repas végétariens est un bon moyen pour limiter son empreinte carbone, étant donné la faible empreinte carbone des aliments végétaux en comparaison des autres : **continuez** !\n\nDans un régime végétarien, l'empreinte carbone est surtout alourdie par :\n\n- 🧀 la consommation de **produits laitiers** (fromage, beurre, crème)\n- 🚚 la consommation de **produits importés**, en raison de l'énergie dépensée pour leur transport",
      textEn:
        'Eating vegetarian meals several times a week is a good way to limit your carbon footprint, given how low the carbon footprint of plant-based foods is compared with other foods: **keep it up**!\n\nIn a vegetarian diet, the carbon footprint mostly grows with:\n\n- 🧀 eating **dairy products** (cheese, butter, cream)\n- 🚚 eating **imported products**, because of the energy spent transporting them',
      equivalence: {
        reference: {
          impactCo2Slug: 'repasvegetarien',
          quantity: 6,
          label: '6 repas',
          labelEn: '6 vegetarian meals',
          subLabel: 'végétariens',
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'meal', other: 'meals' },
            subLabel: 'avec du bœuf',
            subLabelEn: 'with beef',
          },
          {
            impactCo2Slug: 'repasvegetalien',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'vegan meal', other: 'vegan meals' },
            subLabel: 'végétaliens',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'be7372dc-ac8d-4154-b8fa-1e8a010c2ef0',
    ruleName: 'page de fin . alimentation . boisson',
    title: 'Boissons',
    titleEn: 'Drinks',
    display: 'positive',
    average: 234,
    impact: {
      title: "L'impact des boissons sur le climat",
      titleEn: 'The climate impact of drinks',
      text: 'Certaines boissons nécessitent des cultures, des transformations et parfois des transports énergivores, en particulier :\n\n- ☕ le **café**\n- 🍫 le **chocolat chaud**\n- 🥤 les **sodas**',
      textEn:
        'Some drinks require energy-intensive farming, processing and sometimes transport, especially:\n\n- ☕ **coffee**\n- 🍫 **hot chocolate**\n- 🥤 **soft drinks**',
      equivalence: {
        reference: {
          impactCo2Slug: 'cafe',
          quantity: 365,
          label: '1 café par jour',
          labelEn: '1 coffee a day',
          subLabel: 'pendant un an',
          subLabelEn: 'for a year',
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'meal', other: 'meals' },
            subLabel: 'avec du bœuf',
            subLabelEn: 'with beef',
          },
          {
            impactCo2Slug: 'voiturethermique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture thermique, seul',
            subLabelEn: 'in a petrol or diesel car, alone',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'd0e46438-51ab-4e40-8018-54987be52bdf',
    ruleName: 'logement . chauffage',
    title: 'Chauffage (hors électricité)',
    titleEn: 'Heating (excluding electricity)',
    display: 'positive',
    average: 434,
    impact: {
      title: "L'impact du chauffage sur le climat",
      titleEn: 'The climate impact of heating',
      text: "Un chauffage **au gaz ou au fioul** émet beaucoup de gaz à effet de serre, en plus d'avoir **un coût souvent plus important (et plus volatil)** que les autres modes de chauffage.",
      textEn:
        '**Gas or oil** heating emits a lot of greenhouse gases, and **often costs more (with more volatile prices)** than other types of heating.',
      equivalence: {
        reference: {
          impactCo2Slug: 'chauffagegaz',
          quantity: 1,
          label: '1 m² chauffé au gaz',
          labelEn: '1 m² heated with gas',
          subLabel: 'pendant 1 an',
          subLabelEn: 'for 1 year',
        },
        equivalents: [
          {
            impactCo2Slug: 'pompeachaleur',
            unit: { one: 'an', other: 'ans' },
            unitEn: { one: 'year', other: 'years' },
            subLabel: 'de pompe à chaleur, pour ce même m²',
            subLabelEn: 'with a heat pump, for the same m²',
          },
          {
            impactCo2Slug: 'chauffageelectrique',
            unit: { one: 'an', other: 'ans' },
            unitEn: { one: 'year', other: 'years' },
            subLabel: 'de chauffage électrique, pour ce même m²',
            subLabelEn: 'of electric heating, for the same m²',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '4e826f72-6bcf-48cc-9ade-10a3b2686e23',
    ruleName: 'logement . électricité',
    title: 'Électricité',
    titleEn: 'Electricity',
    display: 'positive',
    average: 135,
    impact: {
      title: "L'impact de l'électricité sur le climat",
      titleEn: 'The climate impact of electricity',
      text: "En France, l'électricité est produite principalement par des centrales nucléaires et des énergies renouvelables : elle **émet donc peu de gaz à effet de serre**.",
      textEn:
        'In France, electricity is mainly produced by nuclear power plants and renewable energy: it therefore **emits few greenhouse gases**.',
      equivalence: {
        reference: {
          impactCo2Slug: 'chauffageelectrique',
          quantity: 70,
          label: '1 an de chauffage électrique',
          labelEn: '1 year of electric heating',
          subLabel: 'pour un logement de 70 m²',
          subLabelEn: 'for a 70 m² home',
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: { one: 'repas', other: 'repas' },
            unitEn: { one: 'meal', other: 'meals' },
            subLabel: 'avec du bœuf',
            subLabelEn: 'with beef',
          },
          {
            impactCo2Slug: 'voiturethermique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture thermique, seul',
            subLabelEn: 'in a petrol or diesel car, alone',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'e1932db5-7c3a-492a-aac2-0abea618218f',
    ruleName: 'logement . climatisation',
    title: 'Gaz émis par la climatisation',
    titleEn: 'Air conditioning gases',
    display: 'positive',
    average: 53,
    impact: {
      title: "L'impact de la climatisation sur le climat",
      titleEn: 'The climate impact of air conditioning',
      text: "- ❄️ Les climatiseurs contiennent des **gaz fluorés** (ou fluides frigorigènes), de puissants gaz à effet de serre : c'est la **fuite de ces fluides**, probable sur la plupart des appareils au cours de leur vie, qui génère des émissions importantes.",
      textEn:
        '- ❄️ Air conditioners contain **fluorinated gases** (or refrigerants), which are powerful greenhouse gases: **these fluids leaking**, as is likely to happen with most units during their lifetime, is what causes significant emissions.',
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '747ddc6c-ec23-40eb-9fa2-e6869e7d0c81',
    ruleName: 'page de fin . logement . construction',
    title: 'Construction de votre logement',
    titleEn: 'Building your home',
    display: 'positive',
    average: 436,
    impact: {
      title: "L'impact sur le climat",
      titleEn: 'The climate impact',
      text: "- 🏭 Les émissions liées à la construction de votre logement viennent de l'énergie nécessaire à **l'extraction et à la fabrication des matériaux** utilisés, et aux travaux de construction\n- 🏠 Cette empreinte est **amortie sur la durée de vie du bâtiment** et divisée par le nombre d'occupants",
      textEn:
        "- 🏭 The emissions from building your home come from the energy needed to **extract and manufacture the materials** used, and from the construction work\n- 🏠 This footprint is **spread over the building's lifetime** and divided by the number of occupants",
      equivalence: {
        reference: {
          impactCo2Slug: 'maisonneuve',
          quantity: 1,
          label: '1 maison neuve',
          labelEn: '1 new house',
        },
        equivalents: [
          {
            impactCo2Slug: 'francais',
            unit: { one: 'an', other: 'ans' },
            unitEn: { one: 'year', other: 'years' },
            subLabel: "d'empreinte d'un Français",
            subLabelEn: "of a French person's footprint",
          },
          {
            impactCo2Slug: 'terre-voiture',
            unit: { one: 'tour', other: 'tours' },
            unitEn: {
              one: 'trip around the Earth',
              other: 'trips around the Earth',
            },
            subLabel: 'de la Terre en voiture',
            subLabelEn: 'by car',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '4b985ade-744d-4513-beca-0816523975b5',
    ruleName: 'logement . construction . rénovation',
    title: 'Travaux',
    titleEn: 'Renovation work',
    display: 'positive',
    average: 200,
    impact: {
      title: "L'impact des travaux dans votre logement sur le climat",
      titleEn: 'The climate impact of renovation work in your home',
      text: "Les travaux de rénovation mobilisent des matières premières et entraînent des dépenses d'énergie, ce qui génère des émissions de gaz à effet de serre. Mais ils sont bien souvent **nécessaires pour réduire les émissions à long terme** !",
      textEn:
        'Renovation work uses raw materials and energy, which causes greenhouse gas emissions. But it is often **necessary to reduce emissions in the long run**!',
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: 'f07ef734-57ec-4d94-aeb3-f6729cb7395c',
    ruleName: 'logement . vacances . résidence secondaire',
    title: 'Résidence secondaire',
    titleEn: 'Second home',
    display: 'positive',
    average: 92,
    impact: {
      title: "L'impact d'une résidence secondaire sur le climat",
      titleEn: 'The climate impact of a second home',
      text: "Ce poste est une estimation des émissions liées :\n\n- 🏗️ à **la construction** de la maison secondaire, amortie sur la durée de vie moyenne d'une maison\n- 🔥 au **chauffage** de cette maison, selon son occupation et la saison à laquelle vous avez déclaré l'occuper",
      textEn:
        'This item is an estimate of the emissions from:\n\n- 🏗️ **building** the second home, spread over the average lifetime of a house\n- 🔥 **heating** this home, depending on how much it is used and the season you said you use it in',
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '7677d942-144a-4096-a136-126326855060',
    ruleName: 'divers . textile',
    title: 'Achats de vêtements',
    titleEn: 'Clothing purchases',
    display: 'positive',
    average: 286,
    impact: {
      title: "L'impact des vêtements sur le climat",
      titleEn: 'The climate impact of clothing',
      text: "L'empreinte carbone des vêtements vient :\n\n- 🧵 de la **fabrication des textiles** (culture du coton, production de fibres synthétiques)\n- 🚚 de l'énergie nécessaire à leur **transport**",
      textEn:
        'The carbon footprint of clothing comes from:\n\n- 🧵 **making the textiles** (growing cotton, producing synthetic fibres)\n- 🚚 the energy needed to **transport** them',
      equivalence: {
        reference: {
          impactCo2Slug: 'jeans',
          quantity: 1,
          label: '1 jean',
          labelEn: '1 pair of jeans',
        },
        equivalents: [
          {
            impactCo2Slug: 'tshirtencoton',
            unit: { one: 'T-shirt', other: 'T-shirts' },
            unitEn: { one: 'cotton T-shirt', other: 'cotton T-shirts' },
            subLabel: 'en coton',
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: { one: 'heure', other: 'heures' },
            unitEn: { one: 'hour', other: 'hours' },
            subLabel: 'de streaming vidéo',
            subLabelEn: 'of video streaming',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '6f32ac1b-c47b-4e24-bb43-e945523f4998',
    ruleName: 'divers . numérique . appareils',
    title: "Achats d'appareils numériques",
    titleEn: 'Digital device purchases',
    display: 'positive',
    average: 89,
    impact: {
      title: "L'impact des appareils numériques sur le climat",
      titleEn: 'The climate impact of digital devices',
      text: "La fabrication d'appareils numériques est source d'émissions de CO2 importantes, en particulier à cause de **l'extraction et de la transformation des matériaux**, très énergivores.\n\nPar exemple, la fabrication d'un seul smartphone nécessite environ **70 matériaux, dont 50 métaux**, qu'il faut extraire et transformer.",
      textEn:
        'Manufacturing digital devices causes significant CO2 emissions, especially because **extracting and processing the materials** uses a lot of energy.\n\nFor example, making a single smartphone takes about **70 materials, including 50 metals**, which have to be extracted and processed.',
      equivalence: {
        reference: {
          impactCo2Slug: 'smartphone',
          quantity: 1,
          label: '1 smartphone',
          labelEn: '1 smartphone',
          subLabel: 'fabriqué',
          subLabelEn: 'manufactured',
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: { one: 'km', other: 'km' },
            unitEn: { one: 'km', other: 'km' },
            subLabel: 'en voiture thermique, seul',
            subLabelEn: 'in a petrol or diesel car, alone',
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: { one: 'heure', other: 'heures' },
            unitEn: { one: 'hour', other: 'hours' },
            subLabel: 'de streaming vidéo',
            subLabelEn: 'of video streaming',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '91b92f0c-9c9f-4f33-8f95-b66922d2428b',
    ruleName: 'page de fin . consommation . autres achats et loisirs',
    title: 'Achats et loisirs',
    titleEn: 'Shopping and leisure',
    note: 'Hors vêtements et appareils numériques',
    noteEn: 'Excluding clothes and digital devices',
    display: 'positive',
    average: 662,
    impact: {
      title: "L'impact des achats et loisirs sur le climat",
      titleEn: 'The climate impact of shopping and leisure',
      text: "Ce poste est une estimation des émissions liées :\n\n- 🛋️ aux achats occasionnels de **meubles et d'électroménager**\n- 🛒 aux **achats du quotidien** non comptabilisés par ailleurs\n- 🎬 à nos **loisirs** (internet, cinéma, pratiques sportives, etc.)",
      textEn:
        'This item is an estimate of the emissions from:\n\n- 🛋️ occasional purchases of **furniture and household appliances**\n- 🛒 **everyday purchases** not counted elsewhere\n- 🎬 our **leisure activities** (internet, cinema, sport, etc.)',
      equivalence: {
        reference: {
          impactCo2Slug: 'television',
          quantity: 1,
          label: '1 télévision',
          labelEn: '1 television',
          subLabel: 'fabriquée',
          subLabelEn: 'manufactured',
        },
        equivalents: [
          {
            impactCo2Slug: 'canapeconvertible',
            unit: { one: 'canapé', other: 'canapés' },
            unitEn: { one: 'sofa bed', other: 'sofa beds' },
            subLabel: 'convertibles',
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: { one: 'heure', other: 'heures' },
            unitEn: { one: 'hour', other: 'hours' },
            subLabel: 'de streaming vidéo',
            subLabelEn: 'of video streaming',
          },
        ],
      },
    },
    solutions: {
      title: 'Des solutions pour vous',
      titleEn: 'Solutions for you',
    },
  },
  {
    id: '62050829-a7d4-4f8c-9fed-d4e94c54bf98',
    ruleName: 'services sociétaux',
    title: 'Services sociétaux',
    titleEn: 'Societal services',
    isSameForEveryone: true,
    display: 'always',
    average: 1406,
    impact: {
      title: "L'impact des services sociétaux sur le climat",
      titleEn: 'The climate impact of societal services',
      text: "La collectivité repose sur un certain nombre de **services publics** (santé, éducation, défense, etc.) qui utilisent des bâtiments, des véhicules et de l'énergie, sources d'émissions de gaz à effet de serre.\n\nLe chiffre de 1,4 tonne correspond à ces émissions **divisées par le nombre de Français** !",
      textEn:
        'Society relies on a number of **public services** (health, education, defence, etc.) that use buildings, vehicles and energy, which emit greenhouse gases.\n\nThe figure of 1.4 tonnes is these emissions **divided by the number of French people**!',
    },
    solutions: {
      title: 'Comment agir',
      titleEn: 'How to act',
    },
  },
]
