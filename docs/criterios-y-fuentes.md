# Criterios, fuentes y calibración

De dónde sale cada umbral de la app, qué tan respaldado está y qué falta
validar con videos reales. Los umbrales viven en el `UMBRALES` de cada
módulo de `js/`; la tabla completa de cada ejercicio está en el README.

## Qué tan preciso mide el celular

- MediaPipe (el modelo de la app) mide la cadera y la rodilla con un error
  típico de 3–6° contra marcadores, y el tobillo peor, 5–9°: el pie se
  pierde con el movimiento borroso de una cámara común
  ([Bini y col., 2024](https://link.springer.com/content/pdf/10.1007/s11332-023-01075-7.pdf)).
  Por eso un umbral a menos de ~5° de lo que hace una persona que entrena
  bien da falsas alarmas, y los talones se revisan con el tobillo y solo con
  la persona grande en la imagen.
- La validez cambia con el ángulo de la cámara y conviene validarla para
  cada ejercicio y cada vista
  ([Baldinger y col., 2025](https://mdpi.com/1424-8220/25/3/799)). La
  diagonal (1.15) está validada solo con abdominales.
- La persona más grande en la imagen ayuda: desde 1.19 el tutorial dice
  cómo poner el celular (parado o acostado) según el ejercicio.

## Cambios por las fuentes (1.19)

| Ejercicio | Criterio | Antes | Ahora | Por qué |
|---|---|---|---|---|
| Sentadilla | Tronco muy inclinado | más de 50° | más de 55° | En sentadillas profundas el tronco queda a ~44° de la vertical con barra alta y a ~49° ±6° con barra baja ([Illmeier y Rechberger, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10143703/), con datos de Fry 1993). Con 50° caía casi la mitad de las sentadillas con barra baja bien hechas. |
| Sentadilla | Consejo del tronco | — | Agrega que las rodillas pueden pasar las puntas | Limitar el avance de la rodilla hace inclinar más el tronco y carga mucho más la cadera y la zona lumbar (Fry 2003, en la misma revisión). |
| Estocadas | "Rodilla muy adelante" | Rodilla muy adelante | **Paso corto** (mismo umbral, 30° de tibia) | Que la rodilla pase la punta del pie no es un error en sí. Con un paso del largo de la pierna (el recomendado) el tobillo se dobla ~3°, con medio largo ~14° ([Song y col., 2023](https://www.frontiersin.org/articles/10.3389/fbioe.2023.1277493/full)): 30° es un paso claramente corto, y el consejo ahora es alargar el paso. |

## Respaldados por una fuente, sin cambios

| Ejercicio | Criterio | Umbral | Fuente |
|---|---|---|---|
| Flexiones | Profundidad, brazos estirados arriba, cadera alineada | codo 75° / 25° / cadera ±15–20° | Protocolo de ACE: pecho a un puño del piso, codos estirados arriba, hombros y cadera alineados ([ACE](https://contentcdn.eacefitness.com/assets/certification/ace-answers/forms/pt/36_Push-up_Assessment_Protocol.pdf)). "Un puño del piso" es un codo de unos 90°: el umbral de 75° es indulgente a propósito y se puede subir a ~85° si los videos lo permiten. |
| Estocadas | Profundidad | rodilla de adelante 75° | Con pasos de 50 a 120 % del largo de pierna la rodilla llega a 95–104° (Song y col., 2023). |

El resto de los umbrales sigue siendo un punto de partida razonable, sin
una fuente que dé el número: es lo que tiene que revisar el kinesiólogo.

## Movilidad y yoga (1.21)

| Ejercicio | Criterio | Fuente |
|---|---|---|
| Pararse de la silla | Contar las veces que se para del todo en 30 s, brazos cruzados, silla de unos 43 cm; si a los 30 s va más de la mitad, cuenta | Prueba de 30 segundos ([Shirley Ryan AbilityLab](https://www.sralab.org/rehabilitation-measures/30-second-sit-stand-test); [CDC STEADI](https://www.cdc.gov/steadi/media/pdfs/STEADI-Assessment-30Sec-508.pdf)) |
| Pararse de la silla | Valores de referencia por edad y sexo (por ejemplo 70–74 años: 14 mujeres, 15 hombres) | Rikli y Jones, 2013, en la misma ficha de SRA Lab |
| Pararse de la silla | Usar las manos no es error: el programa empieza con las dos manos, después una, después ninguna | Programa Otago, guía para pacientes ([UNC, 2024](https://www.med.unc.edu/aging/cgwep/wp-content/uploads/sites/865/2024/04/Patient-Exercise-Guide_April-2024-Revision.pdf)) |
| Puntas de pie | Con las manos en una silla, subir a puntas de pie y bajar, 10 veces; consultar al médico si hay mareo, dolor de pecho o falta de aire; no aguantar la respiración | Misma guía Otago |
| Silla (yoga) | Muslos tan cerca del paralelo como sea cómodo, el peso en los talones, el pecho no cae hacia adelante, hombros relajados | [DoYouYoga, postura de la silla](https://www.doyouyoga.com/how-to-do-chair-pose) |
| Perro boca abajo | Cadera arriba y atrás, una V invertida; la espalda recta, no redondeada; se pueden doblar un poco las rodillas; los talones no tienen que tocar el piso | [Cleveland Clinic, perro boca abajo](https://health.clevelandclinic.org/downward-dog-adho-mukha-svanasana) |

Los números exactos (por ejemplo 20° de rodilla para "parado del todo" o
25° para el pecho hundido) no salen de estas fuentes: son un punto de partida
para calibrar con videos reales, como el resto.

## Ejercicios nuevos (1.22)

| Ejercicio | Criterio | Fuente |
|---|---|---|
| Fondos en paralelas | Bajar hasta que los hombros queden por debajo de los codos, pero no más; empezar y terminar cada repetición con los brazos estirados, sin trabar de golpe; inclinarse un poco hacia adelante, lo justo para que los antebrazos queden verticales | [StrongLifts, fondos](https://stronglifts.com/dips/) |
| Puente de glúteos | Subir la cadera hasta que hombros, cadera y rodillas formen una línea; no arquear la zona lumbar para subir más, los omóplatos apoyados; quedarse arriba y bajar despacio; si duele la espalda, subir menos | [Cleveland Clinic, puente de glúteos](https://health.clevelandclinic.org/glute-bridges) |
| Marcha en el lugar | Con una silla adelante y una pared atrás para agarrarse; rodillas altas, hacia el techo; 20 pasos dos veces por día, hasta llegar a 30 | [HealthLink BC, marcha en el lugar](https://www.healthlinkbc.ca/healthwise/marching-place-exercise-improve-balance) |
| Guerrero I | La rodilla de adelante no pasa el tobillo; el pie de atrás a 45° o menos; cadera y hombros hacia adelante; el mentón paralelo al piso | [Yoga Journal, guerrero I](https://www.yogajournal.com/poses/poses-by-level/beginners-poses/master-warrior-1-pose/) |
| Cobra | Manos debajo de los hombros, al menos un poco doblados los codos, hombros lejos de las orejas; subir el esternón, no el mentón, con la nuca larga; si aprieta la zona lumbar, subir menos | [Yoga Journal, cobra](https://www.yogajournal.com/poses/cobra-pose-2) |

Como en el resto, los números (por ejemplo 45° de muslo en la marcha, que es
la mitad de "rodilla a la altura de la cadera", o 0,3 largos de tronco para
"bajar de más" en los fondos) son un punto de partida: hay que ajustarlos con
videos reales. Yoga Journal no habla de la pierna de atrás estirada ni del
tronco derecho en el guerrero I (dice que el pecho va un poco adelante de la
pelvis), así que esos dos umbrales son amplios.

## Ejercicios nuevos (1.32)

| Ejercicio | Criterio | Fuente |
|---|---|---|
| Sentadilla goblet | La pesa pegada al pecho, el pecho arriba, bajar hasta que los muslos queden paralelos o un poco más y subir empujando con los talones | [NASM, sentadilla goblet](https://www.nasm.org/resource-center/exercise-library/goblet-squat) |
| Peso muerto rumano | Rodillas apenas dobladas y quietas, bajar llevando la cadera atrás hasta sentir el estiramiento de la parte de atrás del muslo (más o menos media tibia), la barra pegada a las piernas; doblar mucho las rodillas lo convierte en una sentadilla | [NASM, peso muerto rumano](https://www.nasm.org/resource-center/exercise-library/romanian-deadlift-barbell) |
| Sentadilla búlgara | El empeine de atrás en un banco, bajar hasta que el muslo de adelante quede más o menos paralelo, pecho arriba y el peso sobre la pierna de adelante | [NASM, sentadilla búlgara](https://www.nasm.org/resource-center/exercise-library/bulgarian-split-squat) |
| Fondos en banco | Bajar hasta que los codos queden a unos 90°, sin inclinarse hacia adelante ni subir los hombros, sin trabar los codos arriba | [NASM, fondos en banco](https://www.nasm.org/resource-center/exercise-library/bench-dips) |
| Estirar la rodilla sentado | Sentado con los pies en el piso, estirar la rodilla todo lo que se pueda, subir en 2 o 3 s y bajar en 4 o 5 s, 10 con cada pierna; no tirarse hacia atrás; tobillera con peso opcional | Programa Otago, guía para profesionales ([UNC, 2024](https://www.med.unc.edu/aging/cgwep/wp-content/uploads/sites/865/2024/04/Otago-Guide-for-PT_April-2024-update.pdf)) |
| Doblar la rodilla de pie | De pie y derecho frente a una silla, agarrado, llevar el pie hacia la cola y bajarlo despacio | Misma guía Otago |
| Postura del niño | Dedos gordos juntos, sentarse sobre los talones, el tronco entre los muslos y la frente abajo (o en una manta); de 30 segundos a unos minutos; una manta en el hueco de las rodillas si molestan | [Yoga Journal, postura del niño](https://www.yogajournal.com/poses/child-s-pose/) |
| Puente | Pies al ancho de la cadera y los talones cerca de la cola, subir la cadera, la curva natural del cuello y sin girar la cabeza; evitarla con lesión de cuello o de hombro | [Yoga Journal, puente](https://www.yogajournal.com/poses/bridge-pose) |

Como en el resto, los números son un punto de partida para calibrar con videos
reales. Los 40° de rodilla del rumano, los 1,5 s de bajada de los ejercicios de
Otago (la guía dice 4 o 5 s, así que el umbral es indulgente) y los ángulos de la
postura del niño no salen de las fuentes. Por la advertencia de Yoga Journal, el
puente queda afuera de la semana de quien marca que cuida el hombro.

## Limpieza de los puntos del modelo (1.41)

El modelo ([Google, MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)) da 33 puntos en la imagen y en 3D por cada cuadro. De costado, cuando una pierna tapa a la otra, puede confundir la izquierda con la derecha unos cuadros, y algunos puntos saltan un cuadro. Antes de medir, `js/suavizado.js` corrige los cruces (comparando con el cuadro anterior), reemplaza los saltos sueltos por el promedio de sus vecinos y descarta los cuadros donde un muslo o una pierna visibles miden un 45 % distinto de su largo normal en el video, porque el largo de los huesos no cambia. El temblor se saca con un filtro de Savitzky y Golay de segundo grado, que ajusta una parábola a los cuadros cercanos y conserva mejor los picos que un promedio (Savitzky y Golay, *Analytical Chemistry*, 1964). Los umbrales (0,3 tronco para un salto, 45 % para un hueso, ±0,2 s de ventana) son criterios de la app, probados con esqueletos con ruido.

## Cuándo una toma no es confiable (1.42)

Si para limpiar los puntos hubo que corregir muchos cuadros (más del 15 % con lados cruzados o huesos imposibles, o más de 0,3 saltos por cuadro), o el modelo ve hombros, caderas, rodillas y tobillos con una visibilidad media menor a 0,6, el resultado avisa que puede no ser exacto y propone qué cambiar. La visibilidad es una probabilidad de 0 a 1 que el modelo da con cada punto ([Google, MediaPipe Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)); la app ya toma menos de 0,5 como «no visto». Los tres umbrales son criterios de la app. En la 1.43 se ajustaron con un video real de una sentadilla de costado y el mismo video oscurecido: con buena luz saltó algún punto medido en el 1 al 4 % de los cuadros y la visibilidad media fue de 0,92 a 0,99; con poca luz, saltos en el 11 % y un error de profundidad que no estaba. Por eso el aviso salta con más del 8 % de cuadros con saltos o visibilidad menor a 0,8. Los brazos dejaron de usarse para descartar cuadros: su largo en 3D variaba hasta un 70 % (el modelo calcula mal la profundidad del brazo cuando apunta a la cámara), mientras que muslos y piernas variaron menos del 15 %.

## Más fácil y más difícil (1.40)

Las escaleras de `js/variantes.js` siguen la idea de progresión y regresión de las guías de entrenamiento: primero menos carga del propio cuerpo o más apoyo, después más rango, peso o un solo pie. Por ejemplo, las flexiones inclinadas y con rodillas reducen el peso que cargan los brazos frente a la flexión completa; pararse de la silla es una sentadilla con apoyo. El umbral para sugerir la forma más difícil (dos series seguidas con 85 o más) y el de la más fácil (menos de 50) son criterios de la app, no de una guía: buscan que se suba de nivel cuando la técnica ya está firme.

## Ejercicios nuevos (1.39)

| Ejercicio | Criterio | Fuente |
|---|---|---|
| Curl martillo | Igual que el curl (codos quietos al costado, sin balancear el torso, bajar hasta estirar), con las palmas enfrentadas; usa el mismo análisis | Mismas fuentes que el curl de bíceps |
| Tríceps por encima de la cabeza | Los brazos arriba con los codos cerca de la cabeza y quietos, bajar la pesa detrás de la cabeza hasta unos 90° de codo, subir sin arquear la espalda; con el abdomen firme | [ACE, extensión de tríceps](https://www.acefitness.org/education-and-resources/lifestyle/exercise-library/74/triceps-extension/) |
| Estocada hacia atrás | Igual que la estocada (las dos rodillas a unos 90°, torso derecho), con el paso hacia atrás; usa el mismo análisis con un consejo propio | Mismas fuentes que las estocadas |
| Flexiones con rodillas | La línea recta va de la cabeza a las rodillas (no a los tobillos): se mide la cadera respecto de la línea hombro-rodilla | Mismas fuentes que las flexiones |
| Flexiones inclinadas | Las manos en un apoyo firme, el cuerpo recto de la cabeza a los talones; mismos criterios que las flexiones | Mismas fuentes que las flexiones |
| Dominadas supinas | Igual que las dominadas, con las palmas hacia uno; mismo análisis | Mismas fuentes que las dominadas |
| Doblar los brazos sentado | El curl con poco peso (o una botella), sentado, codos quietos y la bajada lenta | Mismas fuentes que el curl de bíceps |
| Subir los brazos al frente | Los brazos estirados suben por adelante hasta cerca de las orejas o hasta donde no duela, sin arquear la espalda, y bajan despacio | [UMass Memorial Health, flexión de hombro](https://www.ummhealth.org/health-library/shoulder-flexion-strength) |
| Plancha alta | La plancha con los brazos estirados: el cuerpo en línea de la cabeza a los talones; usa el análisis de la plancha | Mismas fuentes que la plancha |
| Pinza sentada | Inclinarse desde la cadera, el pecho hacia los pies, las rodillas un poco dobladas si hace falta, una manta debajo de la cola si la espalda se curva | [YogaUOnline, pinza sentada](https://yogauonline.com/pose-library/yoga-pose-primer-paschimottanasana-seated-forward-bend) |
| Bote | Apoyado en los isquiones con el pecho arriba, las tibias paralelas al piso (rodillas dobladas en la versión más fácil), sin aguantar el aire | [Yoga Journal, bote](https://www.yogajournal.com/poses/boat-pose/) |

Los ángulos (100° de codo en el tríceps, 140° de brazo al subirlos al frente,
115° de cadera en la pinza, 45° de tronco y 30° de muslos en el bote) son un
punto de partida para calibrar con videos reales, no salen de las fuentes. El
tríceps, las dominadas supinas y la plancha alta quedan afuera de la semana de
quien cuida el hombro; el bote, de quien cuida la espalda baja; y la estocada
hacia atrás, de quien cuida la rodilla. La espalda redondeada en la pinza y el
bote no se mide: el modelo no tiene puntos en la columna.

## Perfil y semana sugerida (1.23)

Las series, repeticiones y tiempos de la semana sugerida (`js/perfil.js`)
siguen el resumen de las recomendaciones del ACSM de la Universidad de Nuevo
México (https://www.unm.edu/~lkravitz/Article%20folder/ACSMGuidelinesUNM.pdf):

- Fuerza: cada grupo muscular 2 o 3 días por semana, con 48 horas de descanso
  entre sesiones de los mismos músculos.
- Principiantes, personas mayores y Movilidad: 1 o 2 series de 10 a 15
  repeticiones, con poco peso.
- Quien ya entrena (Gym y Calistenia): 2 a 4 series de 8 a 12 repeticiones,
  con 2 o 3 minutos de descanso entre series.
- Yoga: sostener cada postura entre 10 y 30 segundos, y entre 30 y 60 a partir
  de los 60.

La disciplina sugerida es una regla simple, sin fuente clínica: flexibilidad
lleva a Yoga; 60 o más, a Movilidad; moverse mejor o mantenerse activo entre los
45 y los 59, a Movilidad; fuerza o músculo, a Gym si entrena en un gimnasio y
a Calistenia si no.

Los rangos de edad (desde la 1.26) siguen la clasificación que se atribuye a
la OMS, sin cruces: menos de 18, 18 a 44 (adulto joven), 45 a 59 (adulto
medio), 60 a 74 (adulto mayor), 75 a 89 (anciano) y 90 o más (longevo). Desde
los 60 se usan las pautas para personas mayores (OMS, 2020: equilibrio y
fuerza tres días por semana o más). Con menos de 18 la app no comparte datos.

## Progreso

Los logros de la pantalla Progreso (desde la 1.27) son orientativos y se
cuentan por semanas distintas con al menos una sesión grabada. Siguen la
postura del ACSM sobre progresión en el entrenamiento de fuerza (ACSM, 2009,
*Progression Models in Resistance Training for Healthy Adults*): en las
primeras semanas la mejora es sobre todo de coordinación y técnica
(adaptación nerviosa), la fuerza se nota con unas 6 a 8 semanas de 2 o 3
días por semana y el aumento de músculo llega después. También recomienda
variar los ejercicios cada tanto para seguir progresando, por eso la app
propone cambiarlos cada 4 semanas (la mezcla de disciplinas no cambia).

## Videos para calibrar

El material que mejor sirve es el **Multi-View Raw Video Dataset of Seven
Fitness Exercises with Good/Bad Form Labels** (Mendeley Data,
[doi:10.17632/kgbb3yn47p.3](https://data.mendeley.com/datasets/kgbb3yn47p/3)),
con licencia **CC BY 4.0** (se puede usar con fines comerciales citando a
los autores):

- Filmado **con celulares** en un gimnasio real, 26 personas.
- Cada video, de **costado, diagonal o frente**, y marcado como **bien o mal
  hecho**.
- Siete ejercicios: sentadilla sin peso, flexiones, curl de bíceps alternado
  con mancuernas, press de hombros con mancuernas, remo inclinado con
  mancuerna, inclinación lateral con mancuerna y extensión de tríceps sobre
  la cabeza. Los cinco primeros calibran ejercicios que ya están; los dos
  últimos podrían ser ejercicios nuevos (la inclinación lateral, de frente).
- Pesa 2,9 GB por carpeta (las tres carpetas tienen los mismos videos).

No se suben videos al repo: se guardan aparte y al repo van solo los
resultados.

## Primera prueba con videos reales (28/12/2026)

Se pasaron por la herramienta los 22 videos cortos de la carpeta "Videos GYM"
del Drive (sentadilla, peso muerto, estocadas, flexiones y abdominales; casi
todos videos de redes, varios con pantalla dividida o filmados desde arriba,
así que no sirven para fijar umbrales). Los videos no se suben al repo.

- **Errores que rompían el análisis:** cada video se pasó por los 17
  ejercicios (374 análisis) y 7 terminaban en error, en estocadas, press de
  banca, curl y los remos. Pasaba cuando en el punto más bajo de una
  repetición no se veía la articulación medida (por ejemplo, la rodilla de
  adelante tapada un instante). Uno era una estocada real. Ahora esos
  cuadros no pueden ser el inicio, el fondo ni el fin de una repetición, y
  ninguna medida vacía se toma como error. 0 errores de 374.
- **Sentadilla con barra, de costado, hasta la paralela y con buena
  técnica:** el tronco midió entre 49° y 56°. Con el umbral anterior (50°)
  marcaba "tronco" en 4 de 8 repeticiones; con 55°, en 1 de 8 (la de 56°).

## Cómo calibrar con muchos videos

`herramientas/` corre el mismo análisis que la app, sin navegador:

```bash
pip install mediapipe   # y ffmpeg
# 1. Poses de cada video (el mismo modelo que la app; --preciso para el modo preciso)
for v in videos/*.mp4; do
  python3 herramientas/poses.py "$v" --modelo pose_landmarker_full.task --salida "poses/$(basename "$v" .mp4).json"
done
# 2. Qué marca la app en cada uno
node herramientas/calibrar.mjs sentadilla poses/ --medidas
```

Si el nombre del archivo dice `good`/`bien` o `bad`/`mal` (como en el
dataset de arriba), al final cuenta qué porcentaje de repeticiones bien
hechas marcó con algún error (falsas alarmas) y qué porcentaje de las mal
hechas detectó. Con `--medidas` muestra la medida de cada repetición, para
ver dónde poner cada umbral.
