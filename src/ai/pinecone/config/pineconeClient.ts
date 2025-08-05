import { Pinecone } from '@pinecone-database/pinecone';

class PineconeClient {
	private static instance: Pinecone;

	private constructor() {}

	public static getInstance(): Pinecone {
		if (!PineconeClient.instance) {
			PineconeClient.instance = new Pinecone({
				apiKey: process.env.PINECONE_API_KEY || '',
			});
		}
		return PineconeClient.instance;
	}
}

export const pineconeClient = PineconeClient.getInstance();
export const index = pineconeClient.index('ai-server-health');
