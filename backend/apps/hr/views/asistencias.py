import os
import uuid
from django.conf import settings
from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.parsers import MultiPartParser, FormParser
from apps.hr.models import EventoAsistencia, Empleado, TipoEventoAsistencia, FuenteMarcacion, Turno, JornadaCalculada
from apps.hr.serializers.asistencia_movil import AsistenciaEntradaSerializer, AsistenciaSalidaSerializer
from apps.hr.serializers.asistencia import TurnoSerializer

class TurnoViewSet(viewsets.ModelViewSet):
    """
    CRUD completo para los turnos/horarios de la empresa.
    """
    serializer_class = TurnoSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Filtrar siempre por la empresa del usuario logueado
        empresa_id = getattr(self.request.user, 'empresa_id', None)
        if not empresa_id:
            return Turno.objects.none()
        return Turno.objects.filter(empresa_id=empresa_id)

    def perform_create(self, serializer):
        # Asegurar que se asigne la empresa del usuario
        serializer.save(empresa_id=self.request.user.empresa_id)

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

    def _save_photo(self, photo_file, empleado):
        """Guarda la foto en una estructura de carpetas por empleado."""
        # Estructura: media/asistencias/{empleado_id}/
        folder_name = str(empleado.id)
        relative_dir = os.path.join('asistencias', folder_name)
        full_dir = os.path.join(settings.MEDIA_ROOT, relative_dir)
        
        os.makedirs(full_dir, exist_ok=True)

        # Nombre único: asistencia_FECHA.jpg
        ext = os.path.splitext(photo_file.name)[1] or '.jpg'
        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        filename = f"asistencia_{timestamp}_{uuid.uuid4().hex[:6]}{ext}"
        
        # Guardado físico
        relative_path = os.path.join(relative_dir, filename).replace('\\', '/')
        full_path = os.path.join(full_dir, filename)
        
        with open(full_path, 'wb+') as destination:
            for chunk in photo_file.chunks():
                destination.write(chunk)
        
        return relative_path

    @action(detail=False, methods=['post'], url_path='registrar')
    def registrar_asistencia(self, request):
        """
        Endpoint unificado para registrar entrada o salida con foto y coordenadas GPS.
        """
        try:
            if 'foto' not in request.FILES:
                return Response({"error": "La foto es obligatoria"}, status=status.HTTP_400_BAD_REQUEST)
            
            foto = request.FILES['foto']
            data = request.data
            
            # 1. Obtención de Empleado
            emp_id = data.get('employee_id')
            empleado = self._get_empleado(request, emp_id)
            
            if not empleado:
                return Response({"error": "Empleado no encontrado o no tiene permisos para esta empresa."}, status=status.HTTP_404_NOT_FOUND)

            # 2. Manejo de Fecha/Hora Robustamente
            from django.utils.dateparse import parse_datetime
            from django.utils.timezone import is_aware, make_aware, get_current_timezone
            
            fecha_registro = data.get('fecha_hora')
            if fecha_registro:
                try:
                    fecha_final = parse_datetime(fecha_registro)
                    if not fecha_final:
                        fecha_final = timezone.now()
                    elif not is_aware(fecha_final):
                        fecha_final = make_aware(fecha_final, get_current_timezone())
                except Exception as e:
                    fecha_final = timezone.now()
            else:
                fecha_final = timezone.now()

            # 3. Coordenadas GPS con validación Decimal
            def to_decimal(val):
                if val in [None, '', 'null', 'undefined', 0, '0', '0.0']:
                    return None
                try:
                    from decimal import Decimal
                    return Decimal(str(val))
                except:
                    return None

            lat = to_decimal(data.get('gps_lat'))
            lng = to_decimal(data.get('gps_lng'))

            # --- [NUEVA VALIDACIÓN GEOFENCING] ---
            # Si el empleado tiene una sucursal con GPS o geocerca, validamos
            if lat is not None and lng is not None:
                try:
                    sucursal = empleado.sucursal
                    # Forzamos validación de geocerca si está disponible
                    # Nota: esta_dentro_del_rango retorna True si no hay GPS configurado en la sede
                    if not sucursal.esta_dentro_del_rango(float(lat), float(lng)):
                        return Response({
                            "error": "Fuera de ubicación permitida",
                            "mensaje": f"Ubicación actual ({lat}, {lng}) fuera del rango de la sede {sucursal.nombre}.",
                            "codigo": "LOCATION_ERROR"
                        }, status=status.HTTP_403_FORBIDDEN)
                except Exception as e:
                    print(f"Error en validación geofencing: {e}")
            # --------------------------------------

            # 4. Determinación de Tipo (Entrada/Salida)
            ultimo_evento = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el').first()
            tipo = TipoEventoAsistencia.CHECK_IN
            if ultimo_evento and ultimo_evento.tipo == TipoEventoAsistencia.CHECK_IN:
                tipo = TipoEventoAsistencia.CHECK_OUT

            lat = to_decimal(data.get('gps_lat'))
            lng = to_decimal(data.get('gps_lng'))

            # 5. Guardar Foto con estructura física
            foto_path = self._save_photo(foto, empleado)

            # 6. Guardar en Base de Datos
            evento = EventoAsistencia.objects.create(
                empresa_id=empleado.empresa_id,
                empleado=empleado,
                tipo=tipo,
                registrado_el=fecha_final,
                fuente=FuenteMarcacion.APP,
                gps_lat=lat,
                gps_lng=lng,
                foto=foto_path,
                foto_url=f"{settings.MEDIA_URL}{foto_path}",
                dentro_geocerca=True
            )

            # 7. Disparar actualización de JornadaCalculada (Sincronización para el Dashboard de Administración)
            try:
                # IMPORTANTE: Usar la fecha local del empleado/empresa para la jornada
                # Si no usamos localtime, a las 8 PM en Ecuador ya es Mañana en UTC.
                from django.utils.timezone import localtime
                fecha_local = localtime(evento.registrado_el).date()
                JornadaCalculada.actualizar_jornada(empleado, fecha_local)
            except Exception as ex_jor:
                print(f"Error actualizando jornada: {ex_jor}")

            return Response({
                "message": f"Registro de {tipo} exitoso",
                "id": str(evento.id),
                "tipo": tipo,
                "registrado_el": evento.registrado_el.isoformat(),
                "foto_url": evento.foto_url,
                "coordenadas": f"{lat},{lng}" if lat else "No disponible"
            }, status=status.HTTP_201_CREATED)
            
        except Exception as e:
            import traceback
            error_msg = traceback.format_exc()
            print(error_msg)
            return Response({"error": str(e), "trace": error_msg[:200]}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    @action(detail=False, methods=['get'], url_path='descargar-reporte')
    def descargar_reporte(self, request):
        """Genera un CSV con el historial completo del empleado."""
        import csv
        from django.http import HttpResponse
        
        emp_id = request.query_params.get('employee_id')
        empleado = self._get_empleado(request, emp_id)
        
        if not empleado:
            return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        response = HttpResponse(content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="asistencia_{empleado.codigo_empleado}.csv"'
        
        writer = csv.writer(response)
        writer.writerow(['Fecha', 'Tipo', 'Hora', 'Fuente', 'Latitud', 'Longitud', 'Foto URL'])
        
        eventos = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el')
        for ev in eventos:
            writer.writerow([
                ev.registrado_el.strftime('%Y-%m-%d'),
                ev.tipo,
                ev.registrado_el.strftime('%H:%M:%S'),
                ev.fuente,
                ev.gps_lat,
                ev.gps_lng,
                ev.foto_url
            ])
            
        return response

    @action(detail=False, methods=['get'], url_path='historial-reciente')
    def historial_reciente(self, request):
        """
        Retorna los últimos 5 registros de asistencia procesados con ISO datetime completo.
        """
        emp_id = request.query_params.get('employee_id')
        empleado = self._get_empleado(request, emp_id)
        
        if not empleado:
            return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        eventos = EventoAsistencia.objects.filter(empleado=empleado).order_by('registrado_el')
        
        rows = []
        current_entry = None
        
        for ev in eventos:
            from django.utils.timezone import localtime
            ev_local = localtime(ev.registrado_el)
            
            if ev.tipo == TipoEventoAsistencia.CHECK_IN:
                if current_entry:
                    rows.append({
                        "fecha": localtime(current_entry.registrado_el).date().isoformat(),
                        "hora_entrada": localtime(current_entry.registrado_el).isoformat(),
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
                        "fecha": localtime(current_entry.registrado_el).date().isoformat(),
                        "hora_entrada": localtime(current_entry.registrado_el).isoformat(),
                        "hora_salida": localtime(ev.registrado_el).isoformat(),
                        "horas_trabajadas": round(hours, 2),
                        "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                        "tipo": "Completado"
                    })
                    current_entry = None
        
        if current_entry:
            rows.append({
                "fecha": localtime(current_entry.registrado_el).date().isoformat(),
                "hora_entrada": localtime(current_entry.registrado_el).isoformat(),
                "hora_salida": "Activo",
                "horas_trabajadas": None,
                "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                "tipo": "En curso"
            })
        
        rows.sort(key=lambda x: x['fecha'], reverse=True)
        return Response(rows[:5], status=status.HTTP_200_OK)

        promedio_horas = (total_horas / conteo_jornadas) if conteo_jornadas > 0 else 0
        puntualidad_pct = ((total_entradas - tardanzas) / total_entradas * 100) if total_entradas > 0 else 100

        return Response({
            "total_dias": dias_trabajados,
            "promedio_horas": round(promedio_horas, 1),
            "puntualidad_pct": round(puntualidad_pct, 1),
            "tardanzas_count": tardanzas,
            "total_eventos_mes": eventos.count()
        })
