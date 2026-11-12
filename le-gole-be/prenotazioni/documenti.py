"""
Generazione dei documenti della prenotazione (PDF e anteprima PNG).

WeasyPrint è la parte costosa (CPU, memoria): qui sta l'unico punto che lo chiama, con tre difese
pensate per il picco estivo:

- **cache** per contenuto: la chiave è l'hash dell'HTML già reso dal template, quindi basta che
  cambi una voce dell'ordine, un noleggio o lo stato perché il documento si rigeneri, senza dover
  sapere quali modelli lo influenzano. Il PDF generato per l'anteprima serve anche al download.
- **un solo rendering alla volta per processo**: le altre richieste aspettano il loro turno invece
  di accumularsi sulla CPU e rallentare l'intera API. Se l'attesa supera `ATTESA_MASSIMA_SECONDI`
  rispondiamo 503 (il frontend ripiega sul pulsante del PDF).
- **cache LocMem dedicata** ('documenti' in settings): per-processo, quindi ogni worker gunicorn
  rende al massimo una volta ciascun documento. Il database remoto non fa da cache: un round-trip
  per un blob costerebbe più del risparmio.
"""
import hashlib
import io
import threading

import pypdfium2 as pdfium
import weasyprint
from django.core.cache import caches
from django.http import HttpResponse, HttpResponseNotModified
from PIL import Image, ImageChops
from rest_framework.response import Response

SCALA_ANTEPRIMA = 2  # 2 px per punto PDF: nitida anche sugli schermi retina dei telefoni
MARGINE_ANTEPRIMA = 24  # px di bianco attorno al biglietto ritagliato
ATTESA_MASSIMA_SECONDI = 15
SCADENZA_CACHE_SECONDI = 60 * 60

_turno = threading.BoundedSemaphore(1)


class RenderOccupato(Exception):
    """Troppe richieste in coda: il rendering non è partito entro `ATTESA_MASSIMA_SECONDI`."""


def _cache():
    return caches['documenti']


def _hash(html_string):
    return hashlib.sha256(html_string.encode('utf-8')).hexdigest()


def _da_cache_o_genera(chiave, genera):
    trovato = _cache().get(chiave)
    if trovato is not None:
        return trovato

    if not _turno.acquire(timeout=ATTESA_MASSIMA_SECONDI):
        raise RenderOccupato
    try:
        # Mentre aspettavamo il turno un'altra richiesta può aver già prodotto lo stesso documento.
        trovato = _cache().get(chiave)
        if trovato is None:
            trovato = genera()
            _cache().set(chiave, trovato, SCADENZA_CACHE_SECONDI)
        return trovato
    finally:
        _turno.release()


def _pdf_con_turno_preso(html_string):
    """
    Il PDF, dalla cache o generandolo. **Non** prende il turno: va chiamata solo da chi lo tiene
    già. Il semaforo non è rientrante, quindi `genera_png` (che il turno lo ha preso) non può
    passare da `genera_pdf` senza bloccarsi da solo fino al timeout.
    """
    chiave = f'pdf:{_hash(html_string)}'
    pdf = _cache().get(chiave)
    if pdf is None:
        pdf = weasyprint.HTML(string=html_string).write_pdf()
        _cache().set(chiave, pdf, SCADENZA_CACHE_SECONDI)
    return pdf


def genera_pdf(html_string):
    return _da_cache_o_genera(
        f'pdf:{_hash(html_string)}',
        lambda: _pdf_con_turno_preso(html_string),
    )


def _ritaglia(pagina):
    """Toglie il bianco attorno al contenuto, lasciando un margine uniforme."""
    contenuto = ImageChops.difference(pagina, Image.new('RGB', pagina.size, (255, 255, 255))).getbbox()
    if contenuto is None:
        return pagina
    sinistra, alto, destra, basso = contenuto
    return pagina.crop((
        max(sinistra - MARGINE_ANTEPRIMA, 0),
        max(alto - MARGINE_ANTEPRIMA, 0),
        min(destra + MARGINE_ANTEPRIMA, pagina.width),
        min(basso + MARGINE_ANTEPRIMA, pagina.height),
    ))


def _pdf_a_png(pdf):
    # Solo la prima pagina: i tre documenti stanno sempre in una pagina sola.
    documento = pdfium.PdfDocument(pdf)
    try:
        immagine = _ritaglia(documento[0].render(scale=SCALA_ANTEPRIMA).to_pil().convert('RGB'))
    finally:
        documento.close()

    buffer = io.BytesIO()
    immagine.save(buffer, format='PNG', optimize=True)
    return buffer.getvalue()


def genera_png(html_string):
    return _da_cache_o_genera(
        f'png:{_hash(html_string)}',
        lambda: _pdf_a_png(_pdf_con_turno_preso(html_string)),
    )


def risposta_pdf(html_string, nome_file):
    try:
        pdf = genera_pdf(html_string)
    except RenderOccupato:
        return _risposta_occupato()
    risposta = HttpResponse(pdf, content_type='application/pdf')
    risposta['Content-Disposition'] = f'attachment; filename="{nome_file}"'
    return risposta


def risposta_png(request, html_string):
    """
    Anteprima PNG del documento, con ETag sul contenuto: se il client ce l'ha già e il documento
    non è cambiato rispondiamo 304 senza rigenerare nulla (il template costa pochi millisecondi,
    WeasyPrint centinaia).
    """
    etag = f'"{_hash(html_string)}"'
    if etag in _etag_ricevuti(request):
        risposta = HttpResponseNotModified()
        risposta['ETag'] = etag
        return risposta

    try:
        png = genera_png(html_string)
    except RenderOccupato:
        return _risposta_occupato()

    risposta = HttpResponse(png, content_type='image/png')
    risposta['ETag'] = etag
    # `no-cache` = si può tenere in cache ma va riconvalidato con l'ETag: se lo staff modifica
    # l'ordine, il cliente non vede un'anteprima vecchia.
    risposta['Cache-Control'] = 'private, no-cache'
    return risposta


def _etag_ricevuti(request):
    """
    Gli ETag di `If-None-Match`, senza il prefisso debole `W/`: un proxy (es. Cloudflare) può
    indebolirli o il client mandarne più d'uno separati da virgola. Il confronto debole basta,
    il contenuto è comunque identificato dall'hash.
    """
    intestazione = request.headers.get('If-None-Match', '')
    return {voce.strip().removeprefix('W/') for voce in intestazione.split(',') if voce.strip()}


def _risposta_occupato():
    risposta = Response(
        {'detail': 'Il documento è in preparazione, riprova tra qualche secondo.'}, status=503
    )
    risposta['Retry-After'] = '5'
    return risposta
