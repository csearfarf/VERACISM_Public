// app.mjs
import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import lighthouse from "@lighthouse-web3/sdk"
import kavach from "@lighthouse-web3/kavach"
import { Wallet } from "ethers"
import fs from "fs"

dotenv.config()

const upload = multer({ dest: "uploads/" })
const app = express()
app.use(express.json())

const LIGHTHOUSE_API_KEY = process.env.LIGHTHOUSE_API_KEY
const WALLET_PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY
const WALLET_PUBLIC_KEY = process.env.WALLET_PUBLIC_KEY
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY

// -- Performance: reuse a single Wallet instance instead of re-creating per request --
const signer = new Wallet(WALLET_PRIVATE_KEY)

// -- Performance: cache Kavach JWT and Lighthouse signed messages --
// JWTs and signed auth messages are valid for a window; re-fetching on every
// request adds 2-3 serial external round-trips (~6-20s on remote servers).
const JWT_TTL_MS = 50 * 60 * 1000  // 50 minutes (Kavach JWTs last ~1hr)
const SIGNED_MSG_TTL_MS = 50 * 60 * 1000

let cachedJWT = { value: null, expiresAt: 0 }
let cachedSignedMsg = { value: null, expiresAt: 0 }

function requireApiKey(req, res, next) {
  if (!INTERNAL_API_KEY) return next()
  const key = req.headers["x-api-key"]
  if (!key || key !== INTERNAL_API_KEY) {
    return res.status(401).json({ error: "Unauthorized: invalid or missing API key" })
  }
  next()
}

async function getEncryptionJWT() {
  const now = Date.now()
  if (cachedJWT.value && now < cachedJWT.expiresAt) {
    return cachedJWT.value
  }

  const authMessage = await kavach.getAuthMessage(signer.address)
  const signedMessage = await signer.signMessage(authMessage.message)
  const { JWT, error } = await kavach.getJWT(signer.address, signedMessage)
  if (error) throw new Error(`Kavach getJWT error: ${error}`)

  cachedJWT = { value: JWT, expiresAt: now + JWT_TTL_MS }
  console.log(`[Cache] Kavach JWT cached, expires in ${JWT_TTL_MS / 60000} min`)
  return JWT
}

async function getSignedMessage() {
  const now = Date.now()
  if (cachedSignedMsg.value && now < cachedSignedMsg.expiresAt) {
    return cachedSignedMsg.value
  }

  const authRes = await lighthouse.getAuthMessage(signer.address)
  const messageRequested = authRes.data.message
  const signedMessage = await signer.signMessage(messageRequested)

  const result = { publicKey: signer.address, signedMessage }
  cachedSignedMsg = { value: result, expiresAt: now + SIGNED_MSG_TTL_MS }
  console.log(`[Cache] Signed message cached, expires in ${SIGNED_MSG_TTL_MS / 60000} min`)
  return result
}

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "lighthouse-encryption-service",
    cacheStatus: {
      jwtCached: cachedJWT.value !== null && Date.now() < cachedJWT.expiresAt,
      signedMsgCached: cachedSignedMsg.value !== null && Date.now() < cachedSignedMsg.expiresAt
    }
  })
})

// Allow operators to force-refresh cached credentials without restarting
app.post("/cache/invalidate", requireApiKey, (req, res) => {
  cachedJWT = { value: null, expiresAt: 0 }
  cachedSignedMsg = { value: null, expiresAt: 0 }
  console.log(`[Cache] Manually invalidated`)
  res.json({ status: "ok", message: "Caches invalidated" })
})

app.post("/upload-encrypted", requireApiKey, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "file is required (multipart/form-data, field name 'file')" })
    }

    const jwt = await getEncryptionJWT()

    // Uses Lighthouse SDK encrypted upload
    const result = await lighthouse.uploadEncrypted(
      req.file.path,          // path on disk
      LIGHTHOUSE_API_KEY,
      WALLET_PUBLIC_KEY,
      jwt
    )

    // result.data[0].Hash is the CID as shown in docs
    return res.json({
      cid: result.data[0].Hash,
      name: result.data[0].Name,
      size: result.data[0].Size
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Upload failed", details: err.message })
  } finally {
    // Clean up temp file
    if (req.file?.path) {
      fs.unlink(req.file.path, (unlinkErr) => {
        if (unlinkErr) console.warn(`[Upload] Failed to delete temp file: ${req.file.path}`, unlinkErr.message)
      })
    }
  }
})

