from io import StringIO

import pytest
from django.core.management import call_command
from django.urls import reverse

from users.models import Cliente
from users.telefono import (
    normalizza_telefoni_salvati,
    normalizza_telefono,
    pulisci_ricerca_telefono,
    sembra_un_telefono,
)

from .factories import ClienteFactory


class TestNormalizzaTelefono:
    @pytest.mark.parametrize('valore', [
        '3334528903',
        '333 452 8903',
        '333-452-8903',
        '333.452.8903',
        '+39 333 452 8903',
        '+393334528903',
        '0039 333 4528903',
        ' (+39) 333/4528903 ',
    ])
    def test_tutte_le_scritture_di_un_cellulare_italiano_coincidono(self, valore):
        assert normalizza_telefono(valore) == '+393334528903'

    def test_fisso_italiano(self):
        assert normalizza_telefono('0746 123456') == '+390746123456'

    def test_un_39_iniziale_senza_piu_non_e_un_prefisso(self):
        # Esistono cellulari che iniziano per 393: il numero va tenuto intero.
        assert normalizza_telefono('3934528903') == '+393934528903'

    @pytest.mark.parametrize('valore,atteso', [
        ('+44 7911 123456', '+447911123456'),
        ('0049 151 23456789', '+4915123456789'),
    ])
    def test_numeri_stranieri_restano_internazionali(self, valore, atteso):
        assert normalizza_telefono(valore) == atteso

    @pytest.mark.parametrize('valore', ['', '   ', None, 'abc', '12', '+39abc', '++39333'])
    def test_valori_non_riconoscibili(self, valore):
        assert normalizza_telefono(valore) is None


class TestRicercaStaff:
    @pytest.mark.parametrize('testo,atteso', [('333 452', True), ('+39 333', True), ('Mario', False), ('', False)])
    def test_sembra_un_telefono(self, testo, atteso):
        assert sembra_un_telefono(testo) is atteso

    def test_pulisci_ricerca_telefono(self):
        assert pulisci_ricerca_telefono('333 452-89') == '33345289'
        assert pulisci_ricerca_telefono(None) == ''


@pytest.mark.django_db
class TestModello:
    def test_il_save_salva_il_formato_unico(self):
        assert ClienteFactory(telefono='333 452 8903').telefono == '+393334528903'

    def test_un_valore_non_riconoscibile_resta_com_e(self):
        assert ClienteFactory(telefono='n/d').telefono == 'n/d'


@pytest.mark.django_db
class TestNumeriGiaSalvati:
    def _cliente_vecchio(self, telefono):
        # `update()` scavalca save(): simula un numero salvato prima della normalizzazione.
        cliente = ClienteFactory()
        Cliente.objects.filter(pk=cliente.pk).update(telefono=telefono)
        return cliente

    def test_anteprima_non_modifica_nulla(self):
        cliente = self._cliente_vecchio('333 452 8903')

        resoconto = normalizza_telefoni_salvati(Cliente, applica=False)

        assert resoconto['da_cambiare'] == [('333 452 8903', '+393334528903')]
        cliente.refresh_from_db()
        assert cliente.telefono == '333 452 8903'

    def test_applica_uniforma_e_lascia_i_non_validi(self):
        da_uniformare = self._cliente_vecchio('3334528903')
        gia_ok = ClienteFactory(telefono='+393331112222')
        non_valido = self._cliente_vecchio('n/d')

        resoconto = normalizza_telefoni_salvati(Cliente, applica=True)

        assert resoconto['totale'] == 3
        assert resoconto['non_validi'] == ['n/d']
        for cliente, atteso in [(da_uniformare, '+393334528903'), (gia_ok, '+393331112222'), (non_valido, 'n/d')]:
            cliente.refresh_from_db()
            assert cliente.telefono == atteso

    def test_due_clienti_con_lo_stesso_numero_restano_due(self):
        self._cliente_vecchio('3334528903')
        self._cliente_vecchio('+39 333 452 8903')

        normalizza_telefoni_salvati(Cliente, applica=True)

        assert Cliente.objects.filter(telefono='+393334528903').count() == 2

    def test_comando_anteprima(self):
        self._cliente_vecchio('333 452 8903')
        self._cliente_vecchio('n/d')
        uscita = StringIO()

        call_command('anteprima_telefoni', stdout=uscita)

        testo = uscita.getvalue()
        assert 'Numeri da uniformare: 1' in testo
        assert "'333 452 8903' -> +393334528903" in testo
        assert 'Numeri non riconoscibili (restano invariati): 1' in testo
        assert 'Nessuna modifica eseguita.' in testo
        assert Cliente.objects.filter(telefono='333 452 8903').exists()


@pytest.mark.django_db
class TestApiCliente:
    def test_lo_stesso_numero_scritto_diversamente_e_lo_stesso_cliente(self, api_client):
        url = reverse('clienti-list')
        primo = api_client.post(url, {'nome': 'Mario', 'telefono': '333 452 8903'}, format='json')
        secondo = api_client.post(url, {'nome': 'Mario Rossi', 'telefono': '+393334528903'}, format='json')

        assert primo.status_code == 201
        assert secondo.status_code == 200
        assert secondo.data['id'] == primo.data['id']
        assert secondo.data['telefono'] == '+393334528903'
        assert Cliente.objects.count() == 1

    def test_numero_non_valido_rifiutato(self, api_client):
        response = api_client.post(reverse('clienti-list'), {'nome': 'Mario', 'telefono': 'abc'}, format='json')

        assert response.status_code == 400
        assert response.data['telefono'] == ['Numero di telefono non valido.']

    def test_ricerca_staff_con_spazi_trova_il_numero(self, staff_client):
        ClienteFactory(nome='Mario', telefono='3334528903')

        response = staff_client.get(reverse('clienti-list'), {'search': '333 452'})

        assert [c['nome'] for c in response.data] == ['Mario']

    def test_ricerca_staff_per_nome_invariata(self, staff_client):
        ClienteFactory(nome='Mario', telefono='3334528903')

        response = staff_client.get(reverse('clienti-list'), {'search': 'mar'})

        assert [c['nome'] for c in response.data] == ['Mario']
