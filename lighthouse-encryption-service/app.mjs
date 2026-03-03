// app.mjs
import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import lighthouse from "@lighthouse-web3/sdk"
import kavach from "@lighthouse-web3/kavach"
import { Wallet } from "ethers"

dotenv.config()

const upload = multer({ dest: "uploads/" })
const app = express()
app.use(express.json())

const LIGHTHOUSE_API_KEY = process.env.LIGHTHOUSE_API_KEY
const WALLET_PRIVATE_KEY = process.env.WALLET_PRIVATE_KEY
const WALLET_PUBLIC_KEY = process.env.WALLET_PUBLIC_KEY

async function getEncryptionJWT() {
  const signer = new Wallet(WALLET_PRIVATE_KEY)
  const authMessage = await kavach.getAuthMessage(signer.address)
  const signedMessage = await signer.signMessage(authMessage.message)
  const { JWT, error } = await kavach.getJWT(signer.address, signedMessage)
  if (error) throw new Error(`Kavach getJWT error: ${error}`)
  return JWT
}

async function getSignedMessage() {
  const signer = new Wallet(WALLET_PRIVATE_KEY)

  // get auth message from Lighthouse SDK
  const authRes = await lighthouse.getAuthMessage(signer.address)
  const messageRequested = authRes.data.message

  const signedMessage = await signer.signMessage(messageRequested)

  return {
    publicKey: signer.address,
    signedMessage
  }
}

app.post("/upload-encrypted", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "file is required (multipart/form-data, field name 'file')" })
    }

    const jwt = await getEncryptionJWT()

    console.log(jwt)

    // Uses Lighthouse SDK encrypted upload
    const result = await lighthouse.uploadEncrypted(
      req.file.path,          // path on disk
      LIGHTHOUSE_API_KEY,
      WALLET_PUBLIC_KEY,
      jwt
    )

    // result.data[0].Hash is the CID as shown in docs :contentReference[oaicite:3]{index=3}
    return res.json({
      cid: result.data[0].Hash,
      name: result.data[0].Name,
      size: result.data[0].Size
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: "Upload failed", details: err.message })
  }
})

app.get("/view-encrypted/:cid", async (req, res) => {
  try {
    const cid = req.params.cid
    const filename = req.query.filename || "document"

    console.log(`[View] Decrypting CID: ${cid}, filename: ${filename}`)

    const { publicKey, signedMessage } = await getSignedMessage()

    // 1) Get file encryption key for this CID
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

    // 2) Decrypt the file - try CID directly instead of full URL
    console.log(`[View] Decrypting file...`)
    let decrypted
    
    try {
      // Method 1: Try with just the CID
      decrypted = await lighthouse.decryptFile(
        cid,
        keyObject.data.key
      )
    } catch (err) {
      console.log(`[View] Method 1 failed, trying alternative approach...`)
      // Method 2: Try fetching from gateway manually
      const response = await fetch(`https://gateway.lighthouse.storage/ipfs/${cid}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch encrypted file: ${response.status} ${response.statusText}`)
      }
      const encryptedData = await response.arrayBuffer()
      console.log(`[View] Fetched encrypted data, size: ${encryptedData.byteLength} bytes`)
      
      // Use Lighthouse's decrypt method with the fetched data
      const { default: decrypt } = await import('@lighthouse-web3/kavach')
      const decryptionResult = await decrypt(
        new Uint8Array(encryptedData),
        keyObject.data.key
      )
      decrypted = decryptionResult
    }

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

app.get("/download-encrypted/:cid", async (req, res) => {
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

    // 2) Decrypt the file - try CID directly instead of full URL
    console.log(`[Download] Decrypting file...`)
    let decrypted
    
    try {
      // Method 1: Try with just the CID
      decrypted = await lighthouse.decryptFile(
        cid,
        keyObject.data.key
      )
    } catch (err) {
      console.log(`[Download] Method 1 failed, trying alternative approach...`)
      // Method 2: Try fetching from gateway manually
      const response = await fetch(`https://gateway.lighthouse.storage/ipfs/${cid}`)
      if (!response.ok) {
        throw new Error(`Failed to fetch encrypted file: ${response.status} ${response.statusText}`)
      }
      const encryptedData = await response.arrayBuffer()
      console.log(`[Download] Fetched encrypted data, size: ${encryptedData.byteLength} bytes`)
      
      // Use Lighthouse's decrypt method with the fetched data
      const { default: decrypt } = await import('@lighthouse-web3/kavach')
      const decryptionResult = await decrypt(
        new Uint8Array(encryptedData),
        keyObject.data.key
      )
      decrypted = decryptionResult
    }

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


const port = process.env.PORT || 4001
app.listen(port, () => {
  console.log(`Lighthouse encryption service listening on port ${port}`)
})



