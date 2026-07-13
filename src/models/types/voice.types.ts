export interface Voice {
  id: string;
  name: string;
  gender: string;
  style?: string;
  language?: string;
}

export interface AudioResponse {
  request_id: string;
  audio_url?: string; // Relative URL for TTS
  detail?: string;    // Transcript text for STT
  processing_time?: number;
  current_time?: string;
  status?: string;
  job_id?: string;
  error?: string;
  queue_position?: number;
}
