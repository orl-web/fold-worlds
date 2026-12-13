# FOLD — mondi che si piegano

Tre giochi in prima persona nel browser, senza installazione (Three.js incluso):

- **FOLD CITY** (`city.html`) — il centro di Milano dalle strade reali, trasformato in un labirinto. Gli incroci con un semaforo vero si muovono: verde = fermo, giallo = sta per muoversi, rosso = si piega o ruota.
- **FOLD RUSH** (`race.html`) — corse stile Beach Buggy e kart su piste inventate: la strada ruota, si piega, fa il giro della morte, si spezza e si ricompone, con bivi e scale mobili.
- **FOLD ARENA** (`fps.html`) — FPS in un centro commerciale: salta al piano vicino (davanti, sinistra, destra, dietro) e la gravità cambia tra pavimento, parete e soffitto. Contro bot oppure 1 contro 1 diretto tra due browser (senza server, con scambio manuale di un codice).

## Giocare in locale

```
python -m http.server 8123
```

poi apri http://localhost:8123/

## Dati e crediti

- Strade e semafori di Milano: © contributori OpenStreetMap, licenza ODbL (estratti dal progetto Milano Rush con `tools/extract-city.mjs`).
- Three.js r147 (MIT), incluso come `three.min.js`.
