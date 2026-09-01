import Spline from '@splinetool/react-spline'

export default function SplineRobot() {
  return (
    <div className="relative w-full flex items-center justify-center" style={{ height: '520px' }}>
      {/* Glow behind the robot */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 60% 55% at 50% 60%, rgba(139,92,246,0.13) 0%, transparent 80%)',
        }}
      />
      <Spline
        scene="https://prod.spline.design/VQhggbndzSyq1tuf/scene.splinecode"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}
