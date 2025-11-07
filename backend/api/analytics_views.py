"""
Analytics API Views for Admin Dashboard
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from datetime import datetime, timedelta
from .services import get_db
from .auth_views import get_user_from_request

class AnalyticsView(APIView):
    def get(self, request):
        """Get analytics data for admin dashboard"""
        user = get_user_from_request(request)
        if not user or user.get("role") != "admin":
            return Response({"detail": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            db, incidents_col = get_db()
            users_col = db.get_collection("users")
            orgs_col = db.get_collection("organizations")
            
            # Total counts
            total_incidents = incidents_col.count_documents({})
            total_users = users_col.count_documents({})
            total_volunteers = users_col.count_documents({"role": "volunteer"})
            total_organizations = orgs_col.count_documents({"verification_status": "verified"})
            
            # Incidents by severity
            severity_pipeline = [
                {"$group": {"_id": "$severity", "count": {"$sum": 1}}}
            ]
            severity_data = list(incidents_col.aggregate(severity_pipeline))
            
            # Incidents by status
            status_pipeline = [
                {"$group": {"_id": "$status", "count": {"$sum": 1}}}
            ]
            status_data = list(incidents_col.aggregate(status_pipeline))
            
            # Recent incidents (last 7 days)
            seven_days_ago = datetime.utcnow() - timedelta(days=7)
            recent_incidents = incidents_col.count_documents({
                "reported_at": {"$gte": seven_days_ago}
            })
            
            # Incidents trend (daily for last 7 days)
            trend_pipeline = [
                {
                    "$match": {
                        "reported_at": {"$gte": seven_days_ago}
                    }
                },
                {
                    "$group": {
                        "_id": {
                            "$dateToString": {"format": "%Y-%m-%d", "date": "$reported_at"}
                        },
                        "count": {"$sum": 1}
                    }
                },
                {"$sort": {"_id": 1}}
            ]
            trend_data = list(incidents_col.aggregate(trend_pipeline))
            
            # Resource summary from organizations
            resource_pipeline = [
                {
                    "$match": {"verification_status": "verified"}
                },
                {
                    "$group": {
                        "_id": None,
                        "total_volunteers": {"$sum": "$resources.volunteers"},
                        "total_vehicles": {"$sum": "$resources.vehicles"},
                        "total_medical": {"$sum": "$resources.medical_supplies"},
                        "total_food": {"$sum": "$resources.food_supplies"},
                    }
                }
            ]
            resource_data = list(orgs_col.aggregate(resource_pipeline))
            resources = resource_data[0] if resource_data else {
                "total_volunteers": 0,
                "total_vehicles": 0,
                "total_medical": 0,
                "total_food": 0
            }
            resources.pop("_id", None)
            
            analytics = {
                "summary": {
                    "total_incidents": total_incidents,
                    "total_users": total_users,
                    "total_volunteers": total_volunteers,
                    "total_organizations": total_organizations,
                    "recent_incidents": recent_incidents
                },
                "incidents_by_severity": [
                    {"severity": item["_id"], "count": item["count"]}
                    for item in severity_data
                ],
                "incidents_by_status": [
                    {"status": item["_id"], "count": item["count"]}
                    for item in status_data
                ],
                "incidents_trend": [
                    {"date": item["_id"], "count": item["count"]}
                    for item in trend_data
                ],
                "resources": resources
            }
            
            return Response(analytics, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response(
                {"detail": f"Failed to fetch analytics: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class UsersListView(APIView):
    def get(self, request):
        """List all users (admin only)"""
        user = get_user_from_request(request)
        if not user or user.get("role") != "admin":
            return Response({"detail": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            db, _ = get_db()
            users_col = db.get_collection("users")
            
            role_filter = request.query_params.get("role")
            query = {}
            if role_filter:
                query["role"] = role_filter
            
            users = list(users_col.find(query).limit(100))
            
            # Clean up users
            for u in users:
                u["id"] = str(u.pop("_id"))
                u.pop("password_hash", None)
                if "created_at" in u and hasattr(u["created_at"], "isoformat"):
                    u["created_at"] = u["created_at"].isoformat()
                if "last_login" in u and u["last_login"] and hasattr(u["last_login"], "isoformat"):
                    u["last_login"] = u["last_login"].isoformat()
            
            return Response(users, status=status.HTTP_200_OK)
        
        except Exception as e:
            return Response(
                {"detail": "Failed to fetch users"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )