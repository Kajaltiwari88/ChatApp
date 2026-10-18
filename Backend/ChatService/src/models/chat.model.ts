import mongoose, { Schema, Document } from "mongoose";

interface IChat extends Document {
  users: string[];
  latestMessage: {
    sender: string;
    text: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const chatSchema: Schema<IChat> = new Schema(
  {
    users: [{ type: String, required: true }],
    latestMessage: {
      sender: String,
      text: String,
    },
  },
  { timestamps: true },
);

export const chatModel = mongoose.model<IChat>("chat", chatSchema);
