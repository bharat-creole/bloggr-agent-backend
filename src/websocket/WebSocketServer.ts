import { type Socket, Server as SocketIOServer } from 'socket.io';
import type { Server as HTTPServer } from 'http';
import { WEBSOCKET_EVENTS } from './events';
import { handlers } from './handlers';
import { metricsQueueManager } from '../queue';
import { DYNAMIC_METRICS_QUEUE } from '../constants/queue';

export class WebSocketServer {
	private io: SocketIOServer;

	constructor(httpServer: HTTPServer) {
		this.io = new SocketIOServer(httpServer, {
			cors: {
				origin: '*',
				methods: ['GET', 'POST'],
			},
		});
	}

	public initialize(): void {
		this.io.on(WEBSOCKET_EVENTS.connection, (socket: Socket) => {
			console.log('Client connected:', socket.id);

			// biome-ignore lint: ok
			handlers.forEach(({ event, handler }) => {
				socket.on(event, (data: unknown) => handler(socket, data));
			});

			socket.on(WEBSOCKET_EVENTS.disconnect, () => {
				console.log('Client disconnected:', socket.id);
			});
			socket.on('notification', (data: any) => {
				console.log('Notification received:', data);
				this.io.emit(WEBSOCKET_EVENTS.notification, data);
			});
			//listen dynamic server metrics
			socket.on(WEBSOCKET_EVENTS.dynamicServerMetrics, async (data: any) => {
				const headers = socket.handshake.headers;
				// console.log('Headers:', headers);
				await this.dynamicServerMetrics({
					data,
					headers,
				});
			});

			//handling errors
			socket.on('error', (error: Error) => {
				console.error('Socket error:', error.message);
			});
		});
	}
	public async dynamicServerMetrics(data: any) {
		// console.log('dynamic server metrics received:', data);
		await metricsQueueManager.addToQueue(
			DYNAMIC_METRICS_QUEUE,
			JSON.stringify(data),
		);
		this.io.emit(WEBSOCKET_EVENTS.dynamicServerMetrics, {
			message: 'Dynamic server metrics received',
			event: 'dynamicServerMetrics',
			data: JSON.stringify(data),
		});
	}

	public getIO(): SocketIOServer {
		return this.io;
	}

	public broadcast(event: string, data: any): void {
		this.io.emit(event, data);
	}
}
