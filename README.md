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
