"""
Views extendidas para gestión avanzada de roles, permisos y configuración.
"""
import logging
from django.db.models import Count
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import Role, Permiso
from .models_extended import RolPermiso, ConfiguracionAuth
from .serializers import RoleSerializer
from .serializers_extended import (
    PermisoSerializer,
    RolPermisoSerializer,
    RoleDetailSerializer,
    ConfiguracionAuthSerializer,
    AsignarPermisosSerializer,
    CambiarEstadoRolSerializer,
)
from .permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin

logger = logging.getLogger('apps.users')


class PermisoViewSet(viewsets.ModelViewSet):
    """ViewSet para gestión de permisos."""
    queryset = Permiso.objects.all().order_by('codigo')
    serializer_class = PermisoSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        """Aislamiento de permisos por empresa."""
        user = self.request.user
        if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
            return Permiso.objects.all().order_by('codigo')
            
        from django.db.models import Q
        return Permiso.objects.filter(
            Q(empresa_id=user.empresa_id) | Q(empresa_id__isnull=True)
        ).order_by('codigo')
    
    @action(detail=False, methods=['get'])
    def categorias(self, request):
        """Obtener lista de permisos agrupados por módulos corporativos."""
        permisos = self.get_queryset()
        
        # Mapeo de prefijos técnicos a nombres amigables de módulos
        modulos_config = {
            'attendance': {'nombre': 'Asistencia', 'orden': 1},
            'leaves': {'nombre': 'Permisos y Ausencias', 'orden': 2},
            'kpi': {'nombre': 'KPIs y Metas', 'orden': 3},
            'reports': {'nombre': 'Reportes', 'orden': 4},
            'users': {'nombre': 'Usuarios y Seguridad', 'orden': 5},
            'companies': {'nombre': 'Empresas', 'orden': 6},
            'core': {'nombre': 'Configuración Base', 'orden': 7}
        }
        
        grouped = {}
        for p in permisos:
            prefix = p.codigo.split('.')[0] if '.' in p.codigo else 'general'
            config = modulos_config.get(prefix, {'nombre': prefix.capitalize(), 'orden': 99})
            
            if prefix not in grouped:
                grouped[prefix] = {
                    'codigo': prefix,
                    'nombre': config['nombre'],
                    'orden': config['orden'],
                    'permisos': []
                }
            
            # Enriquecemos el objeto permiso con el nombre amigable (si no lo tiene)
            p_data = PermisoSerializer(p).data
            if not p_data.get('descripcion'):
                accion = p.codigo.split('.')[1] if '.' in p.codigo else p.codigo
                p_data['nombre'] = accion.replace('_', ' ').capitalize()
            else:
                p_data['nombre'] = p.descripcion
                
            grouped[prefix]['permisos'].append(p_data)
            
        # Ordenar módulos por el campo orden
        resultado = sorted(grouped.values(), key=lambda x: x['orden'])
        return Response(resultado)


