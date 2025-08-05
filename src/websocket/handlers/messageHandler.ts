import type { WebSocketHandler } from '../types';
import { WEBSOCKET_EVENTS } from '../events';

export const messageHandler: WebSocketHandler = {
	event: WEBSOCKET_EVENTS.message,
	handler: async (socket, data) => {
		try {
			console.log('Message received:', data);
			socket.emit(WEBSOCKET_EVENTS.message, {
				status: 'received',
				data,
			});
		} catch (error) {
			console.error('Error in message handler:', error);
			socket.emit('error', { message: 'Failed to process message' });
		}
	},
};
