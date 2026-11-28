# Frente 1939

Juego de estrategia móvil por días, de un solo archivo: abre `index.html` en el navegador del móvil.

## Mapa
Las regiones de 1939 (aprox.) se generan con `tools/map` a partir de Natural Earth (dominio público):

```
cd tools/map && npm install && npm run build
```

Edita regiones y zonas marítimas en `tools/map/regions.js`. El build reescribe el bloque `@@MAP_DATA` de `index.html`.