class RoleExtendedViewSet(viewsets.ModelViewSet):
    """ViewSet extendido para roles con gestión de permisos."""
    queryset = Role.objects.all().order_by('id')
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_serializer_class(self):
        # Para listado y detalle usamos el serializer detallado que
        # incluye permisos_asignados y usuarios_count, que es lo que
        # consume el frontend en la pestaña "Equipo interno".
        if self.action in ['list', 'retrieve', 'permisos']:
            return RoleDetailSerializer
        return RoleSerializer
    
    def get_queryset(self):
        """Retorna los roles según la empresa del usuario o globales."""
        user = self.request.user
        
        try:
            # Superadmin ve todo
            if user.is_superuser or user.roles.filter(nombre='superadmin').exists():
                return Role.objects.annotate(
                    total_usuarios=Count('usuarios')
                ).order_by('id')
            
            # Empresas ven sus propios roles y los roles globales (empresa_id is null)
            # Para TalentTrack, los roles estándar (admin_rrhh, manager, etc) son globales (null).
            # Si una empresa crea roles personalizados, tendrán su empresa_id.
            from django.db.models import Q
            return Role.objects.filter(
                Q(empresa_id=user.empresa_id) | Q(empresa_id__isnull=True)
            ).annotate(
                total_usuarios=Count('usuarios', filter=Q(usuarios__empresa_id=user.empresa_id))
            ).order_by('id')
            
        except Exception as e:
            logger.error(f"Error en RoleExtendedViewSet.get_queryset: {str(e)}")
            return Role.objects.none()

    def list(self, request, *args, **kwargs):
        """Listado seguro de roles para evitar Error 500."""
        try:
            return super().list(request, *args, **kwargs)
        except Exception as e:
            logger.error(f"Error en RoleExtendedViewSet.list: {str(e)}")
            # En caso de error crítico, devolvemos lista vacía con 200 para el frontend
            return Response([], status=status.HTTP_200_OK)
    
    @action(detail=True, methods=['post'])
    def cambiar_estado(self, request, pk=None):
        """Cambiar estado del rol (activo/inactivo)."""
        rol = self.get_object()
        serializer = CambiarEstadoRolSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        nuevo_estado = serializer.validated_data['estado']
        rol.estado = nuevo_estado
        rol.save()
        
        logger.info(f"Estado del rol {rol.nombre} cambiado a {nuevo_estado} por {request.user.email}")
        
        return Response({
            'detail': f'Estado actualizado a {nuevo_estado}',
            'rol': RoleDetailSerializer(rol).data
        })
    
    @action(detail=True, methods=['get', 'post', 'delete'])
    def permisos(self, request, pk=None):
        """Gestionar permisos del rol."""
        rol = self.get_object()
        
        # [SEGURIDAD - Paso 4] Protección del rol superadmin
        if rol.nombre == Role.ROLE_SUPERADMIN and request.method != 'GET':
            return Response(
                {'detail': 'El rol superadmin tiene acceso total por defecto y no puede ser modificado manualmente.'}, 
                status=status.HTTP_403_FOR_PERMISSION_DENIED
            )
        
        if request.method == 'GET':
            # Si es superadmin, devolvemos virtualmente todos los permisos
            if rol.nombre == Role.ROLE_SUPERADMIN:
                permisos = Permiso.objects.all()
            else:
                permisos = [rp.permiso for rp in RolPermiso.objects.filter(rol=rol).select_related('permiso')]
                
            return Response({
                'rol_id': rol.id,
                'rol_nombre': rol.nombre,
                'permisos': PermisoSerializer(permisos, many=True).data
            })
        
        elif request.method == 'POST':
            # [LÓGICA DE PLANTILLA - Paso 2] Sincronizar permisos (Reemplazo total)
            serializer = AsignarPermisosSerializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            permisos_ids = serializer.validated_data['permisos_ids']
            
            # Limpiar permisos anteriores
            RolPermiso.objects.filter(rol=rol).delete()
            
            # Asignar los nuevos
            objetos_rp = []
            for p_id in permisos_ids:
                objetos_rp.append(RolPermiso(
                    rol=rol, 
                    permiso_id=p_id, 
                    otorgado_por=request.user
                ))
            
            RolPermiso.objects.bulk_create(objetos_rp)
            
            logger.info(f"Permisos actualizados para el rol {rol.nombre} por {request.user.email}. Total: {len(objetos_rp)}")
            
            return Response({
                'detail': f'Se han actualizado {len(objetos_rp)} permisos.',
                'total': len(objetos_rp)
            })
        
        elif request.method == 'DELETE':
            # Remover permisos del rol
            serializer = AsignarPermisosSerializer(data=request.data)
            if not serializer.is_valid():
                return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
            permisos_ids = serializer.validated_data['permisos_ids']
            eliminados, _ = RolPermiso.objects.filter(
                rol=rol,
                permiso_id__in=permisos_ids
            ).delete()
            
            logger.info(f"{eliminados} permisos removidos del rol {rol.nombre} por {request.user.email}")
            
            return Response({'detail': f'{eliminados} permisos removidos'})
    
    @action(detail=False, methods=['get'])
    def todos_permisos(self, request):
        """Obtener todos los permisos disponibles."""
        permisos = Permiso.objects.all().order_by('codigo')
        return Response(PermisoSerializer(permisos, many=True).data)


class ConfiguracionAuthViewSet(viewsets.ModelViewSet):
    """ViewSet para configuración de autenticación."""
    queryset = ConfiguracionAuth.objects.all()
    serializer_class = ConfiguracionAuthSerializer
    permission_classes = [IsSuperAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id=user.empresa_id)
        
        return qs.none()
    
    @action(detail=False, methods=['get'])
    def actual(self, request):
        """Obtener configuración actual (global o de empresa)."""
        user = request.user
        
        # Primero buscar configuración de empresa
        if user.empresa_id:
            config = ConfiguracionAuth.objects.filter(empresa_id=user.empresa_id).first()
            if config:
                return Response(ConfiguracionAuthSerializer(config).data)
        
        # Si no, buscar configuración global
        config = ConfiguracionAuth.objects.filter(empresa_id=None).first()
        if config:
            return Response(ConfiguracionAuthSerializer(config).data)
        
        # Si no existe, crear una por defecto
        config = ConfiguracionAuth.objects.create(empresa=None)
        return Response(ConfiguracionAuthSerializer(config).data)