app.get("/view-encrypted/:cid", requireApiKey, async (req, res) => {
  try {
    const cid = req.params.cid
    const filename = req.query.filename || "document"

    console.log(`[View] Decrypting CID: ${cid}, filename: ${filename}`)

    const { publicKey, signedMessage } = await getSignedMessage()

    console.log(`[View] Fetching encryption key...`)
    const keyObject = await lighthouse.fetchEncryptionKey(
      cid,
      publicKey,
      signedMessage
    )

    if (!keyObject || !keyObject.data || !keyObject.data.key) {
      throw new Error('Failed to fetch encryption key')
    }

    console.log(`[View] Encryption key fetched successfully`)

    // 2) Decrypt the file
    console.log(`[View] Decrypting file...`)
    const decrypted = await lighthouse.decryptFile(cid, keyObject.data.key)

    console.log(`[View] File decrypted successfully, size: ${decrypted.length} bytes`)

    // 3) Determine content type from filename
    const ext = filename.split('.').pop().toLowerCase()
    let contentType = 'application/octet-stream'

    if (ext === 'pdf') contentType = 'application/pdf'
    else if (['jpg', 'jpeg'].includes(ext)) contentType = 'image/jpeg'
    else if (ext === 'png') contentType = 'image/png'
    else if (ext === 'gif') contentType = 'image/gif'
    else if (ext === 'webp') contentType = 'image/webp'
    else if (ext === 'svg') contentType = 'image/svg+xml'
    else if (ext === 'txt') contentType = 'text/plain'
    else if (ext === 'json') contentType = 'application/json'
    else if (ext === 'xml') contentType = 'application/xml'
    else if (ext === 'mp4') contentType = 'video/mp4'
    else if (ext === 'webm') contentType = 'video/webm'
    else if (ext === 'mp3') contentType = 'audio/mpeg'
    else if (ext === 'wav') contentType = 'audio/wav'

    console.log(`[View] Content-Type: ${contentType}`)

    // 4) Send decrypted file for inline viewing
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`)
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.send(Buffer.from(decrypted))
  } catch (err) {
    console.error('[View] Error:', err.message, err.stack)
    res.status(500).json({
      error: "View/decrypt failed",
      details: err.message,
      cid: req.params.cid
    })
  }
})

app.get("/download-encrypted/:cid", requireApiKey, async (req, res) => {
  try {
    const cid = req.params.cid
    const filename = req.query.filename || `${cid}.bin`

    console.log(`[Download] Decrypting CID: ${cid}, filename: ${filename}`)

    const { publicKey, signedMessage } = await getSignedMessage()

    // 1) Get file encryption key for this CID
    console.log(`[Download] Fetching encryption key...`)
    const keyObject = await lighthouse.fetchEncryptionKey(
      cid,
      publicKey,
      signedMessage
    )

    if (!keyObject || !keyObject.data || !keyObject.data.key) {
      throw new Error('Failed to fetch encryption key')
    }

    console.log(`[Download] Encryption key fetched successfully`)

    // 2) Decrypt the file
    console.log(`[Download] Decrypting file...`)
    const decrypted = await lighthouse.decryptFile(cid, keyObject.data.key)

    console.log(`[Download] File decrypted successfully, size: ${decrypted.length} bytes`)

    // 3) Send decrypted bytes back to caller as download
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`
    )
    res.setHeader("Content-Type", "application/octet-stream")
    res.setHeader('Access-Control-Allow-Origin', '*')

    res.send(Buffer.from(decrypted))
  } catch (err) {
    console.error('[Download] Error:', err.message, err.stack)
    res.status(500).json({
      error: "Download/decrypt failed",
      details: err.message,
      cid: req.params.cid
    })
  }
})



