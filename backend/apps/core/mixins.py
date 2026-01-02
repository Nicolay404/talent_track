"""
Mixins reutilizables para ViewSets.

Un Mixin es una clase que proporciona funcionalidad común a otras clases.
En lugar de repetir el mismo código en varios ViewSets, lo ponemos aquí.

CONCEPTOS:
- Herencia múltiple: Un ViewSet puede heredar de varios Mixins
- DRY (Don't Repeat Yourself): Código escrito una vez, usado muchas veces
- Single Responsibility: Cada Mixin hace una sola cosa
"""
import logging
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger('apps.core.mixins')


class EmpresaScopedMixin:
    """
    Mixin que filtra automáticamente por empresa_id del usuario.
    
    Proporciona multitenancy: cada empresa solo ve sus datos.
    
    Uso:
        class MiViewSet(EmpresaScopedMixin, viewsets.ModelViewSet):
            queryset = MiModelo.objects.all()
            ...
    
    IMPORTANTE: El modelo debe tener un campo 'empresa_id'
    """
    
    def get_queryset(self):
        """Filtra el queryset por la empresa del usuario autenticado."""
        queryset = super().get_queryset()
        user = self.request.user
        
        # Si no está autenticado, no devuelve nada
        if not user or not user.is_authenticated:
            logger.warning("Usuario no autenticado intentando acceder a datos")
            return queryset.none()
        
        # Superadmin no tiene acceso a datos operativos
        if user.roles.filter(nombre='SUPERADMIN').exists():
            logger.warning(f"Superadmin {user.email} intentó acceder a datos de empresa")
            return queryset.none()
        
        # Filtrar por empresa
        if user.empresa_id:
            logger.debug(f"Filtrando datos por empresa_id={user.empresa_id}")
            return queryset.filter(empresa_id=user.empresa_id)
        
        # Si no tiene empresa, no ve nada
        logger.warning(f"Usuario {user.email} sin empresa_id asignada")
        return queryset.none()


class TimestampedMixin:
    """
    Mixin que registra automáticamente cuándo se creó y modificó un registro.
    
    IMPORTANTE: El modelo debe tener campos 'creado_el' y 'modificado_el'
    """
    
    def perform_create(self, serializer):
        """Al crear, asigna empresa_id automáticamente."""
        user = self.request.user
        
        # Agregar empresa_id automáticamente
        if hasattr(serializer.Meta.model, 'empresa_id') and user.empresa_id:
            serializer.save(empresa_id=user.empresa_id)
            logger.info(f"Creado registro con empresa_id={user.empresa_id}")
        else:
            serializer.save()


class LogAuditoriaMixin:
    """
    Mixin que registra automáticamente acciones en el log de auditoría.
    
    Registra CREATE, UPDATE, DELETE automáticamente.
    """
    
    def perform_create(self, serializer):
        """Registra en auditoría al crear."""
        instance = serializer.save()
        self._log_action('CREATE', instance)
        logger.info(f"Creado: {instance.__class__.__name__} id={instance.pk}")
    
    def perform_update(self, serializer):
        """Registra en auditoría al actualizar."""
        instance = serializer.save()
        self._log_action('UPDATE', instance)
        logger.info(f"Actualizado: {instance.__class__.__name__} id={instance.pk}")
    
    def perform_destroy(self, instance):
        """Registra en auditoría al eliminar."""
        self._log_action('DELETE', instance)
        logger.info(f"Eliminado: {instance.__class__.__name__} id={instance.pk}")
        instance.delete()
    
    def _log_action(self, accion, instance):
        """Crea un registro en LogAuditoria."""
        from apps.core.models import LogAuditoria
        from apps.core.utils.helpers import obtener_ip_cliente
        
        user = self.request.user
        
        LogAuditoria.objects.create(
            empresa_id=getattr(user, 'empresa_id', None),
            usuario_id=user.id if user.is_authenticated else None,
            accion=accion,
            entidad=instance.__class__.__name__,
            entidad_id=str(instance.pk),
            detalles={'user_email': user.email if user.is_authenticated else None},
            ip=obtener_ip_cliente(self.request),
        )


class SoftDeleteMixin:
    """
    Mixin para "soft delete" (borrado lógico).
    
    En lugar de eliminar, marca el registro como inactivo.
    
    IMPORTANTE: El modelo debe tener un campo 'activo' (BooleanField)
    """
    
    def perform_destroy(self, instance):
        """En lugar de eliminar, marca como inactivo."""
        if hasattr(instance, 'activo'):
            instance.activo = False
            instance.save(update_fields=['activo'])
            logger.info(f"Soft delete: {instance.__class__.__name__} id={instance.pk}")
        else:
            # Si no tiene campo 'activo', elimina normalmente
            logger.warning(f"Modelo {instance.__class__.__name__} no tiene campo 'activo', eliminando permanentemente")
            instance.delete()


class OptimizedQueryMixin:
    """
    Mixin que aplica select_related/prefetch_related automáticamente.
    
    Define en tu ViewSet:
        select_related_fields = ['usuario', 'empresa']
        prefetch_related_fields = ['roles', 'permisos']
    """
    select_related_fields = []
    prefetch_related_fields = []
    
    def get_queryset(self):
        """Aplica optimizaciones de queries."""
        queryset = super().get_queryset()
        
        if self.select_related_fields:
            queryset = queryset.select_related(*self.select_related_fields)
            logger.debug(f"Aplicado select_related: {self.select_related_fields}")
        
        if self.prefetch_related_fields:
            queryset = queryset.prefetch_related(*self.prefetch_related_fields)
            logger.debug(f"Aplicado prefetch_related: {self.prefetch_related_fields}")
        
        return queryset
