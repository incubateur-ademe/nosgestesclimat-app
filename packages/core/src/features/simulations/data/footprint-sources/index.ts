import type { FootprintSourceRow } from '../../types/footprint-source-row.ts'

/**
 * `solutions.linkedActionRuleNames` is a workaround until the model or Notion
 * tells which actions are about which source: kept in sync with the model by
 * hand. A new action created in Notion shows on the results page only once it
 * is linked to its sources here.
 */
export const footprintSources: FootprintSourceRow[] = [
  {
    id: '9b28c822-dd23-484f-a66d-0101fc5cf361',
    trackingId: 'voiture',
    ruleName: 'transport . voiture',
    title: { fr: 'Voiture', en: 'Car' },
    display: 'always',
    average: 1292,
    impact: {
      title: {
        fr: "L'impact de la voiture sur le climat",
        en: 'The climate impact of cars',
      },
      text: {
        fr: "Les émissions de la voiture viennent de deux sources :\n\n- ⛽ L'**énergie** utilisée à chaque kilomètre, qui dépend du poids du véhicule et du type de moteur\n- 🏭 La **construction du véhicule**, amortie sur sa durée de vie\n\nL'empreinte de construction d'une petite voiture électrique est **très vite compensée à l'usage**, comparé à une voiture thermique.",
        en: "Car emissions come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime\n\nThe construction footprint of a small electric car is **quickly offset through use**, compared with a petrol or diesel car.",
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'voiturethermique',
          quantity: 1000,
          unit: {
            fr: { one: 'km', other: 'km' },
            en: { one: 'km', other: 'km' },
          },
          subLabel: {
            fr: 'en voiture thermique, seul',
            en: 'in a petrol or diesel car, alone',
          },
        },
        equivalents: [
          {
            impactCo2Slug: 'voitureelectrique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture électrique, seul',
              en: 'in an electric car, alone',
            },
          },
          {
            impactCo2Slug: 'tgv-paris-marseille',
            unit: {
              fr: { one: 'aller-retour', other: 'allers-retours' },
              en: { one: 'return trip', other: 'return trips' },
            },
            subLabel: {
              fr: 'Paris–Marseille en TGV',
              en: 'Paris–Marseille by high-speed train',
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'Découvrez des solutions pour vous déplacer avec un **bonus santé** et des **économies à la clé** !',
          en: 'Going without the car whenever you can is good for **the climate, your health and your wallet**!',
        },
        everyone: {
          fr: 'Vous semblez avoir un usage modéré de la voiture, bravo ! Découvrez encore plus de pistes pour vous déplacer sans polluer et embarquer vos proches.',
          en: 'You seem to use the car in moderation, well done! Why not suggest that your family, neighbours and colleagues switch to lower-carbon travel too?',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . mobilités . écoconduite',
        'actions . mobilités . covoiturage quotidien',
        'actions . mobilités . réduire vitesse autoroute',
        'actions . mobilités . covoiturage vacances',
        'actions . mobilités . petits trajets sans voiture',
        'actions . mobilités . voiture électrique',
        'actions . mobilités . location voiture',
        'actions . mobilités . transport en commun',
        'actions . mobilités . vacances en train',
        'actions . mobilités . motiver employeur mobilité durable',
        'actions . mobilités . vacances bas carbone',
        'actions . mobilités . nouveaux déplacements',
        'actions . mobilités . trajet enfant sans voiture',
      ],
    },
  },
  {
    id: 'b6aec6ad-1f3b-41c0-8426-2a97b4b6033f',
    trackingId: 'avion',
    ruleName: 'transport . avion',
    title: { fr: 'Avion', en: 'Plane' },
    display: 'always',
    average: 933,
    impact: {
      title: {
        fr: "L'impact de l'avion sur le climat",
        en: 'The climate impact of flying',
      },
      text: {
        fr: "Les émissions de l'avion viennent de deux sources :\n\n- ⛽ Le **kérosène** brûlé à chaque kilomètre, et lors des phases de décollage et d'atterrissage\n- 🏭 La **fabrication de l'avion**, répartie sur sa durée de vie\n\nLe prix des billets, souvent bien plus abordable que le train, **ne tient pas compte de ce coût écologique**.",
        en: 'Flying emissions come from two sources:\n\n- ⛽ The **kerosene** burnt for every kilometre, and during take-off and landing\n- 🏭 **Manufacturing the plane**, spread over its lifetime\n\nTicket prices, often much cheaper than the train, **do not account for this environmental cost**.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'avion-pny',
          quantity: 1,
          unit: {
            fr: { one: 'aller-retour', other: 'allers-retours' },
            en: { one: 'return trip', other: 'return trips' },
          },
          subLabel: {
            fr: 'Paris–New York en avion',
            en: 'Paris–New York by plane',
          },
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture thermique, seul',
              en: 'in a petrol or diesel car, alone',
            },
          },
          {
            impactCo2Slug: 'tgv-paris-berlin',
            unit: {
              fr: { one: 'aller-retour', other: 'allers-retours' },
              en: { one: 'return trip', other: 'return trips' },
            },
            subLabel: {
              fr: 'Paris–Berlin en TGV',
              en: 'Paris–Berlin by high-speed train',
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'En France, seulement **33 %** des vols sont pour motifs professionnels ou familiaux : le reste relève de voyages récréatifs : explorez des **idées pour vous évader en limitant votre empreinte carbone**.',
          en: 'In France, only **33%** of flights are for work or family reasons: the rest are leisure trips, and the good news is that there are **plenty of ways to get away without flying**.',
        },
        everyone: {
          fr: "Ces dernières années, vous n'avez pas pris l'avion ou très peu, bravo, c'est un des gestes les plus impactants !",
          en: "You have flown little or not at all in recent years, well done: it's one of the most impactful choices! Talk about it to inspire the people around you to do the same.",
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . mobilités . vacances en train',
        'actions . mobilités . vacances bas carbone',
        'actions . mobilités . nouveaux déplacements',
        'actions . mobilités . limiter avion',
        'actions . mobilités . limiter avion long courrier',
        'actions . mobilités . limiter avion court courrier',
      ],
    },
  },
  {
    id: 'acd6a7bb-135b-4b7e-abf1-b165c45e0901',
    trackingId: 'deux_roues_motorise',
    ruleName: 'transport . deux roues',
    title: { fr: 'Deux-roues motorisé', en: 'Motorised two-wheeler' },
    display: 'positive',
    average: 36,
    impact: {
      title: {
        fr: "L'impact des deux-roues sur le climat",
        en: 'The climate impact of motorised two-wheelers',
      },
      text: {
        fr: "Les émissions d'un deux-roues viennent de deux sources :\n\n- ⛽ L'**énergie** utilisée à chaque kilomètre, qui dépend du poids du véhicule et du type de moteur\n- 🏭 La **construction du véhicule**, amortie sur sa durée de vie",
        en: "Emissions from a motorised two-wheeler come from two sources:\n\n- ⛽ The **energy** used for every kilometre, which depends on the vehicle's weight and engine type\n- 🏭 **Building the vehicle**, spread over its lifetime",
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'scooter',
          quantity: 1000,
          unit: {
            fr: { one: 'km', other: 'km' },
            en: { one: 'km', other: 'km' },
          },
          subLabel: { fr: 'en scooter thermique', en: 'on a petrol scooter' },
        },
        equivalents: [
          {
            impactCo2Slug: 'veloelectrique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: { fr: 'en vélo électrique', en: 'on an electric bike' },
          },
          {
            impactCo2Slug: 'metro',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: { fr: 'en métro', en: 'by metro' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [],
    },
  },
  {
    id: '45d92642-d827-4f67-b32e-13cedfafcb5d',
    trackingId: 'transports_en_commun_et_velo',
    ruleName: 'page de fin . transport . autres déplacements',
    title: {
      fr: 'Transports en commun et vélo',
      en: 'Public transport and cycling',
    },
    display: 'positive',
    average: 125,
    impact: {
      title: { fr: "L'impact sur le climat", en: 'The climate impact' },
      text: {
        fr: "L'empreinte carbone des transports en commun et du vélo est nettement moins élevée que celle des autres modes de déplacement. En France :\n\n- 🚆 les trains roulent surtout à **l'électricité**, produite principalement par des centrales nucléaires et des énergies renouvelables\n- 🚌 de nombreux bus roulent au **biogaz**, un combustible issu de la méthanisation des biodéchets",
        en: 'Public transport and cycling have a much lower carbon footprint than other ways of getting around. In France:\n\n- 🚆 trains mostly run on **electricity**, mainly produced by nuclear power plants and renewable energy\n- 🚌 many buses run on **biogas**, a fuel made by the anaerobic digestion of biowaste',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'tgv',
          quantity: 1000,
          unit: {
            fr: { one: 'km', other: 'km' },
            en: { one: 'km', other: 'km' },
          },
          subLabel: { fr: 'en TGV', en: 'by high-speed train' },
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture thermique, seul',
              en: 'in a petrol or diesel car, alone',
            },
          },
          {
            impactCo2Slug: 'cafe',
            unit: {
              fr: { one: 'café', other: 'cafés' },
              en: { one: 'coffee', other: 'coffees' },
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [],
    },
  },
  {
    id: '05129c17-94b2-439e-8daa-e78f5cb16297',
    trackingId: 'hebergement_en_vacances',
    ruleName: 'page de fin . logement . vacances',
    title: { fr: 'Hébergement en vacances', en: 'Holiday accommodation' },
    display: 'positive',
    average: 65,
    impact: {
      title: {
        fr: "L'impact de vos vacances sur le climat",
        en: 'The climate impact of your holidays',
      },
      text: {
        fr: "Comme tous les logements, les hébergements construits pour accueillir les touristes consomment de l'énergie pour **le chauffage, la climatisation et l'eau chaude**.",
        en: 'Like all housing, accommodation built for tourists uses energy for **heating, air conditioning and hot water**.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'hotel',
          quantity: 7,
          quantityDisplay: 1,
          unit: {
            fr: { one: 'semaine', other: 'semaines' },
            en: { one: 'week', other: 'weeks' },
          },
          subLabel: { fr: "à l'hôtel", en: 'in a hotel' },
        },
        equivalents: [
          {
            impactCo2Slug: 'camping',
            unit: {
              fr: { one: 'nuit', other: 'nuits' },
              en: { one: 'night', other: 'nights' },
            },
            subLabel: { fr: 'au camping', en: 'camping' },
          },
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: {
              fr: { one: 'repas', other: 'repas' },
              en: { one: 'meal', other: 'meals' },
            },
            subLabel: { fr: 'avec du bœuf', en: 'with beef' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'Explorez des idées de vacances à faible empreinte carbone.',
          en: 'A change of scenery does you a world of good. Discover our tips to lighten the carbon footprint of your holidays!',
        },
        everyone: {
          fr: 'Explorez des idées de vacances à faible empreinte carbone.',
          en: 'A change of scenery does you a world of good. Discover our tips to lighten the carbon footprint of your holidays!',
        },
        none: {
          fr: "Changer d'horizon... cela fait un bien fou. Intéressez-vous aux pratiques des lieux où vous prévoyez de loger.",
          en: 'A change of scenery does you a world of good. Find out about the practices of the places where you plan to stay.',
        },
      },
      linkedActionRuleNames: ['actions . logement . alternative croisiere'],
    },
  },
  {
    id: '321b0c53-0b70-4063-86b7-cd033e90b593',
    trackingId: 'viande',
    ruleName: 'page de fin . alimentation . part viande',
    title: { fr: 'Viande', en: 'Meat' },
    display: 'always',
    average: 655,
    impact: {
      title: {
        fr: "L'impact de la viande sur le climat",
        en: 'The climate impact of meat',
      },
      text: {
        fr: "L'empreinte carbone de la viande vient :\n\n- 🌾 de l'énergie nécessaire pour produire **l'alimentation des élevages**\n- 🐄 du **méthane** (gaz à effet de serre très puissant) émis par la rumination des bovins et des ovins\n\nL'empreinte carbone d'une portion de viande **varie de 1 à 5** selon le type de viande consommée !",
        en: 'The carbon footprint of meat comes from:\n\n- 🌾 the energy needed to produce **livestock feed**\n- 🐄 **methane** (a very powerful greenhouse gas) released by cattle and sheep as they ruminate\n\nThe carbon footprint of a portion of meat **varies from 1 to 5** depending on the type of meat!',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'repasavecduboeuf',
          quantity: 1,
          unit: {
            fr: { one: 'repas', other: 'repas' },
            en: { one: 'meal', other: 'meals' },
          },
          subLabel: { fr: 'avec du bœuf', en: 'with beef' },
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecdupoulet',
            unit: {
              fr: { one: 'repas', other: 'repas' },
              en: { one: 'meal', other: 'meals' },
            },
            subLabel: { fr: 'avec du poulet', en: 'with chicken' },
          },
          {
            impactCo2Slug: 'repasvegetarien',
            unit: {
              fr: { one: 'repas végétarien', other: 'repas végétariens' },
              en: { one: 'vegetarian meal', other: 'vegetarian meals' },
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'Moins de viande rouge, plus de légumineuses : toutes ces solutions sont aussi **bonnes pour votre santé** : essayez de nouvelles recettes !',
          en: 'Less red meat, more pulses: all these solutions are also **good for your health**!',
        },
        everyone: {
          fr: 'Vous semblez déjà avoir une consommation de viande raisonnée : découvrez nos recommandations pour continuer à vous alimenter sainement et durablement !',
          en: 'You already seem to eat meat in moderation: discover our tips to keep it up, and share them!',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . alimentation . proposer idées pour la cantine',
        'actions . alimentation . privilégier achat vrac',
        'actions . alimentation . moins de produits transformés',
        'actions . alimentation . choisir restaurant engagé',
        'actions . alimentation . cuisiner plus de légumineuses',
        'actions . alimentation . interpeler comité restauration entreprise',
        'actions . alimentation . réduire viande',
        'actions . alimentation . réduire viande rouge',
        'actions . alimentation . privilégier viandes bas carbone',
      ],
    },
  },
  {
    id: '82b7f39d-8252-40af-85ae-1cd2eb60805b',
    trackingId: 'poisson',
    ruleName: 'page de fin . alimentation . part poisson',
    title: { fr: 'Poisson', en: 'Fish' },
    display: 'positive',
    average: 109,
    impact: {
      title: {
        fr: "L'impact du poisson sur le climat",
        en: 'The climate impact of fish',
      },
      text: {
        fr: "L'empreinte carbone du poisson vient :\n\n- 🌾 de l'énergie nécessaire pour produire **l'alimentation des poissons d'élevage**\n- 🚢 du **carburant** utilisé par les bateaux de pêche\n\nNotre calculateur utilise une moyenne pour les poissons blancs et pour les poissons gras.",
        en: 'The carbon footprint of fish comes from:\n\n- 🌾 the energy needed to produce **feed for farmed fish**\n- 🚢 the **fuel** used by fishing boats\n\nOur calculator uses an average for white fish and for oily fish.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'saumon',
          quantity: 1,
          unit: {
            fr: { one: 'kg de saumon', other: 'kg de saumon' },
            en: { one: 'kg of salmon', other: 'kg of salmon' },
          },
          subLabel: { fr: "ou de truite d'élevage", en: 'or farmed trout' },
        },
        equivalents: [
          {
            impactCo2Slug: 'sardines',
            unit: {
              fr: { one: 'kg', other: 'kg' },
              en: { one: 'kg', other: 'kg' },
            },
            subLabel: { fr: 'de sardines', en: 'of sardines' },
          },
          {
            impactCo2Slug: 'tofu',
            unit: {
              fr: { one: 'kg', other: 'kg' },
              en: { one: 'kg', other: 'kg' },
            },
            subLabel: { fr: 'de tofu nature', en: 'of plain tofu' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . alimentation . proposer idées pour la cantine',
        'actions . alimentation . privilégier achat vrac',
        'actions . alimentation . moins de produits transformés',
        'actions . alimentation . choisir restaurant engagé',
        'actions . alimentation . cuisiner plus de légumineuses',
        'actions . alimentation . réduire produits de la mer',
        'actions . alimentation . interpeler comité restauration entreprise',
      ],
    },
  },
  {
    id: '81649afc-3585-4f68-b0e0-b04b01c74b09',
    trackingId: 'dechets',
    ruleName: 'alimentation . déchets',
    title: { fr: 'Déchets', en: 'Waste' },
    display: 'positive',
    average: 165,
    impact: {
      title: {
        fr: "L'impact des déchets sur le climat",
        en: 'The climate impact of waste',
      },
      text: {
        fr: 'Chaque Français jette près de **250 kg** de déchets par an dans sa poubelle grise : ils sont enfouis ou incinérés, ce qui émet du CO2. Pourtant **80 %** de ces déchets pourraient être valorisés autrement, en particulier **les biodéchets** (1/3 du total en moyenne), qui peuvent être compostés ou déposés dans un bac de collecte pour être transformés en biogaz après méthanisation.',
        en: 'Each French person throws nearly **250 kg** of waste a year into their general waste bin: it is buried or incinerated, which emits CO2. Yet **80%** of this waste could be put to better use, especially **biowaste** (a third of the total on average), which can be composted or put in a collection bin to be turned into biogas through anaerobic digestion.',
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . alimentation . privilégier achat vrac',
        'actions . alimentation . valoriser ses déchets',
        'actions . alimentation . moins de produits transformés',
      ],
    },
  },
  {
    id: '684ed9d9-299a-4f97-8610-679d6de8c1b9',
    trackingId: 'aliments_vegetariens',
    ruleName: 'page de fin . alimentation . aliments végétariens',
    title: { fr: 'Aliments végétariens', en: 'Vegetarian food' },
    display: 'positive',
    average: 593,
    impact: {
      title: {
        fr: "L'impact des aliments végétariens sur le climat",
        en: 'The climate impact of vegetarian food',
      },
      text: {
        fr: "Manger plusieurs fois par semaine des repas végétariens est un bon moyen pour limiter son empreinte carbone, étant donné la faible empreinte carbone des aliments végétaux en comparaison des autres : **continuez** !\n\nDans un régime végétarien, l'empreinte carbone est surtout alourdie par :\n\n- 🧀 la consommation de **produits laitiers** (fromage, beurre, crème)\n- 🚚 la consommation de **produits importés**, en raison de l'énergie dépensée pour leur transport",
        en: 'Eating vegetarian meals several times a week is a good way to limit your carbon footprint, given how low the carbon footprint of plant-based foods is compared with other foods: **keep it up**!\n\nIn a vegetarian diet, the carbon footprint mostly grows with:\n\n- 🧀 eating **dairy products** (cheese, butter, cream)\n- 🚚 eating **imported products**, because of the energy spent transporting them',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'repasvegetarien',
          quantity: 6,
          unit: {
            fr: { one: 'repas végétarien', other: 'repas végétariens' },
            en: { one: 'vegetarian meal', other: 'vegetarian meals' },
          },
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: {
              fr: { one: 'repas', other: 'repas' },
              en: { one: 'meal', other: 'meals' },
            },
            subLabel: { fr: 'avec du bœuf', en: 'with beef' },
          },
          {
            impactCo2Slug: 'repasvegetalien',
            unit: {
              fr: { one: 'repas végétalien', other: 'repas végétaliens' },
              en: { one: 'vegan meal', other: 'vegan meals' },
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'Continuez à décarboner votre alimentation en mangeant végétal, local et de saison !',
          en: 'Keep decarbonising your diet by eating plant-based, local and seasonal food!',
        },
        everyone: {
          fr: 'Continuez à décarboner votre alimentation en mangeant végétal, local et de saison !',
          en: 'Keep decarbonising your diet by eating plant-based, local and seasonal food, and bring your loved ones along!',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . alimentation . proposer idées pour la cantine',
        'actions . alimentation . privilégier achat vrac',
        'actions . alimentation . moins de produits transformés',
        'actions . alimentation . choisir restaurant engagé',
        'actions . alimentation . cuisiner plus de légumineuses',
        'actions . alimentation . manger local et de saison',
        'actions . alimentation . interpeler comité restauration entreprise',
      ],
    },
  },
  {
    id: 'be7372dc-ac8d-4154-b8fa-1e8a010c2ef0',
    trackingId: 'boissons',
    ruleName: 'page de fin . alimentation . boisson',
    title: { fr: 'Boissons', en: 'Drinks' },
    display: 'positive',
    average: 234,
    impact: {
      title: {
        fr: "L'impact des boissons sur le climat",
        en: 'The climate impact of drinks',
      },
      text: {
        fr: 'Certaines boissons nécessitent des cultures, des transformations et parfois des transports énergivores, en particulier :\n\n- ☕ le **café**\n- 🍫 le **chocolat chaud**\n- 🥤 les **sodas**',
        en: 'Some drinks require energy-intensive farming, processing and sometimes transport, especially:\n\n- ☕ **coffee**\n- 🍫 **hot chocolate**\n- 🥤 **soft drinks**',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'cafe',
          quantity: 365,
          quantityDisplay: 1,
          unit: {
            fr: { one: 'café par jour', other: 'cafés par jour' },
            en: { one: 'coffee a day', other: 'coffees a day' },
          },
          subLabel: { fr: 'pendant un an', en: 'for a year' },
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: {
              fr: { one: 'repas', other: 'repas' },
              en: { one: 'meal', other: 'meals' },
            },
            subLabel: { fr: 'avec du bœuf', en: 'with beef' },
          },
          {
            impactCo2Slug: 'voiturethermique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture thermique, seul',
              en: 'in a petrol or diesel car, alone',
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . alimentation . réduire consommation café',
        'actions . alimentation . réduire boissons sucrées',
      ],
    },
  },
  {
    id: 'd0e46438-51ab-4e40-8018-54987be52bdf',
    trackingId: 'chauffage',
    ruleName: 'logement . chauffage',
    title: {
      fr: 'Chauffage (hors électricité)',
      en: 'Heating (excluding electricity)',
    },
    display: 'positive',
    average: 434,
    impact: {
      title: {
        fr: "L'impact du chauffage sur le climat",
        en: 'The climate impact of heating',
      },
      text: {
        fr: "Un chauffage **au gaz ou au fioul** émet beaucoup de gaz à effet de serre, en plus d'avoir **un coût souvent plus important (et plus volatil)** que les autres modes de chauffage.",
        en: '**Gas or oil** heating emits a lot of greenhouse gases, and **often costs more (with more volatile prices)** than other types of heating.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'chauffagegaz',
          quantity: 1,
          unit: {
            fr: { one: 'm² chauffé au gaz', other: 'm² chauffés au gaz' },
            en: { one: 'm² heated with gas', other: 'm² heated with gas' },
          },
          subLabel: { fr: 'pendant 1 an', en: 'for 1 year' },
        },
        equivalents: [
          {
            impactCo2Slug: 'pompeachaleur',
            unit: {
              fr: { one: 'an', other: 'ans' },
              en: { one: 'year', other: 'years' },
            },
            subLabel: {
              fr: 'de pompe à chaleur, pour ce même m²',
              en: 'with a heat pump, for the same m²',
            },
          },
          {
            impactCo2Slug: 'chauffageelectrique',
            unit: {
              fr: { one: 'an', other: 'ans' },
              en: { one: 'year', other: 'years' },
            },
            subLabel: {
              fr: 'de chauffage électrique, pour ce même m²',
              en: 'of electric heating, for the same m²',
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: 'Découvrez nos conseils pour vous chauffer sans trop dépenser.',
          en: 'Discover our tips to keep your energy use at home under control.',
        },
        everyone: {
          fr: 'Découvrez nos conseils pour vous chauffer sans trop dépenser.',
          en: 'Discover our tips to keep your energy use at home under control.',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . logement . améliorer chauffage immeuble',
        'actions . logement . individualisation chauffage collectif',
        'actions . logement . installer thermostat programmable',
        'actions . logement . se chauffer énergies renouvelables',
        'actions . logement . optimiser chauffe eau',
        'actions . logement . installer panneaux solaires thermiques',
        'actions . logement . installer panneaux solaires photovoltaïques',
        'actions . logement . isoler',
        'actions . logement . eviter deperditions chaleur',
        'actions . logement . offre énergies renouvelables',
        'actions . logement . consommation heures creuses',
      ],
    },
  },
  {
    id: '4e826f72-6bcf-48cc-9ade-10a3b2686e23',
    trackingId: 'electricite',
    ruleName: 'logement . électricité',
    title: { fr: 'Électricité', en: 'Electricity' },
    display: 'positive',
    average: 135,
    impact: {
      title: {
        fr: "L'impact de l'électricité sur le climat",
        en: 'The climate impact of electricity',
      },
      text: {
        fr: "En France, l'électricité est produite principalement par des centrales nucléaires et des énergies renouvelables : elle **émet donc peu de gaz à effet de serre**.",
        en: 'In France, electricity is mainly produced by nuclear power plants and renewable energy: it therefore **emits few greenhouse gases**.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'chauffageelectrique',
          quantity: 70,
          quantityDisplay: 1,
          unit: {
            fr: {
              one: 'an de chauffage électrique',
              other: 'ans de chauffage électrique',
            },
            en: {
              one: 'year of electric heating',
              other: 'years of electric heating',
            },
          },
          subLabel: { fr: 'pour un logement de 70 m²', en: 'for a 70 m² home' },
        },
        equivalents: [
          {
            impactCo2Slug: 'repasavecduboeuf',
            unit: {
              fr: { one: 'repas', other: 'repas' },
              en: { one: 'meal', other: 'meals' },
            },
            subLabel: { fr: 'avec du bœuf', en: 'with beef' },
          },
          {
            impactCo2Slug: 'voiturethermique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture thermique, seul',
              en: 'in a petrol or diesel car, alone',
            },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: "Les solutions électriques (chauffage, voiture etc) sont bien souvent meilleures pour le climat (et le porte-feuille) que leurs alternatives ! Mais même l'électricité génère du CO2 : voici quelques astuces pour limiter sa consommation.",
          en: 'Electric solutions (heating, cars, etc.) are very often better for the climate (and your wallet) than the alternatives! But even electricity emits CO2: here are a few tips to use less of it.',
        },
        everyone: {
          fr: "Les solutions électriques (chauffage, voiture etc) sont bien souvent meilleures pour le climat (et le porte-feuille) que leurs alternatives ! Mais même l'électricité génère du CO2 : voici quelques astuces pour limiter sa consommation.",
          en: 'Electric solutions (heating, cars, etc.) are very often better for the climate (and your wallet) than the alternatives! But even electricity emits CO2: here are a few tips to use less of it.',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . logement . installer thermostat programmable',
        'actions . logement . se chauffer énergies renouvelables',
        'actions . logement . optimiser chauffe eau',
        'actions . logement . installer panneaux solaires thermiques',
        'actions . logement . installer panneaux solaires photovoltaïques',
        'actions . logement . isoler',
        'actions . logement . eviter deperditions chaleur',
        'actions . logement . offre énergies renouvelables',
        'actions . logement . consommation heures creuses',
      ],
    },
  },
  {
    id: 'e1932db5-7c3a-492a-aac2-0abea618218f',
    trackingId: 'climatisation',
    ruleName: 'logement . climatisation',
    title: {
      fr: 'Gaz émis par la climatisation',
      en: 'Air conditioning gases',
    },
    display: 'positive',
    average: 53,
    impact: {
      title: {
        fr: "L'impact de la climatisation sur le climat",
        en: 'The climate impact of air conditioning',
      },
      text: {
        fr: "- ❄️ Les climatiseurs contiennent des **gaz fluorés** (ou fluides frigorigènes), de puissants gaz à effet de serre : c'est la **fuite de ces fluides**, probable sur la plupart des appareils au cours de leur vie, qui génère des émissions importantes.",
        en: '- ❄️ Air conditioners contain **fluorinated gases** (or refrigerants), which are powerful greenhouse gases: **these fluids leaking**, as is likely to happen with most units during their lifetime, is what causes significant emissions.',
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: ['actions . logement . logement frais sans clim'],
    },
  },
  {
    id: '747ddc6c-ec23-40eb-9fa2-e6869e7d0c81',
    trackingId: 'construction_logement',
    ruleName: 'page de fin . logement . construction',
    title: { fr: 'Construction de votre logement', en: 'Building your home' },
    display: 'positive',
    average: 436,
    impact: {
      title: { fr: "L'impact sur le climat", en: 'The climate impact' },
      text: {
        fr: "- 🏭 Les émissions liées à la construction de votre logement viennent de l'énergie nécessaire à **l'extraction et à la fabrication des matériaux** utilisés, et aux travaux de construction\n- 🏠 Cette empreinte est **amortie sur la durée de vie du bâtiment** et divisée par le nombre d'occupants",
        en: "- 🏭 The emissions from building your home come from the energy needed to **extract and manufacture the materials** used, and from the construction work\n- 🏠 This footprint is **spread over the building's lifetime** and divided by the number of occupants",
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'maisonneuve',
          quantity: 1,
          unit: {
            fr: { one: 'maison neuve', other: 'maisons neuves' },
            en: { one: 'new house', other: 'new houses' },
          },
        },
        equivalents: [
          {
            impactCo2Slug: 'francais',
            unit: {
              fr: { one: 'an', other: 'ans' },
              en: { one: 'year', other: 'years' },
            },
            subLabel: {
              fr: "d'empreinte d'un Français",
              en: "of a French person's footprint",
            },
          },
          {
            impactCo2Slug: 'terre-voiture',
            unit: {
              fr: { one: 'tour', other: 'tours' },
              en: {
                one: 'trip around the Earth',
                other: 'trips around the Earth',
              },
            },
            subLabel: { fr: 'de la Terre en voiture', en: 'by car' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "On ne peut pas faire grand-chose à l'empreinte de construction d'un bâtiment déjà construit. Mais si vous avez des projets de construction pour l'avenir, vous pouvez en limiter l'empreinte carbone par le choix de **la surface, des matériaux et des techniques utilisés** !",
          en: "There isn't much you can do about the construction footprint of a building that already exists. But if you plan to build in the future, you can limit its carbon footprint through your choice of **size, materials and building techniques**!",
        },
      },
      linkedActionRuleNames: [],
    },
  },
  {
    id: '4b985ade-744d-4513-beca-0816523975b5',
    trackingId: 'travaux',
    ruleName: 'logement . construction . rénovation',
    title: { fr: 'Travaux', en: 'Renovation work' },
    display: 'positive',
    average: 200,
    impact: {
      title: {
        fr: "L'impact des travaux dans votre logement sur le climat",
        en: 'The climate impact of renovation work in your home',
      },
      text: {
        fr: "Les travaux de rénovation mobilisent des matières premières et entraînent des dépenses d'énergie, ce qui génère des émissions de gaz à effet de serre. Mais ils sont bien souvent **nécessaires pour réduire les émissions à long terme** !",
        en: 'Renovation work uses raw materials and energy, which causes greenhouse gas emissions. But it is often **necessary to reduce emissions in the long run**!',
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Envisagez des matériaux durables et locaux pour limiter l'empreinte de vos travaux de rénovation !",
          en: 'Consider durable, local materials to limit the footprint of your renovation work!',
        },
      },
      linkedActionRuleNames: [],
    },
  },
  {
    id: 'f07ef734-57ec-4d94-aeb3-f6729cb7395c',
    trackingId: 'residence_secondaire',
    ruleName: 'logement . vacances . résidence secondaire',
    title: { fr: 'Résidence secondaire', en: 'Second home' },
    display: 'positive',
    average: 92,
    impact: {
      title: {
        fr: "L'impact d'une résidence secondaire sur le climat",
        en: 'The climate impact of a second home',
      },
      text: {
        fr: "Ce poste est une estimation des émissions liées :\n\n- 🏗️ à **la construction** de la maison secondaire, amortie sur la durée de vie moyenne d'une maison\n- 🔥 au **chauffage** de cette maison, selon son occupation et la saison à laquelle vous avez déclaré l'occuper",
        en: 'This item is an estimate of the emissions from:\n\n- 🏗️ **building** the second home, spread over the average lifetime of a house\n- 🔥 **heating** this home, depending on how much it is used and the season you said you use it in',
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Le geste le plus impactant pour limiter l'empreinte d'une maison secondaire est d'en **optimiser le chauffage** en optant pour un système moins carboné et en limitant sa consommation par des gestes quotidiens ou des travaux d'isolation.",
          en: "The most impactful way to limit a second home's footprint is to **optimise its heating**, by choosing a lower-carbon system and cutting its use through everyday habits or insulation work.",
        },
      },
      linkedActionRuleNames: [],
    },
  },
  {
    id: '7677d942-144a-4096-a136-126326855060',
    trackingId: 'vetements',
    ruleName: 'divers . textile',
    title: { fr: 'Achats de vêtements', en: 'Clothing purchases' },
    display: 'positive',
    average: 286,
    impact: {
      title: {
        fr: "L'impact des vêtements sur le climat",
        en: 'The climate impact of clothing',
      },
      text: {
        fr: "L'empreinte carbone des vêtements vient :\n\n- 🧵 de la **fabrication des textiles** (culture du coton, production de fibres synthétiques)\n- 🚚 de l'énergie nécessaire à leur **transport**",
        en: 'The carbon footprint of clothing comes from:\n\n- 🧵 **making the textiles** (growing cotton, producing synthetic fibres)\n- 🚚 the energy needed to **transport** them',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'jeans',
          quantity: 1,
          unit: {
            fr: { one: 'jean', other: 'jeans' },
            en: { one: 'pair of jeans', other: 'pairs of jeans' },
          },
        },
        equivalents: [
          {
            impactCo2Slug: 'tshirtencoton',
            unit: {
              fr: { one: 'T-shirt', other: 'T-shirts' },
              en: { one: 'cotton T-shirt', other: 'cotton T-shirts' },
            },
            subLabel: { fr: 'en coton', en: 'in cotton' },
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: {
              fr: { one: 'heure', other: 'heures' },
              en: { one: 'hour', other: 'hours' },
            },
            subLabel: { fr: 'de streaming vidéo', en: 'of video streaming' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: "Pour faire baisser l'empreinte carbone de votre garde-robe, achetez moins, d'occasion, et faites durer vos vêtements !",
          en: "To lower your wardrobe's carbon footprint, buy less, buy second-hand, and make your clothes last!",
        },
        everyone: {
          fr: "Pour continuer à limiter l'empreinte carbone de votre garde-robe, faites durer vos vêtements !",
          en: "To keep your wardrobe's carbon footprint down, make your clothes last!",
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . consommation . achat malin',
        'actions . consommation . faire durer ses objets',
      ],
    },
  },
  {
    id: '6f32ac1b-c47b-4e24-bb43-e945523f4998',
    trackingId: 'appareils_numeriques',
    ruleName: 'divers . numérique . appareils',
    title: {
      fr: "Achats d'appareils numériques",
      en: 'Digital device purchases',
    },
    display: 'positive',
    average: 89,
    impact: {
      title: {
        fr: "L'impact des appareils numériques sur le climat",
        en: 'The climate impact of digital devices',
      },
      text: {
        fr: "La fabrication d'appareils numériques est source d'émissions de CO2 importantes, en particulier à cause de **l'extraction et de la transformation des matériaux**, très énergivores.\n\nPar exemple, la fabrication d'un seul smartphone nécessite environ **70 matériaux, dont 50 métaux**, qu'il faut extraire et transformer.",
        en: 'Manufacturing digital devices causes significant CO2 emissions, especially because **extracting and processing the materials** uses a lot of energy.\n\nFor example, making a single smartphone takes about **70 materials, including 50 metals**, which have to be extracted and processed.',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'smartphone',
          quantity: 1,
          unit: {
            fr: { one: 'smartphone', other: 'smartphones' },
            en: { one: 'smartphone', other: 'smartphones' },
          },
          subLabel: { fr: 'fabriqué', en: 'manufactured' },
        },
        equivalents: [
          {
            impactCo2Slug: 'voiturethermique',
            unit: {
              fr: { one: 'km', other: 'km' },
              en: { one: 'km', other: 'km' },
            },
            subLabel: {
              fr: 'en voiture thermique, seul',
              en: 'in a petrol or diesel car, alone',
            },
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: {
              fr: { one: 'heure', other: 'heures' },
              en: { one: 'hour', other: 'hours' },
            },
            subLabel: { fr: 'de streaming vidéo', en: 'of video streaming' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: {
          fr: "Pour faire baisser votre empreinte carbone sur ce poste, achetez moins, d'occasion, et faites durer vos appareils !",
          en: 'To lower this part of your carbon footprint, buy less, buy second-hand, and make your devices last!',
        },
        everyone: {
          fr: 'Pour continuer à limiter votre empreinte carbone sur ce poste, faites durer vos appareils !',
          en: 'To keep this part of your carbon footprint down, make your devices last!',
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . consommation . achat malin',
        'actions . consommation . faire durer ses objets',
        'actions . consommation . achat reconditionné',
        'actions . consommation . penser low tech',
      ],
    },
  },
  {
    id: '91b92f0c-9c9f-4f33-8f95-b66922d2428b',
    trackingId: 'achats_et_loisirs',
    ruleName: 'page de fin . consommation . autres achats et loisirs',
    title: { fr: 'Achats et loisirs', en: 'Shopping and leisure' },
    note: {
      fr: 'Hors vêtements et appareils numériques',
      en: 'Excluding clothes and digital devices',
    },
    display: 'positive',
    average: 662,
    impact: {
      title: {
        fr: "L'impact des achats et loisirs sur le climat",
        en: 'The climate impact of shopping and leisure',
      },
      text: {
        fr: "Ce poste est une estimation des émissions liées :\n\n- 🛋️ aux achats occasionnels de **meubles et d'électroménager**\n- 🛒 aux **achats du quotidien** non comptabilisés par ailleurs\n- 🎬 à nos **loisirs** (internet, cinéma, pratiques sportives, etc.)",
        en: 'This item is an estimate of the emissions from:\n\n- 🛋️ occasional purchases of **furniture and household appliances**\n- 🛒 **everyday purchases** not counted elsewhere\n- 🎬 our **leisure activities** (internet, cinema, sport, etc.)',
      },
      equivalence: {
        reference: {
          impactCo2Slug: 'television',
          quantity: 1,
          unit: {
            fr: { one: 'télévision', other: 'télévisions' },
            en: { one: 'television', other: 'televisions' },
          },
          subLabel: { fr: 'fabriquée', en: 'manufactured' },
        },
        equivalents: [
          {
            impactCo2Slug: 'canapeconvertible',
            unit: {
              fr: { one: 'canapé convertible', other: 'canapés convertibles' },
              en: { one: 'sofa bed', other: 'sofa beds' },
            },
          },
          {
            impactCo2Slug: 'streamingvideo',
            unit: {
              fr: { one: 'heure', other: 'heures' },
              en: { one: 'hour', other: 'hours' },
            },
            subLabel: { fr: 'de streaming vidéo', en: 'of video streaming' },
          },
        ],
      },
    },
    solutions: {
      title: { fr: 'Des solutions pour vous', en: 'Solutions for you' },
      intro: {
        targeted: { fr: '', en: '' },
        everyone: { fr: '', en: '' },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . consommation . achat seconde main',
        'actions . consommation . achat malin',
        'actions . consommation . faire durer ses objets',
        'actions . consommation . achat reconditionné',
      ],
    },
  },
  {
    id: '62050829-a7d4-4f8c-9fed-d4e94c54bf98',
    trackingId: 'services_societaux',
    ruleName: 'services sociétaux',
    title: { fr: 'Services sociétaux', en: 'Societal services' },
    isSameForEveryone: true,
    display: 'always',
    average: 1406,
    impact: {
      title: {
        fr: "L'impact des services sociétaux sur le climat",
        en: 'The climate impact of societal services',
      },
      text: {
        fr: "La collectivité repose sur un certain nombre de **services publics** (santé, éducation, défense, etc.) qui utilisent des bâtiments, des véhicules et de l'énergie, sources d'émissions de gaz à effet de serre.\n\nLe chiffre de 1,4 tonne correspond à ces émissions **divisées par le nombre de Français** !",
        en: 'Society relies on a number of **public services** (health, education, defence, etc.) that use buildings, vehicles and energy, which emit greenhouse gases.\n\nThe figure of 1.4 tonnes is these emissions **divided by the number of French people**!',
      },
    },
    solutions: {
      title: { fr: 'Comment agir', en: 'How to act' },
      intro: {
        targeted: {
          fr: 'Ce poste ne dépend pas de vos choix individuels, mais votre engagement dans des **actions collectives** peut faire la différence !',
          en: "This part of your footprint doesn't depend on your individual choices, but it can go down **through collective action**!",
        },
        everyone: {
          fr: 'Ce poste ne dépend pas de vos choix individuels, mais votre engagement dans des **actions collectives** peut faire la différence !',
          en: "This part of your footprint doesn't depend on your individual choices, but it can go down **through collective action**!",
        },
        none: {
          fr: "Nous n'avons pas encore de contenus spécifiques à vous proposer.",
          en: "We don't have specific content to suggest to you yet.",
        },
      },
      linkedActionRuleNames: [
        'actions . vie quotidienne . engagement associatif',
        'actions . vie quotidienne . finance durable',
        'actions . vie quotidienne . formation transition écologique',
      ],
    },
  },
]
