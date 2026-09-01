import { readFileSync } from 'fs'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

// Polyfill minimal browser globals for GLTFLoader in Node
global.THREE = THREE
global.FileReader = class FileReader {
  readAsArrayBuffer(blob) {
    this.result = blob
    if (this.onload) this.onload({ target: this })
  }
}

const glbBuf = readFileSync('C:/Users/chief/Desktop/2DAWN/frontend/public/dancer.glb')
const arrayBuffer = glbBuf.buffer.slice(glbBuf.byteOffset, glbBuf.byteOffset + glbBuf.byteLength)

const loader = new GLTFLoader()
loader.parse(arrayBuffer, '', (gltf) => {
  console.log('GLTF loaded successfully!')
  const scene = gltf.scene
  
  scene.traverse((obj) => {
    if (obj.isSkinnedMesh) {
      console.log('SkinnedMesh found:', obj.name)
      console.log('Skeleton bones count:', obj.skeleton?.bones?.length)
      const undefinedBones = obj.skeleton?.bones?.filter(b => !b)
      console.log('Undefined bones count:', undefinedBones?.length)
      
      try {
        console.log('Testing computeBoundingSphere()...')
        obj.computeBoundingSphere()
        console.log('computeBoundingSphere passed!')
      } catch (err) {
        console.error('computeBoundingSphere FAILED with:', err)
      }
    }
  })
}, (err) => {
  console.error('Parse error:', err)
})
