// Fuente de verdad del mapa: regiones, grupos de máscara y zonas marítimas.
// Las fronteras de 1939 son APROXIMADAS: cada región es la unión de celdas de
// Voronoi de sus "seeds" [lon, lat], recortadas por la máscara de su grupo.
// Las máscaras salen de países actuales de Natural Earth (dominio público).

// Grupos: países actuales que forman la máscara. Dentro de un grupo, las regiones
// se reparten el territorio por cercanía a sus seeds.
const GROUPS = {
  GBR: ['United Kingdom', 'Isle of Man'],
  IRL: ['Ireland'],
  FRA: ['France', 'Monaco', 'Andorra'],
  BEL: ['Belgium'],
  HOL: ['Netherlands'],
  DEN: ['Denmark'],
  NOR: ['Norway'],
  SWE: ['Sweden'],
  SUI: ['Switzerland', 'Liechtenstein'],
  ITA: ['Italy', 'San Marino', 'Vatican'],
  MLT: ['Malta'],
  ALB: ['Albania'],
  YUG: ['Slovenia', 'Croatia', 'Bosnia and Herz.', 'Serbia', 'Montenegro', 'Kosovo', 'Macedonia'],
  BUL: ['Bulgaria'],
  GRE: ['Greece'],          // menos la caja del Dodecaneso
  DOD: ['Greece'],          // solo la caja del Dodecaneso
  TUR: ['Turkey'],
  CYP: ['Cyprus', 'N. Cyprus'],
  EGY: ['Egypt'],
  LBY: ['Libya'],
  TUN: ['Tunisia'],
  DZA: ['Algeria'],
  MAR: ['Morocco', 'W. Sahara'],
  ESP: ['Spain'],
  POR: ['Portugal'],
  // Europa central y oriental: las fronteras de 1939 difieren mucho de las actuales,
  // así que todo el bloque se reparte por seeds (aprox.).
  EAST: ['Germany', 'Poland', 'Czechia', 'Slovakia', 'Austria', 'Lithuania', 'Latvia', 'Estonia',
         'Belarus', 'Ukraine', 'Moldova', 'Russia', 'Romania', 'Finland', 'Åland', 'Hungary',
         'Georgia', 'Armenia', 'Azerbaijan', 'Kazakhstan']
};

// Caja [lonMin, latMin, lonMax, latMax] del Dodecaneso (italiano en 1939).
const DODECANESE_BOX = [26.3, 35.8, 28.4, 37.6];

