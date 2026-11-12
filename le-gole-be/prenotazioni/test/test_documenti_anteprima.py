import io
from unittest import mock

import pytest
import weasyprint
from django.urls import reverse
from PIL import Image

from prenotazioni import documenti

from .factories import NoleggioRacchettaFactory, PrenotazionePadelFactory, PrenotazionePiscinaFactory

pytestmark = pytest.mark.django_db

PNG_FIRMA = b"\x89PNG\r\n\x1a\n"


def url_piscina(prenotazione):
    return reverse("prenotazione-piscina-anteprima-biglietto", args=[prenotazione.pk])


def immagine(response):
    return Image.open(io.BytesIO(response.content))


@pytest.fixture
def spia_weasyprint():
    """Conta quante volte si genera davvero un PDF (la parte costosa)."""
    with mock.patch("prenotazioni.documenti.weasyprint.HTML", wraps=weasyprint.HTML) as spia:
        yield spia


class TestAnteprimaPiscina:
    def test_pubblica_restituisce_un_png_ritagliato_sul_biglietto(self, api_client, inventario):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario, stato="CONFIRMED")

        response = api_client.get(url_piscina(prenotazione))

        assert response.status_code == 200
        assert response["Content-Type"] == "image/png"
        assert response.content.startswith(PNG_FIRMA)
        larghezza, altezza = immagine(response).size
        # Ritagliata sul contenuto: non l'intera pagina A4 (1190x1684 a scala 2).
        assert 300 < larghezza < 1190
        assert 200 < altezza < 1684

    def test_bloccata_per_una_prenotazione_cancellata(self, api_client, inventario):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario, stato="CANCELLED")
        assert api_client.get(url_piscina(prenotazione)).status_code == 400

    def test_prenotazione_inesistente(self, api_client):
        url = reverse("prenotazione-piscina-anteprima-biglietto", args=["00000000-0000-0000-0000-000000000000"])
        assert api_client.get(url).status_code == 404

    def test_etag_e_cache_control_riconvalidabile(self, api_client, inventario):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)

        response = api_client.get(url_piscina(prenotazione))

        assert response["ETag"].startswith('"')
        assert response["Cache-Control"] == "private, no-cache"

    def test_if_none_match_risponde_304_senza_rigenerare(self, api_client, inventario, spia_weasyprint):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)
        etag = api_client.get(url_piscina(prenotazione))["ETag"]
        spia_weasyprint.reset_mock()

        response = api_client.get(url_piscina(prenotazione), HTTP_IF_NONE_MATCH=etag)

        assert response.status_code == 304
        assert response.content == b""
        spia_weasyprint.assert_not_called()

    def test_if_none_match_debole_o_multiplo_risponde_304(self, api_client, inventario):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)
        etag = api_client.get(url_piscina(prenotazione))["ETag"]

        debole = api_client.get(url_piscina(prenotazione), HTTP_IF_NONE_MATCH=f"W/{etag}")
        multiplo = api_client.get(url_piscina(prenotazione), HTTP_IF_NONE_MATCH=f'"altro", {etag}')

        assert debole.status_code == 304
        assert multiplo.status_code == 304

    def test_l_etag_cambia_se_cambia_il_documento(self, api_client, inventario):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario, stato="PENDING", ingressi=2)
        prima = api_client.get(url_piscina(prenotazione))["ETag"]

        prenotazione.ingressi = 3
        prenotazione.save()
        dopo = api_client.get(url_piscina(prenotazione), HTTP_IF_NONE_MATCH=prima)

        # L'ETag vecchio non vale più: niente 304, il client riceve l'anteprima aggiornata.
        assert dopo.status_code == 200
        assert dopo["ETag"] != prima


