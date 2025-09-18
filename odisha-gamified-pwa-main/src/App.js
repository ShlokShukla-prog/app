import React, { useState, useEffect } from 'react';
import Login from './components/login';
import StudentDashboard from './components/StudentDashboard';
import TeacherDashboard from './components/TeachersDashboard';
import SyncService from './sync/syncService';

// Initialize sync (no API by default — it will fall back to a local simulation).
SyncService.init({
  apiUrl: process.env.REACT_APP_API_URL || null,
  pollInterval: 5000,
});

function App() {
  const [user, setUser] = useState(() => {
    // persist user between refreshes for convenience
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });

  // when login changes, persist
  useEffect(() => {
    if (user) localStorage.setItem('currentUser', JSON.stringify(user));
    else localStorage.removeItem('currentUser');
  }, [user]);

  if (!user) {
    return (
      <div className="app">
        <h1>Odisha Gamified Learning</h1>
        <Login onLogin={setUser} />
      </div>
    );
  }

  return (
    <div className="app">
      <header style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
        <div>
          Welcome, <strong>{user.username}</strong> ({user.role})
        </div>
        <div>
          <button className="logout-btn" onClick={() => setUser(null)}>Logout</button>
        </div>
      </header>
      {user.role === 'teacher' ? (
        <TeacherDashboard user={user} />
      ) : (
        <StudentDashboard user={user} />
      )}
    </div>
  );
}

export default App;
