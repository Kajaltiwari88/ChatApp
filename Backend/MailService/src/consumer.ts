import amqp from "amqplib";
import nodemailer from "nodemailer";

let channel: amqp.Channel;

export const startSendOtpConsumer = async () => {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL as string);
    channel = await connection.createChannel();

    const queueName = "sendOtpQueue";
    await channel.assertQueue(queueName, { durable: true });

    console.log("Mail service consumer started, waiting for messages...");

    channel.consume(queueName, async (msg) => {
      try {
        const { to, subject, text } = JSON.parse(msg!.content.toString());

        const transport = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        await transport.sendMail({
          from: process.env.SMTP_USER,
          to,
          subject,
          text,
        });

        console.log(`Email sent to ${to} with subject: ${subject}`);
        channel.ack(msg!);
      } catch (error) {
        console.error("Error processing message:", error);
      }
    });
  } catch (error) {
    console.error("Error connecting to RabbitMQ Consumer:", error);
    process.exit(1);
  }
};
