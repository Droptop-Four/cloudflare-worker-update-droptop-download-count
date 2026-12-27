import { MongoClient } from 'mongodb';
import { Toucan } from 'toucan-js';
import { authenticateGithubApp, createGithubHeaders } from './utils.js';

const BASIC_FILE = 'Droptop_Basic_Version.rmskin';
const UPDATE_FILE = 'Droptop_Update.rmskin';

async function getReleasesDownloads(token) {
	async function fetchData(url) {
		let allReleases = [];
		let page = 1;
		let response;

		do {
			response = await fetch(`${url}?page=${page}`, {
				method: 'GET',
				headers: createGithubHeaders(token),
			});
			if (!response.ok) {
				throw new Error(`Failed to fetch ${url}: ${response.status}`);
			}
			const releases = await response.json();
			allReleases = [...allReleases, ...releases];
			const linkHeader = response.headers.get('link');
			if (!linkHeader || !linkHeader.includes('rel="last"')) {
				break;
			}
			page++;
		} while (true);

		return allReleases;
	}

	const releasesUrl = 'https://api.github.com/repos/Droptop-Four/Droptop-Four/releases';
	const releases = await fetchData(releasesUrl);

	let basic_downloads = 0;
	let update_downloads = 0;

	for (const release of releases) {
		for (const asset of release.assets) {
			if (asset.name === BASIC_FILE) {
				basic_downloads += asset.download_count;
			} else if (asset.name === UPDATE_FILE) {
				update_downloads += asset.download_count;
			}
		}
	}

	return { basic_downloads, update_downloads };
}

async function getSupporterDownloads(apiKey) {
	async function fetchData(url) {
		let response;

		response = await fetch(`${url}`, {
			method: 'GET',
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${apiKey}`,
			},
		});
		if (!response.ok) {
			throw new Error(`Failed to fetch ${url}: ${response.status}`);
		}
		const data = await response.json();

		return data.products[0].sales_count;
	}

	const url = 'https://api.gumroad.com/v2/products';
	const data = await fetchData(url);

	return data;
}

async function saveDownloads(env, downloads) {
	const client = new MongoClient(env.MONGO_URI, { maxPoolSize: 1, serverSelectionTimeoutMS: 10_000 });

	try {
		await client.connect();

		const result = await client.db(env.DB).collection(env.COLLECTION).updateOne({ title: 'downloads' }, { $set: downloads });

		if (result.matchedCount === 0) {
			throw new Error('Downloads document not found in the database');
		}
	} finally {
		await client.close();
	}
}

export default {
	async scheduled(event, env, ctx) {
		const sentry = new Toucan({
			dsn: env.SENTRY_DSN,
			context: ctx,
		});

		try {
			const token = await authenticateGithubApp(env.GITHUB_APP_ID, env.GITHUB_APP_PRIVATE_KEY, 'Droptop-Four');
			const { basic_downloads, update_downloads } = await getReleasesDownloads(token);
			const supporter_downloads = await getSupporterDownloads(env.GUMROAD_APIKEY);
			await saveDownloads(env, { basic_downloads, update_downloads, supporter_downloads });
			console.log('Downloads updated successfully');
		} catch (error) {
			sentry.captureException(error);
			console.error('Error updating downloads:', error.message);
		}
	},
};
