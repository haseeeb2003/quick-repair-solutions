import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { UI_TEXT } from '../i18n/translations';

const AppContext = createContext(null);

const DEFAULT_LOCATION = {
  city: 'Karachi',
  area: 'Gulshan-e-Iqbal',
  lat: 24.9207,
  lng: 67.0924,
  source: 'preset'
};

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('qrs_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [trades, setTrades] = useState([]);
  const [locations, setLocations] = useState([]);
  const [lang, setLang] = useState(() => localStorage.getItem('qrs_lang') || 'en');
  const [guideOpen, setGuideOpen] = useState(() => {
    const saved = localStorage.getItem('qrs_guide_v2');
    return saved === 'true';
  });
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [viewerLocation, setViewerLocation] = useState(() => {
    try {
      const saved = localStorage.getItem('qrs_location');
      return saved ? JSON.parse(saved) : DEFAULT_LOCATION;
    } catch {
      return DEFAULT_LOCATION;
    }
  });
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 3600);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('lang-ur', lang === 'ur');
    document.documentElement.lang = lang === 'ur' ? 'ur' : 'en';
    localStorage.setItem('qrs_lang', lang);
  }, [lang]);

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'en' ? 'ur' : 'en'));
  }, []);

  const toggleGuide = useCallback(() => {
    setGuideOpen((prev) => {
      const next = !prev;
      localStorage.setItem('qrs_guide_v2', String(next));
      return next;
    });
  }, []);

  const t = useCallback(
    (key) => {
      return UI_TEXT[lang]?.[key] || UI_TEXT.en[key] || key;
    },
    [lang]
  );

  // Load trade catalog & neighborhood coordinates
  useEffect(() => {
    apiRequest('/api/meta/catalog')
      .then((data) => {
        setTrades(data.trades || []);
        setLocations(data.locations || []);
      })
      .catch((err) => console.error('Failed to load catalog:', err));
  }, []);

  // Verify stored JWT session on startup
  useEffect(() => {
    const token = localStorage.getItem('qrs_token');
    if (!token) {
      setAuthLoading(false);
      return;
    }
    apiRequest('/api/auth/me')
      .then((data) => {
        setUser(data.user);
        localStorage.setItem('qrs_user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('qrs_token');
        localStorage.removeItem('qrs_user');
        setUser(null);
      })
      .finally(() => setAuthLoading(false));
  }, []);

  const updateViewerLocation = useCallback((loc) => {
    setViewerLocation(loc);
    localStorage.setItem('qrs_location', JSON.stringify(loc));
  }, []);

  const detectBrowserGps = useCallback(
    (onSuccess) => {
      if (!navigator.geolocation) {
        notify('Browser GPS is not supported on this device. Please choose your area.', 'error');
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            city: viewerLocation.city || 'My GPS Area',
            area: 'Live GPS Pin',
            lat: Math.round(pos.coords.latitude * 10000) / 10000,
            lng: Math.round(pos.coords.longitude * 10000) / 10000,
            source: 'gps'
          };
          updateViewerLocation(next);
          notify('GPS location updated! Showing closest service providers near you.');
          if (onSuccess) onSuccess(next);
        },
        () => {
          notify('GPS permission declined — pick your city & neighborhood instead.', 'error');
          setLocationModalOpen(true);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    },
    [notify, updateViewerLocation, viewerLocation.city]
  );

  const login = async (identifier, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { identifier, password }
    });
    localStorage.setItem('qrs_token', data.token);
    localStorage.setItem('qrs_user', JSON.stringify(data.user));
    setUser(data.user);
    if (data.user.location?.coordinates?.length === 2) {
      updateViewerLocation({
        city: data.user.city,
        area: data.user.area,
        lng: data.user.location.coordinates[0],
        lat: data.user.location.coordinates[1],
        source: 'account'
      });
    }
    return data.user;
  };

  const signup = async (payload) => {
    const data = await apiRequest('/api/auth/signup', {
      method: 'POST',
      body: payload
    });
    localStorage.setItem('qrs_token', data.token);
    localStorage.setItem('qrs_user', JSON.stringify(data.user));
    setUser(data.user);
    if (data.user.location?.coordinates?.length === 2) {
      updateViewerLocation({
        city: data.user.city,
        area: data.user.area,
        lng: data.user.location.coordinates[0],
        lat: data.user.location.coordinates[1],
        source: 'account'
      });
    }
    return data.user;
  };

  const updateProfile = async (patch) => {
    const data = await apiRequest('/api/auth/me', {
      method: 'PATCH',
      body: patch
    });
    setUser(data.user);
    localStorage.setItem('qrs_user', JSON.stringify(data.user));
    return data.user;
  };

  const toggleSavedItem = async (targetType, targetId) => {
    if (!user) {
      notify('Please log in to save favorite service providers & packages.', 'error');
      return false;
    }
    const res = await apiRequest('/api/saved/toggle', {
      method: 'POST',
      body: { targetType, targetId }
    });
    const updatedUser = {
      ...user,
      savedLaborers: res.savedLaborerIds,
      savedServices: res.savedServiceIds
    };
    setUser(updatedUser);
    localStorage.setItem('qrs_user', JSON.stringify(updatedUser));
    notify(res.saved ? 'Saved to your favorites!' : 'Removed from saved list.');
    return res.saved;
  };

  const logout = () => {
    localStorage.removeItem('qrs_token');
    localStorage.removeItem('qrs_user');
    setUser(null);
    notify('Logged out cleanly.');
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        authLoading,
        trades,
        locations,
        lang,
        toggleLang,
        t,
        guideOpen,
        toggleGuide,
        viewerLocation,
        updateViewerLocation,
        detectBrowserGps,
        locationModalOpen,
        setLocationModalOpen,
        login,
        signup,
        updateProfile,
        toggleSavedItem,
        logout,
        toast,
        notify
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
