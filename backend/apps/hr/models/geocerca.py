from django.db import models
from django.utils import timezone
import math


class TipoGeocerca(models.TextChoices):
    CIRCULO = "CIRCULO", "Círculo"
    POLIGONO = "POLIGONO", "Polígono"


class Geocerca(models.Model):
    """Zona geográfica permitida para marcaciones de asistencia.

    Dominio:
    - id: Long, PK
    - empresaId: Long
    - nombre: string
    - tipo: TipoGeocerca (CIRCULO o POLIGONO)
    - coordenadas: JSON con estructura específica según tipo
    - activo: boolean

    Coordenadas según tipo:
    - CIRCULO: {"centro": {"lat": float, "lng": float}, "radio": int (metros)}
    - POLIGONO: {"puntos": [{"lat": float, "lng": float}, ...]}
    """

    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()
    
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(null=True, blank=True)
    tipo = models.CharField(max_length=20, choices=TipoGeocerca.choices)
    coordenadas = models.JSONField()
    radio_metros = models.IntegerField(
        null=True, 
        blank=True,
        help_text="Radio en metros para geocercas tipo círculo"
    )
    color = models.CharField(max_length=20, default='#3B82F6')
    activo = models.BooleanField(default=True)
    
    sucursales = models.ManyToManyField(
        'companies.Sucursal',
        related_name='geocercas',
        blank=True,
    )
    
    creado_el = models.DateTimeField(default=timezone.now, editable=False)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "geocerca"
        indexes = [
            models.Index(fields=["empresa_id", "activo"], name="idx_geocerca_emp_activo"),
        ]

    def dentro_de_geocerca(self, latitud: float, longitud: float) -> bool:
        """Valida si un punto está dentro de la geocerca.
        
        Args:
            latitud: Latitud del punto a validar
            longitud: Longitud del punto a validar
            
        Returns:
            True si el punto está dentro de la geocerca, False en caso contrario
        """
        if not self.activo:
            return False
            
        if self.tipo == TipoGeocerca.CIRCULO:
            return self._dentro_circulo(latitud, longitud)
        elif self.tipo == TipoGeocerca.POLIGONO:
            return self._dentro_poligono(latitud, longitud)
        
        return False

    def _dentro_circulo(self, lat: float, lng: float) -> bool:
        """Validación para geocerca circular usando fórmula de Haversine."""
        centro = self.coordenadas.get('centro', {})
        radio = self.coordenadas.get('radio', self.radio_metros or 100)
        
        lat_centro = centro.get('lat')
        lng_centro = centro.get('lng')
        
        if lat_centro is None or lng_centro is None:
            return False
        
        # Fórmula de Haversine para calcular distancia en metros
        R = 6371000  # Radio de la Tierra en metros
        
        lat1_rad = math.radians(lat_centro)
        lat2_rad = math.radians(lat)
        delta_lat = math.radians(lat - lat_centro)
        delta_lng = math.radians(lng - lng_centro)
        
        a = (math.sin(delta_lat / 2) ** 2 + 
             math.cos(lat1_rad) * math.cos(lat2_rad) * 
             math.sin(delta_lng / 2) ** 2)
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        
        distancia = R * c
        
        return distancia <= radio

    def _dentro_poligono(self, lat: float, lng: float) -> bool:
        """Validación para geocerca poligonal usando algoritmo Ray Casting."""
        puntos = self.coordenadas.get('puntos', [])
        
        if len(puntos) < 3:
            return False
        
        # Algoritmo Ray Casting
        dentro = False
        j = len(puntos) - 1
        
        for i in range(len(puntos)):
            xi, yi = puntos[i].get('lat'), puntos[i].get('lng')
            xj, yj = puntos[j].get('lat'), puntos[j].get('lng')
            
            if ((yi > lng) != (yj > lng)) and \
               (lat < (xj - xi) * (lng - yi) / (yj - yi) + xi):
                dentro = not dentro
            
            j = i
        
        return dentro

    def __str__(self) -> str:
        return f"{self.nombre} ({self.get_tipo_display()})"


class EventoGeocerca(models.Model):
    """Registro de eventos relacionados con geocercas (entrada/salida)."""
    
    TIPO_EVENTO_CHOICES = [
        ('entrada', 'Entrada a Zona'),
        ('salida', 'Salida de Zona'),
        ('intento_fuera', 'Intento de Marcación Fuera de Zona'),
    ]
    
    id = models.BigAutoField(primary_key=True)
    empresa_id = models.BigIntegerField()
    
    empleado = models.ForeignKey(
        'hr.Empleado',
        on_delete=models.PROTECT,
        related_name='eventos_geocerca',
    )
    geocerca = models.ForeignKey(
        Geocerca,
        on_delete=models.PROTECT,
        related_name='eventos',
    )
    tipo_evento = models.CharField(max_length=20, choices=TIPO_EVENTO_CHOICES)
    latitud = models.DecimalField(max_digits=10, decimal_places=6)
    longitud = models.DecimalField(max_digits=10, decimal_places=6)
    distancia_metros = models.IntegerField(
        null=True,
        blank=True,
        help_text="Distancia al centro o perímetro de la geocerca"
    )
    evento_asistencia = models.ForeignKey(
        'hr.EventoAsistencia',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='eventos_geocerca',
    )
    fecha_hora = models.DateTimeField(default=timezone.now)
    
    class Meta:
        db_table = "evento_geocerca"
        indexes = [
            models.Index(fields=["empresa_id", "empleado_id"], name="idx_evt_geo_emp_empleado"),
            models.Index(fields=["fecha_hora"], name="idx_evt_geo_fecha"),
        ]
        ordering = ['-fecha_hora']
    
    def __str__(self) -> str:
        return f"{self.empleado} - {self.get_tipo_evento_display()} - {self.geocerca}"