class TestCacheDocumenti:
    def test_due_anteprime_dello_stesso_documento_generano_un_solo_pdf(
        self, api_client, inventario, spia_weasyprint
    ):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)

        api_client.get(url_piscina(prenotazione))
        api_client.get(url_piscina(prenotazione))

        assert spia_weasyprint.call_count == 1

    def test_il_download_riusa_il_pdf_generato_per_l_anteprima(self, api_client, inventario, spia_weasyprint):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)

        api_client.get(url_piscina(prenotazione))
        pdf = api_client.get(reverse("prenotazione-piscina-scarica-biglietto", args=[prenotazione.pk]))

        assert pdf.status_code == 200
        assert pdf.content.startswith(b"%PDF")
        assert spia_weasyprint.call_count == 1

    def test_un_documento_modificato_si_rigenera(self, api_client, inventario, spia_weasyprint):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario, ingressi=2)
        api_client.get(url_piscina(prenotazione))

        prenotazione.ingressi = 4
        prenotazione.save()
        api_client.get(url_piscina(prenotazione))

        assert spia_weasyprint.call_count == 2


class TestRenderOccupato:
    @pytest.fixture
    def turno_occupato(self, monkeypatch):
        """Simula un altro rendering in corso e un'attesa massima nulla."""
        monkeypatch.setattr(documenti, "ATTESA_MASSIMA_SECONDI", 0)
        assert documenti._turno.acquire(timeout=0)
        yield
        documenti._turno.release()

    def test_anteprima_risponde_503_con_retry_after(self, api_client, inventario, turno_occupato):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)

        response = api_client.get(url_piscina(prenotazione))

        assert response.status_code == 503
        assert response["Retry-After"] == "5"

    def test_anche_il_pdf_risponde_503(self, api_client, inventario, turno_occupato):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)

        response = api_client.get(reverse("prenotazione-piscina-scarica-biglietto", args=[prenotazione.pk]))

        assert response.status_code == 503

    def test_un_documento_gia_in_cache_non_aspetta_il_turno(self, api_client, inventario, monkeypatch):
        prenotazione = PrenotazionePiscinaFactory(inventario=inventario)
        assert api_client.get(url_piscina(prenotazione)).status_code == 200

        monkeypatch.setattr(documenti, "ATTESA_MASSIMA_SECONDI", 0)
        assert documenti._turno.acquire(timeout=0)
        try:
            assert api_client.get(url_piscina(prenotazione)).status_code == 200
        finally:
            documenti._turno.release()


class TestAnteprimaPadel:
    def test_pubblica_restituisce_un_png(self, api_client, configurazione_padel):
        prenotazione = PrenotazionePadelFactory(stato="CONFIRMED", palline_noleggiate=True, note="Campo coperto")
        NoleggioRacchettaFactory(prenotazione=prenotazione, quantita=2)

        response = api_client.get(reverse("prenotazione-padel-anteprima-biglietto", args=[prenotazione.id]))

        assert response.status_code == 200
        assert response["Content-Type"] == "image/png"
        assert response.content.startswith(PNG_FIRMA)

    def test_bloccata_per_una_partita_cancellata(self, api_client, configurazione_padel):
        prenotazione = PrenotazionePadelFactory(stato="CANCELLED")

        response = api_client.get(reverse("prenotazione-padel-anteprima-biglietto", args=[prenotazione.id]))

        assert response.status_code == 400


class TestPdfAPng:
    def test_mostra_solo_la_prima_pagina(self):
        una_pagina = "<html><body><p>Prima</p></body></html>"
        due_pagine = (
            "<html><body><p>Prima</p>"
            '<div style="page-break-after: always"></div><p>Seconda</p></body></html>'
        )

        prima = Image.open(io.BytesIO(documenti.genera_png(una_pagina)))
        con_seconda = Image.open(io.BytesIO(documenti.genera_png(due_pagine)))

        assert con_seconda.size == prima.size

    def test_una_pagina_vuota_non_va_in_errore(self):
        png = documenti.genera_png("<html><body></body></html>")
        assert png.startswith(PNG_FIRMA)
