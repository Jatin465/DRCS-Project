"""
MongoDB Models for User Authentication and Organizations
"""
from datetime import datetime
from typing import Optional, Dict, Any

class UserModel:
    """User model for authentication"""
    
    @staticmethod
    def create_user(data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new user document"""
        return {
            "email": data["email"],
            "password_hash": data["password_hash"],
            "full_name": data.get("full_name", ""),
            "role": data.get("role", "victim"),  # victim, volunteer, admin, organization
            "organization_id": data.get("organization_id"),
            "created_at": datetime.utcnow(),
            "last_login": None,
            "is_active": True,
            "profile": {
                "phone": data.get("phone", ""),
                "address": data.get("address", ""),
                "skills": data.get("skills", []),  # for volunteers
            }
        }

    @staticmethod
    def to_dict(user_doc: Dict[str, Any]) -> Dict[str, Any]:
        """Convert user document to safe dict (no password)"""
        if not user_doc:
            return None
        user_doc["id"] = str(user_doc.pop("_id"))
        user_doc.pop("password_hash", None)
        if "created_at" in user_doc and hasattr(user_doc["created_at"], "isoformat"):
            user_doc["created_at"] = user_doc["created_at"].isoformat()
        if "last_login" in user_doc and user_doc["last_login"] and hasattr(user_doc["last_login"], "isoformat"):
            user_doc["last_login"] = user_doc["last_login"].isoformat()
        return user_doc


class OrganizationModel:
    """Organization model for volunteer groups"""
    
    @staticmethod
    def create_organization(data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new organization document"""
        return {
            "name": data["name"],
            "type": data.get("type", "ngo"),  # ngo, government, private
            "description": data.get("description", ""),
            "contact_email": data["contact_email"],
            "contact_phone": data.get("contact_phone", ""),
            "headquarters": {
                "type": "Point",
                "coordinates": [float(data["lng"]), float(data["lat"])]
            } if "lat" in data and "lng" in data else None,
            "verification_status": data.get("verification_status", "pending"),  # pending, verified, rejected
            "created_at": datetime.utcnow(),
            "resources": {
                "volunteers": data.get("volunteers", 0),
                "vehicles": data.get("vehicles", 0),
                "medical_supplies": data.get("medical_supplies", 0),
                "food_supplies": data.get("food_supplies", 0),
            },
            "is_active": True,
        }

    @staticmethod
    def to_dict(org_doc: Dict[str, Any]) -> Dict[str, Any]:
        """Convert organization document to dict"""
        if not org_doc:
            return None
        org_doc["id"] = str(org_doc.pop("_id"))
        if "created_at" in org_doc and hasattr(org_doc["created_at"], "isoformat"):
            org_doc["created_at"] = org_doc["created_at"].isoformat()
        return org_doc