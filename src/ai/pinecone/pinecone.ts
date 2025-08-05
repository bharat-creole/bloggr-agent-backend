import OpenAIService from '../llm/openai/service/openaiService';
import { prisma } from '../../prisma';
import PineconeService from './services/pineconeService';
import { writeFile } from 'fs/promises';
import { join } from 'path';
import { log } from 'winston';
const pineconeService = new PineconeService();
const openaiService = new OpenAIService();

export const updateVectorDb = async () => {
	try {
		const records = await prisma.serverDynamicMetric.findMany({
			where: {
				deletedAt: null,
			},
			take: 10,
		}); // Replace 'yourTable' with the actual table name
		// console.log('Records:', records);

		// return records;
		// Group records by `serverId-userId`
		const groupedRecords = records.reduce((acc: any, record) => {
			const key = `${record.userId}-${record.serverId}`;

			if (!acc[key]) {
				acc[key] = [];
			}

			acc[key].push(record);
			return acc;
		}, {});

		// Convert grouped object into an array
		const result = Object.keys(groupedRecords).map((key) => ({
			groupKey: key, // e.g., "server1-user1"
			records: groupedRecords[key], // All records in this group
		}));

		const transformedDataPromises = result.map(async (item) => {
			const data = item.records;
			const chunksData = await pineconeService.transformData(data);

			const contentArray = chunksData.map((obj) => obj.content);
			console.log('contentArray:', contentArray);

			const embedding = await openaiService.createBatchEmbeddings(contentArray);

			const upsertData = await pineconeService.upsertVectors(
				chunksData,
				embedding,
			);

			return upsertData;
		});

		const chunksDataArray = await Promise.all(transformedDataPromises);
		await prisma.serverDynamicMetric.updateMany({
			where: {
				id: {
					in: records.map((record) => record.id),
				},
			},
			data: {
				deletedAt: new Date(),
			},
		});

		// Process chunksDataArray as needed
		// const chunksData = await pineconeService.transformData(data);

		// console.log('embedding:', embedding);
	} catch (error) {
		console.log('Error:', error);
	}
};