// res = [steel, oil, manpower] por día (valores de diseño, no históricos exactos)
const REGIONS = [
  // --- Reino Unido e Irlanda ---
  { id:'GB_SCOTLAND', name:'Escocia',                 owner:'GBR', core:'GBR', vp:3, res:[2,0,3], group:'GBR', seeds:[[-4.2,56.8]] },
  { id:'GB_NORTH',    name:'Norte de Inglaterra',     owner:'GBR', core:'GBR', vp:4, res:[4,0,4], group:'GBR', seeds:[[-2,54.2]] },
  { id:'GB_WEST',     name:'Gales y Oeste',           owner:'GBR', core:'GBR', vp:3, res:[3,0,3], group:'GBR', seeds:[[-3,52.4]] },
  { id:'GB_LONDON',   name:'Londres y Sudeste',       owner:'GBR', core:'GBR', vp:5, res:[2,0,6], group:'GBR', seeds:[[0,51.4]] },
  { id:'GB_ULSTER',   name:'Irlanda del Norte',       owner:'GBR', core:'GBR', vp:1, res:[0,0,1], group:'GBR', seeds:[[-6.7,54.6]] },
  { id:'IRL',         name:'Irlanda',                 owner:'IRL', core:'IRL', vp:2, res:[0,0,2], group:'IRL', seeds:[[-8,53.2]] },
  // --- Francia y Benelux ---
  { id:'FR_NORD',      name:'Nord-Picardía',          owner:'FRA', core:'FRA', vp:3, res:[3,0,3], group:'FRA', seeds:[[2.8,50.2]] },
  { id:'FR_NORMANDIE', name:'Normandía',              owner:'FRA', core:'FRA', vp:3, res:[1,1,3], group:'FRA', seeds:[[0.2,49.1]] },
  { id:'FR_OUEST',     name:'Bretaña-Loira',          owner:'FRA', core:'FRA', vp:2, res:[0,0,3], group:'FRA', seeds:[[-2,47.6]] },
  { id:'FR_PARIS',     name:'París',                  owner:'FRA', core:'FRA', vp:5, res:[2,0,5], group:'FRA', seeds:[[2.5,48.5]] },
  { id:'FR_EST',       name:'Alsacia-Lorena',         owner:'FRA', core:'FRA', vp:3, res:[4,0,2], group:'FRA', seeds:[[6.3,48.6]] },
  { id:'FR_SUDOUEST',  name:'Aquitania-Midi',         owner:'FRA', core:'FRA', vp:2, res:[1,0,3], group:'FRA', seeds:[[0,44.2]] },
  { id:'FR_SUDEST',    name:'Ródano-Provenza',        owner:'FRA', core:'FRA', vp:3, res:[2,0,4], group:'FRA', seeds:[[5.5,44.6]] },
  { id:'BE',           name:'Bélgica',                owner:'BEL', core:'BEL', vp:3, res:[3,0,3], group:'BEL', seeds:[[4.5,50.7]] },
  { id:'NL',           name:'Países Bajos',           owner:'HOL', core:'HOL', vp:3, res:[1,0,3], group:'HOL', seeds:[[5.5,52.2]] },
  // --- Escandinavia ---
  { id:'DK',           name:'Dinamarca',              owner:'DEN', core:'DEN', vp:2, res:[0,0,2], group:'DEN', seeds:[[9.5,56]] },
  { id:'NO',           name:'Noruega',                owner:'NOR', core:'NOR', vp:2, res:[1,0,2], group:'NOR', seeds:[[9,60.5],[15,67],[24,70]] },
  { id:'SE_SOUTH',     name:'Suecia meridional',      owner:'SWE', core:'SWE', vp:3, res:[2,0,3], group:'SWE', seeds:[[15,58.5]] },
  { id:'SE_NORTH',     name:'Norrland',               owner:'SWE', core:'SWE', vp:1, res:[5,0,1], group:'SWE', seeds:[[18,64.5],[20.5,67.5]] },
  // --- Alemania 1939 (incluye Austria, Sudetes, Memel) ---
  { id:'DE_OSTPR',     name:'Prusia Oriental',        owner:'DEU', core:'DEU', vp:3, res:[1,0,3], group:'EAST', seeds:[[21,54.3],[21.4,55.4]] },
  { id:'DE_POMMERN',   name:'Pomerania',              owner:'DEU', core:'DEU', vp:2, res:[1,0,3], group:'EAST', seeds:[[14.5,53.8],[12,53.8]] },
  { id:'DE_BERLIN',    name:'Berlín-Brandeburgo',     owner:'DEU', core:'DEU', vp:5, res:[3,0,6], group:'EAST', seeds:[[13.4,52.4]] },
  { id:'DE_SCHLESIEN', name:'Silesia',                owner:'DEU', core:'DEU', vp:3, res:[5,0,3], group:'EAST', seeds:[[16.8,51.1],[17.9,50.6]] },
  { id:'DE_SACHSEN',   name:'Sajonia-Turingia',       owner:'DEU', core:'DEU', vp:3, res:[3,0,4], group:'EAST', seeds:[[12,51],[10.8,50.8]] },
  { id:'DE_NORDWEST',  name:'Hamburgo-Hannover',      owner:'DEU', core:'DEU', vp:4, res:[2,0,4], group:'EAST', seeds:[[9.3,53.2],[9.6,54.4]] },
  { id:'DE_RUHR',      name:'Renania-Westfalia',      owner:'DEU', core:'DEU', vp:4, res:[8,0,5], group:'EAST', seeds:[[7.4,51.2]] },
  { id:'DE_SUDWEST',   name:'Baden-Sarre',            owner:'DEU', core:'DEU', vp:3, res:[3,0,3], group:'EAST', seeds:[[8.2,48.8],[7.0,49.5]] },
  { id:'DE_BAYERN',    name:'Baviera',                owner:'DEU', core:'DEU', vp:4, res:[2,0,4], group:'EAST', seeds:[[11.5,48.6]] },
  { id:'DE_AUSTRIA',   name:'Austria',                owner:'DEU', core:'DEU', vp:4, res:[3,1,3], group:'EAST', seeds:[[15,47.8],[11.5,47.2]] },
  { id:'CZ_BOHMEN',    name:'Bohemia-Moravia',        owner:'DEU', core:'CZE', vp:4, res:[5,0,4], group:'EAST', seeds:[[14.8,49.9],[16.9,49.4]] },
  { id:'SK',           name:'Eslovaquia',             owner:'SLO', core:'SLO', vp:2, res:[1,0,2], group:'EAST', seeds:[[19.4,48.8],[21.2,48.9]] },
  { id:'HU',           name:'Hungría',                owner:'HUN', core:'HUN', vp:3, res:[1,1,3], group:'EAST', seeds:[[19.2,47.3],[17.6,47.1],[21.4,47.3],[23,48.3]] },
  // --- Polonia 1939 ---
  { id:'POL_POMORZE',  name:'Pomerania polaca',       owner:'POL', core:'POL', vp:2, res:[0,0,2], group:'EAST', seeds:[[18,53.5]] },
  { id:'POL_POZNAN',   name:'Poznań',                 owner:'POL', core:'POL', vp:3, res:[1,0,3], group:'EAST', seeds:[[17,52.3]] },
  { id:'POL_WARSAW',   name:'Varsovia',               owner:'POL', core:'POL', vp:5, res:[1,0,5], group:'EAST', seeds:[[20.5,52.1],[19.3,51.6]] },
  { id:'POL_KRAKOW',   name:'Cracovia-Silesia',       owner:'POL', core:'POL', vp:3, res:[4,0,3], group:'EAST', seeds:[[20,50.2]] },
  { id:'POL_LWOW',     name:'Lwów',                   owner:'POL', core:'POL', vp:3, res:[0,2,3], group:'EAST', seeds:[[24,49.7]] },
  { id:'POL_POLESIE',  name:'Volinia-Polesia',        owner:'POL', core:'POL', vp:1, res:[0,0,2], group:'EAST', seeds:[[25.5,51.6]] },
  { id:'POL_WILNO',    name:'Wilno-Białystok',        owner:'POL', core:'POL', vp:2, res:[0,0,2], group:'EAST', seeds:[[24.8,53.6],[26.5,54.8]] },
  // --- Bálticos y Finlandia ---
  { id:'LIT',          name:'Lituania',               owner:'LIT', core:'LIT', vp:2, res:[0,0,2], group:'EAST', seeds:[[23.6,55.5]] },
  { id:'LAT',          name:'Letonia',                owner:'LAT', core:'LAT', vp:2, res:[0,0,2], group:'EAST', seeds:[[24.5,57]] },
  { id:'EST',          name:'Estonia',                owner:'EST', core:'EST', vp:2, res:[0,1,1], group:'EAST', seeds:[[25.5,58.8]] },
  { id:'FI_SOUTH',     name:'Finlandia meridional',   owner:'FIN', core:'FIN', vp:3, res:[1,0,3], group:'EAST', seeds:[[25,61.2],[28.8,61.2]] },
  { id:'FI_NORTH',     name:'Finlandia septentrional',owner:'FIN', core:'FIN', vp:1, res:[2,0,1], group:'EAST', seeds:[[26,65.5],[28,68.8]] },
  // --- Unión Soviética (parte europea, aprox.) ---
  { id:'SU_LENINGRAD', name:'Leningrado',             owner:'SOV', core:'SOV', vp:5, res:[3,0,5], group:'EAST', seeds:[[31.5,59],[29.8,59.6]] },
  { id:'SU_KARELIA',   name:'Carelia-Arcángel',       owner:'SOV', core:'SOV', vp:1, res:[1,0,1], group:'EAST', seeds:[[33.5,64],[33.5,68.3],[41,64]] },
  { id:'SU_MOSCOW',    name:'Moscú',                  owner:'SOV', core:'SOV', vp:5, res:[4,0,8], group:'EAST', seeds:[[37.6,55.8],[42,57],[34,55]] },
  { id:'SU_BELARUS',   name:'Bielorrusia',            owner:'SOV', core:'SOV', vp:3, res:[1,0,4], group:'EAST', seeds:[[28.6,53.9]] },
  { id:'SU_KIEV',      name:'Kiev',                   owner:'SOV', core:'SOV', vp:4, res:[2,0,6], group:'EAST', seeds:[[30.8,50.2],[28.6,49.2]] },
  { id:'SU_ODESSA',    name:'Odesa',                  owner:'SOV', core:'SOV', vp:3, res:[1,0,3], group:'EAST', seeds:[[31.5,47]] },
  { id:'SU_KHARKOV',   name:'Járkov-Donbás',          owner:'SOV', core:'SOV', vp:4, res:[7,0,5], group:'EAST', seeds:[[37,49.3],[39,51.5]] },
  { id:'SU_CRIMEA',    name:'Crimea',                 owner:'SOV', core:'SOV', vp:3, res:[1,0,1], group:'EAST', seeds:[[34.2,45.2]] },
  { id:'SU_ROSTOV',    name:'Rostov-Stalingrado',     owner:'SOV', core:'SOV', vp:4, res:[3,1,4], group:'EAST', seeds:[[41.5,47.8],[44.5,48.8]] },
  { id:'SU_CAUCASUS',  name:'Cáucaso',                owner:'SOV', core:'SOV', vp:3, res:[0,8,3], group:'EAST', seeds:[[42.5,43.6],[40,45]] },
  // --- Rumanía 1939 (incluye Besarabia y Bucovina) ---
  { id:'RO_WALLACHIA', name:'Valaquia-Dobruja',       owner:'ROM', core:'ROM', vp:4, res:[1,8,4], group:'EAST', seeds:[[25.8,44.6],[28.4,44.4]] },
  { id:'RO_TRANSYLV',  name:'Transilvania',           owner:'ROM', core:'ROM', vp:2, res:[2,1,3], group:'EAST', seeds:[[23.6,46.3],[21.8,45.6]] },
  { id:'RO_MOLDAVIA',  name:'Moldavia-Besarabia',     owner:'ROM', core:'ROM', vp:2, res:[0,0,3], group:'EAST', seeds:[[27.5,47],[28.8,46.6],[26,47.9]] },
  // --- Europa central y Balcanes ---
  { id:'CH',           name:'Suiza',                  owner:'SUI', core:'SUI', vp:2, res:[1,0,2], group:'SUI', seeds:[[8.2,46.8]] },
  { id:'YU_WEST',      name:'Croacia-Eslovenia',      owner:'YUG', core:'YUG', vp:3, res:[2,0,3], group:'YUG', seeds:[[15.5,45.4],[16.5,43.6],[14.8,46.1]] },
  { id:'YU_EAST',      name:'Serbia',                 owner:'YUG', core:'YUG', vp:4, res:[2,0,4], group:'YUG', seeds:[[20.8,43.8],[21.5,41.7]] },
  { id:'BG',           name:'Bulgaria',               owner:'BUL', core:'BUL', vp:3, res:[0,0,3], group:'BUL', seeds:[[25,42.7]] },
  { id:'AL_NORTH',     name:'Albania septentrional',  owner:'ITA', core:'ALB', vp:2, res:[0,1,1], group:'ALB', seeds:[[19.9,41.8]] },
  { id:'AL_SOUTH',     name:'Albania meridional',     owner:'ITA', core:'ALB', vp:1, res:[0,1,1], group:'ALB', seeds:[[20.1,40.5]] },
  { id:'GR_ATHENS',    name:'Ática-Peloponeso',       owner:'GRE', core:'GRE', vp:4, res:[0,0,3], group:'GRE', seeds:[[22.8,37.9]] },
  { id:'GR_NORTH',     name:'Macedonia-Tracia',       owner:'GRE', core:'GRE', vp:3, res:[1,0,2], group:'GRE', seeds:[[23.5,40.9],[25.8,41.1]] },
  { id:'GR_EPIRUS',    name:'Epiro-Tesalia',          owner:'GRE', core:'GRE', vp:1, res:[0,0,2], group:'GRE', seeds:[[21.6,39.6]] },
  { id:'GR_CRETE',     name:'Creta',                  owner:'GRE', core:'GRE', vp:2, res:[0,0,1], group:'GRE', seeds:[[24.9,35.25]] },
  { id:'GR_DODEC',     name:'Dodecaneso',             owner:'ITA', core:'GRE', vp:1, res:[0,0,1], group:'DOD', seeds:[[27.5,36.3]] },
  { id:'TR_WEST',      name:'Estambul y Egeo',        owner:'TUR', core:'TUR', vp:4, res:[1,0,4], group:'TUR', seeds:[[28.3,40.8],[28,38.5]] },
  { id:'TR_EAST',      name:'Anatolia',               owner:'TUR', core:'TUR', vp:3, res:[2,0,4], group:'TUR', seeds:[[35,39],[40,39.5]] },
  // --- Italia ---
  { id:'IT_NW',        name:'Piamonte-Liguria',       owner:'ITA', core:'ITA', vp:4, res:[3,0,4], group:'ITA', seeds:[[8,44.8]] },
  { id:'IT_LOMB',      name:'Lombardía',              owner:'ITA', core:'ITA', vp:4, res:[3,0,5], group:'ITA', seeds:[[9.8,45.7]] },
  { id:'IT_VENETO',    name:'Véneto-Emilia',          owner:'ITA', core:'ITA', vp:3, res:[2,0,4], group:'ITA', seeds:[[11.8,45.2]] },
  { id:'IT_ROMA',      name:'Lacio-Toscana',          owner:'ITA', core:'ITA', vp:5, res:[1,0,5], group:'ITA', seeds:[[12,42.6]] },
  { id:'IT_NAPOLI',    name:'Nápoles-Apulia',         owner:'ITA', core:'ITA', vp:3, res:[1,0,5], group:'ITA', seeds:[[15.6,40.9],[16.3,39]] },
  { id:'IT_SICILIA',   name:'Sicilia',                owner:'ITA', core:'ITA', vp:3, res:[0,0,3], group:'ITA', seeds:[[14.1,37.5]] },
  { id:'IT_SARDEGNA',  name:'Cerdeña',                owner:'ITA', core:'ITA', vp:1, res:[1,0,1], group:'ITA', seeds:[[9,40.1]] },
  { id:'MT',           name:'Malta',                  owner:'GBR', core:'GBR', vp:2, res:[0,0,0], group:'MLT', seeds:[[14.4,35.9]] },
  // --- Iberia ---
  { id:'ES_CENTRO',    name:'Castilla',               owner:'ESP', core:'ESP', vp:5, res:[1,0,5], group:'ESP', seeds:[[-4,40.5],[-6,39]] },
  { id:'ES_EAST',      name:'Cataluña-Valencia',      owner:'ESP', core:'ESP', vp:3, res:[1,0,4], group:'ESP', seeds:[[0.8,41.2],[-0.6,39.3]] },
  { id:'ES_SOUTH',     name:'Andalucía',              owner:'ESP', core:'ESP', vp:3, res:[1,0,4], group:'ESP', seeds:[[-4.8,37.4]] },
  { id:'ES_NORTH',     name:'Cantábrico-Galicia',     owner:'ESP', core:'ESP', vp:2, res:[3,0,3], group:'ESP', seeds:[[-5.5,43]] },
  { id:'PT',           name:'Portugal',               owner:'POR', core:'POR', vp:3, res:[1,0,3], group:'POR', seeds:[[-8.3,39.8]] },
  // --- Norte de África y Levante (colonias y protectorados = territorio del dueño, simplificación) ---
  { id:'MA',           name:'Marruecos',              owner:'FRA', core:'FRA', vp:2, res:[1,0,2], group:'MAR', seeds:[[-6,32]] },
  { id:'DZ',           name:'Argelia',                owner:'FRA', core:'FRA', vp:3, res:[1,0,3], group:'DZA', seeds:[[3,34]] },
  { id:'TN',           name:'Túnez',                  owner:'FRA', core:'FRA', vp:2, res:[0,0,1], group:'TUN', seeds:[[9.5,34.5]] },
  { id:'LY_WEST',      name:'Tripolitania',           owner:'ITA', core:'ITA', vp:2, res:[0,0,1], group:'LBY', seeds:[[13.5,31]] },
  { id:'LY_EAST',      name:'Cirenaica',              owner:'ITA', core:'ITA', vp:2, res:[0,0,1], group:'LBY', seeds:[[21.5,31]] },
  { id:'EG',           name:'Egipto',                 owner:'GBR', core:'GBR', vp:4, res:[0,1,3], group:'EGY', seeds:[[30.5,29.5]] },
  { id:'CY',           name:'Chipre',                 owner:'GBR', core:'GBR', vp:1, res:[0,0,0], group:'CYP', seeds:[[33.2,35.1]] }
];

