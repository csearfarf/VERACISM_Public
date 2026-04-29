// app.mjs
import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import lighthouse from "@lighthouse-web3/sdk"
import kavach from "@lighthouse-web3/kavach"
import { Wallet } from "ethers"
import fs from "fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import https from "node:https"
import http from "node:http"
import { webcrypto } from "node:crypto"

dotenv.config()

// ---------------------------------------------------------------------------
// Structured logger — writes to stdout AND to /logs/app-YYYY-MM-DD.log
// Each line: [ISO-TIMESTAMP] LEVEL [reqId?] message
// ---------------------------------------------------------------------------
const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LOGS_DIR = path.join(__dirname, 'logs')
try {
  fs.mkdirSync(LOGS_DIR, { recursive: true })
} catch (err) {
  console.error(`FATAL: Cannot create logs directory ${LOGS_DIR}: ${err.message}`)
}

let _currentLogDate = ''
let _logStream = null

function getLogStream() {
  const today = new Date().toISOString().slice(0, 10) // YYYY-MM-DD
  if (today !== _currentLogDate || !_logStream) {
    if (_logStream) _logStream.end()
    _currentLogDate = today
    const logPath = path.join(LOGS_DIR, `app-${today}.log`)
    _logStream = fs.createWriteStream(logPath, { flags: 'a' })
    _logStream.on('error', (err) => console.error(`Log stream error: ${err.message}`))
  }
  return _logStream
}

let _reqCounter = 0
function ts() { return new Date().toISOString() }

function emit(level, consoleFn, msg, reqId) {
  const line = `${ts()} ${level} ${reqId ? `[${reqId}] ` : ''}${msg}`
  consoleFn.call(console, line)
  try { getLogStream().write(line + '\n') } catch (_) { /* stream init failed */ }
}

const log = {
  info:  (msg, reqId) => emit('INFO ', console.log,   msg, reqId),
  warn:  (msg, reqId) => emit('WARN ', console.warn,  msg, reqId),
  error: (msg, reqId) => emit('ERROR', console.error, msg, reqId),
}

// Verify logs directory is writable at startup
try {
  const probe = path.join(LOGS_DIR, '.write-test')
  fs.writeFileSync(probe, 'ok')
  fs.unlinkSync(probe)
  console.log(`[Boot] Logs directory confirmed writable: ${LOGS_DIR}`)
} catch (err) {
  console.error(`[Boot] WARNING: Logs directory NOT writable (${LOGS_DIR}): ${err.message}`)
}

const upload = multer({ dest: "uploads/" })
const app = express()
app.use(express.json())

// Attach a short request ID and start-time to every incoming request
app.use((req, _res, next) => {
  req.reqId = `R${(++_reqCounter).toString().padStart(5, '0')}`
  req.startAt = Date.now()
  log.info(`→ ${req.method} ${req.path}`, req.reqId)
  next()
})

const LIGHTHOUSE_API_KEY = process.env.LIGHTHOUSE_API_KEY
const WALLET_PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY
const WALLET_PUBLIC_KEY = process.env.WALLET_PUBLIC_KEY
const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY

// -- Performance: reuse a single Wallet instance instead of re-creating per request --
const signer = new Wallet(WALLET_PRIVATE_KEY)
const walletAddress = signer.address

if (WALLET_PUBLIC_KEY && WALLET_PUBLIC_KEY.toLowerCase() !== walletAddress.toLowerCase()) {
  log.warn(`[Config] WALLET_PUBLIC_KEY (${WALLET_PUBLIC_KEY}) does not match derived wallet address (${walletAddress}). Using derived wallet address for crypto operations.`)
}

// -- Performance: cache Kavach JWT only --
// The JWT is a stable session token valid for ~1 hr — safe to cache.
// The signed message from lighthouse.getAuthMessage() is a single-use
// server-side nonce: reusing it causes Kavach nodes to recover a wrong
// address and throw the "0xabc === 0xdef" error. Always generate fresh.
const JWT_TTL_MS = 50 * 60 * 1000  // 50 minutes

let cachedJWT = { value: null, expiresAt: 0 }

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
  log.info(`[Cache] Kavach JWT refreshed — expires in ${JWT_TTL_MS / 60000} min`)
  return JWT
}

async function getSignedMessage() {
  // Always fetch a fresh auth message — the nonce is single-use on Kavach's
  // servers. Caching the signed message causes a recovered-address mismatch
  // on the second request and breaks fetchEncryptionKey.
  const authRes = await lighthouse.getAuthMessage(walletAddress)
  const messageRequested = authRes.data.message
  const signedMessage = await signer.signMessage(messageRequested)
  return { publicKey: walletAddress, signedMessage }
}

