/**
 * Copy en español. Es el idioma de referencia: el diccionario inglés se tipa
 * contra este archivo, así que agregar una clave acá obliga a traducirla.
 */

export const es = {
  meta: {
    title: 'Inicio - Ruralanas',
    description:
      'Prendas y home en lana merino 100% uruguaya, tejidas a mano por más de 150 mujeres rurales. Desde 2003.',
  },

  nav: {
    home: 'Inicio',
    about: 'Nosotros',
    shop: 'Tienda',
    news: 'Noticias',
    menu: 'Menú',
    close: 'Cerrar',
    cart: 'Carrito',
    wishlist: 'Lista de deseos',
    skipToContent: 'Ir al contenido',
    campaigns: 'Campañas',
  },

  hero: {
    eyebrow: 'Uruguay · desde 2003',
    titleTop: 'Tejemos',
    titleBottom: 'calidad de vida',
    lead: 'Cada prenda nace de la lana merino más pura y de las manos de más de 150 mujeres rurales del Uruguay.',
  },

  pillars: {
    ariaLabel: 'Materiales, producción y compromiso',
    items: [
      {
        title: '100% fibras naturales',
        text: 'Trabajamos con lana merino uruguaya: natural, renovable y biodegradable, sin liberar microplásticos.',
        cta: 'Descubrí nuestros materiales',
        section: 'materiales',
      },
      {
        title: 'Hecho a mano por artesanas rurales',
        text: 'Más de 150 mujeres tejen en telar, dos agujas y crochet desde sus casas en el campo, en una cadena corta y cercana.',
        cta: 'Conocé cómo producimos',
        section: 'procesos',
      },
      {
        title: 'Con menor impacto',
        text: 'Producimos piezas únicas y series cortas al ritmo de las artesanas, sin sobreproducción ni stock que termine descartado.',
        cta: 'Conocé nuestro compromiso',
        section: 'sustentabilidad',
      },
    ],
  },

  peek: {
    eyebrow: 'Un adelanto del catálogo',
    prev: 'Productos anteriores',
    next: 'Más productos',
    cta: 'Ver todos los productos',
    lines: {
      deco: { title: 'Home', shot: 'Foto textura manta' },
      leather: {
        title: 'Cuero',
        shot: 'Foto zoom logo cartera',
        alt: 'Cartera de cuero marrón con el logo de Ruralanas grabado',
      },
    },
  },

  store: {
    eyebrow: 'Tienda Ruralanas',
    title: 'Punta del Este',
    text: 'Un espacio para ver y tocar la lana merino de cerca, conocer el trabajo de nuestras artesanas y elegir la pieza que te acompañe por años.',
    cta: 'Visitanos digitalmente',
    videoPending: 'Recorrido en video por el local',
    photoAlt: 'Fachada del local de Ruralanas en Punta del Este, entre pinos',
    stockists: {
      title: 'Tiendas adheridas',
    },
  },

  gallery: {
    ariaLabel: 'Materiales, compromiso, trazabilidad y artesanas',
    items: [
      {
        title: 'Fibras naturales seleccionadas',
        cta: 'Descubrí nuestros materiales',
        section: 'materiales',
        shot: 'Foto manos con lana cruda',
        photoAlt: 'Manos abriendo un vellón de lana merino cruda',
      },
      {
        title: 'Con raíz en la sustentabilidad',
        cta: 'Conocé nuestro compromiso',
        section: 'sustentabilidad',
        shot: 'Foto prenda colgada',
        photoAlt: 'Prenda de lana merino colgada en una percha',
      },
      {
        title: 'Transparencia y trazabilidad',
        cta: 'Conocé nuestra cadena',
        section: 'procesos',
        shot: 'Foto etiqueta de la prenda',
        photoAlt: 'Etiqueta tejida de Ruralanas: hecho a mano con fibras naturales, made in Uruguay',
      },
      {
        title: 'Las personas detrás de cada tejido',
        cta: 'Conocé a las artesanas',
        section: 'artesanas',
        shot: 'Foto detalle de etiqueta cosida',
        photoAlt: 'Manos mostrando la etiqueta cosida de una prenda tejida a mano',
      },
    ],
  },

  world: {
    titleTop: 'Nuestras prendas',
    titleBottom: 'abrazan al mundo',
    mapCaption: 'Mapa de los países a los que llegan nuestras prendas',
    reached: 'Tejidas en el campo uruguayo, nuestras prendas ya llegaron a {count} países.',
    legend: {
      none: 'Todavía no',
      shipped: 'Ya enviamos',
      store: 'Tienda física',
    },
  },

  news: {
    title: 'Noticias',
    cta: 'Ver el blog',
  },

  footer: {
    currency: 'Moneda',
    contactTitle: 'Escribinos',
    contactLead: '¿Consultas, mayoristas o prensa? Dejanos tu mensaje y te respondemos.',
    name: 'Nombre',
    email: 'Email',
    message: 'Mensaje',
    send: 'Enviar mensaje',
    sending: 'Enviando…',
    contact: 'Contacto',
    address: 'Pedragosa Sierra y San Ciro – Local 01',
    city: 'Punta del Este, Uruguay',
    phone: '+598 42 476 969',
    instagram: '@ruralanas',
    payments: 'Medios de pago',
    tagline: 'Tejemos calidad de vida',
    explore: 'Explorar',
  },

  errorPage: {
    pageTitle: 'No pudimos cargar la página',
    title: 'Se nos cortó una hebra',
    text: 'La página no cargó. Suele ser algo pasajero: probá de nuevo en un momento.',
    retry: 'Probar de nuevo',
  },

  notFound: {
    pageTitle: 'Página no encontrada',
    title: 'Esta hebra no lleva a ningún lado',
    text: 'La página que buscás no existe o cambió de dirección.',
    home: 'Volver al inicio',
    shop: 'Ir a la tienda',
  },

  shop: {
    title: 'Tienda',
    lead: 'Piezas únicas y series cortas. Lo que ves es lo que hay: cada prenda existe porque alguien la tejió.',
    pieces: 'piezas',
    piece: 'pieza',
    shipping: 'Envíos internacionales',
    // Seguido de la moneda de la vidriera: USD, EUR o GBP.
    currency: 'Precios en',
    categories: 'Categorías',
    all: 'Todos',
    color: 'Color',
    showSoldOut: 'Ver agotados',
    collections: 'Selecciones',
    collection: {
      'best-sellers': 'Best Sellers',
      exclusivos: 'Exclusivos',
      carryover: 'Carryover',
    },
    viewGrid: 'Grilla',
    viewList: 'Lista',
    clearFilters: 'Limpiar filtros',
    search: 'Buscar',
    searchPlaceholder: 'Buscar piezas',
    clearSearch: 'Borrar búsqueda',
    emptySearch: 'No encontramos piezas para «{q}».',
    empty: 'No hay piezas con esos filtros.',
    emptyHint: 'Probá quitando alguno: el catálogo es chico porque cada pieza se teje a mano.',
    addToCart: 'Añadir',
    added: 'Añadido',
    notifyMe: 'Avisarme',
    note: '100% lana merino uruguaya. Envíos a todo el mundo.',
  },

  techniques: {
    telar: 'Telar',
    'dos-agujas': 'Dos agujas',
    crochet: 'Crochet',
  },

  availability: {
    in_stock: 'Disponible',
    last_one: 'Queda 1 · pieza única',
    made_to_order: 'Se teje a pedido',
    sold_out: 'Agotado',
    unitsLeft: 'quedan {n}',
    leadTime: 'lista en {n} días',
    uniqueNote:
      'Es la última. Cada pieza se teje a mano, así que cuando se va, se va: no hay una idéntica.',
    madeToOrderNote:
      'Sin stock inmediato. La tejemos para vos y la despachamos en {n} días.',
    soldOutNote: 'Sin stock y sin reposición prevista. Te avisamos si vuelve.',
  },

  product: {
    backToShop: 'Volver a la tienda',
    addToCart: 'Añadir al carrito',
    color: 'Color',
    pickColor: 'Elegí un color',
    pickColorFirst: 'Elegí un color para poder añadirla al carrito.',
    chooseOnProduct: 'Elegir color',
    notifyMe: 'Avisarme cuando vuelva',
    notifyPlaceholder: 'Tu email',
    notifyCta: 'Avisarme',
    size: 'Talle',
    oneSize: 'Talle único',
    sizeGuide: 'Guía de talles',
    processEyebrow: 'Proceso',
    hours: 'horas de trabajo a mano',
    processLink: 'Ver el proceso completo',
    specs: 'Ficha técnica',
    composition: 'Composición',
    measurements: 'Medidas',
    technique: 'Técnica',
    sku: 'Código',
    care: 'Cuidados',
    shipping: 'Envío',
    relatedTitle: 'También tejidas a mano',
    storyTitle: 'Sobre esta pieza',
    gallerySoon: 'Foto pendiente',
    textureShot: 'Detalle de textura',
    lifestyleShot: 'Foto de uso',
    workshop: 'taller involucrado',
    workshops: 'talleres involucrados',
    lifestyleTag: 'En uso',
    textureTag: 'Textura',
    zoomIn: 'Ampliar foto',
    zoomOut: 'Achicar foto',
    completeLook: 'Completá el look',
    reviewsTitle: 'Lo que dicen de esta pieza',
  },

  wishlist: {
    empty: 'Todavía no guardaste ninguna prenda.',
    emptyHint: 'Tocá este ícono en la prenda que te guste y la encontrás acá.',
    browse: 'Ver la tienda',
    loading: 'Buscando tus prendas…',
    error: 'No pudimos cargar tu lista. Tus prendas siguen guardadas.',
    retry: 'Probar de nuevo',
  },

  cart: {
    title: 'Tu carrito',
    empty: 'Todavía no elegiste ninguna pieza.',
    emptyHint: 'El catálogo es chico porque cada prenda se teje a mano. Date una vuelta.',
    continueShopping: 'Seguir mirando',
    viewCart: 'Ver el carrito',
    close: 'Cerrar',
    remove: 'Quitar',
    quantity: 'Cantidad',
    unique: 'Pieza única',
    subtotal: 'Subtotal',
    shipping: 'Envío',
    shippingPending: 'Se calcula en el próximo paso',
    free: 'Sin cargo',
    tax: 'Impuestos',
    taxIncluded: 'IVA incluido ({amount})',
    chargedIn: 'Se cobra en dólares: {amount}. El precio en tu moneda es aproximado.',
    discount: 'Descuento',
    total: 'Total',
    checkout: 'Finalizar compra',
    updating: 'Actualizando…',
    errors: {
      unavailable: 'La tienda no está aceptando pedidos en este momento. Escribinos y lo resolvemos.',
      unknown_sku: 'Esta pieza todavía no está disponible para comprar online. Consultanos por ella.',
      out_of_stock: 'No queda más stock de esta pieza. Cada una se teje a mano, así que a veces hay una sola.',
      invalid_request: 'Faltan datos para completar el paso.',
      upstream: 'No pudimos completar la operación. Probá de nuevo en un momento.',
      not_found: 'No encontramos esa pieza.',
      network: 'Se cortó la conexión. Probá de nuevo.',
    },
  },

  checkout: {
    title: 'Finalizar compra',
    lead: 'Envíos a todo el mundo desde Uruguay. Vas a ver el costo del envío antes de pagar.',
    backToCart: 'Volver al carrito',
    handoffTitle: 'Pago seguro',
    handoffBody: 'Te llevamos a la pasarela de pago de Ruralanas con tu carrito. Ahí completás el envío y el pago.',
    handoffWait: 'Abriendo el pago…',
    handoffFallback: 'Si no se abre solo, tocá acá',
    contact: 'Contacto',
    email: 'Email',
    phone: 'Teléfono (opcional)',
    address: 'Dirección de envío',
    firstName: 'Nombre',
    lastName: 'Apellido',
    address1: 'Dirección',
    address2: 'Apartamento, piso (opcional)',
    city: 'Ciudad',
    state: 'Departamento o estado (opcional)',
    postcode: 'Código postal',
    country: 'País',
    chooseCountry: 'Elegí un país',
    shippingMethod: 'Envío',
    shippingHint: 'Completá el país y el código postal para ver las opciones.',
    noRates: 'No hay envíos configurados para ese destino. Escribinos y lo cotizamos.',
    payment: 'Pago',
    noMethods: 'No hay medios de pago habilitados.',
    note: 'Nota para el pedido (opcional)',
    notePlaceholder: '¿Es un regalo? ¿Alguna indicación para la entrega?',
    summary: 'Resumen',
    placeOrder: 'Confirmar pedido',
    placing: 'Confirmando…',
    required: 'Completá los campos obligatorios.',
    prototypeTitle: 'Modo prototipo',
    prototypeBody:
      'Este checkout todavía no cobra: es el flujo completo funcionando sobre el catálogo de muestra, para poder revisarlo antes de conectar la pasarela.',
  },

  thanks: {
    title: 'Gracias por tu compra',
    subtitle: 'Te tejimos una pieza que no existía hasta que la pediste.',
    orderNumber: 'Pedido',
    total: 'Total',
    statusPaidTitle: 'Pago confirmado',
    statusPaidBody: 'Te mandamos el detalle por email y preparamos el envío.',
    statusPendingTitle: 'Pedido registrado, pago pendiente',
    statusPendingBody:
      'Todavía no nos llegó la confirmación del pago. Si ya pagaste, puede tardar unos minutos: te avisamos por email en cuanto se acredite.',
    simulatedTitle: 'Pedido simulado',
    simulatedBody:
      'No se cobró nada. Este pedido existe sólo para revisar el flujo de compra antes de conectar la pasarela real.',
    missing: 'No encontramos ese pedido.',
    backToShop: 'Volver a la tienda',
  },

  about: {
    breadcrumb: 'Nosotros',
    sectionsNav: 'Secciones de Nosotros',
    overview: 'Nosotros',
    discover: 'Conocer más',
    next: 'Seguí leyendo',
  },

  blog: {
    title: 'Noticias',
    lead: 'Novedades, reconocimientos y la historia detrás de cada tejido.',
    all: 'Todas',
    categories: 'Temas',
    readMore: 'Leer nota',
    readingTime: '{n} min de lectura',
    empty: 'Todavía no hay notas en este tema.',
    unavailable: 'Las noticias no están disponibles en este momento. Probá de nuevo en unos minutos.',
    pagination: 'Páginas de noticias',
    previous: 'Anteriores',
    nextPage: 'Siguientes',
    pageOf: 'Página {page} de {total}',
    back: 'Volver a noticias',
    more: 'Más noticias',
    originalLanguage: '',
  },

  campaigns: {
    title: 'Campañas',
    lead: 'Nuestras colecciones en fotos y en video.',
    empty: 'Muy pronto, la primera campaña.',
    view: 'Ver la campaña',
    back: 'Campañas',
    more: 'Otras campañas',
    shopCta: 'Ver la tienda',
  },

  newsletter: {
    eyebrow: 'Newsletter',
    title: 'Novedades desde el campo',
    text: 'Colecciones nuevas, campañas y piezas recién salidas del telar. Escribimos poco.',
    placeholder: 'Tu email',
    cta: 'Suscribirme',
    consent: 'Al suscribirte aceptás recibir nuestros emails. Podés darte de baja cuando quieras.',
  },

  common: {
    language: 'Idioma',
    from: 'desde',
    currencyNote: 'Precios en dólares estadounidenses',
  },
}

/** Contrato que todo idioma debe cumplir. Sin `as const`: los otros
 *  diccionarios tienen los mismos campos con textos distintos. */
export type Dictionary = typeof es
