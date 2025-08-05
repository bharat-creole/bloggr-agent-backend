import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../prisma';
import { redisClient } from '../../redis/client';
import { randomUUID } from 'crypto';

export const saveStaticServerMetrics = async (
	req: Request,
	res: Response,
	next: NextFunction,
): Promise<any> => {
	try {
		// console.log('Static server metrics received:', req.headers);
		const userId = req.headers['x-user-id'] as string;
		const serverId = req.headers['x-server-name'] as string;

		if (!userId || !serverId) {
			return res.status(400).json({
				message: 'User email or server name missing in headers',
			});
		}

		const user = await prisma.user.findUnique({
			where: { id: userId },
		});
		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		const server = await prisma.server.findFirst({
			where: {
				userId: user.id,
				name: serverId,
			},
		});
		if (!server) {
			return res.status(404).json({ message: 'Server not found' });
		}

		let serverStaticMetric = await prisma.serverStaticMetric.findFirst({
			where: {
				serverId: server.id,
			},
		});

		if (!serverStaticMetric) {
			serverStaticMetric = await prisma.serverStaticMetric.create({
				data: {
					serverId: server.id,
					userId: user.id,
					staticInfo: req.body.staticData,
				},
			});
		}
		return res.status(200).json({
			message: 'Static Data stored Successfully',
			stored: true,
		});
	} catch (err) {
		console.error('Error while saving static server metrics:', err);
		next(err);
	}
};

export const checkServerExists = async (
	req: Request,
	res: Response,
	next: NextFunction,
): Promise<any> => {
	try {
		console.log('Server Check Status Received:', req.body);

		const userId = req.body.user;
		const serverId = req.body.server;

		let userServers: any = await redisClient.get(userId);
		console.log('>>', userServers);

		if (!userServers) {
			// If the key doesn't exist, initialize it with an empty array
			userServers = [];
			await redisClient.set(userId, JSON.stringify(userServers), 'EX', 36000);
		} else {
			try {
				userServers = JSON.parse(userServers);
				if (!Array.isArray(userServers)) {
					userServers = [];
				}
			} catch (error) {
				userServers = [];
			}
		}

		console.log('>>', userServers);

		const user = await prisma.user.findUnique({
			where: { id: 'ckof2x28a000001l2c3q4v9rt' },
		});

		const allUsers = await prisma.user.findMany();
		// console.log('All Users:', allUsers);

		// console.log('User:', user);

		if (!user) {
			return res.status(404).json({ message: 'User not found' });
		}

		let server = await prisma.server.findFirst({
			where: {
				userId: user.id,
				name: serverId,
			},
		});

		if (!server) {
			server = await prisma.server.create({
				data: {
					name: serverId,
					userId: user.id,
					ipAddress: '',
					macAddress: randomUUID(),
				},
			});
			if (!server) {
				return res.status(500).json({ message: 'Failed to create server' });
			}
		}

		if (!userServers.includes(serverId)) {
			userServers.push(serverId);
			await redisClient.set(userId, JSON.stringify(userServers), 'EX', 3600);
		}
		console.log('<<', userServers);
		// await redisClient.del(userEmail);
		return res.status(200).json({
			message: 'Server Verified',
			exist: true,
			data: server,
		});
	} catch (err) {
		console.error('Error while saving static server metrics:', err);
		next(err);
	}
};
