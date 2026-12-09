const socket = io();

// Telas e elementos
const screens = {
  entry: document.getElementById('entry-screen'),
  waiting: document.getElementById('waiting-screen'),
  room: document.getElementById('room-screen')
};

const nameInput = document.getElementById('name-input');
const roleSelect = document.getElementById('role-select');
const pinGroup = document.getElementById('pin-group');
const pinInput = document.getElementById('pin-input');
const joinBtn = document.getElementById('join-btn');
const entryError = document.getElementById('entry-error');

const lessonTimerEl = document.getElementById('lesson-timer');
const timerValueEl = document.getElementById('timer-value');

const toggleLockBtn = document.getElementById('toggle-lock-btn');
const lockIconEl = document.getElementById('lock-icon');
const waitingControlBtn = document.getElementById('waiting-control-btn');
const waitingBadge = document.getElementById('waiting-badge');
const toggleExerciseBtn = document.getElementById('toggle-exercise-btn');

const waitingPopover = document.getElementById('waiting-popover');
const closeWaitingPopoverBtn = document.getElementById('close-waiting-popover-btn');
const waitingListEl = document.getElementById('waiting-list');
const studentsControlListEl = document.getElementById('students-control-list');

const mainWorkspace = document.getElementById('main-workspace');
const stageArea = document.getElementById('stage-area');
const shareStage = document.getElementById('share-stage');
const shareLabel = document.getElementById('share-label');
const stopShareBtn = document.getElementById('stop-share-btn');
const sharedScreenVideo = document.getElementById('shared-screen-video');
const sharedImagePreview = document.getElementById('shared-image-preview');
const sharedAudioBox = document.getElementById('shared-audio-box');
const sharedAudioHeading = document.getElementById('shared-audio-heading');
const sharedAudioSub = document.getElementById('shared-audio-sub');
const sharedAudioPlayer = document.getElementById('shared-audio-player');
const participantsContainer = document.getElementById('participants-container');

const shareSpeechBalloon = document.getElementById('share-speech-balloon');
const closeSpeechBalloonBtn = document.getElementById('close-speech-balloon-btn');
const balloonSender = document.getElementById('balloon-sender');
const balloonText = document.getElementById('balloon-text');

const floatingChatShortcut = document.getElementById('floating-chat-shortcut');
const floatingMsgBtn = document.getElementById('floating-msg-btn');

const shareChatOverlay = document.getElementById('share-chat-overlay');
const closeShareOverlayBtn = document.getElementById('close-share-overlay-btn');
const overlayChatForm = document.getElementById('overlay-chat-form');
const overlayChatInput = document.getElementById('overlay-chat-input');

const sidePanel = document.getElementById('side-panel');
const sidePanelTitle = document.getElementById('side-panel-title');
const switchChatSideBtn = document.getElementById('switch-chat-side-btn');
const closePanelBtn = document.getElementById('close-panel-btn');

const panelChat = document.getElementById('panel-chat');
const chatMessagesEl = document.getElementById('chat-messages');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');

const panelExercise = document.getElementById('panel-exercise');
const exercisePermissionBar = document.getElementById('exercise-permission-bar');
const allowStudentsEditCheckbox = document.getElementById('allow-students-edit');
const exerciseEditor = document.getElementById('exercise-editor');

const audioExTitle = document.getElementById('audio-ex-title');
const teacherMp3Upload = document.getElementById('teacher-mp3-upload');
const mp3FileInput = document.getElementById('mp3-file-input');
const clearMp3Btn = document.getElementById('clear-mp3-btn');
const mp3PlayerControls = document.getElementById('mp3-player-controls');
const exerciseAudioEl = document.getElementById('exercise-audio-el');
const mp3RewindBtn = document.getElementById('mp3-rewind-btn');
const mp3PlayPauseBtn = document.getElementById('mp3-playpause-btn');
const mp3ForwardBtn = document.getElementById('mp3-forward-btn');
const mp3Seek = document.getElementById('mp3-seek');
const mp3Time = document.getElementById('mp3-time');

const micBtn = document.getElementById('mic-btn');
const micMenuBtn = document.getElementById('mic-menu-btn');
const micDropdown = document.getElementById('mic-dropdown');
const micSelect = document.getElementById('mic-select');
const testMicBtn = document.getElementById('test-mic-btn');
const micTestStatus = document.getElementById('mic-test-status');
const micLevelFill = document.getElementById('mic-level-fill');

const camBtn = document.getElementById('cam-btn');
const camMenuBtn = document.getElementById('cam-menu-btn');
const camDropdown = document.getElementById('cam-dropdown');
const mirrorBtn = document.getElementById('mirror-btn');
const mirrorStatus = document.getElementById('mirror-status');
const blurBtn = document.getElementById('blur-btn');
const blurStatus = document.getElementById('blur-status');

const shareScreenBtn = document.getElementById('share-screen-btn');
const shareMediaFileBtn = document.getElementById('share-media-file-btn');
const mediaFilePicker = document.getElementById('media-file-picker');
const shareAudioBtn = document.getElementById('share-audio-btn');
const chatBtn = document.getElementById('chat-btn');
const leaveBtn = document.getElementById('leave-btn');

const blurCanvas = document.getElementById('blur-canvas');
const blurCtx = blurCanvas.getContext('2d');
const pipParticipantsCanvas = document.getElementById('pip-participants-canvas');
const pipParticipantsCtx = pipParticipantsCanvas.getContext('2d');
const pipParticipantsVideo = document.getElementById('pip-participants-video');

// Estado local
let myId = null;
let myRole = 'student';
let canShareScreen = false;
let rawCameraStream = null;
let processedVideoStream = null;
let localStream = null;
let shareStream = null;
let micOn = true;
let camOn = true;
let mirrorOn = false;
let blurOn = false;
let blurAnimId = null;
let pipAnimId = null;
let pipDismissedByUser = false;
let rawVideoHiddenEl = null;
let currentState = null;
let previousWaitingCount = 0;
let timerIntervalId = null;
let micTestTimerId = null;
let micTestAudioCtx = null;
let micTestRecorder = null;
let chatSide = 'right';
let activeSideTab = null;

const peerConnections = new Map();
const remoteStreams = new Map();

const rtcConfig = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

function showScreen(name) {
  Object.values(screens).forEach((el) => el.classList.remove('active'));
  screens[name].classList.add('active');
}

roleSelect.addEventListener('change', () => {
  pinGroup.classList.toggle('hidden', roleSelect.value !== 'teacher');
});

