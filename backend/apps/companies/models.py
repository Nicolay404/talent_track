from django.db import models
from django.utils import timezone
import uuid
import math


class EstadoEmpresa(models.TextChoices):
	"""Estado general de entidades como Empresa o Sucursal."""

	ACTIVO = "ACTIVO", "Activo"
	INACTIVO = "INACTIVO", "Inactivo"
	ELIMINADO = "ELIMINADO", "Eliminado"



class Empresa(models.Model):
    """Organización cliente del sistema (multiempresa).
    
    Representa a cada cliente (tenant) que usa la plataforma TalentTrack.
    """

    class PlanSuscripcion(models.TextChoices):
        """Planes de suscripción disponibles para una empresa."""
        PRUEBA = "PRUEBA", "Plan Prueba"
        BASICO = "BASICO", "Plan Básico"
        PRO = "PRO", "Plan PRO"
        ENTERPRISE = "ENTERPRISE", "Plan Enterprise"

    id = models.UUIDField(
        primary_key=True,
        default=uuid.uuid4,
        editable=False,
    )
    # Razón Social legal de la empresa
    razon_social = models.CharField(max_length=150, db_column="razon_social")
    # Nombre comercial o marca conocida
    nombre_comercial = models.CharField(
        max_length=150,
        null=True,
        blank=True,
        db_column="nombre_comercial",
    )
    # Identificador fiscal único (RUC, NIT, CIF, etc.)
    ruc_nit = models.CharField(
        max_length=20,
        unique=True,
        null=True,
        blank=True,
        db_column="ruc_nit",
    )

    email = models.EmailField(max_length=255, blank=True, null=True)
    telefono = models.CharField(max_length=50, blank=True, null=True)
    direccion = models.TextField(blank=True, null=True)
    pais = models.CharField(max_length=100, blank=True, null=True) 
    moneda = models.CharField(max_length=10, default='USD')
    is_deleted = models.BooleanField(default=False, db_column="is_deleted")

    # Estado operativo de la cuenta de empresa
    estado = models.CharField(
        max_length=20,
        choices=EstadoEmpresa.choices,
        default=EstadoEmpresa.ACTIVO,
        db_column="estado",
    )
    # Nivel de servicio suscrito
    plan = models.CharField(
        max_length=20,
        choices=PlanSuscripcion.choices,
        default=PlanSuscripcion.PRUEBA,
        db_column="plan",
    )
    # Fecha de alta en el sistema
    fecha_creacion = models.DateTimeField(
        default=timezone.now,
        editable=False,
        db_column="fecha_creacion",
    )

    class Meta:
        db_table = "empresa"
        indexes = [
            models.Index(fields=["ruc_nit"], name="idx_empresa_ruc"),
        ]

    def esta_activa(self) -> bool:
        """Retorna True si la empresa está ACTIVO."""
        return self.estado == EstadoEmpresa.ACTIVO

    def __str__(self) -> str:  # pragma: no cover
        return self.razon_social or self.nombre_comercial or str(self.id)


class TipoSucursal(models.TextChoices):
    SEDE = "SEDE", "Sede"
    AREA = "AREA", "Área"
    DEPARTAMENTO = "DEPARTAMENTO", "Departamento"


