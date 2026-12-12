const mongoose = require('mongoose');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      unique: true,
      trim: true,
      uppercase: true,
      maxlength: [40, 'Event code cannot exceed 40 characters'],
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      maxlength: [160, 'Event name cannot exceed 160 characters'],
    },
    venue: {
      type: String,
      required: [true, 'Venue is required'],
      trim: true,
      maxlength: [160, 'Venue cannot exceed 160 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      lowercase: true,
      enum: {
        values: CATEGORIES,
        message: `Category must be one of: ${CATEGORIES.join(', ')}`,
      },
    },
    dateTime: {
      type: Date,
      required: [true, 'Event date and time is required'],
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'Seats available is required'],
      min: [0, 'Seats available cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Seats available must be a whole number',
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        if (ret.createdBy && ret.createdBy._id) {
          ret.createdBy = ret.createdBy._id.toString();
        } else if (ret.createdBy) {
          ret.createdBy = ret.createdBy.toString();
        }
        return ret;
      },
    },
  }
);

eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1, dateTime: 1 });
eventSchema.index({ name: 1 });

module.exports = mongoose.model('Event', eventSchema);
module.exports.CATEGORIES = CATEGORIES;