// Balance checking endpoint
app.get("/balance", requireApiKey, async (req, res) => {
  try {
    const balance = await lighthouse.getBalance(LIGHTHOUSE_API_KEY)
    
    res.json({
      balance: balance.data.dataLimit,
      used: balance.data.dataUsed,
      remaining: balance.data.dataLimit - balance.data.dataUsed
    })
  } catch (err) {
    console.error('[Balance] Error:', err.message)
    res.status(500).json({
      error: "Failed to get balance",
      details: err.message
    })
  }
})

// Wallet info endpoint
app.get("/wallet", requireApiKey, async (req, res) => {
  try {
    const signer = new Wallet(WALLET_PRIVATE_KEY)
    
    res.json({
      address: signer.address,
      publicKey: WALLET_PUBLIC_KEY
    })
  } catch (err) {
    console.error('[Wallet] Error:', err.message)
    res.status(500).json({
      error: "Failed to get wallet info",
      details: err.message
    })
  }
})

// Get uploads endpoint
app.get("/uploads", requireApiKey, async (req, res) => {
  try {
    const { publicKey, signedMessage } = await getSignedMessage()
    
    // Use the API key method instead of signed message for getUploads
    const uploads = await lighthouse.getUploads(LIGHTHOUSE_API_KEY)
    
    // Enhanced response with more details
    const uploadsData = uploads.data.fileList || []
    const enhancedUploads = uploadsData.map(upload => ({
      cid: upload.cid || upload.hash,
      fileName: upload.fileName,
      mimeType: upload.mimeType,
      size: upload.fileSizeInBytes,
      uploadedAt: upload.createdAt,
      publicKey: upload.publicKey,
      encrypted: upload.encrypted !== false // Default to true unless explicitly false
    }))
    
    res.json({
      uploads: enhancedUploads,
      totalUploads: enhancedUploads.length,
      totalSize: enhancedUploads.reduce((sum, upload) => sum + (upload.size || 0), 0),
      walletAddress: publicKey
    })
  } catch (err) {
    console.error('[Uploads] Error:', err.message)
    res.status(500).json({
      error: "Failed to get uploads",
      details: err.message
    })
  }
})



// Deal status endpoint
app.get("/deal-status/:cid", requireApiKey, async (req, res) => {
  try {
    const cid = req.params.cid
    
    console.log(`[Deal Status] Checking deal status for CID: ${cid}`)
    
    const dealStatus = await lighthouse.dealStatus(cid)
    
    res.json({
      cid: cid,
      dealStatus: dealStatus.data.dealStatus,
      fileName: dealStatus.data.fileName,
      fileSizeInBytes: dealStatus.data.fileSizeInBytes,
      dealInfo: dealStatus.data.dealInfo || [],
      pieceCommitment: dealStatus.data.pieceCommitment,
      lastUpdate: dealStatus.data.lastUpdate
    })
  } catch (err) {
    console.error('[Deal Status] Error:', err.message)
    res.status(500).json({
      error: "Failed to get deal status",
      details: err.message,
      cid: req.params.cid
    })
  }
})



const port = process.env.PORT || 4001
const server = app.listen(port, async () => {
  console.log(`Lighthouse encryption service listening on port ${port}`)

  // -- Performance: warm up caches at startup so the first real request is fast --
  try {
    console.log(`[Startup] Warming up Kavach JWT cache...`)
    await getEncryptionJWT()
    console.log(`[Startup] Warming up Lighthouse signed message cache...`)
    await getSignedMessage()
    console.log(`[Startup] Cache warm-up complete — first requests will be fast`)
  } catch (err) {
    console.warn(`[Startup] Cache warm-up failed (will retry on first request):`, err.message)
  }
})

// -- Performance: keep-alive and timeout tuning for deployed environments --
server.keepAliveTimeout = 65_000  // slightly above typical ALB/nginx 60s
server.headersTimeout = 66_000

process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down gracefully...")
  server.close(() => {
    console.log("Server closed")
    process.exit(0)
  })
})
