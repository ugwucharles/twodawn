import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'

function ResponsiveCamera() {
  const { camera, size } = useThree()

  useEffect(() => {
    const isMobile = size.width < 640
    const isTablet = size.width >= 640 && size.width < 1024

    if (isMobile) {
      // Back up camera slightly and widen FOV on mobile so wide hand/leg moves never clip
      camera.fov = 48
      camera.position.set(0, 0.05, 3.25)
    } else if (isTablet) {
      camera.fov = 44
      camera.position.set(0, 0.1, 3.0)
    } else {
      camera.fov = 42
      camera.position.set(0, 0.15, 2.85)
    }
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])

  return null
}

function Model() {
  const group = useRef()
  const { scene, animations } = useGLTF('/dancer.glb')
  const { actions, names } = useAnimations(animations, group)

  // Apply the recolored purple pants texture cleanly to the material
  useEffect(() => {
    if (!scene) return
    const textureLoader = new THREE.TextureLoader()
    textureLoader.load('/dancer_texture_purple.png', (tex) => {
      tex.flipY = false
      tex.colorSpace = THREE.SRGBColorSpace
      scene.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material.map = tex
          obj.material.needsUpdate = true
        }
      })
    })
  }, [scene])

  // Play mixamo dance animation loop
  useEffect(() => {
    const animName = names[0]
    if (animName && actions[animName]) {
      actions[animName].reset().fadeIn(0.3).play()
    }
    return () => {
      if (animName && actions[animName]) actions[animName].fadeOut(0.3)
    }
  }, [actions, names])

  // Smooth subtle auto-rotation
  useFrame((_, delta) => {
    if (group.current) {
      group.current.rotation.y += delta * 0.25
    }
  })

  return (
    <group ref={group} dispose={null} position={[0, -0.88, 0]} scale={1.02}>
      <primitive object={scene} />
    </group>
  )
}

function GroundShadow() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.90, 0]}>
      <planeGeometry args={[2.2, 2.2]} />
      <meshBasicMaterial
        transparent
        opacity={0.3}
        color="#581c87"
        depthWrite={false}
      >
        <canvasTexture
          attach="map"
          image={(() => {
            const canvas = document.createElement('canvas')
            canvas.width = 128
            canvas.height = 128
            const ctx = canvas.getContext('2d')
            const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
            gradient.addColorStop(0, 'rgba(124, 58, 237, 0.7)')
            gradient.addColorStop(0.4, 'rgba(124, 58, 237, 0.35)')
            gradient.addColorStop(1, 'rgba(124, 58, 237, 0)')
            ctx.fillStyle = gradient
            ctx.fillRect(0, 0, 128, 128)
            return canvas
          })()}
        />
      </meshBasicMaterial>
    </mesh>
  )
}

function Lights() {
  return (
    <>
      <directionalLight position={[3, 5, 3]} intensity={2.2} color="#ffffff" />
      <directionalLight position={[-4, 3, -2]} intensity={0.8} color="#c4b5fd" />
      <directionalLight position={[0, 2, -5]} intensity={1.2} color="#7c3aed" />
      <ambientLight intensity={0.6} />
      <hemisphereLight skyColor="#ffffff" groundColor="#e9d5ff" intensity={0.5} />
    </>
  )
}

function LoadingFallback() {
  return (
    <mesh position={[0, 0.5, 0]}>
      <sphereGeometry args={[0.3, 16, 16]} />
      <meshStandardMaterial color="#7c3aed" wireframe />
    </mesh>
  )
}

export default function DancingGirl() {
  return (
    <div className="w-full h-[520px] sm:h-[600px] lg:h-[680px] relative overflow-visible pointer-events-none">
      {/* Subtle purple glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 70% 55% at 50% 65%, rgba(139,92,246,0.13) 0%, transparent 75%)',
          pointerEvents: 'none',
          zIndex: 0,
        }}
      />
      <Canvas
        camera={{ position: [0, 0.1, 3.1], fov: 46 }}
        gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        style={{ background: 'transparent', position: 'relative', zIndex: 1, overflow: 'visible', pointerEvents: 'none' }}
      >
        <ResponsiveCamera />
        <Lights />
        <Suspense fallback={<LoadingFallback />}>
          <Model />
          <GroundShadow />
        </Suspense>
      </Canvas>
    </div>
  )
}

useGLTF.preload('/dancer.glb')
