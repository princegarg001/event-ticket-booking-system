import { Link, NavLink, Outlet } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/useAuth';
import { cn } from '@/lib/cn';

const navLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    'whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
  );

export function AppShell() {
  const { user, isAdmin, logout } = useAuth();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur">
        <nav
          className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3"
          aria-label="Main"
        >
          <Link
            to="/"
            className="mr-4 flex items-center gap-2 text-lg font-semibold text-slate-900"
          >
            <img src="/ticket.svg" alt="" className="h-6 w-6" />
            Ticketly
          </Link>
          {/* On small screens the links drop to their own scrollable row under the brand. */}
          <div className="order-last -mx-1 flex w-full gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
            <NavLink to="/" end className={navLink}>
              Events
            </NavLink>
            {user && (
              <NavLink to="/bookings" className={navLink}>
                My bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin/events" className={navLink}>
                Manage events
              </NavLink>
            )}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {user ? (
              <>
                <span className="hidden text-sm text-slate-500 sm:inline">{user.name}</span>
                <Button variant="ghost" size="sm" onClick={logout}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-sm font-medium text-slate-600 hover:text-slate-900"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-400">
        Ticketly · built test-first
      </footer>
    </div>
  );
}
