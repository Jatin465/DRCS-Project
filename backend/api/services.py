import os
from dotenv import load_dotenv
from pymongo import MongoClient, ASCENDING
from bson.objectid import ObjectId
from datetime import datetime

# Load environment variables safely
load_dotenv()

# Global Mongo connection (lazy-loaded)
client = None
db = None
incidents = None


def get_db():
    """
    Initializes MongoDB connection only when needed.
    This prevents migration failure.
    """
    global client, db, incidents

    if client is None:
        MONGODB_URI = os.getenv("MONGODB_URI")
        DB_NAME = os.getenv("DB_NAME", "DRCS")

        if not MONGODB_URI:
            raise RuntimeError("⚠️ Missing MONGODB_URI in .env")

        client = MongoClient(MONGODB_URI)
        db = client[DB_NAME]
        incidents = db.get_collection("incidents")

        # Ensure geospatial index
        incidents.create_index([("location", "2dsphere")], background=True)
        incidents.create_index([("reported_at", ASCENDING)], background=True)

        print("✅ MongoDB connected successfully!")

    return db, incidents


def create_incident(data):
    db, incidents = get_db()
    doc = {
        "title": data["title"],
        "description": data.get("description", ""),
        "severity": data.get("severity", "low"),
        "status": data.get("status", "open"),
        "reported_at": datetime.utcnow(),
        "location": {
            "type": "Point",
            "coordinates": [float(data["lng"]), float(data["lat"])]
        }
    }
    result = incidents.insert_one(doc)
    doc["_id"] = result.inserted_id
    return doc


def get_incident(incident_id):
    db, incidents = get_db()
    try:
        _id = ObjectId(incident_id)
    except Exception:
        return None
    return incidents.find_one({"_id": _id})


def update_incident(incident_id, update_data):
    db, incidents = get_db()
    try:
        _id = ObjectId(incident_id)
    except Exception:
        return None

    if "lat" in update_data and "lng" in update_data:
        update_data["location"] = {
            "type": "Point",
            "coordinates": [float(update_data["lng"]), float(update_data["lat"])]
        }
        update_data.pop("lat", None)
        update_data.pop("lng", None)

    update_data["reported_at"] = datetime.utcnow()
    return incidents.find_one_and_update(
        {"_id": _id},
        {"$set": update_data},
        return_document=True
    )


def delete_incident(incident_id):
    db, incidents = get_db()
    try:
        _id = ObjectId(incident_id)
    except Exception:
        return False
    res = incidents.delete_one({"_id": _id})
    return res.deleted_count == 1


def list_incidents_near(lat=None, lng=None, radiusMeters=None, limit=100):
    db, incidents = get_db()
    query = {}

    if lat and lng and radiusMeters:
        query = {
            "location": {
                "$near": {
                    "$geometry": {
                        "type": "Point",
                        "coordinates": [float(lng), float(lat)]
                    },
                    "$maxDistance": int(radiusMeters)
                }
            }
        }

    cursor = incidents.find(query).sort("reported_at", -1).limit(limit)
    return list(cursor)
