"""
Formato unico del numero di telefono del cliente.

Il telefono è la chiave d'identità del cliente (upsert in ClienteViewSet.create) e l'unico dato
richiesto per "Le mie prenotazioni" (storico_telefono, confronto esatto). Senza un formato unico
"+39 333 452 8903", "3334528903" e "333 452 8903" erano tre clienti diversi: lo storico fatto con
un formato non si ritrovava cercando con un altro. Tutto ciò che salva o cerca un telefono passa
da `normalizza_telefono`; i numeri già salvati li ha uniformati la migrazione users/0003.

Formato salvato: "+" seguito da sole cifre (E.164), es. "+393334528903".
"""
import re

PREFISSO_ITALIA = '+39'

# Separatori che le persone scrivono davvero: spazi, trattini, punti, barre, parentesi.
_SEPARATORI = re.compile(r'[\s\-./()]')
_E164 = re.compile(r'^\+\d{6,15}$')

MESSAGGIO_NON_VALIDO = 'Numero di telefono non valido.'


def normalizza_telefono(valore):
    """
    Il numero in formato "+<cifre>", oppure None se non è un numero di telefono.

    - "0039…" diventa "+39…"; un numero che inizia con "+" o "00" resta internazionale (turisti
      stranieri).
    - Un numero senza prefisso è italiano: si aggiunge "+39".
    - Un "39" iniziale senza "+" **non** si tratta come prefisso: esistono cellulari italiani che
      iniziano per 393 ("3934528903" è un numero valido, non "+39 34528903").
    """
    numero = _SEPARATORI.sub('', valore or '')
    if numero.startswith('00'):
        numero = '+' + numero[2:]
    elif not numero.startswith('+'):
        numero = PREFISSO_ITALIA + numero
    return numero if _E164.match(numero) else None


def normalizza_telefoni_salvati(modello_cliente, applica):
    """
    Porta al formato unico i numeri già salvati. Con `applica=False` non scrive nulla e restituisce
    solo il resoconto (comando `anteprima_telefoni`); con `applica=True` lo usa la migrazione
    users/0003. Riceve il modello come parametro perché la migrazione deve passare quello storico.

    Nessun cliente viene unito o cancellato: se due clienti finiscono con lo stesso numero restano
    due righe, e lo storico li trova entrambi (filtra per telefono, non per cliente). I numeri non
    riconoscibili restano com'erano.
    """
    clienti = list(modello_cliente.objects.only('id', 'telefono'))
    da_cambiare = []  # (vecchio, nuovo), registrato prima di toccare il record
    non_validi = []
    modificati = []
    for cliente in clienti:
        normalizzato = normalizza_telefono(cliente.telefono)
        if normalizzato is None:
            non_validi.append(cliente.telefono)
        elif normalizzato != cliente.telefono:
            da_cambiare.append((cliente.telefono, normalizzato))
            cliente.telefono = normalizzato
            modificati.append(cliente)

    if applica and modificati:
        modello_cliente.objects.bulk_update(modificati, ['telefono'], batch_size=500)

    return {'totale': len(clienti), 'da_cambiare': da_cambiare, 'non_validi': non_validi}


def sembra_un_telefono(testo):
    """Vero se una ricerca libera (nome o telefono) è composta solo da cifre e separatori."""
    pulito = _SEPARATORI.sub('', testo or '')
    return bool(re.fullmatch(r'\+?\d+', pulito))


def pulisci_ricerca_telefono(testo):
    """Toglie i separatori da una ricerca parziale: "333 452" deve trovare "+39333452…"."""
    return _SEPARATORI.sub('', testo or '')
