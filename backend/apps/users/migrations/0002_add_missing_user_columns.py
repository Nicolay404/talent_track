from django.db import migrations


def add_missing_user_columns(apps, schema_editor):
    User = apps.get_model("users", "User")
    table_name = User._meta.db_table

    with schema_editor.connection.cursor() as cursor:
        existing_columns = {
            column.name
            for column in schema_editor.connection.introspection.get_table_description(
                cursor, table_name
            )
        }

    for field_name in ("first_name", "last_name", "direccion", "avatar"):
        if field_name in existing_columns:
            continue
        field = User._meta.get_field(field_name)
        schema_editor.add_field(User, field)


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(add_missing_user_columns, migrations.RunPython.noop),
    ]
