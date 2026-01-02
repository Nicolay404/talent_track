"""
Constantes del proyecto TalentTrack.

Centraliza todos los valores constantes en un solo lugar.

BENEFICIOS:
- Fácil de mantener: cambias en un solo lugar
- Evita errores de tipeo
- Autodocumentado
- Facilita traducciones y cambios futuros
"""

# =============================================================================
# ROLES DEL SISTEMA
# =============================================================================
class Roles:
    """Roles disponibles en el sistema."""
    SUPERADMIN = 'SUPERADMIN'
    ADMIN_RRHH = 'ADMIN_RRHH'
    MANAGER = 'MANAGER'
    EMPLEADO = 'EMPLEADO'
    AUDITOR = 'AUDITOR'
    
    TODOS = [
        SUPERADMIN,
        ADMIN_RRHH,
        MANAGER,
        EMPLEADO,
        AUDITOR,
    ]
    
    # Descripción de cada rol
    DESCRIPCIONES = {
        SUPERADMIN: 'Administrador del sistema',
        ADMIN_RRHH: 'Administrador de Recursos Humanos',
        MANAGER: 'Gerente de equipo',
        EMPLEADO: 'Empleado',
        AUDITOR: 'Auditor (solo lectura)',
    }


# =============================================================================
# ESTADOS
# =============================================================================
class EstadosUsuario:
    """Estados posibles de un usuario."""
    ACTIVO = 'ACTIVO'
    INACTIVO = 'INACTIVO'
    SUSPENDIDO = 'SUSPENDIDO'
    PENDIENTE = 'PENDIENTE'
    
    CHOICES = [
        (ACTIVO, 'Activo'),
        (INACTIVO, 'Inactivo'),
        (SUSPENDIDO, 'Suspendido'),
        (PENDIENTE, 'Pendiente de activación'),
    ]


class EstadosEmpresa:
    """Estados posibles de una empresa."""
    ACTIVA = 'ACTIVA'
    INACTIVA = 'INACTIVA'
    SUSPENDIDA = 'SUSPENDIDA'
    PRUEBA = 'PRUEBA'
    
    CHOICES = [
        (ACTIVA, 'Activa'),
        (INACTIVA, 'Inactiva'),
        (SUSPENDIDA, 'Suspendida'),
        (PRUEBA, 'En período de prueba'),
    ]


class EstadosSolicitud:
    """Estados de solicitudes (permisos, vacaciones, etc.)."""
    PENDIENTE = 'PENDIENTE'
    APROBADA = 'APROBADA'
    RECHAZADA = 'RECHAZADA'
    CANCELADA = 'CANCELADA'
    
    CHOICES = [
        (PENDIENTE, 'Pendiente'),
        (APROBADA, 'Aprobada'),
        (RECHAZADA, 'Rechazada'),
        (CANCELADA, 'Cancelada'),
    ]


class TiposDocumento:
    """Tipos de documentos del sistema."""
    CONTRATO = 'CONTRATO'
    NOMINA = 'NOMINA'
    CERTIFICADO = 'CERTIFICADO'
    MANUAL = 'MANUAL'
    POLITICA = 'POLITICA'
    OTRO = 'OTRO'
    
    CHOICES = [
        (CONTRATO, 'Contrato'),
        (NOMINA, 'Nómina'),
        (CERTIFICADO, 'Certificado'),
        (MANUAL, 'Manual'),
        (POLITICA, 'Política'),
        (OTRO, 'Otro'),
    ]


# =============================================================================
# CONFIGURACIÓN DE NEGOCIO
# =============================================================================
class ConfiguracionNegocio:
    """Configuración de reglas de negocio."""
    
    # Asistencia
    MINUTOS_TOLERANCIA_ENTRADA = 15  # Minutos de tolerancia para marcar entrada
    MINUTOS_TOLERANCIA_SALIDA = 15
    HORA_ENTRADA_ESTANDAR = 8  # 8:00 AM
    HORA_SALIDA_ESTANDAR = 17  # 5:00 PM
    
    # Vacaciones
    DIAS_VACACIONES_ANUALES = 15  # Días de vacaciones por año
    DIAS_MINIMOS_AVISO_VACACIONES = 7  # Días de anticipación para solicitar
    
    # Permisos
    DIAS_PERMISO_ENFERMEDAD_ANUALES = 5
    HORAS_PERMISO_PERSONAL_MENSUALES = 4
    
    # Documentos
    TAMANIO_MAXIMO_ARCHIVO_MB = 10  # Tamaño máximo de archivos en MB
    EXTENSIONES_PERMITIDAS = ['.pdf', '.doc', '.docx', '.jpg', '.png']
    
    # Paginación
    ITEMS_POR_PAGINA = 20
    ITEMS_POR_PAGINA_REPORTES = 50


# =============================================================================
# MENSAJES DEL SISTEMA
# =============================================================================
class Mensajes:
    """Mensajes estandarizados del sistema."""
    
    # Éxito
    CREADO_EXITOSAMENTE = "Registro creado exitosamente."
    ACTUALIZADO_EXITOSAMENTE = "Registro actualizado exitosamente."
    ELIMINADO_EXITOSAMENTE = "Registro eliminado exitosamente."
    
    # Errores
    NO_ENCONTRADO = "Registro no encontrado."
    NO_AUTORIZADO = "No tiene permisos para realizar esta acción."
    DATOS_INVALIDOS = "Los datos proporcionados son inválidos."
    EMPRESA_REQUERIDA = "Debe tener una empresa asignada."
    
    # Validaciones
    FECHA_INVALIDA = "El rango de fechas no es válido."
    EMAIL_DUPLICADO = "Ya existe un usuario con este email."
    USUARIO_INACTIVO = "El usuario está inactivo."


# =============================================================================
# CONFIGURACIÓN DE API
# =============================================================================
class ConfiguracionAPI:
    """Configuración de la API REST."""
    
    # Rate limiting (peticiones por hora)
    RATE_LIMIT_ANONIMO = 100
    RATE_LIMIT_AUTENTICADO = 1000
    RATE_LIMIT_SUPERADMIN = 5000
    
    # Timeouts
    TIMEOUT_CACHE_SEGUNDOS = 300  # 5 minutos
    TIMEOUT_SESSION_DIAS = 7
    
    # Headers personalizados
    HEADER_ROL_ACTIVO = 'X-Active-Role'
    HEADER_EMPRESA = 'X-Company-Id'
