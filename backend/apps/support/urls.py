from django.urls import path, include
from rest_framework.routers import SimpleRouter
from .views import SupportTicketViewSet

router = SimpleRouter()
router.register(r'tickets', SupportTicketViewSet, basename='support-tickets')

urlpatterns = [
    path('', include(router.urls)),
]
