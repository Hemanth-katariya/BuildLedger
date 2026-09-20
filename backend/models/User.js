const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  // Not required for accounts created via Google Sign-In (googleId set instead).
  password: {
    type: String,
    minlength: 6,
    required: function () { return !this.googleId },
  },
  googleId: { type: String, unique: true, sparse: true, select: false },
  isAdmin: { type: Boolean, default: false },
  resetToken: { type: String, select: false },
  resetTokenExpiry: { type: Date, select: false }
}, { timestamps: true })

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next()
  this.password = await bcrypt.hash(this.password, 10)
  next()
})

userSchema.methods.comparePassword = function (candidate) {
  if (!this.password) return Promise.resolve(false) // Google-only account, no password set
  return bcrypt.compare(candidate, this.password)
}

userSchema.methods.toJSON = function () {
  const obj = this.toObject()
  delete obj.password
  delete obj.resetToken                                                
  delete obj.resetTokenExpiry                                           
  return obj
}

module.exports = mongoose.model('User', userSchema)
