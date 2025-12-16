"""
Views extendidas para RRHH: catálogos, calendarios, KPIs, contratos, documentos.
"""
import logging
from datetime import datetime
from django.utils import timezone
from django.db import transaction
from django.db.models import Count, Q
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from apps.users.models import Role
from apps.users.permissions import IsSuperAdmin, IsSuperAdminOrEmpresaAdmin
from apps.companies.models import Puesto, UnidadOrganizacional

from .models import Empleado
from .models_extended import (
    TipoAusencia,
    CalendarioLaboral,
    FeriadoInstitucional,
    DefinicionKPI,
    KPIEmpleado,
    PlantillaContrato,
    Contrato,
    ValidacionFichaje,
    IntegracionAPI,
    DocumentoInstitucional,
    VersionDocumento,
    PoliticaDepartamento,
    AceptacionDocumento,
    CumplimientoDocumental,
)
from .serializers_extended import (
    TipoAusenciaSerializer,
    CalendarioLaboralSerializer,
    FeriadoInstitucionalSerializer,
    DefinicionKPISerializer,
    KPIEmpleadoSerializer,
    PlantillaContratoSerializer,
    ContratoSerializer,
    ValidacionFichajeSerializer,
    IntegracionAPISerializer,
    GenerarContratoSerializer,
    MoverEmpleadoSerializer,
    DocumentoInstitucionalSerializer,
    DocumentoInstitucionalDetalleSerializer,
    VersionDocumentoSerializer,
    PoliticaDepartamentoSerializer,
    AceptacionDocumentoSerializer,
    CumplimientoDocumentalSerializer,
    CrearVersionSerializer,
    AsignarDepartamentosSerializer,
    GenerarReporteCumplimientoSerializer,
)

logger = logging.getLogger('apps.rrhh')


class TipoAusenciaViewSet(viewsets.ModelViewSet):
    """ViewSet para catálogo de tipos de ausencia."""
    queryset = TipoAusencia.objects.all()
    serializer_class = TipoAusenciaSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id__in=[user.empresa_id, None])
        
        return qs.filter(empresa_id=None)
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def activos(self, request):
        """Obtener tipos de ausencia activos."""
        tipos = self.get_queryset().filter(activo=True).order_by('orden', 'nombre')
        return Response(TipoAusenciaSerializer(tipos, many=True).data)


class CalendarioLaboralViewSet(viewsets.ModelViewSet):
    """ViewSet para calendarios laborales."""
    queryset = CalendarioLaboral.objects.all()
    serializer_class = CalendarioLaboralSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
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
        """Obtener calendario del año actual."""
        ano_actual = timezone.now().year
        user = request.user
        
        calendario = CalendarioLaboral.objects.filter(
            empresa_id=user.empresa_id,
            ano=ano_actual,
            es_default=True,
            activo=True
        ).first()
        
        if calendario:
            return Response(CalendarioLaboralSerializer(calendario).data)
        
        return Response({'detail': 'No hay calendario configurado para este año'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'])
    def agregar_feriado(self, request, pk=None):
        """Agregar feriado al calendario."""
        calendario = self.get_object()
        serializer = FeriadoInstitucionalSerializer(data=request.data)
        
        if serializer.is_valid():
            serializer.save(calendario=calendario, empresa=calendario.empresa)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


class FeriadoInstitucionalViewSet(viewsets.ModelViewSet):
    """ViewSet para feriados institucionales."""
    queryset = FeriadoInstitucional.objects.all()
    serializer_class = FeriadoInstitucionalSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id__in=[user.empresa_id, None])
        
        return qs.filter(empresa_id=None)
    
    @action(detail=False, methods=['get'], permission_classes=[IsAuthenticated])
    def por_ano(self, request):
        """Obtener feriados por año."""
        ano = request.query_params.get('ano', timezone.now().year)
        feriados = self.get_queryset().filter(
            fecha__year=ano,
            activo=True
        ).order_by('fecha')
        
        return Response(FeriadoInstitucionalSerializer(feriados, many=True).data)
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos de feriado."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in FeriadoInstitucional.TIPO_CHOICES
        ])


