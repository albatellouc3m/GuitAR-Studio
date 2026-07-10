"""
Seed script for learning module.
Run with: python -m app.learning.seed
"""

import asyncio
import os
import uuid

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine


def _uuid() -> str:
    return str(uuid.uuid4())


LEVELS = [
    {
        "slug": "fundamentos",
        "title": "Fundamentos",
        "description": "Aprende las bases: partes de la guitarra, postura, tablatura y afinación.",
        "level_order": 1,
    },
    {
        "slug": "acordes-abiertos",
        "title": "Acordes Abiertos",
        "description": "Los 5 acordes abiertos más usados: Am, Em, C, G y D.",
        "level_order": 2,
    },
    {
        "slug": "ritmos",
        "title": "Ritmos",
        "description": "Pulsación, rasgueo básico y cambios de acorde.",
        "level_order": 3,
    },
    {
        "slug": "cejilla",
        "title": "Cejilla",
        "description": "Técnica de cejilla para acordes F y Bm.",
        "level_order": 4,
    },
    {
        "slug": "cancion",
        "title": "Toca una Canción",
        "description": "Aplica todo lo aprendido tocando Knockin' On Heaven's Door.",
        "level_order": 5,
    },
]

LESSONS_BY_LEVEL = {
    "fundamentos": [
        {
            "slug": "fundamentos-partes-guitarra",
            "title": "La guitarra y sus partes",
            "lesson_order": 1,
            "expected_chord": None,
            "tab_notation": None,
            "content": {
                "explanation": (
                    "Bienvenido a tu primer lección de guitarra. Vamos a conocer las partes principales del instrumento.\n\n"
                    "**Cuerpo**: La caja resonante que amplifica el sonido.\n"
                    "**Mástil**: La parte alargada donde colocas los dedos.\n"
                    "**Clavijero**: La parte superior donde están las clavijas de afinación.\n"
                    "**Cuerdas**: La guitarra acústica tiene 6 cuerdas. De grave a aguda: E (6), A (5), D (4), G (3), B (2), e (1).\n"
                    "**Trastes**: Las divisiones metálicas del mástil. El número de traste determina la nota.\n"
                    "**Boca**: El orificio circular del cuerpo por donde sale el sonido.\n\n"
                    "Tómate tu tiempo para identificar cada parte en tu guitarra antes de continuar."
                ),
                "tips": [
                    "Familiarízate con tu instrumento tocando cada cuerda al aire",
                    "Las cuerdas se numeran del 1 (más aguda) al 6 (más grave)",
                ],
            },
        },
        {
            "slug": "fundamentos-postura",
            "title": "Postura y posición",
            "lesson_order": 2,
            "expected_chord": None,
            "tab_notation": None,
            "content": {
                "explanation": (
                    "Una buena postura es fundamental para evitar lesiones y tocar con comodidad.\n\n"
                    "**Posición sentado clásica**: El cuerpo de la guitarra descansa sobre tu pierna izquierda (si eres diestro). "
                    "El mástil apunta ligeramente hacia arriba, formando unos 45 grados con el suelo.\n\n"
                    "**Posición sentado casual**: El cuerpo descansa sobre tu pierna derecha. Es la posición más común para guitarra acústica pop/rock.\n\n"
                    "**La mano derecha** (la que rasguea): Mantén la muñeca relajada, los dedos curvados.\n\n"
                    "**La mano izquierda** (la que pisa las notas): El pulgar descansa detrás del mástil, "
                    "los dedos curvados tocan las cuerdas con las yemas, no con la parte plana."
                ),
                "tips": [
                    "Siéntate en el borde de una silla sin respaldo para mantener la espalda recta",
                    "Relaja los hombros — la tensión es el enemigo del guitarrista",
                    "La muñeca izquierda debe mantenerse separada del mástil",
                ],
            },
        },
        {
            "slug": "fundamentos-tablatura",
            "title": "Cómo leer tablatura",
            "lesson_order": 3,
            "expected_chord": None,
            "tab_notation": (
                "e|---0---2---3---|\n"
                "B|---0---3---0---|\n"
                "G|---0---2---0---|\n"
                "D|---2---0---0---|\n"
                "A|---2---x---2---|\n"
                "E|---0---x---3---|\n"
                "    Em  D   G\n"
            ),
            "content": {
                "explanation": (
                    "La tablatura (TAB) es una forma simplificada de notación musical para guitarra.\n\n"
                    "**Las 6 líneas** representan las 6 cuerdas de la guitarra. "
                    "La línea inferior es la cuerda más grave (E, cuerda 6) y la superior es la más aguda (e, cuerda 1).\n\n"
                    "**Los números** indican en qué traste debes pisar. "
                    "El 0 significa cuerda al aire (sin pisar). El 2 significa pisar en el traste 2.\n\n"
                    "**La X** significa que esa cuerda no debe sonar (silenciada).\n\n"
                    "Mira el ejemplo: aquí tienes tres acordes básicos mostrados en tablatura."
                ),
                "tips": [
                    "Lee la tablatura de izquierda a derecha, igual que un texto",
                    "Las notas apiladas verticalmente se tocan simultáneamente (acorde)",
                    "Las notas separadas horizontalmente se tocan una tras otra (melodía)",
                ],
            },
        },
        {
            "slug": "fundamentos-afinacion",
            "title": "Afina tu guitarra",
            "lesson_order": 4,
            "expected_chord": None,
            "tab_notation": None,
            "content": {
                "explanation": (
                    "Una guitarra desafinada suena horrible aunque toques perfecto. Afinar es lo primero que debes hacer cada vez que cojas la guitarra.\n\n"
                    "**Las 6 cuerdas en afinación estándar** (de grave a aguda):\n"
                    "- Cuerda 6 (E grave) — Mi grave\n"
                    "- Cuerda 5 (A) — La\n"
                    "- Cuerda 4 (D) — Re\n"
                    "- Cuerda 3 (G) — Sol\n"
                    "- Cuerda 2 (B) — Si\n"
                    "- Cuerda 1 (e aguda) — Mi agudo\n\n"
                    "Pulsa el botón del afinador en la pantalla principal para abrir el afinador integrado. "
                    "Toca cada cuerda por separado y ajusta las clavijas hasta que el indicador esté en verde."
                ),
                "tips": [
                    "Afina siempre de grave a aguda (cuerda 6 → cuerda 1)",
                    "Si la cuerda está muy desafinada, aflójala primero y luego sube poco a poco",
                    "Afina cada vez que vayas a practicar — las cuerdas se destemplan con el uso y el cambio de temperatura",
                ],
            },
        },
    ],
    "acordes-abiertos": [
        {
            "slug": "acordes-am",
            "title": "Acorde Am (La menor)",
            "lesson_order": 1,
            "expected_chord": "Am",
            "tab_notation": (
                "e|---0---|\n"
                "B|---1---|\n"
                "G|---2---|\n"
                "D|---2---|\n"
                "A|---0---|\n"
                "E|---x---|\n"
                "    Am\n"
            ),
            "content": {
                "explanation": (
                    "El acorde de Am (La menor) es uno de los más importantes de la guitarra. "
                    "Tiene un sonido melancólico y es la base de muchísimas canciones.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo índice (1): cuerda 2, traste 1\n"
                    "2. Dedo corazón (2): cuerda 3, traste 2\n"
                    "3. Dedo anular (3): cuerda 4, traste 2\n\n"
                    "Las cuerdas 1 (e) y 5 (A) suenan al aire. La cuerda 6 (E grave) NO debe sonar."
                ),
                "fretboard": {
                    "chord_name": "Am",
                    "fingers": [
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 3, "fret": 2, "finger": 2},
                        {"string": 4, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "Mantén los dedos curvados, no planos",
                    "La cuerda 1 (E aguda) suena al aire en Am",
                    "Asegúrate de que la cuerda 6 (E grave) no suene",
                ],
            },
        },
        {
            "slug": "acordes-em",
            "title": "Acorde Em (Mi menor)",
            "lesson_order": 2,
            "expected_chord": "Em",
            "tab_notation": (
                "e|---0---|\n"
                "B|---0---|\n"
                "G|---0---|\n"
                "D|---2---|\n"
                "A|---2---|\n"
                "E|---0---|\n"
                "    Em\n"
            ),
            "content": {
                "explanation": (
                    "El acorde de Em (Mi menor) es el acorde más fácil de la guitarra. "
                    "Solo necesitas dos dedos y todas las cuerdas suenan.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo corazón (2): cuerda 4 (D), traste 2\n"
                    "2. Dedo anular (3): cuerda 5 (A), traste 2\n\n"
                    "Las cuerdas 1, 2, 3 y 6 suenan al aire. ¡Todas las cuerdas suenan en Em!"
                ),
                "fretboard": {
                    "chord_name": "Em",
                    "fingers": [
                        {"string": 4, "fret": 2, "finger": 2},
                        {"string": 5, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "Em es el acorde más fácil — úsalo para practicar la postura",
                    "Todas las cuerdas deben sonar en Em",
                    "El cambio Am → Em es muy común, practica alternando ambos",
                ],
            },
        },
        {
            "slug": "acordes-c",
            "title": "Acorde C (Do mayor)",
            "lesson_order": 3,
            "expected_chord": "C",
            "tab_notation": (
                "e|---0---|\n"
                "B|---1---|\n"
                "G|---0---|\n"
                "D|---2---|\n"
                "A|---3---|\n"
                "E|---x---|\n"
                "    C\n"
            ),
            "content": {
                "explanation": (
                    "El acorde de C (Do mayor) tiene un sonido alegre y brillante. "
                    "Es uno de los más usados en música popular.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo índice (1): cuerda 2 (B), traste 1\n"
                    "2. Dedo corazón (2): cuerda 4 (D), traste 2\n"
                    "3. Dedo anular (3): cuerda 5 (A), traste 3\n\n"
                    "Las cuerdas 1 (e) y 3 (G) suenan al aire. La cuerda 6 (E grave) NO debe sonar."
                ),
                "fretboard": {
                    "chord_name": "C",
                    "fingers": [
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 4, "fret": 2, "finger": 2},
                        {"string": 5, "fret": 3, "finger": 3},
                    ],
                },
                "tips": [
                    "El dedo anular en el traste 3 es el más difícil — practica ese dedo solo primero",
                    "Silencia la cuerda 6 con la parte inferior del pulgar o con el dedo anular",
                    "C → G es un cambio muy común, practica esa transición",
                ],
            },
        },
        {
            "slug": "acordes-g",
            "title": "Acorde G (Sol mayor)",
            "lesson_order": 4,
            "expected_chord": "G",
            "tab_notation": (
                "e|---3---|\n"
                "B|---0---|\n"
                "G|---0---|\n"
                "D|---0---|\n"
                "A|---2---|\n"
                "E|---3---|\n"
                "    G\n"
            ),
            "content": {
                "explanation": (
                    "El acorde de G (Sol mayor) tiene un sonido lleno y resonante. "
                    "Todas las cuerdas suenan, lo que le da un cuerpo increíble.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo meñique (4): cuerda 1 (e), traste 3\n"
                    "2. Dedo corazón (2): cuerda 5 (A), traste 2\n"
                    "3. Dedo anular (3): cuerda 6 (E), traste 3\n\n"
                    "Las cuerdas 2, 3 y 4 suenan al aire. ¡Todas las cuerdas deben sonar en G!"
                ),
                "fretboard": {
                    "chord_name": "G",
                    "fingers": [
                        {"string": 1, "fret": 3, "finger": 4},
                        {"string": 5, "fret": 2, "finger": 2},
                        {"string": 6, "fret": 3, "finger": 3},
                    ],
                },
                "tips": [
                    "G suena mejor cuando el meñique pisa la cuerda 1 (e aguda)",
                    "Todas las cuerdas deben resonar — es un acorde muy abierto",
                    "La progresión G-D-Am-C es la base de miles de canciones",
                ],
            },
        },
        {
            "slug": "acordes-d",
            "title": "Acorde D (Re mayor)",
            "lesson_order": 5,
            "expected_chord": "D",
            "tab_notation": (
                "e|---2---|\n"
                "B|---3---|\n"
                "G|---2---|\n"
                "D|---0---|\n"
                "A|---x---|\n"
                "E|---x---|\n"
                "    D\n"
            ),
            "content": {
                "explanation": (
                    "El acorde de D (Re mayor) tiene un sonido brillante y enérgico. "
                    "Solo se usan las 4 cuerdas más agudas.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo índice (1): cuerda 3 (G), traste 2\n"
                    "2. Dedo anular (3): cuerda 2 (B), traste 3\n"
                    "3. Dedo corazón (2): cuerda 1 (e), traste 2\n\n"
                    "La cuerda 4 (D) suena al aire. Las cuerdas 5 (A) y 6 (E) NO deben sonar."
                ),
                "fretboard": {
                    "chord_name": "D",
                    "fingers": [
                        {"string": 1, "fret": 2, "finger": 2},
                        {"string": 2, "fret": 3, "finger": 3},
                        {"string": 3, "fret": 2, "finger": 1},
                    ],
                },
                "tips": [
                    "Los tres dedos forman un triángulo compacto en el mástil",
                    "Silencia las cuerdas 5 y 6 con la mano de rasgueo o con el pulgar",
                    "D → A → E es una progresión muy común en rock",
                ],
            },
        },
    ],
    "ritmos": [
        {
            "slug": "ritmos-pulsacion",
            "title": "Pulsación y tempo",
            "lesson_order": 1,
            "expected_chord": None,
            "tab_notation": None,
            "content": {
                "explanation": (
                    "El ritmo es la columna vertebral de la música. Sin un pulso estable, "
                    "los acordes más perfectos suenan mal.\n\n"
                    "**La pulsación** es el latido constante de la música, como el tic-tac de un reloj. "
                    "Cuando dices '1-2-3-4, 1-2-3-4' de forma regular, eso es la pulsación.\n\n"
                    "**El tempo** es la velocidad de esa pulsación, medida en BPM (beats por minuto). "
                    "Una canción lenta puede estar a 60-80 BPM, una rápida a 120-140 BPM.\n\n"
                    "**Ejercicio**: Con la guitarra en mano, toca la cuerda 5 (A) al aire cuatro veces "
                    "de forma regular: 1-2-3-4. Luego dos veces más rápido: 1-2-3-4-1-2-3-4. "
                    "Mantén el pulso estable."
                ),
                "tips": [
                    "Cuenta en voz alta mientras tocas — esto te ayuda a mantener el tempo",
                    "Empieza siempre más lento de lo que crees necesario",
                    "La constancia es más importante que la velocidad",
                ],
            },
        },
        {
            "slug": "ritmos-rasgueo-basico",
            "title": "Rasgueo básico: D×4",
            "lesson_order": 2,
            "expected_chord": "Am",
            "tab_notation": (
                "Patrón: D D D D  (cuatro golpes hacia abajo)\n"
                "        1 2 3 4\n\n"
                "e|---0---0---0---0---|\n"
                "B|---1---1---1---1---|\n"
                "G|---2---2---2---2---|\n"
                "D|---2---2---2---2---|\n"
                "A|---0---0---0---0---|\n"
                "E|---x---x---x---x---|\n"
                "    Am  Am  Am  Am\n"
            ),
            "content": {
                "explanation": (
                    "El rasgueo más básico consiste en cuatro golpes hacia abajo (D = down) en cada compás.\n\n"
                    "**Cómo hacerlo:**\n"
                    "1. Forma el acorde Am con la mano izquierda\n"
                    "2. Con la mano derecha, mueve la muñeca hacia abajo pasando por todas las cuerdas\n"
                    "3. El movimiento viene de la muñeca, no del codo\n"
                    "4. Repite cuatro veces de forma uniforme: 1-2-3-4\n\n"
                    "Toca este patrón sosteniendo Am y graba para que el sistema valide tu acorde."
                ),
                "fretboard": {
                    "chord_name": "Am",
                    "fingers": [
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 3, "fret": 2, "finger": 2},
                        {"string": 4, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "El movimiento de rasgueo viene de la muñeca, no del brazo",
                    "Mantén los dedos relajados, no tensos",
                    "Empieza muy despacio y aumenta velocidad gradualmente",
                ],
            },
        },
        {
            "slug": "ritmos-rasgueo-combinado",
            "title": "Rasgueo combinado: D DU DU",
            "lesson_order": 3,
            "expected_chord": "Am",
            "tab_notation": (
                "Patrón: D DU DU  (abajo / abajo-arriba / abajo-arriba)\n"
                "        1 2&3&4&\n\n"
                "e|---0-------0---0---|\n"
                "B|---1-------1---1---|\n"
                "G|---2-------2---2---|\n"
                "D|---2-------2---2---|\n"
                "A|---0-------0---0---|\n"
                "E|---x-------x---x---|\n"
                "    Am       Am  Am\n"
            ),
            "content": {
                "explanation": (
                    "Ahora combinamos golpes hacia abajo (D) y hacia arriba (U = up) para crear un ritmo más interesante.\n\n"
                    "**El patrón D DU DU:**\n"
                    "- Tiempo 1: D (abajo)\n"
                    "- Tiempo 2: D (abajo) + U (arriba)\n"
                    "- Tiempo 3: D (abajo) + U (arriba)\n\n"
                    "Los golpes hacia arriba solo rozan las 3-4 cuerdas más agudas, no todas. "
                    "Esto crea un sonido más ligero y musical.\n\n"
                    "Practica con Am sostenido y graba para validar."
                ),
                "fretboard": {
                    "chord_name": "Am",
                    "fingers": [
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 3, "fret": 2, "finger": 2},
                        {"string": 4, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "Los golpes hacia arriba (U) son más suaves que los hacia abajo (D)",
                    "No pares el movimiento de la mano — sigue el pulso aunque no rasguees",
                    "Este patrón funciona con cualquier acorde que ya conozcas",
                ],
            },
        },
        {
            "slug": "ritmos-cambio-am-em",
            "title": "Cambio de acorde: Am → Em",
            "lesson_order": 4,
            "expected_chord": "Em",
            "tab_notation": (
                "e|---0---0---0---0---|\n"
                "B|---1---1---0---0---|\n"
                "G|---2---2---0---0---|\n"
                "D|---2---2---2---2---|\n"
                "A|---0---0---2---2---|\n"
                "E|---x---x---0---0---|\n"
                "    Am  Am  Em  Em\n"
            ),
            "content": {
                "explanation": (
                    "Cambiar de acorde mientras mantienes el ritmo es la habilidad más importante del guitarrista principiante.\n\n"
                    "**El cambio Am → Em:**\n"
                    "Am: índice en cuerda 2 traste 1, corazón en cuerda 3 traste 2, anular en cuerda 4 traste 2\n"
                    "Em: corazón en cuerda 4 traste 2, anular en cuerda 5 traste 2\n\n"
                    "Observa que el dedo corazón permanece en el traste 2 pero cambia de cuerda 3 a cuerda 4. "
                    "Esto facilita la transición.\n\n"
                    "Toca 2 compases de Am (8 tiempos) y luego 2 compases de Em. "
                    "Graba sosteniendo Em al final para validar."
                ),
                "fretboard": {
                    "chord_name": "Em",
                    "fingers": [
                        {"string": 4, "fret": 2, "finger": 2},
                        {"string": 5, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "Anticipa el cambio: empieza a mover los dedos un tiempo antes",
                    "Si el cambio sale mal, no pares — sigue el ritmo aunque el acorde esté incompleto",
                    "Practica el cambio solo (sin rasgueo) hasta que fluya, luego añade el ritmo",
                ],
            },
        },
    ],
    "cejilla": [
        {
            "slug": "cejilla-intro",
            "title": "Introducción a la cejilla",
            "lesson_order": 1,
            "expected_chord": None,
            "tab_notation": None,
            "content": {
                "explanation": (
                    "La cejilla es una técnica donde el dedo índice pisa todas las cuerdas en un traste, "
                    "simulando una cejuela móvil.\n\n"
                    "**¿Por qué aprender cejilla?** Te permite tocar acordes menores y mayores en cualquier tonalidad "
                    "usando las mismas formas que ya conoces.\n\n"
                    "**Cómo hacer la cejilla:**\n"
                    "1. Coloca el dedo índice completamente estirado a lo largo del traste\n"
                    "2. Aprieta desde la base del dedo, no solo la punta\n"
                    "3. El dedo debe estar lo más cerca posible del traste metálico\n"
                    "4. No dobles el dedo — mantenlo recto\n\n"
                    "Es normal que duela al principio. Los callos en los dedos se desarrollan con la práctica."
                ),
                "tips": [
                    "Empieza practicando la cejilla sin tocar acordes, solo presionando el índice",
                    "La cejilla requiere más fuerza que los acordes abiertos — desarrolla los músculos gradualmente",
                    "Si suena mal, verifica que ninguna cuerda quede muda debajo del dedo",
                ],
            },
        },
        {
            "slug": "cejilla-f",
            "title": "Acorde F (Fa mayor) con cejilla",
            "lesson_order": 2,
            "expected_chord": "F",
            "tab_notation": (
                "e|---1---|\n"
                "B|---1---|\n"
                "G|---2---|\n"
                "D|---3---|\n"
                "A|---3---|\n"
                "E|---1---|\n"
                " Cejilla 1\n"
                "    F\n"
            ),
            "content": {
                "explanation": (
                    "El acorde F (Fa mayor) es famoso por ser el primer gran obstáculo del guitarrista. "
                    "Requiere cejilla en el traste 1.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo índice (1): cejilla en traste 1, cuerdas 1-6\n"
                    "2. Dedo anular (3): cuerda 4 (D), traste 3\n"
                    "3. Dedo meñique (4): cuerda 5 (A), traste 3\n"
                    "4. Dedo corazón (2): cuerda 3 (G), traste 2\n\n"
                    "Esta es la forma de acorde F barré completo. "
                    "Todas las cuerdas deben sonar limpias."
                ),
                "fretboard": {
                    "chord_name": "F",
                    "fingers": [
                        {"string": 1, "fret": 1, "finger": 1},
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 3, "fret": 2, "finger": 2},
                        {"string": 4, "fret": 3, "finger": 3},
                        {"string": 5, "fret": 3, "finger": 4},
                        {"string": 6, "fret": 1, "finger": 1},
                    ],
                    "barre": {"fret": 1, "from_string": 1, "to_string": 6},
                },
                "tips": [
                    "La cejilla debe quedar justo detrás del primer traste metálico",
                    "Usa todo el peso del brazo para presionar, no solo la fuerza del dedo",
                    "Si alguna cuerda no suena, ajusta la posición del índice ligeramente",
                ],
            },
        },
        {
            "slug": "cejilla-bm",
            "title": "Acorde Bm (Si menor) con cejilla",
            "lesson_order": 3,
            "expected_chord": "Bm",
            "tab_notation": (
                "e|---2---|\n"
                "B|---3---|\n"
                "G|---4---|\n"
                "D|---4---|\n"
                "A|---2---|\n"
                "E|---x---|\n"
                " Cejilla 2\n"
                "    Bm\n"
            ),
            "content": {
                "explanation": (
                    "El acorde Bm (Si menor) usa cejilla en el traste 2. "
                    "Es un acorde muy usado en pop y rock.\n\n"
                    "**Cómo formarlo:**\n"
                    "1. Dedo índice (1): cejilla en traste 2, cuerdas 1-5\n"
                    "2. Dedo anular (3): cuerda 4 (D), traste 4\n"
                    "3. Dedo meñique (4): cuerda 3 (G), traste 4\n"
                    "4. Dedo corazón (2): cuerda 2 (B), traste 3\n\n"
                    "La cuerda 6 (E grave) NO debe sonar en Bm."
                ),
                "fretboard": {
                    "chord_name": "Bm",
                    "fingers": [
                        {"string": 1, "fret": 2, "finger": 1},
                        {"string": 2, "fret": 3, "finger": 2},
                        {"string": 3, "fret": 4, "finger": 4},
                        {"string": 4, "fret": 4, "finger": 3},
                        {"string": 5, "fret": 2, "finger": 1},
                    ],
                    "barre": {"fret": 2, "from_string": 1, "to_string": 5},
                },
                "tips": [
                    "Bm es más fácil que F porque la cejilla está en el traste 2 (más suave)",
                    "G-D-Am-Bm es una progresión muy común",
                    "Practica el cambio Am → Bm para ganar fluidez",
                ],
            },
        },
    ],
    "cancion": [
        {
            "slug": "cancion-progresion",
            "title": "La progresión Am-G-C-F",
            "lesson_order": 1,
            "expected_chord": None,
            "tab_notation": (
                "e|---0---3---0---1---|\n"
                "B|---1---0---1---1---|\n"
                "G|---2---0---0---2---|\n"
                "D|---2---0---2---3---|\n"
                "A|---0---2---3---3---|\n"
                "E|---x---3---x---1---|\n"
                "    Am  G   C   F\n"
            ),
            "content": {
                "explanation": (
                    "La progresión Am-G-C-F es una de las más usadas en la música occidental. "
                    "Se escucha en cientos de canciones de distintos géneros.\n\n"
                    "**Practica la progresión completa:**\n"
                    "1. Am — 4 tiempos\n"
                    "2. G — 4 tiempos\n"
                    "3. C — 4 tiempos\n"
                    "4. F — 4 tiempos\n"
                    "5. Repite desde Am\n\n"
                    "Usa el rasgueo D×4 o el patrón D DU DU que aprendiste. "
                    "El objetivo es mantener el ritmo constante durante el cambio de acordes."
                ),
                "tips": [
                    "El cambio más difícil es C → F, practica esa transición por separado",
                    "Mantén el ritmo aunque el cambio no sea perfecto",
                    "A 60 BPM es un buen tempo inicial para esta progresión",
                ],
            },
        },
        {
            "slug": "cancion-ritmo",
            "title": "El ritmo de la canción",
            "lesson_order": 2,
            "expected_chord": "Am",
            "tab_notation": (
                "Patrón rítmico: D DU U DU\n"
                "               1 2& & 4&\n\n"
                "e|---0---0---0---0---|\n"
                "B|---1---1---1---1---|\n"
                "G|---2---2---2---2---|\n"
                "D|---2---2---2---2---|\n"
                "A|---0---0---0---0---|\n"
                "E|---x---x---x---x---|\n"
                "    Am con patrón rítmico\n"
            ),
            "content": {
                "explanation": (
                    "Vamos a aprender el patrón rítmico específico de la canción: **D DU U DU**.\n\n"
                    "Este es el ritmo más popular del folk y del pop acústico. "
                    "Si lo dominas, podrás tocar decenas de canciones famosas.\n\n"
                    "**El patrón:**\n"
                    "- Tiempo 1: D (abajo fuerte)\n"
                    "- Tiempo 2: D (abajo) + U (arriba)\n"
                    "- Tiempo 3: U (arriba solo, sin D previo)\n"
                    "- Tiempo 4: D (abajo) + U (arriba)\n\n"
                    "El tiempo 3 es solo arriba — eso crea el 'swing' característico. "
                    "Practica con Am sostenido y graba para validar."
                ),
                "fretboard": {
                    "chord_name": "Am",
                    "fingers": [
                        {"string": 2, "fret": 1, "finger": 1},
                        {"string": 3, "fret": 2, "finger": 2},
                        {"string": 4, "fret": 2, "finger": 3},
                    ],
                },
                "tips": [
                    "El truco del tiempo 3 (solo U) es NO PARAR el movimiento de la muñeca",
                    "Practica el patrón con palmeo antes de añadir la guitarra",
                    "A 70-80 BPM se siente como una canción real",
                ],
            },
        },
        {
            "slug": "cancion-knockin",
            "title": "Knockin' On Heaven's Door",
            "lesson_order": 3,
            "expected_chord": "G",
            "tab_notation": (
                "Knockin' On Heaven's Door — Bob Dylan\n"
                "Progresión: G - D - Am  (x2)  |  G - D - C  (x2)\n\n"
                "e|---3---2---0---3---2---0---|\n"
                "B|---0---3---1---0---3---1---|\n"
                "G|---0---2---2---0---2---0---|\n"
                "D|---0---0---2---0---0---2---|\n"
                "A|---2---x---0---2---x---3---|\n"
                "E|---3---x---x---3---x---x---|\n"
                "    G   D   Am  G   D   C\n\n"
                "Ritmo: D DU U DU (4 tiempos por acorde)\n"
            ),
            "content": {
                "explanation": (
                    "¡Llegaste a la lección final! Vas a tocar 'Knockin' On Heaven's Door' de Bob Dylan.\n\n"
                    "**La canción usa dos progresiones que alternan:**\n"
                    "- Progresión A: G → D → Am → Am\n"
                    "- Progresión B: G → D → C → C\n\n"
                    "**Estructura básica:**\n"
                    "- Intro: G-D-Am (x4)\n"
                    "- Estrofa: alterna progresión A y B\n\n"
                    "Todos los acordes que usas ya los conoces: G, D, Am y C. "
                    "Usa el patrón rítmico D DU U DU que aprendiste en la lección anterior.\n\n"
                    "Para validar esta lección, sostén el acorde G y graba — el sistema detectará que lo tocas bien."
                ),
                "fretboard": {
                    "chord_name": "G",
                    "fingers": [
                        {"string": 1, "fret": 3, "finger": 4},
                        {"string": 5, "fret": 2, "finger": 2},
                        {"string": 6, "fret": 3, "finger": 3},
                    ],
                },
                "tips": [
                    "Empieza a 60 BPM, la canción original está a unos 76 BPM",
                    "El cambio G → D → Am debe ser fluido — practica esa secuencia en bucle",
                    "No te preocupes si no suena perfecto: Bob Dylan tampoco tocaba perfecto",
                ],
            },
        },
    ],
}


BADGES = [
    {"slug": "first-song",    "title": "Debut",           "description": "Primera canción analizada",          "icon": "🎶"},
    {"slug": "songs-10",      "title": "Coleccionista",   "description": "10 canciones analizadas",             "icon": "🎵"},
    {"slug": "songs-20",      "title": "Melómano",        "description": "20 canciones analizadas",             "icon": "🎸"},
    {"slug": "chapter-1",     "title": "Primeros Pasos",  "description": "Capítulo Fundamentos completado",     "icon": "⭐"},
    {"slug": "chapter-2",     "title": "Guitarrista",     "description": "Acordes Abiertos completados",        "icon": "🎼"},
    {"slug": "streak-3",      "title": "Constante",       "description": "3 días seguidos practicando",         "icon": "🔥"},
    {"slug": "streak-7",      "title": "Dedicación",      "description": "7 días seguidos practicando",         "icon": "💪"},
    {"slug": "perfect-chord", "title": "Oído Perfecto",   "description": "Acorde detectado con 90%+ confianza", "icon": "🎯"},
]


async def seed(db: AsyncSession) -> None:
    level_id_map: dict[str, str] = {}

    for level_data in LEVELS:
        level_id = _uuid()
        await db.execute(
            text(
                """
                INSERT INTO learning_levels (id, slug, title, description, level_order, is_active)
                VALUES (:id, :slug, :title, :description, :level_order, :is_active)
                ON CONFLICT (slug) DO NOTHING
                """
            ),
            {
                "id": level_id,
                "slug": level_data["slug"],
                "title": level_data["title"],
                "description": level_data["description"],
                "level_order": level_data["level_order"],
                "is_active": True,
            },
        )
        result = await db.execute(
            text("SELECT id FROM learning_levels WHERE slug = :slug"),
            {"slug": level_data["slug"]},
        )
        row = result.fetchone()
        if row:
            level_id_map[level_data["slug"]] = row[0]

    for level_slug, lessons in LESSONS_BY_LEVEL.items():
        level_id = level_id_map.get(level_slug)
        if not level_id:
            continue
        for lesson_data in lessons:
            import json

            await db.execute(
                text(
                    """
                    INSERT INTO lessons (id, level_id, slug, title, lesson_order, content, expected_chord, tab_notation, is_active)
                    VALUES (:id, :level_id, :slug, :title, :lesson_order, :content, :expected_chord, :tab_notation, :is_active)
                    ON CONFLICT (slug) DO NOTHING
                    """
                ),
                {
                    "id": _uuid(),
                    "level_id": level_id,
                    "slug": lesson_data["slug"],
                    "title": lesson_data["title"],
                    "lesson_order": lesson_data["lesson_order"],
                    "content": json.dumps(lesson_data["content"]),
                    "expected_chord": lesson_data.get("expected_chord"),
                    "tab_notation": lesson_data.get("tab_notation"),
                    "is_active": True,
                },
            )

    for badge_data in BADGES:
        await db.execute(
            text(
                """
                INSERT INTO badges (id, slug, title, description, icon)
                VALUES (:id, :slug, :title, :description, :icon)
                ON CONFLICT (slug) DO NOTHING
                """
            ),
            {
                "id": _uuid(),
                "slug": badge_data["slug"],
                "title": badge_data["title"],
                "description": badge_data["description"],
                "icon": badge_data["icon"],
            },
        )

    await db.commit()
    print(
        f"Seed complete: {len(LEVELS)} levels, "
        f"{sum(len(v) for v in LESSONS_BY_LEVEL.values())} lessons, "
        f"{len(BADGES)} badges"
    )


async def main() -> None:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        from app.core.config import get_settings
        database_url = get_settings().DATABASE_URL

    engine = create_async_engine(database_url, echo=False)
    session_factory = async_sessionmaker(bind=engine, class_=AsyncSession, expire_on_commit=False)

    async with session_factory() as session:
        await seed(session)

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