joinBtn.addEventListener('click', () => {
  entryError.textContent = '';
  const name = nameInput.value.trim();
  const role = roleSelect.value;
  const pin = pinInput.value;

  if (!name) {
    entryError.textContent = 'Por favor, digite seu nome.';
    return;
  }

  myRole = role;
  socket.emit('join:request', { name, role, pin });
});

socket.on('join:error', (msg) => {
  entryError.textContent = msg;
});

socket.on('join:waiting', () => {
  showScreen('waiting');
});

socket.on('join:rejected', (msg) => {
  alert(msg);
  showScreen('entry');
});

socket.on('room:kicked', (msg) => {
  alert(msg);
  cleanupMediaAndPeers();
  showScreen('entry');
});

socket.on('room:ended', (msg) => {
  alert(msg);
  cleanupMediaAndPeers();
  location.reload();
});

socket.on('share:permissionUpdated', (allowed) => {
  canShareScreen = Boolean(allowed);
  updateShareButtonsVisibility();
});

socket.on('join:admitted', async ({ participant, state }) => {
  myId = participant.id;
  myRole = participant.role;
  canShareScreen = participant.role === 'teacher' || Boolean(participant.canShareScreen);
  currentState = state;
  showScreen('room');

  if (myRole === 'teacher') {
    toggleLockBtn.classList.remove('hidden');
    waitingControlBtn.classList.remove('hidden');
    exercisePermissionBar.classList.remove('hidden');
    teacherMp3Upload.classList.remove('hidden');
    document.querySelectorAll('.teacher-only').forEach((el) => el.classList.remove('hidden'));
  }

  updateShareButtonsVisibility();
  await initLocalMedia();
  await populateMicrophoneList();
  renderRoomState(state);
});

function updateShareButtonsVisibility() {
  const showShare = myRole === 'teacher' || canShareScreen;
  document.querySelectorAll('.share-feature-btn').forEach((el) => {
    el.classList.toggle('hidden', !showShare);
  });
}

// MENUS EMBUTIDOS (DROP-IN) EM MIC E CÂMERA
micMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  camDropdown.classList.add('hidden');
  micDropdown.classList.toggle('hidden');
});

camMenuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  micDropdown.classList.add('hidden');
  camDropdown.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.dropin-wrap')) {
    micDropdown.classList.add('hidden');
    camDropdown.classList.add('hidden');
  }
});

// ÁUDIO, MICROFONE + TESTE DE MICROFONE, CÂMERA, ESPELHAR E BLUR
async function initLocalMedia(preferredMicId = '') {
  stopBlurLoop();

  if (rawCameraStream) {
    rawCameraStream.getTracks().forEach((t) => t.stop());
  }

  const audioConstraint = preferredMicId
    ? { deviceId: { exact: preferredMicId }, echoCancellation: true, noiseSuppression: true }
    : { echoCancellation: true, noiseSuppression: true };

  try {
    rawCameraStream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 } },
      audio: audioConstraint
    });
  } catch (err) {
    rawCameraStream = new MediaStream();
    micOn = false;
    camOn = false;
  }

  rebuildLocalStream();
  updateMediaButtonsUI();
  socket.emit('media:status', { micOn, camOn });
}

function rebuildLocalStream() {
  const audioTracks = rawCameraStream ? rawCameraStream.getAudioTracks() : [];
  audioTracks.forEach((t) => (t.enabled = micOn));

  let videoTrack = null;
  if (rawCameraStream && rawCameraStream.getVideoTracks().length > 0) {
    const rawTrack = rawCameraStream.getVideoTracks()[0];
    rawTrack.enabled = camOn;
    videoTrack = blurOn && camOn ? startCanvasBlurTrack(rawTrack) : rawTrack;
  }

  const newStream = new MediaStream();
  audioTracks.forEach((t) => newStream.addTrack(t));
  if (videoTrack) newStream.addTrack(videoTrack);

  localStream = newStream;

  peerConnections.forEach((pc) => {
    const senders = pc.getSenders();
    const newAudio = localStream.getAudioTracks()[0] || null;
    const newVideo = localStream.getVideoTracks()[0] || null;

    const audioSender = senders.find((s) => s.track && s.track.kind === 'audio');
    if (audioSender && newAudio) audioSender.replaceTrack(newAudio);

    const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
    if (videoSender && newVideo) videoSender.replaceTrack(newVideo);
  });

  attachStreamsToTiles();
}

function startCanvasBlurTrack(sourceVideoTrack) {
  if (!rawVideoHiddenEl) {
    rawVideoHiddenEl = document.createElement('video');
    rawVideoHiddenEl.autoplay = true;
    rawVideoHiddenEl.playsInline = true;
    rawVideoHiddenEl.muted = true;
  }
  rawVideoHiddenEl.srcObject = new MediaStream([sourceVideoTrack]);
  rawVideoHiddenEl.play().catch(() => {});

  blurCanvas.width = 640;
  blurCanvas.height = 480;

  const drawFrame = () => {
    if (!blurOn || !camOn) return;
    blurCtx.save();
    blurCtx.clearRect(0, 0, blurCanvas.width, blurCanvas.height);

    blurCtx.filter = 'blur(12px)';
    blurCtx.drawImage(rawVideoHiddenEl, 0, 0, blurCanvas.width, blurCanvas.height);

    blurCtx.filter = 'none';
    blurCtx.beginPath();
    blurCtx.ellipse(
      blurCanvas.width / 2,
      blurCanvas.height / 2,
      blurCanvas.width * 0.24,
      blurCanvas.height * 0.38,
      0,
      0,
      Math.PI * 2
    );
    blurCtx.clip();
    blurCtx.drawImage(rawVideoHiddenEl, 0, 0, blurCanvas.width, blurCanvas.height);
    blurCtx.restore();

    blurAnimId = requestAnimationFrame(drawFrame);
  };

  blurAnimId = requestAnimationFrame(drawFrame);
  processedVideoStream = blurCanvas.captureStream(24);
  return processedVideoStream.getVideoTracks()[0];
}

function stopBlurLoop() {
  if (blurAnimId) {
    cancelAnimationFrame(blurAnimId);
    blurAnimId = null;
  }
}

async function populateMicrophoneList() {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const mics = devices.filter((d) => d.kind === 'audioinput');
    micSelect.innerHTML = '';
    if (!mics.length) {
      micSelect.innerHTML = '<option value="">Mic padrão</option>';
      return;
    }
    mics.forEach((mic, idx) => {
      const opt = document.createElement('option');
      opt.value = mic.deviceId;
      opt.textContent = mic.label || `Microfone ${idx + 1}`;
      micSelect.appendChild(opt);
    });
  } catch (err) {
    console.warn('Erro ao listar microfones:', err);
  }
}

