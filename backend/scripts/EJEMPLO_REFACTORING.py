"""
EJEMPLO: Cómo Refactorizar ViewSets usando los nuevos Mixins

Este archivo muestra ANTES y DESPUÉS de aplicar las mejoras.
No es parte del código funcional, es solo para aprendizaje.
"""

# flake8: noqa
# pylint: skip-file
# mypy: ignore-errors

# =============================================================================
# ❌ ANTES: Código con repetición y poca modularidad
# =============================================================================

class EmpleadoViewSetAntes(viewsets.ModelViewSet):
    """ViewSet sin usar mixins - mucho código repetido."""
    
    queryset = Empleado.objects.all()
    serializer_class = EmpleadoSerializer
    permission_classes = [IsAuthenticated, IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        """Filtrar por empresa - código repetido en varios ViewSets."""
        user = self.request.user
        qs = super().get_queryset()
        
        # Superadmin no puede acceder
        if user.roles.filter(nombre='SUPERADMIN').exists():
            return qs.none()
        
        # Filtrar por empresa
        if user.empresa_id:
            return qs.filter(empresa_id=user.empresa_id)
        
        return qs.none()
    
    def perform_create(self, serializer):
        """Asignar empresa_id y registrar en auditoría."""
        user = self.request.user
        instance = serializer.save(empresa_id=user.empresa_id)
        
        # Registrar en auditoría - código repetido
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=user.empresa_id,
            usuario_id=user.id,
            accion='CREATE',
            entidad='Empleado',
            entidad_id=str(instance.pk),
            ip=self._obtener_ip(self.request),
        )
    
    def perform_update(self, serializer):
        """Actualizar y registrar en auditoría."""
        instance = serializer.save()
        
        # Código repetido de auditoría
        from apps.core.models import LogAuditoria
        LogAuditoria.objects.create(
            empresa_id=self.request.user.empresa_id,
            usuario_id=self.request.user.id,
            accion='UPDATE',
            entidad='Empleado',
            entidad_id=str(instance.pk),
            ip=self._obtener_ip(self.request),
        )
    
    def _obtener_ip(self, request):
        """Código repetido para obtener IP."""
        x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
        if x_forwarded_for:
            return x_forwarded_for.split(',')[0]
        return request.META.get('REMOTE_ADDR', '')


# =============================================================================
# ✅ DESPUÉS: Usando Mixins - Código limpio y modular
# =============================================================================

from apps.core.mixins import EmpresaScopedMixin, LogAuditoriaMixin, OptimizedQueryMixin
from apps.core.constants import Roles
from rest_framework import viewsets

class EmpleadoViewSetDespues(
    EmpresaScopedMixin,      # ➡️ Filtra automáticamente por empresa
    LogAuditoriaMixin,       # ➡️ Auditoría automática
    OptimizedQueryMixin,     # ➡️ Queries optimizados
    viewsets.ModelViewSet
):
    """
    ViewSet usando mixins - mucho más limpio y fácil de mantener.
    
    BENEFICIOS:
    - 70% menos código
    - No repite lógica común
    - Más fácil de leer
    - Más fácil de testear
    - Si hay un bug en el filtrado, se arregla en un solo lugar
    """
    queryset = Empleado.objects.all()
    serializer_class = EmpleadoSerializer
    permission_classes = [IsAuthenticated, IsSuperAdminOrEmpresaAdmin]
    
    # Configuración de OptimizedQueryMixin
    select_related_fields = ['usuario', 'puesto']
    prefetch_related_fields = ['documentos']
    
    # ¡Ya no necesitas escribir get_queryset, perform_create, perform_update!
    # Los mixins se encargan automáticamente


# =============================================================================
# 🎯 Ejemplo Completo con Múltiples Mixins
# =============================================================================

from apps.core.mixins import (
    EmpresaScopedMixin,
    LogAuditoriaMixin,
    OptimizedQueryMixin,
    SoftDeleteMixin
)

