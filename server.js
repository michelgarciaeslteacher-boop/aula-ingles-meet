try {
  require('dotenv').config();
} catch (err) {
  // No Render, as variáveis de ambiente já são carregadas pelo painel
}
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 50 * 1024 * 1024 // Suporta arquivos de imagem, video e audio do computador
});

const PORT = process.env.PORT || 3000;
const ROOM_ID = process.env.ROOM_ID || 'sala-ingles-fixa';
const TEACHER_PIN = process.env.TEACHER_PIN || 'prof123';
const MAX_ROOM_SIZE = 6; // 1 professor + ate 5 alunos

app.use(express.static(path.join(__dirname, 'public')));

const state = {
  teacherSocketId: null,
  roomLocked: false,
  lessonStartedAt: null,
  waitingUsers: new Map(), // socketId -> { id, name, role }
  participants: new Map(), // socketId -> { id, name, role, micOn, camOn, canShareScreen }
  messages: [], // { id, senderId, senderName, role, text }
  activeShare: null, // { type: 'screen' | 'audio' | 'file', mediaKind?: 'image' | 'video' | 'audio', title?: string, mimeType?: string, base64?: string, ownerId, ownerName }
  exerciseHtml: '<p>Welcome to class! Write your answers or notes here.</p>',
  exerciseEditableByStudents: false,
  audioExercise: null // { title, mimeType, base64 } ou null
};

function resetRoomSessionContent() {
  state.messages = [];
  state.exerciseHtml = '<p>Welcome to class! Write your answers or notes here.</p>';
  state.exerciseEditableByStudents = false;
  state.audioExercise = null;
  state.activeShare = null;
  state.lessonStartedAt = null;
}

function getRoomSnapshot() {
  return {
    roomLocked: state.roomLocked,
    lessonStartedAt: state.lessonStartedAt,
    waitingUsers: Array.from(state.waitingUsers.values()),
    participants: Array.from(state.participants.values()),
    messages: state.messages,
    activeShare: state.activeShare,
    exerciseHtml: state.exerciseHtml,
    exerciseEditableByStudents: state.exerciseEditableByStudents,
    audioExercise: state.audioExercise
  };
}

function broadcastState() {
  io.emit('room:state', getRoomSnapshot());
}

function closeMeetingForEveryone(reasonText) {
  io.to(ROOM_ID).emit('room:ended', reasonText);
  resetRoomSessionContent();
  state.participants.forEach((_, pId) => {
    const s = io.sockets.sockets.get(pId);
    if (s) {
      s.leave(ROOM_ID);
      s.disconnect(true);
    }
  });
  state.participants.clear();
  state.waitingUsers.clear();
  state.teacherSocketId = null;
  broadcastState();
}

