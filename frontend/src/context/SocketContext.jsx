import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
      }
      return;
    }

    const newSocket = io('http://localhost:5000');
    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Socket client connected:', newSocket.id);
      // Join personal room for updates
      newSocket.emit('joinUser', user._id);
    });

    newSocket.on('notification', (notif) => {
      console.log('Received notification:', notif);
      setNotifications((prev) => [
        {
          id: Math.random().toString(36).substring(2, 11),
          timestamp: new Date(),
          read: false,
          ...notif
        },
        ...prev
      ]);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  const clearNotifications = () => {
    setNotifications([]);
  };

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  return (
    <SocketContext.Provider value={{ socket, notifications, clearNotifications, markAsRead }}>
      {children}
    </SocketContext.Provider>
  );
};
