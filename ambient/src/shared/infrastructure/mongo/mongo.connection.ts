import { MongoClient, type Db } from 'mongodb';

export interface MongoConnectionOptions {
  uri: string;
  dbName: string;
  maxPoolSize?: number;
}

export class MongoConnection {
  private client: MongoClient | null = null;
  private db: Db | null = null;

  constructor(private readonly options: MongoConnectionOptions) {}

  async connect(): Promise<Db> {
    if (this.db) return this.db;

    const client = new MongoClient(this.options.uri, {
      maxPoolSize: this.options.maxPoolSize ?? 10,
      serverSelectionTimeoutMS: 5000,
    });

    try {
      await client.connect();
      await client.db(this.options.dbName).command({ ping: 1 });
    } catch (error) {
      await client.close().catch(() => undefined);
      // A mensagem NÃO inclui a URI, porque ela contém a senha.
      throw new Error(`Could not connect to MongoDB (database "${this.options.dbName}").`, {
        cause: error,
      });
    }

    this.client = client;
    this.db = client.db(this.options.dbName);
    return this.db;
  }

  async close(): Promise<void> {
    await this.client?.close();
    this.client = null;
    this.db = null;
  }
}