// ---------------------------------------------------------------------------
// Retry helper
// ---------------------------------------------------------------------------
const RETRYABLE_PATTERNS = ['fetch failed', 'econnreset', 'etimedout', 'econnrefused', 'socket hang up', 'network error', 'aborted']
async function withRetry(fn, { maxAttempts = 3, baseDelayMs = 1500, label = 'op' } = {}) {
  let lastErr
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (err) {
      lastErr = err
      const msg = (err.message ?? '').toLowerCase()
      const isRetryable = RETRYABLE_PATTERNS.some(p => msg.includes(p)) ||
                          err.code === 'ECONNRESET' ||
                          err.code === 'ETIMEDOUT'
      if (!isRetryable || attempt === maxAttempts) throw err
      const delay = baseDelayMs * Math.pow(2, attempt - 1)
      log.warn(`[${label}] Attempt ${attempt}/${maxAttempts} failed: ${err.message} — retrying in ${delay}ms`)
      await new Promise(r => setTimeout(r, delay))
    }
  }
  throw lastErr
}

// ---------------------------------------------------------------------------
// IPFS gateway fallbacks (tried in order when the primary SDK path fails)
// ---------------------------------------------------------------------------
const IPFS_GATEWAYS = [
  // Preferred Lighthouse web gateway (fast-path fallback before other gateways)
  cid => ({ url: `https://costly-fish-ege7q.lighthouseweb3.xyz/ipfs/${cid}`,  method: 'GET'  }),
  // Lighthouse's own Kubo RPC endpoint (same as SDK — but now with retry)
  cid => ({ url: `https://gateway.lighthouse.storage/api/v0/cat/${cid}`, method: 'POST' }),
  // Lighthouse HTTP gateway path
  cid => ({ url: `https://gateway.lighthouse.storage/ipfs/${cid}`,        method: 'GET'  }),
  // Public IPFS gateways
  cid => ({ url: `https://ipfs.io/ipfs/${cid}`,                           method: 'GET'  }),
  cid => ({ url: `https://dweb.link/ipfs/${cid}`,                         method: 'GET'  }),
]

// ---------------------------------------------------------------------------
// fetchBytesNative: raw Node.js HTTPS client — avoids undici bodyTimeout that
// fires during large IPFS file downloads and surfaces as "fetch failed".
// ---------------------------------------------------------------------------
function fetchBytesNative(url, method = 'GET', timeoutMs = 180_000, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (redirectsLeft < 0) return reject(new Error('Too many redirects'))
    const lib = url.startsWith('https') ? https : http
    const req = lib.request(url, { method }, (res) => {
      // Follow redirects transparently
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume()
        const target = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).href
        fetchBytesNative(target, 'GET', timeoutMs, redirectsLeft - 1).then(resolve).catch(reject)
        return
      }
      if (res.statusCode >= 400) {
        res.resume()
        return reject(new Error(`HTTP ${res.statusCode} from ${url}`))
      }
      const chunks = []
      res.on('data',  chunk => chunks.push(chunk))
      res.on('end',   ()    => resolve(Buffer.concat(chunks)))
      res.on('error', reject)
    })
    req.setTimeout(timeoutMs, () => req.destroy(new Error(`Timed out after ${timeoutMs}ms: ${url}`)))
    req.on('error', reject)
    req.end()
  })
}

// ---------------------------------------------------------------------------
// Native AES-GCM / PBKDF2 decrypt — mirrors encryptionNode.js in the SDK.
// Used when all SDK/gateway fetch paths fail so we can still decrypt bytes
// we fetched ourselves.
// ---------------------------------------------------------------------------
async function decryptBytesNative(encryptedBuffer, password) {
  const { subtle } = webcrypto
  const enc   = new Uint8Array(encryptedBuffer)
  const salt  = enc.slice(0, 16)
  const iv    = enc.slice(16, 28)
  const cipher = enc.slice(28)
  const pwBytes = new TextEncoder().encode(password)
  const baseKey = await subtle.importKey('raw', pwBytes, 'PBKDF2', false, ['deriveKey'])
  const aesKey  = await subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 250_000, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  )
  const plainBuf = await subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipher)
  return Buffer.from(plainBuf)
}