// Zonas marítimas. seeds reparten el mar por cercanía; zone null = agua fuera del juego.
const SEA_ZONES = [
  { id:'NORTH_ATLANTIC', name:'Atlántico Norte',         seeds:[[-13,52],[-14,60],[-5,61],[3,64],[12,69],[-14,44],[-13,37],[-11,32],[-5,54]] },
  { id:'BARENTS',        name:'Mar de Barents',          seeds:[[25,72],[35,71],[38,65.5],[30,70.5]] },
  { id:'NORTH_SEA',      name:'Mar del Norte',           seeds:[[3,55.5],[4.5,58.5],[8,55],[9.5,58]] },
  { id:'CHANNEL',        name:'Canal de la Mancha',      seeds:[[-2.5,50],[1.2,50.7]] },
  { id:'BALTIC',         name:'Báltico',                 seeds:[[11.5,56.8],[13,54.8],[18,55.5],[20,58],[20.5,61.5],[22,64],[25,59.8],[28,60]] },
  { id:'BISCAY',         name:'Golfo de Vizcaya',        seeds:[[-5,45.5],[-9,44.3]] },
  { id:'WEST_MED',       name:'Mediterráneo Occidental', seeds:[[-3.5,36.2],[3,38.5],[5,42.5],[11,40.5]] },
  { id:'CENTRAL_MED',    name:'Mediterráneo Central',    seeds:[[12,36.3],[16,35],[18.5,37.5],[15.5,43.2],[18.5,41.6],[19,33.5]] },
  { id:'EAST_MED',       name:'Mediterráneo Oriental',   seeds:[[25,38.5],[25,34],[30,32.5],[33,34.5]] },
  { id:'BLACK_SEA',      name:'Mar Negro',               seeds:[[31,43.5],[36,43.2],[41,42.5],[36.5,46]] },
  { id:null,             name:'(fuera de juego)',        seeds:[[50,42],[51,40],[49,45]] }
];

