import amqp from "amqplib";

let channel: amqp.Channel;

export const connectRabbitMQ = async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL as string);
    channel = await connection.createChannel();

    console.log("Successfully connected to RabbitMQ ✅");
  } catch (error) {
    console.error("Error connecting to RabbitMQ:", error);
    process.exit(1);
  }
};

export const publishToQueue = async (queueName: string, message: any) => {
  try {
    if (!channel) {
      throw new Error(
        "RabbitMQ channel is not initialized. Call connectRabbitMQ first.",
      );
    }

    await channel.assertQueue(queueName, { durable: true });
    await channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
      persistent: true,
    });

  } catch (error) {
    console.error("Error publishing message to queue:", error);
    throw error;
  }
};
