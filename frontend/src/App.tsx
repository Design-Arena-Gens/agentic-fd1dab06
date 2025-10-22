import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { User } from './lib/api';
import { getAuth, clearAuth } from './lib/auth';
import Login from './pages/Login';
import Signup from './pages/Signup';
import EmployerDashboard from './pages/EmployerDashboard';
import JobSeekerDashboard from './pages/JobSeekerDashboard';
import PostJob from './pages/PostJob';
import JobDetails from './pages/JobDetails';
import Profile from './pages/Profile';
import Applications from './pages/Applications';

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { user: storedUser } = getAuth();
    setUser(storedUser);
    setLoading(false);
  }, []);

  const handleLogout = () => {
    clearAuth();
    setUser(null);
  };

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!user ? <Login setUser={setUser} /> : <Navigate to="/" />} />
        <Route path="/signup" element={!user ? <Signup setUser={setUser} /> : <Navigate to="/" />} />
        
        {user?.user_type === 'employer' ? (
          <>
            <Route path="/" element={<EmployerDashboard user={user} onLogout={handleLogout} />} />
            <Route path="/post-job" element={<PostJob user={user} onLogout={handleLogout} />} />
            <Route path="/job/:jobId" element={<JobDetails user={user} onLogout={handleLogout} />} />
          </>
        ) : user?.user_type === 'jobseeker' ? (
          <>
            <Route path="/" element={<JobSeekerDashboard user={user} onLogout={handleLogout} />} />
            <Route path="/profile" element={<Profile user={user} onLogout={handleLogout} />} />
            <Route path="/applications" element={<Applications user={user} onLogout={handleLogout} />} />
            <Route path="/job/:jobId" element={<JobDetails user={user} onLogout={handleLogout} />} />
          </>
        ) : (
          <Route path="*" element={<Navigate to="/login" />} />
        )}
        
        <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
      </Routes>
    </Router>
  );
}

export default App;
