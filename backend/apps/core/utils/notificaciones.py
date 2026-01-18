from apps.core.models import Notification
from apps.users.models import User

def notify_user(user, title, message, link=None, data=None):
    """Crea una notificación para un usuario específico."""
    return Notification.objects.create(
        recipient=user,
        title=title,
        message=message,
        link=link,
        data=data
    )

def notify_role(company_id, role_name, title, message, link=None):
    """
    Envía una notificación a todos los usuarios de una empresa 
    que tengan un rol específico.
    """
    # Filtramos usuarios que pertenecen a la empresa y tienen el rol
    users = User.objects.filter(
        empresa_id=company_id,
        roles__nombre=role_name,
        is_active=True
    ).distinct()
    
    notifications = [
        Notification(
            recipient=user,
            title=title,
            message=message,
            link=link
        ) for user in users
    ]
    
    if notifications:
        Notification.objects.bulk_create(notifications)
    
    return len(notifications)
