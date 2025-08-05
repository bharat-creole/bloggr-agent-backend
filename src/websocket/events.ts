export const WEBSOCKET_EVENTS = {
	connection: 'connection',
	disconnect: 'disconnect',
	message: 'message',
	dynamicServerMetrics: 'dynamicServerMetrics',
	notification: 'notification',
} as const;

export type WebSocketEvents = typeof WEBSOCKET_EVENTS;
