export type WsConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';
export type WsTranslateEngine = 'llm' | 'api' | 'live' | 'voice';

export interface WsTranslateIncoming {
  type: 'delta' | 'done' | 'error' | 'pong';
  id?: number;
  content?: string;     // payload for delta
  translation?: string; // payload for done
  message?: string;     // payload for error
  source_lang?: string; // payload for done
}

export interface WsTranslateOutgoing {
  type: 'translate';
  id: number;
  text: string;
  target_lang: string;
  engine: WsTranslateEngine;
}