class DefinicionKPIViewSet(viewsets.ModelViewSet):
    """ViewSet para definición de KPIs globales."""
    queryset = DefinicionKPI.objects.all()
    serializer_class = DefinicionKPISerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id__in=[user.empresa_id, None])
        
        return qs.filter(empresa_id=None)
    
    @action(detail=False, methods=['get'])
    def por_categoria(self, request):
        """Obtener KPIs agrupados por categoría."""
        kpis = self.get_queryset().filter(activo=True)
        categorias = {}
        
        for kpi in kpis:
            cat = kpi.categoria or 'General'
            if cat not in categorias:
                categorias[cat] = []
            categorias[cat].append(DefinicionKPISerializer(kpi).data)
        
        return Response(categorias)
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos y frecuencias de KPIs."""
        return Response({
            'tipos': [{'codigo': t[0], 'nombre': t[1]} for t in DefinicionKPI.TIPO_CHOICES],
            'frecuencias': [{'codigo': f[0], 'nombre': f[1]} for f in DefinicionKPI.FRECUENCIA_CHOICES],
        })


class KPIEmpleadoViewSet(viewsets.ModelViewSet):
    """ViewSet para KPIs de empleados."""
    queryset = KPIEmpleado.objects.all()
    serializer_class = KPIEmpleadoSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('empleado', 'definicion_kpi')
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        es_admin_rrhh = user.roles.filter(nombre=Role.ROLE_ADMIN_RRHH).exists()
        es_manager = user.roles.filter(nombre=Role.ROLE_MANAGER).exists()
        
        if es_superadmin:
            return qs
        
        if es_admin_rrhh and user.empresa_id:
            return qs.filter(empleado__empresa_id=user.empresa_id)
        
        if es_manager:
            # Solo KPIs de su equipo
            return qs.filter(empleado__empresa_id=user.empresa_id)
        
        # Empleado solo ve sus propios KPIs
        if user.empleado_id:
            return qs.filter(empleado__usuario_id=user.id)
        
        return qs.none()
    
    @action(detail=False, methods=['get'])
    def mis_kpis(self, request):
        """Obtener KPIs del usuario actual."""
        user = request.user
        try:
            empleado = Empleado.objects.get(usuario=user)
            kpis = KPIEmpleado.objects.filter(
                empleado=empleado
            ).select_related('definicion_kpi').order_by('-periodo')
            
            return Response(KPIEmpleadoSerializer(kpis, many=True).data)
        except Empleado.DoesNotExist:
            return Response({'detail': 'No tiene perfil de empleado'}, status=status.HTTP_404_NOT_FOUND)
    
    @action(detail=True, methods=['post'])
    def actualizar_valor(self, request, pk=None):
        """Actualizar valor actual del KPI."""
        kpi = self.get_object()
        nuevo_valor = request.data.get('valor_actual')
        
        if nuevo_valor is None:
            return Response({'error': 'valor_actual es requerido'}, status=status.HTTP_400_BAD_REQUEST)
        
        kpi.valor_actual = nuevo_valor
        if kpi.meta and kpi.meta > 0:
            kpi.cumplimiento = min((float(nuevo_valor) / float(kpi.meta)) * 100, 100)
        kpi.save()
        
        return Response(KPIEmpleadoSerializer(kpi).data)


class PlantillaContratoViewSet(viewsets.ModelViewSet):
    """ViewSet para plantillas de contrato."""
    queryset = PlantillaContrato.objects.all()
    serializer_class = PlantillaContratoSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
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
    def tipos(self, request):
        """Obtener tipos de contrato."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in PlantillaContrato.TIPO_CHOICES
        ])
    
    @action(detail=True, methods=['post'])
    def preview(self, request, pk=None):
        """Previsualizar plantilla con datos."""
        plantilla = self.get_object()
        variables = request.data.get('variables', {})
        
        contenido = plantilla.contenido
        for var, valor in variables.items():
            contenido = contenido.replace(f'{{{{{var}}}}}', str(valor))
        
        return Response({
            'contenido': contenido,
            'variables_usadas': variables,
            'variables_disponibles': plantilla.variables
        })


