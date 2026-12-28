import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../config/jwt.js';

let io = null;

export const initSocket = (socketIoInstance) => {
  io = socketIoInstance;

  io.on('connection', (socket) => {
    console.log(`[Socket.IO] Client connected: ${socket.id}`);

    // If handshake includes a JWT, attach verified identity
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        const decoded = jwt.verify(token, getJwtSecret());
        socket.userAuth = decoded;
      } catch (err) {
        console.warn(`[Socket.IO] Invalid handshake token from ${socket.id}`);
      }
    }

    // Join room based on verified user role and user ID
    socket.on('join_rooms', (payload) => {
      const { role, userId } = payload || {};
      const effectiveRole = socket.userAuth?.role || role;
      const effectiveUserId = socket.userAuth?.id || userId;

      if (effectiveRole) {
        socket.join(`role:${effectiveRole}`);
        console.log(`[Socket.IO] Socket ${socket.id} joined room role:${effectiveRole}`);
      }
      if (effectiveUserId) {
        socket.join(`user:${effectiveUserId}`);
        console.log(`[Socket.IO] Socket ${socket.id} joined room user:${effectiveUserId}`);
      }
    });

    // Handle worker live GPS stream
    socket.on('worker:location', (data) => {
      io.to(['role:Authority', 'role:Admin']).emit('worker:location_updated', data);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
    });
  });
};

export const getIO = () => {
  return io;
};

// Helper notification emitters
export const emitComplaintCreated = (complaint) => {
  if (io) {
    console.log(`[Socket.IO] Emitting complaint:created for #${complaint._id}`);
    io.to(['role:Authority', 'role:Admin']).emit('complaint:created', {
      message: `New ${complaint.severity} severity complaint reported in ${complaint.location?.area || 'Zone'}`,
      complaint
    });
  }
};

export const emitTaskAssigned = (complaint, workerId) => {
  if (io) {
    console.log(`[Socket.IO] Emitting task:assigned to worker ${workerId}`);
    io.to(`user:${workerId}`).emit('task:assigned', {
      message: `New task assigned: ${complaint.title} (${complaint.category})`,
      complaint
    });
    io.to(['role:Authority', 'role:Admin']).emit('task:status_changed', complaint);
  }
};

export const emitTaskStatusUpdated = (complaint) => {
  if (io) {
    console.log(`[Socket.IO] Emitting task:status_changed for #${complaint._id}`);
    io.to(`user:${complaint.citizenId}`).emit('complaint:updated', {
      message: `Your complaint status has changed to '${complaint.status}'`,
      complaint
    });
    io.to(['role:Authority', 'role:Admin']).emit('task:status_changed', complaint);
  }
};

export const emitTaskResolved = (complaint) => {
  if (io) {
    console.log(`[Socket.IO] Emitting task:resolved for #${complaint._id}`);
    io.to(`user:${complaint.citizenId}`).emit('complaint:resolved', {
      message: `Great news! Your reported waste issue has been successfully resolved & cleaned.`,
      complaint
    });
    io.to(['role:Authority', 'role:Admin']).emit('task:status_changed', complaint);
  }
};
