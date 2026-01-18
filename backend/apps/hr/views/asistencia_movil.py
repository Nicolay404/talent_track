from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import ValidationError
from django.utils import timezone
from apps.hr.models import EventoAsistencia, Empleado, TipoEventoAsistencia, FuenteMarcacion
from apps.hr.serializers.asistencia_movil import AsistenciaEntradaSerializer, AsistenciaSalidaSerializer, HistorialRecienteSerializer
from django.core.files.base import ContentFile
import base64
import uuid

class AsistenciaMovilViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def get_empleado(self, request):
        # Asumiendo que el usuario logueado tiene un empleado asociado
        try:
           # Ajustar según como se relacione User con Empleado en tu sistema
           # Si el token tiene employee_id o se busca por email
           user = request.user
           # Ejemplo: buscar por email o relación directa
           empleado = Empleado.objects.get(email=user.email) 
           return empleado
        except Empleado.DoesNotExist:
            raise ValidationError("Empleado no encontrado para el usuario actual.")

    @action(detail=False, methods=['post'], url_path='entrada')
    def registrar_entrada(self, request):
        serializer = AsistenciaEntradaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        
        # Validar empleado del token vs data (opcional seguridad extra)
        # empleado = self.get_empleado(request) 
        # Si usamos el ID enviado:
        try:
            if 'employee_id' in data and data['employee_id'] != 0:
                 empleado = Empleado.objects.get(id=data['employee_id'])
            else:
                 # Fallback al usuario logueado
                 empleado = Empleado.objects.get(email=request.user.email)
        except Empleado.DoesNotExist:
             return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)

        # Validar no doble entrada sin salida
        ultimo_evento = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el').first()
        if ultimo_evento and ultimo_evento.tipo == TipoEventoAsistencia.CHECK_IN:
             return Response({"error": "Ya tienes una entrada registrada sin salida."}, status=status.HTTP_400_BAD_REQUEST)

        # Crear evento
        EventoAsistencia.objects.create(
            empresa_id=empleado.empresa_id, # Asumimos mismo tenant
            empleado=empleado,
            tipo=TipoEventoAsistencia.CHECK_IN,
            registrado_el=timezone.now(), # Usar hora servidor
            fuente=FuenteMarcacion.APP,
            gps_lat=data.get('gps_lat'),
            gps_lng=data.get('gps_lng'),
            # La imagen se guardaria si el modelo tuviera campo, por ahora simulado o extendemos modelo
            # imagen=data['imagen'] 
        )

        return Response({"message": "Entrada registrada correctamente"}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['post'], url_path='salida') 
    def registrar_salida(self, request):
        serializer = AsistenciaSalidaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        try:
            if 'employee_id' in data and data['employee_id'] != 0:
                 empleado = Empleado.objects.get(id=data['employee_id'])
            else:
                 # Fallback al usuario logueado
                 empleado = Empleado.objects.get(email=request.user.email)
        except Empleado.DoesNotExist:
             return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
        ultimo_evento = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el').first()
        if not ultimo_evento or ultimo_evento.tipo != TipoEventoAsistencia.CHECK_IN:
             return Response({"error": "No hay una entrada activa para registrar salida."}, status=status.HTTP_400_BAD_REQUEST)

        EventoAsistencia.objects.create(
            empresa_id=empleado.empresa_id,
            empleado=empleado,
            tipo=TipoEventoAsistencia.CHECK_OUT,
            registrado_el=timezone.now(),
            fuente=FuenteMarcacion.APP,
            gps_lat=data.get('gps_lat'),
            gps_lng=data.get('gps_lng'),
        )
        
        return Response({"message": "Salida registrada correctamente"}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'], url_path='historial-reciente')
    def historial_reciente(self, request):
        try:
            employee_id = request.query_params.get('employee_id')
            
            if employee_id and employee_id != '0' and employee_id != 'undefined':
                 empleado = Empleado.objects.get(id=employee_id)
            else:
                 # Fallback: intentar obtener empleado del usuario autenticado
                 try:
                    # Suponiendo que el usuario tiene 'empleado' o buscamos por email
                    empleado = Empleado.objects.get(email=request.user.email)
                 except Empleado.DoesNotExist:
                     return Response({"error": "Empleado no encontrado para el usuario actual"}, status=status.HTTP_404_NOT_FOUND)
            
            # Obtener ultimos n eventos
            eventos = EventoAsistencia.objects.filter(empleado=empleado).order_by('-registrado_el')[:20]
            
            historial = []
            # Logica simple para agrupar pareados CHECK_IN / CHECK_OUT o mostrarlos raw
            # El requerimiento pide: Fecha, Hora entrada, Hora salida, Horas trabajadas
            # Esto implica procesar los eventos para reconstruir sesiones.
            
            # Algoritmo simplificado: buscar pares CheckIn -> CheckOut
            # Dado que pueden estar desordenados si alguien olvidó marcar, mostraremos eventos procesados
            
            # Una mejor aproximación para "Historial Reciente" en UI móvil suele ser lista de dias
            # pero aqui piden tabla con entrada/salida.
            
            # Vamos a iterar y emparejar.
            processed_events = []
            # Ordenar cronologico para procesar
            eventos_cron = EventoAsistencia.objects.filter(empleado=empleado).order_by('registrado_el')
            
            # Este procesamiento idealmente debe ser un servicio de dominio, lo hago aqui rapido
            current_entry = None
            
            rows = []
            for ev in eventos_cron:
                if ev.tipo == TipoEventoAsistencia.CHECK_IN:
                    if current_entry:
                        # Cerrar anterior incompleta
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
                        # Par completo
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
                    else:
                        # Salida sin entrada (huérfana)
                         pass 
            
            if current_entry:
                 rows.append({
                    "fecha": current_entry.registrado_el.date(),
                    "hora_entrada": current_entry.registrado_el.time(),
                    "hora_salida": None,
                    "horas_trabajadas": None,
                    "ubicacion": f"{current_entry.gps_lat},{current_entry.gps_lng}" if current_entry.gps_lat else "N/A",
                    "tipo": "En curso"
                })
            
            # Ordenar descendente
            rows.sort(key=lambda x: (x['fecha']), reverse=True) # Sort by date desc
            
            # Limitar a los últimos 5 para "Historial Reciente"
            recent_rows = rows[:5]
            
            return Response(recent_rows, status=status.HTTP_200_OK)

        except Empleado.DoesNotExist:
             return Response({"error": "Empleado no encontrado"}, status=status.HTTP_404_NOT_FOUND)
