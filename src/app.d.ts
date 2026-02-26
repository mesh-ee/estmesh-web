// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

declare module 'mysql2/promise' {
	import type { FieldPacket, QueryOptions, ConnectionOptions, ConnectionState } from 'mysql2';

	interface Connection {
		query<T = any>(sql: string): Promise<[T, FieldPacket[]]>;
		query<T = any>(sql: string, values: any): Promise<[T, FieldPacket[]]>;
		query<T = any>(options: QueryOptions): Promise<[T, FieldPacket[]]>;
		query<T = any>(options: QueryOptions, values: any): Promise<[T, FieldPacket[]]>;
	}
}

export {};