micSelect.addEventListener('change', async () => {
  await initLocalMedia(micSelect.value);
});

testMicBtn.addEventListener('click', async () => {
  if (micTestRecorder && micTestRecorder.state === 'recording') {
    micTestRecorder.stop();
    return;
  }

  try {
    const constraint = micSelect.value
      ? { audio: { deviceId: { exact: micSelect.value }, echoCancellation: true, noiseSuppression: true } }
      : { audio: { echoCancellation: true, noiseSuppression: true } };

    const testStream = await navigator.mediaDevices.getUserMedia(constraint);
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    micTestAudioCtx = new AudioCtx();
    const source = micTestAudioCtx.createMediaStreamSource(testStream);
    const analyser = micTestAudioCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    micTestStatus.textContent = 'Gravando...';
    testMicBtn.classList.add('active-opt');

    const meterInterval = setInterval(() => {
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) sum += dataArray[i];
      const avg = Math.min(100, Math.round((sum / dataArray.length) * 1.4));
      micLevelFill.style.width = `${avg}%`;
    }, 80);

    const chunks = [];
    micTestRecorder = new MediaRecorder(testStream);
    micTestRecorder.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunks.push(ev.data);
    };
    micTestRecorder.onstop = () => {
      clearInterval(meterInterval);
      micLevelFill.style.width = '0%';
      testStream.getTracks().forEach((t) => t.stop());
      if (micTestAudioCtx) {
        micTestAudioCtx.close().catch(() => {});
        micTestAudioCtx = null;
      }
      if (chunks.length) {
        micTestStatus.textContent = 'Ouvindo...';
        const blob = new Blob(chunks, { type: micTestRecorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const playback = new Audio(url);
        playback.onended = () => {
          URL.revokeObjectURL(url);
          micTestStatus.textContent = 'Testar';
          testMicBtn.classList.remove('active-opt');
        };
        playback.play().catch(() => {
          micTestStatus.textContent = 'Testar';
          testMicBtn.classList.remove('active-opt');
        });
      } else {
        micTestStatus.textContent = 'Testar';
        testMicBtn.classList.remove('active-opt');
      }
    };

    micTestRecorder.start();
    micTestTimerId = setTimeout(() => {
      if (micTestRecorder && micTestRecorder.state === 'recording') {
        micTestRecorder.stop();
      }
    }, 3000);
  } catch (err) {
    micTestStatus.textContent = 'Erro';
    setTimeout(() => {
      micTestStatus.textContent = 'Testar';
      testMicBtn.classList.remove('active-opt');
    }, 1500);
  }
});

function updateMediaButtonsUI() {
  micBtn.classList.toggle('muted-media', !micOn);
  micBtn.querySelector('.ctrl-icon').textContent = micOn ? '🎤' : '🔇';
  micBtn.querySelector('.ctrl-label').textContent = micOn ? 'Mic' : 'Mudo';

  camBtn.classList.toggle('muted-media', !camOn);
  camBtn.querySelector('.ctrl-icon').textContent = camOn ? '📷' : '🚫';
  camBtn.querySelector('.ctrl-label').textContent = camOn ? 'Câmera' : 'Off';

  mirrorBtn.classList.toggle('active-opt', mirrorOn);
  mirrorStatus.textContent = mirrorOn ? 'On' : 'Off';

  blurBtn.classList.toggle('active-opt', blurOn);
  blurStatus.textContent = blurOn ? 'On' : 'Off';
}

micBtn.addEventListener('click', () => {
  if (!rawCameraStream || !rawCameraStream.getAudioTracks().length) return;
  micOn = !micOn;
  rawCameraStream.getAudioTracks().forEach((t) => (t.enabled = micOn));
  updateMediaButtonsUI();
  socket.emit('media:status', { micOn, camOn });
});

camBtn.addEventListener('click', () => {
  if (!rawCameraStream || !rawCameraStream.getVideoTracks().length) return;
  camOn = !camOn;
  rebuildLocalStream();
  updateMediaButtonsUI();
  socket.emit('media:status', { micOn, camOn });
});

mirrorBtn.addEventListener('click', () => {
  mirrorOn = !mirrorOn;
  updateMediaButtonsUI();
  if (myId) {
    const myTile = document.getElementById(`tile-${myId}`);
    if (myTile) myTile.classList.toggle('mirrored', mirrorOn);
  }
});

blurBtn.addEventListener('click', () => {
  blurOn = !blurOn;
  rebuildLocalStream();
  updateMediaButtonsUI();
});

socket.on('media:forceState', ({ micOn: forcedMic, camOn: forcedCam }) => {
  if (typeof forcedMic === 'boolean') micOn = forcedMic;
  if (typeof forcedCam === 'boolean') camOn = forcedCam;
  rebuildLocalStream();
  updateMediaButtonsUI();
  socket.emit('media:status', { micOn, camOn });
});

leaveBtn.addEventListener('click', () => {
  cleanupMediaAndPeers();
  location.reload();
});

function cleanupMediaAndPeers() {
  stopBlurLoop();
  stopAlwaysOnTopPip(true);
  if (micTestTimerId) clearTimeout(micTestTimerId);
  if (micTestRecorder && micTestRecorder.state === 'recording') {
    micTestRecorder.stop();
  }
  peerConnections.forEach((pc) => pc.close());
  peerConnections.clear();
  remoteStreams.clear();
  if (rawCameraStream) {
    rawCameraStream.getTracks().forEach((t) => t.stop());
    rawCameraStream = null;
  }
  stopShareStream();
}

// WEBRTC MESH
function createPeerConnection(peerId, shouldCreateOffer) {
  if (peerConnections.has(peerId)) return peerConnections.get(peerId);

  const pc = new RTCPeerConnection(rtcConfig);
  peerConnections.set(peerId, pc);

  const remoteStream = new MediaStream();
  remoteStreams.set(peerId, remoteStream);

  if (localStream) {
    localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
  }
  if (shareStream && (myRole === 'teacher' || canShareScreen)) {
    shareStream.getTracks().forEach((track) => pc.addTrack(track, shareStream));
  }

  pc.ontrack = (event) => {
    event.streams[0].getTracks().forEach((track) => {
      remoteStream.addTrack(track);
    });
    attachStreamsToTiles();
  };

  pc.onicecandidate = (event) => {
    if (event.candidate) {
      socket.emit('webrtc:signal', {
        to: peerId,
        data: { type: 'candidate', candidate: event.candidate }
      });
    }
  };

  if (shouldCreateOffer) {
    pc.onnegotiationneeded = async () => {
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        socket.emit('webrtc:signal', {
          to: peerId,
          data: { type: 'sdp', sdp: pc.localDescription }
        });
      } catch (err) {
        console.error('Erro ao criar offer:', err);
      }
    };
  }

  return pc;
}

