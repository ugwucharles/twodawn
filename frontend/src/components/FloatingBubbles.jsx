import React from 'react'

const BUBBLES = [
  { size: 45, left: '5%', duration: '11s', delay: '0s', sway: '18px' },
  { size: 28, left: '12%', duration: '14s', delay: '2.5s', sway: '-22px' },
  { size: 70, left: '18%', duration: '18s', delay: '5s', sway: '30px' },
  { size: 36, left: '26%', duration: '12s', delay: '1s', sway: '-15px' },
  { size: 55, left: '34%', duration: '16s', delay: '7s', sway: '25px' },
  { size: 22, left: '42%', duration: '10s', delay: '3.5s', sway: '-18px' },
  { size: 64, left: '49%', duration: '19s', delay: '0.8s', sway: '28px' },
  { size: 32, left: '57%', duration: '13s', delay: '4.2s', sway: '-20px' },
  { size: 80, left: '65%', duration: '21s', delay: '6.5s', sway: '35px' },
  { size: 25, left: '72%', duration: '11s', delay: '2s', sway: '-16px' },
  { size: 50, left: '79%', duration: '15s', delay: '8s', sway: '22px' },
  { size: 38, left: '86%', duration: '13.5s', delay: '1.5s', sway: '-24px' },
  { size: 60, left: '93%', duration: '17s', delay: '4.8s', sway: '20px' },
  { size: 30, left: '8%', duration: '15s', delay: '9s', sway: '18px' },
  { size: 48, left: '22%', duration: '14s', delay: '11s', sway: '-20px' },
  { size: 65, left: '38%', duration: '20s', delay: '10s', sway: '26px' },
  { size: 28, left: '52%', duration: '12.5s', delay: '8.5s', sway: '-16px' },
  { size: 52, left: '68%', duration: '16.5s', delay: '12s', sway: '24px' },
  { size: 34, left: '82%', duration: '14s', delay: '9.5s', sway: '-18px' },
  { size: 42, left: '96%', duration: '15.5s', delay: '11.5s', sway: '15px' },
]

export default function FloatingBubbles({ className = '' }) {
  return (
    <div className={`bubble-container pointer-events-none select-none ${className}`}>
      {BUBBLES.map((b, i) => (
        <div
          key={i}
          className="bubble"
          style={{
            width: `${b.size}px`,
            height: `${b.size}px`,
            left: b.left,
            animationDuration: b.duration,
            animationDelay: b.delay,
            '--sway-amount': b.sway,
          }}
        />
      ))}
    </div>
  )
}