class ContratoViewSet(viewsets.ModelViewSet):
    """ViewSet para contratos."""
    queryset = Contrato.objects.all()
    serializer_class = ContratoSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('empleado', 'plantilla')
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empleado__empresa_id=user.empresa_id)
        
        return qs.none()
    
    @action(detail=False, methods=['post'])
    def generar(self, request):
        """Generar contrato desde plantilla."""
        serializer = GenerarContratoSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        
        try:
            empleado = Empleado.objects.get(pk=data['empleado_id'])
            plantilla = PlantillaContrato.objects.get(pk=data['plantilla_id'])
        except (Empleado.DoesNotExist, PlantillaContrato.DoesNotExist) as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)
        
        # Generar número de contrato
        ultimo = Contrato.objects.filter(empleado__empresa=empleado.empresa).count()
        numero = f"{empleado.empresa.id[:8]}-{timezone.now().year}-{ultimo + 1:04d}"
        
        # Variables para reemplazar
        variables = {
            'nombre_empleado': f"{empleado.nombres} {empleado.apellidos}",
            'fecha_inicio': data['fecha_inicio'].strftime('%d/%m/%Y'),
            'fecha_fin': data.get('fecha_fin', '').strftime('%d/%m/%Y') if data.get('fecha_fin') else 'Indefinido',
            'salario': str(data['salario_mensual']),
            'empresa': empleado.empresa.razon_social,
            'puesto': empleado.puesto.nombre if empleado.puesto else 'Sin definir',
            **data.get('variables_extra', {})
        }
        
        # Generar contenido
        contenido = plantilla.contenido
        for var, valor in variables.items():
            contenido = contenido.replace(f'{{{{{var}}}}}', str(valor))
        
        # Crear contrato
        contrato = Contrato.objects.create(
            empleado=empleado,
            plantilla=plantilla,
            numero_contrato=numero,
            tipo=plantilla.tipo,
            fecha_inicio=data['fecha_inicio'],
            fecha_fin=data.get('fecha_fin'),
            salario_mensual=data['salario_mensual'],
            contenido_generado=contenido,
            estado='borrador'
        )
        
        logger.info(f"Contrato {numero} generado para {empleado} por {request.user.email}")
        
        return Response(ContratoSerializer(contrato).data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def firmar_empresa(self, request, pk=None):
        """Firmar contrato por parte de la empresa."""
        contrato = self.get_object()
        
        if contrato.estado not in ['borrador', 'pendiente_firma']:
            return Response({'error': 'El contrato no está en estado válido para firmar'}, status=status.HTTP_400_BAD_REQUEST)
        
        contrato.fecha_firma_empresa = timezone.now()
        contrato.firmado_por = request.user
        
        if contrato.fecha_firma_empleado:
            contrato.estado = 'vigente'
        else:
            contrato.estado = 'pendiente_firma'
        
        contrato.save()
        
        return Response(ContratoSerializer(contrato).data)


class ValidacionFichajeViewSet(viewsets.ModelViewSet):
    """ViewSet para configuración de validación de fichaje."""
    queryset = ValidacionFichaje.objects.all()
    serializer_class = ValidacionFichajeSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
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
    def mi_empresa(self, request):
        """Obtener configuración de fichaje de mi empresa."""
        user = request.user
        if not user.empresa_id:
            return Response({'error': 'Usuario sin empresa'}, status=status.HTTP_400_BAD_REQUEST)
        
        config, created = ValidacionFichaje.objects.get_or_create(
            empresa_id=user.empresa_id,
            defaults={'activo': True}
        )
        
        return Response(ValidacionFichajeSerializer(config).data)


class IntegracionAPIViewSet(viewsets.ModelViewSet):
    """ViewSet para integraciones API (ERPs, etc.)."""
    queryset = IntegracionAPI.objects.all()
    serializer_class = IntegracionAPISerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset()
        
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if es_superadmin:
            return qs
        
        if user.empresa_id:
            return qs.filter(empresa_id=user.empresa_id)
        
        return qs.none()
    
    @action(detail=True, methods=['post'])
    def toggle_estado(self, request, pk=None):
        """Activar/desactivar integración."""
        integracion = self.get_object()
        integracion.activo = not integracion.activo
        integracion.save()
        
        estado_str = 'activada' if integracion.activo else 'desactivada'
        logger.info(f"Integración {integracion.nombre} {estado_str} por {request.user.email}")
        
        return Response({
            'detail': f'Integración {estado_str}',
            'activo': integracion.activo
        })
    
    @action(detail=True, methods=['post'])
    def probar_conexion(self, request, pk=None):
        """Probar conexión con la API externa."""
        integracion = self.get_object()
        
        # TODO: Implementar prueba real de conexión
        # Por ahora solo simulamos
        return Response({
            'estado': 'ok',
            'mensaje': f'Conexión exitosa a {integracion.url_base}',
            'timestamp': timezone.now()
        })
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos de integración."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in IntegracionAPI.TIPO_CHOICES
        ])


