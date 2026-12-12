import dns from "dns";
import { Db, MongoClient } from "mongodb";

const globalForMongo = globalThis as unknown as {
  mongoClientPromise?: Promise<MongoClient>;
  dnsConfigured?: boolean;
};

function cleanEnvUri(): string {
  const raw = process.env.MONGODB_URI?.trim() || "";
  return raw.replace(/^["']|["']$/g, "").trim();
}

export function hasMongoUri(): boolean {
  return cleanEnvUri().length > 0;
}

export async function getMongoDb(): Promise<Db | null> {
  const uri = cleanEnvUri();
  if (!uri) {
    return null;
  }

  if (uri.startsWith("mongodb+srv://") && !globalForMongo.dnsConfigured) {
    try {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      dns.promises.setServers(["8.8.8.8", "1.1.1.1"]);
      globalForMongo.dnsConfigured = true;
    } catch {
      // Ignore if DNS servers cannot be changed while a query is active
    }
  }

  if (!globalForMongo.mongoClientPromise) {
    const client = new MongoClient(uri);
    globalForMongo.mongoClientPromise = client.connect().catch((err) => {
      globalForMongo.mongoClientPromise = undefined;
      throw err;
    });
  }

  const client = await globalForMongo.mongoClientPromise;
  const dbName =
    (process.env.MONGODB_DB?.trim() || "treevacare").replace(/^["']|["']$/g, "");
  return client.db(dbName);
}