class DocumentoViewSet(
    EmpresaScopedMixin,      # Filtra por empresa
    LogAuditoriaMixin,       # Auditoría automática
    OptimizedQueryMixin,     # Queries optimizados
    SoftDeleteMixin,         # Borrado lógico (marca como inactivo)
    viewsets.ModelViewSet
):
    """
    ViewSet completo usando todos los mixins.
    
    Con solo 10 líneas de código obtenemos:
    ✅ Filtrado por empresa
    ✅ Auditoría automática
    ✅ Queries optimizados
    ✅ Borrado lógico
    """
    queryset = Documento.objects.all()
    serializer_class = DocumentoSerializer
    permission_classes = [IsAuthenticated]
    
    select_related_fields = ['empleado', 'tipo_documento']
    # ¡Eso es todo! Los mixins hacen el resto


# =============================================================================
# 📝 Ejemplo con Constantes
# =============================================================================

# ❌ ANTES: Valores "mágicos" en el código
def procesar_solicitud_antes(solicitud):
    if solicitud.estado == "PENDIENTE":  # ¿Seguro que es "PENDIENTE" y no "pendiente"?
        if solicitud.dias > 15:  # ¿Por qué 15? ¿De dónde sale?
            # hacer algo...
            pass


# ✅ DESPUÉS: Usando constantes
from apps.core.constants import EstadosSolicitud, ConfiguracionNegocio

def procesar_solicitud_despues(solicitud):
    if solicitud.estado == EstadosSolicitud.PENDIENTE:  # Claro y autocompleta
        if solicitud.dias > ConfiguracionNegocio.DIAS_VACACIONES_ANUALES:  # Significativo
            # hacer algo...
            pass


# =============================================================================
# 🔧 Ejemplo con Utils
# =============================================================================

# ❌ ANTES: Código repetido en varios lugares
def calcular_dias_habiles_antes(fecha_inicio, fecha_fin):
    dias = 0
    fecha_actual = fecha_inicio
    from datetime import timedelta
    while fecha_actual <= fecha_fin:
        if fecha_actual.weekday() < 5:  # ¿Qué es weekday? ¿Qué es 5?
            dias += 1
        fecha_actual += timedelta(days=1)
    return dias


# ✅ DESPUÉS: Usando helper reutilizable
from apps.core.utils.helpers import calcular_dias_habiles

def procesar_vacaciones(solicitud):
    # Función autodocumentada, testeada y reutilizable
    dias = calcular_dias_habiles(solicitud.fecha_inicio, solicitud.fecha_fin)
    return dias


# =============================================================================
# 🎨 Ejemplo con Decoradores
# =============================================================================

from apps.core.utils.decorators import log_execution_time, log_on_error

@log_execution_time  # Registra cuánto tarda
@log_on_error        # Registra si falla
def generar_reporte_nomina(empresa_id, periodo):
    """
    Genera reporte de nómina.
    
    Los decoradores añaden funcionalidad sin modificar el código:
    - log_execution_time: registra tiempo de ejecución
    - log_on_error: registra excepciones automáticamente
    """
    # Tu lógica de negocio aquí
    pass


# =============================================================================
# 💡 LECCIONES CLAVE
# =============================================================================
"""
1. DRY (Don't Repeat Yourself)
   - Si escribes el mismo código 2+ veces, refactorízalo a una función/mixin

2. Single Responsibility Principle
   - Cada función/clase hace UNA cosa
   - Es más fácil de entender, testear y mantener

3. Composition over Inheritance
   - Los Mixins son un ejemplo de composición
   - Añades funcionalidad sin herencia compleja

4. Constants > Magic Numbers
   - Nunca pongas valores directos en el código
   - Usa constantes con nombres significativos

5. Utils for Common Operations
   - Operaciones comunes (formatear, validar, calcular) van en utils
   - Una vez escritas, usadas en todo el proyecto

6. Code is Read More Than Written
   - El código se lee 10 veces más de lo que se escribe
   - Prioriza la legibilidad sobre la brevedad
"""
