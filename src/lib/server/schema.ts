import { mysqlTable, int, varchar, text, json, timestamp, boolean, double, float, bigint, mysqlEnum } from 'drizzle-orm/mysql-core';
import { relations } from 'drizzle-orm';

const NODE_ROLE_VALUES = ['CLIENT', 'CLIENT_MUTE', 'CLIENT_BASE', 'CLIENT_HIDDEN', 'ROUTER', 'ROUTER_LATE', 'REPEATER', 'TRACKER', 'SENSOR', 'TAK', 'TAK_TRACKER', 'LOST_AND_FOUND'] as const;

export const users = mysqlTable('user', {
  id: int('id').primaryKey().autoincrement(),
  username: varchar('username', { length: 255 }).notNull().unique(),
  email: varchar('email', { length: 255 }),
  discordId: varchar('discord_id', { length: 255 }).notNull().unique(),
  profilePic: varchar('profile_pic', { length: 512 }),
  discordRoles: json('discord_roles').$type<string[]>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const nodes = mysqlTable('node', {
  id: int('id').primaryKey().autoincrement(),
  userId: int('user_id'),
  longId: bigint('long_id', { mode: 'bigint' }).unique(),
  shortId: varchar('short_id', { length: 255 }).unique(),
  longName: varchar('long_name', { length: 255 }),
  shortName: varchar('short_name', { length: 255 }),
  role: mysqlEnum('role', NODE_ROLE_VALUES),
  hwModel: varchar('hw_model', { length: 255 }),
  unmessagable: boolean('unmessagable').default(false),
  hopLimit: int('hop_limit'),
  publicKey: varchar('public_key', { length: 512 }),
  pictures: json('pictures').$type<Array<{ id: number; url: string }>>(),
  layoutComponents: json('layout_components').$type<string[]>(),
  layoutDescription: text('layout_description'),
  updatedAt: timestamp('updated_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const messages = mysqlTable('messages', {
  id: int('id').primaryKey().autoincrement(),
  nodeId: int('node_id').notNull(),
  toNode: int('to_node'),
  text: varchar('text', { length: 4096 }),
  packetId: bigint('packet_id', { mode: 'bigint' }).unique(),
  replyId: bigint('reply_id', { mode: 'bigint' }),
  emoji: varchar('emoji', { length: 32 }),
});

export const positions = mysqlTable('position', {
  id: int('id').primaryKey().autoincrement(),
  nodeId: int('node_id').notNull(),
  latitude: double('latitude'),
  longitude: double('longitude'),
  altitude: int('altitude'),
  source: varchar('source', { length: 255 }),
  sats: int('sats'),
  packetId: bigint('packet_id', { mode: 'bigint' }).unique(),
});

export const telemetry = mysqlTable('telemetry', {
  id: int('id').primaryKey().autoincrement(),
  nodeId: int('node_id').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  packetId: bigint('packet_id', { mode: 'bigint' }).unique(),
});

export const rx = mysqlTable('rx', {
  id: int('id').primaryKey().autoincrement(),
  nodeId: int('node_id').notNull(),
  rssi: int('rssi').notNull(),
  port: int('port').notNull(),
  snr: int('snr').notNull(),
  hopStart: int('hop_start').notNull(),
  viaMqtt: boolean('via_mqtt').default(false),
  rxTime: bigint('rx_time', { mode: 'number' }).notNull(),
  packetId: bigint('packet_id', { mode: 'bigint' }),
  receiverLongId: bigint('receiver_long_id', { mode: 'bigint' }),
  positionId: int('position_id'),
  telemetryId: int('telemetry_id'),
  messageId: int('message_id'),
});

export const deviceMetrics = mysqlTable('device_metrics', {
  id: int('id').primaryKey().autoincrement(),
  telemetryId: int('telemetry_id').notNull().unique(),
  batteryLevel: int('battery_level'),
  voltage: int('voltage'),
  channelUtil: float('channel_util'),
  airUtil: float('air_util'),
  uptime: bigint('uptime', { mode: 'number' }),
});

export const environmentMetrics = mysqlTable('environment_metrics', {
  id: int('id').primaryKey().autoincrement(),
  telemetryId: int('telemetry_id').notNull().unique(),
  temperature: float('temperature'),
  humidity: float('humidity'),
  barometricPressure: float('barometric_pressure'),
  gasResistance: float('gas_resistance'),
  voltage: float('voltage'),
  current: float('current'),
});

export const localStats = mysqlTable('local_stats', {
  id: int('id').primaryKey().autoincrement(),
  telemetryId: int('telemetry_id').notNull().unique(),
  uptimeSeconds: bigint('uptime_seconds', { mode: 'number' }),
  channelUtilization: float('channel_utilization'),
  airUtilTx: float('air_util_tx'),
  numPacketsTx: int('num_packets_tx'),
  numPacketsRx: int('num_packets_rx'),
  numPacketsRxBad: int('num_packets_rx_bad'),
  numOnlineNodes: int('num_online_nodes'),
  numTotalNodes: int('num_total_nodes'),
  numRxDupe: int('num_rx_dupe'),
  numTxRelay: int('num_tx_relay'),
  numTxRelayCanceled: int('num_tx_relay_canceled'),
  heapTotalBytes: int('heap_total_bytes'),
  heapFreeBytes: int('heap_free_bytes'),
  numTxDropped: int('num_tx_dropped'),
});

export const routeEvents = mysqlTable('route', {
  id: int('id').primaryKey().autoincrement(),
  type: varchar('type', { length: 20 }).notNull(),
  packetId: bigint('packet_id', { mode: 'bigint' }),
  hopIndex: int('hop_index'),
  fromLongId: bigint('from_long_id', { mode: 'bigint' }).notNull(),
  toLongId: bigint('to_long_id', { mode: 'bigint' }).notNull(),
  snr: float('snr'),
  rxTime: bigint('rx_time', { mode: 'number' }).notNull(),
  reporterNodeId: int('reporter_node_id'),
  errorReason: varchar('error_reason', { length: 32 }),
});

export const mqttRequests = mysqlTable('mqtt_requests', {
  id: int('id').primaryKey().autoincrement(),
  userId: int('user_id').notNull().references(() => users.id),
  nodeId: int('node_id').notNull(),
  reason: text('reason').notNull(),
  city: varchar('city', { length: 255 }).notNull(),
  nearbyNodes: int('nearby_nodes').notNull(),
  approved: boolean('approved'),
  approvedBy: int('approved_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  nodes: many(nodes),
  mqttRequests: many(mqttRequests),
}));

export const nodesRelations = relations(nodes, ({ one, many }) => ({
  user: one(users, { fields: [nodes.userId], references: [users.id] }),
  messages: many(messages),
  positions: many(positions),
  telemetry: many(telemetry),
  rxEntries: many(rx),
}));

export const mqttRequestsRelations = relations(mqttRequests, ({ one }) => ({
  user: one(users, { fields: [mqttRequests.userId], references: [users.id] }),
  approver: one(users, { fields: [mqttRequests.approvedBy], references: [users.id] }),
}));
