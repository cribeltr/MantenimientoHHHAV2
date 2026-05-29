# HHHA · Rediseño UX/UI

Programa nuevo, de un solo archivo y 100% offline, para la gestión de equipos
biomédicos críticos. Reimagina la **experiencia** desde cero (basado en tus 15
sesiones reales de uso) y **conserva la lógica probada** del motor anterior
(fechas, máquina de estados, mantención preventiva).

## Cómo se usa

1. Abre **`HHHA.html`** con doble clic en cualquier navegador. No necesita
   internet ni instalación.
2. La primera vez verás datos de ejemplo y un aviso. Pulsa **“Importar mi
   respaldo”** y elige tu último `.json` (el mismo que descargabas del programa
   anterior). Tus datos quedan guardados en ese navegador.
3. Listo. Tu trabajo se guarda solo; descarga un **Respaldo** cada cierto tiempo.

## Qué cambió y por qué (decisiones de diseño)

Todo nace de la evidencia: las 15 sesiones grabadas en `sesiones/` y los 7 tipos
de evento del sistema.

| Problema detectado en tu uso | Qué hice |
|---|---|
| El 73% de tus dudas y ~120 saltos ocurren entre la lista y la ficha del equipo, sin poder pasar al siguiente sin volver. | La **ficha** es el centro del diseño, con botones **Anterior / Siguiente** para recorrer equipos sin volver a la lista. |
| Te detenías mucho en los buscadores (no dabas con lo que buscabas). | Búsqueda con resultados al instante y **Ctrl+K** global desde cualquier pantalla. |
| Dudabas 19 veces antes de “Guardar evento”. | El formulario marca lo **obligatorio** de antemano, muestra una **vista previa de lo que se va a guardar** y no deja guardar incompleto. |
| Los códigos C1–C8 / FS / NU eran crípticos. | Cada código se explica en **lenguaje claro** al elegirlo, con el estado que dejará el equipo. |
| Un botón “Resolver →” estaba roto (lanzaba error). | Reescrito desde cero: no quedan botones muertos. |
| Explorabas sin resolver (sesiones con 0 acciones). | Pantalla de inicio **“Hoy”**: te muestra lo que hay que resolver (vencidos, por empezar, en proceso, ciclos abiertos, MP del mes), no solo números. |
| El flujo “Guardar y siguiente” de MP era lo único ágil. | Se conserva y potencia en **MP del mes**. |

Diseño: sistema visual propio, sobrio y clínico (acento verde-azulado), **tema
claro y oscuro**, accesible, sin librerías externas.

## Estructura

- `HHHA.html` — la aplicación lista para abrir (generada, no editar a mano).
- `HHHA.template.html` — el código fuente (diseño + lógica + vistas).
- `build_rediseno.py` — inyecta `seed.json` en la plantilla → genera `HHHA.html`.
- `verificar.js` — prueba de humo headless (ejecuta la app con datos reales).
- `capturar.js` — genera las pantallas de `capturas/`.
- `capturas/` — pantallas reales del programa.

Para regenerar tras un cambio: `python3 rediseno/build_rediseno.py`

## Verificado

`node rediseno/verificar.js` ejecuta el programa de verdad (sin navegador) sobre
tus respaldos reales de `data/` y comprueba el camino crítico: arranque sin
errores, las 7 vistas, lista completa de equipos, ficha, buscador, columnas con
valores numéricos (el bug histórico), estado de MP derivado del resultado,
escritura de una MP en la matriz, e importación de un respaldo real. **9/9 OK.**

## Qué falta integrar (siguiente etapa)

Dos funciones “de motor” siguen en el programa anterior (`../app.html`) y se
trasladan a este diseño una vez que apruebes la dirección, para no perder nada:

1. La **lectura del Excel maestro** (.xlsm) y la conciliación no destructiva.
2. La **exportación XLSX** completa con hojas (hoy el rediseño exporta a CSV y
   respaldo `.json`).

El programa anterior queda intacto en el repositorio como red de seguridad.