// ---------------------------------------------------------------------------
// safeDecryptFile: gateway-first strategy, then SDK fallback
// ---------------------------------------------------------------------------
async function safeDecryptFile(cid, key) {
  // --- Path 1: Fetch raw encrypted bytes → native AES-GCM decrypt ---
  // Uses Node.js native https (no undici bodyTimeout risk on large files)
  let lastErr
  for (const gatewayFn of IPFS_GATEWAYS) {
    const { url, method } = gatewayFn(cid)
    log.info(`[Decrypt] Trying gateway: ${url}`)
    try {
      const t0 = Date.now()
      const bytes = await withRetry(
        () => fetchBytesNative(url, method, 180_000),
        { maxAttempts: 2, baseDelayMs: 1500, label: `gateway:${url.slice(8, 35)}` }
      )
      log.info(`[Decrypt] Fetched ${bytes.length} bytes in ${Date.now() - t0}ms — decrypting natively`)
      const td = Date.now()
      const decrypted = await decryptBytesNative(bytes, key)
      log.info(`[Decrypt] Native decrypt succeeded: ${decrypted.byteLength ?? decrypted.length} bytes in ${Date.now() - td}ms`)
      return decrypted
    } catch (err) {
      log.warn(`[Decrypt] Gateway failed: ${url} — ${err.message}`)
      lastErr = err
    }
  }

  // --- Path 2: Lighthouse SDK (already has 2-hr AbortController internally) ---
  try {
    log.info(`[Decrypt] Gateway paths exhausted — trying SDK decrypt as fallback`)
    return await withRetry(
      () => lighthouse.decryptFile(cid, key),
      { maxAttempts: 2, baseDelayMs: 2000, label: `decrypt-sdk:${cid.slice(0, 12)}` }
    )
  } catch (sdkErr) {
    throw new Error(`All decrypt paths exhausted. Gateway error: ${lastErr?.message}; SDK error: ${sdkErr.message}`)
  }
}

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "lighthouse-encryption-service",
    uptime: process.uptime(),
    cacheStatus: {
      jwtCached: cachedJWT.value !== null && Date.now() < cachedJWT.expiresAt,
    }
  })
})

// Allow operators to force-refresh cached credentials without restarting
app.post("/cache/invalidate", requireApiKey, (req, res) => {
  cachedJWT = { value: null, expiresAt: 0 }
  log.info(`[Cache] JWT invalidated`, req.reqId)
  res.json({ status: "ok", message: "JWT cache invalidated" })
})

app.post("/upload-encrypted", requireApiKey, upload.single("file"), async (req, res) => {
  const rid = req.reqId
  try {
    if (!req.file) {
      log.warn(`[Upload] No file in request`, rid)
      return res.status(400).json({ error: "file is required (multipart/form-data, field name 'file')" })
    }

    log.info(`[Upload] Received file: ${req.file.originalname} (${req.file.size ?? '?'} bytes)`, rid)
    const t0 = Date.now()

    const jwt = await getEncryptionJWT()
    log.info(`[Upload] JWT ready — starting encrypted upload`, rid)

    // Uses Lighthouse SDK encrypted upload — wrapped with retry for transient network failures
    const result = await withRetry(
      () => lighthouse.uploadEncrypted(req.file.path, LIGHTHOUSE_API_KEY, walletAddress, jwt),
      { maxAttempts: 3, baseDelayMs: 2000, label: 'upload-encrypted' }
    )

    const cid = result.data[0].Hash
    log.info(`[Upload] Complete — CID: ${cid} size: ${result.data[0].Size} elapsed: ${Date.now() - t0}ms`, rid)

    res.setHeader('X-Request-Id', rid)
    return res.json({
      cid,
      name: result.data[0].Name,
      size: result.data[0].Size
    })
  } catch (err) {
    log.error(`[Upload] Failed after ${Date.now() - req.startAt}ms: ${err.message}`, rid)
    res.status(500).json({ error: "Upload failed", details: err.message })
  } finally {
    // Clean up temp file
    if (req.file?.path) {
      fs.unlink(req.file.path, (unlinkErr) => {
        if (unlinkErr) log.warn(`[Upload] Failed to delete temp file: ${req.file.path} — ${unlinkErr.message}`, rid)
      })
    }
  }
})

app.get("/view-encrypted/:cid", requireApiKey, async (req, res) => {
  const rid = req.reqId
  const cid = req.params.cid
  try {
    const filename = req.query.filename || "document"
    log.info(`[View] CID: ${cid} filename: ${filename}`, rid)

    const t0 = Date.now()
    const { publicKey, signedMessage } = await getSignedMessage()

    log.info(`[View] Fetching encryption key...`, rid)
    const tk = Date.now()
    const keyObject = await withRetry(
      () => lighthouse.fetchEncryptionKey(cid, publicKey, signedMessage),
      { maxAttempts: 2, baseDelayMs: 1000, label: `fetch-key:${cid.slice(0, 12)}` }
    )

    if (!keyObject || !keyObject.data || !keyObject.data.key) {
      throw new Error('Failed to fetch encryption key')
    }
    log.info(`[View] Encryption key fetched in ${Date.now() - tk}ms`, rid)

    log.info(`[View] Decrypting file...`, rid)
    const td = Date.now()
    const decrypted = await safeDecryptFile(cid, keyObject.data.key)
    log.info(`[View] Decrypted ${decrypted.byteLength ?? decrypted.length} bytes in ${Date.now() - td}ms (total: ${Date.now() - t0}ms)`, rid)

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

    log.info(`[View] Sending — Content-Type: ${contentType}`, rid)
    res.setHeader('Content-Type', contentType)
    res.setHeader('Content-Disposition', `inline; filename="${filename}"`)
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('X-Request-Id', rid)
    res.send(Buffer.from(decrypted))
  } catch (err) {
    log.error(`[View] Failed CID: ${cid} after ${Date.now() - req.startAt}ms — ${err.message}\n${err.stack}`, rid)
    res.status(500).json({ error: "View/decrypt failed", details: err.message, cid })
  }
})

