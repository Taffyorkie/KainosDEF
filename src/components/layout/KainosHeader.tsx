/**
 * Kainos-branded application header — top navigation bar.
 * Kainos brand colours: Navy (#1A1A2E) background, Red (#E63946) accents.
 *
 * Right side:
 *   1. Demo user selector — grouped by role (all DEF roles).
 *   2. Navigation links — Projects, Sector Report, Actions, AI Chat, Admin.
 *
 * @module KainosHeader
 */
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { DEMO_USERS } from '../../data/demoUsers';
import type { UserRole } from '../../data/mockData';

// ─── Role grouping ─────────────────────────────────────────────────────────────

const ROLE_LABELS: Record<UserRole, string> = {
  'delivery-manager': 'Delivery Manager',
  'sector-leader':    'Sector Leader',
  'account-manager':  'Account Manager',
  'pmo':              'PMO / Portfolio Lead',
  'admin':            'Admin',
};

const ROLE_ORDER: UserRole[] = [
  'sector-leader', 'delivery-manager', 'account-manager', 'pmo', 'admin',
];

const GROUPED_USERS = ROLE_ORDER.map((role) => ({
  role,
  label: ROLE_LABELS[role],
  users: DEMO_USERS.filter((u) => u.role === role),
}));

// ─── Nav links ─────────────────────────────────────────────────────────────────

const NAV_LINKS: Array<{ label: string; to: string; roles?: UserRole[] }> = [
  { label: 'Projects',       to: '/projects' },
  { label: 'Sector Report',  to: '/sector-report',  roles: ['sector-leader', 'pmo', 'admin'] },
  { label: 'Actions',        to: '/actions',         roles: ['sector-leader', 'pmo', 'admin', 'delivery-manager'] },
  { label: 'AI Chat',        to: '/ai-chat' },
  { label: 'Admin',          to: '/admin',            roles: ['admin'] },
];

// ─── Component ─────────────────────────────────────────────────────────────────

export default function KainosHeader() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { user, login } = useAuth();

  function handleUserChange(e: React.ChangeEvent<HTMLSelectElement>) {
    login(e.target.value);
  }

  const visibleLinks = NAV_LINKS.filter(
    (link) => !link.roles || (user && link.roles.includes(user.role))
  );

  return (
    <header className="bg-[#1A1A2E] text-white shadow-lg">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6">
        <div className="flex items-center h-14 gap-4">

          {/* ── Kainos wordmark ───────────────────────────────────────────── */}
          <button
            onClick={() => navigate('/projects')}
            className="flex items-center gap-2 shrink-0 focus:outline-none focus:ring-2 focus:ring-[#E63946] rounded"
          >
            <div className="flex items-center justify-center w-8 h-8 bg-[#E63946] rounded font-black text-white text-sm leading-none">
              K
            </div>
            <span className="font-bold text-base tracking-tight hidden sm:block">
              Kainos
            </span>
            <span className="text-[#E63946] mx-1 hidden md:block font-light" aria-hidden="true">|</span>
            <span className="text-sm font-semibold text-white/90 hidden md:block tracking-wide">
              Delivery Excellence Framework
            </span>
          </button>

          {/* ── Nav links ────────────────────────────────────────────────── */}
          <nav className="hidden lg:flex items-center gap-1 ml-4 flex-1">
            {visibleLinks.map((link) => {
              const isActive = location.pathname === link.to ||
                (link.to !== '/projects' && location.pathname.startsWith(link.to));
              return (
                <button
                  key={link.to}
                  onClick={() => navigate(link.to)}
                  className={[
                    'px-3 py-1.5 rounded text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-[#E63946] text-white'
                      : 'text-white/80 hover:text-white hover:bg-white/10',
                  ].join(' ')}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* ── Spacer ───────────────────────────────────────────────────── */}
          <div className="flex-1 lg:hidden" />

          {/* ── Demo user selector ───────────────────────────────────────── */}
          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <span className="hidden sm:flex items-center gap-2">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#E63946] text-white text-xs font-bold shrink-0">
                  {user.initials}
                </span>
                <span className="text-xs text-white/80 hidden md:block max-w-[120px] truncate">
                  {user.name}
                </span>
              </span>
            )}
            <select
              value={user?.id ?? ''}
              onChange={handleUserChange}
              className="text-xs bg-white/10 text-white border border-white/20 rounded px-2 py-1 cursor-pointer max-w-[160px] focus:outline-none focus:ring-1 focus:ring-[#E63946]"
              aria-label="Switch demo user"
            >
              {!user && <option value="">Select user…</option>}
              {GROUPED_USERS.map((group) => (
                <optgroup key={group.role} label={group.label}>
                  {group.users.map((u) => (
                    <option key={u.id} value={u.id} className="text-black bg-white">
                      {u.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Mobile nav ───────────────────────────────────────────────────── */}
      <div className="lg:hidden border-t border-white/10 px-4 pb-2 flex gap-1 overflow-x-auto">
        {visibleLinks.map((link) => {
          const isActive = location.pathname === link.to ||
            (link.to !== '/projects' && location.pathname.startsWith(link.to));
          return (
            <button
              key={link.to}
              onClick={() => navigate(link.to)}
              className={[
                'px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap',
                isActive
                  ? 'bg-[#E63946] text-white'
                  : 'text-white/80 hover:text-white hover:bg-white/10',
              ].join(' ')}
            >
              {link.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