io.on('connection', (socket) => {
  socket.on('join:request', ({ name, role, pin }) => {
    const cleanName = String(name || '').trim().slice(0, 40) || 'Participante';

    if (role === 'teacher') {
      if (pin !== TEACHER_PIN) {
        socket.emit('join:error', 'PIN de professor incorreto.');
        return;
      }
      if (state.teacherSocketId && state.teacherSocketId !== socket.id) {
        socket.emit('join:error', 'Já existe um professor conectado nesta sala.');
        return;
      }
      state.teacherSocketId = socket.id;
      const participant = {
        id: socket.id,
        name: cleanName,
        role: 'teacher',
        micOn: true,
        camOn: true,
        canShareScreen: true
      };
      state.participants.set(socket.id, participant);
      socket.join(ROOM_ID);
      socket.emit('join:admitted', { participant, state: getRoomSnapshot() });
      broadcastState();
      return;
    }

    if (state.roomLocked) {
      socket.emit('join:error', 'A sala está trancada pelo professor no momento.');
      return;
    }

    if (state.participants.size >= MAX_ROOM_SIZE) {
      socket.emit('join:error', 'A sala atingiu o limite máximo de 6 participantes.');
      return;
    }

    const waitingUser = {
      id: socket.id,
      name: cleanName,
      role: 'student'
    };
    state.waitingUsers.set(socket.id, waitingUser);
    socket.emit('join:waiting');
    broadcastState();
  });

  socket.on('teacher:admit', (targetId) => {
    if (socket.id !== state.teacherSocketId) return;
    if (state.participants.size >= MAX_ROOM_SIZE) return;

    const waitingUser = state.waitingUsers.get(targetId);
    if (!waitingUser) return;

    state.waitingUsers.delete(targetId);
    const participant = {
      id: waitingUser.id,
      name: waitingUser.name,
      role: 'student',
      micOn: true,
      camOn: true,
      canShareScreen: false
    };
    state.participants.set(targetId, participant);

    if (!state.lessonStartedAt) {
      state.lessonStartedAt = Date.now();
    }

    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      targetSocket.join(ROOM_ID);
      targetSocket.emit('join:admitted', { participant, state: getRoomSnapshot() });
    }
    broadcastState();
  });

  socket.on('teacher:reject', (targetId) => {
    if (socket.id !== state.teacherSocketId) return;
    const waitingUser = state.waitingUsers.get(targetId);
    if (!waitingUser) return;

    state.waitingUsers.delete(targetId);
    const targetSocket = io.sockets.sockets.get(targetId);
    if (targetSocket) {
      targetSocket.emit('join:rejected', 'Sua entrada não foi autorizada pelo professor.');
      targetSocket.disconnect(true);
    }
    broadcastState();
  });

  socket.on('media:status', ({ micOn, camOn }) => {
    const p = state.participants.get(socket.id);
    if (!p) return;
    if (typeof micOn === 'boolean') p.micOn = micOn;
    if (typeof camOn === 'boolean') p.camOn = camOn;
    broadcastState();
  });

  socket.on('teacher:controlParticipant', ({ targetId, action }) => {
    if (socket.id !== state.teacherSocketId) return;
    const target = state.participants.get(targetId);
    if (!target || target.role === 'teacher') return;

    if (action === 'muteMic') {
      target.micOn = false;
      io.to(targetId).emit('media:forceState', { micOn: false });
    } else if (action === 'disableCam') {
      target.camOn = false;
      io.to(targetId).emit('media:forceState', { camOn: false });
    } else if (action === 'toggleSharePermission') {
      target.canShareScreen = !target.canShareScreen;
      if (!target.canShareScreen && state.activeShare && state.activeShare.ownerId === targetId) {
        state.activeShare = null;
      }
      io.to(targetId).emit('share:permissionUpdated', target.canShareScreen);
    } else if (action === 'kick') {
      state.participants.delete(targetId);
      if (state.activeShare && state.activeShare.ownerId === targetId) {
        state.activeShare = null;
      }
      const targetSocket = io.sockets.sockets.get(targetId);
      if (targetSocket) {
        targetSocket.emit('room:kicked', 'Você foi removido da sala pelo professor.');
        targetSocket.leave(ROOM_ID);
        targetSocket.disconnect(true);
      }
    }
    broadcastState();
  });

  socket.on('teacher:toggleLock', () => {
    if (socket.id !== state.teacherSocketId) return;
    state.roomLocked = !state.roomLocked;
    broadcastState();
  });

  socket.on('share:start', ({ type, title }) => {
    const sender = state.participants.get(socket.id);
    if (!sender) return;
    const allowed = sender.role === 'teacher' || Boolean(sender.canShareScreen);
    if (!allowed) return;

    state.activeShare = {
      type: type === 'audio' ? 'audio' : 'screen',
      ownerId: socket.id,
      ownerName: sender.name,
      title: String(title || (type === 'audio' ? 'Áudio do Sistema' : 'Compartilhamento')).slice(0, 80)
    };
    broadcastState();
  });

  // Compartilhamento de arquivo local de imagem, video ou audio em qualquer formato
  socket.on('share:fileMedia', (filePayload) => {
    const sender = state.participants.get(socket.id);
    if (!sender) return;
    const allowed = sender.role === 'teacher' || Boolean(sender.canShareScreen);
    if (!allowed || !filePayload || !filePayload.base64) return;

    state.activeShare = {
      type: 'file',
      mediaKind: filePayload.mediaKind === 'video' || filePayload.mediaKind === 'audio' ? filePayload.mediaKind : 'image',
      title: String(filePayload.title || 'Arquivo de Mídia').slice(0, 100),
      mimeType: String(filePayload.mimeType || 'application/octet-stream'),
      base64: String(filePayload.base64),
      ownerId: socket.id,
      ownerName: sender.name
    };
    broadcastState();
  });

  socket.on('share:stop', () => {
    const sender = state.participants.get(socket.id);
    if (!sender) return;
    if (sender.role !== 'teacher' && state.activeShare?.ownerId !== socket.id) return;
    state.activeShare = null;
    broadcastState();
  });

  socket.on('chat:send', (rawText) => {
    const sender = state.participants.get(socket.id);
    if (!sender) return;
    const text = String(rawText || '').trim().slice(0, 1000);
    if (!text) return;

    const msg = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      senderId: sender.id,
      senderName: sender.name,
      role: sender.role,
      text
    };
    state.messages.push(msg);
    if (state.messages.length > 200) state.messages.shift();
    io.to(ROOM_ID).emit('chat:new', msg);
  });

  socket.on('chat:edit', ({ messageId, newText }) => {
    const cleanText = String(newText || '').trim().slice(0, 1000);
    if (!cleanText) return;
    const msg = state.messages.find((m) => m.id === messageId);
    if (!msg) return;

    const isAuthor = msg.senderId === socket.id;
    const isTeacher = socket.id === state.teacherSocketId;
    if (!isAuthor && !isTeacher) return;

    msg.text = cleanText;
    io.to(ROOM_ID).emit('chat:updated', msg);
  });

  socket.on('chat:delete', (messageId) => {
    const msg = state.messages.find((m) => m.id === messageId);
    if (!msg) return;

    const isAuthor = msg.senderId === socket.id;
    const isTeacher = socket.id === state.teacherSocketId;
    if (!isAuthor && !isTeacher) return;

    state.messages = state.messages.filter((m) => m.id !== messageId);
    io.to(ROOM_ID).emit('chat:deleted', messageId);
  });

  socket.on('exercise:update', (newHtml) => {
    const sender = state.participants.get(socket.id);
    if (!sender) return;
    const canEdit = sender.role === 'teacher' || state.exerciseEditableByStudents;
    if (!canEdit) return;

    state.exerciseHtml = String(newHtml || '').slice(0, 30000);
    socket.to(ROOM_ID).emit('exercise:synced', state.exerciseHtml);
  });

  socket.on('exercise:toggleStudentPermission', (allow) => {
    if (socket.id !== state.teacherSocketId) return;
    state.exerciseEditableByStudents = Boolean(allow);
    broadcastState();
  });

  socket.on('exercise:audioShare', (audioPayload) => {
    if (socket.id !== state.teacherSocketId) return;
    if (!audioPayload || !audioPayload.base64) {
      state.audioExercise = null;
    } else {
      state.audioExercise = {
        title: String(audioPayload.title || 'Áudio do Exercício').slice(0, 100),
        mimeType: String(audioPayload.mimeType || 'audio/mpeg'),
        base64: String(audioPayload.base64)
      };
    }
    broadcastState();
  });

  socket.on('webrtc:signal', ({ to, data }) => {
    if (!state.participants.has(socket.id) || !state.participants.has(to)) return;
    io.to(to).emit('webrtc:signal', { from: socket.id, data });
  });

  socket.on('disconnect', () => {
    const wasTeacher = socket.id === state.teacherSocketId;
    state.waitingUsers.delete(socket.id);
    const wasParticipant = state.participants.delete(socket.id);

    if (wasTeacher) {
      closeMeetingForEveryone('A reunião foi encerrada porque o professor saiu.');
      return;
    }

    if (state.activeShare && state.activeShare.ownerId === socket.id) {
      state.activeShare = null;
    }

    if (wasParticipant) {
      socket.to(ROOM_ID).emit('peer:left', socket.id);
    }

    if (state.participants.size === 0) {
      resetRoomSessionContent();
    } else if (state.participants.size === 1) {
      const hasStudent = Array.from(state.participants.values()).some((p) => p.role === 'student');
      if (!hasStudent) {
        state.lessonStartedAt = null;
      }
    }

    broadcastState();
  });
});

server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
