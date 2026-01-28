from django.db import models
from django.utils import timezone


class EstadoOnboarding(models.TextChoices):
    PENDIENTE = "PENDIENTE", "Pendiente"
    EN_PROGRESO = "EN_PROGRESO", "En Progreso"
    COMPLETADO = "COMPLETADO", "Completado"


class OnboardingTemplate(models.Model):
    """Plantilla maestra de tareas de onboarding."""
    
    id = models.BigAutoField(primary_key=True)
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    dia_sugerido = models.IntegerField(default=1, help_text="Día recomendado para realizar la tarea (ej: Día 1, Día 7)")
    rol_responsable = models.CharField(max_length=50, help_text="Rol que debe realizar la tarea (ej: RRHH, IT, Manager)")
    es_activo = models.BooleanField(default=True)

    class Meta:
        db_table = "hr_onboarding_template"
        verbose_name = "Plantilla de Onboarding"
        verbose_name_plural = "Plantillas de Onboarding"

    def __str__(self):
        return self.titulo


class OnboardingProceso(models.Model):
    """Proceso de inducción y onboarding de un empleado."""

    id = models.BigAutoField(primary_key=True)
    
    # Multitenancy explícito
    empresa_id = models.UUIDField()

    empleado = models.OneToOneField(
        "hr.Empleado",
        on_delete=models.CASCADE,
        related_name="proceso_onboarding",
    )

    estado = models.CharField(
        max_length=20,
        choices=EstadoOnboarding.choices,
        default=EstadoOnboarding.PENDIENTE,
    )

    progreso = models.IntegerField(default=0, help_text="Porcentaje de progreso (0-100)")
    
    tareas_completadas = models.IntegerField(default=0)
    total_tareas = models.IntegerField(default=0)

    fecha_inicio = models.DateField(default=timezone.now)
    fecha_fin = models.DateField(null=True, blank=True)

    creado_el = models.DateTimeField(auto_now_add=True)
    actualizado_el = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "hr_onboarding_proceso"
        verbose_name = "Proceso de Onboarding"
        verbose_name_plural = "Procesos de Onboarding"
        ordering = ["-creado_el"]

    def __str__(self):
        return f"Onboarding - {self.empleado.get_nombre_completo()}"

    def recalcular_progreso(self):
        """Calcula el progreso actual basado en las tareas."""
        tasks = self.tareas.all()
        self.total_tareas = tasks.count()
        self.tareas_completadas = tasks.filter(completada=True).count()
        
        if self.total_tareas > 0:
            self.progreso = int((self.tareas_completadas / self.total_tareas) * 100)
        else:
            self.progreso = 0
            
        if self.progreso == 100:
            self.estado = EstadoOnboarding.COMPLETADO
            if not self.fecha_fin:
                self.fecha_fin = timezone.now().date()
        elif self.tareas_completadas > 0:
            self.estado = EstadoOnboarding.EN_PROGRESO
        else:
            self.estado = EstadoOnboarding.PENDIENTE
            
        self.save()

    def save(self, *args, **kwargs):
        # Asegurar que el empresa_id sea el mismo que el del empleado
        if not self.empresa_id and self.empleado:
            self.empresa_id = self.empleado.empresa_id
        
        super().save(*args, **kwargs)


class OnboardingTarea(models.Model):
    """Instancia de una tarea de onboarding para un proceso específico."""
    
    id = models.BigAutoField(primary_key=True)
    proceso = models.ForeignKey(
        OnboardingProceso,
        on_delete=models.CASCADE,
        related_name="tareas"
    )
    template = models.ForeignKey(
        OnboardingTemplate,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )
    
    # Copia de datos del template para persistencia histórica
    titulo = models.CharField(max_length=200)
    descripcion = models.TextField(blank=True)
    rol_responsable = models.CharField(max_length=50)
    dia_esperado = models.IntegerField(default=1)

    completada = models.BooleanField(default=False)
    fecha_completado = models.DateTimeField(null=True, blank=True)

    creado_el = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "hr_onboarding_tarea"
        verbose_name = "Tarea de Onboarding"
        verbose_name_plural = "Tareas de Onboarding"

    def __str__(self):
        return f"{self.proceso.empleado.nombres} - {self.titulo}"

    def marcar_completada(self):
        self.completada = True
        self.fecha_completado = timezone.now()
        self.save()
        self.proceso.recalcular_progreso()
