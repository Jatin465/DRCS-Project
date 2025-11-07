import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Map from "../components/Map";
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

export default function VolunteerDashboard() {
  const router = useRouter();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [filter, setFilter] = useState<string>('open');
  const [user, setUser] = useState<any>(null);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'volunteer' && parsedUser.role !== 'admin') {
      router.push('/victim');
      return;
    }

    setUser(parsedUser);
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

  async function handleStatusUpdate(incidentId: string, newStatus: string) {
    const token = localStorage.getItem('token');
    
    try {
      const res = await fetch(`${apiUrl}/api/incidents/${incidentId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        fetchIncidents();
        setSelectedIncident(null);
        alert('Status updated successfully!');
      } else {
        alert('Failed to update status');
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  }

  const getSeverityColor = (severity: string) => {
    switch(severity?.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'moderate': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-blue-100 text-blue-800 border-blue-300';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch(severity?.toLowerCase()) {
      case 'critical':
      case 'high':
        return (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  const filteredIncidents = incidents.filter(inc => {
    if (filter === 'all') return true;
    return inc.status === filter;
  });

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
          <h1 className="text-3xl font-bold text-gray-800">Volunteer Dashboard</h1>
          <p className="text-gray-600 mt-2">View and respond to emergency incidents</p>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-xl p-6 shadow">
            <div className="text-sm text-gray-600 mb-1">Total Incidents</div>
            <div className="text-3xl font-bold text-blue-600">{incidents.length}</div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow">
            <div className="text-sm text-gray-600 mb-1">Open</div>
            <div className="text-3xl font-bold text-orange-600">
              {incidents.filter(i => i.status === 'open').length}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow">
            <div className="text-sm text-gray-600 mb-1">Closed</div>
            <div className="text-3xl font-bold text-green-600">
              {incidents.filter(i => i.status === 'closed').length}
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 shadow">
            <div className="text-sm text-gray-600 mb-1">Critical</div>
            <div className="text-3xl font-bold text-red-600">
              {incidents.filter(i => i.severity === 'critical' || i.severity === 'high').length}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Map */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <Map 
                incidents={filteredIncidents} 
                userRole={user.role}
              />
            </div>
          </div>

          {/* Incidents List */}
          <div className="space-y-4">
            {/* Filter */}
            <div className="bg-white rounded-xl shadow p-4">
              <label className="block text-sm font-semibold mb-2">Filter by Status</label>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="w-full border rounded-lg px-3 py-2"
              >
                <option value="all">All Incidents</option>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            {/* Incidents */}
            <div className="bg-white rounded-xl shadow p-4">
              <h3 className="text-lg font-bold mb-4">Incidents ({filteredIncidents.length})</h3>
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {filteredIncidents.map(incident => (
                  <div 
                    key={incident.id}
                    className={`p-4 rounded-lg border-2 transition cursor-pointer ${
                      selectedIncident?.id === incident.id 
                        ? 'border-blue-500 bg-blue-50' 
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                    onClick={() => setSelectedIncident(incident)}
                  >
                    <div className="flex items-start gap-3 mb-2">
                      <div className={`${getSeverityColor(incident.severity || '')} p-2 rounded-lg`}>
                        {getSeverityIcon(incident.severity || '')}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-gray-800">{incident.title}</h4>
                        <p className="text-sm text-gray-600 mt-1">{incident.description}</p>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center mt-3">
                      <span className={`text-xs px-3 py-1 rounded-full border ${getSeverityColor(incident.severity || '')}`}>
                        {incident.severity}
                      </span>
                      <span className={`text-xs px-3 py-1 rounded-full ${
                        incident.status === 'open' 
                          ? 'bg-orange-100 text-orange-700' 
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {incident.status}
                      </span>
                    </div>

                    {selectedIncident?.id === incident.id && incident.status === 'open' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStatusUpdate(incident.id, 'closed');
                        }}
                        className="mt-3 w-full bg-green-600 text-white py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition"
                      >
                        Mark as Resolved
                      </button>
                    )}
                  </div>
                ))}
                {filteredIncidents.length === 0 && (
                  <p className="text-gray-500 text-center py-8">No incidents found</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}