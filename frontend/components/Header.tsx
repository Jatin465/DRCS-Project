import { useState } from "react";
import { useRouter } from "next/router";

type HeaderProps = {
  user: any;
};

export default function Header({ user }: HeaderProps) {
  const router = useRouter();
  const [showMenu, setShowMenu] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/');
  };

  const getRoleBadge = (role: string) => {
    const badges = {
      admin: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Admin' },
      volunteer: { bg: 'bg-green-100', text: 'text-green-700', label: 'Volunteer' },
      victim: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'User' },
    };
    const badge = badges[role as keyof typeof badges] || badges.victim;
    return (
      <span className={`${badge.bg} ${badge.text} px-3 py-1 rounded-full text-xs font-semibold`}>
        {badge.label}
      </span>
    );
  };

  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-4">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">DRMS</h2>
              <p className="text-xs text-gray-600">Disaster Relief Management</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="hidden md:flex items-center gap-6">
            {user?.role === 'admin' && (
              <>
                <a href="/admin" className="text-gray-700 hover:text-blue-600 font-medium transition">
                  Dashboard
                </a>
                <a href="/volunteer" className="text-gray-700 hover:text-blue-600 font-medium transition">
                  Incidents
                </a>
              </>
            )}
            {user?.role === 'volunteer' && (
              <a href="/volunteer" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Dashboard
              </a>
            )}
            {user?.role === 'victim' && (
              <a href="/victim" className="text-gray-700 hover:text-blue-600 font-medium transition">
                Dashboard
              </a>
            )}
          </nav>

          {/* User Menu */}
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="flex items-center gap-3 px-4 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              <div className="text-right">
                <div className="font-semibold text-gray-800">{user?.full_name || 'User'}</div>
                <div className="text-xs text-gray-600">{user?.email}</div>
              </div>
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                {user?.full_name?.charAt(0) || 'U'}
              </div>
            </button>

            {/* Dropdown Menu */}
            {showMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border overflow-hidden">
                <div className="p-4 border-b bg-gray-50">
                  <div className="font-semibold text-gray-800 mb-1">{user?.full_name}</div>
                  <div className="text-sm text-gray-600 mb-2">{user?.email}</div>
                  {getRoleBadge(user?.role)}
                </div>
                <div className="py-2">
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      if (user?.role === 'admin') router.push('/admin');
                      else if (user?.role === 'volunteer') router.push('/volunteer');
                      else router.push('/victim');
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    Dashboard
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false);
                      handleLogout();
                    }}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 text-red-600 flex items-center gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}