import os
import sys

# Añadir el directorio raíz del proyecto al path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import os
import sys

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "talenttrack_api.settings")

import django  # noqa: E402

django.setup()

from django.db import connection  # noqa: E402
from django.conf import settings  # noqa: E402
import os as _os


def main() -> None:
    print("USE_POSTGRES env:", _os.environ.get("USE_POSTGRES"))
    print("BASE_DIR from settings:", settings.BASE_DIR)
    print("settings.USE_POSTGRES:", getattr(settings, "USE_POSTGRES", None))
    print("ENV_VARS.USE_POSTGRES:", getattr(settings, "ENV_VARS", {}).get("USE_POSTGRES"))
    print("ENGINE:", connection.settings_dict.get("ENGINE"))
    print("NAME:", connection.settings_dict.get("NAME"))
    print("VENDOR:", connection.vendor)


if __name__ == "__main__":
    main()
