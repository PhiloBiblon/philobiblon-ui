export default {
  common: {
    open_original_image: 'Obre la imatge original',
    retry: 'Torna-ho a provar',
    label: 'Etiqueta',
    property: 'Propietat',
    value: 'Valor',
    no_data: 'No hi ha dades disponibles',
    type_to_search: 'Escriviu per cercar',
    loading: 'Carregant..',
    language: 'Idioma',
    language_selector: 'Selecciona idioma',
    amount: 'Quantitat',
    unit: 'Unitat',
    date: 'Data',
    date_placeholder: 'AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
    date_format_error: 'Data no vàlida. Useu: AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
    calendar: 'Calendari',
    from: 'Des de',
    to: 'a',
    add: 'afegir',
    add_reference: 'afegir referència',
    reference_count: '{count} referència | {count} referències',
    add_value: 'afegir valor',
    add_qualifier: 'afegir qualificador',
    add_claim: 'afegir declaració',
    save: 'desa',
    remove: 'elimina',
    cancel: 'Cancel·lar',
    create: 'Crear',
    sort_ascending: 'Ascendent',
    sort_descending: 'Descendent',
    view_on_map: 'Mostra al mapa'
  },
  menu: {
    label: 'Menú principal',
    toggle: 'Obre o tanca el menú',
    close_search: 'Tanca la cerca',
    skip_to_content: 'Ves al contingut',
    item: {
      welcome: {
        label: 'Benvingut'
      },
      search: {
        label: 'Cercar',
        item: {
          texid: {
            label: 'Obra',
            desc: 'Els textos i els seus autors'
          },
          libid: {
            label: 'Biblioteca',
            desc: 'Biblioteques i arxius que conserven les fonts'
          },
          insid: {
            label: 'Institució',
            desc: 'Convents, ordes religiosos, universitats i altres entitats'
          },
          bioid: {
            label: 'Persona',
            desc: 'Autors, traductors, copistes, impressors i posseïdors'
          },
          bibid: {
            label: 'Referència',
            desc: 'Bibliografia secundària: llibres, articles i catàlegs'
          },
          manid: {
            label: 'MsEd',
            desc: 'Manuscrits i edicions impreses'
          },
          geoid: {
            label: 'Geografia',
            desc: 'Llocs relacionats amb els textos, les persones i els llibres'
          },
          subid: {
            label: 'Assumpte',
            desc: 'Encapçalaments de matèria'
          },
          cnum: {
            label: 'Testimoni textual',
            desc: 'Cada còpia conservada d\'una obra, manuscrita o impresa'
          },
          copid: {
            label: 'Exemplar addicional',
            desc: 'Altres exemplars conservats d\'una edició impresa'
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
            label: 'Institució'
          },
          bioid: {
            label: 'Persona'
          },
          bibid: {
            label: 'Referència'
          },
          manid: {
            label: 'MsEd'
          },
          geoid: {
            label: 'Geografia'
          },
          subid: {
            label: 'Assumpte'
          },
          cnum: {
            label: 'Testimoni textual'
          },
          copid: {
            label: 'Exemplar addicional'
          }
        }
      },
      help: {
        label: 'Ajuda'
      },
      resources: {
        label: 'Recursos'
      },
      how_to_cite: {
        label: 'Com citar PhiloBiblon'
      },
      collaborate: {
        label: 'Col·laboreu'
      },
      about: {
        label: 'Sobre PhiloBiblon'
      }
    }
  },
  auth: {
    login: {
      label: 'Iniciar sessió',
      success: 'Benvingut {name}!'
    },
    logout: {
      label: 'Tancar sessió',
      success: 'Fins la propera!'
    },
    session: {
      expiring_soon: 'La teva sessió caducarà en {minutes} minuts. Desa la teva feina o torna a iniciar sessió per continuar connectat.',
      expired: 'La teva sessió ha caducat. Torna a iniciar sessió per continuar.'
    }
  },
  welcome: {
    tagline: 'Textos en les llengües romàniques de la península Ibèrica, de l\'edat mitjana als inicis del Renaixement',
    search_hint: 'Obres, persones, manuscrits, llocs… pel nom o per l\'ID de PhiloBiblon',
    record_types: 'Cerca per tipus de registre'
  },
  search: {
    form: {
      common: {
        find_text: 'Cerca text',
        index_loading: 'Preparant les dades de cerca, pot trigar un moment…',
        field_help: 'Ajuda: {field}',
        section: {
          advanced: 'Cerca avançada',
          external_description: 'Descripció externa'
        },
        group: {
          label: 'Base de dades',
          beta: 'castellà',
          bitagap: 'gallegoportuguès',
          biteca: 'català'
        },
        group_all: {
          label: 'Tots'
        },
        bitagap_group: {
          label: 'Subgrup',
          options: {
            all: 'Omnia',
            original: 'Original',
            cartas: 'Cartes'
          }
        },
        simple_search: {
          label: 'Cerca simple',
          hint: 'Utilitzeu aquest camp per cercar informació que no es pugui localitzar als camps amb nom. Per exemple, a <b>MsEd</b>, informació codicològica; o, a WORK, escriviu “trad*” a <b>Cerca senzilla</b> per produir una llista d\'obres que s\'han traduït de la seva llengua original.'
        },
        q_number: {
          label: 'Número Q',
          hint: 'El número Q de Wikibase.'
        },
        philobiblon_id: {
          label: 'PhiloBiblon ID',
          hint: 'Introduïu només el número d\'identificació de PhiloBiblon.'
        },
        subject: {
          label: 'Matèria',
          hint: 'Quan cerqueu a Subjecte, tingueu en compte que el seu ús no és uniforme a totes les pàgines de cerca ni a les tres bibliografies.<br/>Cerqueu utilitzant un encapçalament complet o qualsevol paraula continguda en qualsevol encapçalament (p. ex., un nom de lloc). Per motius tècnics, només es pot cercar un encapçalament de matèria alhora. Les cerques de dos encapçalaments de matèries diferents o de paraules de dos encapçalaments de matèries diferents no retornaran resultats. Al BITAGAP, per exemple, cerqueu “milagres” o “mariologia”, però no “milagres” i “mariologia”.'
        },
        place: {
          label: 'Lloc',
          hint: 'Els noms de llocs apareixen a diverses pàgines de cerca: TREBALL - <b>Lloc de composició</b>; PERSONA - <b>Lloc associat</b>; BIBLIOTECA - <b>Ciutat</b>; REFERÈNCIA - <b>Lloc de publicació</b>; MSED - <b>Ciutat</b>.'
        },
        date: {
          label: 'Data',
          hint: 'In fields that include dates, search by any combination of year (yyyy) and/or month (mm) and/or day (dd). A search returns dates as yyyy-mm-dd (1379-01-31 is January 31, 1379). Search using this format or more simply, the year: “1379” returns all texts written in 1379; “1379 01” or “01 1379” returns all texts written on the first of each month of 1379 and on any day of January of 1379. Note: Year dates frequently form part of titles in WORK and can be used to search for the same.',
          error: {
            invalid_date: 'Data no vàlida. Useu: AAAA, AAAA-MM, AAAA-MM-DD, MM-DD o DD',
            invalid_year: 'L\'any ha d\'estar entre 0 i 2125'
          }
        },
        personal_name: {
          label: 'Nom personal',
          hint: 'Per cercar un nom personal com a <b>Autor</b> d\'un text a WORK, utilitzeu qualsevol forma del nom, original, traduït o variant. Per exemple, cerqueu "Benedictus", "Bento", "Benet" o "Benito".<br/>A totes les altres pàgines de cerca i en tots els altres camps, com ara persones (associades), autors de referències secundàries, anteriors propietaris, traductors, mecenes, copistes, editors, és a dir, per a qualsevol nom personal cercat en qualsevol camp que no sigui el d\'Author in WORK, utilitzeu la versió moderna del nom.<br/>Consell: per identificar la forma moderna d\'un nom. nom, cerca en PERSONA qualsevol forma de <b>Nom</b>, original, traduït, pseudònim, etc.'
        },
        search_type: {
          label: 'Paraules que han de coincidir',
          all_words: 'Totes les paraules',
          any_word: 'Qualsevol paraula'
        }
      },
      texid: {
        author: {
          label: 'Autor',
          hint: 'Per cercar un nom personal com a <b>Autor</b> d\'un text a WORK, utilitzeu qualsevol forma del nom, original, traduït o variant. Per exemple, cerqueu "Benedictus", "Bento", "Benet" o "Benito".<br/>A totes les altres pàgines de cerca i en tots els altres camps, com ara persones (associades), autors de referències secundàries, anteriors propietaris, traductors, mecenes, copistes, editors, és a dir, per a qualsevol nom personal cercat en qualsevol camp que no sigui el d\'Author in WORK, utilitzeu la versió moderna del nom.<br/>Consell: per identificar la forma moderna d\'un nom. nom, cerca en PERSONA qualsevol forma de <b>Nom</b>, original, traduït, pseudònim, etc.'
        },
        title: {
          label: 'Títol',
          hint: 'Cerca obres en prosa utilitzant la forma moderna del títol o, per a una obra traduïda, l\'original o el títol traduït. Per a una cerca àmplia, la primera (p. ex., "vida") generalment retornarà més obres que la segona ("vita"). Totes les cerques retornen obres segons qualsevol dels seus títols coneguts. També podeu utilitzar (qualsevol part de) una data per cercar en aquest camp. Per a textos poètics individuals, vegeu <b>Incipit/Explicit</b> a continuació, tret que el poema tingui un títol d\'ús habitual, per exemple, a BITAGAP, Poema da Batalha do Salado. També es poden cercar títols de cançoners (p. ex., Cancioneiro da Ajuda, Cancionero de Estúñiga, Cançoner dels Masdovelles) en aquest camp.'
        },
        incipit: {
          label: 'Incipit',
          hint: 'Aquest important camp de cerca pot ajudar a identificar un text.<br/>Per a cada obra, hi ha (a) un registre mestre (amb un <b>tèxid</b> únic) i (b) una sèrie de registres per a cada còpia supervivent coneguda de l\'obra (cadascun amb un <b>cnum</b> únic). Per als primers, s\'han modernitzat els íncipits/explícits; per a aquests últims, els incipits/explícits es reprodueixen paleogràficament o semipaleogràficament, segons la bibliografia (amb o sense marques de supressió, abreviatures resoltes o no resoltes, faltes d\'ortografia, etc.) tal com es troba al manuscrit o a l\'edició impresa o com es transcriu en una secundària. font. Una cerca en aquest camp hauria de retornar una llista d\'obres basada tant en els incipits/explícits modernitzats com en els originals. Quan intenteu identificar un text, repetiu la cerca utilitzant variants de les paraules menys habituals. En alguns casos, especialment per a textos amb un gran nombre de còpies i sense edició moderna, només s\'han registrat incipits i explícits als registres de còpia. Aquest és especialment el cas de BETA.<br/>Per localitzar un text poètic, a <b>Incipit</b> cerca qualsevol paraula o paraules que apareguin a la primera línia.'
        },
        explicit: {
          label: 'Explicit',
          hint: 'Aquest important camp de cerca pot ajudar a identificar un text.<br/>Per a cada obra, hi ha (a) un registre mestre (amb un <b>tèxid</b> únic) i (b) una sèrie de registres per a cada còpia supervivent coneguda de l\'obra (cadascun amb un <b>cnum</b> únic). Per als primers, s\'han modernitzat els íncipits/explícits; per a aquests últims, els incipits/explícits es reprodueixen paleogràficament o semipaleogràficament, segons la bibliografia (amb o sense marques de supressió, abreviatures resoltes o no resoltes, faltes d\'ortografia, etc.) tal com es troba al manuscrit o a l\'edició impresa o com es transcriu en una secundària. font. Una cerca en aquest camp hauria de retornar una llista d\'obres basada tant en els incipits/explícits modernitzats com en els originals. Quan intenteu identificar un text, repetiu la cerca utilitzant variants de les paraules menys habituals. En alguns casos, especialment per a textos amb un gran nombre de còpies i sense edició moderna, només s\'han registrat incipits i explícits als registres de còpia. Aquest és especialment el cas de BETA.<br/>Per localitzar un text poètic, a <b>Incipit</b> cerca qualsevol paraula o paraules que apareguin a la primera línia.'
        },
        associated_person: {
          label: 'Persona relacionada',
          hint: ''
        },
        place_composition: {
          label: 'Lloc de composició',
          hint: ''
        },
        date_composition: {
          label: 'Data de composició',
          hint: 'Cerca aaaa i/o mm i/o dd. Una cerca aquí pot retornar la data de composició, confirmació, revisió, traducció, promulgació, etc.'
        },
        type: {
          label: 'Tipus',
          hint: ''
        },
        language: {
          label: 'Idioma',
          hint: ''
        },
        poetic_form: {
          label: 'Forma poètica',
          hint: ''
        }
      },
      libid: {
        city: {
          label: 'Ciutat',
          hint: 'Cerca pel nom de la ciutat en la seva llengua materna (p. ex., Nova York, Florència, etc.).'
        },
        library: {
          label: 'Biblioteca',
          hint: 'Cerca per qualsevol dels noms formals o d\'ús habitual de la biblioteca (p. ex., en BETA, cerca Real Biblioteca, Biblioteca de Palacio o simplement Palacio).'
        },
        call_number: {
          label: 'Número d\'inventari',
          hint: ''
        }
      },
      insid: {
        institution: {
          label: 'Institució',
          hint: 'Cerqueu per qualsevol dels noms formals o d\'ús habitual de la institució (p. ex., a BETA, cerqueu Universidad Complutense, Universidad de Madrid o Universidad Central).'
        },
        city: {
          label: 'Ciutat',
          hint: 'Busquis el nom de la ciutat en la llengua original (v.g. London, New York, llevat d\'aquells que van pertànyer a la Corona d\'Aragó i tradicionalment als estudis de catalanística s\'esmenten pel seu nom català (v.g. Sogorb, Morvedre o Saragossa) o transliterat, si és el cas, v.g., Sankt Peterburg.'
        },
        institution_type: {
          label: 'Tipus d\'institució',
          hint: 'Cerca per tipus d\'institució.'
        }
      },
      bioid: {
        name: {
          label: 'Nom',
          hint: ''
        },
        title: {
          label: 'Títol',
          hint: 'Es refereix a un títol conferit a un individu (pel rei, noble; Església; per a un període determinat, hereditari o de per vida). També podeu cercar qualsevol lloc al qual s\'adjunta el títol conferit (p. ex., a BITAGAP, Bispo Ourense, Rei Castela Leão).'
        },
        date: {
          label: 'Data',
          hint: 'Cerqueu la data de naixement, la mort, l\'adjudicació d\'un títol o un altre esdeveniment important.'
        },
        associated_place: {
          label: 'Lloc relacionat',
          hint: 'Cerqueu el lloc (en la forma moderna) de naixement, mort, residència o un altre esdeveniment important.'
        },
        religious_order: {
          label: 'Ordre religiós o militar',
          hint: 'Per a les ordres religioses, cerqueu per la sigla estàndard, per exemple, OSB, OFM, SJ, Ocist. Tingueu en compte que la identificació de professions és esporàdica a les tres bibliografies.<br/>NOTA: la secció Persones associades de cada registre s\'ha de tractar amb precaució, especialment per a aquells individus amb nombroses relacions. El programa de base de dades està dissenyat per establir un enllaç recíproc entre dos registres automàticament. Així, quan el registre de "Juana la Loca" (bioide BETA 7208) es va vincular al de Fernando V (bioide 1104) com a filla seva, el seu registre es va actualitzar automàticament per mostrar-lo com el seu pare. Malauradament, a causa d\'errors de programació, aquest procés d\'actualització automàtica de vegades va establir enllaços erronis amb altres registres. Amb el temps, aquests errors s\'eliminaran. Demanem la col·laboració dels nostres usuaris per ajudar-nos a identificar-los.'
        },
        profession: {
          label: 'Professió, ofici o ocupació',
          hint: 'Per a professions, consulteu la llista a les pàgines d\'ajuda relacionades.'
        },
        religion: {
          label: 'Religió',
          hint: ''
        },
        related_institution: {
          label: 'Institució relacionada',
          hint: 'Cerqueu persones associades a una institució específica.'
        },
        associated_person: {
          label: 'Persona associada',
          hint: 'Cerqueu persones relacionades amb aquest individu (relacions familiars, professionals i d\'altre tipus).'
        }
      },
      bibid: {
        author: {
          label: 'Autor/Creador',
          hint: 'Cerca per qualsevol forma o part del nom de l\'<b>autor</b> (d\'una monografia o d\'un article) i per qualsevol persona associada a l\'obra <b>que no sigui l\'autor</b> (p. ex., autor de pròleg, coordinador, editor o director de sèrie o col·lecció, etc.).'
        },
        title: {
          label: 'Títol',
          hint: 'Cerca per monografia o títol de l\'article (senceres o parcials, paraules més distintives).'
        },
        date: {
          label: 'Data',
          hint: 'Cerca per any de publicació.'
        },
        volume: {
          label: 'Revista / volum col·lectiu',
          hint: 'Cerca per títol de la revista (impresa o electrònica) o volum recopilat (actes o actes de congressos, volums d\'homenatge, etc.).'
        },
        place_publication: {
          label: 'Lloc d\'edició',
          hint: 'Cerca pel nom de la ciutat de publicació en la seva llengua materna.'
        },
        publisher: {
          label: 'Editor',
          hint: 'Cerca per editor (p. ex., "University of California Press").'
        },
        series: {
          label: 'Serie / Col·lecció',
          hint: 'Cerca per sèries (p. ex., a BITAGAP, “Subsídios para a história da arte”).'
        },
        locations: {
          label: 'Localització d’exemplars',
          hint: ''
        },
        international_standard_number: {
          label: 'Número estàndard internacional (ISBN, ISSN)',
          hint: ''
        },
        type: {
          label: 'Tipus',
          hint: ''
        }
      },
      manid: {
        city: {
          label: 'Ciutat',
          hint: ''
        },
        library: {
          label: 'Biblioteca',
          hint: 'Search by the current or former name of the library that holds the manuscript or printed edition.'
        },
        collection: {
          label: 'Col·lecció',
          hint: ''
        },
        date_of_artifact: {
          label: 'Data del objecte',
          hint: ''
        },
        date_of_publication: {
          label: 'Data de publicació',
          hint: ''
        },
        place_production: {
          label: 'Lloc de producció',
          hint: 'Search by the name of a city or place in its modern form.'
        },
        scribe_printer: {
          label: 'Copista / impressor',
          hint: 'Search for a scribe using any form of the name. For a printer, use the name in its original form (e.g., in BITAGAP, “Hermann von Kempen” rather than “Hermão de Campos”). To learn the original form of a printer\'s name, search first in PERSON.'
        },
        publisher_patron: {
          label: 'Editor / mecenes',
          hint: 'For a printed edition, search for the person who sponsored it using the modern form of the name. For a manuscript, search for the modern form of the name of the patron for whom it was copied.'
        },
        previous_owner: {
          label: 'Antic posseïdor',
          hint: 'Search for any person or institution that has owned the object by a person\'s name or title, by the name of a monastery, museum, auction house, etc.'
        },
        associated_person: {
          label: 'Persona relacionada',
          hint: ' Search using any form of the name. A search returns the name of a binder, illuminator, annotator, etc.'
        },
        call_number: {
          label: 'Número d\'inventari',
          hint: ''
        },
        title: {
          label: 'Títol',
          hint: ''
        },
        type: {
          label: 'Tipus',
          hint: ''
        },
        writing_surface: {
          label: 'Superfície d\'escriptura',
          hint: ''
        },
        format: {
          label: 'Format',
          hint: ''
        },
        binding: {
          label: 'Enquadernació',
          hint: ''
        },
        collation: {
          label: 'Col·lació',
          hint: ''
        },
        hand: {
          label: 'Mà',
          hint: ''
        },
        font: {
          label: 'Tipus de lletra',
          hint: ''
        },
        watermark: {
          label: 'Filigrana',
          hint: ''
        },
        graphic_feature: {
          label: 'Característica gràfica',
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
          label: 'Tipus',
          hint: ''
        },
        class: {
          label: 'Classe',
          hint: ''
        }
      },
      subid: {
        subject: {
          label: 'Matèria',
          hint: ''
        }
      },
      cnum: {
        witness_of: {
          label: 'Testimoni de',
          hint: 'Cerca per l\'obra (texid) de la qual aquest és un testimoni textual.'
        },
        part_of: {
          label: 'Part de',
          hint: 'Cerca pel manuscrit o edició (manid) que conté aquest testimoni textual.'
        },
        author: {
          label: 'Autor',
          hint: 'Per cercar un nom personal com a <b>Autor</b> d\'un text a WORK, utilitzeu qualsevol forma del nom, original, traduït o variant. Per exemple, cerqueu "Benedictus", "Bento", "Benet" o "Benito".<br/>A totes les altres pàgines de cerca i en tots els altres camps, com ara persones (associades), autors de referències secundàries, anteriors propietaris, traductors, mecenes, copistes, editors, és a dir, per a qualsevol nom personal cercat en qualsevol camp que no sigui el d\'Author in WORK, utilitzeu la versió moderna del nom.<br/>Consell: per identificar la forma moderna d\'un nom. nom, cerca en PERSONA qualsevol forma de <b>Nom</b>, original, traduït, pseudònim, etc.'
        },
        incipit: {
          label: 'Incipit',
          hint: 'Aquest important camp de cerca pot ajudar a identificar un text.<br/>Per a cada obra, hi ha (a) un registre mestre (amb un <b>tèxid</b> únic) i (b) una sèrie de registres per a cada còpia supervivent coneguda de l\'obra (cadascun amb un <b>cnum</b> únic). Per als primers, s\'han modernitzat els íncipits/explícits; per a aquests últims, els incipits/explícits es reprodueixen paleogràficament o semipaleogràficament, segons la bibliografia (amb o sense marques de supressió, abreviatures resoltes o no resoltes, faltes d\'ortografia, etc.) tal com es troba al manuscrit o a l\'edició impresa o com es transcriu en una secundària. font. Una cerca en aquest camp hauria de retornar una llista d\'obres basada tant en els incipits/explícits modernitzats com en els originals. Quan intenteu identificar un text, repetiu la cerca utilitzant variants de les paraules menys habituals. En alguns casos, especialment per a textos amb un gran nombre de còpies i sense edició moderna, només s\'han registrat incipits i explícits als registres de còpia. Aquest és especialment el cas de BETA.<br/>Per localitzar un text poètic, a <b>Incipit</b> cerca qualsevol paraula o paraules que apareguin a la primera línia.'
        },
        explicit: {
          label: 'Explicit',
          hint: 'Aquest important camp de cerca pot ajudar a identificar un text.<br/>Per a cada obra, hi ha (a) un registre mestre (amb un <b>tèxid</b> únic) i (b) una sèrie de registres per a cada còpia supervivent coneguda de l\'obra (cadascun amb un <b>cnum</b> únic). Per als primers, s\'han modernitzat els íncipits/explícits; per a aquests últims, els incipits/explícits es reprodueixen paleogràficament o semipaleogràficament, segons la bibliografia (amb o sense marques de supressió, abreviatures resoltes o no resoltes, faltes d\'ortografia, etc.) tal com es troba al manuscrit o a l\'edició impresa o com es transcriu en una secundària. font. Una cerca en aquest camp hauria de retornar una llista d\'obres basada tant en els incipits/explícits modernitzats com en els originals. Quan intenteu identificar un text, repetiu la cerca utilitzant variants de les paraules menys habituals. En alguns casos, especialment per a textos amb un gran nombre de còpies i sense edició moderna, només s\'han registrat incipits i explícits als registres de còpia. Aquest és especialment el cas de BETA.<br/>Per localitzar un text poètic, a <b>Incipit</b> cerca qualsevol paraula o paraules que apareguin a la primera línia.'
        },
        associated_person: {
          label: 'Persona relacionada',
          hint: ''
        },
        place_composition: {
          label: 'Lloc de composició',
          hint: ''
        },
        date_composition: {
          label: 'Data de composició',
          hint: 'Cerca aaaa i/o mm i/o dd. Una cerca aquí pot retornar la data de composició, confirmació, revisió, traducció, promulgació, etc.'
        },
        library: {
          label: 'Biblioteca',
          hint: 'Search by the current or former name of the library that holds the manuscript or printed edition.'
        },
        city: {
          label: 'Ciutat',
          hint: ''
        },
        call_number: {
          label: 'Número d\'inventari',
          hint: ''
        },
        collection: {
          label: 'Col·lecció',
          hint: ''
        },
        place_production: {
          label: 'Lloc de producció',
          hint: 'Search by the name of a city or place in its modern form.'
        },
        scribe_printer: {
          label: 'Copista / impressor',
          hint: 'Search for a scribe using any form of the name. For a printer, use the name in its original form (e.g., in BITAGAP, "Hermann von Kempen" rather than "Hermão de Campos"). To learn the original form of a printer\'s name, search first in PERSON.'
        },
        publisher_patron: {
          label: 'Editor / mecenes',
          hint: 'For a printed edition, search for the person who sponsored it using the modern form of the name. For a manuscript, search for the modern form of the name of the patron for whom it was copied.'
        },
        previous_owner: {
          label: 'Antic posseïdor',
          hint: 'Search for any person or institution that has owned the object by a person\'s name or title, by the name of a monastery, museum, auction house, etc.'
        },
        writing_surface: {
          label: 'Superfície d\'escriptura',
          hint: ''
        },
        binding: {
          label: 'Enquadernació',
          hint: ''
        },
        watermark: {
          label: 'Filigrana',
          hint: ''
        },
        graphic_feature: {
          label: 'Característica gràfica',
          hint: ''
        },
        type: {
          label: 'Tipus',
          hint: ''
        },
        language: {
          label: 'Idioma',
          hint: ''
        },
        poetic_form: {
          label: 'Forma poètica',
          hint: ''
        }
      }
    },
    button: {
      search: 'Cercar',
      edit: 'Modifica la cerca',
      new_search: 'Nova cerca',
      remove_filter: 'Treu el filtre: {filter}',
      clear: 'Reinicia',
      create_item: 'Crear nou Element'
    },
    results: {
      searching: 'S\'està cercant… les cerques grans poden trigar fins a un minut.',
      range: 'Resultats {from}–{to} de {total}',
      not_found_hint: 'Reviseu l\'ortografia, traieu algun filtre o cerqueu en totes les bibliografies.',
      subject: 'Matèria:',
      sort_by: 'Ordenar per:',
      sort_option: {
        name: 'Nom',
        id: 'ID',
        date: 'Data'
      },
      not_found: 'No s\'han trobat resultats.'
    }
  },
  item: {
    label: 'Item',
    title: 'Títol',
    description: 'Descripció',
    alias: 'Àlies',
    cnum_description: 'testimoni textual',
    loading: 'S\'està carregant el registre…',
    back_to_results: 'Torna als resultats',
    back_to_search: 'Cerca: {type}',
    previous_result: 'Resultat anterior',
    next_result: 'Resultat següent',
    result_position: '{position} de {total}',
    view_in_factgrid: 'Mostra a FactGrid',
    on_this_page: 'En aquesta pàgina',
    show_more: 'Mostra\'n {count} més',
    show_all: 'Mostra\'ls tots ({count})',
    show_details: 'Mostra els detalls',
    notes_placeholder: 'Escriviu notes…',
    notes_align: 'Alineació',
    mode: {
      read: 'Lectura',
      edit: 'Edició',
      label: 'Mode de la pàgina'
    },
    identifiers: 'Identificadors',
    related_items: 'Elements relacionats',
    notes: 'Notes',
    messages: {
      invalid_id: 'Identificador invàlid.',
      not_found: 'No trobat.',
      load_after_create_failed: "L'ítem s'ha creat correctament, però hi ha hagut un problema en carregar-lo. Prova de refrescar en uns segons.",
      invalid_url: 'Si us plau, ompliu un URL vàlid!',
      invalid_coordinates: 'Si us plau, ompliu unes coordenades vàlides en graus decimals, p. ex. 41.3874, 2.1686'
    },
    create: {
      button: {
        text: 'Crear element'
      },
      calculating_new_pbid: 'Calculant nou PhiloBiblon ID ..'
    },
    related: {
      manid: {
        related_ms_ed: 'Ms/Ed relacionats',
        manuscript_edition: 'Edició manuscrita',
        text: 'Text'
      },
      texid: {
        uniform_title: 'Testimonis textuals',
        related_uniform_titles: 'Testimonis textuals relacionats'
      },
      bibid: {
        related_bibliography: 'Bibliografia relacionada'
      },
      bioid: {
        subject_references: 'Referències temàtiques',
        texts: 'Textos',
        commentary: 'Comentari',
        financed_by: 'Finançat per',
        former_owners: 'Antics propietaris',
        handwritten_by: 'Escrit a mà per',
        milestones: 'Fites',
        owner: 'Propietari',
        printed_by: 'Imprès per',
        related_individuals: 'Persones relacionades',
        translator: 'Traductor'
      },
      copid: {
        related_copies: 'Còpies relacionades'
      },
      geoid: {
        career_statement: 'Declaració de carrera profissional',
        first_known_date: 'Primera data coneguda',
        former_owners: 'Antics propietaris',
        from_place: 'Del lloc esmentat',
        history: 'Història',
        itinerary: 'Itinerari',
        last_known_date: 'Última data coneguda',
        location: 'Ubicació',
        milestones: 'Fites',
        owner: 'Propietari',
        place_of_birth: 'Lloc de naixement',
        place_of_death: 'Lloc de la defunció',
        place_of_publication: 'Lloc de publicació',
        related_places: 'Llocs relacionats',
        religious_background: 'Antecedents religiosos',
        religious_order: 'Ordre religiós',
        subject_references: 'Referències temàtiques'
      },
      insid: {
        authors: 'Autors',
        financed_by: 'Finançat per',
        former_owners: 'Antics propietaris',
        handwritten_by: 'Escrit a mà per',
        milestones: 'Fites',
        owner: 'Propietat',
        printed_by: 'Imprès per',
        related_individuals: 'Individus relacionats',
        related_institutions: 'Institucions relacionades',
        work_context: 'Context de l\'obra',
        subject_references: 'Referències temàtiques'
      },
      libid: {
        related_libraries: 'Biblioteques relacionades',
        present_holding: 'Actual possessió'
      },
      subid: {
        subject_references: 'Referències temàtiques'
      }
    }
  },
  privacyPolicy: {
    label: 'Política de privacitat',
    tooltip: 'Utilitzem galetes estrictament necessàries: aquestes cookies són essencials perquè navegueu pel lloc web i utilitzeu les seves funcions, com ara accedir a àrees segures del lloc o recordar l\'idioma escollit.',
    consent: {
      title: 'Dades recollides sobre la base del consentiment',
      desc: 'A la vostra sol·licitud i expressió de consentiment, recollim les dades següents amb la finalitat de proporcionar-vos serveis. Les vostres dades no s\'utilitzen per a cap altra finalitat ni es comparteixen amb tercers. S\'elimina quan retireu el vostre consentiment o la vostra sol·licitud de rescissió d\'aquests serveis.'
    },
    comments: {
      title: 'Comentaris',
      subtitle: 'Nom, adreça de correu electrònic, contingut del comentari',
      subtitleDesc: 'aquestes dades es recullen quan deixeu un comentari i es mostren al lloc web.',
      desc: 'Si deixeu un comentari al lloc web, el vostre nom i adreça de correu electrònic també es desaran a les galetes. Aquestes són per a la teva comoditat perquè no hagis d\'omplir les teves dades de nou quan deixis un altre comentari. Aquestes galetes es desaran al vostre ordinador fins que les suprimiu.'
    },
    userAgent: {
      subtitle: 'IP i cadena d\'agent d\'usuari del navegador',
      subtitleDesc: 'aquestes dades es recullen quan deixeu un comentari.'
    },
    retentionPeriod: {
      subtitle: 'Període de retenció',
      subtitleDesc: 'les dades esmentades es conserven indefinidament perquè puguem reconèixer i aprovar qualsevol comentari de seguiment automàticament en lloc de mantenir-los en una cua de moderació.'
    },
    legitimateInterest: {
      title: 'Dades recollides sobre la base d\'un interès legítim',
      desc: 'Basant-nos en els nostres interessos legítims, recopilem les dades següents amb la finalitat d\'executar aquest lloc web. Les vostres dades no s\'utilitzen per a cap altra finalitat ni es comparteixen amb tercers. S\'elimina a petició vostra.'
    },
    statistics: {
      title: 'Estadístiques',
      desc: 'El lloc web utilitza una versió mínima de Google Analytics, un servei que transmet dades de trànsit del lloc web als servidors de Google als Estats Units i ens permet notar tendències per millorar l\'experiència de l\'usuari al nostre lloc web. Aquesta compilació mínima processa dades personals com ara: l\'identificador d\'usuari únic establert per Google Analytics, la data i l\'hora, el títol de la pàgina que es visualitza, l\'URL de la pàgina que es visualitza, l\'URL de la pàgina que es va veure abans de la pàgina actual, la resolució de la pantalla, l\'hora a la zona horària local, els fitxers en què s\'ha fet clic i s\'ha baixat, els enllaços als quals s\'ha fet clic a un domini extern, el tipus de dispositiu i el país, la regió i la ciutat. <br/> <br/>Podeu desactivar aquest seguiment en qualsevol moment activant la configuració "No rastrejar" al vostre navegador.'
    },
    embedContent: {
      title: 'Contingut incrustat d\'altres llocs web',
      desc: 'Els articles del lloc web poden incloure contingut incrustat (per exemple, vídeos, gràfics, etc.). El contingut incrustat d\'altres llocs web es comporta exactament de la mateixa manera que si el visitant hagués visitat l\'altre lloc web. <br/> <br/>\nAquests llocs web poden recopilar dades sobre vostè, utilitzar galetes, incrustar un seguiment addicional de tercers i supervisar la seva interacció amb aquest contingut incrustat, inclòs el seguiment de la seva interacció amb el contingut incrustat si teniu un compte i heu iniciat sessió en aquest lloc web.'
    },
    rights: {
      title: 'Els teus drets sobre les teves dades',
      desc: 'Si heu deixat comentaris al lloc web, podeu sol·licitar rebre un fitxer exportat de les dades personals que tenim sobre vosaltres, incloses les dades que ens hàgiu proporcionat. També podeu sol·licitar que rectifiquem o esborrem qualsevol dada personal que tinguem sobre vostè. Envieu la vostra sol·licitud a <a href="mailto:legal{\'@\'}gdpr.eu">legal{\'@\'}gdpr.eu</a>',
      data: '• Dret a retirar el consentiment <br/>\n• El dret d\'accés<br/>\n• Dret a supressió<br/>\n• Dret de rectificació<br/>\n• Dret a la portabilitat de les dades<br/>\n• Dret d\'oposició<br/>\n• Notificació de violacions de dades<br/>\n• Dret a presentar una reclamació davant una autoritat de control'
    }
  },
  messages: {
    error: {
      sparql_failed: "No s'han pogut carregar les dades de FactGrid. Torna-ho a provar.",
      something_went_wrong: 'Alguna cosa ha fallat!',
      wikibase_slow: 'Wikibase està sobrecarregat. Torna-ho a provar en uns moments.',
      wikibase_unreachable: 'No s\'ha pogut connectar amb Wikibase. Torna-ho a provar.',
      wikibase_malformed_input: 'Entrada malformada. Comproveu els valors i torneu-ho a intentar.',
      wikibase_save_failed: 'El desament ha fallat. Torneu-ho a intentar.',
      wikibase_edit_conflict: 'S\'ha detectat un conflicte d\'edició. Recarregueu la pàgina i torneu-ho a intentar.',
      wikibase_readonly: 'Wikibase és de només lectura en aquest moment. Torneu-ho a intentar més tard.',
      wikibase_ratelimited: 'Massa sol·licituds. Espereu i torneu-ho a intentar.',
      wikibase_blocked: 'El vostre compte ha estat bloquejat.',
      auth: {
        login_failed: 'L\'inici de sessió ha fallat. Torneu-ho a intentar.'
      },
      session: {
        expired: 'Sessió expirada'
      },
      inputs: {
        label: 'Si us plau, ompliu l\'etiqueta',
        fill: 'Si us plau, ompliu les entrades',
        description: 'Si us plau, ompliu la descripció',
        initial_claims: 'Les afirmacions s\'estan carregant',
        claim_value_missing: 'Si us plau, ompliu el valor de l\'afirmació per a "{propertyLabel}"',
        qualifier_value_missing: '"{propertyLabel}" necessita un valor per a "{qualifierLabel}"',
        incomplete_date: 'Si us plau, ompliu una data completa (any, mes i dia) per al qualificador "{propertyLabel}"',
        language_mismatch: 'La llengua de la interfície no coincideix amb la bibliografia. Per a BETA usa el castellà, per a BITECA el català, per a BITAGAP el portuguès.'
      },
      creation: {
        pbid_already_exists: 'El PhiloBiblon ID "{pbid}" ja existeix en {item}.'
      }
    },
    success: {
      updated: "S'ha actualitzat correctament",
      deleted: "S'ha eliminat correctament"
    }
  },
  error: {
    not_found: 'No s\'ha trobat la pàgina',
    home: 'Ves a la pàgina d\'inici'
  },
  wiki: {
    search: {
      placeholder: 'Cercar en PhiloBiblon',
      index_loading: 'L\'índex de cerca s\'està carregant, torneu-ho a provar d\'aquí a uns minuts.',
      no_results: 'No s\'han trobat resultats.'
    }
  },
  footer: {
    bibliographies: 'Bibliografies',
    citation: 'Volum 2025, Número 1 (Gener) ISSN 1096-6609'
  }
}