socket.on('webrtc:signal', async ({ from, data }) => {
  const pc = createPeerConnection(from, false);
  if (data.type === 'sdp') {
    await pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
    if (data.sdp.type === 'offer') {
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('webrtc:signal', {
        to: from,
        data: { type: 'sdp', sdp: pc.localDescription }
      });
    }
  } else if (data.type === 'candidate' && data.candidate) {
    try {
      await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
    } catch (err) {
      console.error('Erro ao adicionar ICE:', err);
    }
  }
});

socket.on('peer:left', (peerId) => {
  const pc = peerConnections.get(peerId);
  if (pc) pc.close();
  peerConnections.delete(peerId);
  remoteStreams.delete(peerId);
  const tile = document.getElementById(`tile-${peerId}`);
  if (tile) tile.remove();
});

// COMPARTILHAMENTO DE TELA / WORD / QUALQUER IMAGEM, VÍDEO OU ÁUDIO
shareScreenBtn.addEventListener('click', async () => {
  if (myRole !== 'teacher' && !canShareScreen) return;
  stopShareStream();
  pipDismissedByUser = false;

  try {
    shareStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });
    attachShareStreamToPeers();
    sharedScreenVideo.srcObject = shareStream;

    socket.emit('share:start', { type: 'screen', title: 'Compartilhamento de Tela / Arquivo' });
    await startAlwaysOnTopPip(true);

    shareStream.getVideoTracks()[0]?.addEventListener('ended', () => {
      stopShareStream();
      socket.emit('share:stop');
    });
  } catch (err) {
    console.warn('Compartilhamento cancelado:', err);
  }
});

shareMediaFileBtn.addEventListener('click', () => {
  if (myRole !== 'teacher' && !canShareScreen) return;
  mediaFilePicker.value = '';
  mediaFilePicker.click();
});

mediaFilePicker.addEventListener('change', (e) => {
  if (myRole !== 'teacher' && !canShareScreen) return;
  const file = e.target.files?.[0];
  if (!file) return;

  pipDismissedByUser = false;
  let mediaKind = 'image';
  if (file.type.startsWith('video/')) mediaKind = 'video';
  else if (file.type.startsWith('audio/')) mediaKind = 'audio';
  else if (file.type.startsWith('image/')) mediaKind = 'image';

  const reader = new FileReader();
  reader.onload = () => {
    const resultStr = String(reader.result || '');
    const base64Part = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
    socket.emit('share:fileMedia', {
      mediaKind,
      title: file.name,
      mimeType: file.type || 'application/octet-stream',
      base64: base64Part
    });
    startAlwaysOnTopPip(true);
  };
  reader.readAsDataURL(file);
});

shareAudioBtn.addEventListener('click', async () => {
  if (myRole !== 'teacher') return;
  stopShareStream();
  pipDismissedByUser = false;

  try {
    const tempStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });
    const audioTracks = tempStream.getAudioTracks();
    tempStream.getVideoTracks().forEach((t) => t.stop());

    if (!audioTracks.length) {
      alert('Marque "Compartilhar áudio" na janela do navegador para enviar o áudio do sistema.');
      return;
    }

    shareStream = new MediaStream(audioTracks);
    attachShareStreamToPeers();
    sharedAudioPlayer.srcObject = shareStream;

    socket.emit('share:start', { type: 'audio', title: 'Áudio do Sistema (Sem Tela)' });
    await startAlwaysOnTopPip(true);

    audioTracks[0].addEventListener('ended', () => {
      stopShareStream();
      socket.emit('share:stop');
    });
  } catch (err) {
    console.warn('Compartilhamento de áudio cancelado:', err);
  }
});

stopShareBtn.addEventListener('click', () => {
  stopShareStream();
  socket.emit('share:stop');
});

// PIP DAS CÂMERAS EM TEMPO REAL (PROFESSOR À ESQUERDA + ALUNOS AO LADO; NUNCA O CONTEÚDO COMPARTILHADO)
async function startAlwaysOnTopPip(forceOpen = false) {
  if (!document.pictureInPictureEnabled) return;
  if (!forceOpen && pipDismissedByUser) return;

  pipParticipantsCanvas.width = 640;
  pipParticipantsCanvas.height = 240;

  const renderPipCameras = () => {
    pipParticipantsCtx.fillStyle = '#141416';
    pipParticipantsCtx.fillRect(0, 0, pipParticipantsCanvas.width, pipParticipantsCanvas.height);

    const ordered = getParticipantsTeacherFirst(currentState?.participants || []);
    const slots = [];

    ordered.forEach((p) => {
      if (p.id === myId) {
        const myVid = document.querySelector(`#tile-${myId} video`);
        if (localStream && localStream.getVideoTracks().length > 0 && camOn && myVid && myVid.readyState >= 2) {
          slots.push({ type: 'video', vid: myVid, label: p.name, isTeacher: p.role === 'teacher' });
        } else {
          slots.push({ type: 'avatar', name: p.name, label: p.name, isTeacher: p.role === 'teacher' });
        }
      } else {
        const stream = remoteStreams.get(p.id);
        const pVid = document.querySelector(`#tile-${p.id} video`);
        if (stream && stream.getVideoTracks().length > 0 && p.camOn && pVid && pVid.readyState >= 2) {
          slots.push({ type: 'video', vid: pVid, label: p.name, isTeacher: p.role === 'teacher' });
        } else {
          slots.push({ type: 'avatar', name: p.name, label: p.name, isTeacher: p.role === 'teacher' });
        }
      }
    });

    if (!slots.length) {
      pipParticipantsCtx.fillStyle = '#f4f4f5';
      pipParticipantsCtx.font = '18px Inter, sans-serif';
      pipParticipantsCtx.fillText('Câmeras dos participantes', 24, 125);
    } else {
      const slotWidth = pipParticipantsCanvas.width / slots.length;
      slots.forEach((item, idx) => {
        const x = idx * slotWidth;
        pipParticipantsCtx.fillStyle = '#222226';
        pipParticipantsCtx.fillRect(x + 4, 8, slotWidth - 8, pipParticipantsCanvas.height - 28);

        if (item.type === 'video') {
          pipParticipantsCtx.drawImage(item.vid, x + 4, 8, slotWidth - 8, pipParticipantsCanvas.height - 28);
        } else {
          const cx = x + slotWidth / 2;
          const cy = (pipParticipantsCanvas.height - 20) / 2;
          pipParticipantsCtx.fillStyle = '#2e2e34';
          pipParticipantsCtx.beginPath();
          pipParticipantsCtx.arc(cx, cy, 28, 0, Math.PI * 2);
          pipParticipantsCtx.fill();
          pipParticipantsCtx.fillStyle = '#f4f4f5';
          pipParticipantsCtx.font = 'bold 20px Inter, sans-serif';
          pipParticipantsCtx.textAlign = 'center';
          pipParticipantsCtx.fillText(item.name.charAt(0).toUpperCase(), cx, cy + 7);
          pipParticipantsCtx.textAlign = 'left';
        }

        pipParticipantsCtx.fillStyle = 'rgba(20, 20, 22, 0.85)';
        pipParticipantsCtx.fillRect(x + 6, pipParticipantsCanvas.height - 26, slotWidth - 12, 20);
        pipParticipantsCtx.fillStyle = item.isTeacher ? '#fef08a' : '#f4f4f5';
        pipParticipantsCtx.font = '13px Inter, sans-serif';
        pipParticipantsCtx.fillText(item.label, x + 12, pipParticipantsCanvas.height - 11);
      });
    }

    pipAnimId = requestAnimationFrame(renderPipCameras);
  };

  if (!pipAnimId) {
    pipAnimId = requestAnimationFrame(renderPipCameras);
  }

  try {
    if (!pipParticipantsVideo.srcObject) {
      pipParticipantsVideo.srcObject = pipParticipantsCanvas.captureStream(24);
      await pipParticipantsVideo.play();
    }
    if (!document.pictureInPictureElement) {
      await pipParticipantsVideo.requestPictureInPicture();
    }
  } catch (err) {
    console.warn('PiP flutuante não ativado:', err);
  }
}

