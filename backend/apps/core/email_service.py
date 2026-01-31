"""
Servicio de envío de emails para TalentTrack.
Maneja notificaciones, alertas y comunicaciones masivas.
"""
import logging
from typing import List, Dict, Optional
from django.core.mail import send_mail, send_mass_mail, EmailMultiAlternatives
from django.conf import settings
from django.template import Template, Context
from django.utils import timezone

logger = logging.getLogger('apps.core')


class EmailService:
    """Servicio centralizado para envío de emails."""
    
    DEFAULT_FROM_EMAIL = getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@talenttrack.com')
    
    @classmethod
    def enviar_email(
        cls,
        destinatario: str,
        asunto: str,
        mensaje_texto: str,
        mensaje_html: Optional[str] = None,
        remitente: Optional[str] = None
    ) -> bool:
        """
        Envía un email individual.
        
        Args:
            destinatario: Email del destinatario
            asunto: Asunto del email
            mensaje_texto: Contenido en texto plano
            mensaje_html: Contenido HTML opcional
            remitente: Email del remitente (usa default si no se especifica)
        
        Returns:
            True si se envió correctamente, False en caso contrario
        """
        try:
            from apps.core.models_extended import ConfiguracionSistema
            # Verificar si las notificaciones por email están habilitadas globalmente
            if not ConfiguracionSistema.get_value('notificaciones_email', True):
                logger.info(f"Envío de email a {destinatario} omitido (notificaciones de email desactivadas globalmente)")
                return True

            remitente = remitente or cls.DEFAULT_FROM_EMAIL
            
            if mensaje_html:
                email = EmailMultiAlternatives(
                    subject=asunto,
                    body=mensaje_texto,
                    from_email=remitente,
                    to=[destinatario]
                )
                email.attach_alternative(mensaje_html, "text/html")
                email.send()
            else:
                send_mail(
                    subject=asunto,
                    message=mensaje_texto,
                    from_email=remitente,
                    recipient_list=[destinatario],
                    fail_silently=False
                )
            
            logger.info(f"Email enviado a {destinatario}: {asunto}")
            return True
            
        except Exception as e:
            logger.error(f"Error enviando email a {destinatario}: {e}")
            return False

    @classmethod
    def send_welcome_email(cls, email: str, nombres: str, password: str, empresa_nombre: str) -> bool:
        """
        Envía email de bienvenida con credenciales iniciales.
        """
        asunto = f"Bienvenido a {empresa_nombre} - Tus credenciales de TalentTrack"
        mensaje_texto = f"""
        Hola {nombres},

        Bienvenido al equipo de {empresa_nombre}.
        Se ha creado tu cuenta en TalentTrack para la gestión de tus asistencias, nóminas y solicitudes.

        Tus credenciales de acceso son:
        - URL: https://talenttrack.app/login
        - Usuario: {email}
        - Contraseña Temporal: {password}

        Por seguridad, deberás cambiar tu contraseña en el primer inicio de sesión.

        Atentamente,
        Departamento de RRHH
        """
        
        mensaje_html = f"""
        <html>
            <body style="font-family: Arial, sans-serif; color: #333;">
                <h2 style="color: #c026d3;">¡Bienvenido a {empresa_nombre}!</h2>
                <p>Hola <strong>{nombres}</strong>,</p>
                <p>Estamos emocionados de tenerte en el equipo. Se ha configurado tu perfil en nuestra plataforma de gestión de talento.</p>
                <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; border-left: 4px solid #c026d3; margin: 20px 0;">
                    <p style="margin: 0;"><strong>Acceso a TalentTrack:</strong></p>
                    <p style="margin: 5px 0;">Usuario: {email}</p>
                    <p style="margin: 5px 0;">Contraseña Temporal: <code style="background: #fff; padding: 2px 5px; border: 1px solid #ddd;">{password}</code></p>
                </div>
                <p>Por favor, cambia tu contraseña tan pronto como ingreses.</p>
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
                <p style="font-size: 12px; color: #666;">Este es un mensaje automático, por favor no respondas a este correo.</p>
            </body>
        </html>
        """
        
        return cls.enviar_email(email, asunto, mensaje_texto, mensaje_html)
    
    @classmethod
    def enviar_emails_masivos(
        cls,
        destinatarios: List[str],
        asunto: str,
        mensaje_texto: str,
        mensaje_html: Optional[str] = None
    ) -> Dict[str, int]:
        """
        Envía emails masivos a múltiples destinatarios.
        
        Returns:
            Dict con 'enviados' y 'fallidos'
        """
        enviados = 0
        fallidos = 0
        
        for email in destinatarios:
            if cls.enviar_email(email, asunto, mensaje_texto, mensaje_html):
                enviados += 1
            else:
                fallidos += 1
        
        logger.info(f"Envío masivo completado: {enviados} enviados, {fallidos} fallidos")
        return {'enviados': enviados, 'fallidos': fallidos}
    
    @classmethod
    def enviar_desde_plantilla(
        cls,
        destinatario: str,
        plantilla,
        variables: Dict,
        idioma: str = 'es'
    ) -> bool:
        """
        Envía email usando una plantilla de la base de datos.
        
        Args:
            destinatario: Email destino
            plantilla: Objeto PlantillaEmail
            variables: Variables para reemplazar en la plantilla
            idioma: 'es' o 'en'
        """
        try:
            # Seleccionar versión del idioma
            if idioma == 'en' and plantilla.asunto_en:
                asunto = plantilla.asunto_en
                cuerpo = plantilla.cuerpo_en or plantilla.cuerpo_es
            else:
                asunto = plantilla.asunto_es
                cuerpo = plantilla.cuerpo_es
            
            # Reemplazar variables
            for var, valor in variables.items():
                asunto = asunto.replace(f'{{{{{var}}}}}', str(valor))
                cuerpo = cuerpo.replace(f'{{{{{var}}}}}', str(valor))
            
            return cls.enviar_email(destinatario, asunto, cuerpo, cuerpo)
            
        except Exception as e:
            logger.error(f"Error enviando email desde plantilla: {e}")
            return False
    
    @classmethod
    def enviar_alerta_critica(
        cls,
        emails_destino: List[str],
        alerta,
        config_alerta=None
    ) -> bool:
        """
        Envía notificación de alerta crítica.
        """
        asunto = f"[ALERTA {alerta.prioridad.upper()}] {alerta.titulo}"
        
        mensaje = f"""
ALERTA CRÍTICA DEL SISTEMA
===========================

Tipo: {alerta.get_tipo_display()}
Prioridad: {alerta.prioridad}
Fecha: {alerta.creado_el.strftime('%Y-%m-%d %H:%M:%S')}

Descripción:
{alerta.descripcion}

Detalles adicionales:
- IP: {alerta.ip or 'N/A'}
- Usuario afectado: {alerta.usuario_afectado.email if alerta.usuario_afectado else 'N/A'}

Por favor, revise el panel de administración para más información.

---
TalentTrack - Sistema de Gestión de Talento
        """
        
        resultado = cls.enviar_emails_masivos(emails_destino, asunto, mensaje)
        return resultado['enviados'] > 0


