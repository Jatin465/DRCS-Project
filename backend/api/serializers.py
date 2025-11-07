from rest_framework import serializers
from datetime import datetime

class IncidentSerializer(serializers.Serializer):
    title = serializers.CharField(max_length=200)
    description = serializers.CharField(allow_blank=True, required=False)
    severity = serializers.ChoiceField(choices=['low', 'medium', 'high'], default='low')
    status = serializers.ChoiceField(choices=['open', 'closed'], default='open')
    # location object: { lat, lng } or a GeoJSON "location" object
    lat = serializers.FloatField(required=False)
    lng = serializers.FloatField(required=False)
    reported_at = serializers.DateTimeField(required=False)

    def validate(self, data):
        lat_present = 'lat' in data
        lng_present = 'lng' in data
        if not (lat_present and lng_present):
            raise serializers.ValidationError("lat and lng required")
        lat = data['lat']
        lng = data['lng']
        if not (-90 <= lat <= 90):
            raise serializers.ValidationError("lat must be between -90 and 90")
        if not (-180 <= lng <= 180):
            raise serializers.ValidationError("lng must be between -180 and 180")
        data.setdefault('reported_at', datetime.utcnow().isoformat())
        return data
