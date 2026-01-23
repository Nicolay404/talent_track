from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import User
from apps.hr.models import Empleado

@receiver(post_save, sender=User)
def sync_user_to_empleado(sender, instance, **kwargs):
    """
    Sincroniza cambios del modelo User hacia el modelo Empleado.
    Útil cuando el usuario actualiza su perfil (avatar, nombres) y 
    queremos que se refleje en el módulo de HR/RRHH.
    """
    try:
        # Buscamos el empleado asociado a este usuario
        empleado = Empleado.objects.filter(usuario=instance).first()
        if empleado:
            # Sincronizamos nombres y apellidos
            if hasattr(instance, 'first_name') and instance.first_name:
                empleado.nombres = instance.first_name
            if hasattr(instance, 'last_name') and instance.last_name:
                empleado.apellidos = instance.last_name
            
            # Sincronizamos la foto/avatar
            # Si el usuario tiene avatar (ImageField), usamos su URL
            if hasattr(instance, 'avatar') and instance.avatar:
                empleado.foto_url = instance.avatar.url
            
            empleado.save()
    except Exception as e:
        # Fallo silencioso en señales para no romper transacciones críticas
        print(f"Error al sincronizar User -> Empleado: {str(e)}")
