---
name: le-gole-frontend
description: Convenzioni e trappole del frontend Expo/React Native di Le Gole (Expo SDK 56, Expo Router, NativeWind v5, gluestack-ui v5, react-native-web). Usala prima di toccare schermate in le-gole-fe/app, componenti, context, service layer, stili, icone, gesti, scroll o qualunque cosa che debba funzionare sia sul web sia su Android/iOS.
---

# Frontend Expo — Le Gole

Codice in `le-gole-fe/`. Prima di usare un'API Expo leggi i doc versionati: https://docs.expo.dev/versions/v56.0.0/ (vedi `le-gole-fe/AGENTS.md`). Trappole di resa/gesti: [trappole-nativo-web.md](trappole-nativo-web.md). Componenti riusabili: [componenti-condivisi.md](componenti-condivisi.md).

Rilascio: web su Netlify (`osterialegole.com`) **e** app nativa in produzione su Play e App Store. Ogni cosa va pensata per entrambi: molti bug sono emersi solo al primo build nativo perché il codice era "solo web".

## Struttura

- `app/` rotte Expo Router: `index.tsx` (solo redirect: `/staff` se c'è sessione, altrimenti `/cliente`; niente pagina di scelta ruolo, chiesto dal cliente), `login`, `activate`, `reset-password`, `forgot-password`, `privacy`, `eliminazione-dati` (rotte di primo livello), `cliente/*` (pubblico, `_layout` con PaperProvider + `ClienteNavbar`), `staff/*` (`_layout` con auth, header, notifiche). Logout e sessione scaduta portano a `/cliente`.
- **Navbar per area**: cliente chiara sky (`src/components/cliente/ClienteNavbar.tsx`, etichetta "Area Cliente", pulsante "Accedi" → `/login`, o "Area Staff" se già connesso), staff scura slate-900 (`app/staff/_layout.tsx`, etichetta "Area Staff"). Devono restare visivamente opposte: è così che l'utente capisce dove si trova. Colori letterali inline; ognuna gestisce `insets.top` e lo stile della status bar (`expo-status-bar`: `light` staff, `dark` cliente). Logo nelle navbar: `assets/logo-le-gole-tondo.png` (nero su trasparente, ritagliato sul cerchio: nell'originale `logo-le-gole-nero.png` il cerchio è spostato in alto). Cliente: direttamente sulla navbar, 40px. Staff: 36px su disco bianco da 40 (nero sarebbe invisibile sul fondo scuro). L'anello esterno è a meno di 1px dal bordo: mai a misura piena dentro un contenitore tondo con maschera, che lo taglia.
- `src/services/*.ts` binding 1:1 con gli endpoint (`api.ts` = axios con Bearer + refresh su 401 condiviso). `padel.ts` copre due app Django: è voluto.
- `src/context/` (Auth, notifiche staff, mappa piscina in tre context, carrello asporto scoped a `app/cliente/asporto/_layout.tsx`, gestione staff).
- `src/utils/` funzioni pure (è qui che stanno le regole testabili), `src/components/{shared,staff,cliente,auth}`, `components/ui/` = gluestack copy-paste (non è codice nostro, escluso da Sonar, modificabile).

## Convenzioni

- **Rotte**: nuovo segmento di primo livello sotto `app/` → riavviare Metro. File dentro cartelle già servite no. File piatto `x.tsx` convive con cartella `x/[id].tsx`. Usa `/cliente`, mai `/cliente/index`. `router.push(\`…${id}\` as Href)` per rotte dinamiche o appena create (tipi generati in ritardo).
- **Indietro**: sempre `goBackOr(fallbackHref)` (`src/utils/navigation.ts`), `BackButton` con `fallbackHref` obbligatorio: su caricamento a freddo `router.back()` non fa nulla.
- **Fogli da `md:` in su**: un Actionsheet a tutta larghezza su tablet/desktop è brutto. Menu a tre puntini → `MenuAzioni`, form → `FoglioAdattivo`, schede di consultazione → `PannelloLaterale` (vedi componenti-condivisi.md).
- **Dialoghi**: `mostraErrore`/`chiediConferma` (`src/utils/dialog.ts`) — `Alert.alert` è no-op sul web.
- **Errori API**: `extractErrorMessage` da `src/utils/errors.ts` (unica copia).
- **Funzioni async non attese**: prefisso `void` (regola Sonar S9383).
- **Niente ternari annidati né template annidati** (Sonar S3358/S4624): estrai funzioni pure per le classi o calcola una variabile `let contenuto: React.ReactNode` con if/else prima del `return`.
- Complessità cognitiva > 15: estrai sotto-componenti con props `Readonly<…>`.
- Duplicazione: Sonar soglia 3%. Con 3+ chiamanti estrai in `src/utils` o `src/components/shared`. Con 2 la copia diretta è accettata se motivata.
- Breakpoint: `md:` (≥768) tablet, `lg:` (≥1024) per due colonne affiancate (mappa, prenotazione, carrello) — non `md:`, a 768-834 la colonna mappa diventa inservibile. Contenitori: staff `max-w-6xl`, cliente `max-w-5xl`, **nel `contentContainerClassName` di ogni ScrollView verticale** (`mx-auto w-full max-w-6xl …` / `max-w-5xl …`), mai attorno a `<Slot />` nei layout: lo scroll resta a tutta larghezza e su schermi grandi la barra sta sul bordo della finestra, non a metà pagina. Una nuova pagina deve aggiungerlo da sé.
- Griglie: celle `w-full p-2 md:w-1/2` dentro un contenitore `-m-2 flex-row flex-wrap` (mai `gap` + frazioni, mai `md:flex-1` su tutte le card); `h-full` sulle card per allineare le CTA.
- Target tocco ≥ 44px (`min-h-11`, `h-11 w-11`). `Button` gluestack ha solo `default|sm|lg|icon` (niente `md`).
- Validazione form con Zod (`src/schemas`, `formatZodErrors`). Validazione client = cortesia, il backend resta l'autorità.
- Persistenza locale: `src/utils/storage.ts` (SecureStore/localStorage). Lo storico "Le mie prenotazioni" sta **solo in memoria** (`storicoSessione.ts`), mai in localStorage.
- Niente `tailwind.config.js`: con NativeWind v5 / Tailwind v4 il tema sta in `global.css` (il vecchio file v4 richiedeva `nativewind/preset`, che non esiste più, ed è stato rimosso).
- Tema solo light, sfondo crema `#eae0c8` (`--background`). Palette: sky = azione/navigazione, emerald = creazione/conferma, rose = chiuso/pieno/annullato, amber = avviso.

## Prima di dichiarare finito

`npx tsc --noEmit`, `npx jest`, e se cambi dipendenze/layout radice/import condivisi: `npx expo export -p web --clear && node scripts/verify-web-build.js` (dettagli nella skill `le-gole-test-verifica`). Le pagine `app/**` e `src/components/**` non hanno test unitari: va detto esplicitamente quando una modifica non è stata vista a schermo.
