import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [lastEventAt, setLastEventAt] = useState(0);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const showToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  useEffect(() => {
    // Determine Socket URL dynamically based on environment
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
        ? window.location.origin.replace(':5173', ':5001') 
        : null);

    if (!socketUrl) {
      console.log('📡 Real-time Socket Server URL not configured for production environment. Polling mode active.');
      if (!user) return;
      const pollTimer = setInterval(() => {
        setLastEventAt(Date.now());
      }, 15000);
      return () => clearInterval(pollTimer);
    }

    const newSocket = io(socketUrl, {
      auth: {
        token: localStorage.getItem('smartwaste_token') || ''
      },
      transports: ['websocket', 'polling'],
      autoConnect: true
    });

    newSocket.on('connect', () => {
      console.log('📡 Connected to SmartWaste Real-time Socket Server:', newSocket.id);
      if (user) {
        newSocket.emit('join_rooms', { role: user.role, userId: user.id });
      }
    });

    // Listen for Real-Time Event Notifications
    newSocket.on('complaint:created', (data) => {
      addNotification({ id: Date.now(), type: 'info', title: 'New Waste Report', message: data.message, time: 'Just now' });
      setLastEventAt(Date.now());
    });

    newSocket.on('task:assigned', (data) => {
      addNotification({ id: Date.now(), type: 'warning', title: 'New Task Assigned', message: data.message, time: 'Just now' });
      setLastEventAt(Date.now());
    });

    newSocket.on('complaint:resolved', (data) => {
      addNotification({ id: Date.now(), type: 'success', title: 'Task Resolved!', message: data.message, time: 'Just now' });
      setLastEventAt(Date.now());
    });

    newSocket.on('complaint:updated', (data) => {
      addNotification({ id: Date.now(), type: 'info', title: 'Status Update', message: data.message, time: 'Just now' });
      setLastEventAt(Date.now());
    });

    newSocket.on('task:status_changed', () => {
      setLastEventAt(Date.now());
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const addNotification = (notif) => {
    setNotifications((prev) => [notif, ...prev.slice(0, 9)]);
  };

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        removeNotification,
        addNotification,
        lastEventAt,
        toasts,
        showToast,
        dismissToast
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
