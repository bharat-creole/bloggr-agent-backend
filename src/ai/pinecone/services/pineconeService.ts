import { index } from '../config/pineconeClient';
import { v4 as uuid } from 'uuid';
class PineconeService {
	private index;

	constructor() {
		this.index = index;
	}

	async upsertVectors(chunksData: any, embeddings: any) {
		try {
			console.log('chunksData:', chunksData.length);
			console.log('embeddings:', embeddings.length);

			if (
				!Array.isArray(chunksData) ||
				!Array.isArray(embeddings) ||
				chunksData.length !== embeddings.length
			) {
				throw new Error(
					'Invalid input: chunksData and embeddings must be arrays of the same length.',
				);
			}

			const vectors = chunksData.map((item, index) => ({
				id: uuid(),
				values: embeddings[index],
				metadata: {
					content: JSON.stringify(item.content),
					contentType: item.type,
					metricDate: item.metricDate,
					metricDateEpoch: new Date(item.metricDate).getTime(),
				},
			}));

			// const upsertRequest = {
			// 	vectors: vectors,
			// 	// namespace: chunksData[0].namespace,
			// };

			const upsertResponse = await index
				.namespace(chunksData[0].namespace)
				.upsert(vectors);
			console.log('upsertResponse:', upsertResponse);
		} catch (error: any) {
			console.error(' Error upserting vectors:', error);
		}
	}

	async queryVector(namespace: string, vector: any, topK: any, filter: any) {
		try {
			const response = await index.namespace(namespace).query({
				topK,
				vector,
				// includeValues: true,
				includeMetadata: true,
				filter,
				// filter: {
				// 	// contentType: 'files',
				// 	// metricDateEpoch: {
				// 	// 	// $gte: 1740483270650,
				// 	$gt: 1739998470650,
				// 	// },
				// 	$or: [
				// 		{ contentType: { $in: ['disk_io'] } },
				// 		// { contentType: { $in: ['cpu_usage'] } },
				// 		// {
				// 		// 	contentType: {
				// 		// 		$in: ['network_bandwidth'],
				// 		// 	},
				// 		// },
				// 	],
				// },
			});

			// console.log(
			// 	' Query Results:',
			// 	JSON.stringify(response, null, 2)
			// );
			// console.log('response:', response);
			// return response;
			return response.matches.map((match: any) => match.metadata.content);
		} catch (error) {
			console.error('Error querying vector:', error);
		}
	}

	async transformData(dataArray: any): Promise<any[]> {
		const promises = dataArray.map(async (item: any) => {
			const namespace = `${item.userId}-${item.serverId}`;
			const metricDate = item.createdAt
				.toISOString()
				.replace('T', ' ')
				.replace('Z', '');
			console.log('metricDate:', metricDate);

			const dynamicInfo = item.dynamicInfo;

			const metrics = [
				'files',
				'disk_io',
				// 'process',
				'cpu_usage',
				'disk_usage',
				'load_average',
				'memory_usage',
				// 'additional_info',
				'network_bandwidth',
			];

			return metrics.map((type) => ({
				namespace,
				metricDate,
				content: dynamicInfo[type],
				type,
			}));
		});

		const result = await Promise.all(promises);
		return result.flat();
	}
}

export default PineconeService;
