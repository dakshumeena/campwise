const mongoose = require('mongoose');
const Schema=mongoose.Schema
const reviewSchema=new Schema({
    body:String,
    rating: { type: Number, min: 1, max: 5, validate: Number.isInteger },
    enforceUnique: { type: Boolean, select: false },
    author:{
        type:Schema.Types.ObjectId,
        ref:'User'
    },
    campground:{
        type:Schema.Types.ObjectId,
        ref:'Campground'
    }
}, { timestamps: true });
// Existing duplicate reviews must not prevent the index from being built.
reviewSchema.index({ campground: 1, author: 1 }, {
  unique: true, partialFilterExpression: { enforceUnique: true },
});
module.exports=mongoose.model('Review',reviewSchema)