app.get("/download-encrypted/:cid", requireApiKey, async (req, res) => {
  const rid = req.reqId
  const cid = req.params.cid
  try {
    const filename = req.query.filename || `${cid}.bin`
    log.info(`[Download] CID: ${cid} filename: ${filename}`, rid)

    const t0 = Date.now()
    const { publicKey, signedMessage } = await getSignedMessage()

    log.info(`[Download] Fetching encryption key...`, rid)
    const tk = Date.now()
    const keyObject = await withRetry(
      () => lighthouse.fetchEncryptionKey(cid, publicKey, signedMessage),
      { maxAttempts: 2, baseDelayMs: 1000, label: `fetch-key:${cid.slice(0, 12)}` }
    )

    if (!keyObject || !keyObject.data || !keyObject.data.key) {
      throw new Error('Failed to fetch encryption key')
    }
    log.info(`[Download] Encryption key fetched in ${Date.now() - tk}ms`, rid)

    log.info(`[Download] Decrypting file...`, rid)
    const td = Date.now()
    const decrypted = await safeDecryptFile(cid, keyObject.data.key)
    log.info(`[Download] Decrypted ${decrypted.byteLength ?? decrypted.length} bytes in ${Date.now() - td}ms (total: ${Date.now() - t0}ms)`, rid)

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.setHeader('Content-Type', 'application/octet-stream')
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('X-Request-Id', rid)
    res.send(Buffer.from(decrypted))
  } catch (err) {
    log.error(`[Download] Failed CID: ${cid} after ${Date.now() - req.startAt}ms — ${err.message}\n${err.stack}`, rid)
    res.status(500).json({ error: "Download/decrypt failed", details: err.message, cid })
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
    log.error(`[Balance] ${err.message}`, req.reqId)
    res.status(500).json({ error: "Failed to get balance", details: err.message })
  }
})

// Wallet info endpoint
app.get("/wallet", requireApiKey, async (req, res) => {
  try {
    res.json({
      address: walletAddress,
      publicKey: walletAddress,
      configuredPublicKey: WALLET_PUBLIC_KEY || null
    })
  } catch (err) {
    log.error(`[Wallet] ${err.message}`, req.reqId)
    res.status(500).json({ error: "Failed to get wallet info", details: err.message })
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
    log.error(`[Uploads] ${err.message}`, req.reqId)
    res.status(500).json({ error: "Failed to get uploads", details: err.message })
  }
})



// Deal status endpoint
app.get("/deal-status/:cid", requireApiKey, async (req, res) => {
  try {
    const cid = req.params.cid
    
    log.info(`[Deal Status] Checking CID: ${cid}`, req.reqId)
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
    log.error(`[Deal Status] ${err.message}`, req.reqId)
    res.status(500).json({ error: "Failed to get deal status", details: err.message, cid: req.params.cid })
  }
})



const port = process.env.PORT || 4001
const server = app.listen(port, async () => {
  log.info(`Lighthouse encryption service listening on port ${port}`)

  // -- Performance: warm up caches at startup so the first real request is fast --
  try {
    log.info(`[Startup] Warming up Kavach JWT cache...`)
    await getEncryptionJWT()
    log.info(`[Startup] Cache warm-up complete — first requests will be fast`)
  } catch (err) {
    log.warn(`[Startup] Cache warm-up failed (will retry on first request): ${err.message}`)
  }
})

// -- Performance: keep-alive and timeout tuning for deployed environments --
server.keepAliveTimeout = 65_000  // slightly above typical ALB/nginx 60s
server.headersTimeout = 66_000

process.on("SIGTERM", () => {
  log.info("SIGTERM received — shutting down gracefully")
  server.close(() => {
    log.info("Server closed")
    if (_logStream) _logStream.end(() => process.exit(0))
    else process.exit(0)
  })
})
