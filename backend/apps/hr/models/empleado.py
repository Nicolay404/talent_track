import uuid
from django.db import models
from django.conf import settings


class EstadoEmpleado(models.TextChoices):
    ACTIVO = "ACTIVO", "Activo"
    SUSPENDIDO = "SUSPENDIDO", "Suspendido"
    BAJA = "BAJA", "Baja"


class Empleado(models.Model):
    """Persona que labora en la empresa (Refactorizado a UUID)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Conexión vital con el usuario de sistema
    usuario = models.OneToOneField(
        settings.AUTH_USER_MODEL, 
        on_delete=models.SET_NULL, 
        null=True, 
        blank=True,
        related_name='empleado_perfil'
    )

    # Multitenancy por empresaId
    empresa_id = models.UUIDField()

    codigo_empleado = models.CharField(max_length=50, unique=True, editable=False)
    nombres = models.CharField(max_length=150)
    apellidos = models.CharField(max_length=150)
    documento = models.CharField(max_length=50, unique=True)
    email = models.EmailField(max_length=150, unique=True)
    telefono = models.CharField(max_length=30, null=True, blank=True)
    direccion = models.TextField(null=True, blank=True)
    fecha_nacimiento = models.DateField(null=True, blank=True)
    foto_url = models.CharField(max_length=255, null=True, blank=True)

    estado = models.CharField(max_length=20, choices=EstadoEmpleado.choices)
    fecha_ingreso = models.DateField()
    fecha_salida = models.DateField(null=True, blank=True)

    sucursal = models.ForeignKey(
        "companies.Sucursal",
        on_delete=models.PROTECT,
        related_name="empleados",
    )
    puesto = models.ForeignKey(
        "hr.Puesto",
        on_delete=models.PROTECT,
        related_name="empleados",
    )
    manager = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="subordinados",
    )
    turnos = models.ManyToManyField(
        "hr.Turno",
        blank=True,
        related_name="empleados",
        db_table="empleado_turnos"
    )

    class Meta:
        db_table = "empleado"
        indexes = [
            models.Index(fields=["empresa_id", "codigo_empleado"], name="idx_empleado_emp_cod"),
        ]

    def save(self, *args, **kwargs):
        """Sobreescritura de save para autogenerar código de empleado."""
        if not self.codigo_empleado:
            ultimo_empleado = Empleado.objects.filter(
                empresa_id=self.empresa_id
            ).order_by('codigo_empleado').last()

            if not ultimo_empleado or not ultimo_empleado.codigo_empleado.startswith("EMP-"):
                nuevo_numero = 1
            else:
                try:
                    # Extraer el número después de 'EMP-'
                    numero_str = ultimo_empleado.codigo_empleado.split('-')[1]
                    nuevo_numero = int(numero_str) + 1
                except (IndexError, ValueError):
                    nuevo_numero = 1
            
            self.codigo_empleado = f"EMP-{nuevo_numero:03d}"
            
        super().save(*args, **kwargs)

    # Métodos de dominio simples
    def get_nombre_completo(self) -> str:
        return f"{self.nombres} {self.apellidos}"

    def esta_activo(self) -> bool:
        return self.estado == EstadoEmpleado.ACTIVO

    def tiene_contrato_vigente(self) -> bool:
        """Ayudante semántico: indica si el empleado tiene al menos un contrato vigente.

        La lógica de negocio completa (garantizar máximo 1 contrato vigente, selección
        de fechas, etc.) se resuelve en servicios; aquí solo delegamos a un helper
        mínimo sobre la relación.
        """
        from .contrato import Contrato  # import local para evitar ciclos en tiempo de carga

        return Contrato.objects.filter(empleado=self).exists()

    def obtener_contrato_vigente(self):
        """Retorna un contrato vigente o None.

        La definición exacta de "vigente" (fecha de referencia, solapamientos, etc.)
        se modela en servicios; este helper está pensado para uso simple desde
        llamadas de alto nivel.
        """
        from .contrato import Contrato

        return Contrato.objects.filter(empleado=self).first()

    def __str__(self) -> str:  # pragma: no cover - representación simple
        return self.get_nombre_completo()
