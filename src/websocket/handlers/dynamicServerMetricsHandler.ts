import type { WebSocketHandler } from '../types';
import { WEBSOCKET_EVENTS } from '../events';

export const dynamicServerMetricsHandler: WebSocketHandler = {
	event: WEBSOCKET_EVENTS.dynamicServerMetrics,
	handler: async (socket, data) => {
		try {
			console.log('data in  dynamicServerMetrics  handler received:', data);
			socket.emit(WEBSOCKET_EVENTS.dynamicServerMetrics, {
				status: 'received',
				data,
			});
		} catch (error) {
			console.error('Error in message handler:', error);
			socket.emit('error', { message: 'Failed to process message' });
		}
	},
};
