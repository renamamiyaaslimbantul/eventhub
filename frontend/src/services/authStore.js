/**
 * AuthStore — manajemen sesi JWT & profil user secara reaktif tanpa reload halaman.
 */

const TOKEN_KEY = 'eventhub_jwt_token';
const USER_KEY = 'eventhub_user';

function loadInitialUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

let state = {
  token: localStorage.getItem(TOKEN_KEY) || null,
  user: loadInitialUser(),
};

const listeners = new Set();

function notify() {
  const snapshot = authStore.getState();
  listeners.forEach((fn) => fn(snapshot));
}

export const authStore = {
  getState() {
    const isAuthenticated = Boolean(state.token && state.user);
    return {
      token: state.token,
      user: state.user,
      isAuthenticated,
      isAdmin: isAuthenticated && state.user?.role === 'admin',
      isParticipant: isAuthenticated && state.user?.role === 'participant',
    };
  },

  setSession({ token, user }) {
    state = { token, user };
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    notify();
  },

  updateUser(user) {
    state = { ...state, user };
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    notify();
  },

  clearSession() {
    const hadToken = Boolean(state.token);
    state = { token: null, user: null };
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    if (hadToken) notify();
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
