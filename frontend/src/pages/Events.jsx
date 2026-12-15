import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getEvents, getRecentEvents } from '../services/events'
import Header from '../components/Header'
import Footer from '../components/Footer'
import EventCard from '../components/EventCard'

function Events({ recent = false }) {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchEvents()
  }, [recent])

  const fetchEvents = async () => {
    try {
      setLoading(true)
      const data = recent ? await getRecentEvents() : await getEvents()
      setEvents(data.events || [])
      setLoading(false)
    } catch (err) {
      setError('Failed to load events')
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12">Loading events...</div>
        </main>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12 text-red-600">{error}</div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      
      <main className="flex-1 pt-8 sm:pt-10 pb-16">
        <div className="max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10">
          <h1 className="text-3xl font-bold text-gray-900 mb-8">
            {recent ? 'Recent events' : 'Discover events'}
          </h1>
          
          {events.length === 0 ? (
            <div className="text-center py-12 text-gray-600">
              No events available at the moment
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default Events
