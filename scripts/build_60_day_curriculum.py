#!/usr/bin/env python3
"""
Expands Bica & Conversa from a dense 7-day crash course into a sustainable,
bite-sized 2-month (60-day / 8-week, 10-15 min/day) European Portuguese (PT-PT)
curriculum tailored for Spanish speakers unlearning PT-BR habits for social
gatherings in Lisbon with friends from Tondela (Beira Alta) & Aveiro.

Preserves all existing audioIds, pronunciationPairs, dialogueScenarios, and
culturalGems while adding fresh real-life PT-PT phrases for newly created days.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "src" / "data" / "courseData.json"

orig = json.loads(DATA_PATH.read_text(encoding="utf-8"))

# Index existing phrases by id so we preserve exact existing audioIds without re-synthesizing
OLD_PHRASES = {}
for d in orig["days"]:
    for ph in d["phrases"]:
        OLD_PHRASES[ph["id"]] = ph

OLD_GEMS = {g["id"]: g for g in orig["culturalGems"]}


def gem_to_phrase(gem_id: str, new_id: str, register: str = "sorpresa") -> dict:
    g = OLD_GEMS[gem_id]
    return {
        "id": new_id,
        "audioId": g["audioId"],
        "speaker": g["speaker"],
        "ptPt": g["ptPt"],
        "esMeaning": g["esMeaning"],
        "ipa": g["ipa"],
        "spanishCue": g["spanishCue"],
        "usageTip": g["whyItSurprises"],
        "register": register,
        "category": g["category"],
    }


def gem_example_to_phrase(
    gem_id: str, new_id: str, cue: str, tip: str, register: str = "sorpresa"
) -> dict:
    g = OLD_GEMS[gem_id]
    return {
        "id": new_id,
        "audioId": g["exampleAudioId"],
        "speaker": g["speaker"],
        "ptPt": g["examplePt"],
        "esMeaning": g["exampleEs"],
        "ipa": g["ipa"],
        "spanishCue": cue,
        "usageTip": tip,
        "register": register,
        "category": g["category"],
    }


def np(
    pid: str,
    speaker: str,
    pt: str,
    es: str,
    ipa: str,
    cue: str,
    tip: str,
    category: str,
    register: str = "casual",
    br_trap: str | None = None,
    literal: str | None = None,
) -> dict:
    item = {
        "id": pid,
        "audioId": pid,
        "speaker": speaker,
        "ptPt": pt,
        "esMeaning": es,
        "ipa": ipa,
        "spanishCue": cue,
        "usageTip": tip,
        "register": register,
        "category": category,
    }
    if br_trap:
        item["brTrap"] = br_trap
    if literal:
        item["literalEs"] = literal
    return item


# New authentic PT-PT phrases crafted for the 2-month progression
NEW_PHRASES = {
    "m1_sh1": np(
        "m1_sh1",
        "duarte",
        "Três pastéis e dois cafés, faz favor.",
        "Tres pasteles y dos cafés, por favor.",
        "[tɾeʃ pɐʃˈtɛjz i ðojʃ kɐˈfɛʃ faʃ fɐˈvoɾ]",
        "Trêsh pashtéizh i dóish kafésh, fash favór.",
        "Frase corta perfecta para entrenar 5 sonidos 'SH' en una sola respiración.",
        "Pronunciación",
        "tasca",
        "En Brasil las S finales suenan silbadas suaves; en Lisboa cada S/Z final suena a 'sh'.",
    ),
    "m1_td1": np(
        "m1_td1",
        "raquel",
        "Bom dia! Dormiu bem esta noite?",
        "¡Buenos días! ¿Durmió bien esta noche?",
        "[bõ ˈdiɐ duɾˈmiw βɐ̃j ˈɛʃtɐ ˈnojtɨ]",
        "Bom día! Durmíu bẽi éshta nóit'?",
        "Ideal para fijar 'dia' con D seca y 'noite' con T seca y 'e' casi muda.",
        "Pronunciación",
        "respetuoso",
        "Jamás 'bom djía' ni 'nóitchi'. Mantén la T y la D secas igual que en español.",
    ),
    "m1_em1": np(
        "m1_em1",
        "duarte",
        "De repente o telefone tocou — era de Lisboa.",
        "De repente sonó el teléfono — era de Lisboa.",
        "[dɨ ʁɨˈpẽtɨ u tɨlɨˈfɔnɨ tuˈko ˈɛɾɐ ðɨ liʒˈβoɐ]",
        "D' rr'pênt' u t'l'fón' tukô — éra d' Lishbóa.",
        "Entrena la desaparición natural de la 'e' átona [ɨ], el ritmo compacto de Lisboa.",
        "Pronunciación",
        "casual",
        "En Brasil pronunciarían todas las 'e' abiertas ('dje hepentchi'); en Portugal se comprimen.",
    ),
    "m1_lo1": np(
        "m1_lo1",
        "raquel",
        "O sol em Portugal no final da tarde é especial.",
        "El sol en Portugal al final de la tarde es especial.",
        "[u sɔɫ ɐ̃j puɾtuˈɣaɫ nu fiˈnaɫ dɐ ˈtaɾðɨ ɛ ʃpɨsiˈaɫ]",
        "U sół ẽi Purtugáł nu fináł da tárd' é shp'siáł.",
        "Repítela despacio tocando el paladar con la lengua en cada L final.",
        "Pronunciación",
        "casual",
        "Evita 'sou', 'Portugau', 'finau' (L vocalizada a 'u' de Brasil).",
    ),
    "m1_ou1": np(
        "m1_ou1",
        "duarte",
        "Não se esqueça do pão quente e do galão!",
        "¡No se olvide del pan caliente y del café con leche!",
        "[nɐ̃w̃ sɨ ʃˈkesɐ ðu pɐ̃w̃ ˈkẽtɨ i ðu ɣɐˈlɐ̃w̃]",
        "Nãu s' shkêsa du pãu kênt' i du galãu!",
        "Combina 'o' átona cerrada a 'u' ('do' → du) con tres nasales 'ão' naturales.",
        "Pronunciación",
        "tasca",
        "Las nasales salen dejando vibrar un poco de aire por la nariz sin cerrar con N dura.",
    ),
    "m1_jg1": np(
        "m1_jg1",
        "raquel",
        "Hoje já jantámos junto ao rio Tejo.",
        "Hoy ya cenamos junto al río Tajo.",
        "[ˈoʒɨ ʒa ʒɐ̃ˈtɐmuʒ ˈʒũtu aw ˈʁiu ˈtɛʒu]",
        "Ózh' zha zhantámuzh zhúntu au rríu Tézhú.",
        "Práctica pura de la J/G suave [ʒ] y la R inicial gutural [ʁ].",
        "Pronunciación",
        "casual",
        "Nunca raspes la garganta como la J española: en portugués la J vibra suave como 'zh'.",
    ),
    "m1_s2_sal": np(
        "m1_s2_sal",
        "duarte",
        "Ora viva! Está tudo bem por aqui?",
        "¡Qué tal! ¿Está todo bien por aquí?",
        "[ˈɔɾɐ ˈvivɐ ʃˈta ˈtuðu βɐ̃j puɾ ɐˈki]",
        "Óra víva! Shtá túdu bẽi pur akí?",
        "'Ora viva!' es un saludo tradicional y súper afectuoso en Portugal.",
        "Saludos",
        "respetuoso",
        "Evita empezar con 'Oi, tudo legal?' si buscas sonar auténticamente portugués.",
    ),
    "m1_s2_voc": np(
        "m1_s2_voc",
        "raquel",
        "O Sr. Silvino já provou este queijo da Serra?",
        "¿Don Silvino ya probó este queso de la Sierra?",
        "[u sɨˈɲoɾ siɫˈvinu ʒa pɾuˈvo ˈeʃtɨ ˈkɐjʒu ðɐ ˈsɛʁɐ]",
        "U s'ñór Siłvínu zha pruvô êsht' kêizhu da Sérra?",
        "Ejemplo exacto de cómo evitar 'você' usando el nombre con artículo ('O Sr. Silvino').",
        "Cortesía",
        "respetuoso",
        "En Portugal usar el título/nombre o el verbo sin pronombre es mucho más cálido que 'você'.",
    ),
    "m1_s2_est": np(
        "m1_s2_est",
        "duarte",
        "Estou a gostar imenso de conversar convosco!",
        "¡Me está gustando muchísimo conversar con ustedes!",
        "[ʃˈto ɐ ɣuʃˈtaɾ iˈmẽsu ðɨ kõvɨɾˈsaɾ kõˈvoʃku]",
        "Shtô a gushtár imênsu d' komv'rsár komvôshku!",
        "'Imenso' (= muchísimo) + 'estou a + infinitivo' + 'convosco' = 100% PT-PT.",
        "Cortesía",
        "respetuoso",
        "Jamás 'estou gostando muito de conversar com vocês' si quieres acento y léxico de Lisboa.",
    ),
    "m1_s2_enc": np(
        "m1_s2_enc",
        "raquel",
        "Desculpe-me, pode passar-me o azeite, faz favor?",
        "Discúlpeme, ¿puede pasarme el aceite de oliva, por favor?",
        "[dɨʃˈkuɫpɨmɨ ˈpɔðɨ pɐˈsaɾmɨ u ɐˈzɐjtɨ faʃ fɐˈvoɾ]",
        "D'shkúłp'm', pód' pasárm' u azêit', fash favór?",
        "En la mesa portuguesa el azeite (aceite de oliva) nunca falta — y el pronombre va detrás.",
        "Mesa",
        "respetuoso",
        "En Brasil dirían 'Me desculpe, pode me passar...'. En Portugal el pronombre va después: '-me'.",
    ),
    "m1_s3_caf": np(
        "m1_s3_caf",
        "raquel",
        "Para mim uma meia de leite e uma torrada em pão de forma.",
        "Para mí un café con leche en taza y una tostada.",
        "[ˈpɐɾɐ mĩ ˈumɐ ˈmɐjɐ ðɨ ˈlɐjtɨ i ˈumɐ tuˈʁaðɐ ɐ̃j pɐ̃w̃ dɨ ˈfɔɾmɐ]",
        "Pára mĩ uma mêia d' lêit' i uma turráda ẽi pãu d' fórma.",
        "El desayuno clásico de cualquier pastelaria de barrio en Lisboa.",
        "Café y Bar",
        "tasca",
        "En Lisboa: bica (espresso), garoto (cortado), meia de leite (taza), galão (vaso alto).",
    ),
    "m1_s3_vin": np(
        "m1_s3_vin",
        "duarte",
        "Queria uma garrafa de vinho tinto do Dão e dois copos, faz favor.",
        "Quisiera una botella de vino tinto del Dão y dos copas, por favor.",
        "[kɨˈɾiɐ ˈumɐ ɣɐˈʁafɐ ðɨ ˈviɲu ˈtĩtu ðu ðɐ̃w̃ i ðojʃ ˈkɔpuʃ faʃ fɐˈvoɾ]",
        "K'ría uma garráfa d' víñu tíntu du Dãu i dóish kópush, fash favór.",
        "Con 'Queria...' + 'copos' (nunca vasos) + 'vinho do Dão' quedas como un rey en la mesa.",
        "Café y Bar",
        "tasca",
        "En portugués 'copo' sirve tanto para vaso como para copa; 'vaso' es maceta.",
    ),
    "m1_s4_con": np(
        "m1_s4_con",
        "duarte",
        "Tá bem, vou lá pró Chiado daqui a um bocadinho!",
        "Está bien, ¡voy para el Chiado en un ratito!",
        "[ta βɐ̃j vo la pɾɔ ʃiˈaðu ðɐˈki ɐ ũ bukɐˈðiɲu]",
        "Tá bẽi, vô lá pró Shiádu dakí a um bukadíñu!",
        "Así hablan de verdad tus amigos: 'está bem' → tá bem, 'para o' → pró.",
        "Oído Real",
        "casual",
        "No te asustes al oír 'pró' o 'prá' — son contracciones habladas de 'para o' / 'para a'.",
    ),
    "m1_s4_voc": np(
        "m1_s4_voc",
        "raquel",
        "Vou apanhar o autocarro, já te ligo para o telemóvel!",
        "Voy a tomar el autobús, ¡ahora te llamo al móvil!",
        "[vo ɐpɐˈɲaɾ u awtuˈkaʁu ʒa tɨ ˈliɣu ˈpɐɾɐ u tɨlɨˈmɔvɛɫ]",
        "Vô apañár u autukárru, zha t' lígu pára u t'l'móvèł!",
        "Triple cambio PT-PT: apanhar (tomar), autocarro (bus), telemóvel (celular).",
        "Vocabulario PT-PT",
        "casual",
        "En Brasil dirían 'pegar o ônibus' y 'celular'. En Portugal: apanhar, autocarro, comboio, telemóvel.",
    ),
    "m1_s4_wsp": np(
        "m1_s4_wsp",
        "duarte",
        "Olá! Combinamos às oito na esplanada? Diga-me se lhe dá jeito!",
        "¡Hola! ¿Quedamos a las ocho en la terraza? ¡Dígame si le viene bien!",
        "[ɔˈla kõbiˈnɐmuz az ˈojtu nɐ ʃplɐˈnaðɐ ˈdiɣɐmɨ sɨ ʎɨ ða ˈʒɐjtu]",
        "Olà! Kombiñámuzh azh ôitu na shplanáda? Dígam' s' ll' da zhêitu!",
        "'Dar jeito' (= venir bien / convenir) es oro puro para coordinar por WhatsApp.",
        "WhatsApp y Planes",
        "respetuoso",
        "'Dá-lhe jeito?' / 'Dá-te jeito?' es LA forma portuguesa de preguntar si un horario conviene.",
    ),
    "m1_s4_wsp2": np(
        "m1_s4_wsp2",
        "raquel",
        "Dá-me imenso jeito! Até já, bom caminho!",
        "¡Me viene súper bien! ¡Hasta ahora, buen viaje/camino!",
        "[ˈdamɨ iˈmẽsu ˈʒɐjtu ɐˈtɛ ʒa βõ kɐˈmiɲu]",
        "Dám' imênsu zhêitu! Até zha, bom kamíñu!",
        "'Até já!' se usa cuando se van a ver en pocos minutos/horas; suena muy cercano.",
        "WhatsApp y Planes",
        "casual",
        "Usa 'Até já' para 'nos vemos enseguida' y 'Até breve' para otro día.",
    ),
    "m1_s4_rea": np(
        "m1_s4_rea",
        "duarte",
        "Pois claro! Tem toda a razão, nem mais!",
        "¡Pues claro! Tiene toda la razón, ¡ni más ni menos!",
        "[pojʃ ˈklaɾu tɐ̃j ˈtoðɐ ɐ ʁɐˈzɐ̃w̃ nɐ̃j majʃ]",
        "Poish kláru! Tẽi tôda a rrazãu, nẽi maish!",
        "'Nem mais!' es una confirmación entusiasta súper natural en charlas portuguesas.",
        "Reacciones",
        "casual",
        "Suena mucho más orgánico que repetir solo 'Sim, sim'.",
    ),
    "m2_s5_pa": np(
        "m2_s5_pa",
        "duarte",
        "Olha pá, isto em Lisboa tem uma energia incrível!",
        "Oye hombre/tío, ¡esto en Lisboa tiene una energía increíble!",
        "[ˈɔʎɐ pa ˈiʃtu ɐ̃j liʒˈβoɐ tɐ̃j ˈumɐ inɨɾˈʒiɐ ĩˈkɾivɛɫ]",
        "Ólla pá, íshtu ẽi Lishbóa tẽi uma in'rzhía inkrívèł!",
        "'Pá' se usa con amigos de confianza (como 'che'/'wey'/'tío' suave); resérvalo para cuando haya confianza.",
        "Modismos",
        "casual",
        "Con mayores en trato formal no uses 'pá', pero entenderlo al vuelo es vital porque lo oirás todo el día.",
    ),
    "m2_s5_jei": np(
        "m2_s5_jei",
        "raquel",
        "Não se preocupe, dá-se sempre um jeitinho!",
        "No se preocupe, ¡siempre se busca una solución!",
        "[nɐ̃w̃ sɨ pɾiɔˈkupɨ ˈdasɨ ˈsẽpɾɨ ũ ʒɐjˈtiɲu]",
        "Nãu s' priokúp', dás' sêmpr' um zhêitíñu!",
        "Hermana suave de 'desenrascar': perfecta cuando alguien pide disculpas por un pequeño contratiempo.",
        "Modismos",
        "respetuoso",
        "En Portugal se usa en reflexivo impersonal: 'dá-se um jeitinho'.",
    ),
    "m2_s5_tin": np(
        "m2_s5_tin",
        "duarte",
        "Sobre a chuva hoje, estou-me nas tintas — o importante é estarmos juntos!",
        "Sobre la lluvia hoy, me importa un pepino — ¡lo importante es estar juntos!",
        "[ˈsoβɾɨ ɐ ˈʃuvɐ ˈoʒɨ ʃˈtomɨ nɐʃ ˈtĩtɐz u ĩpuɾˈtɐ̃tɨ ɛ ʃˈtaɾmuʒ ˈʒũtuʃ]",
        "Sôbr' a shúva ózh', shtôm' nash tíntazh — u impurtánt' é shtármuzh zhúntush!",
        "'Estar-se nas tintas' = importarle a uno un bledo (coloquial y graciosa, nunca grosera).",
        "Modismos",
        "sorpresa",
        "En Brasil dirían 'não tô nem aí'; en Portugal 'estou-me nas tintas' arranca sonrisas.",
    ),
    "m2_s8_opi": np(
        "m2_s8_opi",
        "raquel",
        "Por acaso concordo plenamente consigo — faz todo o sentido!",
        "De hecho estoy totalmente de acuerdo con usted — ¡tiene todo el sentido!",
        "[puɾ ɐˈkazu kõˈkɔɾðu plenɐˈmẽtɨ kõˈsiɣu faʃ ˈtoðu u sẽˈtiðu]",
        "Pur akázu konkórdu plenamênt' komsígu — fash tôdu u sentídu!",
        "'Por acaso' en Portugal significa 'de hecho / curiosamente', y 'consigo' = con usted.",
        "Conversación",
        "respetuoso",
        "Cuidado: en PT-PT 'por acaso' no es solo 'por si acaso', se usa muchísimo como 'casualmente / de hecho'.",
    ),
    "m2_s8_pas": np(
        "m2_s8_pas",
        "duarte",
        "Acabei de chegar e estive a passear junto ao rio — que paz!",
        "Acabo de llegar y estuve paseando junto al río — ¡qué paz!",
        "[ɐkɐˈβɐj ðɨ ʃɨˈɣaɾ i ʃˈtivɨ ɐ pɐsiˈaɾ ˈʒũtu aw ˈʁiu kɨ paʃ]",
        "Akabêi d' sh'gár i shtív' a pasiár zhúntu au rríu — k' pash!",
        "Con 'acabei de + inf.' y 'estive a + inf.' puedes contar cualquier anécdota del día sin enredarte.",
        "Conversación",
        "casual",
        "Igual que 'estou a', el pasado continuo en Portugal es 'estive a + infinitivo' (no gerundio).",
    ),
    "m2_s8_imp": np(
        "m2_s8_imp",
        "raquel",
        "Desculpe, aceita cartão estrangeiro ou só Multibanco?",
        "Disculpe, ¿acepta tarjeta extranjera o solo Multibanco?",
        "[dɨʃˈkuɫpɨ ɐˈsɐjtɐ kɐɾˈtɐ̃w̃ ʃtɾɐ̃ˈʒɐjɾu o sɔ muɫtiˈβɐ̃ku]",
        "D'shkúłp', asêita kartãu shtranzhêiru ô só mułtibánku?",
        "Pregunta REAL de oro en tascas tradicionales de Lisboa: muchas solo aceptan red local Multibanco o efectivo.",
        "Supervivencia",
        "tasca",
        "Saber qué es 'Multibanco' demuestra al instante que conoces cómo funciona Portugal en la práctica.",
    ),
    "m2_s8_gra": np(
        "m2_s8_gra",
        "duarte",
        "Há dois meses quase só falava portunhol — hoje já me safo à mesa em Lisboa!",
        "Hace dos meses casi solo hablaba portuñol — ¡hoy ya me defiendo en la mesa en Lisboa!",
        "[a ðojʒ ˈmezɨʃ ˈkwazɨ sɔ fɐˈlavɐ puɾtuˈɲɔɫ ˈoʒɨ ʒa mɨ ˈsafu a ˈmezɐ ɐ̃j liʒˈβoɐ]",
        "A dóizh mêz'sh kwáz' só faláva purtuñół — ózh' zha m' sáfu à mêza ẽi Lishbóa!",
        "Tu frase de graduación del Día 60 usando 'safar-se' (= defenderse bien) con orgullo y humor.",
        "Graduación",
        "sorpresa",
        "Nota: 'há dois meses' = hace dos meses (no uses 'faz dois meses').",
    ),
}

P = {**OLD_PHRASES, **NEW_PHRASES}

WEEKS = [
    {
        "week": 1,
        "month": 1,
        "title": "Reset fonético PT-BR → PT-PT",
        "focus": "Las 6 llaves sonoras de Lisboa paso a paso, sin prisas",
        "startDay": 1,
        "endDay": 7,
    },
    {
        "week": 2,
        "month": 1,
        "title": "Cortesía y la trampa de 'você'",
        "focus": "Trato cálido y respetuoso con Don Silvino y la señora",
        "startDay": 8,
        "endDay": 14,
    },
    {
        "week": 3,
        "month": 1,
        "title": "Cafés, pastelerías y tascas",
        "focus": "Pedir bica, imperial, petiscos y halagar comida en Lisboa",
        "startDay": 15,
        "endDay": 21,
    },
    {
        "week": 4,
        "month": 1,
        "title": "Oído rápido, falsos amigos y WhatsApp",
        "focus": "Fórmula 'é que', contracciones, trampas ES/PT y quedar con amigos",
        "startDay": 22,
        "endDay": 30,
    },
    {
        "week": 5,
        "month": 2,
        "title": "Modismos de mesa que enamoran",
        "focus": "Expresiones reales para reír, bromear y sonar local",
        "startDay": 31,
        "endDay": 38,
    },
    {
        "week": 6,
        "month": 2,
        "title": "Factor sorpresa: Tondela y Aveiro",
        "focus": "Vinho do Dão, Molelos, Caramulo, Ovos Moles, Ria y enguias",
        "startDay": 39,
        "endDay": 46,
    },
    {
        "week": 7,
        "month": 2,
        "title": "Lisboa, cultura pop, música y humor",
        "focus": "Tejo, Fado, Quim Barreiros, 25 de Abril, bacalhau y fútbol",
        "startDay": 47,
        "endDay": 53,
    },
    {
        "week": 8,
        "month": 2,
        "title": "Fluidez social y ensayo general",
        "focus": "Opiniones, anécdotas, imprevistos, brindis y cena completa",
        "startDay": 54,
        "endDay": 60,
    },
]

WEEK_BY_NUM = {w["week"]: w for w in WEEKS}


def make_day(
    day: int,
    week: int,
    short_title: str,
    title: str,
    subtitle: str,
    duration: int,
    pareto_title: str,
    pareto_summary: str,
    bullets: list[str],
    spanish_note: str,
    phrases: list[dict],
    quiz: list[dict],
    challenge: str,
    kind: str = "lesson",
    rec_tab: str | None = None,
    rec_label: str | None = None,
) -> dict:
    w = WEEK_BY_NUM[week]
    item = {
        "day": day,
        "month": w["month"],
        "week": week,
        "weekTitle": w["title"],
        "shortTitle": short_title,
        "kind": kind,
        "title": title,
        "subtitle": subtitle,
        "durationMin": duration,
        "paretoRuleTitle": pareto_title,
        "paretoRuleSummary": pareto_summary,
        "paretoBullets": bullets,
        "spanishLeverageNote": spanish_note,
        "phrases": phrases,
        "quiz": quiz,
        "dailyChallenge": challenge,
    }
    if rec_tab:
        item["recommendedTab"] = rec_tab
        item["recommendedTabLabel"] = rec_label or "Abrir práctica"
    return item


def q(qid: str, prompt: str, options: list[tuple[str, bool, str]], audio_id: str | None = None) -> dict:
    obj = {
        "id": qid,
        "prompt": prompt,
        "options": [
            {"label": lbl, "isCorrect": ok, "explanation": exp}
            for lbl, ok, exp in options
        ],
    }
    if audio_id:
        obj["audioId"] = audio_id
    return obj


DAYS = [
    # ================= SEMANA 1: RESET FONETICO (DIAS 1-7) =================
    make_day(
        1, 1, "La 'SH' lisboeta",
        "La llave nº 1: S y Z al final suenan a 'SH'",
        "Solo una regla hoy: el rasgo más reconocible del acento de Lisboa frente a Brasil y español.",
        12,
        "Cada S o Z al final de sílaba se vuelve 'SH' suave",
        "No intentes cambiar todo el acento en un día. Hoy enfócate únicamente en cerrar las sílabas con 'sh' [ʃ] (como en 'estás', 'pois', 'Lisboa', 'pastéis').",
        [
            "Al final de palabra o antes de consonante sorda (p, t, c, f): S/Z = 'sh' ('estás' → shtásh, 'pois' → poish).",
            "Antes de consonante sonora (b, d, g, m, n, v): S/Z = 'zh' suave ('Lisboa' → Lishbóa / Lizhbóa).",
            "Antes de vocal en la palabra siguiente se enlaza como 'z' de abeja ('dois amigos' → dóiz amígush).",
        ],
        "En español la S siempre silba igual. Redondear apenas los labios al final te da un 40% del sonido lisboeta de golpe.",
        [P["m1_sh1"], P["d1_p6"]],
        [
            q(
                "d01_q1",
                "¿Cómo suena 'Três pastéis' en una pastelería de Lisboa?",
                [
                    ("Trêsh pashtéish", True, "Exacto: cada S al final de sílaba se palataliza en 'sh'."),
                    ("Tres pastéis (con S española silbada)", False, "Esa S abierta delata acento español o brasileño del sur."),
                    ("Trei pastei (comiéndose la S)", False, "En Portugal las S finales se oyen claramente como 'sh'."),
                ],
                audio_id="m1_sh1",
            )
        ],
        "Abre el Laboratorio PT-BR → PT-PT y compara la Regla 1 (Brasil vs Lisboa) grabando 'Três pastéis, faz favor'.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 1 (SH)",
    ),
    make_day(
        2, 1, "T y D secas (sin tchi/dji)",
        "La llave nº 2: apaga el 'tchi / dji' de Brasil",
        "Aquí tu español te da ventaja directa sobre el portugués brasileño.",
        12,
        "En Portugal la T y la D son siempre secas",
        "Quien viene de Brasil suele decir 'bom djía' y 'bóa nóitchi'. En Lisboa, T y D golpean secas detrás de los dientes exactamente como en español.",
        [
            "'Bom dia' = bom día (jamás 'djía').",
            "'Boa tarde' = bóa tárd' (D seca, sin 'dji').",
            "'Boa noite' = bóa nóit' (T seca, sin 'tchi').",
        ],
        "Tu hábito natural del español ya es correcto para T y D en Portugal: solo evita copiar el hábito brasileño.",
        [P["m1_td1"], P["d1_p5"]],
        [
            q(
                "d02_q1",
                "¿Qué pronunciación de 'Boa noite' suena natural en Lisboa?",
                [
                    ("Bóa nóit' (T seca y E final casi muda)", True, "Perfecto: T dental seca y vocal final comprimida."),
                    ("Bóa nóitchi (con 'ch' marcada)", False, "Eso es propio del portugués de Brasil."),
                    ("Bóa nói-te (abriendo mucho la 'e')", False, "Sonaría demasiado españolizado; la 'e' final se reduce."),
                ],
                audio_id="d1_p5",
            )
        ],
        "Escucha y graba la Regla 2 del Laboratorio ('Bom dia! Boa tarde! Boa noite') comparando tu voz con Raquel.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 2 (T/D)",
    ),
    make_day(
        3, 1, "La 'E' átona fantasma",
        "La llave nº 3: por qué Portugal suena tan compacto",
        "Descubre por qué puedes leer portugués pero cuesta atraparlo hablado.",
        12,
        "La 'E' sin acento casi desaparece [ɨ]",
        "En Portugal las vocales sin acento se acortan al máximo. Por eso 'de' suena casi a 'd'', 'pequeno' a 'p'quenu' y 'telefone' a 't'l'fón''.",
        [
            "En palabras como 'de', 'que', 'se', 'me', la E es un suspiro brevísimo.",
            "Al final de palabra ('noite', 'tarde', 'desculpe'), la E casi no suena.",
            "Cuando entrenas tu oído a esperar sílabas comprimidas, dejas de sentir que hablan 'demasiado rápido'.",
        ],
        "No necesitas tragarla a la fuerza desde el día 1: basta con NO abrir la E final como en español y reconocerla al escuchar.",
        [P["m1_em1"], P["d1_p2"]],
        [
            q(
                "d03_q1",
                "Escucha el audio y fíjate en 'de repente' y 'telefone'. ¿Qué ocurre con las 'e' sin tilde?",
                [
                    ("Se comprimen casi hasta desaparecer", True, "Exacto: esa reducción vocal [ɨ] es el ritmo típico de Lisboa."),
                    ("Se pronuncian largas como en español", False, "En PT-PT las 'e' átonas son ultra cortas."),
                    ("Se convierten en 'i' abierta como en Brasil", False, "En Brasil 'telefone' termina en 'i' clara; en Portugal casi se apaga."),
                ],
                audio_id="m1_em1",
            )
        ],
        "Escucha la Regla 3 del Laboratorio en velocidad 'Lento' y luego normal para detectar cada 'e' muda.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 3 (E muda)",
    ),
    make_day(
        4, 1, "La 'L' final oscura",
        "La llave nº 4: 'Portugal', no 'Portugau'",
        "Un micro-ajuste de lengua que te quita de inmediato el acento brasileño.",
        10,
        "La L final toca el paladar (L oscura [ɫ])",
        "En Brasil toda L al final de sílaba se transforma en 'u' ('Portugau', 'pastéu', 'Brasiu'). En Portugal la lengua sí sube y hace una L profunda, parecida al inglés 'ball'.",
        [
            "Practica con palabras frecuentes: Portugal, pastel, imperial, divinal, sol, sal.",
            "Toca la parte trasera de los dientes con la punta de la lengua mientras bajas el centro.",
            "En combinación con SH final: 'pastéis' no lleva L, pero 'pastel' sí lleva L oscura.",
        ],
        "Tu L española ya está mucho más cerca de la L portuguesa que la 'u' de Brasil; solo hazla un poquito más grave.",
        [P["m1_lo1"]],
        [
            q(
                "d04_q1",
                "¿Cuál es la diferencia al pronunciar 'pastel' en Brasil vs Portugal?",
                [
                    ("Brasil: 'pastéu' (con U) | Portugal: 'pashtéł' (SH + L oscura)", True, "Clavado: doble pista PT-PT en una sola palabra."),
                    ("En ambos países suena exactamente igual", False, "La L final vocalizada a U es un rasgo brasileño, no lisboeta."),
                    ("En Portugal la L final es completamente muda", False, "Se pronuncia con la lengua arriba, oscura y clara."),
                ],
                audio_id="m1_lo1",
            )
        ],
        "Repite 5 veces en voz alta: 'Em Portugal, o pastel e a imperial são divinais' en la Regla 4 del Laboratorio.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 4 (L oscura)",
    ),
    make_day(
        5, 1, "O cerrada y nasales",
        "Vocales cerradas (O → U) y nasales 'ão / õe'",
        "Aprende la musicalidad portuguesa sin exagerar la nasalidad.",
        12,
        "Toda 'O' sin acento tiende a 'U', y 'ão' es suave",
        "Cuando ves 'obrigado', 'vinho', 'Aveiro' o 'muito', la O final sin tilde suena a 'u' ('obrigádu', 'víñu', 'Avêiru').",
        [
            "'O' átona final = 'u': muito → mũitu, copo → kópu, vinho → víñu.",
            "'ão' = 'ãu' dejando escapar un hilo de aire por la nariz (não, pão, galão, Dão).",
            "No cierres 'ão' con una N fuerte española ('nan'): termina en 'u' suave.",
        ],
        "Solo con cerrar la O final a U en 'muito obrigado' y 'tudo bem', tu acento ya suena inmediatamente portugués.",
        [P["m1_ou1"], P["d1_p1"]],
        [
            q(
                "d05_q1",
                "¿Cómo suena 'muito obrigado' dicho de forma natural en Portugal?",
                [
                    ("Mũitu obrigádu", True, "Exacto: ambas O finales sin acento se cierran hacia U."),
                    ("Mui-to o-bri-ga-do (O abiertas)", False, "Abrir las O finales delata inmediatamente acento español."),
                    ("Muitu obrigadju", False, "No hay palatalización de D en Portugal."),
                ],
                audio_id="d1_p1",
            )
        ],
        "Escucha las Reglas 6 y 8 del Laboratorio ('obrigado', 'vinho do Dão', 'ovos moles', 'galão').",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Reglas 6 y 8",
    ),
    make_day(
        6, 1, "J/G suave y R gutural",
        "Adiós a la 'J' fuerte española: bienvenido al 'ZH'",
        "El ajuste que más suaviza el portugués de un hispanohablante.",
        12,
        "J y G(e/i) vibran suaves como 'zh' [ʒ]",
        "Palabras que usarás cada noche en Lisboa —'hoje', 'cerveja', 'jantar', 'Tejo', 'queijo', 'gente'— llevan un sonido suave y vibrante, jamás la J áspera del español.",
        [
            "J / Ge / Gi = 'zh' (como la J francesa en 'bonjour' o la LL porteña).",
            "R inicial o doble RR ('rua', 'carro', 'Ria') = R gutural suave [ʁ], menos golpeada que la RR española.",
            "Truco lisboeta: el diptongo 'ei' ('queijo', 'cerveja', 'Aveiro') tiende a sonar cercano a 'âi'.",
        ],
        "Haz vibrar la garganta suavemente al decir 'hoje' y 'Tejo' — quita toda dureza española de la J.",
        [P["m1_jg1"]],
        [
            q(
                "d06_q1",
                "¿Qué sonido tiene la 'j' en 'Tejo' y 'cerveja' en portugués?",
                [
                    ("Sonido vibrante suave 'zh' [ʒ]", True, "Exacto: suave y sonoro, jamás raspado como la J española."),
                    ("Igual que la J española de 'jamón'", False, "En portugués no existe la J velar fuerte del español."),
                    ("Igual que la Y muda", False, "Tiene fricción sonora clara: 'Tézhú', 's'rvêizha'."),
                ],
                audio_id="m1_jg1",
            )
        ],
        "Graba la Regla 7 del Laboratorio ('Hoje vamos beber cerveja junto ao Tejo') y compara Nativo → Yo.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 7 (J/G)",
    ),
    make_day(
        7, 1, "Repaso Semana 1",
        "Repaso espaciado Semana 1: calibra tu oído",
        "Día ligero sin teoría nueva: consolida las 6 llaves fonéticas antes de pasar a cortesía.",
        15,
        "Consolidación auditiva antes de sumar vocabulario",
        "En un plan de 2 meses, el secreto para retener todo es pausar cada 7 días y dejar que el oído asiente lo aprendido.",
        [
            "Revisa tus 4 pilares: SH final, T/D secas, E muda [ɨ] y L oscura [ɫ].",
            "Haz una ronda completa del Quiz Ciego de Oído (PT-PT vs PT-BR).",
            "Guarda en Mi Cuaderno las 3 frases de la Semana 1 que más te costó pronunciar.",
        ],
        "Si hoy distingues al menos 75% entre Brasil y Portugal solo de oído, tu cerebro ya cambió el chip.",
        [P["d1_p3"], P["d1_p4"]],
        [
            q(
                "d07_q1",
                "Escucha el audio y elige qué frase estás oyendo:",
                [
                    ("Pois é, estou a tentar falar português de Portugal!", True, "Oído afinado: notaste 'poish', 'shtô a' y 'Purtugał'."),
                    ("Está-se mesmo bem aqui!", False, "Vuelve a escuchar el inicio: 'Pois é, estou a tentar...'."),
                    ("Boa tarde, que bom vê-los!", False, "Esta frase habla sobre intentar hablar portugués de Portugal."),
                ],
                audio_id="d1_p3",
            )
        ],
        "Completa una ronda del Quiz Ciego de Oído en el Laboratorio de Pronunciación.",
        kind="review",
        rec_tab="pronunciation",
        rec_label="Abrir Quiz Ciego de Oído",
    ),

    # ================= SEMANA 2: CORTESIA Y VOCE (DIAS 8-14) =================
    make_day(
        8, 2, "Saludar con elegancia",
        "Saludos cálidos y naturales en Portugal",
        "Cómo saludar al llegar a casa o a una mesa con Don Silvino y la señora.",
        12,
        "Calidez sin copiar el 'Oi, tudo legal?' brasileño",
        "En Portugal los saludos son afectuosos pero un punto más sobrios y elegantes que en Brasil. Con 3 fórmulas cubres el 90% de los encuentros.",
        [
            "'Ora viva!' — saludo clásico, alegre y 100% portugués.",
            "'Como tem passado?' — mucho más fino y cariñoso que 'Como você está?'.",
            "'Que bom vê-los!' — usar el pronombre unido '-los' suena impecable.",
        ],
        "Al igual que en español '¿Cómo ha estado?', 'Como tem passado?' transmite aprecio genuino sin distancia fría.",
        [P["m1_s2_sal"], P["d2_p1"]],
        [
            q(
                "d08_q1",
                "Llegas a saludar a Don Silvino. ¿Qué pregunta suena más cálida y portuguesa?",
                [
                    ("Como tem passado, Sr. Silvino?", True, "Impecable: afectuoso, respetuoso y 100% PT-PT."),
                    ("Oi! Como você tá, legal?", False, "Triple marca brasileña y 'você' directo a la cara."),
                    ("Que tal tu estás?", False, "Mezcla español y tuteo antes de tener esa confianza."),
                ],
                audio_id="d2_p1",
            )
        ],
        "Escucha 'Como tem passado, Sr. Silvino?' y haz clic en 'passado' para ver su entrada de Wiktionary.",
    ),
    make_day(
        9, 2, "La trampa de 'você'",
        "Por qué evitar 'você' directo a la cara en Portugal",
        "La regla social más importante del mes para no sonar brusco sin querer.",
        15,
        "Omitir 'você' o usar el nombre/título es cortesía pura",
        "En Brasil 'você' es amigable y universal. En Portugal decir 'Você quer café?' directamente a alguien mayor puede sonar seco ('Você é estrebaria', dicen los mayores).",
        [
            "Opción 1 (la más usada): verbo en 3ª persona SIN pronombre: 'Quer um café?', 'Já almoçou?'.",
            "Opción 2 (cariñosa y elegante): artículo + nombre o título: 'O Sr. Silvino gosta...?', 'A senhora quer...?'.",
            "Nota clave: el plural 'vocês' SÍ es 100% normal y amable en todo Portugal.",
        ],
        "Es idéntico al español cuando dices '¿Quiere un café?' sin repetir 'usted' en cada frase.",
        [P["m1_s2_voc"], P["d2_p3"]],
        [
            q(
                "d09_q1",
                "Quieres ofrecer más vino a la señora en la mesa. ¿Cuál opción es mejor en Lisboa?",
                [
                    ("A senhora quer mais um bocadinho de vinho?", True, "Cortesía portuguesa de 10 puntos."),
                    ("Você quer mais vinho?", False, "El 'você' explícito en singular puede sonar seco o brusco."),
                    ("Tu queres mais um pouquinho?", False, "'Pouquinho' es brasileño y 'tu' solo si ya te invitaron a tutear."),
                ],
            )
        ],
        "Guarda 'O Sr. Silvino já provou este queijo da Serra?' en Mi Cuaderno como plantilla mental.",
    ),
    make_day(
        10, 2, "Estar a + infinitivo",
        "El sello europeo instantáneo: 'Estou a + infinitivo'",
        "Cambia el gerundio brasileño por el ritmo auténtico de Portugal.",
        12,
        "Siempre 'estar a + infinitivo' para acciones en curso",
        "Nada te identifica más rápido como alguien que aprendió portugués de Portugal que cambiar 'estou aprendendo / gostando' por 'estou a aprender / estou a gostar'.",
        [
            "Estou a aprender português (NO 'estou aprendendo').",
            "Estou a gostar imenso (NO 'estou gostando muito').",
            "Estamos a jantar (NO 'estamos jantando').",
        ],
        "Al hablar rápido, 'estou a' se junta en un solo golpe ('shtô-a'). Tu oído lo captará enseguida.",
        [P["m1_s2_est"], P["d1_p3"]],
        [
            q(
                "d10_q1",
                "¿Cómo dices 'Me está gustando muchísimo conversar con ustedes' en Lisboa?",
                [
                    ("Estou a gostar imenso de conversar convosco!", True, "100% PT-PT: estar a + imenso + convosco."),
                    ("Estou gostando muito de conversar com vocês!", False, "Estructura típica de Brasil."),
                    ("Sigo gostando de conversar.", False, "Usa gerundio y suena menos natural."),
                ],
                audio_id="m1_s2_est",
            )
        ],
        "Practica la Regla 5 del Laboratorio comparando el ritmo de Brasil vs Lisboa.",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 5",
    ),
    make_day(
        11, 2, "Pronombres detrás",
        "Enclisis portuguesa: 'Diga-me', 'Sente-se', 'Desculpe-me'",
        "Otra gran ventaja que ya traes lista desde el español.",
        12,
        "En frases afirmativas, el pronombre va detrás del verbo",
        "Mientras Brasil dice 'Me diga', 'Me desculpe', 'Me passa', en Portugal el pronombre va unido detrás con guion: 'Diga-me', 'Desculpe-me', 'Passe-me'.",
        [
            "Afirmativa normal: 'Diga-me', 'Desculpe-me', 'Sente-se', 'Sirva-se'.",
            "Con palabra negativa o 'que/já/também' pasa delante: 'Não se incomode', 'Não me diga!'.",
            "Si dudas con un clítico al leer, haz clic en la palabra: el Diccionario PT lo resuelve solo.",
        ],
        "En español también decimos 'Dígame', 'Discúlpeme', 'Siéntese'. ¡Solo vuelve a tu instinto español!",
        [P["m1_s2_enc"], P["d2_p2"]],
        [
            q(
                "d11_q1",
                "¿Cuál frase respeta la colocación de pronombres del portugués de Portugal?",
                [
                    ("Desculpe-me, pode passar-me o azeite?", True, "Perfecto: enclisis limpia en ambos verbos."),
                    ("Me desculpe, pode me passar o azeite?", False, "Ese orden al inicio de frase es brasileño."),
                    ("Não incomode-se, por favor.", False, "Con 'não' el pronombre pasa delante: 'Não se incomode'."),
                ],
                audio_id="m1_s2_enc",
            )
        ],
        "Practica la Regla 9 del Laboratorio ('Desculpe-me, diga-me uma coisa: sente-se aqui connosco!').",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 9",
    ),
    make_day(
        12, 2, "Pedir más despacio",
        "Tu botón de salvavidas: 'um bocadinho mais devagar'",
        "Cómo pedir ayuda con naturalidad cuando hablen a velocidad lisboeta.",
        10,
        "Reemplaza 'un poquito / pouquinho' por 'um bocadinho'",
        "Cuando converses con nativos siempre habrá momentos rápidos. Pedirlo con 'um bocadinho' (y no 'pouquinho') demuestra cariño por el portugués europeo.",
        [
            "'Desculpe, pode falar um bocadinho mais devagar?' — tu salvavidas oficial.",
            "'Não faça cerimónia' — frase que oirás mucho cuando te inviten a comer sin pena.",
            "'Faz favor' / 'Se faz favor' suena aún más local que 'Por favor'.",
        ],
        "'Bocadinho' viene de 'bocado' (trocito/ratito). Úsalo tanto para comida como para tiempo o velocidad.",
        [P["d2_p5"], P["d2_p4"]],
        [
            q(
                "d12_q1",
                "¿Qué significa 'Não faça cerimónia' cuando te lo dice la señora en la mesa?",
                [
                    ("No seas tímido, sírvete con toda confianza", True, "Exacto: es la clásica invitación hospitalaria portuguesa."),
                    ("No hace falta vestirse formal", False, "No habla de ropa sino de confianza para servirse."),
                    ("No hagamos brindis todavía", False, "Tiene que ver con comer y estar a gusto."),
                ],
                audio_id="d2_p4",
            )
        ],
        "Graba 'Desculpe, pode falar um bocadinho mais devagar?' con el micrófono y escucha tu ritmo.",
    ),
    make_day(
        13, 2, "Agradecer con calidez",
        "Agradecer invitaciones y responder a las gracias",
        "Cierra cada encuentro dejando una impresión cálida y genuina.",
        10,
        "'Ora essa!' y 'Muito obrigado pelo convite'",
        "Saber cerrar una cena con elegancia multiplica la cercanía. Recuerda: hombre dice 'obrigado', mujer dice 'obrigada'.",
        [
            "Para agradecer: 'Muito obrigado pelo convite, foi uma maravilha!'.",
            "Para responder cuando te dan las gracias: 'Ora essa! Não tem de quê'.",
            "Evita el 'imagina' brasileño si buscas sonar puramente lisboeta.",
        ],
        "'Convite' significa invitación (como 'convidar' en español clásico).",
        [P["d2_p6"], P["d1_p4"]],
        [
            q(
                "d13_q1",
                "Tus amigos te dan las gracias por llevar un detalle. ¿Cuál respuesta suena 100% Portugal?",
                [
                    ("Ora essa! Não tem de quê.", True, "Clásica, cálida y auténticamente portuguesa."),
                    ("Imagina, valeu!", False, "Ambas expresiones son típicas de Brasil."),
                    ("De nada, está esquisito.", False, "¡Nunca uses 'esquisito' para algo bueno!"),
                ],
                audio_id="d1_p4",
            )
        ],
        "Guarda 'Muito obrigado pelo convite, foi uma maravilha!' en Mi Cuaderno.",
    ),
    make_day(
        14, 2, "Repaso Semana 2",
        "Repaso espaciado Semana 2: etiqueta portuguesa",
        "Consolida saludos, cortesía sin 'você', 'estar a' y pronombres detrás.",
        15,
        "Repaso activo de las 2 primeras semanas",
        "Ya tienes la base fonética (Semana 1) y la cortesía real (Semana 2). Hoy repasa tus tarjetas guardadas en modo Flashcards sin mirar el español.",
        [
            "Repasa en Mi Cuaderno todas las frases guardadas de Semanas 1 y 2.",
            "Activa 'Ocultar español' y comprueba si entiendes de oído los 3 audios de abajo.",
            "Asegúrate de no usar gerundio brasileño ni 'você' directo en singular.",
        ],
        "Dos semanas de 12 minutos al día ya equivalen a casi 3 horas de inmersión dirigida sin saturarte.",
        [P["d2_p1"], P["m1_s2_est"], P["d2_p5"]],
        [
            q(
                "d14_q1",
                "Escucha el audio y elige la respuesta que mejor refleja su sentido:",
                [
                    ("Pedir con educación que hablen un poco más despacio", True, "Exacto: 'um bocadinho mais devagar'."),
                    ("Preguntar dónde queda la estación de tren", False, "Escucha 'falar um bocadinho mais devagar'."),
                    ("Pedir la cuenta al final de la cena", False, "No habla de la cuenta, sino de velocidad al hablar."),
                ],
                audio_id="d2_p5",
            )
        ],
        "Abre Mi Cuaderno en modo Flashcards y marca como 'Dominadas' las frases de Semanas 1-2 que ya te salgan fluidas.",
        kind="review",
        rec_tab="phrasebook",
        rec_label="Repasar en Flashcards",
    ),

    # ================= SEMANA 3: CAFES Y TASCAS (DIAS 15-21) =================
    make_day(
        15, 3, "El café en Lisboa",
        "Cómo pedir café en Lisboa: bica, galão y meia de leite",
        "El vocabulario de cafetería cambia por completo entre España, Brasil y Lisboa.",
        12,
        "En Lisboa un espresso es 'uma bica'",
        "Si pides 'cafezinho' suenas a Brasil; si pides 'café solo' suenas a España. En Lisboa cada formato de café tiene su nombre propio.",
        [
            "Uma bica = espresso corto (en Porto le llaman 'cimbalino').",
            "Um garoto / um pingo = cortado con un chorrito de leche.",
            "Uma meia de leite = café con leche en taza; Um galão = café con leche en vaso alto.",
        ],
        "Conocer estos 4 nombres te hace sentir en casa desde la primera mañana en Lisboa.",
        [P["d3_p1"], P["m1_s3_caf"]],
        [
            q(
                "d15_q1",
                "Estás en el Chiado y quieres un espresso corto con un pastel de nata. ¿Qué pides?",
                [
                    ("Queria uma bica e um pastel de nata, se faz favor.", True, "Lisboeta 100%: 'Queria' + 'bica' + 'se faz favor'."),
                    ("Eu quero um cafezinho e um doce.", False, "'Eu quero' es muy directo y 'cafezinho' es brasileño."),
                    ("Me dá um expresso na xícara.", False, "'Me dá' y 'xícara' son PT-BR; en Portugal es 'chávena'."),
                ],
                audio_id="d3_p1",
            )
        ],
        "Haz clic en 'bica' y 'torrada' en las frases de arriba para explorar su origen en Wiktionary.",
    ),
    make_day(
        16, 3, "Pedir con 'Queria...'",
        "La magia del imperfecto 'Queria...' al pedir",
        "Un solo verbo que vuelve educado cualquier pedido en bares y restaurantes.",
        10,
        "Usa 'Queria...' (como 'Quisiera') en vez de 'Quero'",
        "En Portugal decir 'Eu quero...' al camarero suena brusco. El imperfecto 'Queria...' es la fórmula universal de amabilidad.",
        [
            "'Queria uma bica, se faz favor' = Quisiera un espresso.",
            "'Queria uma garrafa de vinho tinto' = Quisiera una botella de tinto.",
            "'Queria a conta, faz favor' = Quisiera la cuenta.",
        ],
        "Es exactamente el mismo reflejo educado que en español decir 'Quería pedir...' o 'Quisiera...'.",
        [P["m1_s3_vin"], P["d3_p1"]],
        [
            q(
                "d16_q1",
                "¿Qué verbo prefieren los portugueses al pedir en un café o restaurante?",
                [
                    ("Queria... (imperfecto de cortesía)", True, "Exacto: suave, natural y usado por todo el mundo."),
                    ("Eu quero... (presente directo)", False, "Puede sonar demasiado tajante con el camarero."),
                    ("Me traz... (al inicio de frase)", False, "Colocación brasileña; en PT-PT sería 'Traga-me'."),
                ],
            )
        ],
        "Practica pedir 3 cosas distintas empezando por 'Queria...' y terminando en 'faz favor'.",
    ),
    make_day(
        17, 3, "Imperial y bebidas frías",
        "Cerveza de barril: 'uma imperial bem fresquinha'",
        "Por qué nunca pedir 'chope gelado' en una esplanada de Lisboa.",
        10,
        "En Lisboa: 'imperial' + 'fresquinha'",
        "Dos palabras cambian totalmente de Brasil a Lisboa: cerveza de barril es 'imperial' (en Porto es 'fino'), y bien fría se dice 'bem fresquinha'.",
        [
            "Uma imperial = caña / cerveza de barril en Lisboa.",
            "Fresquinha / fresca = fría (bebida); 'gelada' se usa mucho menos que en Brasil.",
            "Sumo natural = jugo/zumo natural (nunca 'suco').",
        ],
        "'Traga-nos' lleva el pronombre detrás ('tráiganos') — igual que en español.",
        [P["d3_p2"]],
        [
            q(
                "d17_q1",
                "Pides dos cervezas de barril bien frías en Lisboa. ¿Cuál frase es local?",
                [
                    ("Traga-nos duas imperiais bem fresquinhas, faz favor.", True, "100% Lisboa: imperial + fresquinha + enclisis."),
                    ("Traz dois chopes bem gelados.", False, "100% portugués de Brasil."),
                    ("Queria dois vasos de cerveja.", False, "'Vaso' es maceta; para beber siempre 'copo' o 'imperial'."),
                ],
                audio_id="d3_p2",
            )
        ],
        "Escucha 'Traga-nos duas imperiais bem fresquinhas' a 0.76x y luego a 1.0x.",
    ),
    make_day(
        18, 3, "Petiscos y mesa",
        "La cultura de las tascas: 'petiscos para partilhar'",
        "Vocabulario práctico de la mesa portuguesa (cubiertos, taza, servilleta).",
        12,
        "Comer en tasca es compartir 'petiscos'",
        "Las tascas lisboetas son el corazón de la vida social. Proponer 'petiscos para partilhar' (amêijoas, pica-pau, chouriço assado, queijo da Serra) te integra al instante.",
        [
            "Petiscos = tapitas/entradas para picar; 'partilhar' = compartir.",
            "Chávena = taza (no 'xícara'); Copo = vaso/copa (no 'vaso').",
            "Talheres = cubiertos; Guardanapo = servilleta.",
        ],
        "Aprende 'guardanapo' y 'talheres' — son palabras de altísima frecuencia que difieren del español.",
        [P["d3_p4"]],
        [
            q(
                "d18_q1",
                "¿Qué significa 'chávena' en una pastelería portuguesa?",
                [
                    ("Taza (de café o té)", True, "Exacto: en Brasil dicen 'xícara', en Portugal siempre 'chávena'."),
                    ("Servilleta", False, "Servilleta es 'guardanapo'."),
                    ("Cuchara", False, "Cuchara es 'colher'."),
                ],
            )
        ],
        "Haz clic en 'petiscos' y 'partilhar' arriba para ver sus definiciones en Wiktionary.",
    ),
    make_day(
        19, 3, "Divinal ≠ Esquisito",
        "Cómo halagar la comida sin caer en la trampa nº 1",
        "Salva tu cena evitando el falso amigo más famoso entre español y portugués.",
        12,
        "JAMÁS digas que la comida está 'esquisita'",
        "En español 'exquisito' es un gran cumplido; en portugués 'esquisito' significa RARO o EXTRAÑO. Si lo dices en casa de la señora, pensará que no te gustó.",
        [
            "Usa 'Está divinal!' o 'Está ótimo!' para decir que está exquisito.",
            "Halago supremo portugués: 'Está de chorar por mais!' (= tan bueno que dan ganas de pedir más).",
            "Puedes incluso contar entre risas que ya sabes no decir 'esquisito'.",
        ],
        "Recuérdalo así: 'esquisito' en portugués = 'rarito'; lo rico siempre es 'delicioso' o 'divinal'.",
        [P["d3_p3"], gem_to_phrase("gem_f1", "d19_f1", "casual")],
        [
            q(
                "d19_q1",
                "Quieres felicitar a quien cocinó un bacalhau espectacular. ¿Qué frase NO debes usar?",
                [
                    ("Este bacalhau está esquisito!", True, "Trampa detectada: 'esquisito' significa raro/extraño."),
                    ("Este bacalhau está divinal!", False, "Excelente halago en Portugal."),
                    ("Está de chorar por mais!", False, "Expresión deliciosa muy querida en Portugal."),
                ],
            )
        ],
        "Graba 'Isto está mesmo divinal!' fijándote en 'íshtu shtá mêzhmu divináł'.",
    ),
    make_day(
        20, 3, "Cuenta, gorjeta y brindis",
        "Pagar la cuenta, dejar propina y brindar con 'À nossa!'",
        "El cierre de toda buena cena con amigos portugueses.",
        12,
        "'Gorjeta' (propina) + 'À nossa!' (brindis)",
        "Otro falso amigo clásico: 'propina' en Portugal es la matrícula universitaria; la propina del restaurante es 'gorjeta'. Y al brindar entre amigos se dice 'À nossa!'.",
        [
            "'A conta, se faz favor' — pedir la cuenta.",
            "'Hoje pago eu, nem pensar!' — perfecto para la pelea cariñosa por pagar.",
            "'À nossa! Saúde e boa companhia!' — brindis cálido mirando a los ojos.",
        ],
        "Fácil de memorizar: 'propina' solo existe en la universidad; en el bar dejas 'gorjeta'.",
        [P["d3_p5"], P["d3_p6"]],
        [
            q(
                "d20_q1",
                "¿Qué palabra se usa en Portugal para la propina de un restaurante?",
                [
                    ("Gorjeta", True, "Exacto: 'propina' en Portugal es la colegiatura universitaria."),
                    ("Propina", False, "Falso amigo del español."),
                    ("Bica", False, "'Bica' es un espresso en Lisboa."),
                ],
                audio_id="d3_p5",
            )
        ],
        "Guarda 'À nossa! Saúde e boa companhia!' en Mi Cuaderno.",
    ),
    make_day(
        21, 3, "Simulación Semana 3",
        "Práctica real Semana 3: Esplanada y Tasca en Lisboa",
        "Pon a prueba todo el Mes 1 en dos charlas interactivas con audio nativo.",
        15,
        "De frases sueltas a conversación real en la mesa",
        "Hoy no memorizas listas nuevas: vas directo al Simulador de Charlas a practicar un café por la mañana y una cena en Alfama con Don Silvino y la señora.",
        [
            "Completa el Escenario 1: 'Una Bica en la Esplanada de Lisboa'.",
            "Completa el Escenario 2: 'Cena y Petiscos en una Tasca de Alfama'.",
            "Haz clic en cualquier palabra desconocida de los diálogos para abrir Wiktionary.",
        ],
        "Escuchar primero sin mirar la traducción entrena tu reflejo auditivo para las cenas reales.",
        [P["d3_p1"], P["d3_p3"], P["d3_p6"]],
        [
            q(
                "d21_q1",
                "Escucha el audio y confirma qué está pidiendo:",
                [
                    ("Unas entradas/tapitas para compartir en la mesa", True, "Correcto: 'uns petiscos para partilhar'."),
                    ("Dos cafés con leche para llevar", False, "Escucha la palabra clave 'petiscos'."),
                    ("La cuenta para dividir entre todos", False, "Está pidiendo comida para compartir."),
                ],
                audio_id="d3_p4",
            )
        ],
        "Abre el Simulador de Charlas y completa los Escenarios 1 y 2 guardando tu puntaje.",
        kind="review",
        rec_tab="dialogues",
        rec_label="Ir al Simulador (Escenarios 1 y 2)",
    ),

    # ================= SEMANA 4: OIDO RAPIDO, FALSOS AMIGOS Y WHATSAPP (DIAS 22-30) =================
    make_day(
        22, 4, "La fórmula 'é que'",
        "Cómo hacen preguntas los portugueses: 'é que'",
        "El comodín que aparece en casi todas las preguntas reales en Portugal.",
        12,
        "Inserta 'é que' justo después de la palabra interrogativa",
        "Mientras en español preguntas '¿Cómo se dice?' o '¿Dónde vamos?', en Portugal casi siempre añaden 'é que': 'Como é que se diz?', 'Onde é que vamos?'.",
        [
            "Como é que se diz isto em português?",
            "Onde é que vamos jantar hoje à noite?",
            "O que é que recomenda aqui da casa?",
        ],
        "No cambia el significado, pero hace que cualquier pregunta suene 100% nativa y te ayuda a reconocerla al vuelo ('ondék', 'u kék').",
        [P["d6_p1"], P["d6_p2"]],
        [
            q(
                "d22_q1",
                "Escucha el audio rápido y elige qué están preguntando:",
                [
                    ("¿Qué recomienda aquí de la casa?", True, "Captaste 'O que é que recomenda aqui da casa?' a velocidad real."),
                    ("¿Dónde queda su casa?", False, "Fíjate en el verbo 'recomenda'."),
                    ("¿A qué hora abren hoy?", False, "Escucha de nuevo a 0.76x para notar 'u k'é k' r'kumênda'."),
                ],
                audio_id="d6_p5",
            )
        ],
        "Practica la Regla 10 del Laboratorio ('O que é que quer beber? Onde é que fica a casa de banho?').",
        rec_tab="pronunciation",
        rec_label="Ir al Lab: Regla 10",
    ),
    make_day(
        23, 4, "Contracciones habladas",
        "Descifrando el habla rápida: 'tá bem', 'pró', 'prá'",
        "Por qué el portugués hablado parece más corto que el escrito.",
        12,
        "Escucha enlaces reales en vez de palabras aisladas",
        "En la calle y en la mesa nadie pronuncia 'para o' separado: se funde en 'pró', 'para a' en 'prá', y 'está bem' en 'tá bem'.",
        [
            "Para o → pró ('Vou lá pró Chiado').",
            "Para a → prá ('Vamos prá mesa').",
            "Está bem / Está tudo → tá bem / tá tudo.",
        ],
        "No hace falta que las escribas así en mensajes formales, pero reconocerlas de oído destraba el 80% de las charlas rápidas.",
        [P["m1_s4_con"], P["d6_p5"]],
        [
            q(
                "d23_q1",
                "Oyes a un amigo decir 'Vou lá pró Chiado'. ¿Qué contracción usó?",
                [
                    ("para o (hacia el)", True, "Exacto: 'para o' en habla cotidiana de Lisboa suena 'pró'."),
                    ("por outro (por otro)", False, "'Pró' viene de 'para o'."),
                    ("perto do (cerca del)", False, "Viene directamente de 'para + o'."),
                ],
                audio_id="m1_s4_con",
            )
        ],
        "Escucha 'Tá bem, vou lá pró Chiado daqui a um bocadinho!' dos veces seguidas sin leer el texto.",
    ),
    make_day(
        24, 4, "Futuro fácil y planes",
        "Hablar del futuro sin estudiar conjugaciones: 'ir + infinitivo'",
        "El atajo Pareto que ya dominas desde el español.",
        10,
        "Nadie usa el futuro literario hablando con amigos",
        "Olvídate de memorizar 'jantarei / comerei / irei'. En Portugal, igual que en español cotidiano, todo el mundo usa 'vou / vamos + infinitivo'.",
        [
            "'Vamos jantar' = vamos a cenar.",
            "'Vou provar' = voy a probar.",
            "'Combinamos assim! Até logo!' = ¡Quedamos así! ¡Hasta más tarde hoy!.",
        ],
        "Nota de oro: en portugués NO se pone 'a' entre 'vou' y el infinitivo ('Vou comer', jamás 'Vou a comer').",
        [P["d6_p4"]],
        [
            q(
                "d24_q1",
                "¿Cuál forma de futuro es correcta en portugués?",
                [
                    ("Vamos jantar hoje à noite (sin 'a' entre ir e infinitivo)", True, "Exacto: en portugués 'ir + infinitivo' va directo sin preposición 'a'."),
                    ("Vamos a jantar hoje à noite", False, "Interferencia clásica del español: quita la 'a'."),
                    ("Jantaremos hoje à noite com certeza", False, "Gramaticalmente existe, pero suena muy rígido con amigos."),
                ],
                audio_id="d6_p4",
            )
        ],
        "Crea en voz alta 3 planes para esta semana usando 'Vou + infinitivo' (sin 'a' en medio).",
    ),
    make_day(
        25, 4, "Falsos amigos de tiempo",
        "Trampas de tiempo: 'ainda' ≠ 'todavia' y 'bocado' ≠ 'rato'",
        "Evita decir 'llegué hace un ratón' en tu próxima cena.",
        12,
        "Todavía = 'ainda' | Un rato = 'um bocado'",
        "Dos palabras idénticas al español cambian por completo de sentido en portugués y provocan risas seguras si las confundes.",
        [
            "'Ainda' = todavía ('Ainda estou a chegar'). En portugués 'todavia' significa 'sin embargo'.",
            "'Um bocado / um bocadinho' = un rato ('Há um bocado'). En portugués 'rato' significa ratón.",
            "'Logo' = más tarde hoy / enseguida ('Até logo' solo si se ven más tarde el mismo día).",
        ],
        "Memoriza el combo ganador: 'Espere um bocadinho, ainda estou a chegar!'.",
        [P["d6_p3"], gem_to_phrase("gem_f2", "d25_f2", "casual")],
        [
            q(
                "d25_q1",
                "¿Cómo traduces 'Llegué hace un rato y todavía no comí' sin caer en falsos amigos?",
                [
                    ("Cheguei há um bocado e ainda não comi.", True, "Perfecto: 'um bocado' (rato) + 'ainda' (todavía)."),
                    ("Cheguei há um rato e todavia não comi.", False, "Dijiste 'hace un ratón y sin embargo no comí'."),
                    ("Cheguei há um bocado e logo não comi.", False, "'Logo' significa más tarde hoy, no 'todavía'."),
                ],
            )
        ],
        "Guarda 'Ficámos à conversa um bom bocado!' en Mi Cuaderno.",
    ),
    make_day(
        26, 4, "Falsos amigos de mesa",
        "Trampas de comida y día a día: 'salada', 'copo', 'grávida'",
        "Limpia los últimos falsos amigos peligrosos del español.",
        10,
        "Salada = ensalada | Salgado = salado",
        "Con 4 pares bien claros jamás te quedarás en blanco ni provocarás un malentendido incómodo.",
        [
            "Salada = ensalada | Salgado/a = salado/a.",
            "Copo = vaso/copa | Vaso = maceta.",
            "Grávida = embarazada | Embaraçada = avergonzada.",
        ],
        "Practica la frase trabalenguas de hoy y no volverás a mezclar 'salada' con 'salgada'.",
        [P["d6_p6"], gem_to_phrase("gem_f3", "d26_f3", "tasca")],
        [
            q(
                "d26_q1",
                "Si pides 'uma salada' en Lisboa, ¿qué te traen a la mesa?",
                [
                    ("Una ensalada", True, "Correcto. Si algo tiene mucha sal dices 'está salgado'."),
                    ("Un plato muy salado", False, "Salado es 'salgado'."),
                    ("Una sopa fría", False, "Salada es ensalada."),
                ],
                audio_id="d6_p6",
            )
        ],
        "Revisa la pestaña 'Falsos Amigos' en la Guía Cultural para fijar los 4 pares críticos.",
        rec_tab="arsenal",
        rec_label="Ver Falsos Amigos",
    ),
    make_day(
        27, 4, "Léxico PT-PT vs PT-BR",
        "Palabras cotidianas que cambian de Brasil a Portugal",
        "Tu tabla exprés para sustituir automatismos brasileños del día a día.",
        12,
        "6 cambios de vocabulario de máximo impacto",
        "No necesitas un diccionario entero: estas 6 palabras aparecen en prácticamente todas las conversaciones sociales.",
        [
            "Desayuno: pequeno-almoço (PT) vs café da manhã (BR).",
            "Jugo/zumo: sumo (PT) vs suco (BR) | Baño: casa de banho (PT) vs banheiro (BR).",
            "Móvil: telemóvel (PT) vs celular (BR) | Bus/Tren: autocarro / comboio (PT) vs ônibus / trem (BR).",
        ],
        "En Portugal se dice 'apanhar o autocarro / o comboio' (en vez de 'pegar').",
        [P["m1_s4_voc"]],
        [
            q(
                "d27_q1",
                "¿Qué combinación es 100% vocabulario de Portugal?",
                [
                    ("pequeno-almoço, sumo, casa de banho, telemóvel, comboio", True, "Cinco de cinco en portugués europeo."),
                    ("café da manhã, suco, banheiro, celular, trem", False, "Esa lista completa es de portugués de Brasil."),
                    ("pequeno-almoço, suco, banheiro, telemóvel", False, "Mezcla palabras brasileñas ('suco', 'banheiro')."),
                ],
                audio_id="m1_s4_voc",
            )
        ],
        "Haz clic en 'telemóvel' y 'autocarro' en la frase de hoy para ver sus entradas de Wiktionary.",
    ),
    make_day(
        28, 4, "WhatsApp con amigos",
        "Mensajes de WhatsApp en Portugal: quedar con naturalidad",
        "Cómo escribir o mandar audios cortos para coordinar cenas y cafés.",
        12,
        "'Dar jeito' y 'Combinamos assim' dominan WhatsApp",
        "Gran parte de tu trato con amigos en Lisboa pasa por coordinar hora y lugar por WhatsApp. Estas dos frases son oro puro.",
        [
            "'Diga-me se lhe dá jeito!' = Dígame si le viene bien.",
            "'Dá-me imenso jeito!' = ¡Me viene genial!",
            "'Até já!' (si se ven en breve) / 'Bom caminho!' (desear buen trayecto).",
        ],
        "'Jeito' es una de las palabras comodín más útiles de Portugal ('dá jeito', 'com jeito', 'dar um jeitinho').",
        [P["m1_s4_wsp"], P["m1_s4_wsp2"]],
        [
            q(
                "d28_q1",
                "Quieres preguntar por WhatsApp a Don Silvino si le viene bien quedar a las 8.",
                [
                    ("Combinamos às oito? Diga-me se lhe dá jeito!", True, "Súper natural, educado y 100% lisboeta."),
                    ("Ficamos às oito? Você tem tempo?", False, "Más seco por el 'você' directo y menos idiomático."),
                    ("Vemo-nos às oito, todavia avise.", False, "'Todavia' significa 'sin embargo'."),
                ],
                audio_id="m1_s4_wsp",
            )
        ],
        "Guarda 'Diga-me se lhe dá jeito!' en Mi Cuaderno para usarla en tu próximo WhatsApp.",
    ),
    make_day(
        29, 4, "Reacciones fluidas",
        "Muletillas y reacciones que mantienen viva la charla",
        "Cómo sonar atento y natural mientras tus amigos cuentan historias.",
        10,
        "Reaccionar bien es el 50% de conversar con soltura",
        "No necesitas dar discursos largos: intercalar reacciones auténticas portuguesas hace que la charla fluya sola.",
        [
            "'Pois é!' / 'Pois claro!' — asentimiento empático muy portugués.",
            "'A sério?!' / 'Não me diga!' — sorpresa genuina.",
            "'Tem toda a razão, nem mais!' — apoyo entusiasta a lo que dijeron.",
        ],
        "Solo con cambiar '¿En serio?' por 'A sério?' y 'Claro' por 'Pois claro!' ya suenas completamente integrado.",
        [P["m1_s4_rea"], P["d4_p2"]],
        [
            q(
                "d29_q1",
                "¿Qué expresa 'Nem mais!' en una conversación portuguesa?",
                [
                    ("¡Exacto / ni más ni menos! (acuerdo total)", True, "Exacto: muestra coincidencia total con entusiasmo."),
                    ("¡No quiero más comida!", False, "Para eso dirías 'Já estou satisfeito, obrigado'."),
                    ("¡Nunca más!", False, "Eso sería 'Nunca mais'."),
                ],
                audio_id="m1_s4_rea",
            )
        ],
        "Escucha 'Não me diga! A sério?' imitando la entonación ascendente de Raquel.",
    ),
    make_day(
        30, 4, "Hito Mes 1",
        "Cierre del Mes 1: ya dominas la base europea",
        "Evaluación tranquila de tu primer mes antes de entrar al Mes 2 (modismos y cultura).",
        15,
        "Balance del Mes 1: 80% de la supervivencia social cubierta",
        "En 30 días de micro-sesiones ya reentrenaste tu oído del brasileño al europeo, dominas la cortesía sin 'você', pides en cafés/tascas y esquivas los falsos amigos clave.",
        [
            "Verifica en el Quiz Ciego de Oído que superas el 80% distinguiendo PT-PT vs PT-BR.",
            "Repasa tus Flashcards en Mi Cuaderno en dirección ES → PT-PT.",
            "Mañana arrancas el Mes 2: modismos que hacen reír y secretos de Tondela y Aveiro.",
        ],
        "Has construido una base sólida sin saturarte: ahora llega la parte más divertida del curso.",
        [P["d1_p6"], P["d3_p3"], P["m1_s4_wsp"]],
        [
            q(
                "d30_q1",
                "Prueba de fuego del Mes 1 — elige la frase SIN ningún error de PT-BR ni falso amigo:",
                [
                    ("Estou a adorar Lisboa: a bica e os petiscos estão divinais, e já me sinto em casa!", True, "Mes 1 aprobado con honores: 100% PT-PT."),
                    ("Estou adorando Lisboa: o cafezinho está esquisito e vou pegar o ônibus!", False, "Gerundio BR, 'cafezinho', 'esquisito' y 'ônibus'."),
                    ("Você quer um vaso de suco no café da manhã?", False, "'Você', 'vaso', 'suco' y 'café da manhã'."),
                ],
            )
        ],
        "Repasa tus Flashcards pendientes en Mi Cuaderno y celebra completar el Mes 1.",
        kind="milestone",
        rec_tab="phrasebook",
        rec_label="Revisar Mi Cuaderno (Mes 1)",
    ),

    # ================= SEMANA 5: MODISMOS DE MESA (DIAS 31-38) =================
    make_day(
        31, 5, "Fixe, Bora lá y Pá",
        "Los 3 pilares coloquiales de Portugal",
        "Arranca el Mes 2 con las palabras que escucharás cada 5 minutos en Lisboa.",
        12,
        "Cambia 'legal' por 'fixe' desde hoy",
        "Si una sola palabra separa el habla casual de Brasil del de Portugal es 'fixe' (físh'). Acompañada de 'Bora lá!' y entendiendo 'pá', suenas 100% local.",
        [
            "'Que fixe!' = ¡Qué genial / qué guay! (jamás 'legal' en Portugal).",
            "'Bora lá!' = ¡Vamos allá!.",
            "'Pá' = muletilla cariñosa universal entre amigos cercanos.",
        ],
        "Usa 'Que fixe!' y 'Bora lá!' libremente; reserva 'pá' solo para amigos de mucha confianza.",
        [P["d4_p1"], P["m2_s5_pa"]],
        [
            q(
                "d31_q1",
                "Tus amigos proponen ir a un mirador al atardecer. ¿Cómo respondes como un lisboeta?",
                [
                    ("Que fixe! Bora lá então!", True, "Espontáneo, alegre y 100% portugués."),
                    ("Que legal! Vamos lá cara!", False, "'Legal' y 'cara' son marcas brasileñas."),
                    ("Que esquisito! Bora!", False, "Recuerda: 'esquisito' significa raro."),
                ],
                audio_id="d4_p1",
            )
        ],
        "Haz clic en 'fixe' arriba para ver en Wiktionary su etiqueta 'Portugal, colloquial'.",
    ),
    make_day(
        32, 5, "Desenrascar",
        "El superpoder nacional: 'desenrascar' y 'dar um jeitinho'",
        "La palabra que les arranca una sonrisa de admiración a todos los portugueses.",
        12,
        "Usar bien 'desenrascar' vale 100 puntos culturales",
        "Junto con 'saudade', 'desenrascanço' es la palabra más celebrada de la identidad portuguesa: resolver cualquier problema improvisando con ingenio.",
        [
            "'A gente desenrasca-se sempre!' = ¡Siempre nos las apañamos!.",
            "'O desenrascanço português resolve tudo!' = ¡El ingenio portugués lo resuelve todo!.",
            "'Dá-se sempre um jeitinho!' = versión más suave y amable para el día a día.",
        ],
        "Pronúnciala con calma: d'zen-rrásh-kas' (fíjate en la SH antes de la C).",
        [P["d4_p3"], P["m2_s5_jei"]],
        [
            q(
                "d32_q1",
                "No hay mesa reservada pero Don Silvino logra conseguir una en 2 minutos. ¿Qué expresión brilla?",
                [
                    ("O Sr. Silvino desenrascou logo uma mesa — que desenrascanço!", True, "¡Aplauso asegurado en la mesa!"),
                    ("O Sr. Silvino meteu água!", False, "'Meter água' es meter la pata."),
                    ("Ficámos a ver navios!", False, "Eso sería si se hubieran quedado sin mesa."),
                ],
                audio_id="d4_p3",
            )
        ],
        "Graba 'Não se preocupe, a gente desenrasca-se sempre!' y compara tu voz con Duarte.",
    ),
    make_day(
        33, 5, "Meter água y safar-se",
        "Reírte de tus propios lapsus: 'meter água' y 'safar-se'",
        "Dos verbos coloquiales que quitan cualquier miedo a equivocarte hablando.",
        12,
        "El humor autocrítico desarma cualquier barrera",
        "Si se te escapa una palabra en español en medio de la cena, soltar 'Desculpem se meti água!' convierte el error en un momento simpático.",
        [
            "'Meter água' = meter la pata / equivocarse.",
            "'Safar-se' = salir adelante / defenderse bien ('Já me safo bem!').",
            "Juntos te dan total tranquilidad para hablar sin perfeccionismo.",
        ],
        "En Wiktionary puedes comprobar el uso coloquial portugués de 'safar-se' haciendo clic en la palabra.",
        [P["d4_p5"], gem_to_phrase("gem_f4", "d33_sf", "casual")],
        [
            q(
                "d33_q1",
                "¿Qué significa 'Ainda tenho muito para aprender, mas já me safo bem'?",
                [
                    ("Todavía tengo mucho por aprender, pero ya me defiendo bien", True, "Exacto: 'ainda' + 'safar-se'."),
                    ("Sin embargo ya terminé de aprender", False, "'Ainda' es todavía y 'safar-se' es defenderse bien."),
                    ("Ya metí la pata demasiadas veces", False, "Eso sería 'meter água'."),
                ],
                audio_id="gem_f4",
            )
        ],
        "Guarda 'Desculpem se meti água no português!' en Mi Cuaderno.",
    ),
    make_day(
        34, 5, "É canja y pontos nos is",
        "Facilidad y claridad: 'É canja!' y 'Pôr os pontos nos is'",
        "Dos modismos breves, expresivos y facilísimos de recordar.",
        10,
        "'É canja!' (= es pan comido)",
        "'Canja' es la sopa ligera de pollo tradicional portuguesa; decir que algo 'é canja' significa que es facilísimo.",
        [
            "'É canja!' = Es pan comido / facilísimo.",
            "'Pôr os pontos nos is' = Poner los puntos sobre las íes (dejar algo claro con humor).",
            "Combínalas para responder cuando te feliciten por tu progreso.",
        ],
        "Fíjate en la pronunciación de 'nos is': nuzh ísh (doble SH lisboeta).",
        [P["d4_p6"], gem_to_phrase("gem_m3", "d34_m3", "sorpresa")],
        [
            q(
                "d34_q1",
                "Te dicen 'Fala português muito bem!' y quieres responder con gracia que con buenos amigos es facilísimo.",
                [
                    ("Com bons amigos à mesa, falar português é canja!", True, "Encantadora, graciosa y 100% portuguesa."),
                    ("Falar português é esquisito!", False, "Significaría que es raro."),
                    ("Falar português fica a ver navios!", False, "No tiene ese sentido."),
                ],
                audio_id="d4_p6",
            )
        ],
        "Escucha 'Vamos pôr os pontos nos is: hoje a conta é minha!' y repítela con intención.",
    ),
    make_day(
        35, 5, "Navios y nas tintas",
        "Modismos con sabor lisboeta: 'ficar a ver navios'",
        "Una expresión que nació históricamente mirando el río Tajo en Lisboa.",
        12,
        "Modismos con historia real detrás",
        "'Ficar a ver navios' nació en el Alto de Santa Catarina (Lisboa), cuando la gente esperaba barcos que no llegaban. Hoy significa quedarse sin nada o con las ganas.",
        [
            "'Ficar a ver navios' = quedarse plantado o sin lo que esperabas.",
            "'Estar-se nas tintas' = importarle a uno un pepino (en tono relajado).",
            "Contar que sabes el origen lisboeta de 'ver navios' sorprende muchísimo.",
        ],
        "Son imágenes visuales súper claras: recordarás ambas sin esfuerzo.",
        [gem_to_phrase("gem_m2", "d35_m2", "sorpresa"), P["m2_s5_tin"]],
        [
            q(
                "d35_q1",
                "Llegan tarde a la pastelería y ya se acabaron los pasteles de nata. ¿Qué modismo encaja?",
                [
                    ("Ficámos a ver navios!", True, "Perfecto: nos quedamos con las ganas / sin nada."),
                    ("É canja!", False, "Eso significa que algo es facilísimo."),
                    ("Demos com a língua nos dentes!", False, "Eso es irse de la lengua."),
                ],
                audio_id="gem_m2",
            )
        ],
        "Explora el ejemplo de 'Ficar a ver navios' en la Guía Cultural.",
    ),
    make_day(
        36, 5, "Cavalinho y língua",
        "Picardía amable: 'tirar o cavalinho da chuva'",
        "Dos expresiones llenas de humor para bromear en la mesa.",
        12,
        "Humor amistoso sin perder la elegancia",
        "Cuando Don Silvino insista en pagar toda la cena, soltar riendo 'Tire o cavalinho da chuva!' (= quítese esa idea de la cabeza) genera carcajadas seguras.",
        [
            "'Tirar o cavalinho da chuva' = olvídate de eso / quítate esa idea.",
            "'Dar com a língua nos dentes' = irse de la lengua / contar un secreto.",
            "Ambas son muy cotidianas y aptas para cualquier generación.",
        ],
        "El diminutivo '-inho' ('cavalinho') le da un tono travieso y cariñoso, nunca agresivo.",
        [P["d4_p4"], gem_to_phrase("gem_m4", "d36_m4", "sorpresa")],
        [
            q(
                "d36_q1",
                "¿Cuándo usarías 'Tire o cavalinho da chuva!'?",
                [
                    ("Cuando alguien insiste en algo que no vas a permitir (en broma amable)", True, "Exacto: ideal para pelearse con humor por pagar la ronda."),
                    ("Cuando empieza a llover en Lisboa", False, "Es metafórica, no sobre el clima."),
                    ("Cuando te vas a dormir", False, "Significa 'quítate esa idea de la cabeza'."),
                ],
                audio_id="d4_p4",
            )
        ],
        "Practica 'Se pensam que vão pagar hoje, tirem o cavalinho da chuva!' en voz alta.",
    ),
    make_day(
        37, 5, "Halagos 'de mão cheia'",
        "Elogios clásicos que encantan a los mayores: 'de mão cheia'",
        "Un cumplido distinguido para comidas, anfitriones y buena compañía.",
        10,
        "'De mão cheia' = de primera categoría",
        "Decir que una comida es 'um jantar de mão cheia' o que la señora es 'uma cozinheira de mão cheia' es un halago elegante y tradicional que llega directo al corazón.",
        [
            "'Que jantar de mão cheia — parabéns!' = ¡Qué cena de primera!.",
            "'A senhora é uma cozinheira de mão cheia!' = Tiene mano de oro cocinando.",
            "Nota: 'parabéns' no es solo 'feliz cumpleaños', también se usa como '¡enhorabuena / felicidades!' por algo bien hecho.",
        ],
        "Fíjate en 'parabéns' → parabẽish (nasal + SH final).",
        [
            gem_to_phrase("gem_m5", "d37_m5", "respetuoso"),
            gem_example_to_phrase(
                "gem_m5",
                "d37_m5_ex",
                "A s'ñóra é uma kuziñêira d' mãu shêia!",
                "Un cumplido inolvidable si te invitan a comer en casa.",
                "respetuoso",
            ),
        ],
        [
            q(
                "d37_q1",
                "¿Qué significa decir que alguien es 'uma cozinheira de mão cheia'?",
                [
                    ("Que cocina de maravilla, de primera categoría", True, "Exacto: un halago tradicional muy querido en Portugal."),
                    ("Que sirve porciones demasiado grandes", False, "Habla de excelencia y maestría, no de cantidad."),
                    ("Que cocina muy rápido", False, "Significa excelencia en su oficio."),
                ],
                audio_id="gem_m5_ex",
            )
        ],
        "Guarda 'Que jantar de mão cheia — parabéns!' en Mi Cuaderno.",
    ),
    make_day(
        38, 5, "Repaso Semana 5",
        "Repaso espaciado Semana 5: tu repertorio de modismos",
        "Consolida los 10 modismos de la semana para que salgan sin pensar.",
        15,
        "Mejor dominar 5 modismos bien que memorizar 30 a medias",
        "Elige hoy tus 4 modismos favoritos de la Semana 5 y practícalos con el micrófono hasta que te salgan con naturalidad y sonrisa.",
        [
            "Repasa en Flashcards con la dirección cambiada a PT-PT → ES y luego ES → PT-PT.",
            "Practica 'desenrasca-se', 'cavalinho da chuva' y 'mão cheia' con Shadowing.",
            "La próxima semana entras al tesoro cultural: Tondela (Beira Alta) y Aveiro.",
        ],
        "Usar aunque sea 2 de estos modismos en una cena real cambia por completo la complicidad en la mesa.",
        [P["d4_p1"], P["d4_p3"], P["d4_p4"]],
        [
            q(
                "d38_q1",
                "Empareja bien los significados — ¿cuál trío es 100% correcto?",
                [
                    ("É canja = facilísimo | Meter água = meter la pata | De mão cheia = excelente", True, "¡Dominio total de la Semana 5!"),
                    ("É canja = caro | Meter água = tener sed | De mão cheia = ocupado", False, "Revisa las definiciones figuradas."),
                    ("Fixe = raro | Desenrascar = cancelar | Ver navios = viajar", False, "Están cruzados."),
                ],
            )
        ],
        "Entra a Mi Cuaderno → Flashcards y haz una sesión rápida filtrando 'Solo en repaso'.",
        kind="review",
        rec_tab="phrasebook",
        rec_label="Practicar Flashcards de Modismos",
    ),

    # ================= SEMANA 6: TONDELA Y AVEIRO (DIAS 39-46) =================
    make_day(
        39, 6, "Tondela y Vinho do Dão",
        "Para la señora: Tondela y el orgullo del Vinho do Dão",
        "Tondela está en pleno corazón de una de las regiones vinícolas más nobles de Portugal.",
        12,
        "Nombrar el Dão en honor a Tondela conquista al instante",
        "La Región Demarcada do Dão (con uvas Touriga Nacional en tinto y Encruzado en blanco) rodea Tondela. Pedir o elogiar un tinto do Dão es un guiño personal precioso.",
        [
            "Pronuncia 'Dão' nasal suave: Dãu.",
            "Tondela pertenece al distrito de Viseu, en la histórica Beira Alta.",
            "Pregunta en la mesa qué bodega o vino do Dão te recomienda ella.",
        ],
        "En Portugal el orgullo por 'a minha terra' es enorme: demostrar interés real crea un vínculo inmediato.",
        [P["d5_p1"], gem_to_phrase("gem_t1", "d39_t1", "sorpresa")],
        [
            q(
                "d39_q1",
                "¿Qué denominación de vino portugués está directamente ligada a Tondela?",
                [
                    ("Vinho do Dão", True, "Exacto: Tondela es corazón vinícola del Dão."),
                    ("Vinho do Algarve", False, "Tondela está en el centro-norte (Beira Alta), no en el sur."),
                    ("Vinho da Madeira", False, "Madeira es una isla atlántica."),
                ],
                audio_id="gem_t1",
            )
        ],
        "Graba 'Um bom tinto do Dão não tem rival!' fijándote en 'Dãu' y 'rriváł'.",
    ),
    make_day(
        40, 6, "Caramulo y Beira Alta",
        "Serra do Caramulo y la hospitalidad de la Beira Alta",
        "El paisaje y el carácter cálido de la tierra de la señora.",
        10,
        "'A gente da Beira Alta sabe receber como ninguém'",
        "Tondela mira directamente hacia la Serra do Caramulo, famosa por su aire puro de montaña, sus vistas al atardecer y el Museo del Caramulo.",
        [
            "Beira Alta se pronuncia 'Bêira Áłta' (con L oscura en Alta).",
            "'A gente da Beira Alta sabe receber como ninguém!' — frase entrañable y súper natural.",
            "Excelente pregunta de conversación: 'Ainda vai muitas vezes à Serra do Caramulo?'.",
        ],
        "Recuerda que 'a gente' en portugués coloquial puede significar 'la gente' o 'nosotros' según el contexto.",
        [
            gem_to_phrase("gem_t3", "d40_t3", "sorpresa"),
            gem_example_to_phrase(
                "gem_t3",
                "d40_t3_ex",
                "Disérãum' k' a víshta da Sérra du Karamúlu au fĩ da tárd' é inshk'sívèł.",
                "Úsala cuando hablen de viajes o escapadas fuera de Lisboa.",
                "sorpresa",
            ),
        ],
        [
            q(
                "d40_q1",
                "¿Qué sierra emblemática se alza junto a Tondela en la Beira Alta?",
                [
                    ("Serra do Caramulo", True, "Exacto: un símbolo geográfico y afectivo de la zona."),
                    ("Serra de Sintra", False, "Sintra está junto a Lisboa."),
                    ("Serra de Monchique", False, "Monchique está en el Algarve."),
                ],
                audio_id="gem_t3_ex",
            )
        ],
        "Guarda 'A gente da Beira Alta sabe receber como ninguém!' en Mi Cuaderno.",
    ),
    make_day(
        41, 6, "Barro Preto de Molelos",
        "El as bajo la manga: el Barro Preto de Molelos",
        "Un detalle patrimonial de Tondela que casi ningún extranjero conoce.",
        10,
        "Molelos es una freguesia de Tondela — sorpresa garantizada",
        "En Molelos, justo al lado de Tondela, artesanos mantienen viva desde hace siglos la alfarería de barro negro cocido en hoyos de tierra ('soengas').",
        [
            "Pronuncia: 'bárru prêtu d' Mulélush'.",
            "Mencionar Molelos demuestra que investigaste su tierra con cariño genuino.",
            "Te abrirá la puerta a historias familiares de la Beira Alta.",
        ],
        "Observa cómo en portugués 'preto' es el color negro para objetos ('barro preto', 'café preto').",
        [P["d5_p2"], gem_to_phrase("gem_t2", "d41_t2", "sorpresa")],
        [
            q(
                "d41_q1",
                "¿Por qué es famoso el pueblo de Molelos, en el municipio de Tondela?",
                [
                    ("Por su artesanía tradicional de barro negro (barro preto)", True, "Clavado: patrimonio único de Tondela."),
                    ("Por sus barcos moliceiros", False, "Los moliceiros son de Aveiro."),
                    ("Por los pasteles de Belém", False, "Belém es un barrio de Lisboa."),
                ],
                audio_id="d5_p2",
            )
        ],
        "Escucha 'barro preto de Molelos' a 0.76x y practica decir 'Mulélush'.",
    ),
    make_day(
        42, 6, "Aveiro y Ovos Moles",
        "Para Don Silvino: Aveiro y los famosos Ovos Moles",
        "Empieza el bloque dedicado a la tierra natal de Don Silvino.",
        12,
        "Siempre 'Aveiro' (con O: Avêiru) — jamás 'Aveira'",
        "Aveiro, conocida como 'A Veneza de Portugal', es la cuna de los ovos moles: crema de yema y azúcar envuelta en finas conchas de hóstia en forma de barrica o pez.",
        [
            "Corrige el reflejo del español: se dice y escribe 'Aveiro' (Avêiru).",
            "Los ovos moles son el primer dulce portugués con Indicación Geográfica Protegida europea.",
            "Suelen venir en barriquitas de madera pintadas a mano ('barricas').",
        ],
        "Pronuncia 'ovos moles' cerrando las vocales y con SH final: 'óvuzh mól'sh'.",
        [P["d5_p3"], gem_to_phrase("gem_a1", "d42_a1", "sorpresa")],
        [
            q(
                "d42_q1",
                "¿Cuál es la forma correcta de nombrar la ciudad de Don Silvino y su dulce icónico?",
                [
                    ("Aveiro (Avêiru) y ovos moles", True, "Perfecto: masculino con -o final y 'ovos moles'."),
                    ("Aveira y pastéis de ovos", False, "El nombre correcto es Aveiro y el dulce es 'ovos moles'."),
                    ("Alveiro y bolo rei", False, "Sin L y el dulce típico son los ovos moles."),
                ],
                audio_id="d5_p3",
            )
        ],
        "Graba 'Sr. Silvino, os ovos moles e a Ria de Aveiro não têm rival!' con tu micrófono.",
    ),
    make_day(
        43, 6, "Moliceiros y Costa Nova",
        "La Ria de Aveiro, los moliceiros y los palheiros de Costa Nova",
        "Vocabulario visual de la costa aveirense que sorprende incluso a locales.",
        12,
        "Llamar 'palheiros' a las casas a rayas sube el nivel",
        "Cualquiera ve fotos de las casitas de rayas de Costa Nova, pero llamarlas por su nombre tradicional ('palheiros às riscas') y hablar de las salinas (flor de sal) enamora a cualquier aveirense.",
        [
            "Moliceiros = barcos pintados que originalmente recogían algas ('moliço') en la Ria.",
            "Palheiros às riscas = las icónicas casas de pescadores a rayas en Costa Nova.",
            "Salinas de Aveiro = famosas por su 'flor de sal' artesanal.",
        ],
        "Escucha 'Ria' con la R inicial suave gutural ('Rría') y 'Costa Nova' con SH ('Kóshta Nóva').",
        [
            gem_to_phrase("gem_a3", "d43_a3", "sorpresa"),
            gem_example_to_phrase(
                "gem_a3",
                "d43_a3_ex",
                "I aínda dízẽi k' a flôr d' sał dash salínazh d' Avêiru fash tôda a dif'rênsa na kuzíña!",
                "Excelente comentario si hablan de cocina y buen pescado.",
                "sorpresa",
            ),
        ],
        [
            q(
                "d43_q1",
                "¿Cómo se llaman las tradicionales casas a rayas de Costa Nova en Aveiro?",
                [
                    ("Palheiros", True, "Exacto: 'palheiros às riscas da Costa Nova'."),
                    ("Tascas", False, "Tasca es una taberna tradicional."),
                    ("Miradouros", False, "Miradouro es un mirador."),
                ],
                audio_id="gem_a3",
            )
        ],
        "Haz clic en 'moliceiros' o 'riscas' para ver su ficha en Wiktionary.",
    ),
    make_day(
        44, 6, "Caldeirada de enguias",
        "El golpe maestro para Don Silvino: caldeirada de enguias",
        "El plato castizo de la Ria de Aveiro que pocos turistas mencionan.",
        10,
        "Mencionar 'enguias' demuestra conocimiento aveirense real",
        "Los turistas solo nombran los ovos moles, pero la caldeirada de enguias (guiso tradicional de anguilas de la Ria, con azafrán y pimiento) es el orgullo gastronómico de Aveiro.",
        [
            "Pronuncia: 'kałdêiráda d' engíash' (L oscura + SH final).",
            "Pregunta ganadora: 'Onde é que se come a melhor caldeirada de enguias lá na Ria, Sr. Silvino?'.",
            "También existe la versión 'enguias de escabeche'.",
        ],
        "Esta sola pregunta puede darle conversación feliz a Don Silvino durante media cena.",
        [P["d5_p4"], gem_to_phrase("gem_a2", "d44_a2", "sorpresa")],
        [
            q(
                "d44_q1",
                "¿Cuál es el plato tradicional de la Ria de Aveiro ideal para sorprender a Don Silvino?",
                [
                    ("Caldeirada de enguias", True, "Golazo: el plato más castizo de Aveiro."),
                    ("Francesinha", False, "La francesinha es típica de Porto."),
                    ("Cozido das Furnas", False, "Ese es típico de las Azores."),
                ],
                audio_id="gem_a2",
            )
        ],
        "Guarda 'Onde é que se come a melhor caldeirada de enguias lá na Ria, Sr. Silvino?' en Mi Cuaderno.",
    ),
    make_day(
        45, 6, "Lisboa vs Porto",
        "Guiños regionales: bica vs cimbalino, imperial vs fino",
        "Conoce las bromas lingüísticas amistosas entre el Norte y Lisboa.",
        10,
        "Un pequeño mapa léxico de Portugal para sonreír en la mesa",
        "A los portugueses les encanta bromear sobre cómo cambian las palabras de norte a sur. Saber este par de diferencias siempre saca risas cómplices.",
        [
            "Espresso: 'bica' en Lisboa vs 'cimbalino' en Porto.",
            "Cerveza de barril: 'imperial' en Lisboa vs 'fino' en Porto.",
            "Zapatillas: 'ténis' en Lisboa vs 'sapatilhas' en el Norte.",
        ],
        "Puedes soltarlo al pedir café: 'Como estamos em Lisboa, hoje vai uma bica bem tirada!'.",
        [
            gem_to_phrase("gem_l1", "d45_l1", "sorpresa"),
            gem_example_to_phrase(
                "gem_l1",
                "d45_l1_ex",
                "Komu shtámuzh ẽi Lishbóa, ózh' vai uma bíka bẽi tiráda!",
                "Frase graciosa al sentarte en un café de Lisboa.",
                "tasca",
            ),
        ],
        [
            q(
                "d45_q1",
                "¿Cómo llaman en Porto a lo que en Lisboa es 'bica' e 'imperial'?",
                [
                    ("Cimbalino y fino", True, "Exacto: clásico chiste lingüístico entre Lisboa y Porto."),
                    ("Cafezinho y chope", False, "Eso es portugués de Brasil."),
                    ("Galão y tinto", False, "Esas son bebidas distintas (café con leche y vino tinto)."),
                ],
                audio_id="gem_l1",
            )
        ],
        "Practica decir 'Em Lisboa pede-se uma bica e uma imperial; no Porto é cimbalino e fino!'.",
    ),
    make_day(
        46, 6, "Simulación Semana 6",
        "Práctica real Semana 6: charla sobre Tondela y Aveiro",
        "Pon a prueba todos tus guiños culturales en el Simulador de Charlas.",
        15,
        "Conectar a través de sus raíces en buen PT-PT",
        "Hoy pones en práctica todo lo de Tondela y Aveiro en una sobremesa simulada directamente con la señora y Don Silvino.",
        [
            "Completa el Escenario 3: 'Factor Sorpresa: Tondela y Aveiro en la Mesa'.",
            "Revisa que no digas 'Aveira' ni confundas la Beira Alta con la playa.",
            "Guarda 2 frases de Tondela y 2 de Aveiro en Mi Cuaderno.",
        ],
        "En una cena real no hace falta soltar todo junto: basta con 1 detalle de Tondela y 1 de Aveiro en el momento natural.",
        [P["d5_p1"], P["d5_p2"], P["d5_p3"]],
        [
            q(
                "d46_q1",
                "¿Qué combo corresponde exactamente a la tierra de cada amigo?",
                [
                    ("Señora (Tondela): Dão, Caramulo, Molelos | Don Silvino (Aveiro): Ovos moles, Ria, enguias", True, "Impecable: cero confusiones."),
                    ("Señora: Ovos moles y Ria | Don Silvino: Dão y Molelos", False, "Están al revés."),
                    ("Ambos: Algarve y Faro", False, "Ambos son del centro-norte y viven en Lisboa."),
                ],
            )
        ],
        "Abre el Simulador de Charlas y completa el Escenario 3 buscando 100%.",
        kind="review",
        rec_tab="dialogues",
        rec_label="Ir al Simulador (Escenario 3)",
    ),

    # ================= SEMANA 7: LISBOA, CULTURA POP Y HUMOR (DIAS 47-53) =================
    make_day(
        47, 7, "La luz de Lisboa",
        "Elogiar la ciudad donde viven: a luz de Lisboa y o Tejo",
        "Un piropo elegante y poético para su vida actual en Lisboa.",
        10,
        "'A luz de Lisboa' es un orgullo entrañable local",
        "Quien vive en Lisboa siente un cariño especial por el reflejo del sol sobre el Tajo, las cuestas y los miradouros al atardecer.",
        [
            "'E viver em Lisboa com esta luz do Tejo também é um privilégio!'",
            "'Um café num miradouro ao pôr do sol é o melhor programa do mundo!'",
            "Fíjate en 'pôr do sol' (atardecer) y 'miradouro' (mirador).",
        ],
        "Pronuncia 'Tejo' con ZH suave ('Tézhú') y 'Lisboa' con SH ('Lishbóa').",
        [P["d5_p5"], gem_to_phrase("gem_l2", "d47_l2", "sorpresa")],
        [
            q(
                "d47_q1",
                "¿Qué significa 'ao pôr do sol'?",
                [
                    ("Al atardecer / a la puesta de sol", True, "Exacto: 'pôr do sol' = puesta de sol."),
                    ("Al amanecer", False, "Amanecer es 'ao nascer do sol'."),
                    ("Al mediodía", False, "Mediodía es 'ao meio-dia'."),
                ],
                audio_id="gem_l2",
            )
        ],
        "Escucha el ejemplo de 'A Luz de Lisboa' en la Guía Cultural.",
    ),
    make_day(
        48, 7, "Fado y Saudade",
        "Música del alma: Fado, Amália, Mariza y Carminho",
        "Referencias musicales que conectan generaciones en Portugal.",
        12,
        "Conocer a Amália Rodrigues y las voces actuales de Fado",
        "Amália Rodrigues es la reina indiscutible del Fado; Mariza y Carminho representan el Fado contemporáneo más respetado. Mencionarlas abre conversaciones muy emotivas.",
        [
            "'Ouvir um fado da Amália ou da Mariza dá logo saudade, não é?'",
            "'Saudade' = nostalgia dulce / echar de menos ('Tenho saudades de...').",
            "Pregunta natural: 'Qual é o vosso fado preferido?'.",
        ],
        "En Portugal el 'não é?' al final de frase se oye rapidísimo ('nãu é?' / 'né?') y busca complicidad.",
        [
            gem_to_phrase("gem_c2", "d48_c2", "sorpresa"),
            gem_example_to_phrase(
                "gem_c2",
                "d48_c2_ex",
                "Gôshtu mũitu d' ovír Karmíñu i Maríza enkwántu kuzíñu.",
                "Muy natural cuando sale el tema de música en casa.",
                "casual",
            ),
        ],
        [
            q(
                "d48_q1",
                "¿Quién es reconocida históricamente como la gran reina del Fado portugués?",
                [
                    ("Amália Rodrigues", True, "Exacto: ícono absoluto de la cultura portuguesa."),
                    ("Elis Regina", False, "Elis Regina es ícono de Brasil."),
                    ("Mercedes Sosa", False, "Ícono del folclore argentino."),
                ],
                audio_id="gem_c2",
            )
        ],
        "Haz clic en 'saudade' arriba para explorar su etimología en Wiktionary.",
    ),
    make_day(
        49, 7, "Humor portugués",
        "Risas aseguradas: Quim Barreiros y Ricardo Araújo Pereira",
        "Dos caras del humor portugués: la fiesta popular y la sátira brillante.",
        12,
        "Dos nombres que garantizan carcajadas en cualquier mesa",
        "Quim Barreiros es la leyenda pícara del acordeón en las fiestas populares ('A Cabritinha'), y Ricardo Araújo Pereira (Gato Fedorento) es el humorista satírico más admirado del país.",
        [
            "Nombrar a Quim Barreiros siendo hispanohablante provoca risa inmediata.",
            "Ver sketches de 'Gato Fedorento' es además un gran gimnasio para el oído rápido.",
            "Pregunta en la cena cuál sketch o canción recomiendan ellos.",
        ],
        "Pronuncia 'Quim' nasal: Kĩ (diminutivo cariñoso de Joaquim).",
        [
            gem_to_phrase("gem_c1", "d49_c1", "sorpresa"),
            gem_to_phrase("gem_c3", "d49_c3", "sorpresa"),
        ],
        [
            q(
                "d49_q1",
                "¿Quién es Ricardo Araújo Pereira en la cultura portuguesa actual?",
                [
                    ("Uno de los humoristas satíricos más queridos (Gato Fedorento)", True, "Exacto: referencia cultural de humor inteligente."),
                    ("Un entrenador de la selección portuguesa", False, "Es comediante y escritor."),
                    ("Un chef famoso de Aveiro", False, "Es humorista."),
                ],
                audio_id="gem_c3",
            )
        ],
        "Escucha ambos ejemplos en la Guía Cultural → pestaña 'Cultura & Humor'.",
        rec_tab="arsenal",
        rec_label="Ir a Cultura & Humor",
    ),
    make_day(
        50, 7, "El 25 de Abril",
        "Historia que emociona: el 25 de Abril y los claveles",
        "Un hito de memoria viva muy querido por la generación de tus amigos.",
        10,
        "'Grândola, Vila Morena' y la Revolución de los Claveles",
        "El 25 de abril de 1974 Portugal recuperó la democracia de forma pacífica con claveles rojos ('cravos vermelhos') en los fusiles y la canción 'Grândola, Vila Morena' de Zeca Afonso como señal en la radio.",
        [
            "'O 25 de Abril e os cravos vermelhos são uma das histórias mais bonitas da Europa.'",
            "'Arrepia sempre ouvir Grândola, Vila Morena' ('arrepiar' = poner la piel de gallina).",
            "Mostrar respeto por esta historia genera una conexión profunda.",
        ],
        "Pronuncia 'cravos vermelhos': krávuzh v'rméllush.",
        [
            gem_to_phrase("gem_c4", "d50_c4", "respetuoso"),
            gem_example_to_phrase(
                "gem_c4",
                "d50_c4_ex",
                "Arr'pía sêmpr' ovír Grándula, Víla Murêna du Zéka Afónsu.",
                "Frase respetuosa y cálida si sale historia o música.",
                "respetuoso",
            ),
        ],
        [
            q(
                "d50_q1",
                "¿Qué significa el verbo 'arrepiar' en 'Arrepia sempre ouvir Grândola, Vila Morena'?",
                [
                    ("Poner la piel de gallina / emocionar", True, "Exacto: muy expresivo y natural."),
                    ("Arrepentirse", False, "Arrepentirse es 'arrepender-se'."),
                    ("Aburrir", False, "Significa emocionar hasta poner la piel de gallina."),
                ],
                audio_id="gem_c4_ex",
            )
        ],
        "Haz clic en 'arrepia' o 'cravos' arriba para ver sus definiciones en Wiktionary.",
    ),
    make_day(
        51, 7, "Bacalhau en la mesa",
        "El rey de la cocina portuguesa: 'mil e uma maneiras de bacalhau'",
        "La pregunta comodín que siempre enciende una buena conversación gastronómica.",
        10,
        "Preguntar por su receta favorita de bacalhau nunca falla",
        "En Portugal dicen que hay una receta de bacalao para cada día del año (o mil y una): à Brás, à Lagareiro, à Gomes de Sá, com Natas, Pastéis de Bacalhau.",
        [
            "'Dizem que há mil e uma maneiras de cozinhar bacalhau — qual é a vossa preferida?'",
            "À Brás = desmenuzado con patata paja y huevo; à Lagareiro = al horno con mucho aceite de oliva y ajo.",
            "Usa 'vossa' (de ustedes) en lugar de 'de vocês' para sonar 100% Portugal.",
        ],
        "'Bacalhau' se pronuncia bakalláu (con 'lh' como LL española suave).",
        [P["d5_p6"]],
        [
            q(
                "d51_q1",
                "¿Qué posesivo suena más puramente europeo para 'la preferida de ustedes'?",
                [
                    ("a vossa preferida", True, "Exacto: en Portugal 'vosso/vossa' es de uso diario."),
                    ("a preferida de vocês", False, "Se entiende, pero es más típico de Brasil."),
                    ("a tua preferida (hablando a los dos)", False, "'Tua' es singular."),
                ],
                audio_id="d5_p6",
            )
        ],
        "Guarda la pregunta del bacalhau en Mi Cuaderno como rompehielos seguro para cualquier comida.",
    ),
    make_day(
        52, 7, "Fútbol diplomático",
        "Fútbol en Portugal sin empezar una guerra civil en la mesa",
        "Vocabulario deportivo PT-PT y el truco diplomático del CD Tondela.",
        12,
        "'Adepto' (no torcedor) + guiño al CD Tondela",
        "En Portugal el fútbol (Benfica, Sporting, FC Porto) despierta pasiones enormes. Declararte en broma 'adepto do CD Tondela e da boa comida de Aveiro' es la salida más graciosa y diplomática.",
        [
            "Hincha = 'adepto' (PT) vs 'torcedor' (BR).",
            "Equipo = 'equipa' / 'clube' (PT) vs 'time' (BR).",
            "CD Tondela ('os auriverdes') jugó varias temporadas en Primeira Liga — gran guiño para la señora.",
        ],
        "Evita decir 'time' y 'torcedor' en Lisboa: 'equipa' y 'adepto' te integran enseguida.",
        [
            gem_to_phrase("gem_t4", "d52_t4", "sorpresa"),
            gem_example_to_phrase(
                "gem_t4",
                "d52_t4_ex",
                "U Tondéla zha dêu mũitazh dôr'zh d' kabêsa auzh gránd'zh ẽi Lishbóa!",
                "Broma simpática cuando salga el tema fútbol en la sobremesa.",
                "sorpresa",
            ),
        ],
        [
            q(
                "d52_q1",
                "¿Cómo se dice 'hincha' y 'equipo' en portugués de Portugal?",
                [
                    ("Adepto y equipa (o clube)", True, "100% Portugal."),
                    ("Torcedor y time", False, "Eso es vocabulario de Brasil."),
                    ("Hincha y bando", False, "Interferencia del español."),
                ],
                audio_id="gem_t4",
            )
        ],
        "Escucha 'O Tondela já deu muitas dores de cabeça aos grandes em Lisboa!' y practica el ritmo.",
    ),
    make_day(
        53, 7, "Repaso Semana 7",
        "Repaso espaciado Semana 7: oído cultural sin subtítulos",
        "Comprueba cuánto entiendes ya de cultura lisboeta, música e historia solo de oído.",
        15,
        "Escucha activa sin leer la traducción en español",
        "Activa hoy 'Ocultar español' y escucha las frases culturales de la Semana 7: verás cuánto ha crecido tu comprensión auditiva en casi dos meses.",
        [
            "Activa 'Ocultar español' arriba y prueba traducir mentalmente los 3 audios.",
            "Explora la Guía Cultural y marca con marcador cualquier tema que quieras sacar en tu próxima cena.",
            "¡Solo queda 1 semana (Semana 8) para completar los 2 meses!",
        ],
        "Ya puedes sostener una sobremesa portuguesa entera con temas que realmente importan a tus amigos.",
        [P["d5_p5"], P["d5_p6"], gem_to_phrase("gem_c1", "d53_c1", "sorpresa")],
        [
            q(
                "d53_q1",
                "Escucha el audio y confirma sobre qué trata la frase:",
                [
                    ("Vivir en Lisboa y el privilegio de la luz del Tajo", True, "Oído afinado: 'luz do Tejo' y 'privilégio'."),
                    ("El mejor restaurante de bacalao de Aveiro", False, "Habla de Lisboa y el río Tejo."),
                    ("Un partido de fútbol en el estadio", False, "Vuelve a escuchar 'viver em Lisboa com esta luz do Tejo'."),
                ],
                audio_id="d5_p5",
            )
        ],
        "Revisa tus 5 tarjetas culturales favoritas en la Guía Cultural.",
        kind="review",
        rec_tab="arsenal",
        rec_label="Repasar Guía Cultural",
    ),

    # ================= SEMANA 8: CONSOLIDACION Y CENA FINAL (DIAS 54-60) =================
    make_day(
        54, 8, "Opinar con tacto",
        "Opinar, coincidir y matizar con naturalidad",
        "Conecta tus ideas en charlas largas sin recurrir al español.",
        12,
        "'Por acaso' (= de hecho) y 'consigo' (= con usted)",
        "Estas expresiones de transición te permiten entrar en cualquier conversación de sobremesa con suavidad y elegancia.",
        [
            "'Por acaso concordo plenamente consigo!' = De hecho estoy totalmente de acuerdo con usted.",
            "'Faz todo o sentido!' = ¡Tiene todo el sentido!.",
            "'Depende, mas percebo o que quer dizer' = Depende, pero entiendo lo que quiere decir ('perceber' = entender en Portugal).",
        ],
        "Clave PT-PT: en Portugal el verbo más común para 'entender' hablando es 'perceber' ('Percebi!' = ¡Entendido!).",
        [P["m2_s8_opi"]],
        [
            q(
                "d54_q1",
                "En Portugal, ¿qué verbo escuchas todo el tiempo para 'entender'?",
                [
                    ("Perceber ('Percebo perfeitamente!')", True, "Exacto: en Portugal 'perceber' se usa mucho más que 'entender'."),
                    ("Escutar", False, "Escutar es escuchar."),
                    ("Procurar", False, "Procurar es buscar."),
                ],
                audio_id="m2_s8_opi",
            )
        ],
        "Haz clic en 'acaso' y 'consigo' arriba para ver sus usos en Wiktionary.",
    ),
    make_day(
        55, 8, "Contar anécdotas",
        "Hablar del pasado reciente de forma súper sencilla",
        "Dos estructuras Pareto para contar qué hiciste hoy sin enredarte.",
        12,
        "'Acabei de + inf.' y 'Estive a + inf.'",
        "Igual que con el presente ('estou a'), el pasado continuo europeo usa 'estive a + infinitivo'. Combinado con 'acabei de', cuentas tu día entero en segundos.",
        [
            "'Acabei de chegar' = Acabo de llegar.",
            "'Estive a passear junto ao rio' = Estuve paseando junto al río.",
            "'Fui ver' / 'Fui jantar' = Fui a ver / Fui a cenar (sin 'a' tras ir).",
        ],
        "Nota que en portugués 'estive' lleva V suave y la E final casi desaparece ('shtív'').",
        [P["m2_s8_pas"]],
        [
            q(
                "d55_q1",
                "¿Cómo dices 'Estuve paseando por Lisboa' en portugués de Portugal?",
                [
                    ("Estive a passear por Lisboa", True, "100% PT-PT: 'estive a + infinitivo'."),
                    ("Estive passeando por Lisboa", False, "Gerundio típico de Brasil."),
                    ("Fui a passear por Lisboa", False, "En portugués no se pone 'a' después de 'fui'."),
                ],
                audio_id="m2_s8_pas",
            )
        ],
        "Graba 'Acabei de chegar e estive a passear junto ao rio' y compara tu pronunciación.",
    ),
    make_day(
        56, 8, "Imprevistos prácticos",
        "Supervivencia real en Lisboa: tarjetas, Multibanco y calle",
        "Un detalle práctico que evita apuros reales en tascas tradicionales.",
        10,
        "Multibanco vs tarjeta extranjera en tascas",
        "Muchas tascas clásicas de Lisboa solo aceptan la red portuguesa Multibanco o efectivo ('dinheiro'). Preguntarlo antes de sentarte te ahorra sorpresas.",
        [
            "'Desculpe, aceita cartão estrangeiro ou só Multibanco?'",
            "'Pode trazer mais um bocadinho de pão?'",
            "'Fiquei apaixonado pela comida e pelo vosso sentido de humor!'",
        ],
        "Saber decir 'Multibanco' con naturalidad te hace parecer residente en Lisboa.",
        [P["m2_s8_imp"], P["d7_p3"]],
        [
            q(
                "d56_q1",
                "¿Por qué es tan útil preguntar 'Aceita cartão estrangeiro ou só Multibanco?' en Lisboa?",
                [
                    ("Porque muchas tascas tradicionales solo aceptan la red local portuguesa Multibanco", True, "Exacto: truco de supervivencia 100% real."),
                    ("Porque Multibanco es el nombre de los billetes de euro", False, "Multibanco es la red bancaria nacional de tarjetas/cajeros en Portugal."),
                    ("Porque solo existe en Aveiro", False, "Es en todo Portugal."),
                ],
                audio_id="m2_s8_imp",
            )
        ],
        "Guarda la frase de Multibanco en Mi Cuaderno si planeas recorrer tascas tradicionales.",
    ),
    make_day(
        57, 8, "Calibración final oído",
        "Entrenamiento auditivo final a velocidad real de Lisboa",
        "Pon a prueba tu oído después de 8 semanas distinguiendo PT-PT vs PT-BR.",
        15,
        "Reto auditivo de graduación (sin leer)",
        "Hoy dedicas 15 minutos puros a escuchar: haz una ronda completa del Quiz Ciego de Oído y practica Shadowing con tus 2 reglas más difíciles del Laboratorio.",
        [
            "Objetivo: >= 85% de aciertos en una ronda mezclada del Quiz Ciego de Oído.",
            "Graba tu voz en 2 pares del Laboratorio que antes te costaban.",
            "Nota cuánto más claro suena ahora el acento cerrado de Lisboa comparado con el Día 1.",
        ],
        "La diferencia entre el Día 1 y el Día 57 la notarás al primer segundo de reproducir un audio rápido.",
        [P["d6_p1"], P["d6_p2"], P["d6_p5"]],
        [
            q(
                "d57_q1",
                "Escucha el audio sin leer y elige la traducción exacta:",
                [
                    ("¿Dónde vamos a cenar esta noche?", True, "Exacto: 'Onde é que vamos jantar hoje à noite?'."),
                    ("¿A qué hora desayunamos mañana?", False, "Fíjate en 'jantar' y 'hoje à noite'."),
                    ("¿Cómo se dice esto en portugués?", False, "Escucha el inicio 'Onde é que vamos...'."),
                ],
                audio_id="d6_p2",
            )
        ],
        "Completa una ronda entera del Quiz Ciego de Oído en el Laboratorio de Pronunciación.",
        kind="review",
        rec_tab="pronunciation",
        rec_label="Hacer Quiz Ciego de Oído",
    ),
    make_day(
        58, 8, "Tu brindis estrella",
        "Prepara tu brindis personalizado para Don Silvino y la señora",
        "El momento emotivo que une Tondela, Aveiro y Lisboa en una sola frase.",
        12,
        "Un brindis pensado a medida vale más que mil reglas",
        "Hoy ensayas hasta dominarlo el brindis que reúne la Beira Alta de Tondela, la Ria de Aveiro y vuestro encuentro en Lisboa.",
        [
            "'É um gosto enorme estar convosco aqui em Lisboa!'",
            "'Entre a Beira Alta de Tondela e a Ria de Aveiro, vocês trouxeram o melhor de Portugal para Lisboa!'",
            "Recuerda: 'vocês' en plural es 100% cálido y correcto en todo Portugal.",
        ],
        "Grábalo 2 o 3 veces con el micrófono hasta sentirte cómodo con 'Tondela', 'Aveiro', 'trouxeram' y 'Lisboa'.",
        [P["d7_p1"], P["d7_p2"]],
        [
            q(
                "d58_q1",
                "¿Es correcto y cálido usar 'vocês' (en plural) con Don Silvino y la señora juntos?",
                [
                    ("Sí, en Portugal el plural 'vocês' es totalmente estándar y afectuoso", True, "Exacto: solo el singular 'você' directo resulta seco."),
                    ("No, tampoco se puede usar en plural", False, "En plural 'vocês' lo usa todo Portugal."),
                    ("Solo sirve en Brasil", False, "En Portugal 'vocês' es el plural cotidiano universal."),
                ],
                audio_id="d7_p2",
            )
        ],
        "Graba tu brindis completo en el estudio de voz y guárdalo en Mi Cuaderno.",
    ),
    make_day(
        59, 8, "Ensayo general",
        "Ensayo general: sobremesa, fútbol, humor y despedida",
        "Tu última simulación completa antes de la graduación del Día 60.",
        15,
        "Integra cortesía, modismos, cultura y brindis en vivo",
        "Completa hoy el Escenario 4 del Simulador de Charlas (y repite cualquiera donde quieras mejorar tu puntaje).",
        [
            "Completa el Escenario 4: 'Sobremesa, Humor y Brindis Final'.",
            "Despídete con elegancia: 'Temos de repetir isto muito em breve! Um grande abraço!'.",
            "Repasa tus Flashcards marcadas como 'En repaso'.",
        ],
        "Ya no traduces palabra por palabra: respondes con reflejos portugueses reales.",
        [P["d7_p4"], P["d7_p3"]],
        [
            q(
                "d59_q1",
                "¿Qué combinación cierra una cena en Lisboa con nivel nativo?",
                [
                    ("À nossa! Muito obrigado pelo convite — temos de repetir isto muito em breve!", True, "Calidez, ritmo y léxico 100% PT-PT."),
                    ("Valeu galera, a comida tava esquisita!", False, "Jerga brasileña + falso amigo."),
                    ("Boa noitchi, até logo amanhã!", False, "Palatalización brasileña + 'até logo' no se usa para mañana."),
                ],
                audio_id="d7_p4",
            )
        ],
        "Abre el Simulador de Charlas y completa el Escenario 4.",
        kind="review",
        rec_tab="dialogues",
        rec_label="Ir al Simulador (Escenario 4)",
    ),
    make_day(
        60, 8, "Graduación (Día 60)",
        "Día 60 · Nivel Lisboeta Honorario: listo para disfrutar",
        "Completaste 2 meses de portugués de Portugal a ritmo sostenible.",
        15,
        "Confianza real > perfección gramatical",
        "En 60 días ligeros construiste oído europeo real, dominas la cortesía portuguesa, conoces cafés/tascas, sueltas modismos con gracia y llevas guiños entrañables de Tondela, Aveiro y Lisboa.",
        [
            "Antes de cada cena, abre Mi Cuaderno 3 minutos y repasa tus 6 frases estrella.",
            "Si olvidas una palabra en vivo, pregunta 'Como é que se diz...?' o ríete con 'Meti água!'.",
            "Usa el Diccionario PT integrado (tecla '/') cada vez que tus amigos te enseñen una palabra nueva y guárdala.",
        ],
        "Tu mayor ventaja ahora es que disfrutas el idioma sin tensión: tus amigos van a notar el cariño en cada frase.",
        [P["m2_s8_gra"], P["d7_p2"], P["d7_p4"]],
        [
            q(
                "d60_q1",
                "Pregunta final de los 2 meses — ¿qué significa 'Há dois meses quase só falava portunhol — hoje já me safo à mesa em Lisboa!'?",
                [
                    ("Hace dos meses casi solo hablaba portuñol — ¡hoy ya me defiendo en la mesa en Lisboa!", True, "¡Parabéns! Misión de 2 meses cumplida con matrícula de honor."),
                    ("En dos meses voy a empezar a aprender portugués", False, "'Há dois meses' significa 'hace dos meses'."),
                    ("Hoy me quedé sin mesa en Lisboa", False, "'Já me safo' significa 'ya me defiendo bien'."),
                ],
                audio_id="m2_s8_gra",
            )
        ],
        "Marca el Día 60 completado y guarda tus frases favoritas finales en Mi Cuaderno. ¡À nossa!",
        kind="milestone",
        rec_tab="phrasebook",
        rec_label="Ver Mi Cuaderno Final",
    ),
]

assert len(DAYS) == 60, f"Expected 60 days, got {len(DAYS)}"
assert [d["day"] for d in DAYS] == list(range(1, 61)), "Days must be 1..60"

# Update dialogue scenario difficulty labels to match the 8-week / 2-month pace
SCENARIO_LABELS = {
    "sc_esplanada": "Semana 3 · Día 21",
    "sc_tasca": "Semana 3 · Día 21",
    "sc_raices": "Semana 6 · Día 46",
    "sc_sobremesa": "Semana 8 · Día 59",
}
scenarios = orig["dialogueScenarios"]
for sc in scenarios:
    if sc["id"] in SCENARIO_LABELS:
        sc["difficulty"] = SCENARIO_LABELS[sc["id"]]

new_data = {
    "weeks": WEEKS,
    "days": DAYS,
    "pronunciationPairs": orig["pronunciationPairs"],
    "dialogueScenarios": scenarios,
    "culturalGems": orig["culturalGems"],
}

DATA_PATH.write_text(
    json.dumps(new_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
)

unique_audio = set()
for d in DAYS:
    for ph in d["phrases"]:
        unique_audio.add(ph["audioId"])
print(
    f"Wrote 60-day / 8-week curriculum to {DATA_PATH}: "
    f"{len(DAYS)} days, {sum(len(d['phrases']) for d in DAYS)} day phrase slots, "
    f"{len(unique_audio)} unique day audioIds ({len(NEW_PHRASES)} brand-new MP3s to synthesize)."
)
