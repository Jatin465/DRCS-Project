import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Map from "../components/Map";
import ReportForm from "../components/ReportForm";
import Header from "../components/Header";

type Incident = {
  id: string;
  title: string;
  description?: string;
  severity?: string;
  status?: string;
  location: { type: string; coordinates: [number, number] }
  reported_at?: string;
};

export default function VictimDashboard() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedCoords, setSelectedCoords] = useState<{lat:number,lng:number} | null>(null);
  const [user, setUser] = useState<any>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  useEffect(() => {
    // Check authentication
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/');
      return;
    }

    setUser(JSON.parse(userData));
    fetchIncidents();
    
    const interval = setInterval(fetchIncidents, 15_000);
    return () => clearInterval(interval);
  }, []);

  async function fetchIncidents() {
    try {
      const res = await fetch(`${apiUrl}/api/incidents/`);
      const data = await res.json();
      setIncidents(data);
    } catch (err) {
      console.error('Failed to fetch incidents:', err);
    }
  }

  async function handleReport(data:any) {
    const token = localStorage.getItem('token');
    const body = {
      title: data.title,
      description: data.description,
      severity: data.severity,
      lat: data.lat,
      lng: data.lng
    };
    
    try {
      const res = await fetch(`${apiUrl}/api/incidents/`, {
        method: 'POST',
        headers: {
          'Content-Type':'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(body)
      });
      
      if (res.ok) {
        fetchIncidents();
        setSelectedCoords(null); // Reset selected coordinates
        alert('Incident reported successfully! Help is on the way.');
      } else {
        const err = await res.json();
        alert('Error: ' + JSON.stringify(err));
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  }

  const getSeverityColor = (severity: string) => {
    switch(severity?.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-blue-100 text-blue-800 border-blue-200';
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} />
      
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Report Emergency</h1>
          <p className="text-gray-600 mt-2">Click on the map to select location or enter coordinates manually</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <Map 
                incidents={incidents} 
                onMapClick={(lat,lng)=> setSelectedCoords({lat,lng})}
                userRole={user.role}
              />
            </div>
          </div>

          {/* Report Form & Incidents */}
          <div className="space-y-6">
            {/* Report Form */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-xl font-bold mb-4 text-gray-800">Report Incident</h2>
              <ReportForm 
                onSubmit={handleReport} 
                defaultLat={selectedCoords?.lat} 
                defaultLng={selectedCoords?.lng} 
              />
            </div>

            {/* Recent Incidents */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold mb-4 text-gray-800">
                Recent Incidents ({incidents.length})
              </h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {incidents.slice(0, 10).map(incident => (
                  <div 
                    key={incident.id} 
                    className="p-4 bg-gray-50 rounded-lg border hover:border-blue-300 transition"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <strong className="text-gray-800">{incident.title}</strong>
                      <span className={`text-xs px-2 py-1 rounded-full border ${getSeverityColor(incident.severity || '')}`}>
                        {incident.severity}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{incident.description}</p>
                    <div className="flex justify-between items-center text-xs text-gray-500">
                      <span className="capitalize">{incident.status || 'open'}</span>
                      {incident.reported_at && (
                        <span>{new Date(incident.reported_at).toLocaleString()}</span>
                      )}
                    </div>
                  </div>
                ))}
                {incidents.length === 0 && (
                  <p className="text-gray-500 text-center py-8">No incidents reported yet</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}