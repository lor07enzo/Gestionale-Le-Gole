import pytest
from django.urls import reverse

from prenotazioni.views import PrenotazionePiscinaViewSet
from struttura.test.factories import PostazioneFactory

from .factories import OccupazionePostazioneFactory, PrenotazionePiscinaFactory

pytestmark = pytest.mark.django_db


def assegna(prenotazione, postazione):
    return OccupazionePostazioneFactory(postazione=postazione, data=prenotazione.data, prenotazione=prenotazione)


@pytest.fixture
def prenotazione(inventario):
    return PrenotazionePiscinaFactory(inventario=inventario, ombrellone=1, gazebo=1)


class TestPostazioniAssegnate:
    def test_ordinate_per_numero(self, inventario, prenotazione):
        gazebo = PostazioneFactory(inventario=inventario, tipo="GAZEBO", numero=7)
        ombrellone = PostazioneFactory(inventario=inventario, numero=3)
        assegna(prenotazione, gazebo)
        assegna(prenotazione, ombrellone)

        assert prenotazione.postazioni_assegnate() == [ombrellone, gazebo]

    def test_ignora_le_postazioni_di_altre_prenotazioni(self, inventario, prenotazione):
        altra = PrenotazionePiscinaFactory(inventario=inventario)
        assegna(altra, PostazioneFactory(inventario=inventario))

        assert prenotazione.postazioni_assegnate() == []


class TestBigliettoPiscina:
    def html(self, prenotazione):
        return PrenotazionePiscinaViewSet._html_biglietto(prenotazione)

    def test_mostra_tipo_e_numero_delle_postazioni(self, inventario, prenotazione):
        assegna(prenotazione, PostazioneFactory(inventario=inventario, numero=12))
        assegna(prenotazione, PostazioneFactory(inventario=inventario, tipo="GAZEBO", numero=14))

        html = self.html(prenotazione)

        assert "Le tue postazioni" in html
        assert "Ombrellone n. 12 · Gazebo n. 14" in html

    def test_una_sola_postazione_al_singolare(self, inventario, prenotazione):
        assegna(prenotazione, PostazioneFactory(inventario=inventario, numero=5))

        assert "La tua postazione" in self.html(prenotazione)

    def test_postazione_prenotata_ma_non_ancora_assegnata(self, prenotazione):
        html = self.html(prenotazione)

        assert "Te la assegnerà lo staff all'arrivo." in html
        assert " n. " not in html

    def test_solo_ingresso_nessun_riquadro_postazioni(self, inventario):
        solo_ingresso = PrenotazionePiscinaFactory(inventario=inventario)

        html = self.html(solo_ingresso)

        assert 'class="postazioni"' not in html

    def test_l_anteprima_si_aggiorna_quando_lo_staff_assegna_la_postazione(self, api_client, inventario, prenotazione):
        url = reverse("prenotazione-piscina-anteprima-biglietto", args=[prenotazione.pk])
        prima = api_client.get(url)["ETag"]

        assegna(prenotazione, PostazioneFactory(inventario=inventario))

        assert api_client.get(url)["ETag"] != prima


class TestDettaglioPubblico:
    def url(self, prenotazione):
        return reverse("prenotazione-piscina-dettaglio-pubblico", args=[prenotazione.pk])

    def test_espone_solo_id_tipo_e_numero(self, api_client, inventario, prenotazione):
        ombrellone = PostazioneFactory(inventario=inventario, numero=12)
        assegna(prenotazione, ombrellone)

        response = api_client.get(self.url(prenotazione))

        assert response.status_code == 200
        assert response.data["postazioni"] == [{"id": str(ombrellone.id), "tipo": "OMBRELLONE", "numero": 12}]

    def test_annullata_nessuna_postazione(self, api_client, inventario, prenotazione):
        assegna(prenotazione, PostazioneFactory(inventario=inventario))
        prenotazione.occupazione_postazione.all().delete()

        assert api_client.get(self.url(prenotazione)).data["postazioni"] == []
