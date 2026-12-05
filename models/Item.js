import mongoose from "mongoose";

const ItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, default: 0 },
  funded: { type: Number, default: 0 },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  zone: { type: String, enum: ['wishlist', 'saving', 'flash'], required: true },
  tier: { type: String, enum: ['big', 'medium', 'small'], default: null },
  status: {
    type: String,
    enum: ['active', 'done', 'removed'],
    default: 'active',
  },
  priority: { type: Number, enum: [1, 2, 3], default: 2 },
  notes: { type: String, default: "" },
  url: { type: String, default: "" },
  imageUrl: { type: String, default: "" },
  aiSuggested: { type: Boolean, default: false },
  tags: [String],
  boardId: { type: mongoose.Schema.Types.ObjectId, ref: "Board", default: null },
  boardOrder: { type: Number, default: 0 },
  addedAt: { type: Date, default: Date.now },
  completedAt: { type: Date, default: null },
});

export default mongoose.models.Item || mongoose.model("Item", ItemSchema);
