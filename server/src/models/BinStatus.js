import mongoose from 'mongoose';

const binStatusSchema = new mongoose.Schema(
  {
    buildingId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    lastEmptiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const BinStatus = mongoose.model('BinStatus', binStatusSchema);

export default BinStatus;
