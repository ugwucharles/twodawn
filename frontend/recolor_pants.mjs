import { readFileSync, writeFileSync } from 'fs'
import { Jimp } from 'jimp'

// Target purple color: #7c3aed
const PURPLE_R = 130
const PURPLE_G = 55
const PURPLE_B = 240

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)))

// Yellow detection thresholds (the pants are yellow in this texture)
function isYellow(r, g, b) {
  return (
    r > 140 &&
    g > 120 &&
    b < 120 &&
    r > b + 50 &&
    g > b + 40
  )
}

async function recolorPants() {
  console.log('Loading original texture...')
  const img = await Jimp.read('C:/Users/chief/Desktop/dancer_texture_2.png')
  const { width, height } = img.bitmap
  let count = 0

  console.log(`Processing ${width}x${height} image...`)

  img.scan(0, 0, width, height, function(x, y, idx) {
    const r = this.bitmap.data[idx]
    const g = this.bitmap.data[idx + 1]
    const b = this.bitmap.data[idx + 2]
    const a = this.bitmap.data[idx + 3]

    if (a > 10 && isYellow(r, g, b)) {
      // Calculate normalized luminance (0 to 1) based on typical yellow brightness
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 235
      this.bitmap.data[idx]     = clamp(PURPLE_R * lum)
      this.bitmap.data[idx + 1] = clamp(PURPLE_G * lum)
      this.bitmap.data[idx + 2] = clamp(PURPLE_B * lum)
      count++
    }
  })

  console.log(`Recolored ${count} yellow pixels to purple`)
  
  const outPath = 'C:/Users/chief/Desktop/dancer_texture_purple.png'
  await img.write(outPath)
  console.log('Saved:', outPath)
  return outPath
}

async function repackGLB(newTexturePath) {
  console.log('\nRe-packing into GLB...')
  const glbBuf = readFileSync('C:/Users/chief/Desktop/2DAWN/frontend/public/dancer.glb')
  
  const jsonLength = glbBuf.readUInt32LE(12)
  const jsonStr = glbBuf.slice(20, 20 + jsonLength).toString('utf8')
  const gltf = JSON.parse(jsonStr)

  const chunk1Offset = 20 + jsonLength
  const binLength = glbBuf.readUInt32LE(chunk1Offset)
  const binStart = chunk1Offset + 8
  const binBuf = Buffer.from(glbBuf.slice(binStart, binStart + binLength))

  // Find the image index that corresponds to texture_2 (index 2)
  const img = gltf.images[2]
  const bv = gltf.bufferViews[img.bufferView]

  // Read new texture
  const newTexBuf = readFileSync(newTexturePath)
  console.log(`Old size: ${bv.byteLength}, New size: ${newTexBuf.length}`)

  // Build new binary buffer: copy old, splice new texture in place
  const before = binBuf.slice(0, bv.byteOffset)
  const after = binBuf.slice(bv.byteOffset + bv.byteLength)
  
  // Pad new texture to 4-byte alignment
  const padding = (4 - (newTexBuf.length % 4)) % 4
  const paddedTex = Buffer.concat([newTexBuf, Buffer.alloc(padding)])
  
  const newBin = Buffer.concat([before, paddedTex, after])

  // Update bufferView
  const oldByteLength = bv.byteLength
  bv.byteLength = newTexBuf.length
  
  // Shift all subsequent bufferViews
  const oldPadded = oldByteLength + ((4 - (oldByteLength % 4)) % 4)
  const diffBytes = paddedTex.length - oldPadded
  
  gltf.bufferViews.forEach((v) => {
    if (v.byteOffset > bv.byteOffset) {
      v.byteOffset += diffBytes
    }
  })
  gltf.buffers[0].byteLength = newBin.length

  // Re-serialize JSON (pad to 4 bytes)
  let newJson = JSON.stringify(gltf)
  while (newJson.length % 4 !== 0) newJson += ' '
  const newJsonBuf = Buffer.from(newJson, 'utf8')

  // Assemble new GLB
  const totalLength = 12 + 8 + newJsonBuf.length + 8 + newBin.length
  const outGlb = Buffer.alloc(totalLength)
  
  // Header
  outGlb.writeUInt32LE(0x46546C67, 0) // magic 'glTF'
  outGlb.writeUInt32LE(2, 4)           // version
  outGlb.writeUInt32LE(totalLength, 8) // total length
  
  // JSON chunk
  outGlb.writeUInt32LE(newJsonBuf.length, 12)
  outGlb.writeUInt32LE(0x4E4F534A, 16) // 'JSON'
  newJsonBuf.copy(outGlb, 20)
  
  // BIN chunk
  const binChunkOffset = 20 + newJsonBuf.length
  outGlb.writeUInt32LE(newBin.length, binChunkOffset)
  outGlb.writeUInt32LE(0x004E4942, binChunkOffset + 4) // 'BIN\0'
  newBin.copy(outGlb, binChunkOffset + 8)

  const outPath = 'C:/Users/chief/Desktop/2DAWN/frontend/public/dancer.glb'
  writeFileSync(outPath, outGlb)
  console.log(`✅ New GLB written: ${outPath} (${outGlb.length} bytes)`)
}

recolorPants().then(repackGLB).catch(console.error)
