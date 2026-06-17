const express = require('express')
const router = express.Router()
const { protect } = require('../middleware/protect')
const { listRooms, createRoom, getRoomHistory } = require('../controllers/roomController')

router.use(protect) // every room route requires a valid JWT

router.get('/', listRooms)
router.post('/', createRoom)
router.get('/:roomId/messages', getRoomHistory)

module.exports = router
