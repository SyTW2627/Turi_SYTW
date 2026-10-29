import mongoose, { Schema, Document } from 'mongoose';

export interface IComment extends Document {
  userId: mongoose.Types.ObjectId;
  publicationId: mongoose.Types.ObjectId;
  text: string;
  postedAt: Date;
}

const CommentSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  publicationId: { type: Schema.Types.ObjectId, ref: 'Publication', required: true },
  text: { type: String, required: true },
  postedAt: { type: Date, default: Date.now }
});

export default mongoose.model<IComment>('Comment', CommentSchema);