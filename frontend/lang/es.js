export default {
  common: {
    open_original_image: 'Abrir la imagen original',
    retry: 'Reintentar',
    label: 'Etiqueta',
    property: 'Propiedad',
    value: 'Valor',
    no_data: 'No hay datos disponibles',
    type_to_search: 'Escriba para buscar',
    loading: 'Cargando..',
    language: 'Idioma',
    language_selector: 'Seleccionar idioma',
    amount: 'Cantidad',
    unit: 'Unidad',
    date: 'Fecha',
    date_placeholder: 'AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
    date_format_error: 'Fecha no válida. Usar: AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
    calendar: 'Calendario',
    from: 'De',
    to: 'a',
    add: 'añadir',
    add_reference: 'añadir referencia',
    reference_count: '{count} referencia | {count} referencias',
    add_value: 'añadir valor',
    add_qualifier: 'añadir calificador',
    add_claim: 'añadir declaración',
    save: 'guardar',
    remove: 'eliminar',
    cancel: 'Cancelar',
    create: 'Crear',
    sort_ascending: 'Ascendente',
    sort_descending: 'Descendente',
    view_on_map: 'Ver en el mapa'
  },
  menu: {
    label: 'Menú principal',
    toggle: 'Abrir o cerrar el menú',
    close_search: 'Cerrar la búsqueda',
    skip_to_content: 'Ir al contenido',
    item: {
      welcome: {
        label: 'Bienvenido'
      },
      search: {
        label: 'Buscar',
        item: {
          texid: {
            label: 'Obra',
            desc: 'Los textos y sus autores'
          },
          libid: {
            label: 'Biblioteca',
            desc: 'Bibliotecas y archivos que conservan las fuentes'
          },
          insid: {
            label: 'Institución',
            desc: 'Conventos, órdenes religiosas, universidades y otras entidades'
          },
          bioid: {
            label: 'Persona',
            desc: 'Autores, traductores, copistas, impresores y poseedores'
          },
          bibid: {
            label: 'Referencia',
            desc: 'Bibliografía secundaria: libros, artículos y catálogos'
          },
          manid: {
            label: 'MsEd',
            desc: 'Manuscritos y ediciones impresas'
          },
          geoid: {
            label: 'Geografía',
            desc: 'Lugares relacionados con los textos, las personas y los libros'
          },
          subid: {
            label: 'Asunto',
            desc: 'Encabezamientos de materia'
          },
          cnum: {
            label: 'Testimonio textual',
            desc: 'Cada copia conservada de una obra, manuscrita o impresa'
          },
          copid: {
            label: 'Ejemplar adicional',
            desc: 'Otros ejemplares conservados de una edición impresa'
          }
        }
      },
      create: {
        label: 'Crear',
        item: {
          texid: {
            label: 'Obra'
          },
          libid: {
            label: 'Biblioteca'
          },
          insid: {
            label: 'Institución'
          },
          bioid: {
            label: 'Persona'
          },
          bibid: {
            label: 'Referencia'
          },
          manid: {
            label: 'MsEd'
          },
          geoid: {
            label: 'Geografía'
          },
          subid: {
            label: 'Asunto'
          },
          cnum: {
            label: 'Testimonio textual'
          },
          copid: {
            label: 'Ejemplar adicional'
          }
        }
      },
      help: {
        label: 'Ayuda'
      },
      resources: {
        label: 'Recursos'
      },
      how_to_cite: {
        label: 'Cómo citar PhiloBiblon'
      },
      collaborate: {
        label: 'Colabore'
      },
      about: {
        label: 'Acerca de PhiloBiblon'
      }
    }
  },
  auth: {
    login: {
      label: 'Iniciar sesión',
      success: 'Inicio de sesión correcto!'
    },
    logout: {
      label: 'Cerrar sesión',
      success: '¡Hasta la próxima!'
    },
    session: {
      expiring_soon: 'Tu sesión caducará en {minutes} minutos. Guarda tu trabajo o vuelve a iniciar sesión para seguir conectado.',
      expired: 'Tu sesión ha caducado. Inicia sesión de nuevo para continuar.'
    }
  },
  welcome: {
    tagline: 'Textos en las lenguas románicas de la península ibérica, de la Edad Media al temprano Renacimiento',
    search_hint: 'Obras, personas, manuscritos, lugares… por el nombre o por el ID de PhiloBiblon',
    record_types: 'Buscar por tipo de registro'
  },
  search: {
    form: {
      common: {
        find_text: 'Busca texto',
        index_loading: 'Preparando los datos de búsqueda, puede tardar un momento…',
        field_help: 'Ayuda: {field}',
        section: {
          advanced: 'Búsqueda avanzada',
          external_description: 'Descripción externa'
        },
        group: {
          label: 'Base de datos',
          beta: 'español',
          bitagap: 'gallego-portugués',
          biteca: 'catalán'
        },
        group_all: {
          label: 'Todos'
        },
        bitagap_group: {
          label: 'Subgrupo',
          options: {
            all: 'Omnia',
            original: 'Original',
            cartas: 'Cartas'
          }
        },
        simple_search: {
          label: 'Búsqueda sencilla',
          hint: 'Utilice este campo para buscar información no localizable en campos con nombre. Por ejemplo, en <b>MsEd</b>, información codicológica; o, en TRABAJO, escriba "trad*" en <b>Búsqueda simple</b> para producir una lista de trabajos que han sido traducidos de su idioma original.'
        },
        q_number: {
          label: 'Número Q',
          hint: 'El número Q de wikibase.'
        },
        philobiblon_id: {
          label: 'PhiloBiblon ID',
          hint: 'Introduzca únicamente el número de identificación de PhiloBiblon.'
        },
        subject: {
          label: 'Materia',
          hint: 'Tenga en cuenta que al buscar por tema, su uso no es uniforme en todas las páginas de búsqueda ni en las tres bibliografías.<br/>Busque utilizando un encabezamiento completo o cualquier palabra contenida en cualquier encabezamiento (por ejemplo, el nombre de un lugar). Por razones técnicas, solo se puede buscar un encabezamiento de materia a la vez. Las búsquedas de dos encabezamientos de materia diferentes o de palabras de dos encabezamientos de materia diferentes no arrojarán ningún resultado. En BITAGAP, por ejemplo, busque “milagres” o “mariologia”, pero no “milagres” y “mariologia”.'
        },
        place: {
          label: 'Lugar',
          hint: 'Los nombres de lugares aparecen en varias páginas de búsqueda: OBRA - <b>Lugar de composición</b>; PERSONA - <b>Lugar asociado</b>; BIBLIOTECA - <b>Ciudad</b>; REFERENCIA - <b>Lugar de publicación</b>; MSED - <b>Ciudad</b>.'
        },
        date: {
          label: 'Fecha',
          hint: 'In fields that include dates, search by any combination of year (yyyy) and/or month (mm) and/or day (dd). A search returns dates as yyyy-mm-dd (1379-01-31 is January 31, 1379). Search using this format or more simply, the year: “1379” returns all texts written in 1379; “1379 01” or “01 1379” returns all texts written on the first of each month of 1379 and on any day of January of 1379. Note: Year dates frequently form part of titles in WORK and can be used to search for the same.',
          error: {
            invalid_date: 'Fecha no válida. Usar: AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
            invalid_year: 'El año debe estar entre 0 y 2125'
          }
        },
        personal_name: {
          label: 'Nombre personal',
          hint: 'Para buscar un nombre personal como el <b>Autor</b> de un texto en OBRA, utilice cualquier forma del nombre, original, traducido o una variante. Por ejemplo, busque “Benedictus”, “Bento”, “Benet” o “Benito”.<br/>En todas las demás páginas de búsqueda y en todos los demás campos, como personas (asociadas), autores de referencias secundarias, propietarios anteriores, traductores, mecenas, copistas, editores, es decir, para cualquier nombre personal buscado en cualquier campo que no sea el de Autor en OBRA, utilice la versión moderna del nombre.<br/>Sugerencia: Para identificar la forma moderna de un nombre, busque en PERSONA cualquier forma en <b>Nombre</b>, original, traducido, seudónimo, etc.'
        },
        search_type: {
          label: 'Palabras que deben coincidir',
          all_words: 'Todas las palabras',
          any_word: 'Cualquier palabra'
        }
      },
      texid: {
        author: {
          label: 'Autor',
          hint: 'Para buscar un nombre personal como el <b>Autor</b> de un texto en OBRA, utilice cualquier forma del nombre, original, traducido o una variante. Por ejemplo, busque “Benedictus”, “Bento”, “Benet” o “Benito”.<br/>En todas las demás páginas de búsqueda y en todos los demás campos, como personas (asociadas), autores de referencias secundarias, propietarios anteriores, traductores, mecenas, copistas, editores, es decir, para cualquier nombre personal buscado en cualquier campo que no sea el de Autor en OBRA, utilice la versión moderna del nombre.<br/>Sugerencia: Para identificar la forma moderna de un nombre, busque en PERSONA cualquier forma en <b>Nombre</b>, original, traducido, seudónimo, etc.'
        },
        title: {
          label: 'Título',
          hint: 'Busque obras en prosa utilizando la forma moderna del título o, para una obra traducida, el título original o traducido. Para una búsqueda amplia, el primero (p. ej., “vida”) generalmente arrojará más obras que el segundo (“vita”). Todas las búsquedas arrojan obras según cualquiera de sus títulos conocidos. También puede utilizar (cualquier parte de) una fecha para buscar en este campo. Para textos poéticos individuales, consulte <b>Incipit/Explicit</b> a continuación, a menos que el poema tenga un título de uso común, p. ej., en BITAGAP, Poema da Batalha do Salado. Los títulos de cancioneros (p. ej., Cancioneiro da Ajuda, Cancionero de Estúñiga, Cançoner dels Masdovelles) también se pueden buscar en este campo.'
        },
        incipit: {
          label: 'Incipit',
          hint: 'Este importante campo de búsqueda puede ayudar a identificar un texto.<br/>Para cada obra, hay (a) un registro maestro (con un <b>texid</b> único) y (b) una serie de registros para cada copia conocida que sobrevive de la obra (cada una con un <b>cnum</b> único). Para el primero, los incipits/explícitos se han modernizado; para el segundo, los incipits/explícitos se reproducen paleográficamente o semipaleográficamente, dependiendo de la bibliografía (con o sin marcas de supresión, abreviaturas resueltas o no resueltas, errores ortográficos, etc.) tal como se encuentran en el manuscrito o la edición impresa o tal como se transcriben en una fuente secundaria. Una búsqueda en este campo debe devolver una lista de obras basada tanto en los incipits/explícitos modernizados como en los originales. Cuando intente identificar un texto, repita la búsqueda utilizando variantes de las palabras menos comunes. En algunos casos, en particular en el caso de textos con un gran número de copias y sin edición moderna, los íncipits y los explícitos se han registrado solo en los registros de copias. Este es particularmente el caso de BETA.<br/>Para localizar un texto poético, en <b>Incipit</b> busque cualquier palabra o palabras que aparezcan en la primera línea.'
        },
        explicit: {
          label: 'Explicit',
          hint: 'Este importante campo de búsqueda puede ayudar a identificar un texto.<br/>Para cada obra, hay (a) un registro maestro (con un <b>texid</b> único) y (b) una serie de registros para cada copia conocida que sobrevive de la obra (cada una con un <b>cnum</b> único). Para el primero, los incipits/explícitos se han modernizado; para el segundo, los incipits/explícitos se reproducen paleográficamente o semipaleográficamente, dependiendo de la bibliografía (con o sin marcas de supresión, abreviaturas resueltas o no resueltas, errores ortográficos, etc.) tal como se encuentran en el manuscrito o la edición impresa o tal como se transcriben en una fuente secundaria. Una búsqueda en este campo debe devolver una lista de obras basada tanto en los incipits/explícitos modernizados como en los originales. Cuando intente identificar un texto, repita la búsqueda utilizando variantes de las palabras menos comunes. En algunos casos, en particular en el caso de textos con un gran número de copias y sin edición moderna, los íncipits y los explícitos se han registrado solo en los registros de copias. Este es particularmente el caso de BETA.<br/>Para localizar un texto poético, en <b>Incipit</b> busque cualquier palabra o palabras que aparezcan en la primera línea.'
        },
        associated_person: {
          label: 'Persona asociada',
          hint: ''
        },
        place_composition: {
          label: 'Lugar de composición',
          hint: ''
        },
        date_composition: {
          label: 'Fecha de composición',
          hint: 'Busque por aaaa y/o mm y/o dd. Una búsqueda aquí podría devolver la fecha de composición, confirmación, revisión, traducción, promulgación, etc.'
        },
        type: {
          label: 'Tipo',
          hint: ''
        },
        language: {
          label: 'Idioma',
          hint: ''
        },
        poetic_form: {
          label: 'Forma poética',
          hint: ''
        }
      },
      libid: {
        city: {
          label: 'Ciudad',
          hint: 'Busque por el nombre de la ciudad en su idioma nativo (por ejemplo, Nueva York, Florencia, etc.).'
        },
        library: {
          label: 'Biblioteca',
          hint: 'Busque por cualquiera de los nombres formales o comúnmente utilizados de la biblioteca (por ejemplo, en BETA, busque Real Biblioteca, Biblioteca de Palacio o simplemente Palacio).'
        },
        call_number: {
          label: 'Signatura',
          hint: ''
        }
      },
      insid: {
        institution: {
          label: 'Institución',
          hint: 'Busque por cualquiera de los nombres formales o comúnmente utilizados de la institución (por ejemplo, en BETA, busque Universidad Complutense, Universidad de Madrid o Universidad Central).'
        },
        city: {
          label: 'Ciudad',
          hint: 'Se refiere a la ciudad donde se ubica la biblioteca que conserva el manuscrito o impreso. Búsquese el nombre de la ciudad en su lengua nativa (v.g., London, New York) o transliterado, si viene al caso, v.g., Moskva.'
        },
        institution_type: {
          label: 'Tipo de institución',
          hint: 'Búsqueda por tipo de institución.'
        }
      },
      bioid: {
        name: {
          label: 'Nombre',
          hint: ''
        },
        title: {
          label: 'Título',
          hint: 'Se refiere a un título conferido a un individuo (por un rey, un noble, la Iglesia, por un período determinado, hereditario o vitalicio). También puede buscar en cualquier lugar al que esté asociado el título conferido (por ejemplo, en BITAGAP, Bispo Ourense, Rei Castela Leão).'
        },
        date: {
          label: 'Fecha',
          hint: 'Busque fecha de nacimiento, muerte, concesión de un título u otro evento importante.'
        },
        associated_place: {
          label: 'Lugar asociado',
          hint: 'Busque lugar (en la forma moderna) de nacimiento, muerte, residencia u otro evento importante.'
        },
        religious_order: {
          label: 'Orden religiosa o militar',
          hint: 'Para las órdenes religiosas, busque por la sigla estándar, por ejemplo, OSB, OFM, SJ, Ocist. Nótese que la identificación de profesiones es esporádica en las tres bibliografías.<br/>NOTA: La sección de Personas Asociadas de cada registro debe tratarse con cautela, especialmente para aquellos individuos con numerosas relaciones. El programa de la base de datos está diseñado para establecer un enlace recíproco entre dos registros de forma automática. Así, cuando el registro de "Juana la Loca" (BETA bioid 7208) se vinculó al de Fernando V (bioid 1104) como su hija, su registro se actualizó automáticamente para mostrarlo como su padre. Desafortunadamente, debido a errores de programación, este proceso de actualización automática a veces estableció enlaces erróneos con otros registros. Con el tiempo, estos errores se eliminarán. Solicitamos la colaboración de nuestros usuarios para ayudarnos a identificarlos.'
        },
        profession: {
          label: 'Profesión, oficio u ocupación',
          hint: 'Para las profesiones consulte la lista en las páginas de ayuda relacionadas.'
        },
        religion: {
          label: 'Religión',
          hint: ''
        },
        related_institution: {
          label: 'Institución relacionada',
          hint: 'Busque personas asociadas a una institución específica.'
        },
        associated_person: {
          label: 'Persona asociada',
          hint: 'Busque personas relacionadas con este individuo (relaciones familiares, profesionales y de otro tipo).'
        }
      },
      bibid: {
        author: {
          label: 'Autor/Creador',
          hint: 'Busque por cualquier forma o porción del nombre del <b>autor</b> (de una monografía o artículo) y por cualquier individuo asociado con la obra <b>que no sea el autor</b> (por ejemplo, autor del prólogo, coordinador, editor o director de la serie o colección, etc.).'
        },
        title: {
          label: 'Título',
          hint: 'Búsqueda por título de monografía o artículo (total o parcial, palabras más distintivas).'
        },
        date: {
          label: 'Fecha',
          hint: 'Búsqueda por año de publicación.'
        },
        volume: {
          label: 'Revista / volumen colectivo',
          hint: 'Búsqueda por título de la revista (impresa o electrónica) o volumen recopilado (actas o procedimientos de congresos, volúmenes homenaje, etc.).'
        },
        place_publication: {
          label: 'Lugar de impresión',
          hint: 'Búsqueda por nombre de la ciudad de publicación en su idioma nativo.'
        },
        publisher: {
          label: 'Editorial',
          hint: 'Búsqueda por editor (por ejemplo, “University of California Press”).'
        },
        series: {
          label: 'Serie / Colección',
          hint: 'Búsqueda por series (p. ej., en BITAGAP, “Subsídios para a história da arte”).'
        },
        locations: {
          label: 'Localización de ejemplares',
          hint: ''
        },
        international_standard_number: {
          label: 'Número estándar internacional (ISBN, ISSN)',
          hint: ''
        },
        type: {
          label: 'Tipo',
          hint: ''
        }
      },
      manid: {
        city: {
          label: 'Ciudad',
          hint: ''
        },
        library: {
          label: 'Biblioteca',
          hint: 'Search by the current or former name of the library that holds the manuscript or printed edition.'
        },
        collection: {
          label: 'Colección',
          hint: ''
        },
        date_of_artifact: {
          label: 'Fecha del objeto',
          hint: ''
        },
        date_of_publication: {
          label: 'Fecha de publicación',
          hint: ''
        },
        place_production: {
          label: 'Lugar de producción',
          hint: 'Search by the name of a city or place in its modern form.'
        },
        scribe_printer: {
          label: 'Copista / impresor',
          hint: 'Search for a scribe using any form of the name. For a printer, use the name in its original form (e.g., in BITAGAP, “Hermann von Kempen” rather than “Hermão de Campos”). To learn the original form of a printer\'s name, search first in PERSON.'
        },
        publisher_patron: {
          label: 'Editorial / mecenas',
          hint: 'For a printed edition, search for the person who sponsored it using the modern form of the name. For a manuscript, search for the modern form of the name of the patron for whom it was copied.'
        },
        previous_owner: {
          label: 'Antiguo posesor',
          hint: 'Search for any person or institution that has owned the object by a person\'s name or title, by the name of a monastery, museum, auction house, etc.'
        },
        associated_person: {
          label: 'Persona asociada',
          hint: ' Search using any form of the name. A search returns the name of a binder, illuminator, annotator, etc.'
        },
        call_number: {
          label: 'Signatura',
          hint: ''
        },
        title: {
          label: 'Título',
          hint: ''
        },
        type: {
          label: 'Tipo',
          hint: ''
        },
        writing_surface: {
          label: 'Superficie de escritura',
          hint: ''
        },
        format: {
          label: 'Formato',
          hint: ''
        },
        binding: {
          label: 'Encuadernación',
          hint: ''
        },
        collation: {
          label: 'Colación',
          hint: ''
        },
        hand: {
          label: 'Mano',
          hint: ''
        },
        font: {
          label: 'Tipo de letra',
          hint: ''
        },
        watermark: {
          label: 'Marca de agua',
          hint: ''
        },
        graphic_feature: {
          label: 'Característica gráfica',
          hint: ''
        },
        physical_feature: {
          label: 'Característica física',
          hint: ''
        },
        music: {
          label: 'Música',
          hint: ''
        }
      },
      geoid: {
        type: {
          label: 'Tipo',
          hint: ''
        },
        class: {
          label: 'Clase',
          hint: ''
        }
      },
      subid: {
        subject: {
          label: 'Materia',
          hint: ''
        }
      },
      cnum: {
        witness_of: {
          label: 'Testimonio de',
          hint: 'Busca por la obra (texid) de la cual este es un testimonio textual.'
        },
        part_of: {
          label: 'Parte de',
          hint: 'Busca por el manuscrito o edición (manid) que contiene este testimonio textual.'
        },
        author: {
          label: 'Autor',
          hint: 'Para buscar un nombre personal como el <b>Autor</b> de un texto en OBRA, utilice cualquier forma del nombre, original, traducido o una variante. Por ejemplo, busque "Benedictus", "Bento", "Benet" o "Benito".<br/>En todas las demás páginas de búsqueda y en todos los demás campos, como personas (asociadas), autores de referencias secundarias, propietarios anteriores, traductores, mecenas, copistas, editores, es decir, para cualquier nombre personal buscado en cualquier campo que no sea el de Autor en OBRA, utilice la versión moderna del nombre.<br/>Sugerencia: Para identificar la forma moderna de un nombre, busque en PERSONA cualquier forma en <b>Nombre</b>, original, traducido, seudónimo, etc.'
        },
        incipit: {
          label: 'Incipit',
          hint: 'Este importante campo de búsqueda puede ayudar a identificar un texto.<br/>Para cada obra, hay (a) un registro maestro (con un <b>texid</b> único) y (b) una serie de registros para cada copia conocida que sobrevive de la obra (cada una con un <b>cnum</b> único). Para el primero, los incipits/explícitos se han modernizado; para el segundo, los incipits/explícitos se reproducen paleográficamente o semipaleográficamente, dependiendo de la bibliografía (con o sin marcas de supresión, abreviaturas resueltas o no resueltas, errores ortográficos, etc.) tal como se encuentran en el manuscrito o la edición impresa o tal como se transcriben en una fuente secundaria. Una búsqueda en este campo debe devolver una lista de obras basada tanto en los incipits/explícitos modernizados como en los originales. Cuando intente identificar un texto, repita la búsqueda utilizando variantes de las palabras menos comunes. En algunos casos, en particular en el caso de textos con un gran número de copias y sin edición moderna, los íncipits y los explícitos se han registrado solo en los registros de copias. Este es particularmente el caso de BETA.<br/>Para localizar un texto poético, en <b>Incipit</b> busque cualquier palabra o palabras que aparezcan en la primera línea.'
        },
        explicit: {
          label: 'Explicit',
          hint: 'Este importante campo de búsqueda puede ayudar a identificar un texto.<br/>Para cada obra, hay (a) un registro maestro (con un <b>texid</b> único) y (b) una serie de registros para cada copia conocida que sobrevive de la obra (cada una con un <b>cnum</b> único). Para el primero, los incipits/explícitos se han modernizado; para el segundo, los incipits/explícitos se reproducen paleográficamente o semipaleográficamente, dependiendo de la bibliografía (con o sin marcas de supresión, abreviaturas resueltas o no resueltas, errores ortográficos, etc.) tal como se encuentran en el manuscrito o la edición impresa o tal como se transcriben en una fuente secundaria. Una búsqueda en este campo debe devolver una lista de obras basada tanto en los incipits/explícitos modernizados como en los originales. Cuando intente identificar un texto, repita la búsqueda utilizando variantes de las palabras menos comunes. En algunos casos, en particular en el caso de textos con un gran número de copias y sin edición moderna, los íncipits y los explícitos se han registrado solo en los registros de copias. Este es particularmente el caso de BETA.<br/>Para localizar un texto poético, en <b>Incipit</b> busque cualquier palabra o palabras que aparezcan en la primera línea.'
        },
        associated_person: {
          label: 'Persona asociada',
          hint: ''
        },
        place_composition: {
          label: 'Lugar de composición',
          hint: ''
        },
        date_composition: {
          label: 'Fecha de composición',
          hint: 'Busque por aaaa y/o mm y/o dd. Una búsqueda aquí podría devolver la fecha de composición, confirmación, revisión, traducción, promulgación, etc.'
        },
        library: {
          label: 'Biblioteca',
          hint: 'Search by the current or former name of the library that holds the manuscript or printed edition.'
        },
        city: {
          label: 'Ciudad',
          hint: ''
        },
        call_number: {
          label: 'Signatura',
          hint: ''
        },
        collection: {
          label: 'Colección',
          hint: ''
        },
        place_production: {
          label: 'Lugar de producción',
          hint: 'Search by the name of a city or place in its modern form.'
        },
        scribe_printer: {
          label: 'Copista / impresor',
          hint: 'Search for a scribe using any form of the name. For a printer, use the name in its original form (e.g., in BITAGAP, "Hermann von Kempen" rather than "Hermão de Campos"). To learn the original form of a printer\'s name, search first in PERSON.'
        },
        publisher_patron: {
          label: 'Editorial / mecenas',
          hint: 'For a printed edition, search for the person who sponsored it using the modern form of the name. For a manuscript, search for the modern form of the name of the patron for whom it was copied.'
        },
        previous_owner: {
          label: 'Antiguo posesor',
          hint: 'Search for any person or institution that has owned the object by a person\'s name or title, by the name of a monastery, museum, auction house, etc.'
        },
        writing_surface: {
          label: 'Superficie de escritura',
          hint: ''
        },
        binding: {
          label: 'Encuadernación',
          hint: ''
        },
        watermark: {
          label: 'Marca de agua',
          hint: ''
        },
        graphic_feature: {
          label: 'Característica gráfica',
          hint: ''
        },
        type: {
          label: 'Tipo',
          hint: ''
        },
        language: {
          label: 'Idioma',
          hint: ''
        },
        poetic_form: {
          label: 'Forma poética',
          hint: ''
        }
      }
    },
    button: {
      search: 'Buscar',
      edit: 'Modificar la búsqueda',
      new_search: 'Nueva búsqueda',
      remove_filter: 'Quitar el filtro: {filter}',
      clear: 'Reinicia',
      create_item: 'Crear nuevo Elemento'
    },
    results: {
      searching: 'Buscando… las búsquedas grandes pueden tardar hasta un minuto.',
      range: 'Resultados {from}–{to} de {total}',
      not_found_hint: 'Revise la ortografía, quite algún filtro o busque en todas las bibliografías.',
      subject: 'Materia:',
      sort_by: 'Ordenar por:',
      sort_option: {
        name: 'Nombre',
        id: 'ID',
        date: 'Fecha'
      },
      not_found: 'No se ha encontrado resultados.'
    }
  },
  item: {
    label: 'Artículo',
    title: 'Título',
    description: 'Descripción',
    alias: 'Alias',
    cnum_description: 'testimonio textual',
    loading: 'Cargando el registro…',
    back_to_results: 'Volver a los resultados',
    back_to_search: 'Buscar: {type}',
    previous_result: 'Resultado anterior',
    next_result: 'Resultado siguiente',
    result_position: '{position} de {total}',
    view_in_factgrid: 'Ver en FactGrid',
    on_this_page: 'En esta página',
    show_more: 'Mostrar {count} más',
    show_all: 'Mostrar todos ({count})',
    show_details: 'Mostrar los detalles',
    notes_placeholder: 'Escriba notas…',
    notes_align: 'Alineación',
    mode: {
      read: 'Lectura',
      edit: 'Edición',
      label: 'Modo de la página'
    },
    identifiers: 'Identificadores',
    related_items: 'Elementos relacionados',
    notes: 'Notas',
    messages: {
      invalid_id: 'Identificador inválido.',
      not_found: 'No encontrado.',
      load_after_create_failed: 'El elemento se ha creado correctamente, pero ha habido un problema al cargarlo. Prueba a refrescar en unos segundos.',
      invalid_url: '¡Por favor rellene una URL válida!',
      invalid_coordinates: 'Por favor rellene unas coordenadas válidas en grados decimales, p. ej. 41.3874, 2.1686'
    },
    create: {
      button: {
        text: 'Crear elemento'
      },
      calculating_new_pbid: 'Calculando nuevo PhiloBiblon ID ..'
    },
    related: {
      manid: {
        related_ms_ed: 'Ms/Ed relacionados',
        manuscript_edition: 'Edición manuscrita',
        text: 'Texto'
      },
      texid: {
        uniform_title: 'Testimonios textuales',
        related_uniform_titles: 'Testimonios textuales relacionados'
      },
      bibid: {
        related_bibliography: 'Bibliografía relacionada'
      },
      bioid: {
        subject_references: 'Referencias del tema',
        texts: 'Textos',
        commentary: 'Comentario',
        financed_by: 'Financiado por',
        former_owners: 'Ex propietarios',
        handwritten_by: 'Escrito a mano por',
        milestones: 'Hitos',
        owner: 'Propietario',
        printed_by: 'Impreso por',
        related_individuals: 'Personas relacionadas',
        translator: 'Traductor'
      },
      copid: {
        related_copies: 'Ejemplares relacionados'
      },
      geoid: {
        career_statement: 'Declaración de carrera',
        first_known_date: 'Primera fecha conocida',
        former_owners: 'Ex propietarios',
        from_place: 'Del lugar mencionado',
        history: 'Historia',
        itinerary: 'Itinerario',
        last_known_date: 'Última fecha conocida',
        location: 'Ubicación',
        milestones: 'Hitos',
        owner: 'Propietario',
        place_of_birth: 'Lugar de nacimiento',
        place_of_death: 'Lugar de defunción',
        place_of_publication: 'Lugar de publicación',
        related_places: 'Lugares relacionados',
        religious_background: 'Antecedentes religiosos',
        religious_order: 'Orden religiosa',
        subject_references: 'Referencias del tema'
      },
      insid: {
        authors: 'Autores',
        financed_by: 'Financiado por',
        former_owners: 'Ex propietarios',
        handwritten_by: 'Escrito a mano por',
        milestones: 'Hitos',
        owner: 'Propietario',
        printed_by: 'Impreso por',
        related_individuals: 'Individuos relacionados',
        related_institutions: 'Instituciones relacionadas',
        work_context: 'Contexto de la obra',
        subject_references: 'Referencias del tema'
      },
      libid: {
        related_libraries: 'Bibliotecas relacionadas',
        present_holding: 'Posesión actual'
      },
      subid: {
        subject_references: 'Referencias del tema'
      }
    }
  },
  privacyPolicy: {
    label: 'Política de privacidad',
    tooltip: 'Usamos cookies estrictamente necesarias: estas cookies son esenciales para que usted pueda navegar por el sitio web y utilizar sus funciones, como acceder a áreas seguras del sitio o recordar el idioma seleccionado.',
    consent: {
      title: 'Datos recopilados sobre la base del consentimiento',
      desc: 'Si lo solicita y da su consentimiento, recopilamos los siguientes datos con el fin de brindarle nuestros servicios. Sus datos no se utilizan para ningún otro fin ni se comparten con terceros. Se eliminan si retira su consentimiento o solicita la finalización de estos servicios.'
    },
    comments: {
      title: 'Comentarios',
      subtitle: 'Nombre, dirección de correo electrónico, contenido del comentario',
      subtitleDesc: 'Estos datos se recopilan cuando usted deja un comentario y se muestran en el sitio web.',
      desc: 'Si dejas un comentario en el Sitio Web, tu nombre y dirección de correo electrónico también se guardarán en cookies. Esto es para tu comodidad, para que no tengas que volver a rellenar tus datos cuando dejes otro comentario. Estas cookies se guardarán en tu ordenador hasta que las elimines.'
    },
    userAgent: {
      subtitle: 'Cadena de agente de usuario de IP y navegador',
      subtitleDesc: 'Estos datos se recopilan cuando dejas un comentario.'
    },
    retentionPeriod: {
      subtitle: 'Periodo de conservación',
      subtitleDesc: 'Los datos antes mencionados se conservan indefinidamente para que podamos reconocer y aprobar automáticamente los comentarios posteriores en lugar de mantenerlos en una cola de moderación.'
    },
    legitimateInterest: {
      title: 'Datos recopilados en base a un interés legítimo',
      desc: 'En base a nuestros intereses legítimos, recopilamos los siguientes datos con el fin de gestionar este sitio web. Sus datos no se utilizan para ningún otro fin ni se comparten con terceros. Se eliminan si usted lo solicita.'
    },
    statistics: {
      title: 'Estadísticas',
      desc: 'El sitio web utiliza una versión mínima de Google Analytics, un servicio que transmite datos de tráfico del sitio web a los servidores de Google en los Estados Unidos y nos permite observar tendencias para mejorar la experiencia del usuario en nuestro sitio web. Esta versión mínima procesa datos personales como: el ID de usuario único establecido por Google Analytics, la fecha y la hora, el título de la página que se está visualizando, la URL de la página que se está visualizando, la URL de la página que se vio antes de la página actual, la resolución de la pantalla, la hora en la zona horaria local, los archivos en los que se hizo clic y se descargaron, los enlaces en los que se hizo clic a un dominio externo, el tipo de dispositivo y el país, la región y la ciudad. <br/> <br/>Puede optar por no participar en este seguimiento en cualquier momento activando la configuración "No rastrear" en su navegador.'
    },
    embedContent: {
      title: 'Contenido incrustado de otros sitios web',
      desc: 'Los artículos del sitio web pueden incluir contenido incrustado (por ejemplo, videos, gráficos, etc.). El contenido incrustado de otros sitios web se comporta exactamente de la misma manera que si el visitante hubiera visitado el otro sitio web. <br/> <br/>\nEstos sitios web pueden recopilar datos sobre usted, utilizar cookies, incorporar un seguimiento adicional de terceros y supervisar su interacción con ese contenido incrustado, incluido el seguimiento de su interacción con el contenido incrustado si tiene una cuenta y ha iniciado sesión en ese sitio web.'
    },
    rights: {
      title: 'Sus derechos en relación con sus datos',
      desc: 'Si ha dejado comentarios en el sitio web, puede solicitar recibir un archivo exportado de los datos personales que tenemos sobre usted, incluidos los datos que nos haya proporcionado. También puede solicitar que rectifiquemos o borremos los datos personales que tengamos sobre usted. Envíe su solicitud a <a href="mailto:legal{\'@\'}gdpr.eu">legal{\'@\'}gdpr.eu</a>',
      data: '• El derecho a retirar el consentimiento<br/>\n• El derecho de acceso<br/>\n• El derecho de supresión<br/>\n• El derecho de rectificación<br/>\n• El derecho a la portabilidad de los datos<br/>\n• El derecho a oponerse<br/>\n• Notificación de violaciones de datos<br/>\n• El derecho a presentar una reclamación ante una autoridad de control'
    }
  },
  messages: {
    error: {
      sparql_failed: 'No se han podido cargar los datos de FactGrid. Inténtalo de nuevo.',
      something_went_wrong: 'Algo salió mal!',
      wikibase_slow: 'Wikibase está sobrecargado. Por favor, inténtalo de nuevo en unos momentos.',
      wikibase_unreachable: 'No se ha podido conectar con Wikibase. Por favor, inténtalo de nuevo.',
      wikibase_malformed_input: 'Entrada malformada. Por favor, comprueba los valores e inténtalo de nuevo.',
      wikibase_save_failed: 'Error al guardar. Por favor, inténtalo de nuevo.',
      wikibase_edit_conflict: 'Se ha detectado un conflicto de edición. Por favor, recarga y vuelve a intentarlo.',
      wikibase_readonly: 'Wikibase está en modo de solo lectura. Por favor, inténtalo más tarde.',
      wikibase_ratelimited: 'Demasiadas solicitudes. Por favor, espera e inténtalo de nuevo.',
      wikibase_blocked: 'Tu cuenta ha sido bloqueada.',
      auth: {
        login_failed: 'Error al iniciar sesión. Por favor, inténtalo de nuevo.'
      },
      session: {
        expired: 'Sesión expirada'
      },
      inputs: {
        label: 'Por favor, rellena la etiqueta',
        fill: 'Por favor, rellene los campos',
        description: 'Por favor, rellena la descripción',
        initial_claims: 'Los enunciados todavía se están cargando',
        claim_value_missing: 'Por favor, rellena el valor del enunciado para "{propertyLabel}"',
        qualifier_value_missing: '"{propertyLabel}" necesita un valor para "{qualifierLabel}"',
        incomplete_date: 'Por favor, introduce una fecha completa (año, mes y día) para el calificador "{propertyLabel}"',
        language_mismatch: 'La lengua de la interfaz no coincide con la bibliografía. Para BETA usa español, para BITECA catalán, para BITAGAP portugués.'
      },
      creation: {
        pbid_already_exists: 'El PhiloBiblon ID "{pbid}" ya existe en {item}.'
      }
    },
    success: {
      updated: 'Actualizada con éxito',
      deleted: 'Eliminada con éxito'
    }
  },
  error: {
    not_found: 'No se ha encontrado la página',
    home: 'Ir a la página de inicio'
  },
  wiki: {
    search: {
      placeholder: 'Buscar en PhiloBiblon',
      index_loading: 'El índice de búsqueda se está cargando, inténtelo de nuevo en unos minutos.',
      no_results: 'No se han encontrado resultados.'
    }
  },
  footer: {
    bibliographies: 'Bibliografías',
    citation: 'Volumen 2025, Número 1 (Enero) ISSN 1096-6609'
  }
}
