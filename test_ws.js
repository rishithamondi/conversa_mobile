const WebSocket = require('ws');

const url = 'ws://aiservices.dexaitech.com:8001/ws/voice-translate?api_key=4b486b72-0ca0-410c-bcc7-9c944eb33dc0';

console.log('Connecting to', url);

const ws = new WebSocket(url);

ws.on('open', () => {
  console.log('WebSocket OPEN!');
  ws.send(JSON.stringify({
    type: 'translate',
    id: 1,
    text: 'Hello world',
    target_lang: 'es',
    engine: 'llm'
  }));
});

ws.on('message', (data) => {
  console.log('Received:', data.toString());
});

ws.on('error', (err) => {
  console.error('WebSocket Error:', err.message);
});

ws.on('close', (code, reason) => {
  console.log('WebSocket CLOSED:', code, reason.toString());
});
