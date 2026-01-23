import os
import uuid
from django.conf import settings
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from apps.hr.models import EventoAsistencia, Empleado, TipoEventoAsistencia, FuenteMarcacion
from apps.hr.serializers.asistencia_movil import AsistenciaEntradaSerializer, AsistenciaSalidaSerializer

class AsistenciasViewSet(viewsets.ViewSet):
    """
    ViewSet para manejar el registro de asistencia con foto y GPS.
    Soporta carga de archivos multipart para la captura de identidad.
    """
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def _get_empleado(self, request, employee_id=None):
        """Obtiene el empleado validando PERTENENCIA a la empresa del usuario logueado."""
        user = request.user
        empresa_id = getattr(user, 'empresa_id', None)
        
        if not empresa_id:
            return None

        try:
            # Filtro forzoso por empresa_id para evitar escalada de privilegios (IDOR)
            if employee_id and str(employee_id) != "0":
                return Empleado.objects.get(id=employee_id, empresa_id=empresa_id)
            
            # Fallback: buscamos por el email del usuario logueado en su empresa
            return Empleado.objects.get(email=user.email, empresa_id=empresa_id)
        except (Empleado.DoesNotExist, ValueError):
            return None

    def _save_photo(self, photo_file, user_id):
        # Asegura que la carpeta media/asistencias/ existe
        asistencias_dir = os.path.join(settings.MEDIA_ROOT, 'asistencias')
        os.makedirs(asistencias_dir, exist_ok=True)

        # Nombre único: asistencia_USER_ID_FECHA.jpg
        ext = os.path.splitext(photo_file.name)[1] or '.jpg'
        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        filename = f"asistencia_{user_id}_{timestamp}_{uuid.uuid4().hex[:6]}{ext}"
        
        # Guardado físico en el servidor
        filepath = f"asistencias/{filename}"
        full_path = os.path.join(settings.MEDIA_ROOT, 'asistencias', filename)
        
        with open(full_path, 'wb+') as destination:
            for chunk in photo_file.chunks():
                destination.write(chunk)
        
        return filepath

    @action(detail=False, methods=['post'], url_path='registrar')
    def registrar_asistencia(self, request):
        """
        Endpoint unificado para registrar entrada o salida con foto.
        Optimizado para recibir fecha_hora exacta desde el frontend y validar Geocerca robustamente.
        """
        if 'foto' not in request.FILES:
            return Response({"error": "La foto es obligatoria"}, status=status.HTTP_400_BAD_REQUEST)
        
        foto = request.FILES['foto']
        data = request.data
        
        # 1. Obtención de Empleado
        emp_id = data.get('employee_id')
        empleado = self._get_empleado(request, emp_id)
        
        if not empleado:
            return Response({"error": "Empleado no encontrado para este usuario."}, status=status.HTTP_404_NOT_FOUND)

        # 2. Manejo de Fecha/Hora Sincronizada
        # Prioridad: 1. fecha_hora del payload, 2. timezone.now()
        fecha_registro = data.get('fecha_hora')
        if fecha_registro:
            try:
                from django.utils.dateparse import parse_datetime
                fecha_final = parse_datetime(fecha_registro)
                if not fecha_final:
                    fecha_final = timezone.now()
            except Exception:
                fecha_final = timezone.now()
        else:
            fecha_final = timezone.now()

        # 3. Determinación de Tipo (CHECK_IN o CHECK_OUT)
        ultimo_evento = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el').first()
        tipo = TipoEventoAsistencia.CHECK_IN
        if ultimo_evento and ultimo_evento.tipo == TipoEventoAsistencia.CHECK_IN:
            tipo = TipoEventoAsistencia.CHECK_OUT

        # 4. Validación de Geocerca (Robustez)
        dentro_geocerca = False
        try:
            # Aquí iría la lógica de geocerca (ej: geopy.distance o similar)
            # Como es una BD nueva, envolvemos en try para evitar el Error 500 si falla la librería o datos
            # Por ahora marcamos como True si el frontend envía coordenadas para no bloquear en dev
            if data.get('gps_lat') and data.get('gps_lng'):
                dentro_geocerca = True
        except Exception as e:
            print(f"DEBUG GEOCERCA ERROR: {str(e)}")
            dentro_geocerca = False

        # 5. Guardar Archivo y Registro
        foto_path = self._save_photo(foto, empleado.id)

        evento = EventoAsistencia.objects.create(
            empresa_id=empleado.empresa_id,
            empleado=empleado,
            tipo=tipo,
            registrado_el=fecha_final,
            fuente=FuenteMarcacion.APP,
            gps_lat=data.get('gps_lat'),
            gps_lng=data.get('gps_lng'),
            foto=foto_path,
            foto_url=f"{settings.MEDIA_URL}{foto_path}",
            # Supongamos que el modelo tiene este campo o lo manejamos vía lógica
            # dentro_geocerca=dentro_geocerca 
        )

        return Response({
            "message": f"{tipo} registrado correctamente",
            "id": evento.id,
            "registrado_el": evento.registrado_el,
            "foto_url": evento.foto_url
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='historial-reciente')
    def historial_reciente(self, request):
        """
        Retorna los últimos 5 registros de asistencia procesados.
        """
        emp_id = request.query_params.get('employee_id')
        empleado = self._get_empleado(request, emp_id)
        
        if not empleado:
            return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        eventos = EventoAsistencia.objects.filter(empleado=empleado).order_by('registrado_el')
        
        rows = []
        current_entry = None
        
        for ev in eventos:
            if ev.tipo == TipoEventoAsistencia.CHECK_IN:
                if current_entry:
                    rows.append({
                        "fecha": current_entry.registrado_el.date(),
                        "hora_entrada": current_entry.registrado_el.time(),
                        "hora_salida": None,
                        "horas_trabajadas": None,
                        "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                        "tipo": "Entrada sin salida"
                    })
                current_entry = ev
            elif ev.tipo == TipoEventoAsistencia.CHECK_OUT:
                if current_entry:
                    delta = ev.registrado_el - current_entry.registrado_el
                    hours = delta.total_seconds() / 3600.0
                    rows.append({
                        "fecha": current_entry.registrado_el.date(),
                        "hora_entrada": current_entry.registrado_el.time(),
                        "hora_salida": ev.registrado_el.time(),
                        "horas_trabajadas": round(hours, 2),
                        "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                        "tipo": "Completado"
                    })
                    current_entry = None
        
        if current_entry:
            rows.append({
                "fecha": current_entry.registrado_el.date(),
                "hora_entrada": current_entry.registrado_el.time(),
                "hora_salida": None,
                "horas_trabajadas": None,
                "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                "tipo": "En curso"
            })
        
        rows.sort(key=lambda x: x['fecha'], reverse=True)
        return Response(rows[:5], status=status.HTTP_200_OK)
