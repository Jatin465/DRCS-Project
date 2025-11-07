import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import Header from "../components/Header";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, LineChart, Line, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

type Analytics = {
  summary: {
    total_incidents: number;
    total_users: number;
    total_volunteers: number;
    total_organizations: number;
    recent_incidents: number;
  };
  incidents_by_severity: Array<{severity: string; count: number}>;
  incidents_by_status: Array<{status: string; count: number}>;
  incidents_trend: Array<{date: string; count: number}>;
  resources: {
    total_volunteers: number;
    total_vehicles: number;
    total_medical: number;
    total_food: number;
  };
};

const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'];

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'organizations'>('overview');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (!token || !userData) {
      router.push('/');
      return;
    }

    const parsedUser = JSON.parse(userData);
    if (parsedUser.role !== 'admin') {
      router.push('/victim');
      return;
    }

    setUser(parsedUser);
    fetchData();
  }, []);

  async function fetchData() {
    const token = localStorage.getItem('token');
    setLoading(true);

    try {
      const [analyticsRes, usersRes, orgsRes] = await Promise.all([
        fetch(`${apiUrl}/api/analytics/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${apiUrl}/api/users/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch(`${apiUrl}/api/organizations/`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (analyticsRes.ok) {
        const data = await analyticsRes.json();
        setAnalytics(data);
      }

      if (usersRes.ok) {
        const data = await usersRes.json();
        setUsers(data);
      }

      if (orgsRes.ok) {
        const data = await orgsRes.json();
        setOrganizations(data);
      }
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOrganization(orgId: string, status: string) {
    const token = localStorage.getItem('token');
    
    try {
      const res = await fetch(`${apiUrl}/api/organizations/${orgId}/`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ verification_status: status })
      });

      if (res.ok) {
        fetchData();
        alert('Organization status updated!');
      }
    } catch (err) {
      alert('Failed to update organization');
    }
  }

  if (!user || loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Header user={user} />
      
      <div className="max-w-7xl mx-auto p-6">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Admin Dashboard</h1>
          <p className="text-gray-600 mt-2">System overview and management</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === 'overview' 
                ? 'border-b-2 border-blue-600 text-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === 'users' 
                ? 'border-b-2 border-blue-600 text-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('organizations')}
            className={`px-6 py-3 font-semibold transition ${
              activeTab === 'organizations' 
                ? 'border-b-2 border-blue-600 text-blue-600' 
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Organizations ({organizations.length})
          </button>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && analytics && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid md:grid-cols-5 gap-4">
              <div className="bg-white rounded-xl p-6 shadow">
                <div className="text-sm text-gray-600 mb-1">Total Incidents</div>
                <div className="text-3xl font-bold text-blue-600">{analytics.summary.total_incidents}</div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow">
                <div className="text-sm text-gray-600 mb-1">Total Users</div>
                <div className="text-3xl font-bold text-green-600">{analytics.summary.total_users}</div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow">
                <div className="text-sm text-gray-600 mb-1">Volunteers</div>
                <div className="text-3xl font-bold text-purple-600">{analytics.summary.total_volunteers}</div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow">
                <div className="text-sm text-gray-600 mb-1">Organizations</div>
                <div className="text-3xl font-bold text-orange-600">{analytics.summary.total_organizations}</div>
              </div>
              <div className="bg-white rounded-xl p-6 shadow">
                <div className="text-sm text-gray-600 mb-1">Recent (7 days)</div>
                <div className="text-3xl font-bold text-red-600">{analytics.summary.recent_incidents}</div>
              </div>
            </div>

            {/* Charts Row 1 */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Incidents by Severity */}
              <div className="bg-white rounded-xl p-6 shadow">
                <h3 className="text-lg font-bold mb-4">Incidents by Severity</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analytics.incidents_by_severity}
                      dataKey="count"
                      nameKey="severity"
                      cx="50%"
                      cy="50%"
                      label
                    >
                      {analytics.incidents_by_severity.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Incidents by Status */}
              <div className="bg-white rounded-xl p-6 shadow">
                <h3 className="text-lg font-bold mb-4">Incidents by Status</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.incidents_by_status}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="status" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3B82F6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Charts Row 2 */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Incidents Trend */}
              <div className="bg-white rounded-xl p-6 shadow">
                <h3 className="text-lg font-bold mb-4">Incidents Trend (Last 7 Days)</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.incidents_trend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#3B82F6" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Resources Summary */}
              <div className="bg-white rounded-xl p-6 shadow">
                <h3 className="text-lg font-bold mb-4">Available Resources</h3>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-4 bg-blue-50 rounded-lg">
                    <span className="font-semibold">Volunteers</span>
                    <span className="text-2xl font-bold text-blue-600">{analytics.resources.total_volunteers}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-green-50 rounded-lg">
                    <span className="font-semibold">Vehicles</span>
                    <span className="text-2xl font-bold text-green-600">{analytics.resources.total_vehicles}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-purple-50 rounded-lg">
                    <span className="font-semibold">Medical Supplies</span>
                    <span className="text-2xl font-bold text-purple-600">{analytics.resources.total_medical}</span>
                  </div>
                  <div className="flex justify-between items-center p-4 bg-orange-50 rounded-lg">
                    <span className="font-semibold">Food Supplies</span>
                    <span className="text-2xl font-bold text-orange-600">{analytics.resources.total_food}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="bg-white rounded-xl shadow overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map(u => (
                  <tr key={u.id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{u.full_name}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">{u.email}</td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        u.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                        u.role === 'volunteer' ? 'bg-green-100 text-green-700' :
                        'bg-blue-100 text-blue-700'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600 text-sm">
                      {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        u.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'
                      }`}>
                        {u.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Organizations Tab */}
        {activeTab === 'organizations' && (
          <div className="space-y-4">
            {organizations.map(org => (
              <div key={org.id} className="bg-white rounded-xl p-6 shadow">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800">{org.name}</h3>
                    <p className="text-sm text-gray-600 mt-1">{org.type}</p>
                  </div>
                  <span className={`px-4 py-2 rounded-full text-sm font-semibold ${
                    org.verification_status === 'verified' ? 'bg-green-100 text-green-700' :
                    org.verification_status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    {org.verification_status}
                  </span>
                </div>
                <p className="text-gray-600 mb-4">{org.description}</p>
                <div className="grid md:grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-gray-600">Contact Email</p>
                    <p className="font-semibold">{org.contact_email}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Contact Phone</p>
                    <p className="font-semibold">{org.contact_phone || 'N/A'}</p>
                  </div>
                </div>
                {org.verification_status === 'pending' && (
                  <div className="flex gap-3">
                    <button
                      onClick={() => verifyOrganization(org.id, 'verified')}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => verifyOrganization(org.id, 'rejected')}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}