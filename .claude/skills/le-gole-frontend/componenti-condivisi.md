# Componenti e utility da riusare

Prima di scrivere un nuovo blocco UI controlla qui: molti esistono già in forma parametrizzata.

## `src/components/shared/`
- `CalendarPicker` — calendario mensile/settimanale; `minDate`, `maxDate`, `countsByDate` (abilita il toggle Mese/Settimana, solo staff), `fullDates` (giorni pieni/chiusi non selezionabili, rosa).
- `DateNavigatorConCalendario` — pillola ◀ data ▶ + calendario in Actionsheet + "Torna a oggi"; wrapper: `DateNavigatorPadel`, `DateNavigatorAsporto` (maxDate oggi). `DateNavigator` della mappa piscina è legato al context.
- `CalendarioSheet`.
- `GiorniChiusuraCalendarCard` — riepilogo + calendario a tocco (toggle immediato) con `load/create/remove`.
- `StatoServizioCard` — toggle attivo/disattivo a salvataggio immediato (wrapper asporto/padel).
- `PickerOrarioAsporto` — fasce orarie → slot da 15'; tono `sky|emerald`, `statoSlot` decide passato/esaurito. Usato da checkout, riordino, nuovo ordine staff, modifica ordine.
- `SlotPickerPadel`, `RacchetteNoleggioPicker`, `StepperQuantita`, `DisponibilitaCards`, `ZoomPanCanvas`, `AggiornamentoObbligatorio`.
- `PannelloLaterale` — scheda che entra da destra (`Modal` trasparente + `Animated`, web/Android/iOS, safe area inclusa); chiude con tocco fuori, tasto indietro ed Esc. Alternativa all'Actionsheet da `md:` (≥768): la usa `NotificationsBell`, che sceglie con `useWindowDimensions` e passa lo stesso contenuto ai due contenitori. Nella scheda serve un pulsante di chiusura (non c'è il trascinamento del foglio).

## Staff (`src/components/staff/`)
- `StaffPageHeader` (freccia indietro + titolo, `fallbackHref` obbligatorio), `ServizioStaffCard` (tessera dashboard; senza `href` = "In arrivo"), `SezioneLinkCard` (teaser verso pagina figlia, tono emerald per creazione), `ClienteInfoCard` (anagrafica + "Chiama"), `CatalogListEditor` (lista crea/elimina con `iconOptions` opzionali), `NotificationsBell`.
- `asporto/OrdineAsportoUI.tsx`: `OrdineRow`, `EditOrdineSheet`, `AggiungiProdottoSheet`, `calcolaTotale`.
- `piscina-mappa/`: `PostazioneMarker` (condiviso con la mappa cliente), sheets, `ZoomControls` (riceve `scale/setScale` come props).
- `padel/`: card configurazione, catalogo racchette, card/sheet partita, `NoleggiRacchetteEditor`.

## Cliente (`src/components/cliente/`)
- `ConfermaLayout` + `ConfermaPrenotazionePiscina|OrdineAsporto|PrenotazionePadel` (una conferma per servizio, condivisa tra prenotazione e riprenota).
- `TelefonoInput` (shared): campo telefono con "+39" fisso solo visivo, tastiera numerica. Usalo per ogni nuovo campo telefono; il formato lo decide il backend, non il client.
- `DateNavCliente`, `DatiClienteCard`, `BackButton`, `ClienteFooter`, `PaginaLegale`, `PiscinaMappaSelettore`, `ServiziClienteSection`, `StoricoPrenotazioniSearch`, `storico/DettaglioStoricoUI`, `storico/PostazioniRiprenotazione` (scelta "stesse postazioni / mappa" in Riprenota piscina).

## Utility (`src/utils/`)
- `piscinaMappa.ts`: date (`toISODate`, `parseISODate` — mai `new Date(iso)`), `formatOrarioInput` (maschera HH:MM con backspace sul `:`), `parseHHMMToMinutes`, validazioni orario/ridotto/intero, `nextAvailableNumeri`, `computeBulkPositions`, `groupGazeboAttaccati`, `generaSlotOrario`, `raggruppaSlotPerOra`, `STATO_PRENOTAZIONE_*`, `formatIngressiSummary` (mostra "🎟️ 0": dove non lo vuoi costruisci le icone a mano), `distribuisciSuPostazioni`, `postazioniAncoraLibere`, `formatPostazioni` ("Ombrellone n. 12 · Gazebo n. 14", stessa forma del biglietto).
- `assegnazionePostazioni.ts`: `assegnaPostazioni` crea le occupazioni dopo una prenotazione cliente (nuova o Riprenota), best-effort, restituisce quante falliscono.
- `asporto.ts` (turni, finestra attiva, residuo per orario), `ordiniAsporto.ts` (raggruppamento "Adesso" ±30'), `padel.ts`, `prezzi.ts`, `calendar.ts`, `dialog.ts`, `errors.ts`, `navigation.ts`, `biglietto.ts`, `push.ts`, `storage.ts`, `storicoSessione.ts`, `versione.ts`.
- Hook: `useScaricaPdf`.
- Conferme cliente: `ConfermaLayout` (scheletro) + `ConfermaPrenotazionePiscina/Padel` + `ConfermaOrdineAsporto`, riusate da self-service e storico (riprenota/riordina). Passa sempre `prenotazioneId`: abilita `AnteprimaBiglietto` (`tipo`, `fallback`; il titolo con l'articolo giusto lo ricava dal tipo), che se la richiesta fallisce non mostra errori. L'immagine arriva dal backend: nessun modello dei dati da tenere allineato ai template PDF.
