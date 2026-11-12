from django.core.management.base import BaseCommand

from users.models import Cliente
from users.telefono import normalizza_telefoni_salvati


class Command(BaseCommand):
    """
    Sola lettura: mostra quali numeri la migrazione users/0003 porterebbe al formato unico,
    senza modificare nulla. Da lanciare contro il database di produzione prima del deploy
    (dopo il backup), per sapere in anticipo cosa cambierà.
    """

    help = 'Anteprima (senza modifiche) della normalizzazione dei numeri di telefono dei clienti.'

    def handle(self, *args, **options):
        resoconto = normalizza_telefoni_salvati(Cliente, applica=False)
        da_cambiare = resoconto['da_cambiare']
        non_validi = resoconto['non_validi']

        self.stdout.write(f"Clienti: {resoconto['totale']}")
        self.stdout.write(f'Numeri da uniformare: {len(da_cambiare)}')
        for vecchio, nuovo in da_cambiare:
            self.stdout.write(f'  {vecchio!r} -> {nuovo}')
        self.stdout.write(f'Numeri non riconoscibili (restano invariati): {len(non_validi)}')
        for numero in non_validi:
            self.stdout.write(f'  {numero!r}')
        self.stdout.write('Nessuna modifica eseguita.')
