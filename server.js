// server.js
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// statik dosyaları servis et
app.use(express.static(path.join(__dirname)));

const rooms = {}; // basit bellek içi oda yapısı

io.on('connection', (socket) => {
  console.log('Yeni bağlantı:', socket.id);

  socket.on('createRoom', ({ roomId, name }) => {
    if (!roomId) return socket.emit('errorMsg', 'Oda ID girin');
    if (!rooms[roomId]) rooms[roomId] = { players: [], table: [], turn: 0 };
    socket.join(roomId);
    rooms[roomId].players.push({ id: socket.id, name });
    io.to(roomId).emit('roomUpdate', rooms[roomId]);
  });

  socket.on('joinRoom', ({ roomId, name }) => {
    const room = rooms[roomId];
    if (!room) return socket.emit('errorMsg', 'Oda yok!');
    socket.join(roomId);
    room.players.push({ id: socket.id, name });
    io.to(roomId).emit('roomUpdate', room);
  });

  socket.on('playCard', ({ roomId, card }) => {
    const room = rooms[roomId];
    if (!room) return;
    room.table.push({ player: socket.id, card });
    io.to(roomId).emit('updateTable', room.table);
  });

  socket.on('disconnect', () => {
    for (const roomId in rooms) {
      const room = rooms[roomId];
      const before = room.players.length;
      room.players = room.players.filter(p => p.id !== socket.id);
      if (room.players.length !== before) io.to(roomId).emit('roomUpdate', room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server ${PORT} portunda çalışıyor`));