function stopAlwaysOnTopPip(resetDismissFlag = false) {
  if (resetDismissFlag) {
    pipDismissedByUser = false;
  }
  if (pipAnimId) {
    cancelAnimationFrame(pipAnimId);
    pipAnimId = null;
  }
  if (document.pictureInPictureElement) {
    document.exitPictureInPicture().catch(() => {});
  }
}

pipParticipantsVideo.addEventListener('leavepictureinpicture', () => {
  // Se o professor fechou manualmente a janela PiP, respeita a escolha dele até novo compartilhamento/troca de aba
  if (document.visibilityState === 'visible') {
    pipDismissedByUser = true;
  }
});

// Aciona Picture-in-Picture sempre que o professor deixar a aba da reunião (podendo fechar ou não)
document.addEventListener('visibilitychange', () => {
  if (!myId || myRole !== 'teacher') return;
  if (document.hidden) {
    pipDismissedByUser = false;
    startAlwaysOnTopPip(true);
  }
});

function attachShareStreamToPeers() {
  if (!shareStream) return;
  peerConnections.forEach((pc) => {
    shareStream.getTracks().forEach((track) => {
      pc.addTrack(track, shareStream);
    });
  });
}

function stopShareStream() {
  if (shareStream) {
    shareStream.getTracks().forEach((t) => t.stop());
    shareStream = null;
  }
  sharedScreenVideo.srcObject = null;
  sharedAudioPlayer.srcObject = null;
  stopAlwaysOnTopPip(true);
}

// BALÃO DE MENSAGENS SOBREPOSTO A QUALQUER COMPARTILHAMENTO + FECHAR COM X
function showSpeechBalloon(msg) {
  if (!msg) return;
  balloonSender.textContent = msg.senderName;
  balloonText.textContent = msg.text;
  balloonText.className = `balloon-text ${msg.role === 'teacher' ? 'author-teacher' : 'author-student'}`;
  shareSpeechBalloon.classList.remove('hidden');
}

function hideSpeechBalloon() {
  shareSpeechBalloon.classList.add('hidden');
}

function openShareChatBox() {
  shareChatOverlay.classList.remove('hidden');
  overlayChatInput.focus();
}

function hideShareChatBox() {
  shareChatOverlay.classList.add('hidden');
}

floatingMsgBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  openShareChatBox();
});

closeShareOverlayBtn.addEventListener('click', () => {
  hideShareChatBox();
});

closeSpeechBalloonBtn.addEventListener('click', () => {
  hideSpeechBalloon();
});

overlayChatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = overlayChatInput.value.trim();
  if (!text) return;
  socket.emit('chat:send', text);
  overlayChatInput.value = '';
  hideShareChatBox();
});

// ALERTA SONORO SUAVE + PISCAR BOTÃO DE ENTRADA
function playGentleWaitingAlert() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch (err) {
    // Ignora bloqueio antes de interação
  }
}

// TEMPORIZADOR CENTRAL DA AULA
function updateLessonTimer(startedAt) {
  if (!startedAt) {
    lessonTimerEl.classList.add('hidden');
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = null;
    }
    return;
  }

  lessonTimerEl.classList.remove('hidden');

  const tick = () => {
    const elapsedSec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
    const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
    const secs = String(elapsedSec % 60).padStart(2, '0');
    timerValueEl.textContent = `${mins}:${secs}`;
  };

  tick();
  if (!timerIntervalId) {
    timerIntervalId = setInterval(tick, 1000);
  }
}

// RENDERIZAÇÃO DO ESTADO DA SALA
socket.on('room:state', (state) => {
  const hadShare = Boolean(currentState?.activeShare);
  const hasShareNow = Boolean(state?.activeShare);
  currentState = state;
  if (!myId) return;

  const me = state.participants.find((p) => p.id === myId);
  if (me) {
    canShareScreen = me.role === 'teacher' || Boolean(me.canShareScreen);
    updateShareButtonsVisibility();
  }

  if (!hadShare && hasShareNow) {
    pipDismissedByUser = false;
    startAlwaysOnTopPip(true);
  }
  if (hadShare && !hasShareNow) {
    stopAlwaysOnTopPip(true);
    hideShareChatBox();
    hideSpeechBalloon();
  }

  renderRoomState(state);
});

function getParticipantsTeacherFirst(participants) {
  return [...participants].sort((a, b) => {
    if (a.role === 'teacher' && b.role !== 'teacher') return -1;
    if (a.role !== 'teacher' && b.role === 'teacher') return 1;
    return 0;
  });
}

