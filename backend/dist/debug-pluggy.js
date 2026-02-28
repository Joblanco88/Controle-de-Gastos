"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const pluggy_sdk_1 = require("pluggy-sdk");
const dotenv = require("dotenv");
dotenv.config();
async function run() {
    var _a, _b;
    console.log('Testing Pluggy Connection...');
    const clientId = (_a = process.env.PLUGGY_CLIENT_ID) === null || _a === void 0 ? void 0 : _a.trim();
    const clientSecret = (_b = process.env.PLUGGY_CLIENT_SECRET) === null || _b === void 0 ? void 0 : _b.trim();
    if (!clientId || !clientSecret) {
        console.error('Missing credentials');
        return;
    }
    const client = new pluggy_sdk_1.PluggyClient({
        clientId,
        clientSecret,
    });
    try {
        console.log('Fetching connectors...');
        const connectors = await client.fetchConnectors({ name: 'Nubank' });
        console.log('Connectors fetched:', connectors.results.length);
    }
    catch (e) {
        console.error('Failed to fetch connectors:', e);
    }
    try {
        console.log('Fetching ALL items (undefined params)...');
        const items = await client.createGetRequest('items', undefined);
        console.log('Items fetched:', items.results.length);
    }
    catch (e) {
        console.error('Failed to fetch ALL items (undefined params):', e.message || e);
    }
    try {
        console.log('Fetching single item (random ID)...');
        await client.fetchItem('d540be11-16fe-429b-b9d5-336f48e78340');
    }
    catch (e) {
        console.error('Failed to fetch single item:', e.message || e);
        if (e.response) {
            console.error('Status:', e.response.statusCode);
        }
    }
}
run();
//# sourceMappingURL=debug-pluggy.js.map