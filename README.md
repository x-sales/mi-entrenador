# Mi entrenador

App personal de entrenamiento y nutrición en una sola página HTML:

- Plan de pesas para casa (mancuernas, barra, banco y silla) con doble progresión y RIR.
- Registro de series con temporizador de descanso, semáforo de progreso y semana de descarga.
- Animación y técnica de cada ejercicio, y editor para quitar, añadir o reordenar ejercicios.
- Contador de calorías y proteína con lector de códigos de barras, ideas de platos, menú y lista de la compra.
- Seguimiento de peso, cintura, % de grasa estimado, sueño y pulso en reposo.
- Chat con un entrenador (Claude) que conoce tus datos.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `index.html` | La app lista para abrir. Es la misma versión que la del enlace de Claude. |
| `src/app.html` | El código fuente de la app. |
| `src/fig.js` | Las animaciones de los ejercicios. |
| `build.py` | Une los dos anteriores en `index.html`. |

Después de cambiar algo en `src/`, genera la app de nuevo:

```
python3 build.py
```

## Dónde funciona cada cosa

Abierta desde Claude, la app guarda los datos en tu cuenta y usa a Claude para el chat del entrenador, para leer etiquetas y para buscar productos por su código de barras.

Abierta fuera de Claude (en el ordenador o con GitHub Pages) funciona igual, pero guarda los datos solo en ese navegador, y el chat y la búsqueda con Claude no están disponibles.

## Tests

```
node --test tests/
```

Cubren la lógica de progresión (subida limpia, al límite, peso bajado a
mitad, estancamiento, vuelta tras 14 días, día rojo/ámbar, serie sin RIR),
la validación de alimentos y el escape de nombres. Extraen el código real
de `src/app.html`; no necesitan red ni dependencias.

## Mejora 1: dato verdad (rama `mejora-1-dato-verdad`)

El RIR solo cuenta si lo tocas: una serie marcada sin tocar el RIR queda
«sin RIR» y no habilita subida. La progresión tiene en cuenta el peso real
de cada serie (bajar peso a mitad no cuenta como objetivo cumplido), el
contador de intentos no se reinicia al cambiar una serie, los nombres de
alimentos se escapan en todas las pantallas y al guardar un alimento se
validan los rangos por 100 g (kcal 0–900, proteína/hidratos/grasa 0–100).

## Mejora 2: PWA instalable (rama `mejora-2-pwa`, desde `mejora-1-dato-verdad`)

Instalable en la pantalla de inicio, pantalla completa y apertura sin
conexión: `manifest.webmanifest`, `sw.js` (cachea `index.html`, manifest e
icono) e `icon.svg`. Sin fuentes ni código de terceros desde CDN: tipografía
del sistema y fuera ZXing (pesaba más que la app); el código de barras se lee
con `BarcodeDetector` donde exista —en Safari iOS no existe— o escribiendo el
número a mano. El check-in de sueño/pulso es opcional y aparece tras la
primera serie, sin bloquear el entreno.

Temporizador de descanso: Wake Lock mantiene la pantalla encendida durante la
sesión y los pitidos se programan en el reloj de audio. Límite de iOS: una PWA
no puede programar una notificación local futura (Safari no tiene Notification
Triggers) y el push exige un servidor que envíe en ese momento; si bloqueas el
móvil a mano, el aviso llega al desbloquear (notificación si diste permiso con
el botón «Avisos» de la barra de descanso).

### Servirla e instalarla

Necesita HTTPS (o `localhost`): el service worker no se registra en `file://`
ni dentro de Claude. Con cualquier servidor estático sobre la raíz del repo:

```
python3 -m http.server 8000   # solo para probar en local
```

En el iPhone: abre la URL HTTPS en Safari → Compartir → «Añadir a pantalla de
inicio». Fuera de Claude guarda los datos solo en ese navegador y el chat del
entrenador no está disponible; exporta/importa la copia JSON desde Progreso
para mover tus datos.

## Mejora 3: puente de salud (rama `mejora-3-puente-salud`, desde `mejora-2-pwa`)

La PWA no puede leer HealthKit. El puente es un Atajo de iOS que lee Apple
Salud y entrega sueño y pulso a la app, que los valida, los guarda como
check-in del día con origen «reloj» y fecha, y decide ámbar/rojo sin teclear.
Dato con fecha distinta de hoy o fuera de rango (sueño 0–14 h, pulso
30–130 ppm) no entra como de hoy: se avisa y queda el campo manual.

### La cadena, sin humo

Reloj Huawei → Huawei Salud → Apple Salud → Atajo → Mi entrenador.

