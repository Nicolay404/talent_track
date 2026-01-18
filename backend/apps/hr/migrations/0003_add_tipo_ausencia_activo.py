from django.db import migrations


def add_activo_column(apps, schema_editor):
    TipoAusencia = apps.get_model("hr", "TipoAusencia")
    table_name = TipoAusencia._meta.db_table

    with schema_editor.connection.cursor() as cursor:
        existing_columns = {
            column.name
            for column in schema_editor.connection.introspection.get_table_description(
                cursor, table_name
            )
        }

    if "activo" in existing_columns:
        return

    field = TipoAusencia._meta.get_field("activo")
    schema_editor.add_field(TipoAusencia, field)


class Migration(migrations.Migration):

    dependencies = [
        ("hr", "0002_initial"),
    ]

    operations = [
        migrations.RunPython(add_activo_column, migrations.RunPython.noop),
    ]
