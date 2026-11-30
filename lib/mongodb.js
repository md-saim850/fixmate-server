import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!global._mongoClient) {
  global._mongoClient = new MongoClient(uri);
}

export const client = global._mongoClient;
export const db = client.db(process.env.DB_NAME);