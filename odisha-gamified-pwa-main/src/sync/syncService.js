// src/sync/syncService.js

import * as Queue from './queue';

const DEFAULT_POLL = 5000;

class SyncServiceClass {
  constructor() {
    this.apiUrl = null;
    this.pollInterval = DEFAULT_POLL;
    this._remoteCb = [];
    this._statusCb = [];
    this._poller = null;
    this._working = false;
  }

  init({ apiUrl = null, pollInterval = DEFAULT_POLL } = {}) {
    this.apiUrl = apiUrl;
    this.pollInterval = pollInterval || DEFAULT_POLL;

    // try an initial sync on init
    setTimeout(() => this.syncNow(), 200);

    // listen to online/offline events
    window.addEventListener('online', () => {
      this._emitStatus('online');
      this.syncNow();
      this._startPoll();
    });
    window.addEventListener('offline', () => {
      this._emitStatus('offline');
      this._stopPoll();
    });

    if (navigator.onLine) {
      this._emitStatus('online');
      this._startPoll();
    } else {
      this._emitStatus('offline');
    }
  }

  onRemoteUpdate(cb) {
    if (typeof cb === 'function') this._remoteCb.push(cb);
    return () => {
      this._remoteCb = this._remoteCb.filter(x => x !== cb);
    };
  }

  onStatusChange(cb) {
    if (typeof cb === 'function') this._statusCb.push(cb);
    return () => {
      this._statusCb = this._statusCb.filter(x => x !== cb);
    };
  }

  _emitRemote(state) {
    this._remoteCb.forEach(cb => {
      try { cb(state); } catch (e) { console.error(e); }
    });
  }
  _emitStatus(status) {
    this._statusCb.forEach(cb => {
      try { cb(status); } catch (e) { console.error(e); }
    });
  }

  _startPoll() {
    if (this._poller) return;
    this._poller = setInterval(() => {
      if (navigator.onLine) this.syncNow();
    }, this.pollInterval);
  }
  _stopPoll() {
    if (this._poller) {
      clearInterval(this._poller);
      this._poller = null;
    }
  }

  async pushAction(action) {
    // store locally first
    Queue.pushToOutbox(action);
    // attempt immediate sync if online
    if (navigator.onLine) {
      await this.syncNow();
    }
  }

  async syncNow() {
    if (this._working) return;
    this._working = true;
    this._emitStatus(navigator.onLine ? 'syncing' : 'offline');

    try {
      // flush outbox
      let outbox = Queue.getOutbox();
      if (outbox.length > 0) {
        if (this.apiUrl) {
          // attempt to POST actions to server
          try {
            const resp = await fetch(this.apiUrl + '/sync/actions', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ actions: outbox })
            });
            if (!resp.ok) throw new Error('server responded ' + resp.status);
          } catch (e) {
            console.warn('Failed to send actions to server, will retry later', e);
            this._emitStatus('offline');
            this._working = false;
            return;
          }
          // if success, clear outbox
          Queue.clearOutbox();
        } else {
          // local simulation: apply actions to local "serverState" stored in localStorage
          const serverRaw = localStorage.getItem('sim_server_state_v1');
          const server = serverRaw ? JSON.parse(serverRaw) : { courses: [], points: {} };
          outbox.forEach(act => {
            if (act.type === 'add_course') {
              server.courses = server.courses || [];
              if (!server.courses.includes(act.course)) server.courses.push(act.course);
            } else if (act.type === 'points') {
              server.points = server.points || {};
              server.points[act.username] = (server.points[act.username] || 0) + Number(act.points || 0);
            }
          });
          localStorage.setItem('sim_server_state_v1', JSON.stringify(server));
          Queue.clearOutbox();
        }
      }

      // pull latest server state
      let state = null;
      if (this.apiUrl) {
        try {
          const resp = await fetch(this.apiUrl + '/sync/state');
          if (resp.ok) {
            state = await resp.json();
          } else {
            console.warn('Failed to fetch server state', resp.status);
          }
        } catch (e) {
          console.warn('Failed to fetch server state', e);
        }
      } else {
        const serverRaw = localStorage.getItem('sim_server_state_v1');
        state = serverRaw ? JSON.parse(serverRaw) : { courses: [], points: {} };
      }

      // If we have a state, notify subscribers
      if (state) this._emitRemote(state);

      this._emitStatus('idle');
    } catch (e) {
      console.error('syncNow error', e);
      this._emitStatus('error');
    } finally {
      this._working = false;
    }
  }
}

const SyncService = new SyncServiceClass();
export default SyncService;
