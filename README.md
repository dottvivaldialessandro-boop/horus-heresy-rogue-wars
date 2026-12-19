# Rogue Wars 1.2.0 · aggiornamento dalla 1.1.2

Estrai lo ZIP e carica il contenuto nella radice del repository GitHub sulla versione 1.1.2 mantenendo i percorsi src e tests. Il pacchetto contiene solo le modifiche. Verifica la preview Vercel. Il database e le variabili di ambiente restano invariati. Non eseguire SQL per questo aggiornamento.

## Verifica su una dinastia esistente

- Wiki Dinastie offre indice, titoli principali, grassetto e corsivo. Le 37 sezioni archiviate possono generare 38 voci di indice perché i titoli interni vengono separati solo in lettura.
- La mappa usa il nome prima della virgola per i toponimi brevi. Il pannello mantiene il nome completo.
- In Modifica Wiki apri Categorie ed emblemi delle sottofazioni. Puoi scegliere un emblema per la XVI e correggere la categoria della flotta e dei culti. Salva le modifiche. La scelta resta manuale per le schede esistenti.
- In Personaggi & Unità cerca per nome, ruolo o biografia. Usa la matita per assegnare una sottofazione e salva. Se la scheda esce dai filtri, usa Azzera filtri.
- Ricarica la pagina e ricontrolla i dati. Per tornare alla versione precedente ripristina il commit su GitHub. Le modifiche salvate ai dati rimangono nel database.

## Prova locale

Con Node 24, eseguire nella directory contenente package.json

    npm ci
    npm test
    npm run build
    npm run dev

Senza le due variabili Supabase si entra nella demo locale con selettore di ruolo. Non inserire dati reali in demo. Vite da solo non esegue le funzioni Vercel. Il testo narrativo usa il fallback locale senza sessione cloud. Il workflow .github/workflows/check.yml ripete installazione, test e build su push e pull request.

## Permessi adottati per la prova

- Il pubblico legge la campagna. I profili sono privati e la registrazione crea solo player senza dinastia. Il GM gestisce la campagna. Assegnazioni di ruolo successive richiedono un amministratore del database.
- Il giocatore gestisce una dinastia e i suoi effettivi. Può registrare scontri a cui partecipa, inclusa la conquista automatica, senza conferma di un secondo giocatore. Può aggiornare lo stato dei suoi effettivi. L'avversario o il GM aggiornano gli altri. Le battaglie prive di autore richiedono il GM per le modifiche. Un autore può correggere il testo, non l'esito. Il risultato dichiarato resta basato sulla fiducia tra partecipanti.
- Mancano prove cloud reali. Confrontare due sessioni simultanee e confermare la visibilità di ogni modifica dopo il refresh. In particolare verificare le policy sul bucket e il comportamento dei trigger Auth.

## Cosa cambia e limiti

- Lettura dell'archivio in una richiesta. Le scritture inviano solo righe modificate e ID rimossi. Una transazione controlla revisione, associazione del profilo e quantità di righe eliminate. Anche modifiche indipendenti possono generare conflitto. Nessun aggiornamento realtime, merge o coda offline. Una bozza cloud fallita resta in memoria fino al reload. La revisione viene calcolata sullo stato visibile e presuppone che le policy consentano una vista completa e coerente della campagna.
- Il reset conserva cinque nodi base, l'evento inaugurale e il dispaccio iniziale. Saxum Iuramenti appartiene alla demo. Le istantanee leggere restano locali e omettono le immagini base64. Se Storage fallisce, la copia compressa può finire nel database della campagna con avviso. Evitare archivi pesanti.
- Il testo importato passa dalla revisione. Restano la creazione immediata senza testo e i tre criteri di posizionamento. Le raccomandazioni locali dichiarano la loro funzione. Il contatto NPC richiede almeno una dinastia raggiungibile. Le correzioni retroattive di esiti e cancellazioni di cronache richiedono la riconciliazione manuale del GM.
- L'API mantiene il fornitore e il modello dei sorgenti forniti. Richiede un token Supabase valido e limita compiti, dimensioni e durata. Prima dell'apertura pubblica verificare disponibilità del modello e limiti di consumo. Nessuna chiamata reale al fornitore durante i test.
- I test usano React con DOM simulato e PostgreSQL PGlite su una ricostruzione delle colonne, dei vincoli e delle policy del CSV con dati sintetici. Le prove aggiuntive in Chromium usano viewport 1366×800 e 390×844 in locale. Non provano browser mobili, RLS reali, Storage, recapito email o deploy Vercel. Il pacchetto è una prima iterazione di debug, non chiude tutte le voci dell'audit.
