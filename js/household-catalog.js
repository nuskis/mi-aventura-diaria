'use strict';
// Catálogo, frecuencia, habitaciones y ciclo de lavandería.
// Catálogo revisado por estancia. Las fases con dependencias requieren integración antes de activarse.
const reviewedRoomActivities = [
  ["cocina-clean-skirting","Limpiar rodapiés · cocina","Casa",10,"periodic",30],
  ["cocina-remove-cobwebs","Quitar telarañas · cocina","Casa",5,"periodic",15],
  ["cocina-clean-lights","Limpiar lámparas · cocina","Casa",10,"periodic",90],
  ["cocina-clean-doors","Limpiar puertas e interruptores · cocina","Casa",5,"periodic",30],
  ["cocina-clean-tracks","Limpiar raíles de ventana · cocina","Casa",10,"periodic",60],
  ["cocina-clean-blinds","Limpiar persianas · cocina","Casa",15,"periodic",90],
  ["salon-clean-skirting","Limpiar rodapiés · salón","Casa",10,"periodic",30],
  ["salon-remove-cobwebs","Quitar telarañas · salón","Casa",5,"periodic",15],
  ["salon-clean-lights","Limpiar lámparas · salón","Casa",10,"periodic",90],
  ["salon-clean-doors","Limpiar puertas e interruptores · salón","Casa",5,"periodic",30],
  ["salon-clean-tracks","Limpiar raíles de ventana · salón","Casa",10,"periodic",60],
  ["salon-clean-blinds","Limpiar persianas · salón","Casa",15,"periodic",90],
  ["dormitorio-clean-skirting","Limpiar rodapiés · dormitorio","Casa",10,"periodic",30],
  ["dormitorio-remove-cobwebs","Quitar telarañas · dormitorio","Casa",5,"periodic",15],
  ["dormitorio-clean-lights","Limpiar lámparas · dormitorio","Casa",10,"periodic",90],
  ["dormitorio-clean-doors","Limpiar puertas e interruptores · dormitorio","Casa",5,"periodic",30],
  ["dormitorio-clean-tracks","Limpiar raíles de ventana · dormitorio","Casa",10,"periodic",60],
  ["dormitorio-clean-blinds","Limpiar persianas · dormitorio","Casa",15,"periodic",90],
  ["vestidor-clean-skirting","Limpiar rodapiés · vestidor","Casa",10,"periodic",30],
  ["vestidor-remove-cobwebs","Quitar telarañas · vestidor","Casa",5,"periodic",15],
  ["vestidor-clean-lights","Limpiar lámparas · vestidor","Casa",10,"periodic",90],
  ["vestidor-clean-doors","Limpiar puertas e interruptores · vestidor","Casa",5,"periodic",30],
  ["vestidor-clean-tracks","Limpiar raíles de ventana · vestidor","Casa",10,"periodic",60],
  ["vestidor-clean-blinds","Limpiar persianas · vestidor","Casa",15,"periodic",90],
  ["bano-clean-skirting","Limpiar rodapiés · baño","Casa",10,"periodic",30],
  ["bano-remove-cobwebs","Quitar telarañas · baño","Casa",5,"periodic",15],
  ["bano-clean-lights","Limpiar lámparas · baño","Casa",10,"periodic",90],
  ["bano-clean-doors","Limpiar puertas e interruptores · baño","Casa",5,"periodic",30],
  ["bano-clean-tracks","Limpiar raíles de ventana · baño","Casa",10,"periodic",60],
  ["entrada-clean-skirting","Limpiar rodapiés · entrada","Casa",10,"periodic",30],
  ["entrada-remove-cobwebs","Quitar telarañas · entrada","Casa",5,"periodic",15],
  ["entrada-clean-lights","Limpiar lámparas · entrada","Casa",10,"periodic",90],
  ["entrada-clean-doors","Limpiar puertas interiores · entrada","Casa",5,"periodic",30],
  ["despacho-clean-skirting","Limpiar rodapiés · despacho","Casa",10,"periodic",30],
  ["despacho-remove-cobwebs","Quitar telarañas · despacho","Casa",5,"periodic",15],
  ["despacho-clean-lights","Limpiar lámparas · despacho","Casa",10,"periodic",90],
  ["despacho-clean-doors","Limpiar puertas e interruptores · despacho","Casa",5,"periodic",30],
  ["despacho-clean-tracks","Limpiar raíles de ventana · despacho","Casa",10,"periodic",60],
  ["despacho-clean-blinds","Limpiar persianas · despacho","Casa",15,"periodic",90],
  ["cagadero-clean-skirting","Limpiar rodapiés · cagadero","Casa",10,"periodic",30],
  ["cagadero-remove-cobwebs","Quitar telarañas · cagadero","Casa",5,"periodic",15],
  ["cagadero-clean-lights","Limpiar lámparas · cagadero","Casa",10,"periodic",90],
  ["cagadero-clean-doors","Limpiar puertas e interruptores · cagadero","Casa",5,"periodic",30],
  ["cagadero-clean-tracks","Limpiar raíles de ventana · cagadero","Casa",10,"periodic",60],
  ["salon-clean-behind-furniture","Limpiar detrás de un mueble · salón","Casa",15,"periodic",90],
  ["dormitorio-clean-behind-furniture","Limpiar detrás de un mueble · dormitorio","Casa",15,"periodic",90],
  ["despacho-clean-behind-furniture","Limpiar detrás de un mueble · despacho","Casa",15,"periodic",90],
  ["cocina-clear-counter","Despejar la encimera · cocina","Casa",5,"habitual",1],
  ["cocina-clear-table","Recoger la mesa de la cocina · cocina","Casa",5,"habitual",1],
  ["cocina-clean-table","Limpiar la mesa de la cocina · cocina","Casa",5,"periodic",3],
  ["cocina-clean-shelves","Limpiar las estanterías abiertas · cocina","Casa",10,"periodic",7],
  ["cocina-clean-sill","Limpiar el alféizar · cocina","Casa",5,"periodic",7],
  ["cocina-clean-bins","Limpiar los cubos de basura · cocina","Casa",10,"periodic",15],
  ["cocina-clean-upper-fronts","Limpiar los frentes de los armarios superiores · cocina","Casa",10,"periodic",30],
  ["cocina-clean-lower-fronts","Limpiar los frentes de los armarios inferiores · cocina","Casa",10,"periodic",30],
  ["cocina-clean-window","Limpiar la ventana · cocina","Casa",15,"periodic",30],
  ["cocina-clean-washer-seal","Limpiar la goma y el cajetín de la lavadora · cocina","Casa",10,"periodic",30],
  ["cocina-organize-upper","Organizar un armario superior · cocina","Casa",15,"periodic",30],
  ["cocina-organize-lower","Organizar un armario inferior · cocina","Casa",15,"periodic",30],
  ["cocina-organize-cutlery","Organizar el cajón de cubiertos · cocina","Casa",10,"periodic",30],
  ["cocina-organize-utensils","Organizar el cajón de utensilios · cocina","Casa",10,"periodic",30],
  ["cocina-organize-shelves","Organizar las estanterías abiertas · cocina","Casa",10,"periodic",15],
  ["cocina-check-freezer","Revisar el congelador · cocina","Casa",10,"periodic",30],
  ["cocina-check-cleaners","Revisar productos de limpieza · cocina","Casa",5,"periodic",15],
  ["salon-clear-tv","Recoger el mueble TV · salón","Casa",5,"periodic",3],
  ["salon-clear-sideboard","Despejar el aparador · salón","Casa",5,"periodic",3],
  ["salon-clear-pet-area","Recoger la zona de animales · salón","Casa",5,"habitual",1],
  ["salon-clean-table","Limpiar la mesa de centro · salón","Casa",5,"periodic",3],
  ["salon-clean-tv","Limpiar la pantalla TV · salón","Casa",5,"periodic",7],
  ["salon-vacuum-sofa","Aspirar el sofá · salón","Casa",10,"periodic",7],
  ["salon-vacuum-rug","Aspirar la alfombra · salón","Casa",5,"periodic",4],
  ["salon-clean-shelves","Limpiar las estanterías abiertas · salón","Casa",10,"periodic",7],
  ["salon-clean-sill","Limpiar el alféizar · salón","Casa",5,"periodic",7],
  ["salon-clean-pet-area","Limpiar la zona de animales · salón","Casa",10,"periodic",3],
  ["salon-clean-window","Limpiar los cristales · salón","Casa",15,"periodic",30],
  ["salon-clean-under-sofa","Limpiar debajo del sofá · salón","Casa",10,"periodic",30],
  ["salon-clean-radiator","Limpiar los radiadores · salón","Casa",15,"periodic",90],
  ["salon-wash-curtains","Retirar cortinas para lavar · salón","Casa",20,"periodic",180],
  ["salon-wash-blankets","Cambiar mantas del sofá · salón","Casa",5,"periodic",30],
  ["salon-organize-shelves","Organizar las estanterías · salón","Casa",10,"periodic",15],
  ["salon-organize-sideboard","Organizar el interior del aparador · salón","Casa",15,"periodic",30],
  ["salon-organize-tv","Organizar el mueble TV · salón","Casa",10,"periodic",30],
  ["salon-organize-cables","Organizar los cables de TV · salón","Casa",10,"periodic",90],
  ["dormitorio-clear-left","Recoger la mesilla izquierda · dormitorio","Casa",5,"periodic",3],
  ["dormitorio-clear-right","Recoger la mesilla derecha · dormitorio","Casa",5,"periodic",3],
  ["dormitorio-clear-dresser","Despejar la superficie de la cómoda · dormitorio","Casa",5,"periodic",3],
  ["dormitorio-mop","Fregar el suelo del dormitorio · dormitorio","Casa",10,"periodic",4],
  ["dormitorio-vacuum-rug","Aspirar la alfombra · dormitorio","Casa",5,"periodic",4],
  ["dormitorio-clean-sill","Limpiar el alféizar · dormitorio","Casa",5,"periodic",7],
  ["dormitorio-clean-under-bed","Limpiar debajo de la cama · dormitorio","Casa",10,"periodic",15],
  ["dormitorio-clean-headboard","Limpiar el cabecero · dormitorio","Casa",5,"periodic",15],
  ["dormitorio-clean-window","Limpiar la ventana · dormitorio","Casa",10,"periodic",30],
  ["dormitorio-clean-dresser","Limpiar los frentes de la cómoda · dormitorio","Casa",5,"periodic",30],
  ["dormitorio-vacuum-mattress","Aspirar el colchón sin sábanas · dormitorio","Casa",10,"periodic",90],
  ["dormitorio-clean-radiator","Limpiar el radiador · dormitorio","Casa",10,"periodic",90],
  ["dormitorio-organize-drawer","Organizar un cajón de la cómoda · dormitorio","Casa",15,"periodic",15],
  ["dormitorio-organize-left","Organizar el interior de la mesilla izquierda · dormitorio","Casa",10,"periodic",30],
  ["dormitorio-organize-right","Organizar el interior de la mesilla derecha · dormitorio","Casa",10,"periodic",30],
  ["vestidor-clear-chair","Recoger la ropa de la silla o banqueta · vestidor","Casa",5,"habitual",1],
  ["vestidor-put-shoes","Colocar los zapatos en el zapatero · vestidor","Casa",5,"habitual",1],
  ["vestidor-put-bags","Colocar los bolsos en su sitio · vestidor","Casa",5,"periodic",3],
  ["vestidor-put-accessories","Colocar cinturones y accesorios · vestidor","Casa",5,"periodic",3],
  ["vestidor-mop","Fregar el suelo del vestidor · vestidor","Casa",10,"periodic",4],
  ["vestidor-dust","Quitar el polvo del vestidor · vestidor","Casa",10,"periodic",7],
  ["vestidor-clean-sill","Limpiar el alféizar · vestidor","Casa",5,"periodic",7],
  ["vestidor-clean-chair","Limpiar la silla o banqueta · vestidor","Casa",5,"periodic",15],
  ["vestidor-clean-fronts","Limpiar los frentes de los armarios · vestidor","Casa",10,"periodic",30],
  ["vestidor-clean-window","Limpiar la ventana · vestidor","Casa",10,"periodic",30],
  ["vestidor-clean-hamper","Limpiar el cesto de ropa sucia · vestidor","Casa",5,"periodic",30],
  ["vestidor-clean-radiator","Limpiar el radiador · vestidor","Casa",10,"periodic",90],
  ["vestidor-organize-section","Organizar una sección de un armario · vestidor","Casa",15,"periodic",7],
  ["vestidor-organize-drawer","Organizar un cajón de ropa · vestidor","Casa",10,"periodic",7],
  ["vestidor-organize-shoes","Organizar el zapatero · vestidor","Casa",10,"periodic",30],
  ["vestidor-organize-bags","Organizar los bolsos · vestidor","Casa",10,"periodic",30],
  ["vestidor-organize-accessories","Organizar cinturones y accesorios · vestidor","Casa",10,"periodic",30],
  ["vestidor-review-donations","Revisar prendas para donar o vender · vestidor","Casa",15,"periodic",90],
  ["bano-clear-sink","Recoger los objetos del lavabo · baño","Casa",5,"habitual",1],
  ["bano-hang-towels","Colocar las toallas en el toallero · baño","Casa",2,"habitual",1],
  ["bano-vacuum","Barrer o aspirar el baño · baño","Casa",5,"periodic",4],
  ["bano-empty-bin","Vaciar la papelera · baño","Casa",5,"periodic",3],
  ["bano-clean-screen","Limpiar la mampara · baño","Casa",10,"periodic",7],
  ["bano-clean-towel-rack","Limpiar el toallero · baño","Casa",5,"periodic",15],
  ["bano-wash-mat","Cambiar alfombrilla · baño","Casa",5,"periodic",7],
  ["bano-clean-shelves","Limpiar las estanterías abiertas · baño","Casa",10,"periodic",7],
  ["bano-clean-sill","Limpiar el alféizar · baño","Casa",5,"periodic",7],
  ["bano-clean-bin","Limpiar la papelera · baño","Casa",5,"periodic",15],
  ["bano-clean-drain","Limpiar el desagüe de la ducha · baño","Casa",5,"periodic",15],
  ["bano-descale","Eliminar la cal de los grifos · baño","Casa",10,"periodic",15],
  ["bano-clean-window","Limpiar la ventana · baño","Casa",10,"periodic",30],
  ["bano-clean-drawer-fronts","Limpiar los frentes de los cajones · baño","Casa",5,"periodic",30],
  ["bano-organize-drawer","Organizar un cajón del baño · baño","Casa",10,"periodic",15],
  ["bano-organize-shelf","Organizar una balda de las estanterías · baño","Casa",10,"periodic",15],
  ["entrada-clear-hall-unit","Despejar el mueble recibidor · entrada","Casa",5,"habitual",1],
  ["entrada-clear-console","Recoger la consola o mesa auxiliar · entrada","Casa",5,"periodic",3],
  ["entrada-clear-keys","Ordenar la bandeja de llaves · entrada","Casa",2,"periodic",3],
  ["entrada-mop","Fregar el suelo de la entrada · entrada","Casa",10,"periodic",4],
  ["entrada-dust","Quitar el polvo del recibidor y la consola · entrada","Casa",5,"periodic",7],
  ["entrada-clean-shelves","Limpiar las estanterías · entrada","Casa",10,"periodic",7],
  ["entrada-clean-keys","Limpiar la bandeja de llaves · entrada","Casa",5,"periodic",15],
  ["entrada-clean-door","Limpiar la puerta de entrada · entrada","Casa",10,"periodic",30],
  ["entrada-clean-switches","Limpiar el pomo y los interruptores · entrada","Casa",5,"periodic",7],
  ["entrada-clean-radiator","Limpiar el radiador · entrada","Casa",10,"periodic",90],
  ["entrada-organize-shelves","Organizar las estanterías de la entrada · entrada","Casa",10,"periodic",15],
  ["despacho-clear-desk","Despejar la mesa de trabajo · despacho","Casa",5,"habitual",1],
  ["despacho-clear-papers","Recoger documentos y papeles de la mesa · despacho","Casa",5,"periodic",3],
  ["despacho-put-supplies","Colocar el material de escritorio · despacho","Casa",5,"periodic",3],
  ["despacho-empty-bin","Vaciar la papelera · despacho","Casa",5,"periodic",3],
  ["despacho-mop","Fregar el suelo del despacho · despacho","Casa",10,"periodic",4],
  ["despacho-clean-desk","Limpiar la superficie de la mesa · despacho","Casa",5,"periodic",3],
  ["despacho-clean-monitors","Limpiar los monitores · despacho","Casa",5,"periodic",7],
  ["despacho-clean-keyboard","Limpiar el teclado y el ratón · despacho","Casa",5,"periodic",7],
  ["despacho-clean-chair","Limpiar la silla de escritorio · despacho","Casa",10,"periodic",15],
  ["despacho-clean-shelves","Limpiar las estanterías abiertas · despacho","Casa",10,"periodic",7],
  ["despacho-clean-sill","Limpiar el alféizar · despacho","Casa",5,"periodic",7],
  ["despacho-clean-computer","Limpiar el exterior del ordenador · despacho","Casa",5,"periodic",30],
  ["despacho-clean-printer","Limpiar el exterior de la impresora · despacho","Casa",5,"periodic",30],
  ["despacho-clean-fronts","Limpiar los frentes de los armarios · despacho","Casa",10,"periodic",30],
  ["despacho-clean-drawer-fronts","Limpiar los frentes de la cajonera · despacho","Casa",5,"periodic",30],
  ["despacho-clean-bin","Limpiar la papelera · despacho","Casa",5,"periodic",30],
  ["despacho-clean-window","Limpiar la ventana · despacho","Casa",10,"periodic",30],
  ["despacho-clean-radiator","Limpiar el radiador · despacho","Casa",10,"periodic",90],
  ["despacho-wash-curtains","Retirar cortinas para lavar · despacho","Casa",20,"periodic",180],
  ["despacho-organize-drawer","Organizar un cajón del escritorio · despacho","Casa",10,"periodic",15],
  ["despacho-organize-section","Organizar una sección de un armario · despacho","Casa",15,"periodic",30],
  ["despacho-organize-shelf","Organizar una balda de las estanterías · despacho","Casa",10,"periodic",15],
  ["despacho-classify-papers","Clasificar documentación y papeles · despacho","Casa",15,"periodic",15],
  ["despacho-check-printer","Revisar el papel y la tinta de la impresora · despacho","Casa",5,"periodic",30],
  ["cagadero-vacuum","Barrer o aspirar la arena del suelo · cagadero","Casa",5,"periodic",2],
  ["cagadero-clean-scoop","Limpiar la pala · cagadero","Casa",5,"periodic",7],
  ["cagadero-wash-tray","Lavar y secar el arenero · cagadero","Casa",10,"periodic",3],
  ["cagadero-clean-mats","Limpiar las alfombrillas · cagadero","Casa",10,"periodic",7],
  ["cagadero-clean-shelves","Limpiar las estanterías abiertas · cagadero","Casa",10,"periodic",7],
  ["cagadero-clean-sill","Limpiar el alféizar · cagadero","Casa",5,"periodic",7],
  ["cagadero-clean-window","Limpiar la ventana · cagadero","Casa",10,"periodic",30],
  ["cagadero-organize-shelves","Organizar las estanterías · cagadero","Casa",10,"periodic",30],
  ["cagadero-shake-mats","Sacudir las alfombrillas · cagadero","Casa",5,"periodic",2],
];
const integratedRoomActivityKeys = new Set(['salon-vacuum-rug','dormitorio-vacuum-rug','dormitorio-vacuum-mattress','cagadero-wash-tray']);
const pendingRoomActivityKeys = new Set();
const retiredRoomActivityKeys = new Set(["vestidor-check-hamper","limpiar-puertas-e-interruptores","limpiar-rodapies","limpiar-detras-de-los-muebles","revisar-la-humedad-de-la-tierra-de-las-plantas","regar-las-plantas-que-lo-necesiten","limpiar-las-hojas-de-las-plantas","limpiar-el-arenero","lavar-mantas-y-textiles","dar-pequenos-paseos-durante-el-teletrabajo","recoger-objetos-cocina","recoger-objetos-salon","recoger-objetos-dormitorio","recoger-objetos-vestidor","recoger-objetos-bano","recoger-objetos-entrada","recoger-objetos-despacho","recoger-objetos-cagadero","ordenar-las-mesillas","organizar-el-armario","organizar-un-cajon","limpiar-pequenos-electrodomesticos","limpiar-los-frentes-de-los-muebles","limpiar-cristales","ordenar-estanterias","recoger-cables-y-cargadores","reponer-productos-de-higiene","ordenar-cosmeticos","limpiar-radiadores","organizar-un-pequeno-espacio-olvidado","ordenar-productos-de-limpieza"]);
const legacyOpportunityCatalog = [
  ['guardar-ropa-en-el-armario', 'Guardar ropa en el armario', 'Casa', 5, 'habitual', 1],
  ['vaciar-el-escurridor', 'Vaciar el escurridor', 'Casa', 5, 'habitual', 1],
  ['colocar-cojines-y-mantas', 'Colocar cojines y mantas', 'Casa', 5, 'habitual', 1],
  ['recoger-objetos-salon', 'Recoger objetos fuera de sitio del salón', 'Casa', 5, 'habitual', 1],
  [
    'recoger-objetos-cocina',
    'Recoger objetos fuera de sitio de la cocina',
    'Casa',
    5,
    'habitual',
    1,
  ],
  [
    'recoger-objetos-dormitorio',
    'Recoger objetos fuera de sitio del dormitorio',
    'Casa',
    5,
    'habitual',
    1,
  ],
  ['recoger-objetos-bano', 'Recoger objetos fuera de sitio del baño', 'Casa', 5, 'habitual', 1],
  [
    'recoger-objetos-entrada',
    'Recoger objetos fuera de sitio de la entrada',
    'Casa',
    5,
    'habitual',
    1,
  ],
  [
    'recoger-objetos-vestidor',
    'Recoger objetos fuera de sitio del vestidor',
    'Casa',
    5,
    'habitual',
    1,
  ],
  [
    'recoger-objetos-despacho',
    'Recoger objetos fuera de sitio del despacho',
    'Casa',
    5,
    'habitual',
    1,
  ],
  [
    'recoger-objetos-cagadero',
    'Recoger objetos fuera de sitio del cagadero de gatos',
    'Casa',
    5,
    'habitual',
    1,
  ],
  ['aspirar-despacho', 'Aspirar el despacho', 'Casa', 15, 'periodic', 4],
  ['quitar-polvo-despacho', 'Quitar el polvo del despacho', 'Casa', 10, 'periodic', 7],
  ['limpiar-suelo-cagadero', 'Fregar el suelo del cagadero de gatos', 'Casa', 10, 'periodic', 3],
  ['aspirar-entrada', 'Aspirar la entrada', 'Casa', 10, 'periodic', 4],
  ['aspirar-vestidor', 'Aspirar el vestidor', 'Casa', 10, 'periodic', 4],
  [
    'revisar-comida-y-agua-de-los-animales',
    'Revisar comida y agua de los animales',
    'Casa',
    5,
    'habitual',
    1,
  ],
  ['ventilar-las-habitaciones', 'Ventilar las habitaciones', 'Casa', 5, 'habitual', 1],
  ['hacer-la-cama-colaboracion', 'Hacer la cama si está libre', 'Casa', 3, 'optional', 0],
  ['fregar-los-platos', 'Fregar los platos', 'Casa', 10, 'habitual', 1],
  ['sacar-la-basura', 'Sacar la basura', 'Casa', 10, 'habitual', 1],
  ['limpiar-el-arenero', 'Limpiar el arenero', 'Casa', 10, 'habitual', 1],
  ['ordenar-las-mesillas', 'Ordenar las mesillas', 'Casa', 10, 'periodic', 3],
  ['limpiar-el-fregadero', 'Limpiar el fregadero', 'Casa', 10, 'periodic', 3],
  ['limpiar-encimeras', 'Limpiar encimeras', 'Casa', 10, 'periodic', 3],
  ['limpiar-la-vitroceramica', 'Limpiar la vitrocerámica', 'Casa', 10, 'periodic', 3],
  ['barrer-la-cocina', 'Barrer la cocina', 'Casa', 10, 'periodic', 3],
  ['limpiar-el-lavabo', 'Limpiar el lavabo', 'Casa', 10, 'periodic', 3],
  ['limpiar-el-inodoro', 'Limpiar el inodoro', 'Casa', 10, 'periodic', 3],
  ['recoger-la-mesa', 'Recoger la mesa de centro', 'Casa', 5, 'habitual', 1],
  ['separar-ropa-sucia', 'Separar ropa sucia', 'Casa', 10, 'periodic', 3],
  ['poner-una-lavadora', 'Poner una lavadora', 'Casa', 10, 'periodic', 3],
  ['pet-companionship','Jugar o hacer compañía a los animales','Casa',10,'habitual',1],
  ['pet-food-stock','Revisar existencias de comida de los animales','Casa',5,'periodic',7],
  ['limpiar-comederos-y-bebederos', 'Limpiar comederos y bebederos', 'Casa', 10, 'periodic', 3],
  [
    'revisar-la-humedad-de-la-tierra-de-las-plantas',
    'Revisar la humedad de la tierra de las plantas',
    'Casa',
    10,
    'periodic',
    3,
  ],
  [
    'revisar-el-estado-de-las-plantas',
    'Revisar y cuidar las plantas',
    'Casa',
    10,
    'periodic',
    7,
  ],
  ['aspirar-el-dormitorio', 'Aspirar el dormitorio y su alfombra', 'Casa', 20, 'periodic', 4],
  ['fregar-el-suelo-de-la-cocina', 'Fregar el suelo de la cocina', 'Casa', 15, 'periodic', 4],
  ['limpiar-el-suelo-del-bano', 'Fregar el suelo del baño', 'Casa', 10, 'periodic', 4],
  ['aspirar-el-salon', 'Aspirar el salón y su alfombra', 'Casa', 20, 'periodic', 4],
  ['fregar-el-suelo-del-salon', 'Fregar el suelo del salón', 'Casa', 15, 'periodic', 4],
  ['quitar-el-polvo-del-dormitorio', 'Quitar el polvo del dormitorio', 'Casa', 10, 'periodic', 7],
  [
    'limpiar-el-espejo-del-dormitorio',
    'Limpiar el espejo del dormitorio',
    'Casa',
    10,
    'periodic',
    7,
  ],
  ['limpiar-el-espejo-del-bano', 'Limpiar el espejo del baño', 'Casa', 10, 'periodic', 7],
  ['cambiar-las-toallas', 'Cambiar las toallas', 'Casa', 10, 'periodic', 7],
  ['quitar-el-polvo-del-salon', 'Quitar el polvo del salón', 'Casa', 10, 'periodic', 7],
  ['limpiar-el-microondas', 'Limpiar el microondas', 'Casa', 10, 'periodic', 7],
  ['revisar-alimentos-de-la-nevera', 'Revisar alimentos de la nevera', 'Casa', 10, 'periodic', 7],
  ['cambiar-la-arena-completamente', 'Cambiar la arena y lavar el arenero', 'Casa', 25, 'periodic', 3],
  [
    'limpiar-las-hojas-de-las-plantas',
    'Limpiar las hojas de las plantas',
    'Casa',
    10,
    'periodic',
    7,
  ],
  ['cambiar-las-sabanas', 'Cambiar las sábanas', 'Casa', 20, 'periodic', 7],
  ['limpiar-la-ducha-o-banera', 'Limpiar la ducha o bañera', 'Casa', 20, 'periodic', 7],
  ['organizar-un-cajon', 'Organizar un cajón', 'Casa', 15, 'periodic', 30],
  ['organizar-el-armario', 'Organizar el armario', 'Casa', 15, 'periodic', 30],
  ['organizar-la-despensa', 'Organizar la despensa', 'Casa', 15, 'periodic', 30],
  ['limpiar-la-nevera', 'Limpiar la nevera', 'Casa', 15, 'periodic', 30],
  [
    'limpiar-pequenos-electrodomesticos',
    'Limpiar pequeños electrodomésticos',
    'Casa',
    15,
    'periodic',
    30,
  ],
  [
    'limpiar-los-frentes-de-los-muebles',
    'Limpiar los frentes de los muebles',
    'Casa',
    15,
    'periodic',
    30,
  ],
  ['limpiar-cristales', 'Limpiar cristales', 'Casa', 15, 'periodic', 30],
  ['ordenar-estanterias', 'Ordenar estanterías', 'Casa', 15, 'periodic', 30],
  ['recoger-cables-y-cargadores', 'Recoger cables y cargadores', 'Casa', 15, 'periodic', 30],
  ['ordenar-la-entrada-de-casa', 'Ordenar la entrada de casa', 'Casa', 15, 'periodic', 30],
  ['lavar-mantas-y-textiles', 'Lavar mantas y textiles', 'Casa', 15, 'periodic', 30],
  ['pet-textiles-for-wash','Cambiar camas y mantas de animales','Casa',5,'periodic',30],
  ['planchar-ropa-pendiente','Planchar ropa pendiente','Casa',15,'conditional',7],
  ['limpiar-la-lavadora', 'Limpiar la lavadora', 'Casa', 15, 'periodic', 30],
  ['ordenar-productos-de-limpieza', 'Ordenar productos de limpieza', 'Casa', 15, 'periodic', 30],
  [
    'revisar-cosas-para-donar-o-tirar',
    'Revisar cosas para donar, vender o tirar',
    'Casa',
    15,
    'periodic',
    30,
  ],
  [
    'organizar-un-pequeno-espacio-olvidado',
    'Organizar un pequeño espacio olvidado',
    'Casa',
    15,
    'periodic',
    30,
  ],
  [
    'limpiar-puertas-e-interruptores',
    'Limpiar puertas e interruptores',
    'Casa',
    15,
    'periodic',
    30,
  ],
  ['limpiar-rodapies', 'Limpiar rodapiés', 'Casa', 15, 'periodic', 30],
  ['limpiar-radiadores', 'Limpiar radiadores', 'Casa', 20, 'periodic', 90],
  ['limpiar-detras-de-los-muebles', 'Limpiar detrás de los muebles', 'Casa', 20, 'periodic', 90],
  ['reponer-productos-de-higiene', 'Reponer productos de higiene', 'Casa', 10, 'optional', 0],
  ['ordenar-cosmeticos', 'Ordenar cosméticos', 'Casa', 10, 'optional', 0],
  ['revisar-suministros-de-casa', 'Revisar suministros de casa', 'Casa', 5, 'periodic', 7],
  ['clean-vacuum-filters','Limpiar aspirador y filtros','Casa',10,'periodic',30],
  ['clean-cleaning-tools','Limpiar utensilios de limpieza','Casa',10,'periodic',15],
  ['tender-la-ropa', 'Tender la ropa', 'Casa', 10, 'conditional', 0],
  ['recoger-la-ropa-seca', 'Recoger la ropa seca', 'Casa', 10, 'conditional', 0],
  
  ['poner-secadora-y-tender','Separar y tender ropa · activar secado del resto','Casa',15,'conditional',0],
  ['vaciar-secadora','Vaciar la lavadora-secadora','Casa',5,'conditional',0],

  ['doblar-la-colada','Doblar la ropa seca','Casa',10,'conditional',0],
  ['guardar-la-colada', 'Guardar la ropa de la colada', 'Casa', 5, 'conditional', 0],
  [
    'regar-las-plantas-que-lo-necesiten',
    'Regar las plantas que lo necesiten',
    'Casa',
    10,
    'conditional',
    0,
  ],
  ['cepillar-y-desenredar-el-pelo', 'Cepillar y desenredar el pelo', 'Salud', 5, 'habitual', 1],
  ['beber-un-vaso-de-agua', 'Beber un vaso de agua', 'Salud', 5, 'habitual', 1],
  ['limpiar-el-rostro', 'Limpiar el rostro', 'Salud', 5, 'periodic', 2],
  ['aplicar-serum', 'Aplicar sérum', 'Salud', 5, 'periodic', 2],
  ['aplicar-crema-hidratante', 'Aplicar crema hidratante', 'Salud', 5, 'periodic', 2],
  ['cuidar-los-labios', 'Cuidar los labios', 'Salud', 5, 'periodic', 2],
  ['hidratar-el-cuerpo', 'Hidratar el cuerpo', 'Salud', 5, 'periodic', 2],
  ['lavarme-el-pelo', 'Lavarme el pelo', 'Salud', 15, 'periodic', 3],
  ['aplicar-mascarilla-capilar', 'Aplicar mascarilla capilar', 'Salud', 15, 'periodic', 7],
  ['probar-peinados-diferentes', 'Probar peinados diferentes', 'Hobbies', 15, 'optional', 0],
  ['exfoliar-el-cuerpo', 'Exfoliar el cuerpo', 'Salud', 15, 'periodic', 7],
  ['hidratar-los-pies', 'Hidratar los pies', 'Salud', 15, 'periodic', 7],
  ['revisar-y-cuidar-mi-calzado', 'Revisar y cuidar mi calzado', 'Salud', 15, 'periodic', 7],
  [
    'organizar-mis-joyas-y-accesorios',
    'Organizar mis joyas y accesorios',
    'Salud',
    15,
    'periodic',
    7,
  ],
  [
    'limpiar-las-brochas-de-maquillaje',
    'Limpiar las brochas de maquillaje',
    'Salud',
    15,
    'periodic',
    7,
  ],
  ['retocar-el-color', 'Retocar el color', 'Salud', 25, 'periodic', 14],
  ['arreglarme-el-flequillo', 'Arreglarme el flequillo', 'Salud', 25, 'periodic', 14],
  ['hacerme-la-manicura', 'Hacerme la manicura', 'Salud', 25, 'periodic', 14],
  ['pintarme-las-unas', 'Pintarme las uñas', 'Salud', 25, 'periodic', 14],
  ['hacerme-la-pedicura', 'Hacerme la pedicura', 'Salud', 25, 'periodic', 14],
  ['depilarme-cuando-quiera', 'Depilarme cuando quiera', 'Salud', 25, 'periodic', 14],
  ['aplicar-proteccion-solar', 'Aplicar protección solar', 'Salud', 5, 'optional', 0],
  ['desmaquillarme', 'Desmaquillarme', 'Salud', 5, 'optional', 0],
  ['ponerme-perfume', 'Ponerme perfume', 'Salud', 5, 'optional', 0],
  ['maquillarme-ligeramente', 'Maquillarme ligeramente', 'Salud', 10, 'optional', 0],
  [
    'elegir-un-conjunto-que-me-guste',
    'Elegir un conjunto que me guste',
    'Salud',
    10,
    'optional',
    0,
  ],
  ['rutina-facial-de-manana', 'Rutina facial de mañana', 'Salud', 10, 'optional', 0],
  [
    'escuchar-musica-sin-hacer-otra-cosa',
    'Escuchar música sin hacer otra cosa',
    'Hobbies',
    10,
    'optional', 0,
  ],
  ['dedicarme-un-rato-sin-movil', 'Dedicarme un rato sin móvil', 'Hobbies', 10, 'optional', 0],
  ['escribir-como-me-siento', 'Escribir cómo me siento', 'Hobbies', 10, 'optional', 0],
  ['descansar-sin-obligaciones', 'Descansar sin obligaciones', 'Hobbies', 10, 'optional', 0],
  [
    'dar-pequenos-paseos-durante-el-teletrabajo',
    'Dar pequeños paseos durante el teletrabajo',
    'Salud',
    10,
    'periodic',
    3,
  ],
  ['dar-un-paseo-sola', 'Dar un paseo sola', 'Hobbies', 25, 'optional', 0],
  ['hacer-algo-creativo', 'Hacer algo creativo', 'Salud', 25, 'periodic', 7],
  ['tener-una-cita-conmigo-misma', 'Tener una cita conmigo misma', 'Salud', 25, 'periodic', 7],
  ['salir-a-caminar', 'Salir a caminar', 'Salud', 25, 'periodic', 7],
  ['pasar-tiempo-al-aire-libre', 'Pasar tiempo al aire libre', 'Salud', 25, 'periodic', 7],
  ['revisar-mi-progresion', 'Revisar mi progresión', 'Salud', 20, 'periodic', 7],
  [
    'aprender-sobre-tecnica-de-entrenamiento',
    'Aprender sobre técnica de entrenamiento',
    'Salud',
    20,
    'periodic',
    7,
  ],
  ['practicar-otros-deportes', 'Practicar otros deportes', 'Salud', 20, 'periodic', 7],
  ['registrar-mi-peso', 'Registrar mi peso', 'Salud', 10, 'periodic', 30],
  ['registrar-medidas-corporales', 'Registrar medidas corporales', 'Salud', 10, 'periodic', 30],
  ['revisar-mi-evolucion-fisica', 'Revisar mi evolución física', 'Salud', 10, 'periodic', 30],
  ['gestionar-citas-medicas', 'Gestionar citas médicas', 'Salud', 10, 'optional', 0],
  ['gestionar-revisiones-dentales', 'Gestionar revisiones dentales', 'Salud', 10, 'optional', 0],
  ['leer-en-el-kindle', 'Leer en el Kindle', 'Hobbies', 10, 'priority', 1],
  ['leer-libros-fisicos', 'Leer libros físicos', 'Hobbies', 10, 'priority', 1],
  [
    'avanzar-en-mi-lectura-compartida-con-una-amiga',
    'Avanzar en mi lectura compartida con una amiga',
    'Hobbies',
    10,
    'priority',
    1,
  ],
  ['leer-textos-en-ingles', 'Leer textos en inglés', 'Hobbies', 10, 'priority', 1],
  ['ver-videos-en-ingles', 'Ver vídeos en inglés', 'Hobbies', 15, 'priority', 2],
  [
    'descubrir-herramientas-de-inteligencia-artificial',
    'Descubrir herramientas de inteligencia artificial',
    'Hobbies',
    15,
    'priority',
    2,
  ],
  [
    'aprender-a-utilizar-mejor-chatgpt',
    'Aprender a utilizar mejor ChatGPT',
    'Hobbies',
    15,
    'priority',
    2,
  ],
  [
    'aprender-a-utilizar-mejor-claude',
    'Aprender a utilizar mejor Claude',
    'Hobbies',
    15,
    'priority',
    2,
  ],
  ['comentar-libros-con-amigas', 'Comentar libros con amigas', 'Hobbies', 15, 'priority', 2],
  ['buscar-nuevas-lecturas', 'Buscar nuevas lecturas', 'Hobbies', 10, 'optional', 0],
  ['escuchar-audiolibros', 'Escuchar audiolibros', 'Hobbies', 10, 'optional', 0],
  ['escuchar-mis-discos-favoritos', 'Escuchar mis discos favoritos', 'Hobbies', 10, 'optional', 0],
  [
    'descubrir-nuevos-grupos-de-metal',
    'Descubrir nuevos grupos de metal',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'aprender-vocabulario-cotidiano',
    'Aprender vocabulario cotidiano',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'aprender-vocabulario-profesional',
    'Aprender vocabulario profesional',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  ['repasar-vocabulario-aprendido', 'Repasar vocabulario aprendido', 'Hobbies', 10, 'optional', 0],
  [
    'aprender-vocabulario-en-catalan',
    'Aprender vocabulario en catalán',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'aprender-expresiones-coloquiales-en-catalan',
    'Aprender expresiones coloquiales en catalán',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  ['leer-textos-en-catalan', 'Leer textos en catalán', 'Hobbies', 10, 'optional', 0],
  ['escuchar-contenido-en-catalan', 'Escuchar contenido en catalán', 'Hobbies', 10, 'optional', 0],
  ['escribir-mensajes-en-catalan', 'Escribir mensajes en catalán', 'Hobbies', 10, 'optional', 0],
  [
    'repasar-conocimientos-anteriores-de-catalan',
    'Repasar conocimientos anteriores de catalán',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  ['escuchar-podcasts-en-ingles', 'Escuchar podcasts en inglés', 'Hobbies', 10, 'optional', 0],
  ['practicar-gramatica-inglesa', 'Practicar gramática inglesa', 'Hobbies', 10, 'optional', 0],
  [
    'practicar-comprension-oral-en-ingles',
    'Practicar comprensión oral en inglés',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'escribir-pequenos-textos-en-ingles',
    'Escribir pequeños textos en inglés',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'preparar-conversaciones-reales-en-ingles',
    'Preparar conversaciones reales en inglés',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  [
    'practicar-conversaciones-cotidianas-en-catalan',
    'Practicar conversaciones cotidianas en catalán',
    'Hobbies',
    10,
    'optional',
    0,
  ],
  ['montar-miniaturas', 'Montar miniaturas', 'Hobbies', 20, 'optional', 0],
  ['montar-puzzles', 'Montar puzzles', 'Hobbies', 20, 'optional', 0],
  ['jugar-a-un-videojuego', 'Jugar a un videojuego', 'Hobbies', 20, 'optional', 0],
  ['continuar-una-serie-empezada', 'Continuar una serie empezada', 'Hobbies', 20, 'optional', 0],
  [
    'descubrir-nuevas-series-y-peliculas',
    'Descubrir nuevas series y películas',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['organizar-mi-cuenta-de-trakt', 'Organizar mi cuenta de Trakt', 'Hobbies', 20, 'optional', 0],
  [
    'experimentar-con-mi-estetica-alternativa',
    'Experimentar con mi estética alternativa',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['personalizar-mis-espacios', 'Personalizar mis espacios', 'Hobbies', 20, 'optional', 0],
  ['aprender-sobre-mis-plantas', 'Aprender sobre mis plantas', 'Hobbies', 20, 'optional', 0],
  ['propagar-plantas', 'Propagar plantas', 'Hobbies', 20, 'optional', 0],
  ['trasplantar-plantas', 'Trasplantar plantas', 'Hobbies', 20, 'optional', 0],
  ['disenar-rincones-verdes', 'Diseñar rincones verdes', 'Hobbies', 20, 'optional', 0],
  [
    'desarrollar-mi-aplicacion-personal',
    'Desarrollar mi aplicación personal',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'aprender-a-escribir-mejores-prompts',
    'Aprender a escribir mejores prompts',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['crear-aplicaciones-con-ia', 'Crear aplicaciones con IA', 'Hobbies', 20, 'optional', 0],
  [
    'aprender-automatizaciones-con-ia',
    'Aprender automatizaciones con IA',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'aprender-conceptos-de-programacion',
    'Aprender conceptos de programación',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'explorar-herramientas-digitales-de-productividad',
    'Explorar herramientas digitales de productividad',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'realizar-pequenos-proyectos-tecnologicos',
    'Realizar pequeños proyectos tecnológicos',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'investigar-novedades-tecnologicas',
    'Investigar novedades tecnológicas',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'explorar-modulos-de-odoo-que-no-domino',
    'Explorar módulos de Odoo que no domino',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'practicar-configuraciones-en-una-base-de-pruebas',
    'Practicar configuraciones en una base de pruebas',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'estudiar-novedades-de-nuevas-versiones',
    'Estudiar novedades de nuevas versiones',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'realizar-ejercicios-de-flujos-funcionales',
    'Realizar ejercicios de flujos funcionales',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'profundizar-en-contabilidad-y-fiscalidad',
    'Profundizar en contabilidad y fiscalidad',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'aprender-automatizaciones-de-odoo',
    'Aprender automatizaciones de Odoo',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['aprender-odoo-studio', 'Aprender Odoo Studio', 'Hobbies', 20, 'optional', 0],
  ['estudiar-integraciones-y-api', 'Estudiar integraciones y API', 'Hobbies', 20, 'optional', 0],
  ['explorar-modulos-de-oca', 'Explorar módulos de OCA', 'Hobbies', 20, 'optional', 0],
  [
    'preparar-certificaciones-de-odoo',
    'Preparar certificaciones de Odoo',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['leer-documentacion-funcional', 'Leer documentación funcional', 'Hobbies', 20, 'optional', 0],
  [
    'crear-mi-propia-base-de-conocimiento',
    'Crear mi propia base de conocimiento',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'aprender-metodologias-de-gestion-de-proyectos',
    'Aprender metodologías de gestión de proyectos',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'mejorar-la-planificacion-y-estimacion',
    'Mejorar la planificación y estimación',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'estudiar-tecnicas-de-toma-de-requisitos',
    'Estudiar técnicas de toma de requisitos',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'mejorar-la-comunicacion-con-clientes',
    'Mejorar la comunicación con clientes',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'aprender-tecnicas-de-negociacion',
    'Aprender técnicas de negociación',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'desarrollar-habilidades-de-liderazgo',
    'Desarrollar habilidades de liderazgo',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['aprender-gestion-de-riesgos', 'Aprender gestión de riesgos', 'Hobbies', 20, 'optional', 0],
  [
    'mejorar-mis-conocimientos-de-negocio',
    'Mejorar mis conocimientos de negocio',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'practicar-presentaciones-y-formaciones',
    'Practicar presentaciones y formaciones',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['actualizar-mi-cv-y-linkedin', 'Actualizar mi CV y LinkedIn', 'Hobbies', 20, 'optional', 0],
  [
    'explorar-oportunidades-profesionales',
    'Explorar oportunidades profesionales',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['aprender-historia-de-espana', 'Aprender historia de España', 'Hobbies', 20, 'optional', 0],
  ['aprender-historia-universal', 'Aprender historia universal', 'Hobbies', 20, 'optional', 0],
  [
    'aprender-sobre-las-culturas-y-lenguas-de-espana',
    'Aprender sobre las culturas y lenguas de España',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  [
    'investigar-temas-que-despierten-mi-curiosidad',
    'Investigar temas que despierten mi curiosidad',
    'Hobbies',
    20,
    'optional',
    0,
  ],
  ['visitar-museos-y-exposiciones', 'Visitar museos y exposiciones', 'Hobbies', 60, 'optional', 0],
  [
    'descubrir-actividades-culturales',
    'Descubrir actividades culturales',
    'Hobbies',
    60,
    'optional',
    0,
  ],
  ['dar-paseos-por-la-naturaleza', 'Dar paseos por la naturaleza', 'Hobbies', 60, 'optional', 0],
  ['descubrir-lugares-nuevos', 'Descubrir lugares nuevos', 'Hobbies', 60, 'optional', 0],
  ['explorar-tiendas-curiosas', 'Explorar tiendas curiosas', 'Hobbies', 60, 'optional', 0],
  [
    'cocinar-una-receta-nueva-por-placer',
    'Cocinar una receta nueva por placer',
    'Hobbies',
    60,
    'optional',
    0,
  ],
  [
    'disfrutar-de-un-cafe-fuera-de-casa',
    'Disfrutar de un café fuera de casa',
    'Hobbies',
    60,
    'optional',
    0,
  ],
  ['ver-documentales', 'Ver documentales', 'Hobbies', 60, 'optional', 0],
  ['ver-una-pelicula', 'Ver una película', 'Hobbies', 100, 'optional', 0],
  [
    'revisar-los-movimientos-bancarios',
    'Revisar los movimientos bancarios',
    'Finanzas',
    5,
    'habitual',
    1,
  ],
  ['revisar-mis-saldos', 'Revisar mis saldos', 'Finanzas', 5, 'habitual', 1],
  ['registrar-mis-gastos', 'Registrar mis gastos', 'Finanzas', 10, 'periodic', 7],
  [
    'preparar-la-recarga-semanal-de-revolut',
    'Preparar la recarga semanal de Revolut',
    'Finanzas',
    10,
    'periodic',
    7,
  ],
  [
    'mantener-una-lista-de-cosas-que-necesito',
    'Mantener una lista de cosas que necesito',
    'Finanzas',
    10,
    'periodic',
    7,
  ],
  [
    'mantener-una-lista-de-caprichos',
    'Mantener una lista de caprichos',
    'Finanzas',
    10,
    'periodic',
    7,
  ],
  ['revisar-mis-suscripciones', 'Revisar mis suscripciones', 'Finanzas', 15, 'periodic', 30],
  [
    'revisar-mi-colchon-de-emergencia',
    'Revisar mi colchón de emergencia',
    'Finanzas',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-mis-objetivos-de-ahorro',
    'Revisar mis objetivos de ahorro',
    'Finanzas',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-mis-prestamos-e-hipoteca',
    'Revisar mis préstamos e hipoteca',
    'Finanzas',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-suscripciones-digitales',
    'Revisar suscripciones digitales',
    'Finanzas',
    15,
    'periodic',
    30,
  ],
  [
    'planificar-las-comidas-de-la-semana',
    'Planificar las comidas de la semana',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'preparar-la-lista-de-la-compra',
    'Preparar la lista de la compra',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'revisar-los-alimentos-disponibles-en-casa',
    'Revisar los alimentos disponibles en casa',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'revisar-la-agenda-de-la-proxima-semana',
    'Revisar la agenda de la próxima semana',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'revisar-compromisos-personales',
    'Revisar compromisos personales',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'elegir-prioridades-semanales',
    'Elegir prioridades semanales',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'reservar-tiempo-para-mis-aficiones',
    'Reservar tiempo para mis aficiones',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'revisar-necesidades-de-limpieza-de-la-casa',
    'Revisar necesidades de limpieza de la casa',
    'Organización',
    15,
    'periodic',
    7,
  ],
  [
    'reservar-tiempo-para-descansar',
    'Reservar tiempo para descansar',
    'Organización',
    15,
    'periodic',
    7,
  ],
  ['hacer-la-compra', 'Hacer la compra', 'Organización', 45, 'periodic', 7],
  [
    'preparar-comidas-con-antelacion',
    'Preparar comidas con antelación',
    'Organización',
    45,
    'periodic',
    7,
  ],
  ['cocinar-recetas-saludables', 'Cocinar recetas saludables', 'Organización', 45, 'periodic', 7],
  [
    'limpiar-la-galeria-del-movil',
    'Limpiar la galería del móvil',
    'Organización',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-aplicaciones-que-no-utilizo',
    'Revisar aplicaciones que no utilizo',
    'Organización',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-los-objetivos-del-mes',
    'Revisar los objetivos del mes',
    'Organización',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-fechas-y-acontecimientos-importantes',
    'Revisar fechas y acontecimientos importantes',
    'Organización',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-mis-habitos-y-modificar-los-que-no-me-funcionan',
    'Revisar mis hábitos y modificar los que no me funcionan',
    'Organización',
    15,
    'periodic',
    30,
  ],
  [
    'revisar-nuevas-ideas-para-mi-aplicacion',
    'Revisar nuevas ideas para mi aplicación',
    'Organización',
    10,
    'optional',
    0,
  ],
  [
    'definir-objetivos-personales-a-corto-plazo',
    'Definir objetivos personales a corto plazo',
    'Organización',
    10,
    'optional',
    0,
  ],
  [
    'definir-objetivos-personales-a-largo-plazo',
    'Definir objetivos personales a largo plazo',
    'Organización',
    10,
    'optional',
    0,
  ],
  [
    'dividir-objetivos-en-pequenos-pasos',
    'Dividir objetivos en pequeños pasos',
    'Organización',
    10,
    'optional',
    0,
  ],
  ['revisar-mensajes-personales', 'Revisar mensajes personales', 'Organización', 10, 'optional', 0],
  [
    'mirar-redes-sociales-durante-un-rato-limitado',
    'Mirar redes sociales durante un rato limitado',
    'Organización',
    10,
    'optional',
    0,
  ],
  [
    'establecer-prioridades-del-dia',
    'Establecer prioridades del día',
    'Organización',
    10,
    'optional',
    0,
  ],
  ['preparar-la-maleta', 'Preparar la maleta', 'Organización', 20, 'conditional', 0],
  [
    'deshacer-la-maleta-al-volver',
    'Deshacer la maleta al volver',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'organizar-desplazamientos-entre-valladolid-y-mataro',
    'Organizar desplazamientos entre Valladolid y Mataró',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'organizar-el-cuidado-de-los-animales',
    'Organizar el cuidado de los animales',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'dejar-la-casa-recogida-antes-de-salir',
    'Dejar la casa recogida antes de salir',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'revisar-alimentos-que-puedan-caducar',
    'Revisar alimentos que puedan caducar',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'revisar-el-tiempo-antes-de-viajar',
    'Revisar el tiempo antes de viajar',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'adaptar-mis-rutinas-a-la-ubicacion',
    'Adaptar mis rutinas a la ubicación',
    'Organización',
    20,
    'conditional',
    0,
  ],
  [
    'prepararme-con-antelacion-para-compromisos',
    'Prepararme con antelación para compromisos',
    'Organización',
    20,
    'conditional',
    0,
  ],
];
// El planificador ya resuelve estas decisiones; conservar sus claves históricas.
const retiredPlanningActivityKeys = new Set([
  'reservar-tiempo-para-mis-aficiones',
  'reservar-tiempo-para-descansar',
  'revisar-necesidades-de-limpieza-de-la-casa',
  'mirar-redes-sociales-durante-un-rato-limitado',
  'planificar-las-comidas-de-la-semana',
  'establecer-prioridades-del-dia',
]);
const auditActivityAdditions = [
  [
    "dibujar-un-objeto",
    "Dibujar un objeto cotidiano",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "experimentar-con-pintura",
    "Experimentar con una técnica de pintura",
    "Hobbies",
    30,
    "optional",
    0
  ],
  [
    "fotografia-urbana",
    "Practicar fotografía urbana",
    "Hobbies",
    45,
    "optional",
    0
  ],
  [
    "editar-fotografias",
    "Experimentar con la edición fotográfica",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "explorar-manualidades",
    "Descubrir una técnica de manualidades o bricolaje",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "escritura-creativa",
    "Escribir un relato breve",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "experimentar-maquillaje",
    "Experimentar con un maquillaje diferente",
    "Hobbies",
    25,
    "optional",
    0
  ],
  [
    "combinar-ropa",
    "Crear nuevas combinaciones de ropa",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "respiracion-consciente",
    "Practicar respiración consciente",
    "Hobbies",
    5,
    "optional",
    0
  ],
  [
    "juego-logica",
    "Resolver un juego de lógica o estrategia",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "investigar-curiosidad-cientifica",
    "Investigar una curiosidad científica",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "descubrir-gastronomia",
    "Investigar una tradición gastronómica",
    "Hobbies",
    20,
    "optional",
    0
  ],
  [
    "exploracion-urbana",
    "Explorar un rincón desconocido de la ciudad",
    "Hobbies",
    60,
    "optional",
    0
  ],
  [
    "visitar-mercadillo",
    "Visitar un mercadillo o tienda de segunda mano",
    "Hobbies",
    60,
    "optional",
    0
  ],
  [
    "explorar-musica-instrumental",
    "Descubrir música instrumental",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "practicar-canto",
    "Practicar canto",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "buscar-eventos-siete-dias",
    "Buscar eventos interesantes para los próximos siete días",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "descubrir-aficion-nueva",
    "Investigar una afición que nunca he probado",
    "Hobbies",
    15,
    "optional",
    0
  ],
  [
    "preparar-ambiente-agradable",
    "Preparar un ambiente agradable en casa",
    "Hobbies",
    10,
    "optional",
    0
  ],
  [
    "revisar-botiquin",
    "Revisar el botiquín y las caducidades",
    "Casa",
    15,
    "periodic",
    90
  ],
  [
    "limpiar-bolsos-mochilas",
    "Limpiar un bolso o mochila",
    "Casa",
    15,
    "periodic",
    30
  ],
  [
    "limpiar-dispositivos",
    "Limpiar dispositivos electrónicos",
    "Casa",
    10,
    "periodic",
    30
  ],
  [
    "limpiar-coche",
    "Limpiar el coche",
    "Casa",
    30,
    "periodic",
    30
  ],
  [
    "revisar-neumaticos",
    "Comprobar presión y estado de los neumáticos",
    "Casa",
    15,
    "periodic",
    30
  ],
  [
    "revisar-calefaccion",
    "Revisar el funcionamiento de la calefacción",
    "Casa",
    10,
    "periodic",
    90
  ],
  [
    "revisar-cejas",
    "Cuidar las cejas",
    "Salud",
    10,
    "periodic",
    14
  ],
  [
    "automasaje",
    "Darme un automasaje",
    "Salud",
    15,
    "optional",
    0
  ],
  [
    "movilidad-estiramientos",
    "Hacer movilidad y estiramientos suaves",
    "Salud",
    15,
    "optional",
    0
  ],
  [
    "revisar-caducidad-documentos",
    "Revisar documentación y fechas de caducidad",
    "Organización",
    15,
    "periodic",
    90
  ],
  [
    "preparar-regalos-cumpleanos",
    "Revisar próximos cumpleaños y preparar regalos",
    "Organización",
    15,
    "optional",
    0
  ],
  [
    "revisar-viajes-reservas",
    "Revisar viajes y próximas reservas",
    "Organización",
    15,
    "optional",
    0
  ]
];
const opportunityCatalog = [...auditActivityAdditions, ...legacyOpportunityCatalog.filter(x => !retiredRoomActivityKeys.has(x[0]) && !retiredPlanningActivityKeys.has(x[0])), ...reviewedRoomActivities.filter(x => !pendingRoomActivityKeys.has(x[0]) && !integratedRoomActivityKeys.has(x[0]))];
function availableGap(p, d, n) {
  let blocks = [
    ...googleBlocks(d),
    ...(p?.items || [])
      .filter((i) => i.status === 'pending' && !i.unscheduled && !i.run)
      .map((i) => ({ start: i.start, end: i.end })),
  ];
  if (blocks.some((e) => e.start <= n && e.end > n)) return 0;
  return Math.max(
    0,
    Math.min(
      p?.end ?? parseClock(dayPreferences(d).end),
      ...blocks.filter((e) => e.start > n).map((e) => e.start)
    ) - n
  );
}

// Temas de aprendizaje del catálogo existente; no añaden obligaciones ni frecuencias.
const learningTopics = {
  catalan: ['aprender-vocabulario-en-catalan','aprender-expresiones-coloquiales-en-catalan','leer-textos-en-catalan','escuchar-contenido-en-catalan','escribir-mensajes-en-catalan','repasar-conocimientos-anteriores-de-catalan','practicar-conversaciones-cotidianas-en-catalan'],
  english: ['leer-textos-en-ingles','ver-videos-en-ingles','escuchar-podcasts-en-ingles','practicar-gramatica-inglesa','practicar-comprension-oral-en-ingles','escribir-pequenos-textos-en-ingles','preparar-conversaciones-reales-en-ingles'],
  ai: ['descubrir-herramientas-de-inteligencia-artificial','aprender-a-utilizar-mejor-chatgpt','aprender-a-utilizar-mejor-claude','aprender-a-escribir-mejores-prompts','crear-aplicaciones-con-ia','aprender-automatizaciones-con-ia'],
  technology: ['desarrollar-mi-aplicacion-personal','aprender-conceptos-de-programacion','explorar-herramientas-digitales-de-productividad','realizar-pequenos-proyectos-tecnologicos','investigar-novedades-tecnologicas'],
  odoo: ['explorar-modulos-de-odoo-que-no-domino','practicar-configuraciones-en-una-base-de-pruebas','estudiar-novedades-de-nuevas-versiones','realizar-ejercicios-de-flujos-funcionales','profundizar-en-contabilidad-y-fiscalidad','aprender-automatizaciones-de-odoo','aprender-odoo-studio','estudiar-integraciones-y-api','explorar-modulos-de-oca','preparar-certificaciones-de-odoo','leer-documentacion-funcional'],
  projects: ['crear-mi-propia-base-de-conocimiento','aprender-metodologias-de-gestion-de-proyectos','mejorar-la-planificacion-y-estimacion','estudiar-tecnicas-de-toma-de-requisitos','mejorar-la-comunicacion-con-clientes','aprender-tecnicas-de-negociacion','desarrollar-habilidades-de-liderazgo','aprender-gestion-de-riesgos','mejorar-mis-conocimientos-de-negocio','practicar-presentaciones-y-formaciones'],
  culture: ['aprender-historia-de-espana','aprender-historia-universal','aprender-sobre-las-culturas-y-lenguas-de-espana','investigar-temas-que-despierten-mi-curiosidad'],
  plants: ['aprender-sobre-mis-plantas','disenar-rincones-verdes'],
  vocabulary: ['aprender-vocabulario-cotidiano','aprender-vocabulario-profesional','repasar-vocabulario-aprendido'],
};
const learningTopicByKey = new Map(Object.entries(learningTopics).flatMap(([topic,keys])=>keys.map(key=>[key,topic])));
const learningTopicByName = new Map(opportunityCatalog.filter(x=>learningTopicByKey.has(x[0]))
  .map(x=>[x[1].toLowerCase(),learningTopicByKey.get(x[0])]));

// El índice del tema usa solo realizaciones reales; no cuenta las propuestas futuras o pendientes.
// La formación profesional es una preferencia de los huecos laborables, no trabajo efectivo.
function professionalLearningPreference(activity,date) {
  const topic=learningTopicByKey.get(activity[0]);
  if(!['odoo','projects'].includes(topic))return 0;
  if(s.activityPrefs?.[activity[0]]?.priority==='alta')return 0;
  return dayPreferences(date).workToday?30:-100;
}

function learningTopicBonus(activity,date) {
  const topic=learningTopicByKey.get(activity[0]);
  if(!topic)return 0;
  return withOpportunityHistory(date,()=>{
    const last=opportunityHistoryScope.learning.get(topic);
    const age=last?Math.max(0,Math.round((Date.parse(date)-Date.parse(last))/86400000)):null;
    // Un tema sin historial recibe una oportunidad inicial, no una urgencia ficticia.
    return age===null?75:Math.min(120,age*8);
  });
}

// Índices temporales de realizaciones, válidos solo durante una selección síncrona.
// Rellenar huecos añade propuestas pendientes, no modifica el historial completado.
let opportunityHistoryScope = null;
function withOpportunityHistory(date, callback) {
  if (opportunityHistoryScope?.date === date) return callback();
  const previous = opportunityHistoryScope;
  const preferences = dayPreferences(date);
  const context = preferences.context;
  const all = { keys: new Map(), names: new Map() };
  const home = { keys: new Map(), names: new Map() };
  const learning = new Map();
  const recent=new Set();
  const recorded=[...new Set([...Object.keys(s.dayPreferences||{}),...Object.keys(s.logs||{})])].filter(d=>d<date).sort();
  const remember = (map, key, completed) => {
    if (!map.has(key) || map.get(key) < completed) map.set(key, completed);
  };
  for (const task of s.tasks) {
    if (!task.done || !task.doneDate || task.doneDate > date) continue;
    const name = task.name.toLowerCase();
    const topic = learningTopicByKey.get(task.optionalKey) || learningTopicByName.get(name);
    if (topic) remember(learning, topic, task.doneDate);
    if (task.doneDate===date || task.doneDate===recorded.at(-1)) {
      if (topic) recent.add(topic);
      if (task.autoGap) recent.add(task.cat);
    }
    for (const index of (!task.optionalContext || task.optionalContext === context ? [all, home] : [all])) {
      if (task.optionalKey) remember(index.keys, task.optionalKey, task.doneDate);
      if (task.leisureKey) remember(index.keys, task.leisureKey, task.doneDate);
      remember(index.names, name, task.doneDate);
    }
  }
  opportunityHistoryScope = { date, preferences, all, home, learning, recent, recorded, homeDays: recordedHomeDays(date, context) };
  try { return callback(); }
  finally { opportunityHistoryScope = previous; }
}
function opportunityLast(x, d) {
  if (opportunityHistoryScope?.date === d) {
    const index = x[2] === 'Casa' ? opportunityHistoryScope.home : opportunityHistoryScope.all;
    const matches = [index.keys.get(x[0]), index.names.get(x[1].toLowerCase())];
    if (x[0] === 'guardar-ropa-en-el-armario') matches.push(index.keys.get('guardar-la-colada'));
    return matches.filter(Boolean).sort().at(-1);
  }
  let l = dayPreferences(d);
  let all = s.tasks
    .filter(
      (t) =>
        t.done &&
        (t.optionalKey === x[0] || t.leisureKey === x[0] || t.name.toLowerCase() === x[1].toLowerCase() ||
          (x[0] === 'guardar-ropa-en-el-armario' && t.optionalKey === 'guardar-la-colada')) &&
        (x[2] !== 'Casa' || !t.optionalContext || t.optionalContext === l.context)
    )
    .map((t) => t.doneDate)
    .filter((v) => v && v <= d)
    .sort();
  return all.at(-1);
}
// Solo cuentan las estancias registradas; una ausencia no crea deuda.
function recordedHomeDays(date, context) {
  const dates = new Set([...Object.keys(s.dayPreferences || {}), ...Object.keys(s.logs || {}), date]);
  return [...dates].filter(d => d <= date && (d === date ? context :
    s.logs?.[d]?.morning?.context || s.dayPreferences?.[d]?.context) === context).sort();
}
function domesticWaitingDays(activity, date) {
  const last = opportunityLast(activity, date);
  const days = opportunityHistoryScope?.date === date ? opportunityHistoryScope.homeDays :
    recordedHomeDays(date, dayPreferences(date).context);
  return days.filter(d => !last || d > last).length;
}
// Distribuye las primeras propuestas periódicas por fechas estables, sin inventar historial.
// Las necesidades frecuentes, los requisitos vencidos y las prioridades altas no esperan.
function domesticFirstProposalReady(activity, date, catalog) {
  const [key, , category, , type, frequency] = activity;
  if (category !== 'Casa' || type !== 'periodic' || frequency <= 3 ||
      homeCareActivity(key) || s.activityPrefs?.[key]?.priority === 'alta' ||
      opportunityLast(activity, date) || floorPredecessorDue(key, date, catalog) ||
      surfacePredecessorDue(key, date, catalog) ||
      (typeof domesticWaitingDays === 'function' && domesticWaitingDays(activity,date) >= 7)) return true;
  const cycle = Math.min(7, Math.max(2, Math.ceil(frequency / 3)));
  const dayIndex = Math.floor(Date.parse(date + 'T00:00:00Z') / 86400000);
  const phase = Math.floor(opportunityRandom(key) * cycle);
  return ((dayIndex % cycle) + cycle) % cycle === phase;
}
function opportunityAge(x, d) {
  let last = opportunityLast(x, d);
  return last
    ? Math.max(0, Math.round((new Date(d + 'T12:00:00') - new Date(last + 'T12:00:00')) / 86400000))
    : null;
}
function opportunityRandom(key) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// El peso crece cada día, con incrementos menores a largo plazo y sin fecha obligatoria.
function hobbyHistoryBonus(age) {
  if (age===null) return 30;
  const days=Math.max(0,age);
  return 300*days/(days+28);
}
// La espera se mide en jornadas registradas, sin atribuir días de ausencia a la casa.
function varietyBonus(activity,date) {
  const scope=opportunityHistoryScope;
  const [key,,category,,type]=activity;
  if (category==='Casa' || !scope?.rotation || scope.date!==date || type==='conditional' || type==='habitual' ||
      s.activityPrefs?.[key]?.priority || scope.preferences.priorities.includes(category) ||
      (typeof travelEssentialActivity==='function' && travelEssentialActivity(activity))) return 0;
  if (scope.rotation.has(key)) return scope.rotation.get(key);
  const last=opportunityLast(activity,date);
  // Casa ya tiene un cálculo propio por vivienda y frecuencia.
  const days=scope.recorded;
  const wait=days.filter(d=>d<date && (!last || d>last)).length;
  // El descanso puede repetirse aunque haya muchas aficiones sin estrenar.
  if (scope.recorded.length>=3 && ['descansar-sin-obligaciones','dedicarme-un-rato-sin-movil'].includes(key)) return 420;
  const topic=learningTopicByKey.get(key);
  const recent=scope.recent;
  const repeat=recent.has(category)?25:0;
  const sameTopic=topic && recent.has(topic)?55:0;
  const bonus=Math.min(360,Math.max(0,wait-2)*32)-repeat-sameTopic;
  scope.rotation.set(key,bonus);
  return bonus;
}
function opportunityScore(x, d) {
  const rotation=typeof varietyBonus==='function'?varietyBonus(x,d):0;
  let age = opportunityAge(x, d),
    p = s.activityPrefs?.[x[0]]?.priority,
    base =
      p === 'alta'
        ? 600
        : p === 'media'
          ? 350
          : p === 'baja'
            ? 100
            : x[4] === 'habitual'
              ? 500
              : x[4] === 'priority'
                ? 350
                : x[4] === 'periodic'
                  ? 200
                  : 100;
  if (x[4] === 'conditional') return 100000;
  // La preferencia del ritual orienta las propuestas de los huecos, tras las dependencias.
  const dayPriority = dayPreferences(d).priorities.includes(x[2]) ? 150 : 0;
  const homeDays = x[2] === 'Casa' && typeof domesticWaitingDays === 'function'
    ? domesticWaitingDays(x,d) : 0;
  const waitingBonus = Math.min(500, Math.max(0, homeDays - 1) * 35);
  if (x[2] === 'Casa' && Number(x[5]) > 0 && !(typeof isCollaborativeDwelling === 'function' && isCollaborativeDwelling(dayPreferences(d).context))) {
    const freq = Number(x[5]);
    // Sin historial, valorar la espera real en casa sin inventar una fecha de realización.
    const waiting = age === null && homeDays >= 7 && homeDays - 1 > freq ? homeDays - 1 : age;
    const late = Math.max(0, (waiting ?? 0) - freq);
    return rotation + dayPriority + waitingBonus + Math.min(
      800,
      base + Math.min(450, late * 25 + Math.floor((late / freq) * 100)) + (waiting === null ? 30 : 0)
    );
  }
  const learningBonus = x[2] === 'Hobbies' && typeof learningTopicBonus === 'function' ? learningTopicBonus(x,d) : 0;
  const professionalPreference = x[2] === 'Hobbies' && typeof professionalLearningPreference === 'function'
    ? professionalLearningPreference(x,d) : 0;
  return rotation + dayPriority + base + waitingBonus +
    (x[2]==='Hobbies' ? hobbyHistoryBonus(age) :
      Math.min(90, age === null ? 30 : x[2] === 'Casa' ? 0 : Math.max(0, age) * 3)) +
    learningBonus + professionalPreference;
}
function domesticRoom(x) {
  if (x[2] !== 'Casa') return '';
  let k = x[0];
  const explicitRoom = k.split('-')[0];
  if (['cocina','salon','dormitorio','vestidor','bano','entrada','despacho','cagadero'].includes(explicitRoom)) return explicitRoom;
  if (/arenero|arena-completamente|comederos|comida-y-agua/.test(k)) return '';
  if (/cagadero/.test(k)) return 'cagadero';
  if (/despacho|cables-y-cargadores/.test(k)) return 'despacho';
  if (/vestidor|armario/.test(k)) return 'vestidor';
  if (/entrada/.test(k)) return 'entrada';
  if (/dormitorio|mesillas|sabanas/.test(k)) return 'dormitorio';
  if (/bano|lavabo|inodoro|toallas|ducha|cosmeticos/.test(k)) return 'bano';
  if (
    /cocina|escurridor|platos|fregadero|encimeras|vitroceramica|microondas|nevera|despensa|electrodomesticos/.test(
      k
    )
  )
    return 'cocina';
  if (/salon|cojines|^recoger-la-mesa$/.test(k)) return 'salon';
  return '';
}
// La habitación se deduce de la actividad inmediata, nunca de una ubicación física medida.
function recentDomesticRoom(plan, date, minute) {
  if (!plan || dayPreferences(date).context !== 'Valladolid') return '';
  const previous = plan.items.filter((item) => !item.unscheduled && item.status !== 'skipped' &&
    Number.isFinite(item.end) && item.end <= minute && minute - item.end <= 5)
    .sort((a,b) => b.end - a.end)[0];
  if (!previous) return '';
  const task = s.tasks.find((entry) => entry.id === previous.taskId);
  if (!task || (task.optionalContext && task.optionalContext !== dayPreferences(date).context)) return '';
  if (task.routineKey?.endsWith(':kitchen')) return 'cocina';
  return domesticRoom([task.optionalKey || '', task.name, task.cat]);
}

// Agrupa únicamente tareas de prioridad comparable; no desplaza dependencias ni urgencias.
function clusteredOpportunity(choices, date, room, priorities) {
  const preferred = choices[0];
  if (!preferred || !room || preferred[4] === 'conditional') return null;
  const tier = opportunityTier(preferred, priorities);
  const score = opportunityScore(preferred, date);
  return choices.find((candidate) => candidate[4] !== 'conditional' &&
    domesticRoom(candidate) === room && opportunityTier(candidate, priorities) === tier &&
    opportunityScore(candidate, date) >= score - 75) || null;
}
function domesticFocus(d) {
  if (dayPreferences(d).context !== 'Valladolid') return '';
  let rooms = [
      'salon',
      'cocina',
      'dormitorio',
      'bano',
      'entrada',
      'vestidor',
      'despacho',
      'cagadero',
    ],
    scores = rooms.map((r) => ({ r, score: 0, last: '' }));
  for (let x of activityCatalog()) {
    let r = domesticRoom(x),
      f = Number(x[5]);
    if (!r || f <= 1 || s.optionalDisabled?.includes(x[0])) continue;
    let v = scores.find((z) => z.r === r),
      last = opportunityLast(x, d),
      age = opportunityAge(x, d);
    if (last && last < d && last > v.last) v.last = last;
    if (age === null || age >= f) v.score = Math.max(v.score, age === null ? 1 : age / f);
  }
  let offset = Math.floor(Date.parse(d) / 86400000) % rooms.length;
  return (
    scores
      .filter((v) => v.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score ||
          a.last.localeCompare(b.last) ||
          ((rooms.indexOf(a.r) - offset + 8) % 8) - ((rooms.indexOf(b.r) - offset + 8) % 8)
      )[0]?.r || ''
  );
}
// Las áreas del ritual ordenan los huecos antes que la frecuencia y la variedad.
function opportunityTier(activity, priorities) {
  if (activity[4] === 'conditional') return 2;
  return priorities.includes(activity[2]) ? 1 : 0;
}
function rankOpportunities(choices, d, seed) {
  return withOpportunityHistory(d, () => rankIndexedOpportunities(choices, d, seed));
}
function rankIndexedOpportunities(choices, d, seed) {
  const focus = domesticFocus(d);
  const priorities = dayPreferences(d).priorities;
  let scores = choices.map((x) => ({
    x,
    tier: opportunityTier(x, priorities),
    score:
      opportunityScore(x, d) +
      (focus && domesticRoom(x) === focus && Number(x[5]) > 1 ? 80 : 0) +
      opportunityRandom(d + ':' + seed + ':' + x[0]) * 9,
  }));
  return scores.sort((a, b) => b.tier - a.tier || b.score - a.score).map((v) => v.x);
}
function opportunityReason(x, d) {
  let age = opportunityAge(x, d);
  return x[4] === 'conditional'
    ? 'Siguiente paso disponible'
    : age === null
      ? 'Sin registro anterior'
      : age === 0
        ? 'Realizada hoy'
        : age === 1
          ? 'Última vez: ayer'
          : 'Última vez: hace ' + age + ' días';
}
// Minutos que deben transcurrir desde el final real de la fase anterior.
const laundryDependencies = {
  'tender-la-ropa': { previous: 'poner-una-lavadora', delay: 60 },
  'recoger-la-ropa-seca': { previous: 'tender-la-ropa', delay: 1440 },
  'guardar-la-colada': { previous: 'recoger-la-ropa-seca', delay: 0 },

  'poner-secadora-y-tender': {previous:'poner-una-lavadora',delay:60},
  'vaciar-secadora': {previous:'poner-secadora',delay:120},

  'doblar-la-colada': {previous:'recoger-la-ropa-seca',delay:0},
};
function laundryState(d) {
  let ctx = dayPreferences(d).context,
    rows = s.tasks
      .filter(
        (t) =>
          t.done &&
          t.doneDate &&
          t.doneDate <= d &&
          t.optionalContext === ctx &&
          (t.optionalKey === 'poner-una-lavadora' || Object.hasOwn(laundryDependencies, t.optionalKey))
      )
      .map((t) => {
        let p = s.plans?.[t.doneDate],
          i = p?.items.find((i) => i.taskId === t.id && i.status === 'done');
        return { key: t.optionalKey, date: t.doneDate, end: i?.end ?? t.manualEnd ?? 0, mode:t.laundryDryingMode, type:t.laundryType, rack:t.laundryRack, dryDelay:t.laundryDryDelay, id:t.id };
      })
      .sort((a, b) => a.date.localeCompare(b.date) || a.end - b.end);
  const last=rows.at(-1);
  if(!last)return last;
  const wash=rows.findLast(r=>r.key==='poner-una-lavadora');
  if(wash?.mode){last.mode=wash.mode;last.type=wash.type;const mixed=rows.findLast(r=>r.key==='poner-secadora-y-tender'&&(r.date>wash.date||r.date===wash.date&&r.end>=wash.end));if(mixed)last.airReady={date:mixed.date,end:mixed.end,delay:mixed.dryDelay};}
  return last;
}
function laundryNextPhase(last) {
  if(!last)return null;
  if(!last.mode)return ({'poner-una-lavadora':'tender-la-ropa','tender-la-ropa':'recoger-la-ropa-seca','recoger-la-ropa-seca':'guardar-la-colada'})[last.key]||null;
  return ({'poner-una-lavadora':last.mode==='dryer'?'vaciar-secadora':last.mode==='mixed'?'poner-secadora-y-tender':'tender-la-ropa','tender-la-ropa':'recoger-la-ropa-seca','poner-secadora':'vaciar-secadora','poner-secadora-y-tender':'vaciar-secadora','vaciar-secadora':last.mode==='mixed'?'recoger-la-ropa-seca':'doblar-la-colada','recoger-la-ropa-seca':'doblar-la-colada','doblar-la-colada':'guardar-la-colada'})[last.key]||null;
}
function laundryEarliest(key, date, last = laundryState(date)) {
  const rule = Object.hasOwn(laundryDependencies, key) ? laundryDependencies[key] : null;
  if (!rule || !last || laundryNextPhase(last)!==key) return null;
  if(key==='recoger-la-ropa-seca'&&last.mode==='mixed'&&last.airReady){const elapsed=(Date.parse(date)-Date.parse(last.airReady.date))/86400000;return Math.max(0,last.airReady.end+(last.airReady.delay||1440)-elapsed*1440,last.end-(Date.parse(date)-Date.parse(last.date))/86400000*1440);}
  const elapsedDays = (Date.parse(date) - Date.parse(last.date)) / 86400000;
  return Math.max(0, last.end + (key==='vaciar-secadora'&&last.key==='poner-una-lavadora'?180:key==='recoger-la-ropa-seca'?(last.dryDelay||1440):rule.delay) - elapsedDays * 1440);
}
function laundryReady(x, d, n) {
  if(x[0]==='planchar-ropa-pendiente') return !!(s.laundryIroning?.[dayPreferences(d).context]);
  const earliest = laundryEarliest(x[0], d);
  return earliest !== null && n >= earliest;
}
// Guardar una colada recogida cubre también el mantenimiento diario del armario.
// No bloquea el orden habitual mientras la ropa todavía está lavándose o secándose.
function laundryCoversWardrobe(date) {
  const context = dayPreferences(date).context;
  if (s.optionalDisabled?.includes('guardar-la-colada')) return false;
  return ['recoger-la-ropa-seca','doblar-la-colada'].includes(laundryState(date)?.key) ||
    s.tasks.some((task) => !task.done && task.optionalKey === 'guardar-la-colada' &&
      task.optionalContext === context && (task.date || date) <= date);
}

function laundryTaskReady(task, date, minute) {
  if(task?.optionalKey==='planchar-ropa-pendiente') return !!s.laundryIroning?.[task.optionalContext] && task.optionalContext===dayPreferences(date).context;
  if (!Object.hasOwn(laundryDependencies, task?.optionalKey)) return true;
  return task.optionalContext === dayPreferences(date).context &&
    laundryReady([task.optionalKey], date, minute);
}
function equivalentActivity(x, t) {
  if(x[0]==='revisar-el-estado-de-las-plantas'&&['revisar-la-humedad-de-la-tierra-de-las-plantas','regar-las-plantas-que-lo-necesiten','limpiar-las-hojas-de-las-plantas'].includes(t.optionalKey)&&!t.done&&(t.continuation||t.carryContinuation))return true;
  if (t.optionalKey === x[0] || t.leisureKey === x[0] || t.name.toLowerCase() === x[1].toLowerCase()) return true;
  let k = t.routineKey?.split(':').at(-1);
  return (
    ((k === 'morning' || k?.startsWith('pet')) &&
      x[0] === 'revisar-comida-y-agua-de-los-animales') ||
    (k === 'read' &&
      [
        'leer-en-el-kindle',
        'leer-libros-fisicos',
        'avanzar-en-mi-lectura-compartida-con-una-amiga',
      ].includes(x[0])) ||
    ((k === 'finance' ||
      ['revisar-los-movimientos-bancarios', 'revisar-mis-saldos'].includes(t.optionalKey)) &&
      ['revisar-los-movimientos-bancarios', 'revisar-mis-saldos'].includes(x[0])) ||
    (k === 'kitchen' && x[0] === 'fregar-los-platos') ||
    (k === 'morning' &&
      [
        'beber-un-vaso-de-agua',
        'cepillar-y-desenredar-el-pelo',
        'ventilar-las-habitaciones',
      ].includes(x[0]))
  );
}

// El suelo debe estar aspirado o barrido en la misma ubicación y fecha.
const floorPrerequisites = {
  "fregar-el-suelo-de-la-cocina": "barrer-la-cocina",
  "fregar-el-suelo-del-salon": "aspirar-el-salon",
  "dormitorio-mop": "aspirar-el-dormitorio",
  "vestidor-mop": "aspirar-vestidor",
  "limpiar-el-suelo-del-bano": "bano-vacuum",
  "entrada-mop": "aspirar-entrada",
  "despacho-mop": "aspirar-despacho",
  "limpiar-suelo-cagadero": "cagadero-vacuum"
};
function floorReady(key, date, context) {
  const previous = floorPrerequisites[key];
  return !previous || s.tasks.some(t => t.done && t.doneDate === date && t.optionalKey === previous && t.optionalContext === context);
}
function floorTaskReady(task, date) {
  return floorReady(task?.optionalKey, date, task?.optionalContext || dayPreferences(date).context);
}
// Adelanta el aspirado cuando vence el fregado, aunque su frecuencia aún no se haya cumplido.
function floorPredecessorDue(key, date, catalog) {
  return Object.entries(floorPrerequisites).some(([mop, previous]) => {
    if (previous !== key || s.optionalDisabled?.includes(mop) || s.autoGapDismissed?.[date]?.includes(mop)) return false;
    const activity = catalog.find(x => x[0] === mop);
    if (!activity) return false;
    const last = opportunityLast(activity, date);
    return !last || (last !== date && datePlus(last, activity[5]) <= date);
  });
}

// Las superficies se despejan antes de limpiar. No obliga a reorganizar armarios o cajones.
const surfacePrerequisites = {
  "limpiar-encimeras": [
    "cocina-clear-counter"
  ],
  "cocina-clean-table": [
    "cocina-clear-table"
  ],
  "limpiar-el-fregadero": [
    "fregar-los-platos"
  ],
  "salon-clean-table": [
    "recoger-la-mesa"
  ],
  "salon-clean-pet-area": [
    "salon-clear-pet-area"
  ],
  "limpiar-el-lavabo": [
    "bano-clear-sink"
  ],
  "bano-clean-bin": [
    "bano-empty-bin"
  ],
  "entrada-clean-keys": [
    "entrada-clear-keys"
  ],
  "entrada-dust": [
    "entrada-clear-hall-unit",
    "entrada-clear-console"
  ],
  "despacho-clean-desk": [
    "despacho-clear-desk"
  ],
  "despacho-clean-bin": [
    "despacho-empty-bin"
  ],
  "vestidor-clean-chair": [
    "vestidor-clear-chair"
  ],
  "cagadero-vacuum": [
    "cagadero-shake-mats"
  ]
};
function domesticPrerequisiteKeys(key) {
  return [floorPrerequisites[key], ...(surfacePrerequisites[key] || [])].filter(Boolean);
}
function surfaceReady(key, date, context) {
  return (surfacePrerequisites[key] || []).every(previous => s.tasks.some(t =>
    t.done && t.doneDate === date && (!t.optionalContext || t.optionalContext === context) &&
    (t.optionalKey === previous || (previous === 'fregar-los-platos' && t.routineKey === 'routine:' + date + ':kitchen'))));
}
// Solo el planificador puede anticipar una dependencia ya reservada antes del hueco.
// La ejecución sigue exigiendo que se haya completado realmente.
function domesticReadyForSlot(key, date, context, plan, minute) {
  if (floorReady(key, date, context) && surfaceReady(key, date, context)) return true;
  if (!plan || !Number.isFinite(minute)) return false;
  const keys = domesticPrerequisiteKeys(key);
  return keys.every(previous => s.tasks.some(t => {
    const floor = floorPrerequisites[key] === previous;
    const matches = t.optionalKey === previous ||
      (!floor && previous === 'fregar-los-platos' && t.routineKey === 'routine:' + date + ':kitchen');
    if (!matches || (floor ? t.optionalContext !== context : t.optionalContext && t.optionalContext !== context)) return false;
    if (t.done) return t.doneDate === date;
    return plan.items.some(i => i.taskId === t.id && i.status === 'pending' &&
      !i.reservationOnly && !i.unscheduled && Number.isFinite(i.start) &&
      Number.isFinite(i.end) && i.end > i.start && i.end <= minute);
  }));
}
function surfaceTaskReady(task, date) {
  return surfaceReady(task?.optionalKey, date, task?.optionalContext || dayPreferences(date).context);
}
function surfacePredecessorDue(key, date, catalog) {
  return Object.entries(surfacePrerequisites).some(([clean, prerequisites]) => {
    if (!prerequisites.includes(key) || s.optionalDisabled?.includes(clean) || s.autoGapDismissed?.[date]?.includes(clean)) return false;
    const activity = catalog.find(x => x[0] === clean);
    if (!activity) return false;
    const last = opportunityLast(activity, date);
    // Si toca fregar, el aspirado puede necesitar otro paso previo ese mismo día.
    return !last || (last !== date && (datePlus(last, activity[5]) <= date ||
      floorPredecessorDue(clean, date, catalog)));
  });
}

// Solo se retiran propuestas automáticas sin ejecución, avance, prioridad ni referencias activas.
function removableDomesticProposal(task, plans, tasks) {
  if (!task || !task.autoGap || task.done || task.priority || task.continuation || task.carryContinuation || task.manualMinutes || task.doneDate || (retiredPlanningActivityKeys.has(task.optionalKey) && (task.keepDate || task.habitId || task.routineKey)) || !(retiredRoomActivityKeys.has(task.optionalKey) || retiredPlanningActivityKeys.has(task.optionalKey))) return false;
  if (tasks.some(other => other.continuation?.after === task.id)) return false;
  const items = Object.values(plans || {}).flatMap(plan => plan.items || []).filter(item => item.taskId === task.id);
  return items.length > 0 && items.every(item => item.status === 'pending' && !item.run && !item.actualSteps?.length && !item.actualPauses?.length && !item.deferUntil);
}
function retireDomesticProposals() {
  const ids = new Set(s.tasks.filter(task => removableDomesticProposal(task, s.plans, s.tasks)).map(task => task.id));
  if (!ids.size) return;
  for (const plan of Object.values(s.plans || {})) plan.items = plan.items.filter(item => !ids.has(item.taskId));
  s.tasks = s.tasks.filter(task => !ids.has(task.id));
}

// El colchón se aspira únicamente dentro del cambio de sábanas; nunca como misión aislada.
function mattressDue(date) {
  if(dayPreferences(date).context!=='Valladolid'||s.optionalDisabled?.includes('dormitorio-vacuum-mattress')) return false;
  const last=s.tasks.filter(t=>t.done&&t.doneDate<=date&&t.optionalContext==='Valladolid'&&(t.optionalKey==='dormitorio-vacuum-mattress'||t.mattressVacuumed===true)).map(t=>t.doneDate).sort().at(-1);
  return !last||datePlus(last,s.activityPrefs?.['dormitorio-vacuum-mattress']?.freq??90)<=date;
}
function sheetChangeSteps(duration,includeMattress) {
  const extra=includeMattress?10:0,base=Math.max(2,duration-extra),remove=Math.max(1,Math.floor(base/2));
  return [{name:'Retirar las sábanas sucias',mins:remove},...(includeMattress?[{name:'Aspirar el colchón sin sábanas',mins:10}]:[]),{name:'Poner las sábanas limpias',mins:Math.max(1,base-remove)}];
}

// Las necesidades de lavado se derivan de textiles retirados y no de otra tarea de lavado duplicada.
const textileLaundryTypes={'cambiar-las-sabanas':'sheets','cambiar-las-toallas':'towels','salon-wash-blankets':'household','bano-wash-mat':'household','salon-wash-curtains':'household','despacho-wash-curtains':'household','pet-textiles-for-wash':'pets'};
const laundryTypeNames={dark:'ropa oscura',white:'ropa blanca',color:'ropa de color',delicate:'ropa delicada',towels:'toallas',sheets:'sábanas',household:'textiles de casa',pets:'textiles de animales'};
function pendingTextileLaundry(date,context) {
  const consumed=new Set(s.tasks.filter(t=>t.done&&t.doneDate<=date&&t.optionalKey==='poner-una-lavadora'&&t.optionalContext===context).flatMap(t=>t.laundrySources||[]));
  return s.tasks.filter(t=>t.done&&t.doneDate<=date&&t.optionalContext===context&&textileLaundryTypes[t.optionalKey]&&!consumed.has(t.id)).sort((a,b)=>a.doneDate.localeCompare(b.doneDate));
}
function textileLaundryProposal(date,context) {
  const pending=pendingTextileLaundry(date,context),type=textileLaundryTypes[pending[0]?.optionalKey];
  return type?{type,sources:pending.filter(t=>textileLaundryTypes[t.optionalKey]===type).map(t=>t.id)}:null;
}

// Estimación prudente: días en la vivienda desde el último lavado de ropa, no peso real.
function laundryClothingEstimate(date,context) {
  const last=s.tasks.filter(t=>t.done&&t.doneDate<=date&&t.optionalKey==='poner-una-lavadora'&&t.optionalContext===context&&(!t.laundryType||['dark','white','color','delicate'].includes(t.laundryType))).map(t=>t.doneDate).sort().at(-1);
  if(!last) return 3;
  let count=0;
  for(let d=date;d>last&&count<7;d=datePlus(d,-1)) if(dayPreferences(d).context===context) count++;
  return count;
}
function laundryAttendanceSlot(plan,date,finish,occupied=[],mode='air') {
  return laundryAttendanceWindow(plan,date,finish,occupied,mode)!==null;
}
// Hueco provisional, sin crear una misión de secado antes del fin real del lavado.
function laundryAttendanceWindow(plan,date,finish,occupied=[],mode='air') {
  const delay=mode==='dryer'?180:60, attendance=mode==='mixed'?15:10;
  const cutoff=typeof homeTravelCutoff==='function'?homeTravelCutoff(date):undefined;
  const limit=Math.min(plan?.end??0,cutoff??Infinity);
  if(!plan||!Number.isFinite(finish)||finish+delay+attendance>limit) return null;
  const blocks=[...occupied,...googleBlocks(date).map(e=>[e.start,e.end]),...(plan.items||[]).filter(i=>i.kind==='fixed'&&!i.unscheduled&&i.status!=='skipped').map(i=>[i.start,i.end])];
  const ready=finish+delay;
  for(let at=ready;at+attendance<=Math.min(limit,ready+60);at++)
    if(!blocks.some(([a,b])=>a<at+attendance&&b>at)) return [at,at+attendance];
  return null;
}
function laundryStartAllowed(task,date,minute) {
  if(task?.optionalKey!=='poner-una-lavadora') return true;
  const last=laundryState(date);
  return task.optionalContext===dayPreferences(date).context&&(!last||last.key==='guardar-la-colada')&&(task.laundryDryingMode==='dryer'||!!laundryRackRecommendation(date))&&laundryAttendanceSlot(s.plans?.[date],date,minute+(task.mins||5),[],task.laundryDryingMode);
}
function assignLaundryType(task,type,date) {
  if(!task||task.done||task.optionalKey!=='poner-una-lavadora'||!Object.hasOwn(laundryTypeNames,type)) return false;
  if(Object.values(s.plans||{}).some(p=>p.items.some(i=>i.taskId===task.id&&i.run))) return false;
  task.laundryType=type;task.laundryDryingMode='air';task.laundryTypeManual=true;task.laundrySources=pendingTextileLaundry(date,task.optionalContext).filter(t=>textileLaundryTypes[t.optionalKey]===type).map(t=>t.id);task.name='Poner lavadora · '+laundryTypeNames[type];
  for(const p of Object.values(s.plans||{})) for(const i of p.items) if(i.taskId===task.id&&i.status==='pending') i.name=task.name;
  return true;
}

// La etiqueta de la prenda siempre prevalece. Sin confirmación se tiende.
function laundryDryingEligible(type) {return ['towels','sheets','household','pets'].includes(type);}
function laundryDryingAdvice(type,date) {
  if(typeof dwellingLaundryResource==='function' && dwellingLaundryResource(dayPreferences(date).context,'dryer')===false)return 'Tender en el interior.';
  if(!laundryDryingEligible(type))return 'Tender (secadora no recomendada para este tipo).';
  const weather=typeof weatherDay==='function'?weatherDay(date):null;
  if(!weather)return 'Tender o confirmar secadora según etiquetas; previsión no disponible.';
  return weather.rain>=50||weather.max<12?'Secadora si las etiquetas lo permiten; secado exterior poco favorable.':'Tendido si hay espacio; secadora opcional para textiles compatibles.';
}
function setLaundryDryingMode(task,mode,confirmed=false) {
  if(!task||task.done||task.optionalKey!=='poner-una-lavadora'||!['air','dryer','mixed'].includes(mode))return false;
  if(Object.values(s.plans||{}).some(p=>p.items.some(i=>i.taskId===task.id&&i.run)))return false;
  if(mode!=='air'&&(!confirmed||!laundryDryingEligible(task.laundryType)||
    (typeof dwellingLaundryResource==='function' && dwellingLaundryResource(task.optionalContext,'dryer')===false)))return false;
  task.laundryDryingMode=mode;return true;
}
function laundryDryingControls(item,date) {
  const task=s.tasks.find(t=>t.id===item.taskId);
  if(task?.optionalKey!=='poner-una-lavadora'||item.run||item.status!=='pending'||date!==day())return '';
  const dryerAvailable = typeof dwellingLaundryResource !== 'function' || dwellingLaundryResource(dayPreferences(date).context,'dryer') !== false;
  return laundryRackControls(date)+'<small>'+esc(laundryDryingAdvice(task.laundryType,date))+'</small><div class="actions">'+[['air','Tender'],['dryer','Lavado + secado'],['mixed','Separar y secar']].filter(([key])=>key==='air'||(dryerAvailable&&laundryDryingEligible(task.laundryType))).map(([key,label])=>'<button data-action="laundry-drying" data-id="'+esc(task.id)+'" data-mode="'+key+'">'+label+((task.laundryDryingMode||'air')===key?' ✓':'')+'</button>').join('')+'</div>';
}

// Disponibilidad declarada por la usuaria; la humedad exterior no equivale a humedad interior.
function laundryRackAvailable(context,rack) {
  const resource = rack === 'inside' ? 'indoorRack' : 'outdoorRack';
  if (typeof dwellingLaundryResource === 'function' && dwellingLaundryResource(context, resource) === false) return false;
  return s.laundryRacks?.[context]?.[rack] !== false;
}
function laundryRackRecommendation(date) {
  const context=dayPreferences(date).context,w=typeof weatherDay==='function'?weatherDay(date):null;
  if(laundryRackAvailable(context,'outside')&&w&&w.rain<30&&w.max>=12)return 'outside';
  if(laundryRackAvailable(context,'inside'))return 'inside';
  return null;
}
function laundryDryingDelay(date,rack) {
  const w=typeof weatherDay==='function'?weatherDay(date):null;
  if(rack==='outside'&&w&&w.rain<30&&w.max>=18)return 1440;
  if(!w)return 1440;
  return w.rain>=50||w.max<12?2880:1440;
}
function laundryPreparationAllowed(task,date) {
  if(task?.optionalKey==='poner-una-lavadora') return task.laundryDryingMode==='dryer'
    ? typeof dwellingLaundryResource!=='function'||dwellingLaundryResource(task.optionalContext,'dryer')!==false
    : !!laundryRackRecommendation(date);
  if(!['tender-la-ropa','poner-secadora-y-tender'].includes(task?.optionalKey))return true;
  return !!laundryRackRecommendation(date);
}
function laundryRackControls(date) {
  if(date!==day())return '';
  const ctx=dayPreferences(date).context;
  const collaboration=typeof isCollaborativeDwelling==='function' && isCollaborativeDwelling(ctx);
  if(ctx!=='Valladolid'&&!collaboration)return '';
  return '<details><summary>Disponibilidad de lavandería</summary><div class="actions">'+[['inside','Tendedero interior'],['outside','Tendedero exterior']].filter(([key])=>!collaboration||key==='inside').map(([key,label])=>'<button data-action="laundry-rack" data-rack="'+key+'">'+label+' · '+(laundryRackAvailable(ctx,key)?'Disponible':'Ocupado')+'</button>').join('')+(collaboration?'':'<button data-action="laundry-ironing">Planchado '+(s.laundryIroning?.[ctx]?'pendiente':'no necesario')+'</button>')+'</div></details>';
}
function confirmLaundryCompletion(task,date) {
  if(!task)return true;
  if(['recoger-la-ropa-seca','vaciar-secadora'].includes(task.optionalKey)&&!confirm('¿Está seca la ropa que vas a recoger? Si sigue húmeda, cancela y aplaza la misión.'))return false;
  if(['tender-la-ropa','poner-secadora-y-tender'].includes(task.optionalKey)){
    const rack=laundryRackRecommendation(date);if(!rack){alert('⚠️ No hay tendedero disponible.');return false;}
    task.laundryRack=rack;task.laundryDryDelay=laundryDryingDelay(date,rack);
  }
  if(task.optionalKey==='planchar-ropa-pendiente')(s.laundryIroning??={})[task.optionalContext]=false;
  return true;
}

// Los textiles retirados vuelven a su sitio solo tras terminar la colada que los contiene.
const textileReturnRules={'salon-wash-curtains':['Volver a colocar cortinas · salón',15],'despacho-wash-curtains':['Volver a colocar cortinas · despacho',15]};
function textileReturnNeeds(date,context) {
  const rows=s.tasks.filter(t=>t.done&&t.doneDate<=date&&t.optionalContext===context&&['poner-una-lavadora','guardar-la-colada'].includes(t.optionalKey)).map(t=>({task:t,end:s.plans?.[t.doneDate]?.items.find(i=>i.taskId===t.id&&i.status==='done')?.end??t.manualEnd??0})).sort((a,b)=>a.task.doneDate.localeCompare(b.task.doneDate)||a.end-b.end);
  let wash=null;const ready=new Set();
  for(const {task} of rows){if(task.optionalKey==='poner-una-lavadora')wash=task;else if(wash){for(const id of wash.laundrySources||[])ready.add(id);wash=null;}}
  return s.tasks.filter(t=>t.done&&t.optionalContext===context&&ready.has(t.id)&&textileReturnRules[t.optionalKey]&&!s.tasks.some(r=>r.textileReturnSource===t.id));
}
function textileReturnReady(task,date){return !task?.textileReturnSource||task.optionalContext===dayPreferences(date).context;}
function textileStillRemoved(key,date,context){if(!textileReturnRules[key])return false;return s.tasks.some(t=>t.done&&t.doneDate<=date&&t.optionalContext===context&&t.optionalKey===key&&!s.tasks.some(r=>r.textileReturnSource===t.id&&r.done&&r.doneDate<=date));}

// El cambio completo incluye limpieza y secado antes de echar arena nueva.
function litterChangeSteps(duration=25){const total=Math.max(4,duration),empty=Math.max(1,Math.floor(total*0.2)),wash=Math.max(1,Math.floor(total*0.4)),dry=Math.max(1,Math.floor(total*0.2));return [{name:'Vaciar la arena usada',mins:empty},{name:'Lavar el arenero',mins:wash},{name:'Secar completamente el arenero',mins:dry},{name:'Añadir arena limpia',mins:total-empty-wash-dry}];}

// Frecuencia estacional de revisión, nunca una orden automática de riego.
function plantReviewFrequency(date){const month=Number(date.slice(5,7));return [12,1,2].includes(month)?10:[6,7,8].includes(month)?5:7;}

// Los cuidados de seres vivos pertenecen a la vivienda habitual, no a otra ubicación.
function homeCareActivity(key){return /^(pet-|cagadero-)|animales|arenero|comederos|arena-completamente|plantas/.test(key);}
function domesticPendingEquivalent(activity,date,context){return s.tasks.some(t=>!t.done&&t.optionalContext===context&&equivalentActivity(activity,t)&&Object.values(s.plans||{}).some(p=>p.items.some(i=>i.taskId===t.id&&i.status==='pending'&&(i.run||t.continuation||t.carryContinuation||t.keepDate||i.deferUntil||(!t.autoGap&&t.date>=date)))));}
