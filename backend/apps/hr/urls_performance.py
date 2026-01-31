from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views.performance import PerformanceViewSet

router = DefaultRouter()
router.register(r'', PerformanceViewSet, basename='performance-manager')

urlpatterns = [
    path('', include(router.urls)),
]