function renderRoomState(state) {
  updateLessonTimer(state.lessonStartedAt);

  lockIconEl.textContent = state.roomLocked ? '🔒' : '🔓';
  toggleLockBtn.classList.toggle('active-state', Boolean(state.roomLocked));

  state.participants.forEach((p) => {
    if (p.id !== myId && !peerConnections.has(p.id)) {
      const shouldOffer = myId > p.id;
      createPeerConnection(p.id, shouldOffer);
    }
  });

  renderParticipantsGrid(state.participants);
  renderShareMode(state.activeShare);
  renderMessages(state.messages);
  renderExerciseState(state);
  renderAudioExercise(state.audioExercise);

  if (myRole === 'teacher') {
    const waitCount = state.waitingUsers.length;
    waitingBadge.textContent = String(waitCount);
    waitingControlBtn.classList.toggle('waiting-alert-blink', waitCount > 0);
    if (waitCount > previousWaitingCount) {
      playGentleWaitingAlert();
    }
    previousWaitingCount = waitCount;
    renderTeacherControls(state.waitingUsers, state.participants);
  }
}

function renderParticipantsGrid(participants) {
  const isSharing = Boolean(currentState?.activeShare);
  const ordered = getParticipantsTeacherFirst(participants);

  participantsContainer.className = 'video-grid';
  const countClass = `count-${Math.min(Math.max(ordered.length, 1), 6)}`;
  participantsContainer.classList.add(countClass);
  if (isSharing) {
    participantsContainer.classList.add('floating-strip');
  } else {
    participantsContainer.style.left = '';
    participantsContainer.style.top = '';
    participantsContainer.style.width = '';
    participantsContainer.style.height = '';
  }
  floatingChatShortcut.classList.toggle('hidden', !isSharing);

  const existingIds = new Set(ordered.map((p) => p.id));
  Array.from(participantsContainer.children).forEach((el) => {
    if (el.id === 'floating-chat-shortcut') return;
    const id = el.id.replace('tile-', '');
    if (!existingIds.has(id)) el.remove();
  });

  ordered.forEach((p) => {
    let tile = document.getElementById(`tile-${p.id}`);
    if (!tile) {
      tile = document.createElement('div');
      tile.id = `tile-${p.id}`;
      tile.className = 'video-tile';

      const video = document.createElement('video');
      video.autoplay = true;
      video.playsInline = true;
      video.muted = p.id === myId;

      const avatar = document.createElement('div');
      avatar.className = 'avatar-circle';
      avatar.textContent = p.name.charAt(0).toUpperCase();

      const label = document.createElement('div');
      label.className = 'tile-label';

      tile.appendChild(video);
      tile.appendChild(avatar);
      tile.appendChild(label);
    }

    participantsContainer.appendChild(tile);

    if (p.id === myId) {
      tile.classList.toggle('mirrored', mirrorOn);
    }

    const video = tile.querySelector('video');
    const avatar = tile.querySelector('.avatar-circle');
    const label = tile.querySelector('.tile-label');

    const showVideo = p.camOn && (p.id === myId ? camOn : true);
    video.classList.toggle('hidden', !showVideo);
    avatar.classList.toggle('hidden', showVideo);

    const roleTag = p.role === 'teacher' ? ' (Prof.)' : '';
    const micIcon = p.micOn ? '🎤' : '🔇';
    label.innerHTML = `<span>${escapeHtml(p.name)}${roleTag}</span><span>${micIcon}</span>`;
  });

  attachStreamsToTiles();
}

function attachStreamsToTiles() {
  if (localStream && myId) {
    const myVideo = document.querySelector(`#tile-${myId} video`);
    if (myVideo && myVideo.srcObject !== localStream) {
      myVideo.srcObject = localStream;
    }
  }

  remoteStreams.forEach((stream, peerId) => {
    const remoteVideo = document.querySelector(`#tile-${peerId} video`);
    if (remoteVideo && remoteVideo.srcObject !== stream) {
      remoteVideo.srcObject = stream;
    }

    const extraVideoTracks = stream.getVideoTracks().slice(1);
    const extraAudioTracks = stream.getAudioTracks().slice(1);

    if (extraVideoTracks.length && currentState?.activeShare?.type === 'screen') {
      const screenStream = new MediaStream(extraVideoTracks);
      if (sharedScreenVideo.srcObject !== screenStream) {
        sharedScreenVideo.srcObject = screenStream;
      }
    }
    if (extraAudioTracks.length && currentState?.activeShare?.type === 'audio') {
      const audioStream = new MediaStream(extraAudioTracks);
      if (sharedAudioPlayer.srcObject !== audioStream) {
        sharedAudioPlayer.srcObject = audioStream;
      }
    }
  });
}

function renderShareMode(activeShare) {
  const isSharing = Boolean(activeShare);
  stageArea.classList.toggle('sharing-active', isSharing);

  if (!isSharing) {
    shareStage.classList.add('hidden');
    stopShareBtn.classList.add('hidden');
    sharedImagePreview.classList.add('hidden');
    sharedScreenVideo.classList.add('hidden');
    sharedAudioBox.classList.add('hidden');
    return;
  }

  shareStage.classList.remove('hidden');
  shareLabel.textContent = `${activeShare.title || 'Compartilhamento'} — ${activeShare.ownerName}`;

  const canStop = myRole === 'teacher' || activeShare.ownerId === myId;
  stopShareBtn.classList.toggle('hidden', !canStop);

  sharedScreenVideo.classList.add('hidden');
  sharedImagePreview.classList.add('hidden');
  sharedAudioBox.classList.add('hidden');

  if (activeShare.type === 'file') {
    const dataUrl = `data:${activeShare.mimeType || 'application/octet-stream'};base64,${activeShare.base64}`;
    if (activeShare.mediaKind === 'image') {
      sharedImagePreview.src = dataUrl;
      sharedImagePreview.classList.remove('hidden');
    } else if (activeShare.mediaKind === 'video') {
      sharedScreenVideo.srcObject = null;
      if (sharedScreenVideo.src !== dataUrl) {
        sharedScreenVideo.src = dataUrl;
      }
      sharedScreenVideo.classList.remove('hidden');
    } else if (activeShare.mediaKind === 'audio') {
      sharedAudioHeading.textContent = `🎵 ${activeShare.title || 'Áudio Compartilhado'}`;
      sharedAudioSub.textContent = 'Reproduzindo arquivo de áudio do computador.';
      sharedAudioPlayer.srcObject = null;
      if (sharedAudioPlayer.src !== dataUrl) {
        sharedAudioPlayer.src = dataUrl;
      }
      sharedAudioBox.classList.remove('hidden');
    }
    return;
  }

  if (activeShare.type === 'audio') {
    sharedAudioHeading.textContent = '🔊 Áudio do Sistema Ativo';
    sharedAudioSub.textContent = 'Reproduzindo apenas o áudio selecionado sem compartilhar tela.';
    sharedAudioBox.classList.remove('hidden');
  } else {
    sharedScreenVideo.removeAttribute('src');
    sharedScreenVideo.classList.remove('hidden');
  }
}

