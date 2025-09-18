import React, { useState, useEffect } from 'react';
import SyncService from '../sync/syncService';

export default function TeacherDashboard({ user }) {
  const username = user?.username || 'teacher';
  const [courses, setCourses] = useState(() => {
    const saved = localStorage.getItem('courses');
    return saved ? JSON.parse(saved) : [];
  });
  const [newCourse, setNewCourse] = useState('');
  const [syncStatus, setSyncStatus] = useState('idle');

  useEffect(() => {
    // subscribe to remote updates; when courses change on server, update local
    const unsubscribe = SyncService.onRemoteUpdate(state => {
      if (!state) return;
      const remoteCourses = state.courses || [];
      const localCourses = JSON.parse(localStorage.getItem('courses') || '[]');
      if (JSON.stringify(remoteCourses) !== JSON.stringify(localCourses)) {
        localStorage.setItem('courses', JSON.stringify(remoteCourses));
        setCourses(remoteCourses);
      }
    });
    const unsubscribeStatus = SyncService.onStatusChange(s => setSyncStatus(s));
    // initial sync
    SyncService.syncNow();
    return () => {
      unsubscribe && unsubscribe();
      unsubscribeStatus && unsubscribeStatus();
    };
  }, []);

  const addCourse = () => {
    if (!newCourse.trim()) return;
    const updated = [...courses, newCourse.trim()];
    setCourses(updated);
    localStorage.setItem('courses', JSON.stringify(updated));

    // push an action to sync queue
    const action = {
      id: 'action-' + Date.now() + '-' + Math.random().toString(36).slice(2,8),
      type: 'add_course',
      course: newCourse.trim(),
      teacher: username,
      ts: Date.now()
    };
    SyncService.pushAction(action);

    setNewCourse('');
  };

  return (
    <div className="dashboard">
      <h2>Teacher Dashboard</h2>
      <p style={{fontSize:12, color:'#666'}}>Sync: {syncStatus}</p>
      <label style={{display:'block', marginBottom:8}}>
        New Course:
        <input
          value={newCourse}
          onChange={e => setNewCourse(e.target.value)}
          placeholder="Course name"
          style={{marginLeft:8}}
        />
      </label>
      <button onClick={addCourse}>Add Course</button>

      {courses.length === 0 ? (
        <p>No courses added yet.</p>
      ) : (
        <ul>
          {courses.map((course, idx) => (
            <li key={idx}>{course}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
