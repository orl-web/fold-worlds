# FOLD — mondi che si piegano

Tre giochi in prima persona nel browser, senza installazione (Three.js incluso):

- **FOLD CITY** (`city.html`) — il centro di Milano dalle strade reali, trasformato in un labirinto. Gli incroci con un semaforo vero si muovono: verde = fermo, giallo = sta per muoversi, rosso = si piega o ruota.
- **FOLD RUSH** (`race.html`) — corse a giri contro 5 rivali. La mappa principale è **Milano Monumentale**, un modello 3D di 1,9 km: piazza del Duomo, dentro la Galleria, Scala, via Verdi, via Cusani, largo Cairoli, via Dante, Cordusio, via Orefici. I palazzi veri si piegano insieme alla strada. Ci sono anche anelli reali di Milano (1,4 km), Amsterdam (1 km), Roma (2 km) e New York (3,7 km) e tre piste inventate. Le scale di Hogwarts sono scalinate che si staccano da una strada, girano nel vuoto e si agganciano a un'altra: dove finisci dipende da quando arrivi. Derapata con turbo, scia, piastre di spinta; tastiera, controller e touch.
- **FOLD ARENA** (`fps.html`) — FPS a gravità variabile: salta verso una parete o il soffitto e quello diventa il pavimento. Bot con tre difficoltà (tutti contro tutti) oppure 1 contro 1 diretto tra due browser (senza server, codice scambiato a mano). Mappe:
  - `?map=villa` (predefinita): villa moderna a 3 piani, 26 × 18 m, con atrio a tutta altezza, due rampe di scale, 13 ambienti interni, terrazza con scala per il tetto, balcone, giardino, piscina e vetri che si rompono. Nell'atrio una scala ruota e ogni volta unisce un lato diverso del primo piano a uno del secondo (luci: verde collegata, giallo sta per muoversi, rosso chiusa); chi ci sta sopra viene trasportato. Modello originale generato da `villa.js`; la versione apribile in Blender è `models/villa.glb`.
  - `?map=galleria`: Galleria Vittorio Emanuele II di Milano (120 m, larghezza portata a 20 m dai 14,5 reali).
  - `?map=pantheon`: Pantheon di Roma (cubo di 43 m).
  - Cinque mappe a scale impossibili, generate da `stair-maps.js` (geometria originale, nessun modello di terzi): `?map=relativita` (bianco e nero, ispirata a Escher), `?map=muralla` (terrazze rosse, ispirata alla Muralla Roja di Calpe), `?map=cubo` (cubo notturno con torre), `?map=pastello` (labirinto di scale rosa, azzurre e gialle), `?map=penrose` (tre anelli di scale che salgono sempre). Verifica: `node tools/test-stairs.mjs`.
  - Modalità **Gravità a ricarica** (`&g=walk`, su tutte le mappe): camminando contro un muro ci si sale sopra senza fermarsi; il salto di gravità si può usare una volta ogni 10 secondi. Nel PvP vale la modalità di chi ospita.
  - Tastiera e mouse, touch (i comandi compaiono al primo tocco) e controller standard. Anche FOLD CITY ha touch e controller.
  - `arena-core.js` contiene collisioni, raggi e percorsi. Verifica: `node tools/test-villa.mjs`. Per rigenerare il GLB: `node tools/export-villa.mjs`.

## Giocare in locale

```
python -m http.server 8123
```

poi apri http://localhost:8123/

## Il modello 3D di Milano

`data/milano3d.glb` si apre anche in Blender o in un visualizzatore glTF. Si rigenera con:

```
node tools/build-milano3d.mjs <racing-game>/public/map data/milano3d.glb
```

Di reale ci sono il percorso, le piante e le altezze dei palazzi (OpenStreetMap). Per il gioco sono inventati i dislivelli (fino a 11 m), le curve sopraelevate, la pista larga 12 m, i colori e gli interni; 33 palazzi sono spostati di qualche metro per allargare la strada e 3 sono tolti. `race-model.js` lo carica e lo piega nello shader.

## Dati e crediti

- Strade e semafori di Milano: © contributori OpenStreetMap, licenza ODbL (estratti dal progetto Milano Rush con `tools/extract-city.mjs`).
- Anelli di FOLD RUSH: estratti dai grafi di Milano Rush (Milano, Amsterdam, Roma, New York) con `tools/find-loop.mjs`.
- Palazzi di `milano3d.glb`: © contributori OpenStreetMap, ODbL. Duomo, Scala e Castello: low-poly adattati da Milano Rush.
- La Galleria di FOLD ARENA è disegnata da zero con texture generate nel codice, senza modelli 3D di terzi.
- Three.js r147 (MIT), incluso come `three.min.js`.