// ARRASTAR JANELA FLUTUANTE PARA QUALQUER CANTO DA TELA
(function enableFloatingDrag() {
  let isDragging = false;
  let offsetX = 0;
  let offsetY = 0;

  participantsContainer.addEventListener('mousedown', (e) => {
    if (!participantsContainer.classList.contains('floating-strip')) return;
    if (e.target.closest('#floating-chat-shortcut')) return;
    const rect = participantsContainer.getBoundingClientRect();
    const nearRightEdge = rect.right - e.clientX < 18;
    const nearBottomEdge = rect.bottom - e.clientY < 18;
    if (nearRightEdge || nearBottomEdge) return;

    isDragging = true;
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const maxX = window.innerWidth - participantsContainer.offsetWidth - 8;
    const maxY = window.innerHeight - participantsContainer.offsetHeight - 72;
    const left = Math.max(8, Math.min(e.clientX - offsetX, maxX));
    const top = Math.max(58, Math.min(e.clientY - offsetY, maxY));
    participantsContainer.style.left = `${left}px`;
    participantsContainer.style.top = `${top}px`;
  });

  document.addEventListener('mouseup', () => {
    isDragging = false;
  });
})();

// PAINEL LATERAL + FECHAMENTO COM TECLA X
function setSidePanelMode(tabName) {
  if (activeSideTab === tabName && !sidePanel.classList.contains('hidden')) {
    closeSidePanel();
    return;
  }
  activeSideTab = tabName;
  sidePanel.classList.remove('hidden');

  const isChat = tabName === 'chat';
  panelChat.classList.toggle('hidden', !isChat);
  panelExercise.classList.toggle('hidden', isChat);
  switchChatSideBtn.classList.toggle('hidden', !isChat);
  sidePanelTitle.textContent = isChat ? 'Chat' : 'Texto / Áudio';
}

function closeSidePanel() {
  sidePanel.classList.add('hidden');
  activeSideTab = null;
}

chatBtn.addEventListener('click', () => setSidePanelMode('chat'));
toggleExerciseBtn.addEventListener('click', () => setSidePanelMode('exercise'));
closePanelBtn.addEventListener('click', () => closeSidePanel());

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || document.activeElement?.isContentEditable;
  if (!isTyping && (e.key === 'x' || e.key === 'X')) {
    hideShareChatBox();
    hideSpeechBalloon();
    closeSidePanel();
  }
});

switchChatSideBtn.addEventListener('click', () => {
  chatSide = chatSide === 'right' ? 'left' : 'right';
  mainWorkspace.classList.toggle('chat-left', chatSide === 'left');
  mainWorkspace.classList.toggle('chat-right', chatSide === 'right');
});

// CHAT + BALÃO SOBREPOSTO QUANDO HÁ COMPARTILHAMENTO
chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  socket.emit('chat:send', text);
  chatInput.value = '';
});

socket.on('chat:new', (msg) => {
  if (!currentState) return;
  currentState.messages.push(msg);
  renderMessages(currentState.messages);
  if (currentState.activeShare) {
    showSpeechBalloon(msg);
  }
});

socket.on('chat:updated', (updatedMsg) => {
  if (!currentState) return;
  const idx = currentState.messages.findIndex((m) => m.id === updatedMsg.id);
  if (idx !== -1) currentState.messages[idx] = updatedMsg;
  renderMessages(currentState.messages);
});

socket.on('chat:deleted', (deletedId) => {
  if (!currentState) return;
  currentState.messages = currentState.messages.filter((m) => m.id !== deletedId);
  renderMessages(currentState.messages);
});

function renderMessages(messages) {
  chatMessagesEl.innerHTML = '';
  messages.forEach((m) => {
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const topRow = document.createElement('div');
    topRow.className = 'msg-top';

    const senderEl = document.createElement('span');
    senderEl.className = `msg-sender ${m.role === 'teacher' ? 'sender-teacher' : 'sender-student'}`;
    senderEl.textContent = m.senderName;
    topRow.appendChild(senderEl);

    const canManage = m.senderId === myId || myRole === 'teacher';
    if (canManage) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'msg-delete-btn';
      delBtn.title = 'Apagar mensagem';
      delBtn.textContent = '🗑️';
      delBtn.addEventListener('click', () => {
        socket.emit('chat:delete', m.id);
      });
      topRow.appendChild(delBtn);
    }

    const textEl = document.createElement('div');
    textEl.className = `msg-text ${m.role === 'teacher' ? 'author-teacher' : 'author-student'}`;
    textEl.textContent = m.text;

    if (canManage) {
      textEl.title = 'Clique duas vezes para editar e aperte Enter';
      textEl.addEventListener('dblclick', () => {
        if (bubble.querySelector('.msg-edit-input')) return;
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'msg-edit-input';
        input.value = m.text;

        input.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            const val = input.value.trim();
            if (val) socket.emit('chat:edit', { messageId: m.id, newText: val });
          } else if (ev.key === 'Escape') {
            renderMessages(currentState.messages);
          }
        });

        bubble.appendChild(input);
        input.focus();
      });
    }

    bubble.appendChild(topRow);
    bubble.appendChild(textEl);
    chatMessagesEl.appendChild(bubble);
  });
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// TEXTO / ÁUDIO COLABORATIVO SIMULTÂNEO
function renderExerciseState(state) {
  if (document.activeElement !== exerciseEditor) {
    exerciseEditor.innerHTML = state.exerciseHtml || '';
  }
  const canEdit = myRole === 'teacher' || Boolean(state.exerciseEditableByStudents);
  exerciseEditor.contentEditable = canEdit ? 'true' : 'false';
  allowStudentsEditCheckbox.checked = Boolean(state.exerciseEditableByStudents);
}

function applyAuthorColorToSelection() {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  if (!exerciseEditor.contains(range.startContainer)) return;

  const targetClass = myRole === 'teacher' ? 'doc-teacher' : 'doc-student';
  let node = range.startContainer;
  if (node.nodeType === Node.TEXT_NODE) {
    const parentSpan = node.parentElement?.closest('span.doc-teacher, span.doc-student');
    if (parentSpan && exerciseEditor.contains(parentSpan)) {
      if (!parentSpan.classList.contains(targetClass)) {
        parentSpan.className = targetClass;
      }
      return;
    }
    if (node.textContent.length > 0) {
      const span = document.createElement('span');
      span.className = targetClass;
      const text = node.textContent;
      node.textContent = '';
      span.textContent = text;
      node.parentNode.insertBefore(span, node);
      node.remove();

      const newRange = document.createRange();
      newRange.setStart(span.firstChild, span.firstChild.length);
      newRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(newRange);
    }
  }
}