class Sucursal(models.Model):
    """Unidad organizativa (Refactorizado a UUID para consistencia global)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    # Empresa a la que pertenece esta unidad (Multitenancy)
    empresa_id = models.UUIDField()
    # Nombre de la unidad (ej: 'Oficina Central', 'RRHH')
    nombre = models.CharField(max_length=100)
    # Tipo de unidad según jerarquía
    tipo = models.CharField(max_length=20, choices=TipoSucursal.choices)
    # Dirección física o ubicación lógica
    ubicacion = models.CharField(
        max_length=255,
        null=True,
        blank=True,
        db_column="ubicacion",
    )
    
    # Geofencing Vinculado
    geocerca = models.ForeignKey(
        "hr.Geocerca",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sucursales_vinculadas",
        db_column="geocerca_id"
    )

    # Legacy Geofencing (se mantiene por compatibilidad)
    latitud = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitud = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    radio_permitido = models.IntegerField(default=100) # Radio en metros

    # Estado operativo
    estado = models.CharField(
        max_length=20,
        choices=EstadoEmpresa.choices,
        default=EstadoEmpresa.ACTIVO,
        db_column="estado",
    )
    creada_el = models.DateTimeField(
        default=timezone.now,
        editable=False,
        db_column="creada_el",
    )

    # Jerarquía: Unidad padre de esta unidad (opcional)
    sucursal_padre = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="sucursales_hijas",
        db_column="padre_id",
    )

    class Meta:
        db_table = "sucursal"
        indexes = [
            models.Index(fields=["empresa_id"], name="idx_sucursal_empresa"),
        ]

    def es_raiz(self) -> bool:
        """True si no tiene sucursal padre."""
        return self.sucursal_padre_id is None

    def esta_dentro_del_rango(self, lat_usuario: float, lng_usuario: float) -> bool:
        """Valida si un punto GPS está dentro del radio permitido de la sucursal o su geocerca vinculada."""
        # 1. Validar por Geocerca específica si existe
        if self.geocerca and self.geocerca.activo:
            return self._validar_geocerca_compleja(lat_usuario, lng_usuario)

        # 2. Fallback a GPS simple (Legacy)
        if self.latitud is None or self.longitud is None:
            return True # Si no hay GPS configurado, permitimos
            
        # Fórmula de Haversine para calcular distancia entre dos puntos
        R = 6371000 # Radio de la Tierra en metros
        d_lat = math.radians(float(lat_usuario) - float(self.latitud))
        d_lng = math.radians(float(lng_usuario) - float(self.longitud))
        
        a = math.sin(d_lat/2) * math.sin(d_lat/2) + \
            math.cos(math.radians(float(self.latitud))) * math.cos(math.radians(float(lat_usuario))) * \
            math.sin(d_lng/2) * math.sin(d_lng/2)
        c = 2 * math.asin(math.sqrt(a))
        distancia = R * c
        
        return distancia <= self.radio_permitido

    def _validar_geocerca_compleja(self, lat: float, lng: float) -> bool:
        """Implementación robusta para círculos y polígonos desde el modelo Geocerca."""
        geo = self.geocerca
        if geo.tipo == "CIRCULO":
            centro = geo.coordenadas.get("centro", {})
            c_lat = centro.get("lat")
            c_lng = centro.get("lng")
            radio = geo.radio_metros or geo.coordenadas.get("radio", 100)
            
            if c_lat is None or c_lng is None: return True
            
            R = 6371000
            d_lat = math.radians(float(lat) - float(c_lat))
            d_lng = math.radians(float(lng) - float(c_lng))
            a = math.sin(d_lat/2)**2 + math.cos(math.radians(float(c_lat))) * math.cos(math.radians(float(lat))) * math.sin(d_lng/2)**2
            distancia = R * 2 * math.asin(math.sqrt(a))
            return distancia <= radio
            
        elif geo.tipo == "POLIGONO":
            # Algoritmo de Ray Casting para punto en polígono
            puntos = geo.coordenadas.get("puntos", [])
            if not puntos: return True
            
            inside = False
            n = len(puntos)
            p1x, p1y = float(puntos[0]['lng']), float(puntos[0]['lat'])
            for i in range(n + 1):
                p2x, p2y = float(puntos[i % n]['lng']), float(puntos[i % n]['lat'])
                if float(lat) > min(p1y, p2y):
                    if float(lat) <= max(p1y, p2y):
                        if float(lng) <= max(p1x, p2x):
                            if p1y != p2y:
                                xints = (float(lat) - p1y) * (p2x - p1x) / (p2y - p1y) + p1x
                            if p1x == p2x or float(lng) <= xints:
                                inside = not inside
                p1x, p1y = p2x, p2y
            return inside
            
        return True

    def __str__(self) -> str:  # pragma: no cover
        return self.nombre


class UnidadOrganizacional(Sucursal):
	"""Compatibilidad con el modelo legacy `UnidadOrganizacional`.

	Se define como un modelo proxy sobre `Sucursal` para mantener las
	relaciones existentes en apps que aún referencian
	`companies.UnidadOrganizacional` (por ejemplo, algunas entidades de
	`apps.core`). No crea una tabla nueva en base de datos.
	"""

	class Meta:
		proxy = True
		verbose_name = "Unidad organizacional"
		verbose_name_plural = "Unidades organizacionales"


class EmpresaUsuario(models.Model):
	"""Relación explícita Empresa ↔ Usuario para el nuevo dominio.

	Esta tabla no existed en el esquema legacy y se usa para vincular
	usuarios (por ejemplo, admins RRHH) a empresas específicas sin
	depender del campo numérico ``empresa_id`` de ``users.User``.
	"""

	id = models.BigAutoField(primary_key=True)
	empresa = models.ForeignKey(
		Empresa,
		on_delete=models.CASCADE,
		related_name="empresa_usuarios",
	)
	usuario = models.ForeignKey(
		"users.User",
		on_delete=models.CASCADE,
		related_name="empresa_usuarios",
	)
	rol_principal = models.ForeignKey(
		"users.Role",
		null=True,
		blank=True,
		on_delete=models.SET_NULL,
		related_name="empresa_usuarios",
	)
	creado_el = models.DateTimeField(default=timezone.now, editable=False)

	class Meta:
		db_table = "empresa_usuario"
		unique_together = ("empresa", "usuario")

	def __str__(self):  # pragma: no cover
		return f"{self.empresa_id} - {self.usuario_id}"