class AlertaMonitor:
    """Monitor de alertas que detecta y crea alertas críticas automáticamente."""
    
    @classmethod
    def verificar_intentos_login(cls, email: str, ip: str, exitoso: bool):
        """
        Verifica intentos de login y crea alertas si hay múltiples fallos.
        """
        from apps.users.models_extended import IntentoLogin
        from apps.core.models_extended import AlertaCritica, ConfiguracionAlerta
        
        if exitoso:
            return
        
        # Contar intentos fallidos en los últimos 15 minutos
        desde = timezone.now() - timezone.timedelta(minutes=15)
        intentos_fallidos = IntentoLogin.objects.filter(
            email=email,
            exitoso=False,
            fecha__gte=desde
        ).count()
        
        # Obtener configuración de alertas
        config = ConfiguracionAlerta.objects.filter(
            tipo_alerta='multiples_intentos',
            habilitada=True
        ).first()
        
        umbral = config.umbral if config else 3
        
        if intentos_fallidos >= umbral:
            # Crear alerta crítica
            alerta = AlertaCritica.objects.create(
                tipo='multiples_intentos',
                titulo=f'Múltiples intentos de login fallidos: {email}',
                descripcion=f'Se detectaron {intentos_fallidos} intentos de login fallidos en los últimos 15 minutos para el email {email}',
                prioridad='alta',
                ip=ip,
                detalles={
                    'email': email,
                    'intentos': intentos_fallidos,
                    'periodo_minutos': 15
                }
            )
            
            # Enviar notificación por email si está configurado
            if config and config.notificar_email and config.emails_destino:
                EmailService.enviar_alerta_critica(
                    config.emails_destino,
                    alerta,
                    config
                )

        # Regla fija de seguridad: más de 5 intentos fallidos desde la misma IP en 1 minuto
        desde_ip = timezone.now() - timezone.timedelta(minutes=1)
        intentos_ip = IntentoLogin.objects.filter(
            ip=ip,
            exitoso=False,
            fecha__gte=desde_ip,
        ).count()

        if intentos_ip > 5:
            AlertaCritica.objects.create(
                tipo='seguridad',
                titulo='Múltiples intentos de login fallidos desde la misma IP',
                descripcion=(
                    f'Se detectaron {intentos_ip} intentos de login fallidos en el último minuto '
                    f'desde la IP {ip}.'
                ),
                prioridad='alta',
                ip=ip,
                detalles={
                    'ip': ip,
                    'intentos': intentos_ip,
                    'periodo_minutos': 1,
                },
            )
    
    @classmethod
    def registrar_intento_login(cls, email: str, ip: str, exitoso: bool, user_agent: str = None, razon_fallo: str = None):
        """
        Registra un intento de login y verifica alertas.
        """
        import uuid
        from apps.users.models_extended import IntentoLogin
        
        IntentoLogin.objects.create(
            id=uuid.uuid4(),
            email=email,
            exitoso=exitoso,
            ip=ip,
            user_agent=user_agent,
            razon_fallo=razon_fallo
        )
        
        cls.verificar_intentos_login(email, ip, exitoso)
    
    @classmethod
    def crear_alerta_integracion(cls, integracion, error: str):
        """
        Crea alerta cuando una integración falla.
        """
        from apps.core.models_extended import AlertaCritica, ConfiguracionAlerta
        
        alerta = AlertaCritica.objects.create(
            empresa=integracion.empresa,
            tipo='integracion_caida',
            titulo=f'Integración caída: {integracion.nombre}',
            descripcion=f'La integración "{integracion.nombre}" ({integracion.tipo}) ha fallado.',
            prioridad='alta',
            detalles={
                'integracion_id': str(integracion.id),
                'nombre': integracion.nombre,
                'tipo': integracion.tipo,
                'error': error
            }
        )
        
        # Enviar email
        config = ConfiguracionAlerta.objects.filter(
            tipo_alerta='integracion_caida',
            habilitada=True
        ).first()
        
        if config and config.notificar_email and config.emails_destino:
            EmailService.enviar_alerta_critica(config.emails_destino, alerta, config)
        
        return alerta
