import requests
import logging
from django.utils import timezone
from apps.core.models_extended import Moneda, ConfiguracionSistema

logger = logging.getLogger(__name__)

class ExternalCatalogService:
    """Servicio para integración con APIs externas de catálogos."""
    
    @staticmethod
    def sync_exchange_rates():
        """Actualiza tasas de cambio usando ExchangeRate-API."""
        api_key = ConfiguracionSistema.get_value('exchangerate_api_key')
        
        # Limpiar la API Key por si el usuario pegó la URL completa
        if api_key and "exchangerate-api.com" in api_key:
            import re
            match = re.search(r'/v6/([^/]+)/', api_key)
            if match:
                api_key = match.group(1)
            else:
                # Si no coincide con el patrón esperado pero es una URL, intentamos extraer la parte que parece key
                api_key = api_key.split('/')[-3] if len(api_key.split('/')) > 4 else api_key

        # Si no hay key o es el valor por defecto (vacío), no intentar
        if not api_key or api_key.strip() == "":
            logger.warning("ExchangeRate API Key no configurada o vacía.")
            return False
            
        base_url = f"https://v6.exchangerate-api.com/v6/{api_key.strip()}/latest/USD"
        
        try:
            response = requests.get(base_url)
            response.raise_for_status()
            data = response.json()
            
            if data.get('result') == 'success':
                rates = data.get('conversion_rates', {})
                updated_count = 0
                
                # Solo actualizamos monedas que NO tengan es_manual=True
                monedas = Moneda.objects.filter(es_manual=False)
                for moneda in monedas:
                    if moneda.codigo_iso in rates:
                        moneda.tasa_cambio = rates[moneda.codigo_iso]
                        moneda.save()
                        updated_count += 1
                
                logger.info(f"Sincronización de monedas completada. {updated_count} actualizadas.")
                return True
        except Exception as e:
            logger.error(f"Error sincronizando tasas de cambio: {str(e)}")
            
        return False

    @staticmethod
    def import_national_holidays(year, country_code):
        """Importa feriados nacionales usando Nager.Date API."""
        api_key = ConfiguracionSistema.get_value('nager_date_api_key')
        url = f"https://date.nager.at/api/v3/PublicHolidays/{year}/{country_code}"
        
        headers = {}
        if api_key:
            headers['X-Api-Key'] = api_key.strip()
            
        try:
            response = requests.get(url, headers=headers)
            response.raise_for_status()
            holidays_data = response.json()
            
            imported_count = 0
            from apps.core.models_extended import Feriado
            
            for item in holidays_data:
                # Evitar duplicados para festivos globales (empresa=None)
                obj, created = Feriado.objects.get_or_create(
                    fecha=item['date'],
                    pais_codigo=country_code,
                    empresa=None,
                    defaults={
                        'nombre': item['localName'],
                        'es_recuperable': False,
                        'es_manual': False
                    }
                )
                if created:
                    imported_count += 1
            
            logger.info(f"Importados {imported_count} feriados para {country_code} ({year}).")
            return imported_count
        except Exception as e:
            logger.error(f"Error importando feriados: {str(e)}")
            return 0
