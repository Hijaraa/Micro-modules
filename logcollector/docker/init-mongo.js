// Switch to safeops_logs database
db = db.getSiblingDB('safeops_logs');

// Create collections
db.createCollection('logs');
db.createCollection('webhook_events');
db.createCollection('api_credentials');

// Create indexes for logs collection
db.logs.createIndex({ "logId": 1 }, { unique: true });
db.logs.createIndex({ "platform": 1, "createdAt": -1 });
db.logs.createIndex({ "repository": 1 });
db.logs.createIndex({ "createdAt": -1 });
db.logs.createIndex({ "status": 1 });

// Create indexes for webhook_events collection
db.webhook_events.createIndex({ "eventId": 1 }, { unique: true });
db.webhook_events.createIndex({ "platform": 1, "receivedAt": -1 });
db.webhook_events.createIndex({ "processed": 1 });

// Create indexes for api_credentials collection
db.api_credentials.createIndex({ "platform": 1, "userId": 1 }, { unique: true });

print('MongoDB initialization completed successfully!');