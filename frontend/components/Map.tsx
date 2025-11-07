import { useEffect, useRef, useState } from "react";

type Incident = {
  id: string;
  title: string;
  description?: string;
  severity?: string;
  status?: string;
  location: { type: string; coordinates: [number, number] };
  reported_at?: string;
};

type DangerZone = {
  center: { lat: number; lng: number };
  count: number;
};

declare global {
  interface Window {
    google?: any;
    initGoogleMaps?: () => void;
  }
}

let isScriptLoading = false;
let isScriptLoaded = false;

export default function Map({
  incidents,
  onMapClick,
  userRole,
}: {
  incidents: Incident[];
  onMapClick?: (lat: number, lng: number) => void;
  userRole?: string;
}) {
  const mapRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const clickMarkerRef = useRef<any | null>(null);
  const dangerCirclesRef = useRef<any[]>([]);
  const [isMapReady, setIsMapReady] = useState(false);
  const lastRefreshRef = useRef<number>(Date.now());

  // Load Google Maps Script
  useEffect(() => {
    if (isScriptLoaded || isScriptLoading) {
      if (isScriptLoaded && mapRef.current && !mapInstanceRef.current) {
        initializeMap();
      }
      return;
    }

    if (typeof window.google !== 'undefined') {
      isScriptLoaded = true;
      initializeMap();
      return;
    }

    isScriptLoading = true;
    const script = document.createElement("script");
    const apiKey = process.env.NEXT_PUBLIC_MAPS_KEY || '';
    
    // Load with callback
    window.initGoogleMaps = () => {
      isScriptLoaded = true;
      isScriptLoading = false;
      initializeMap();
    };

    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=marker&callback=initGoogleMaps`;
    script.async = true;
    script.defer = true;
    script.onerror = () => {
      isScriptLoading = false;
      console.error('Failed to load Google Maps');
    };
    
    document.head.appendChild(script);
  }, []);

  const initializeMap = () => {
    if (!mapRef.current || mapInstanceRef.current) return;
    if (!window.google || !window.google.maps) {
      console.error('Google Maps not available');
      return;
    }

    try {
      const center = { lat: 30.7333, lng: 76.7794 };
      
      // Create map with standard options (no mapId needed initially)
      mapInstanceRef.current = new window.google.maps.Map(mapRef.current, {
        center,
        zoom: 12,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        gestureHandling: 'greedy',
        maxZoom: 20,
        minZoom: 3,
      });

      // Add click listener for victims to select location
      if (onMapClick && userRole === 'victim') {
        mapInstanceRef.current.addListener("click", (e: any) => {
          if (!e.latLng) return;
          
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();

          // Remove previous click marker
          if (clickMarkerRef.current) {
            clickMarkerRef.current.setMap(null);
          }

          // Use standard Marker with custom icon (RED PIN)
          clickMarkerRef.current = new window.google.maps.Marker({
            map: mapInstanceRef.current,
            position: { lat, lng },
            title: `Selected: ${lat.toFixed(6)}, ${lng.toFixed(6)}`,
            icon: {
              url: 'http://maps.google.com/mapfiles/ms/icons/red-dot.png',
              scaledSize: new window.google.maps.Size(40, 40),
            },
            animation: window.google.maps.Animation.DROP,
          });

          onMapClick(lat, lng);
        });
      }

      setIsMapReady(true);
    } catch (error) {
      console.error('Error initializing map:', error);
    }
  };

  // Update markers - with 90 second throttle
  useEffect(() => {
    if (!isMapReady || !mapInstanceRef.current || !incidents) return;

    // Throttle: Only update if 90 seconds passed since last refresh
    const now = Date.now();
    const timeSinceLastRefresh = now - lastRefreshRef.current;
    
    if (timeSinceLastRefresh < 90000) { // 90 seconds = 1.5 minutes
      console.log(`Skipping refresh. Next refresh in ${Math.ceil((90000 - timeSinceLastRefresh) / 1000)}s`);
      return;
    }

    lastRefreshRef.current = now;
    console.log('Refreshing map markers...');

    // Clear existing markers and circles
    markersRef.current.forEach((m) => {
      if (m && m.setMap) m.setMap(null);
    });
    markersRef.current = [];

    dangerCirclesRef.current.forEach((c) => {
      if (c && c.setMap) c.setMap(null);
    });
    dangerCirclesRef.current = [];

    // VICTIM VIEW - Show danger zones only
    if (userRole === 'victim') {
      const dangerZones = calculateDangerZones(incidents, 30000); // 30km
      
      dangerZones.forEach((zone) => {
        const circle = new window.google.maps.Circle({
          strokeColor: '#DC2626',
          strokeOpacity: 0.8,
          strokeWeight: 2,
          fillColor: '#FEE2E2',
          fillOpacity: 0.35,
          map: mapInstanceRef.current,
          center: zone.center,
          radius: 30000,
        });
        dangerCirclesRef.current.push(circle);

        const infoWindow = new window.google.maps.InfoWindow({
          position: zone.center,
          content: `
            <div style="padding: 8px;">
              <strong style="color: #DC2626;">⚠️ Danger Zone</strong>
              <p style="margin: 4px 0 0 0;">${zone.count} incidents in this area</p>
            </div>
          `,
        });

        circle.addListener('click', () => {
          infoWindow.open(mapInstanceRef.current);
        });
      });

      return;
    }

    // VOLUNTEER VIEW - Show all open incidents
    const filteredIncidents = incidents.filter(inc => inc.status !== 'closed');

    if (filteredIncidents.length === 0) return;

    filteredIncidents.forEach((inc) => {
      const [lng, lat] = inc.location.coordinates;
      const pos = { lat, lng };

      const color = getSeverityColor(inc.severity || '');
      const iconUrl = getSeverityIcon(inc.severity || '');

      const marker = new window.google.maps.Marker({
        map: mapInstanceRef.current,
        position: pos,
        title: inc.title,
        icon: {
          url: iconUrl,
          scaledSize: new window.google.maps.Size(32, 32),
        },
      });

      const infoContent = `
        <div style="padding: 10px; max-width: 250px;">
          <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold; color: #1F2937;">
            ${escapeHtml(inc.title)}
          </h3>
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #4B5563;">
            ${escapeHtml(inc.description || 'No description')}
          </p>
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <span style="background: ${getSeverityBg(inc.severity || '')}; 
                         color: ${getSeverityText(inc.severity || '')}; 
                         padding: 4px 8px; 
                         border-radius: 12px; 
                         font-size: 12px; 
                         font-weight: 600;">
              ${inc.severity || 'Low'}
            </span>
            <span style="font-size: 12px; color: #6B7280;">
              ${inc.reported_at ? new Date(inc.reported_at).toLocaleString() : 'Just now'}
            </span>
          </div>
        </div>
      `;

      const infoWindow = new window.google.maps.InfoWindow({
        content: infoContent,
      });

      marker.addListener("click", () => {
        infoWindow.open(mapInstanceRef.current, marker);
      });

      markersRef.current.push(marker);
    });

    // Auto-fit bounds once
    if (filteredIncidents.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      filteredIncidents.forEach((inc) => {
        const [lng, lat] = inc.location.coordinates;
        bounds.extend({ lat, lng });
      });
      mapInstanceRef.current.fitBounds(bounds);
      
      setTimeout(() => {
        const zoom = mapInstanceRef.current.getZoom();
        if (zoom > 15) {
          mapInstanceRef.current.setZoom(15);
        }
      }, 100);
    }
  }, [incidents, isMapReady, userRole]);

  return (
    <div 
      ref={mapRef} 
      style={{ width: "100%", height: "600px" }} 
      className="rounded-lg bg-gray-100"
    />
  );
}

function calculateDangerZones(incidents: Incident[], radiusMeters: number): DangerZone[] {
  const zones: DangerZone[] = [];
  const processed = new Set<string>();

  incidents.forEach((incident) => {
    if (processed.has(incident.id)) return;

    const [lng, lat] = incident.location.coordinates;
    const nearbyIncidents = incidents.filter((other) => {
      if (processed.has(other.id) || other.id === incident.id) return false;
      
      const [oLng, oLat] = other.location.coordinates;
      const distance = getDistanceInMeters(lat, lng, oLat, oLng);
      return distance <= radiusMeters;
    });

    if (nearbyIncidents.length >= 2) {
      zones.push({
        center: { lat, lng },
        count: nearbyIncidents.length + 1,
      });
      
      processed.add(incident.id);
      nearbyIncidents.forEach((inc) => processed.add(inc.id));
    }
  });

  return zones;
}

function getDistanceInMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function escapeHtml(text: string): string {
  if (!text) return "";
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

function getSeverityColor(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical': return '#DC2626';
    case 'high': return '#EA580C';
    case 'moderate': return '#F59E0B';
    default: return '#3B82F6';
  }
}

function getSeverityIcon(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical': return 'http://maps.google.com/mapfiles/ms/icons/red-dot.png';
    case 'high': return 'http://maps.google.com/mapfiles/ms/icons/orange-dot.png';
    case 'moderate': return 'http://maps.google.com/mapfiles/ms/icons/yellow-dot.png';
    default: return 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png';
  }
}

function getSeverityBg(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical': return '#FEE2E2';
    case 'high': return '#FFEDD5';
    case 'moderate': return '#FEF3C7';
    default: return '#DBEAFE';
  }
}

function getSeverityText(severity: string): string {
  switch (severity.toLowerCase()) {
    case 'critical': return '#991B1B';
    case 'high': return '#9A3412';
    case 'moderate': return '#92400E';
    default: return '#1E40AF';
  }
}