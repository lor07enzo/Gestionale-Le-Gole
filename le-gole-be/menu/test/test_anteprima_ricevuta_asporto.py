import io
from decimal import Decimal

import pytest
from django.urls import reverse
from PIL import Image

from prenotazioni.test.factories import PrenotazioneAsportoFactory

from .factories import ProdottoFactory, VoceOrdineFactory

pytestmark = pytest.mark.django_db


def url(prenotazione):
    return reverse("prenotazione-asporto-anteprima-ricevuta", args=[prenotazione.pk])


class TestAnteprimaRicevutaAsporto:
    # Nella cartella di `menu` per la stessa ragione di test_views_ricevuta_asporto.py: serve la
    # factory delle voci d'ordine, e la dipendenza ammessa è menu → prenotazioni, non il contrario.
    def test_pubblica_restituisce_un_png_con_le_righe_dell_ordine(self, api_client):
        prenotazione = PrenotazioneAsportoFactory(stato="CONFIRMED")
        VoceOrdineFactory(
            prenotazione=prenotazione,
            prodotto=ProdottoFactory(nome="Margherita", prezzo=Decimal("6.00")),
            quantita=2,
            prezzo_unitario=Decimal("6.00"),
        )

        response = api_client.get(url(prenotazione))

        assert response.status_code == 200
        assert response["Content-Type"] == "image/png"
        assert Image.open(io.BytesIO(response.content)).size[0] > 300

    def test_aggiungere_una_voce_cambia_l_anteprima(self, api_client):
        # L'ordine non cambia (nessun `updated_at` toccato), cambiano solo le righe: la chiave di
        # cache è sul contenuto, quindi l'anteprima deve comunque aggiornarsi.
        prenotazione = PrenotazioneAsportoFactory(stato="CONFIRMED")
        VoceOrdineFactory(prenotazione=prenotazione, quantita=1, prezzo_unitario=Decimal("2.50"))
        prima = api_client.get(url(prenotazione))["ETag"]

        VoceOrdineFactory(prenotazione=prenotazione, quantita=1, prezzo_unitario=Decimal("4.00"))
        dopo = api_client.get(url(prenotazione))

        assert dopo.status_code == 200
        assert dopo["ETag"] != prima

    def test_bloccata_per_un_ordine_cancellato(self, api_client):
        prenotazione = PrenotazioneAsportoFactory(stato="CANCELLED")
        assert api_client.get(url(prenotazione)).status_code == 400
