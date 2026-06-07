// backend/scripts/make-admin.js
require('dotenv').config()
const mongoose = require('mongoose')
const User = require('../models/User')

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const result = await User.updateOne(
    { email: 'hemukat1234@gmail.com' },   // 
    { $set: { isAdmin: true } }
  )
  if (result.modifiedCount === 1) {
    console.log('✅ Done — you are now an admin.')
  } else {
    console.log('⚠️  No user found with that email. Check the address.')
  }
  process.exit(0)
}).catch(err => {
  console.error('Connection failed:', err.message)
  process.exit(1)
})