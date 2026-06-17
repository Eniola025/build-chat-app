const jwt = require('jsonwebtoken')
const User = require('../models/User')

const generateToken = (user) =>
  jwt.sign({ id: user._id, username: user.username }, process.env.JWT_SECRET, { expiresIn: '7d' })

const register = async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'username and password are required' })
    }
    const existing = await User.findOne({ username })
    if (existing) {
      return res.status(409).json({ success: false, error: 'Username already taken' })
    }
    const user = await User.create({ username, password })
    const token = generateToken(user)
    res.status(201).json({ success: true, token, user: { id: user._id, username: user.username } })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
}

const login = async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ success: false, error: 'username and password are required' })
    }
    const user = await User.findOne({ username }).select('+password')
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, error: 'Invalid credentials' })
    }
    const token = generateToken(user)
    res.status(200).json({ success: true, token, user: { id: user._id, username: user.username } })
  } catch (error) {
    res.status(500).json({ success: false, error: error.message })
  }
}

module.exports = { register, login }
