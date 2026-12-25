# Sonidos de agua (grabaciones reales)

El archivo de esta carpeta es un recorte de una grabación real con licencia **CC0 1.0** (dominio público:
se pueden usar en una app, también comercial, sin pedir permiso ni dar crédito).

Fuente: paquete npm `game-sound-effects` 1.x (Chris Wu, repositorio github.com/ChrisWu132/game-sfx).
Su archivo LICENSE dice: "The sounds in public/sounds are CC0 1.0, not MIT." Según su README, los sonidos de las
carpetas `opengameart/` y `freesound/` vienen de autores de OpenGameArt y Freesound (conjunto FSD50K) con licencia CC0, detallados archivo por archivo en
`more-sounds.json` del repositorio.

| Archivo | Original en el paquete | Recorte y ajuste |
|---|---|---|
| agua-plop.mp3 | public/sounds/opengameart/bubbles-3.mp3 | Un "plop" redondo en el agua, tono algo más grave, agudos bajo 3,5 kHz; 0,3 s. Elegido por Constanza el 25 de diciembre de 2026. |

El sonido se carga recién con el primer toque en la app, no al abrirla.

Procesado con ffmpeg: filtro de graves bajo 90 Hz, compresión suave, volumen subido a cerca de −16 LUFS
(se escucha bien en el parlante del teléfono), entrada y salida suaves, mono MP3 64 kbps (~9 KB).