- Huawei documenta en su declaración de privacidad que Huawei Health
  comparte datos de actividad y **sueño** con Apple HealthKit previa
  autorización, en **Yo → Gestión de privacidad → Compartir datos y
  autorización** (el texto varía según versión/idioma). Después hay que
  permitir las categorías en Apple Salud → foto/iniciales → **Apps** →
  Huawei Health, con **Sueño** activado.
- Lo que llega a Apple Salud es la **duración total** del sueño; las fases
  (profundo/ligero/REM) se quedan en Huawei Salud. Para esta app basta: solo
  usa horas dormidas.
- El **pulso en reposo** no está garantizado: la ficha de Huawei en la App
  Store solo promete peso y ejercicio/movimiento en HealthKit, aunque la
  pantalla de autorización puede listar «Frecuencia cardíaca en reposo».
  Si en Apple Salud → Explorar → Corazón → Frecuencia cardíaca en reposo no
  hay muestras de Huawei, el Atajo enviará solo el sueño y el pulso seguirá
  manual (o hará falta una app puente de terceros tipo Health Sync, que
  copia desde la nube de Huawei; no se ha instalado ni recomendado aquí).
- Retraso real: Huawei Salud escribe en Apple Salud cuando sincroniza con el
  reloj, normalmente al abrirla o en segundo plano con «Actualización en
  segundo plano» activada y sin modo de bajo consumo. Si al despertar Apple
  Salud aún no tiene la noche, abre Huawei Salud unos segundos antes de
  ejecutar el Atajo. No cierres Huawei Salud deslizándola en el selector de
  apps: iOS deja de despertarla.

### Crear el Atajo «Mi entrenador: salud» (una vez, ~10 min)

En la app **Atajos** → **+** → nombre «Mi entrenador: salud». Añade en orden
(buscando cada acción por su nombre en español; pueden variar un poco según
la versión de iOS):

1. **Buscar muestras de salud** → Tipo: **Sueño** · filtro **Fecha de inicio
   está en las últimas 18 horas** · si ofrece filtro de valor, **Dormido**
   (evita contar «en la cama» y fases por duplicado).
2. **Repetir con cada elemento** sobre las muestras. Dentro:
   **Obtener detalles de muestras de salud** → **Duración**; acumula los
   segundos en una variable con **Calcular** y **Establecer variable**
   (`segundosSueno`). Al salir, **Calcular**: `segundosSueno ÷ 3600` →
   **Establecer variable** `sueno`.
   Atajo corto si Huawei escribe una sola muestra de duración total:
   **Obtener detalles de muestras de salud → Duración** sobre la primera
   muestra y divide entre 3600.
3. **Buscar muestras de salud** → Tipo: **Frecuencia cardíaca en reposo** ·
   **Fecha de inicio es hoy** · Ordenar por **Fecha de inicio, más reciente
   primero** · Límite **1** → **Establecer variable** `pulso`. Si no hay
   muestras, deja `pulso` vacío: la app acepta solo sueño.
4. **Fecha** (actual) → **Dar formato a la fecha** → formato personalizado
   `yyyy-MM-dd` → **Establecer variable** `fecha`.
5. **Texto**: `sueno=[sueno] pulso=[pulso] fecha=[fecha]` insertando las
   variables. Ojo: si `sueno` sale con coma decimal, la app la acepta.
6. Elige una salida:
   - **Copiar al portapapeles** (recomendado si usas el icono PWA): luego
     abre Mi entrenador y toca «Pegar datos del reloj (Atajo)». Un toque
     extra, pero los datos quedan en la PWA instalada.
   - **URL** con `https://TU-DOMINIO/index.html?sueno=[sueno]&pulso=[pulso]&fecha=[fecha]`
     y **Abrir URL**: abre Safari, no la PWA instalada, y en iOS Safari y la
     app de pantalla de inicio pueden guardar datos por separado. Úsala solo
     si entrenas desde Safari.
7. Primera ejecución: acepta los permisos de lectura de Salud y de pegado
   cuando iOS los pida. Pon el Atajo en la pantalla de inicio: al despertar,
   un toque en el Atajo sustituye a abrir la app y teclear dos campos.

Automatizarlo por hora es posible (Automatización → Hora del día →
Ejecutar inmediatamente), pero iOS protege los datos de Salud con el móvil
bloqueado y la noche puede no haber llegado aún a Apple Salud; el toque
manual al despertar es la vía fiable.

### Métrica

Campos manuales por mañana: 2 → 0 si la cadena Huawei → Apple Salud trae la
noche (y 2 → 1 si el pulso en reposo no llega). Objetivo: dato real del
reloj en ≥90 % de los días de entreno en 4 semanas; la app muestra el origen
y la fecha de cada dato para poder contarlos sin fiarse de la memoria.