// Datos de estado v3, todos [DISEÑO] y aprox. (la escala de VP sigue la indicación [DISEÑO] del pack v3):
// [vp, población en miles, fábricas civiles, militares, astilleros, infraestructura, aluminio, cromo, tungsteno]
// VP: capitales 20-50, ciudades importantes 5-19, resto 1-4 ([DISEÑO] del pack v3).
// Los edificios suman, por país: DEU 32/28/6, GBR 30/12/18, FRA 26/14/10, ITA 16/10/8, SOV 40/30/6 (+ ocupados).
const STATE_DATA = {
  GB_SCOTLAND:[5,5000,4,1,4,3,0,0,0], GB_NORTH:[10,14000,8,4,4,4,0,0,0], GB_WEST:[5,9000,5,3,3,4,0,0,0],
  GB_LONDON:[50,18000,12,4,6,5,0,0,0], GB_ULSTER:[3,1300,1,0,1,3,0,0,0], IRL:[5,2900,2,0,0,3,0,0,0],
  FR_NORD:[8,5000,4,3,1,4,0,0,0], FR_NORMANDIE:[5,3500,2,1,2,4,0,0,0], FR_OUEST:[5,5500,2,1,3,3,0,0,0],
  FR_PARIS:[50,7000,8,4,0,5,0,0,0], FR_EST:[8,4000,4,3,0,4,0,0,0], FR_SUDOUEST:[5,6000,3,1,1,3,2,0,0],
  FR_SUDEST:[10,9000,3,1,3,4,4,0,0], BE:[20,8400,5,2,0,5,0,0,0], NL:[20,8800,5,1,2,5,0,0,0],
  DK:[20,3800,2,0,1,4,0,0,0], NO:[20,2900,2,0,1,2,2,0,0], SE_SOUTH:[20,4500,5,1,2,4,0,0,0], SE_NORTH:[2,1800,1,0,0,2,0,0,2],
  DE_OSTPR:[8,2500,1,1,1,3,0,0,0], DE_POMMERN:[5,3200,1,1,1,4,0,0,0], DE_BERLIN:[50,7500,6,5,0,5,0,0,0],
  DE_SCHLESIEN:[8,4800,3,3,0,4,0,0,0], DE_SACHSEN:[10,7000,4,4,0,5,0,0,0], DE_NORDWEST:[15,8000,4,2,4,5,0,0,0],
  DE_RUHR:[15,16000,5,6,0,5,0,0,0], DE_SUDWEST:[8,6000,3,2,0,4,0,0,0], DE_BAYERN:[10,8000,3,3,0,4,0,0,0],
  DE_AUSTRIA:[20,6700,2,1,0,4,0,0,0], CZ_BOHMEN:[20,10000,4,3,0,4,0,0,0], SK:[5,2700,1,0,0,2,0,0,0],
  HU:[20,9100,3,1,0,3,6,0,0],
  POL_POMORZE:[5,1800,1,0,1,3,0,0,0], POL_POZNAN:[8,2900,2,1,0,3,0,0,0], POL_WARSAW:[30,9000,3,2,0,3,0,0,0],
  POL_KRAKOW:[10,6500,2,2,0,3,0,0,0], POL_LWOW:[8,5500,1,0,0,2,0,0,0], POL_POLESIE:[2,3200,0,0,0,1,0,0,0],
  POL_WILNO:[5,3500,1,0,0,2,0,0,0],
  LIT:[20,2500,1,0,0,2,0,0,0], LAT:[20,2000,1,0,0,3,0,0,0], EST:[20,1100,1,0,0,3,0,0,0],
  FI_SOUTH:[20,2900,2,1,1,3,0,0,0], FI_NORTH:[2,800,0,0,0,1,0,0,0],
  SU_LENINGRAD:[30,7000,6,5,3,4,0,0,0], SU_KARELIA:[3,1500,1,0,1,1,2,0,0], SU_MOSCOW:[50,20000,10,8,0,4,0,0,0],
  SU_BELARUS:[10,5500,3,2,0,3,0,0,0], SU_KIEV:[15,13000,5,4,0,3,0,0,0], SU_ODESSA:[8,4000,2,1,1,3,0,0,0],
  SU_KHARKOV:[10,12000,6,5,0,3,0,2,0], SU_CRIMEA:[8,1100,1,1,1,3,0,0,0], SU_ROSTOV:[10,6000,4,3,0,3,0,0,0],
  SU_CAUCASUS:[10,9000,2,1,0,2,0,2,1],
  RO_WALLACHIA:[20,7500,2,1,0,3,0,0,0], RO_TRANSYLV:[5,5000,1,0,0,2,0,0,0], RO_MOLDAVIA:[3,4500,0,0,0,2,0,0,0],
  CH:[20,4200,3,1,0,5,0,0,0], YU_WEST:[8,7000,2,0,1,2,6,0,0], YU_EAST:[20,8800,1,1,0,2,0,4,0], BG:[20,6300,1,0,0,2,0,0,0],
  AL_NORTH:[5,600,0,0,0,1,0,6,0], AL_SOUTH:[1,450,0,0,0,1,0,2,0],
  GR_ATHENS:[20,2500,1,0,1,3,2,0,0], GR_NORTH:[5,2300,0,0,0,2,0,2,0], GR_EPIRUS:[2,1600,0,0,0,1,0,0,0],
  GR_CRETE:[3,440,0,0,0,1,0,0,0], GR_DODEC:[1,140,0,0,0,1,0,0,0],
  TR_WEST:[15,6000,2,0,1,2,0,2,0], TR_EAST:[20,11000,1,1,0,1,0,8,0],
  IT_NW:[10,5500,3,3,2,4,0,0,0], IT_LOMB:[15,6000,4,3,0,4,0,0,0], IT_VENETO:[8,7500,2,1,2,4,3,0,0],
  IT_ROMA:[40,6500,3,2,1,4,0,0,0], IT_NAPOLI:[10,10000,2,1,2,3,0,0,0], IT_SICILIA:[5,4000,1,0,1,2,0,0,0],
  IT_SARDEGNA:[2,1000,1,0,0,2,0,0,0], MT:[3,270,0,0,0,3,0,0,0],
  ES_CENTRO:[30,9000,3,1,0,2,0,0,2], ES_EAST:[10,6000,3,0,1,3,0,0,0], ES_SOUTH:[5,5500,1,0,1,2,0,0,2],
  ES_NORTH:[8,5000,2,1,0,3,0,0,4], PT:[20,7500,2,0,1,2,0,0,8],
  MA:[3,7000,0,0,0,1,0,0,0], DZ:[5,7500,0,0,0,2,0,0,0], TN:[3,2600,0,0,0,2,0,0,0],
  LY_WEST:[5,600,0,0,0,1,0,0,0], LY_EAST:[3,300,0,0,0,1,0,0,0], EG:[10,16000,0,0,0,2,0,0,0], CY:[1,380,0,0,0,2,0,0,0]
};

module.exports = { GROUPS, DODECANESE_BOX, REGIONS, SEA_ZONES, STATE_DATA };
