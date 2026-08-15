// backend/scripts/make-admin.js
require('dotenv').config()
const mongoose = require('mongoose')
const User = require('../models/User')

const targetEmail = process.argv[2] || 'buildledger26@gmail.com'

mongoose.connect(process.env.MONGODB_URI).then(async () => {
  const result = await User.updateOne(
    { email: targetEmail },
    { $set: { isAdmin: true } }
  )
  if (result.modifiedCount === 1) {
    console.log(`✅ Done — ${targetEmail} is now an admin.`)
  } else {
    console.log(`⚠️  No user found with email: ${targetEmail}. Check the address.`)
  }
  process.exit(0)
}).catch(err => {
  console.error('Connection failed:', err.message)
  process.exit(1)
})