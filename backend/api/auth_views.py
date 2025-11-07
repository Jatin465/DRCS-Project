"""
Authentication API Views
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .auth_services import (
    register_user, login_user, get_user_by_id, update_user,
    register_organization, get_organization_by_id, list_organizations,
    update_organization, get_session, delete_session
)

def get_user_from_request(request):
    """Extract user from session token"""
    token = request.headers.get("Authorization", "").replace("Bearer ", "")
    if not token:
        return None
    
    session = get_session(token)
    if not session:
        return None
    
    return get_user_by_id(session["user_id"])

# Auth Views
class RegisterView(APIView):
    def post(self, request):
        """Register a new user"""
        try:
            email = request.data.get("email")
            password = request.data.get("password")
            full_name = request.data.get("full_name")
            role = request.data.get("role", "victim")
            
            if not email or not password or not full_name:
                return Response(
                    {"detail": "Email, password, and full name are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            user = register_user(
                email=email,
                password=password,
                full_name=full_name,
                role=role,
                phone=request.data.get("phone", ""),
                address=request.data.get("address", ""),
                skills=request.data.get("skills", [])
            )
            
            return Response(user, status=status.HTTP_201_CREATED)
        
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"detail": "Registration failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class LoginView(APIView):
    def post(self, request):
        """Login user"""
        try:
            email = request.data.get("email")
            password = request.data.get("password")
            
            if not email or not password:
                return Response(
                    {"detail": "Email and password are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            user, token = login_user(email, password)
            
            return Response({
                "user": user,
                "token": token
            }, status=status.HTTP_200_OK)
        
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_401_UNAUTHORIZED)
        except Exception as e:
            return Response({"detail": "Login failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class LogoutView(APIView):
    def post(self, request):
        """Logout user"""
        token = request.headers.get("Authorization", "").replace("Bearer ", "")
        if token:
            delete_session(token)
        return Response({"detail": "Logged out successfully"}, status=status.HTTP_200_OK)

class MeView(APIView):
    def get(self, request):
        """Get current user"""
        user = get_user_from_request(request)
        if not user:
            return Response({"detail": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED)
        
        return Response(user, status=status.HTTP_200_OK)
    
    def patch(self, request):
        """Update current user"""
        user = get_user_from_request(request)
        if not user:
            return Response({"detail": "Unauthorized"}, status=status.HTTP_401_UNAUTHORIZED)
        
        updated_user = update_user(user["id"], request.data)
        if not updated_user:
            return Response({"detail": "Update failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        return Response(updated_user, status=status.HTTP_200_OK)

# Organization Views
class OrganizationRegisterView(APIView):
    def post(self, request):
        """Register a new organization"""
        try:
            name = request.data.get("name")
            contact_email = request.data.get("contact_email")
            
            if not name or not contact_email:
                return Response(
                    {"detail": "Name and contact email are required"},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            org = register_organization(
                name=name,
                contact_email=contact_email,
                type=request.data.get("type", "ngo"),
                description=request.data.get("description", ""),
                contact_phone=request.data.get("contact_phone", ""),
                lat=request.data.get("lat"),
                lng=request.data.get("lng"),
                volunteers=request.data.get("volunteers", 0),
                vehicles=request.data.get("vehicles", 0),
                medical_supplies=request.data.get("medical_supplies", 0),
                food_supplies=request.data.get("food_supplies", 0),
            )
            
            return Response(org, status=status.HTTP_201_CREATED)
        
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"detail": "Registration failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class OrganizationListView(APIView):
    def get(self, request):
        """List organizations"""
        status_filter = request.query_params.get("status")
        orgs = list_organizations(status=status_filter)
        return Response(orgs, status=status.HTTP_200_OK)

class OrganizationDetailView(APIView):
    def get(self, request, org_id):
        """Get organization by ID"""
        org = get_organization_by_id(org_id)
        if not org:
            return Response({"detail": "Organization not found"}, status=status.HTTP_404_NOT_FOUND)
        
        return Response(org, status=status.HTTP_200_OK)
    
    def patch(self, request, org_id):
        """Update organization (admin only)"""
        user = get_user_from_request(request)
        if not user or user.get("role") != "admin":
            return Response({"detail": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        updated_org = update_organization(org_id, request.data)
        if not updated_org:
            return Response({"detail": "Update failed"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        return Response(updated_org, status=status.HTTP_200_OK)