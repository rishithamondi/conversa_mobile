import { WS_BASE_URL, ENDPOINTS } from '../../../constants/api';
import { WsTranslateIncoming, WsTranslateOutgoing } from '../../types/translate.types';

export type SocketCallbacks = {
  onOpen: () => void;
  onClose: () => void;
  onReconnecting: () => void;
  onMessage: (frame: WsTranslateIncoming) => void;
  onError: (error: string) => void;
};

export class TranslateSocket {
  private static ws: WebSocket | null = null;
  private static reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  // Web: clearInterval(pingTimerRef.current) on close/unmount
  private static pingInterval: ReturnType<typeof setInterval> | null = null;
  private static apiKey: string | null = null;
  private static callbacks: SocketCallbacks | null = null;
  private static isIntentionalDisconnect = false;

  /**
   * Initializes the WebSocket connection.
   */
  static connect(apiKey: string, callbacks: SocketCallbacks) {
    this.apiKey = apiKey;
    this.callbacks = callbacks;
    this.isIntentionalDisconnect = false;
    this._connect();
  }

  private static _connect() {
    if (this.ws) {
      this.ws.close();
    }

    const url = `${WS_BASE_URL}${ENDPOINTS.WS.TRANSLATE}?api_key=${encodeURIComponent(this.apiKey!)}`;
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      this.callbacks?.onOpen();
      // Web: pingTimerRef = setInterval(() => ws.send({type:'ping'}), 25000)
      this.pingInterval = setInterval(() => {
        if (this.ws?.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'ping' }));
        }
      }, 25000);
    };

    this.ws.onmessage = (event) => {
      try {
        const frame: WsTranslateIncoming = JSON.parse(event.data);
        this.callbacks?.onMessage(frame);
      } catch (e) {
        console.error('[TranslateSocket] Failed to parse message:', event.data);
      }
    };

    this.ws.onerror = (e: any) => {
      const msg = e.message ? e.message : 'WebSocket connection error';
      console.error('[TranslateSocket] Error:', msg);
      this.callbacks?.onError(msg);
    };

    this.ws.onclose = () => {
      this.ws = null;
      // Web: clearInterval(pingTimerRef.current)
      if (this.pingInterval) {
        clearInterval(this.pingInterval);
        this.pingInterval = null;
      }
      if (!this.isIntentionalDisconnect) {
        this.callbacks?.onReconnecting();
        this.reconnectTimeout = setTimeout(() => {
          this._connect();
        }, 3000);
      } else {
        this.callbacks?.onClose();
      }
    };
  }

  /**
   * Sends a typed JSON frame over the socket.
   */
  static send(payload: WsTranslateOutgoing) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    } else {
      console.warn('[TranslateSocket] Cannot send message, socket is not open');
    }
  }

  /**
   * Cleanly shuts down the socket and kills the reconnection loop.
   */
  static disconnect() {
    this.isIntentionalDisconnect = true;
    
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }
    
    // Web: clearInterval(pingTimerRef.current)
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    
    if (this.ws) {
      this.ws.close(1000, 'Intentional disconnect');
      this.ws = null;
    }
  }
}
