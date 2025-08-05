import type { WebSocketHandler } from '../types';
import { messageHandler } from './messageHandler';

export const handlers: WebSocketHandler[] = [messageHandler];
