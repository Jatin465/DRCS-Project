from django.urls import path
from . import views, auth_views, analytics_views

urlpatterns = [
    # Incidents
    path('incidents/', views.IncidentListCreateView.as_view(), name='incidents'),
    path('incidents/<str:incident_id>/', views.IncidentDetailView.as_view(), name='incident-detail'),
    
    # Authentication
    path('auth/register/', auth_views.RegisterView.as_view(), name='register'),
    path('auth/login/', auth_views.LoginView.as_view(), name='login'),
    path('auth/logout/', auth_views.LogoutView.as_view(), name='logout'),
    path('auth/me/', auth_views.MeView.as_view(), name='me'),
    
    # Organizations
    path('organizations/', auth_views.OrganizationListView.as_view(), name='organizations'),
    path('organizations/register/', auth_views.OrganizationRegisterView.as_view(), name='organization-register'),
    path('organizations/<str:org_id>/', auth_views.OrganizationDetailView.as_view(), name='organization-detail'),
    
    # Analytics (Admin only)
    path('analytics/', analytics_views.AnalyticsView.as_view(), name='analytics'),
    path('users/', analytics_views.UsersListView.as_view(), name='users-list'),
]