"""
Authentication and User Management Services
"""
import os
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from bson.objectid import ObjectId
from .services import get_db
from .models import UserModel, OrganizationModel

# Simple session store (in production, use Redis or database)
sessions = {}

def hash_password(password: str) -> str:
    """Hash password using SHA256"""
    return hashlib.sha256(password.encode()).hexdigest()

def verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash"""
    return hash_password(password) == password_hash

def create_session(user_id: str) -> str:
    """Create a new session token"""
    token = secrets.token_urlsafe(32)
    sessions[token] = {
        "user_id": user_id,
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(days=7)
    }
    return token

def get_session(token: str) -> Optional[Dict[str, Any]]:
    """Get session by token"""
    session = sessions.get(token)
    if session and session["expires_at"] > datetime.utcnow():
        return session
    elif session:
        del sessions[token]
    return None

def delete_session(token: str):
    """Delete session"""
    if token in sessions:
        del sessions[token]

# User Services
def register_user(email: str, password: str, full_name: str, role: str = "victim", **kwargs) -> Dict[str, Any]:
    """Register a new user"""
    db, _ = get_db()
    users = db.get_collection("users")
    
    # Check if user exists
    if users.find_one({"email": email}):
        raise ValueError("User with this email already exists")
    
    # Create user
    password_hash = hash_password(password)
    user_data = {
        "email": email,
        "password_hash": password_hash,
        "full_name": full_name,
        "role": role,
        **kwargs
    }
    
    user_doc = UserModel.create_user(user_data)
    result = users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    
    return UserModel.to_dict(user_doc)

def login_user(email: str, password: str) -> tuple[Dict[str, Any], str]:
    """Login user and return user data + session token"""
    db, _ = get_db()
    users = db.get_collection("users")
    
    user = users.find_one({"email": email})
    if not user or not verify_password(password, user["password_hash"]):
        raise ValueError("Invalid email or password")
    
    if not user.get("is_active", True):
        raise ValueError("Account is inactive")
    
    # Update last login
    users.update_one(
        {"_id": user["_id"]},
        {"$set": {"last_login": datetime.utcnow()}}
    )
    
    # Create session
    token = create_session(str(user["_id"]))
    
    return UserModel.to_dict(user), token

def get_user_by_id(user_id: str) -> Optional[Dict[str, Any]]:
    """Get user by ID"""
    db, _ = get_db()
    users = db.get_collection("users")
    
    try:
        user = users.find_one({"_id": ObjectId(user_id)})
        return UserModel.to_dict(user)
    except:
        return None

def update_user(user_id: str, update_data: Dict[str, Any]) -> Dict[str, Any]:
    """Update user data"""
    db, _ = get_db()
    users = db.get_collection("users")
    
    # Remove sensitive fields
    update_data.pop("password_hash", None)
    update_data.pop("role", None)  # Role changes should be admin-only
    
    try:
        result = users.find_one_and_update(
            {"_id": ObjectId(user_id)},
            {"$set": update_data},
            return_document=True
        )
        return UserModel.to_dict(result)
    except:
        return None

# Organization Services
def register_organization(name: str, contact_email: str, **kwargs) -> Dict[str, Any]:
    """Register a new organization"""
    db, _ = get_db()
    orgs = db.get_collection("organizations")
    
    # Check if org exists
    if orgs.find_one({"contact_email": contact_email}):
        raise ValueError("Organization with this email already exists")
    
    org_data = {
        "name": name,
        "contact_email": contact_email,
        **kwargs
    }
    
    org_doc = OrganizationModel.create_organization(org_data)
    result = orgs.insert_one(org_doc)
    org_doc["_id"] = result.inserted_id
    
    return OrganizationModel.to_dict(org_doc)

def get_organization_by_id(org_id: str) -> Optional[Dict[str, Any]]:
    """Get organization by ID"""
    db, _ = get_db()
    orgs = db.get_collection("organizations")
    
    try:
        org = orgs.find_one({"_id": ObjectId(org_id)})
        return OrganizationModel.to_dict(org)
    except:
        return None

def list_organizations(status: str = None, limit: int = 50) -> list:
    """List organizations"""
    db, _ = get_db()
    orgs = db.get_collection("organizations")
    
    query = {}
    if status:
        query["verification_status"] = status
    
    cursor = orgs.find(query).limit(limit)
    return [OrganizationModel.to_dict(org) for org in cursor]

def update_organization(org_id: str, update_data: Dict[str, Any]) -> Dict[str, Any]:
    """Update organization data"""
    db, _ = get_db()
    orgs = db.get_collection("organizations")
    
    try:
        result = orgs.find_one_and_update(
            {"_id": ObjectId(org_id)},
            {"$set": update_data},
            return_document=True
        )
        return OrganizationModel.to_dict(result)
    except:
        return None