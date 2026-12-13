# FOLD — mondi che si piegano

Tre giochi in prima persona nel browser, senza installazione (Three.js incluso):

- **FOLD CITY** (`city.html`) — il centro di Milano dalle strade reali, trasformato in un labirinto. Gli incroci con un semaforo vero si muovono: verde = fermo, giallo = sta per muoversi, rosso = si piega o ruota.
- **FOLD RUSH** (`race.html`) — corse su anelli reali di Milano (1,4 km), Amsterdam (1 km), Roma (2 km) e New York (3,7 km), strade vere da OpenStreetMap e su piste inventate stile Beach Buggy e kart. Velocità contenute, e la pista cambia sotto di te: si piega, ruota, si ribalta, si spezza e si ricompone, con bivi e scale mobili.
- **FOLD ARENA** (`fps.html`, mappe `?map=galleria` e `?map=pantheon`) — FPS dentro la Galleria Vittorio Emanuele II di Milano (120 m) o il Pantheon di Roma (cubo di 43 m, oculo e cassettoni), modellati a mano sulle proporzioni reali (braccio lungo, volta di vetro, piano alto con finestre ad arco, negozi ad arco, mosaico a pavimento; larghezza portata a 20 m dai 14,5 reali per la giocabilità). Salta al piano vicino (davanti, sinistra, destra, dietro) e la gravità cambia tra pavimento, parete e soffitto. Contro bot oppure 1 contro 1 diretto tra due browser (senza server, con scambio manuale di un codice).

## Giocare in locale

```
python -m http.server 8123
```

poi apri http://localhost:8123/

## Dati e crediti

- Strade e semafori di Milano: © contributori OpenStreetMap, licenza ODbL (estratti dal progetto Milano Rush con `tools/extract-city.mjs`).
- Anelli di FOLD RUSH: estratti dai grafi di Milano Rush (Milano, Amsterdam, Roma, New York) con `tools/find-loop.mjs`.
- La Galleria è disegnata da zero con texture generate nel codice, senza modelli 3D di terzi.
- Three.js r147 (MIT), incluso come `three.min.js`.
