import { useState, useEffect } from "react";
import { useRouter } from "next/router";

type LoginModalProps = {
  onClose: () => void;
  defaultRole?: string | null;  // ✅ FIXED: Accept any string
};

export default function LoginModal({ onClose, defaultRole = null }: LoginModalProps) {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [isOrgSignup, setIsOrgSignup] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    full_name: "",
    role: (defaultRole as string) || "victim",  // ✅ FIXED: Type assertion
    // Organization fields
    org_name: "",
    org_type: "ngo",
    description: "",
    contact_phone: "",
  });

  // Update role if defaultRole changes
  useEffect(() => {
    if (defaultRole) {
      setFormData(prev => ({ ...prev, role: defaultRole as string }));  // ✅ FIXED
      setIsLogin(false); // Show signup form
    }
  }, [defaultRole]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${apiUrl}/api/auth/login/`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
        })
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        
        // Redirect based on role
        if (data.user.role === 'admin') {
          router.push('/admin');
        } else if (data.user.role === 'volunteer') {
          router.push('/volunteer');
        } else {
          router.push('/victim');
        }
      } else {
        setError(data.detail || 'Login failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${apiUrl}/api/auth/register/`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          full_name: formData.full_name,
          role: formData.role,
        })
      });

      const data = await res.json();

      if (res.ok) {
        // Auto login after registration
        handleLogin(e);
      } else {
        setError(data.detail || 'Registration failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOrgRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${apiUrl}/api/organizations/register/`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: formData.org_name,
          contact_email: formData.email,
          type: formData.org_type,
          description: formData.description,
          contact_phone: formData.contact_phone,
        })
      });

      const data = await res.json();

      if (res.ok) {
        alert('Organization registered successfully! Awaiting admin verification.');
        onClose();
      } else {
        setError(data.detail || 'Registration failed');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-8 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Title */}
        <h2 className="text-3xl font-bold mb-6">
          {isOrgSignup ? 'Register Organization' : isLogin ? 'Welcome Back' : 'Create Account'}
        </h2>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 text-red-600 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        {/* Organization Signup Form */}
        {isOrgSignup ? (
          <form onSubmit={handleOrgRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2">Organization Name</label>
              <input
                type="text"
                required
                value={formData.org_name}
                onChange={(e) => setFormData({...formData, org_name: e.target.value})}
                className="w-full border rounded-lg px-4 py-2"
                placeholder="Enter organization name"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Contact Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full border rounded-lg px-4 py-2"
                placeholder="contact@organization.org"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Organization Type</label>
              <select
                value={formData.org_type}
                onChange={(e) => setFormData({...formData, org_type: e.target.value})}
                className="w-full border rounded-lg px-4 py-2"
              >
                <option value="ngo">NGO</option>
                <option value="government">Government</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Contact Phone</label>
              <input
                type="tel"
                value={formData.contact_phone}
                onChange={(e) => setFormData({...formData, contact_phone: e.target.value})}
                className="w-full border rounded-lg px-4 py-2"
                placeholder="+1 234 567 8900"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
                className="w-full border rounded-lg px-4 py-2"
                rows={3}
                placeholder="Brief description of your organization"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Registering...' : 'Register Organization'}
            </button>
            <button
              type="button"
              onClick={() => {setIsOrgSignup(false); setIsLogin(true);}}
              className="w-full text-blue-600 py-2 text-sm"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <>
            {/* Login/Signup Form */}
            <form onSubmit={isLogin ? handleLogin : handleRegister} className="space-y-4">
              {!isLogin && (
                <div>
                  <label className="block text-sm font-semibold mb-2">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                    className="w-full border rounded-lg px-4 py-2"
                    placeholder="John Doe"
                  />
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold mb-2">Email</label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full border rounded-lg px-4 py-2"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-2">Password</label>
                <input
                  type="password"
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({...formData, password: e.target.value})}
                  className="w-full border rounded-lg px-4 py-2"
                  placeholder="••••••••"
                />
              </div>
              {!isLogin && (
                <div>
                  <label className="block text-sm font-semibold mb-2">I am a</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({...formData, role: e.target.value})}
                    className="w-full border rounded-lg px-4 py-2"
                  >
                    <option value="victim">Person Needing Help</option>
                    <option value="volunteer">Volunteer</option>
                  </select>
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
              >
                {loading ? 'Please wait...' : isLogin ? 'Login' : 'Sign Up'}
              </button>
            </form>

            {/* Toggle Login/Signup */}
            <div className="mt-6 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-blue-600 hover:underline text-sm"
              >
                {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Login"}
              </button>
            </div>

            {/* Organization Signup Link */}
            <div className="mt-4 pt-4 border-t text-center">
              <button
                onClick={() => setIsOrgSignup(true)}
                className="text-sm text-gray-600 hover:text-blue-600"
              >
                Register as an Organization →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}