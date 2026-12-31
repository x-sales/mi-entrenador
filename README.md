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
| `tests/` | Pruebas de la progresión y del plan editado. |

Después de cambiar algo en `src/`, genera la app de nuevo:

```
python3 build.py
```

Y comprueba que el `index.html` publicado es exactamente lo que genera `build.py`
(esto es lo que falla en CI si se te olvida regenerarlo):

```
python3 build.py --check
```

## Pruebas

```
node --test
```

Comprueban cuándo sube el peso y cuándo lo repite, las series de la semana de
descarga y del día flojo, el plan que editas (`applyPlan`) y que `index.html`
coincida con `src/`. No hacen falta dependencias: la app se carga en un DOM
mínimo de Node.

## Dónde funciona cada cosa

Abierta desde Claude, la app guarda los datos en tu cuenta y usa a Claude para el chat del entrenador, para leer etiquetas y para buscar productos por su código de barras.

Abierta fuera de Claude (en el ordenador o con GitHub Pages) funciona igual, pero guarda los datos solo en ese navegador, y el chat y la búsqueda con Claude no están disponibles.