class EmpleadoExtendedViewSet(viewsets.ViewSet):
    """ViewSet con acciones extendidas para empleados."""
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    @action(detail=False, methods=['post'])
    def mover(self, request):
        """Mover empleado a otro departamento/puesto."""
        serializer = MoverEmpleadoSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        
        try:
            empleado = Empleado.objects.get(pk=data['empleado_id'])
        except Empleado.DoesNotExist:
            return Response({'error': 'Empleado no encontrado'}, status=status.HTTP_404_NOT_FOUND)
        
        cambios = []
        
        with transaction.atomic():
            if data.get('nuevo_puesto_id'):
                try:
                    nuevo_puesto = Puesto.objects.get(pk=data['nuevo_puesto_id'])
                    puesto_anterior = empleado.puesto
                    empleado.puesto = nuevo_puesto
                    cambios.append(f"Puesto: {puesto_anterior} -> {nuevo_puesto}")
                except Puesto.DoesNotExist:
                    return Response({'error': 'Puesto no encontrado'}, status=status.HTTP_404_NOT_FOUND)
            
            empleado.save()
        
        logger.info(f"Empleado {empleado} movido por {request.user.email}. Cambios: {cambios}")
        
        return Response({
            'detail': 'Empleado movido exitosamente',
            'cambios': cambios,
            'fecha_efectiva': data['fecha_efectiva'],
            'motivo': data['motivo']
        })


# ==================== DOCUMENTOS INSTITUCIONALES ====================

