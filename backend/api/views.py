from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from .serializers import IncidentSerializer
from .services import create_incident, get_incident, update_incident, delete_incident, list_incidents_near
from bson import ObjectId
import json
from datetime import datetime

class IncidentListCreateView(APIView):
    def get(self, request):
        lat = request.query_params.get('lat')
        lng = request.query_params.get('lng')
        radius = request.query_params.get('radiusMeters')
        try:
            lat = float(lat) if lat else None
            lng = float(lng) if lng else None
            radius = int(radius) if radius else None
        except ValueError:
            return Response({'detail': 'Invalid coords or radius'}, status=status.HTTP_400_BAD_REQUEST)

        incidents = list_incidents_near(lat=lat, lng=lng, radiusMeters=radius)
        # convert ObjectId and datetime to JSON-serializable
        out = []
        for inc in incidents:
            inc['id'] = str(inc.pop('_id'))
            # convert reported_at
            if 'reported_at' in inc and hasattr(inc['reported_at'], 'isoformat'):
                inc['reported_at'] = inc['reported_at'].isoformat()
            out.append(inc)
        return Response(out)

    def post(self, request):
        serializer = IncidentSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        data = serializer.validated_data
        doc = create_incident(data)
        doc['id'] = str(doc.pop('_id'))
        if 'reported_at' in doc and hasattr(doc['reported_at'], 'isoformat'):
            doc['reported_at'] = doc['reported_at'].isoformat()
        return Response(doc, status=status.HTTP_201_CREATED)

class IncidentDetailView(APIView):
    def get(self, request, incident_id):
        doc = get_incident(incident_id)
        if not doc:
            return Response({'detail': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        doc['id'] = str(doc.pop('_id'))
        if 'reported_at' in doc and hasattr(doc['reported_at'], 'isoformat'):
            doc['reported_at'] = doc['reported_at'].isoformat()
        return Response(doc)

    def patch(self, request, incident_id):
        if not ObjectId.is_valid(incident_id):
            return Response({'detail': 'Invalid ID'}, status=status.HTTP_400_BAD_REQUEST)
        doc = update_incident(incident_id, request.data)
        if not doc:
            return Response({'detail': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        doc['id'] = str(doc.pop('_id'))
        if 'reported_at' in doc and hasattr(doc['reported_at'], 'isoformat'):
            doc['reported_at'] = doc['reported_at'].isoformat()
        return Response(doc)

    def delete(self, request, incident_id):
        ok = delete_incident(incident_id)
        if not ok:
            return Response({'detail': 'Not found'}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)
