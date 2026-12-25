import { Kafka, type Consumer, type Producer } from "kafkajs";

const SERVICE = process.env.SERVICE_NAME ?? "service";
const kafka = new Kafka({
  clientId: SERVICE,
  brokers: (process.env.KAFKA_BROKERS ?? "localhost:9092").split(","),
  retry: { retries: 10 },
});

export type EventMessage = { eventId: string; eventType: string; payload: any };

let producer: Producer | undefined;
const consumers: Consumer[] = [];

export const connectProducer = async (topics: string[]) => {
  const admin = kafka.admin();
  await admin.connect();
  // Returns false if the topics already exist, so every service can call it safely.
  await admin.createTopics({
    topics: topics.flatMap((t) => [
      { topic: t, numPartitions: 3 },
      { topic: `${t}.dlq`, numPartitions: 1 },
    ]),
  });
  await admin.disconnect();
  producer = kafka.producer();
  await producer.connect();
};

// The key is the order ID: all events of one order land in one partition, so they stay ordered.
export const publish = async (topic: string, key: string, event: EventMessage) => {
  await producer!.send({ topic, messages: [{ key, value: JSON.stringify(event) }] });
};

export const consume = async (topics: string[], handler: (e: EventMessage) => Promise<void>) => {
  const consumer = kafka.consumer({ groupId: SERVICE });
  consumers.push(consumer);
  await consumer.connect();
  await consumer.subscribe({ topics, fromBeginning: true });
  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const raw = message.value?.toString() ?? "";
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await handler(JSON.parse(raw));
          return;
        } catch (error) {
          console.error(`[${topic}] attempt ${attempt} failed:`, error);
          await new Promise((r) => setTimeout(r, attempt * 500));
        }
      }
      // Park the poison message so it does not block the partition forever.
      await producer!.send({ topic: `${topic}.dlq`, messages: [{ key: message.key, value: raw }] });
    },
  });
};

export const disconnectKafka = async () => {
  await Promise.all(consumers.map((c) => c.disconnect()));
  await producer?.disconnect();
};
