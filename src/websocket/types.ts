import type { Socket } from 'socket.io';

export interface WebSocketHandler {
	event: string;
	handler: (socket: Socket, data?: any) => void | Promise<void>;
}