exerciseEditor.addEventListener('input', () => {
  applyAuthorColorToSelection();
  socket.emit('exercise:update', exerciseEditor.innerHTML);
});

exerciseEditor.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    applyAuthorColorToSelection();
    socket.emit('exercise:update', exerciseEditor.innerHTML);
  }
});

socket.on('exercise:synced', (html) => {
  if (currentState) currentState.exerciseHtml = html;
  if (document.activeElement !== exerciseEditor) {
    exerciseEditor.innerHTML = html;
  }
});

allowStudentsEditCheckbox.addEventListener('change', () => {
  if (myRole === 'teacher') {
    socket.emit('exercise:toggleStudentPermission', allowStudentsEditCheckbox.checked);
  }
});

// PLAYER MP3 COMPARTILHADO PARA PROFESSOR E ALUNOS
mp3FileInput.addEventListener('change', (e) => {
  if (myRole !== 'teacher') return;
  const file = e.target.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const resultStr = String(reader.result || '');
    const base64Part = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
    socket.emit('exercise:audioShare', {
      title: file.name,
      mimeType: file.type || 'audio/mpeg',
      base64: base64Part
    });
  };
  reader.readAsDataURL(file);
});

clearMp3Btn.addEventListener('click', () => {
  if (myRole !== 'teacher') return;
  mp3FileInput.value = '';
  socket.emit('exercise:audioShare', null);
});

function renderAudioExercise(audioData) {
  if (!audioData || !audioData.base64) {
    audioExTitle.textContent = 'Nenhum áudio carregado';
    mp3PlayerControls.classList.add('hidden');
    exerciseAudioEl.removeAttribute('src');
    return;
  }

  const dataUrl = `data:${audioData.mimeType || 'audio/mpeg'};base64,${audioData.base64}`;
  audioExTitle.textContent = audioData.title;
  mp3PlayerControls.classList.remove('hidden');
  if (exerciseAudioEl.src !== dataUrl) {
    exerciseAudioEl.src = dataUrl;
    exerciseAudioEl.load();
  }
}

function formatAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${m}:${s}`;
}

mp3PlayPauseBtn.addEventListener('click', () => {
  if (exerciseAudioEl.paused) {
    exerciseAudioEl.play().catch(() => {});
  } else {
    exerciseAudioEl.pause();
  }
});

mp3RewindBtn.addEventListener('click', () => {
  exerciseAudioEl.currentTime = Math.max(0, exerciseAudioEl.currentTime - 5);
});

mp3ForwardBtn.addEventListener('click', () => {
  if (Number.isFinite(exerciseAudioEl.duration)) {
    exerciseAudioEl.currentTime = Math.min(exerciseAudioEl.duration, exerciseAudioEl.currentTime + 5);
  }
});

exerciseAudioEl.addEventListener('play', () => {
  mp3PlayPauseBtn.textContent = '⏸ Pause';
});

exerciseAudioEl.addEventListener('pause', () => {
  mp3PlayPauseBtn.textContent = '▶ Play';
});

exerciseAudioEl.addEventListener('timeupdate', () => {
  const dur = exerciseAudioEl.duration || 0;
  const cur = exerciseAudioEl.currentTime || 0;
  mp3Seek.max = dur || 100;
  mp3Seek.value = cur;
  mp3Time.textContent = `${formatAudioTime(cur)} / ${formatAudioTime(dur)}`;
});

mp3Seek.addEventListener('input', () => {
  exerciseAudioEl.currentTime = Number(mp3Seek.value);
});

// CONTROLE DE ENTRADA, PERMISSÕES E CADEADO
toggleLockBtn.addEventListener('click', () => {
  if (myRole === 'teacher') socket.emit('teacher:toggleLock');
});

waitingControlBtn.addEventListener('click', () => {
  waitingPopover.classList.toggle('hidden');
});

closeWaitingPopoverBtn.addEventListener('click', () => {
  waitingPopover.classList.add('hidden');
});

function renderTeacherControls(waitingUsers, participants) {
  if (!waitingUsers.length) {
    waitingListEl.innerHTML = '<p class="muted">Nenhum aluno aguardando.</p>';
  } else {
    waitingListEl.innerHTML = '';
    waitingUsers.forEach((u) => {
      const row = document.createElement('div');
      row.className = 'admin-row';
      row.innerHTML = `
        <div class="admin-row-top"><span>${escapeHtml(u.name)}</span></div>
        <div class="admin-row-actions">
          <button class="btn-primary btn-xs" data-admit="${u.id}">Aceitar</button>
          <button class="btn-danger btn-xs" data-reject="${u.id}">Recusar</button>
        </div>
      `;
      row.querySelector('[data-admit]').addEventListener('click', () => socket.emit('teacher:admit', u.id));
      row.querySelector('[data-reject]').addEventListener('click', () => socket.emit('teacher:reject', u.id));
      waitingListEl.appendChild(row);
    });
  }

  const students = participants.filter((p) => p.role === 'student');
  if (!students.length) {
    studentsControlListEl.innerHTML = '<p class="muted">Nenhum aluno conectado.</p>';
  } else {
    studentsControlListEl.innerHTML = '';
    students.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'admin-row';
      const sharePermLabel = s.canShareScreen ? 'Tela: Permitida' : 'Permitir Tela';
      row.innerHTML = `
        <div class="admin-row-top">
          <span>${escapeHtml(s.name)}</span>
          <span class="muted">${s.micOn ? '🎤' : '🔇'} ${s.camOn ? '📷' : '🚫'}</span>
        </div>
        <div class="admin-row-actions">
          <button class="btn-secondary btn-xs" data-mute="${s.id}">Silenciar</button>
          <button class="btn-secondary btn-xs" data-cam="${s.id}">Sem Cam</button>
          <button class="btn-secondary btn-xs" data-share-perm="${s.id}">${sharePermLabel}</button>
          <button class="btn-danger btn-xs" data-kick="${s.id}">Remover</button>
        </div>
      `;
      row.querySelector('[data-mute]').addEventListener('click', () =>
        socket.emit('teacher:controlParticipant', { targetId: s.id, action: 'muteMic' })
      );
      row.querySelector('[data-cam]').addEventListener('click', () =>
        socket.emit('teacher:controlParticipant', { targetId: s.id, action: 'disableCam' })
      );
      row.querySelector('[data-share-perm]').addEventListener('click', () =>
        socket.emit('teacher:controlParticipant', { targetId: s.id, action: 'toggleSharePermission' })
      );
      row.querySelector('[data-kick]').addEventListener('click', () =>
        socket.emit('teacher:controlParticipant', { targetId: s.id, action: 'kick' })
      );
      studentsControlListEl.appendChild(row);
    });
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}