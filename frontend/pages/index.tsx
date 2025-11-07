import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import LoginModal from "../components/LoginModal";

export default function LandingPage() {
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);
  const [loginRole, setLoginRole] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = localStorage.getItem('user');
    
    if (token && userData) {
      const user = JSON.parse(userData);
      if (user.role === 'admin') {
        router.push('/admin');
      } else if (user.role === 'volunteer') {
        router.push('/volunteer');
      } else {
        router.push('/victim');
      }
    }
  }, []);

  const handleVictimClick = () => {
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/victim');
    } else {
      setLoginRole('victim');
      setShowLogin(true);
    }
  };

  const handleVolunteerClick = () => {
    const token = localStorage.getItem('token');
    if (token) {
      router.push('/volunteer');
    } else {
      setLoginRole('volunteer');
      setShowLogin(true);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header with Login */}
      <header className="absolute top-0 right-0 p-6 z-10">
        <button
          onClick={() => {
            setLoginRole(null);
            setShowLogin(true);
          }}
          className="flex items-center gap-2 bg-white px-6 py-3 rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 border border-gray-200"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span className="font-semibold">Login / Sign Up</span>
        </button>
      </header>

      {/* Hero Section */}
      <div className="container mx-auto px-6 pt-24 pb-16">
        <div className="text-center mb-20 space-y-6">
          {/* ✅ FIXED: Proper spacing and no overlap */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent leading-tight px-4">
            Disaster Relief Management
          </h1>
          <p className="text-lg sm:text-xl text-gray-600 max-w-2xl mx-auto px-4 leading-relaxed">
            Connecting communities in crisis. Report incidents, coordinate relief efforts, 
            and make a difference when it matters most.
          </p>
        </div>

        {/* View Selection Cards */}
        <div className="grid md:grid-cols-2 gap-8 max-w-5xl mx-auto">
          {/* Victim View */}
          <div 
            onClick={handleVictimClick}
            className="group cursor-pointer bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:scale-105 border-2 border-transparent hover:border-red-500"
          >
            <div className="bg-gradient-to-br from-red-500 to-pink-600 w-20 h-20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold mb-4 text-gray-800">I Need Help</h2>
            <p className="text-gray-600 mb-6 text-lg">
              Report emergencies, request assistance, and get connected with relief resources in your area.
            </p>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                Report incidents in real-time
              </li>
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                Track emergency response
              </li>
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                Access relief resources
              </li>
            </ul>
            <div className="flex items-center text-red-600 font-semibold group-hover:gap-3 gap-2 transition-all">
              Enter as Victim
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>

          {/* Volunteer View */}
          <div 
            onClick={handleVolunteerClick}
            className="group cursor-pointer bg-white rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:scale-105 border-2 border-transparent hover:border-green-500"
          >
            <div className="bg-gradient-to-br from-green-500 to-emerald-600 w-20 h-20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
              <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold mb-4 text-gray-800">I Can Help</h2>
            <p className="text-gray-600 mb-6 text-lg">
              Join relief efforts, respond to incidents, and coordinate with organizations to provide assistance.
            </p>
            <ul className="space-y-3 mb-6">
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                View nearby incidents
              </li>
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Coordinate with teams
              </li>
              <li className="flex items-center gap-3 text-gray-700">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Make real impact
              </li>
            </ul>
            <div className="flex items-center text-green-600 font-semibold group-hover:gap-3 gap-2 transition-all">
              Enter as Volunteer
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </div>
          </div>
        </div>

        {/* Stats Section */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          <div className="text-center">
            <div className="text-4xl font-bold text-blue-600 mb-2">24/7</div>
            <div className="text-gray-600">Available</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-green-600 mb-2">Fast</div>
            <div className="text-gray-600">Response</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-purple-600 mb-2">Real-time</div>
            <div className="text-gray-600">Tracking</div>
          </div>
          <div className="text-center">
            <div className="text-4xl font-bold text-orange-600 mb-2">Secure</div>
            <div className="text-gray-600">Platform</div>
          </div>
        </div>
      </div>

      {/* Login Modal */}
      {showLogin && (
        <LoginModal 
          onClose={() => setShowLogin(false)} 
          defaultRole={loginRole}
        />
      )}
    </div>
  );
}