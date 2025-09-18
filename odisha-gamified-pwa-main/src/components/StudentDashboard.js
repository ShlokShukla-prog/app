import React, { useState, useEffect } from 'react';
import SyncService from '../sync/syncService';

export default function StudentDashboard({ user }) {
  const username = user?.username || 'student';

  const [points, setPoints] = useState(() => {
    const saved = localStorage.getItem('points');
    return saved ? Number(saved) : 0;
  });
  const [syncStatus, setSyncStatus] = useState('idle');

  // When a remote update comes in, reconcile points for this student
  useEffect(() => {
    const unsubscribe = SyncService.onRemoteUpdate(state => {
      if (!state) return;
      const remotePoints = (state.points && state.points[username]) ? Number(state.points[username]) : 0;
      const localPoints = Number(localStorage.getItem('points') || 0);
      if (remotePoints !== localPoints) {
        localStorage.setItem('points', remotePoints);
        setPoints(remotePoints);
      }
    });
    const unsubscribeStatus = SyncService.onStatusChange(s => setSyncStatus(s));
    // initial sync: pull server state and reconcile for this user
    SyncService.syncNow();
    return () => {
      unsubscribe && unsubscribe();
      unsubscribeStatus && unsubscribeStatus();
    };
  }, [username]);

  const addPoints = () => {
    const earned = Math.floor(Math.random() * 10) + 1;
    const newPoints = points + earned;
    setPoints(newPoints);
    localStorage.setItem('points', newPoints);

    // create an action and push to sync queue
    const action = {
      id: 'action-' + Date.now() + '-' + Math.random().toString(36).slice(2,8),
      type: 'points',
      username,
      points: earned,
      ts: Date.now()
    };
    SyncService.pushAction(action);

    // optionally give feedback to the user
    try {
      // if in a UI with toasts you can replace alert
      alert(`Great! You earned ${earned} points.`);
    } catch (e) {
      // ignore
    }
  };

  return (
    <div className="dashboard">
      <h2>Student Dashboard</h2>
      <p>Total Points: <strong>{points}</strong></p>
      <p style={{fontSize:12, color:'#666'}}>Sync: {syncStatus}</p>
      <button onClick={addPoints}>Take Quiz (Earn points)</button>
      <ul>
        <li>Math Challenge</li>
        <li>Vocabulary Builder</li>
        <li>Science Quiz</li>
      </ul>
    </div>
  );
}
