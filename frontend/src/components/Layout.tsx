import { Link } from 'react-router-dom';
import { User } from '../lib/api';
import { Button } from '@/components/ui/button';
import { Briefcase, LogOut, User as UserIcon } from 'lucide-react';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ user, onLogout, children }: LayoutProps) {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2 text-xl font-bold text-blue-600">
                <Briefcase className="w-6 h-6" />
                JobMarket
              </Link>
              
              {user.user_type === 'employer' ? (
                <div className="flex gap-4">
                  <Link to="/" className="text-gray-700 hover:text-blue-600">
                    My Jobs
                  </Link>
                  <Link to="/post-job" className="text-gray-700 hover:text-blue-600">
                    Post Job
                  </Link>
                </div>
              ) : (
                <div className="flex gap-4">
                  <Link to="/" className="text-gray-700 hover:text-blue-600">
                    Browse Jobs
                  </Link>
                  <Link to="/applications" className="text-gray-700 hover:text-blue-600">
                    My Applications
                  </Link>
                  <Link to="/profile" className="text-gray-700 hover:text-blue-600">
                    Profile
                  </Link>
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <UserIcon className="w-4 h-4" />
                <span>{user.name}</span>
                <span className="text-gray-400">({user.user_type})</span>
              </div>
              <Button variant="outline" size="sm" onClick={onLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
