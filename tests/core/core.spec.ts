import { Database, DatabaseConfig, QueryBuilderV2 } from "../../src";

async function testDatabaseClient(config: DatabaseConfig) {
    const db = new Database(config);

    try {
        await db.connect();
        console.log(`Connected to ${config.client}`);

        await db.execute(`CREATE TABLE IF NOT EXISTS test (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT)`);
        await db.execute(`INSERT INTO test (name) VALUES (?)`, ['Alpha']);

        const result = await db.query<{ id: number; name: string }>(`SELECT * FROM test`);
        console.log(`Queried rows [${config.client}]:`, result.rows);

        await db.execute(`DROP TABLE test`);
    } catch (err) {
        console.error(`Error with ${config.client}:`, err);
    } finally {
        await db.close();
        console.log(`Closed connection to ${config.client}\n`);
    }
}

(async () => {
    await testDatabaseClient({ client: 'sqlite', connectionString: ':memory:' });
    // await testDatabaseClient({ client: 'postgres', connectionString: process.env.PG_URL! });
    // await testDatabaseClient({ client: 'mysql', connectionString: process.env.MYSQL_URL! });
})();


let db = new Database({
    client: 'sqlite',
    connectionString: ':memory:',
    pool: {
        min: 20,
        max: 100,
    },
})

interface Post extends Record<string, any> {
    comments: [string]
}

QueryBuilderV2.registerRelations('posts', {
    user: { table: 'users', localKey: 'userId', foreignKey: 'id', type: 'hasOne' },
    comments: {
        table: 'comments', localKey: 'id', foreignKey: 'postId', type: 'hasMany',
        relatedRelations: {
            author: { table: 'users', localKey: 'authorId', foreignKey: 'id', type: 'hasOne' }
        }
    }
});

const posts = await new QueryBuilderV2<Post>('posts', db)
    .with(['user', 'comments.author'])
    .get();

console.log(posts)
