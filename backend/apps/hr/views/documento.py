import os
from rest_framework import viewsets, parsers, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from ..models.documento import DocumentoEmpleado
from ..models.empleado import Empleado
from ..serializers.documento import DocumentoEmpleadoSerializer
from apps.users.permissions import IsEmpresaOperativa


class DocumentoEmpleadoViewSet(viewsets.ModelViewSet):
    """
    ViewSet para la gestión de documentos de empleados (Expediente Digital).
    Soporta multitenancy y jerarquía de acceso para managers.
    """
    queryset = DocumentoEmpleado.objects.all()
    serializer_class = DocumentoEmpleadoSerializer
    permission_classes = [IsAuthenticated, IsEmpresaOperativa]
    parser_classes = (parsers.MultiPartParser, parsers.FormParser)

    def get_queryset(self):
        user = self.request.user
        queryset = self.queryset.select_related('empleado')

        # 1. Filtro Multitenancy base (Si existe empresa_id en el usuario)
        if hasattr(user, 'empresa_id') and user.empresa_id:
            queryset = queryset.filter(empleado__empresa_id=user.empresa_id)
        elif not user.is_superuser:
            # Si no es superadmin y no tiene empresa, no ve nada
            return queryset.none()

        # 2. Filtro de Jerarquía (RBAC)
        roles = user.roles.values_list('nombre', flat=True)
        
        if 'superadmin' in roles or 'admin_rrhh' in roles or 'auditor' in roles:
            # Estos roles ven todos los documentos de la empresa
            pass
        elif 'manager' in roles:
            # El manager ve sus propios documentos + los de sus subordinados directos
            empleado_manager = Empleado.objects.filter(usuario=user).first()
            if empleado_manager:
                queryset = queryset.filter(
                    Q(empleado=empleado_manager) | 
                    Q(empleado__manager=empleado_manager)
                )
            else:
                # Si es manager pero no tiene perfil de empleado (raro), solo sus propios docs por email
                queryset = queryset.filter(empleado__email=user.email)
        else:
            # Empleados regulares solo ven sus propios documentos
            queryset = queryset.filter(empleado__email=user.email)

        # 3. Filtros por Query Params
        empleado_id = self.request.query_params.get("empleado_id")
        if empleado_id:
            queryset = queryset.filter(empleado_id=empleado_id)
            
        return queryset

    @action(detail=True, methods=['get'])
    def descargar(self, request, pk=None):
        """Permite descargar el archivo del documento."""
        documento = self.get_object()
        
        if not documento.archivo:
            return Response(
                {"error": "No hay archivo físico asociado a este registro."}, 
                status=status.HTTP_404_NOT_FOUND
            )
            
        try:
            from django.http import FileResponse
            # Abrir el archivo en modo binario
            file_handle = documento.archivo.open('rb')
            return FileResponse(file_handle, as_attachment=True, filename=os.path.basename(documento.archivo.name))
        except FileNotFoundError:
            return Response(
                {"error": "El archivo físico no se encuentra en el servidor. Contacte a soporte."}, 
                status=status.HTTP_404_NOT_FOUND
            )
        except Exception as e:
            return Response(
                {"error": f"Error al procesar el archivo: {str(e)}"}, 
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    @action(detail=False, methods=['get'])
    def me(self, request):
        """Devuelve los documentos del empleado logueado."""
        user = request.user
        empleado = Empleado.objects.filter(email=user.email, empresa_id=getattr(user, 'empresa_id', None)).first()
        
        if not empleado:
            return Response([])
            
        qs = self.get_queryset().filter(empleado=empleado)
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)