class DocumentoInstitucionalViewSet(viewsets.ModelViewSet):
    """ViewSet para documentos institucionales con versionado."""
    queryset = DocumentoInstitucional.objects.all()
    serializer_class = DocumentoInstitucionalSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('responsable', 'aprobado_por')
        
        # Filtrar por empresa
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        # Filtros opcionales
        tipo = self.request.query_params.get('tipo')
        estado = self.request.query_params.get('estado')
        activo = self.request.query_params.get('activo')
        busqueda = self.request.query_params.get('busqueda')
        
        if tipo:
            qs = qs.filter(tipo=tipo)
        if estado:
            qs = qs.filter(estado=estado)
        if activo is not None:
            qs = qs.filter(activo=activo.lower() == 'true')
        if busqueda:
            qs = qs.filter(
                Q(codigo__icontains=busqueda) | 
                Q(titulo__icontains=busqueda) |
                Q(descripcion__icontains=busqueda)
            )
        
        return qs.order_by('codigo')
    
    def get_serializer_class(self):
        if self.action == 'retrieve':
            return DocumentoInstitucionalDetalleSerializer
        return DocumentoInstitucionalSerializer
    
    def perform_create(self, serializer):
        user = self.request.user
        empresa_id = self.request.data.get('empresa') or user.empresa_id
        serializer.save(empresa_id=empresa_id, responsable=user)
    
    @action(detail=True, methods=['get'])
    def versiones(self, request, pk=None):
        """Obtener historial de versiones del documento."""
        documento = self.get_object()
        versiones = documento.versiones.all().order_by('-fecha_creacion')
        serializer = VersionDocumentoSerializer(versiones, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def nueva_version(self, request, pk=None):
        """Crear nueva versión del documento."""
        documento = self.get_object()
        serializer = CrearVersionSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        
        # Crear versión
        version = VersionDocumento.objects.create(
            documento=documento,
            version=data['version'],
            descripcion_cambios=data['descripcion_cambios'],
            editado_por=request.user
        )
        
        # Manejar archivo si se proporciona
        if 'archivo' in request.FILES:
            version.archivo = request.FILES['archivo']
            version.save()
        
        # Actualizar versión actual del documento
        documento.version_actual = data['version']
        documento.estado = 'revision'  # Enviar a revisión
        documento.save()
        
        logger.info(f"Nueva versión {data['version']} creada para documento {documento.codigo} por {request.user.email}")
        
        return Response(VersionDocumentoSerializer(version).data, status=status.HTTP_201_CREATED)
    
    @action(detail=True, methods=['post'])
    def aprobar(self, request, pk=None):
        """Aprobar documento y marcarlo como vigente."""
        documento = self.get_object()
        
        documento.estado = 'vigente'
        documento.aprobado_por = request.user
        documento.fecha_aprobacion = timezone.now().date()
        documento.fecha_vigencia = timezone.now().date()
        documento.save()
        
        # Aprobar última versión
        ultima_version = documento.versiones.first()
        if ultima_version:
            ultima_version.aprobado = True
            ultima_version.aprobado_por = request.user
            ultima_version.fecha_aprobacion = timezone.now()
            ultima_version.save()
        
        logger.info(f"Documento {documento.codigo} aprobado por {request.user.email}")
        
        return Response({
            'detail': 'Documento aprobado exitosamente',
            'documento': DocumentoInstitucionalSerializer(documento).data
        })
    
    @action(detail=True, methods=['post'])
    def asignar_departamentos(self, request, pk=None):
        """Asignar documento a unidades organizacionales (departamentos) específicos."""
        documento = self.get_object()
        serializer = AsignarDepartamentosSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        asignaciones_creadas = 0
        
        for unidad_id in data['departamento_ids']:
            try:
                unidad = UnidadOrganizacional.objects.get(pk=unidad_id)
                PoliticaDepartamento.objects.update_or_create(
                    documento=documento,
                    unidad=unidad,
                    defaults={
                        'obligatorio': data.get('obligatorio', True),
                        'fecha_limite_aceptacion': data.get('fecha_limite'),
                        'notificar_empleados': data.get('notificar', True),
                        'asignado_por': request.user,
                        'activo': True
                    }
                )
                asignaciones_creadas += 1
            except UnidadOrganizacional.DoesNotExist:
                continue
        
        # Actualizar alcance del documento
        documento.alcance = 'departamento'
        documento.save()
        
        logger.info(f"Documento {documento.codigo} asignado a {asignaciones_creadas} unidades por {request.user.email}")
        
        return Response({
            'detail': f'Documento asignado a {asignaciones_creadas} unidades',
            'documento': DocumentoInstitucionalSerializer(documento).data
        })
    
    @action(detail=True, methods=['get'])
    def departamentos_asignados(self, request, pk=None):
        """Ver unidades organizacionales asignadas a este documento."""
        documento = self.get_object()
        asignaciones = PoliticaDepartamento.objects.filter(
            documento=documento, activo=True
        ).select_related('unidad')
        
        return Response(PoliticaDepartamentoSerializer(asignaciones, many=True).data)
    
    @action(detail=True, methods=['get'])
    def aceptaciones(self, request, pk=None):
        """Ver estado de aceptaciones del documento."""
        documento = self.get_object()
        aceptaciones = AceptacionDocumento.objects.filter(
            documento=documento
        ).select_related('empleado')
        
        total = aceptaciones.count()
        aceptados = aceptaciones.filter(aceptado=True).count()
        pendientes = total - aceptados
        
        return Response({
            'total': total,
            'aceptados': aceptados,
            'pendientes': pendientes,
            'porcentaje': round(aceptados / max(total, 1) * 100, 2),
            'aceptaciones': AceptacionDocumentoSerializer(aceptaciones, many=True).data
        })
    
    @action(detail=False, methods=['get'])
    def tipos(self, request):
        """Obtener tipos de documentos disponibles."""
        return Response([
            {'codigo': t[0], 'nombre': t[1]}
            for t in DocumentoInstitucional.TIPO_CHOICES
        ])
    
    @action(detail=False, methods=['get'])
    def estados(self, request):
        """Obtener estados de documentos disponibles."""
        return Response([
            {'codigo': e[0], 'nombre': e[1]}
            for e in DocumentoInstitucional.ESTADO_CHOICES
        ])
    
    @action(detail=False, methods=['get'])
    def resumen(self, request):
        """Resumen de documentos institucionales."""
        qs = self.get_queryset()
        
        return Response({
            'total': qs.count(),
            'vigentes': qs.filter(estado='vigente').count(),
            'en_revision': qs.filter(estado='revision').count(),
            'borradores': qs.filter(estado='borrador').count(),
            'por_tipo': list(qs.values('tipo').annotate(count=Count('id'))),
            'por_estado': list(qs.values('estado').annotate(count=Count('id'))),
            'requieren_revision': qs.filter(
                fecha_revision__lte=timezone.now().date()
            ).count()
        })


class PoliticaDepartamentoViewSet(viewsets.ModelViewSet):
    """ViewSet para asignación de políticas a unidades organizacionales."""
    queryset = PoliticaDepartamento.objects.all()
    serializer_class = PoliticaDepartamentoSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('documento', 'unidad', 'asignado_por')
        
        unidad_id = self.request.query_params.get('unidad')
        documento_id = self.request.query_params.get('documento')
        
        if unidad_id:
            qs = qs.filter(unidad_id=unidad_id)
        if documento_id:
            qs = qs.filter(documento_id=documento_id)
        
        return qs.filter(activo=True)
    
    def perform_create(self, serializer):
        serializer.save(asignado_por=self.request.user)


class AceptacionDocumentoViewSet(viewsets.ModelViewSet):
    """ViewSet para aceptaciones de documentos por empleados."""
    queryset = AceptacionDocumento.objects.all()
    serializer_class = AceptacionDocumentoSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('documento', 'empleado')
        
        # Si es empleado, solo ver sus propias aceptaciones
        try:
            empleado = Empleado.objects.get(usuario=user)
            es_admin = user.roles.filter(
                nombre__in=[Role.ROLE_SUPERADMIN, Role.ROLE_ADMIN_RRHH]
            ).exists()
            if not es_admin:
                qs = qs.filter(empleado=empleado)
        except Empleado.DoesNotExist:
            pass
        
        return qs
    
    @action(detail=True, methods=['post'])
    def aceptar(self, request, pk=None):
        """Aceptar un documento."""
        aceptacion = self.get_object()
        
        aceptacion.aceptado = True
        aceptacion.fecha_aceptacion = timezone.now()
        aceptacion.ip_aceptacion = request.META.get('REMOTE_ADDR')
        aceptacion.comentarios = request.data.get('comentarios', '')
        aceptacion.save()
        
        logger.info(f"Documento {aceptacion.documento.codigo} aceptado por empleado {aceptacion.empleado}")
        
        return Response({
            'detail': 'Documento aceptado exitosamente',
            'aceptacion': AceptacionDocumentoSerializer(aceptacion).data
        })
    
    @action(detail=False, methods=['get'])
    def mis_pendientes(self, request):
        """Ver documentos pendientes de aceptar del empleado actual."""
        try:
            empleado = Empleado.objects.get(usuario=request.user)
            pendientes = AceptacionDocumento.objects.filter(
                empleado=empleado,
                aceptado=False
            ).select_related('documento')
            
            return Response(AceptacionDocumentoSerializer(pendientes, many=True).data)
        except Empleado.DoesNotExist:
            return Response([])


class CumplimientoDocumentalViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet para reportes de cumplimiento documental."""
    queryset = CumplimientoDocumental.objects.all()
    serializer_class = CumplimientoDocumentalSerializer
    permission_classes = [IsSuperAdminOrEmpresaAdmin]
    
    def get_queryset(self):
        user = self.request.user
        qs = super().get_queryset().select_related('unidad', 'generado_por')
        
        # Filtrar por empresa
        es_superadmin = user.roles.filter(nombre=Role.ROLE_SUPERADMIN).exists()
        if not es_superadmin and user.empresa_id:
            qs = qs.filter(empresa_id=user.empresa_id)
        
        unidad_id = self.request.query_params.get('unidad')
        periodo = self.request.query_params.get('periodo')
        
        if unidad_id:
            qs = qs.filter(unidad_id=unidad_id)
        if periodo:
            qs = qs.filter(periodo=periodo)
        
        return qs.order_by('-periodo', 'unidad__nombre')
    
    @action(detail=False, methods=['post'])
    def generar(self, request):
        """Generar reporte de cumplimiento para una unidad organizacional."""
        serializer = GenerarReporteCumplimientoSerializer(data=request.data)
        
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        
        data = serializer.validated_data
        periodo = data.get('periodo') or timezone.now().strftime('%Y-%m')
        
        # Obtener unidades a procesar
        if data.get('unidad_id'):
            unidades = UnidadOrganizacional.objects.filter(pk=data['unidad_id'])
        else:
            user = request.user
            if user.empresa_id:
                unidades = UnidadOrganizacional.objects.filter(empresa_id=user.empresa_id)
            else:
                unidades = UnidadOrganizacional.objects.all()
        
        reportes = []
        
        for unidad in unidades:
            # Contar políticas asignadas a la unidad
            politicas = PoliticaDepartamento.objects.filter(
                unidad=unidad, activo=True
            )
            
            total_docs = politicas.count()
            docs_obligatorios = politicas.filter(obligatorio=True).count()
            
            # Contar empleados de la unidad
            empleados = Empleado.objects.filter(
                unidad_organizacional=unidad, activo=True
            )
            total_empleados = empleados.count()
            
            # Calcular aceptaciones requeridas y completadas
            aceptaciones_requeridas = total_docs * total_empleados
            aceptaciones_completadas = AceptacionDocumento.objects.filter(
                documento__asignaciones_departamento__unidad=unidad,
                empleado__in=empleados,
                aceptado=True
            ).count()
            
            porcentaje = round(
                aceptaciones_completadas / max(aceptaciones_requeridas, 1) * 100, 2
            )
            
            # Crear o actualizar reporte
            reporte, created = CumplimientoDocumental.objects.update_or_create(
                unidad=unidad,
                periodo=periodo,
                defaults={
                    'empresa': unidad.empresa,
                    'total_documentos': total_docs,
                    'documentos_obligatorios': docs_obligatorios,
                    'total_empleados': total_empleados,
                    'aceptaciones_requeridas': aceptaciones_requeridas,
                    'aceptaciones_completadas': aceptaciones_completadas,
                    'porcentaje_cumplimiento': porcentaje,
                    'generado_por': request.user
                }
            )
            reportes.append(reporte)
        
        logger.info(f"Reportes de cumplimiento generados para {len(reportes)} unidades por {request.user.email}")
        
        return Response({
            'detail': f'Reportes generados para {len(reportes)} unidades',
            'periodo': periodo,
            'reportes': CumplimientoDocumentalSerializer(reportes, many=True).data
        })
    
    @action(detail=False, methods=['get'])
    def resumen_empresa(self, request):
        """Resumen de cumplimiento por empresa."""
        user = request.user
        periodo = request.query_params.get('periodo') or timezone.now().strftime('%Y-%m')
        
        qs = self.get_queryset().filter(periodo=periodo)
        
        if not qs.exists():
            return Response({
                'periodo': periodo,
                'mensaje': 'No hay reportes para este período. Genere los reportes primero.',
                'departamentos': []
            })
        
        # Calcular promedios
        total_deptos = qs.count()
        promedio_cumplimiento = sum(r.porcentaje_cumplimiento for r in qs) / max(total_deptos, 1)
        
        return Response({
            'periodo': periodo,
            'total_departamentos': total_deptos,
            'promedio_cumplimiento': round(promedio_cumplimiento, 2),
            'departamentos_100': qs.filter(porcentaje_cumplimiento=100).count(),
            'departamentos_bajo_50': qs.filter(porcentaje_cumplimiento__lt=50).count(),
            'detalle': CumplimientoDocumentalSerializer(qs, many=True).data
        })
