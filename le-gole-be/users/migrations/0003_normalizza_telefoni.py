from django.db import migrations

from users.telefono import normalizza_telefoni_salvati


def normalizza(apps, schema_editor):
    """
    Porta i numeri già salvati al formato unico "+<cifre>" (users/telefono.py), così "Le mie
    prenotazioni" ritrova anche le prenotazioni fatte scrivendo il numero con spazi o senza "+39".
    Nessun cliente viene unito o cancellato; i numeri non riconoscibili restano com'erano.
    Anteprima senza modifiche: `python manage.py anteprima_telefoni`.
    """
    normalizza_telefoni_salvati(apps.get_model('users', 'Cliente'), applica=True)


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0002_dispositivostaff'),
    ]

    # Indietro non serve fare nulla: il formato vecchio non era un formato, era l'assenza di uno.
    operations = [
        migrations.RunPython(normalizza, migrations.RunPython.noop),
    ]
