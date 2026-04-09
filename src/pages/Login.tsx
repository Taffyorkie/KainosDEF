/**
 * Login / demo user switcher page.
 * All users share password: Password1
 * @module Login
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS, DEMO_PASSWORD, getUserByEmail, ROLE_EXAMPLES } from '../data/demoUsers';
import type { UserRole } from '../data/mockData';

export default function Login() {
  const { login }  = useAuth();
  const navigate   = useNavigate();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');

  function pickRole(userId: string) {
    const user = DEMO_USERS.find((u) => u.id === userId);
    if (user) {
      setEmail(user.email);
      setPassword(DEMO_PASSWORD);
      setError('');
    }
  }

  function quickSignIn(role: UserRole) {
    const example = ROLE_EXAMPLES[role];
    if (!example) return;
    login(example.userId);
    navigate('/projects');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== DEMO_PASSWORD) { setError('Incorrect password. Use: Password1'); return; }
    const user = getUserByEmail(email);
    if (!user) { setError('Email not found in demo user directory.'); return; }
    login(user.id);
    navigate('/projects');
  }

  return (
    <div className="min-h-screen grid grid-cols-1 md:grid-cols-2">
      {/* Left: branding */}
      <div className="hidden md:flex flex-col justify-center p-12 bg-[#1A1A2E] text-white">
        <div className="max-w-md">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#E63946] rounded-lg mb-4">
            <span className="text-white font-black text-2xl">K</span>
          </div>
          <h1 className="text-3xl font-bold mb-2">Kainos</h1>
          <h2 className="text-xl font-semibold mb-4">Delivery Excellence Framework</h2>
          <p className="text-white/80 text-sm mb-6">Delivering Excellence, Together — a lightweight delivery health platform for Kainos teams.</p>

          <div className="space-y-3">
            <p className="text-xs text-white/70 font-semibold">Demo quick sign-in</p>
            <div className="flex gap-2">
              <button onClick={() => quickSignIn('delivery-manager')} className="def-button w-full text-sm">Delivery Manager</button>
              <button onClick={() => quickSignIn('sector-leader')} className="def-button w-full text-sm">Sector Leader</button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => quickSignIn('admin')} className="def-button w-full text-sm">Admin</button>
            </div>
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-md">
          <h2 className="text-[#1A1A2E] font-bold text-2xl mb-4">Sign in</h2>
          <p className="text-def-sm text-gray-500 mb-4">Use the demo users for rapid exploration. All accounts use password <strong>Password1</strong>.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="def-label">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="def-input"
                placeholder="name@kainos.com"
                required
              />
            </div>
            <div>
              <label className="def-label">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="def-input"
                placeholder="Password1"
                required
              />
              <p className="text-xs text-gray-400 mt-1">Demo password: Password1</p>
            </div>

            {error && (
              <p className="text-red-600 text-sm bg-red-50 border border-red-200 rounded p-2">
                {error}
              </p>
            )}

            <button type="submit" className="def-button w-full justify-center">Sign in</button>
          </form>

          <div className="mt-6">
            <p className="text-def-xs text-gray-500 mb-2">Or quick-fill an example user:</p>
            <div className="flex gap-2">
              {Object.entries(ROLE_EXAMPLES).map(([rk, example]) => (
                <button
                  key={rk}
                  onClick={() => pickRole(example.userId)}
                  className="bg-gray-50 border border-gray-200 rounded px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full"
                >
                  {rk.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
