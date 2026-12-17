# Rogue Wars 1.1.2 · versione di prova

Base GitHub c8059d82634d20d02e86ddcfdf2ceed3a9ce41d4. Usare lo ZIP completo oppure la patch, una sola delle due opzioni. Lo ZIP contiene direttamente i file da integrare nella radice del progetto. Comprendere .github e .gitignore. Per la patch, da una copia pulita del repository alla revisione indicata, salvare la patch nella directory superiore ed eseguire

    git switch -c staging/rogue-wars-1.1.2
    git apply --check ../Rogue-Wars-1.1.2.patch
    git apply ../Rogue-Wars-1.1.2.patch
    git status --short

Il frontend conserva React StrictMode e il titolo originali. Tailwind viene compilato nella build. Il logo di due byte è stato sostituito con una resa PNG 512 px dello stemma già nel sorgente, sostituibile in public/logo.png. Sono inclusi i miglioramenti del Wizard, del motore cartografico e della persistenza della 1.1.1. I nomi delle rotte restano completi nella scheda. Alcuni nomi dei nodi sono abbreviati sotto zoom 1,7. Le prime espansioni includono Omen Secundus e Omen Tertius.

La query preliminare è già stata eseguita sul database originario. Il risultato indicava un GM, nessuna anomalia nei collegamenti esaminati e 56 privilegi di scrittura diretta. Non è necessario ripeterla sullo stesso stato. Verificare che il GM sia la persona prevista. La migrazione SQL è invariata dalla 1.1.1. Non eseguire tests/fixture.sql in Supabase.

## Prova locale

Con Node 24, eseguire nella directory contenente package.json

    npm ci
    npm test
    npm run build
    npm run dev

Senza le due variabili Supabase si entra nella demo locale con selettore di ruolo. Non inserire dati reali in demo. Vite da solo non esegue le funzioni Vercel. Il testo narrativo usa il fallback locale senza sessione cloud. Il workflow .github/workflows/check.yml ripete installazione, test e build su push e pull request.

## Sequenza per GitHub, Supabase e Vercel

1. Creare un branch dal repository corrente, confrontare i file e integrare le modifiche, conservando asset e impostazioni specifiche. Non pubblicare file .env. Verificare che il workflow GitHub sia incluso.
2. Eseguire supabase/check.sql in sola lettura. Verificare in privato che gli account admin siano quelli previsti e che il titolare di ogni dinastia sia corretto. I vecchi permessi consentivano la modifica del proprio ruolo e della dinastia. La migrazione conserva i dati, quindi non corregge ruoli o assegnazioni preesistenti. Se ci sono profili orfani, doppi, proprietari discordanti o altre campagne, risolvere prima con il GM. Una dinastia gestita dal GM può non avere giocatore. Esportare i dati e predisporre un database di staging con gli stessi vincoli, ruoli e policy. Eseguire supabase/preflight.sql nell'editor SQL. Confrontare colonne e vincoli con supabase/upgrade.sql. La struttura di tests/fixture.sql è sintetica e serve solo ai test. Non eseguirla su Supabase.
3. Controllare le otto tabelle, i campi created_at e updated_at, gli identificativi testuali della campagna e profiles.id UUID. Verificare che i riferimenti siano aggiornabili e che un GM possa scollegare i profili. La versione gestisce UNA campagna per progetto con campaign_meta.id=1. Non applicare a database multitenant.
4. Usare il solo supabase/upgrade.sql incluso in questa release su una copia di staging. È cumulativo e sostituisce la versione precedente. Eseguirlo come proprietario delle tabelle. Verificare che rw_private sia uno schema nuovo o dedicato, escluso dalle API esposte. Il codice modifica i privilegi. I vecchi client con SELECT * e scritture dirette non sono compatibili. Il nuovo client usa rw_read, rw_mine e rw_commit. La funzione privata con diritti del proprietario controlla l'identità chiamante e aggiorna le righe in transazione. Non rimuovere i controlli al suo interno. Verificare eventuali privilegi per colonna preesistenti, trigger, funzioni e viste aggiuntive, ruoli ereditati e policy Storage, assenti dall'export. Ripetere check.sql e verificare zero privilegi di scrittura diretta sulle sette tabelle. Per rollback ripristinare insieme configurazione DB, privilegi e applicazione da backup verificati.
5. In Vercel Preview configurare VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY dello staging, disponibili sia alla build sia al runtime API. GEMINI_API_KEY è opzionale e va solo nel runtime server. Non usare service_role nel frontend. Framework Vite, output dist. Abilitare in Auth il redirect di recupero all'origine HTTPS della preview. Il bucket campaign-media richiede lettura pubblica per gli URL generati e policy di upload coerenti con i ruoli.
6. Verificare la preview da due browser. Provare guest, signup con conferma, recupero, creazione dal Wizard e nuovo login, upload, battaglia, Vox, eliminazioni e reset. Se due sessioni partono dalla stessa revisione, dopo la prima scrittura la seconda deve mostrare il conflitto. Esportare la bozza, ricaricare il server e riapplicare solo la modifica necessaria. Non importare la bozza intera sopra il lavoro di altri.
7. Prima di promuovere in produzione controllare i permessi reali e le scritture dirette sulle tabelle. Verificare che gli utenti non possano assegnarsi ruoli, cambiare proprietario o alterare record altrui fuori dai flussi consentiti. Le RPC integrano i controlli esistenti, non sostituiscono le RLS. Verificare che il GM possa eseguire un reset atomico. Sospendere le modifiche e chiudere le vecchie schede durante il passaggio, fare un backup del DB, applicare la migrazione e distribuire la build. Un vecchio client non rispetta il protocollo di revisione. Il solo rollback di Vercel non ripristina le policy precedenti.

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
