import { useState, useEffect, useRef } from 'react'
import { ChevronDown, Zap, Shield, Headphones, RefreshCw, Ticket } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getEvents, getTopSellingEvents, getRecentEvents } from '../services/events'
import Header from '../components/Header'
import DancingGirl from '../components/DancingGirl'
import SteppedContourBackground from '../components/SteppedContourBackground'
import Footer from '../components/Footer'
import { formatPrice, isFreeEvent, getEventPath } from '../utils/price'
import { getEventImage } from '../utils/image'

function Home() {
  const [events, setEvents] = useState([])
  const [topSellingEvents, setTopSellingEvents] = useState([])
  const [recentEvents, setRecentEvents] = useState([])
  const [topSellingState, setTopSellingState] = useState('')
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false)
  const [priceFilter, setPriceFilter] = useState('')
  const [priceDropdownOpen, setPriceDropdownOpen] = useState(false)
  const [dateFilter, setDateFilter] = useState('')
  const [dateDropdownOpen, setDateDropdownOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const dropdownRef = useRef(null)
  const priceDropdownRef = useRef(null)
  const dateDropdownRef = useRef(null)

  const stateOptions = [
    { value: '', label: 'All states' },
    { value: 'lagos', label: 'Lagos' },
    { value: 'abuja', label: 'Abuja (FCT)' },
    { value: 'rivers', label: 'Rivers' },
    { value: 'oyo', label: 'Oyo' },
    { value: 'kano', label: 'Kano' },
    { value: 'akwa-ibom', label: 'Akwa Ibom' },
    { value: 'delta', label: 'Delta' },
    { value: 'anambra', label: 'Anambra' },
    { value: 'edo', label: 'Edo' },
    { value: 'enugu', label: 'Enugu' },
    { value: 'ogun', label: 'Ogun' },
    { value: 'plateau', label: 'Plateau' },
    { value: 'kaduna', label: 'Kaduna' },
    { value: 'kwara', label: 'Kwara' },
    { value: 'imo', label: 'Imo' },
    { value: 'niger', label: 'Niger' },
    { value: 'osun', label: 'Osun' },
    { value: 'bayelsa', label: 'Bayelsa' },
    { value: 'katsina', label: 'Katsina' },
    { value: 'cross-river', label: 'Cross River' },
    { value: 'jigawa', label: 'Jigawa' },
    { value: 'adamawa', label: 'Adamawa' },
    { value: 'bauchi', label: 'Bauchi' },
    { value: 'borno', label: 'Borno' },
    { value: 'ebonyi', label: 'Ebonyi' },
    { value: 'ekiti', label: 'Ekiti' },
    { value: 'gombe', label: 'Gombe' },
    { value: 'kebbi', label: 'Kebbi' },
    { value: 'kogi', label: 'Kogi' },
    { value: 'nasarawa', label: 'Nasarawa' },
    { value: 'ondo', label: 'Ondo' },
    { value: 'sokoto', label: 'Sokoto' },
    { value: 'taraba', label: 'Taraba' },
    { value: 'yobe', label: 'Yobe' },
    { value: 'zamfara', label: 'Zamfara' },
    { value: 'benue', label: 'Benue' },
    { value: 'abia', label: 'Abia' },
    { value: 'sokoto', label: 'Sokoto' }
  ]

  const priceOptions = [
    { value: '', label: 'All prices' },
    { value: 'free', label: 'Free' },
    { value: '0-5000', label: 'Under ₦5,000' },
    { value: '5000-10000', label: '₦5,000 - ₦10,000' },
    { value: '10000-20000', label: '₦10,000 - ₦20,000' },
    { value: '20000-50000', label: '₦20,000 - ₦50,000' },
    { value: '50000+', label: '₦50,000+' }
  ]

  const dateOptions = [
    { value: '', label: 'All dates' },
    { value: 'today', label: 'Today' },
    { value: 'tomorrow', label: 'Tomorrow' },
    { value: 'this-week', label: 'This week' },
    { value: 'this-weekend', label: 'This weekend' },
    { value: 'next-week', label: 'Next week' },
    { value: 'this-month', label: 'This month' }
  ]

  useEffect(() => {
    fetchEvents()
    fetchRecentEvents()
  }, [])

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setStateDropdownOpen(false)
      }
      if (priceDropdownRef.current && !priceDropdownRef.current.contains(event.target)) {
        setPriceDropdownOpen(false)
      }
      if (dateDropdownRef.current && !dateDropdownRef.current.contains(event.target)) {
        setDateDropdownOpen(false)
      }
    }

    if (stateDropdownOpen || priceDropdownOpen || dateDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [stateDropdownOpen, priceDropdownOpen, dateDropdownOpen])

  useEffect(() => {
    fetchTopSelling(topSellingState)
  }, [topSellingState])

  const fetchEvents = async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await getEvents({})
      setEvents(response.events || [])
    } catch (err) {
      console.error('Failed to load events', err)
      setEvents([])
      setError('Failed to load events')
    } finally {
      setLoading(false)
    }
  }

  const fetchTopSelling = async (state = '') => {
    try {
      const filters = state ? { state } : {}
      const topSellingResponse = await getTopSellingEvents(6, filters)
      setTopSellingEvents(topSellingResponse.events || [])
    } catch (err) {
      console.error('Failed to load top selling', err)
    }
  }

  const fetchRecentEvents = async () => {
    try {
      const response = await getRecentEvents(6)
      setRecentEvents(response.events || [])
    } catch (err) {
      console.error('Failed to load recent events', err)
    }
  }

  const filterEvents = (eventsToFilter) => {
    return eventsToFilter.filter(event => {
      // Price filter
      if (priceFilter) {
        // Check ticket types for pricing
        const ticketTypes = event.ticket_types || []
        const hasFreeTicket = ticketTypes.some(t => t.price === 0 || t.price === '0')
        const prices = ticketTypes.map(t => parseFloat(t.price) || 0)

        if (priceFilter === 'free' && !hasFreeTicket) return false
        if (priceFilter === '0-5000' && !prices.some(p => p > 0 && p <= 5000)) return false
        if (priceFilter === '5000-10000' && !prices.some(p => p > 5000 && p <= 10000)) return false
        if (priceFilter === '10000-20000' && !prices.some(p => p > 10000 && p <= 20000)) return false
        if (priceFilter === '20000-50000' && !prices.some(p => p > 20000 && p <= 50000)) return false
        if (priceFilter === '50000+' && !prices.some(p => p > 50000)) return false
      }

      // Date filter
      if (dateFilter && event.starts_at) {
        const eventDate = new Date(event.starts_at)
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        if (dateFilter === 'today') {
          const eventDay = new Date(eventDate)
          eventDay.setHours(0, 0, 0, 0)
          if (eventDay.getTime() !== today.getTime()) return false
        }
        if (dateFilter === 'tomorrow') {
          const tomorrow = new Date(today)
          tomorrow.setDate(tomorrow.getDate() + 1)
          const eventDay = new Date(eventDate)
          eventDay.setHours(0, 0, 0, 0)
          if (eventDay.getTime() !== tomorrow.getTime()) return false
        }
        if (dateFilter === 'this-week') {
          const endOfWeek = new Date(today)
          endOfWeek.setDate(endOfWeek.getDate() + (7 - endOfWeek.getDay()))
          if (eventDate < today || eventDate > endOfWeek) return false
        }
        if (dateFilter === 'this-weekend') {
          const friday = new Date(today)
          friday.setDate(friday.getDate() + (5 - friday.getDay() + 7) % 7)
          const sunday = new Date(friday)
          sunday.setDate(sunday.getDate() + 2)
          if (eventDate < friday || eventDate > sunday) return false
        }
        if (dateFilter === 'next-week') {
          const startOfNextWeek = new Date(today)
          startOfNextWeek.setDate(startOfNextWeek.getDate() + (7 - startOfNextWeek.getDay() + 7) % 7 + 1)
          const endOfNextWeek = new Date(startOfNextWeek)
          endOfNextWeek.setDate(endOfNextWeek.getDate() + 6)
          if (eventDate < startOfNextWeek || eventDate > endOfNextWeek) return false
        }
        if (dateFilter === 'this-month') {
          const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
          if (eventDate < today || eventDate > endOfMonth) return false
        }
      }

      return true
    })
  }

  const filteredEvents = filterEvents(events)

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <main className="flex-1">
        {/* Top Section with Starfield / Floating Particle Dots spanning Header through Recent Events */}
        <div className="relative bg-[#f8f9fc]">
          {/* Bill Point inspired Stepped Contour Line Wireframe */}
          <SteppedContourBackground />

          {/* Soft Dark Vignette Overlay for supreme text contrast and less glare */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/[0.04] via-black/[0.07] to-black/[0.12] pointer-events-none z-[2]" />

          {/* Rising Particle Animation on Soft Background */}
          <div className="stars-white-container absolute inset-0 overflow-hidden pointer-events-none z-0 opacity-40">
            <div id="stars"></div>
            <div id="stars2"></div>
            <div id="stars3"></div>
          </div>

          <Header />

          {/* Hero Section with 3D Dancer */}
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10 pt-6 md:pt-8 pb-6 gap-6">
            {/* Left: headline copy */}
            <div className="flex-1 text-center lg:text-left">
              <h1 className="font-briston text-5xl sm:text-6xl lg:text-[68px] xl:text-[76px] text-gray-900 leading-[1.04] tracking-[-0.02em] mb-6">
                Buy &amp; Resell Tickets.<br />
                <span className="text-[#7c3aed]">
                  Party Till DAWN.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-gray-900 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed font-bold">
                Your direct ticket plug to discover events, sell out venues, or safely resell passes for any concert, rave, and festival across Nigeria.
              </p>

              <div className="flex flex-row gap-2.5 sm:gap-4 justify-center lg:justify-start items-center w-full max-w-sm sm:max-w-md mx-auto lg:mx-0">
                <a
                  href="#events"
                  className="flex-1 sm:flex-initial text-center rounded-full bg-[#7c3aed] text-white px-4 sm:px-8 py-3 sm:py-3.5 text-sm sm:text-base font-semibold hover:bg-[#6d28d9] transition-all shadow-lg shadow-purple-500/25 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
                >
                  Buy Tickets
                </a>
                <a
                  href="/organizer/login"
                  className="flex-1 sm:flex-initial text-center rounded-full border-2 border-gray-300 bg-white/90 backdrop-blur-sm text-gray-900 px-4 sm:px-8 py-3 sm:py-3.5 text-sm sm:text-base font-semibold hover:border-gray-900 hover:text-black transition-all hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
                >
                  Sell Tickets
                </a>
              </div>
            </div>

            {/* Right: 3D Dancing Girl with overflow into black section */}
            <div className="flex-1 w-full max-w-lg -mt-4 sm:-mt-6 lg:-mt-12 -mb-20 sm:-mb-28 lg:-mb-44 relative z-30 pointer-events-none overflow-visible">
              <DancingGirl />
            </div>
          </div>
        </div>

        {/* Top Selling, Popular, and Recent Events (Solid Black Section) */}
        <section id="events" className="relative bg-black text-white py-16">
          <div className="relative z-10 max-w-6xl md:max-w-7xl mx-auto px-4 md:px-6 lg:px-10">

            {/* Top Selling Events — Resident Advisor (RA) Aesthetic */}
            <div className="mb-16">
              {/* RA Style Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-zinc-800/80 mb-6">
                <div>
                  <div className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#a855f7] mb-1.5 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7] animate-pulse" />
                    <span>Top Selling &bull; Verified Tickets</span>
                  </div>
                  <h2 className="font-ra text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-none">
                    Top Selling Events
                  </h2>
                </div>

                {/* State Filter Pill in RA Monospace style */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative" ref={dropdownRef}>
                    <button
                      type="button"
                      onClick={() => setStateDropdownOpen(!stateDropdownOpen)}
                      className="font-mono-ra rounded-full border border-zinc-800 bg-zinc-950/80 hover:border-zinc-700 px-3.5 py-1.5 text-xs text-zinc-300 font-medium transition-colors flex items-center gap-2"
                    >
                      <span>STATE: {stateOptions.find(opt => opt.value === topSellingState)?.label.toUpperCase() || 'ALL'}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                    </button>

                    {stateDropdownOpen && (
                      <div className="absolute right-0 sm:left-0 mt-2 w-52 bg-[#111] rounded-xl shadow-2xl border border-zinc-800 py-1.5 z-50 text-white font-mono-ra text-xs max-h-80 overflow-y-auto">
                        {stateOptions.map((option) => (
                          <button
                            key={option.value || 'all'}
                            onClick={() => {
                              setTopSellingState(option.value)
                              setStateDropdownOpen(false)
                            }}
                            className="block w-full text-left px-3.5 py-2 hover:bg-zinc-800 hover:text-[#a855f7] transition-colors"
                          >
                            {option.label.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {topSellingEvents.length > 0 ? (
                <div className="flex gap-5 overflow-x-auto no-scrollbar pb-2">
                  {topSellingEvents.map((event) => (
                    <Link
                      key={event.id}
                      to={getEventPath(event)}
                      className="group shrink-0 w-[18rem] bg-[#0d0d10] hover:bg-[#141419] border border-zinc-800 hover:border-[#7c3aed]/60 rounded-xl overflow-hidden transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-purple-950/20 flex flex-col"
                    >
                      {/* 1:1 Poster Artwork with Date Badge Overlay */}
                      <div className="aspect-[4/3] w-full relative bg-zinc-950 overflow-hidden shrink-0">
                        {getEventImage(event) ? (
                          <img
                            src={getEventImage(event)}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-950/80 to-zinc-900 flex items-center justify-center text-4xl">
                            🎟️
                          </div>
                        )}
                        {/* Top Selling Badge */}
                        <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-sm border border-white/10 px-2.5 py-1 rounded font-mono-ra text-[10px] font-bold uppercase tracking-wider text-white">
                          🔥 Top Pick
                        </div>
                        {event.capacity !== null && event.capacity <= 0 && (
                          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 backdrop-blur-[2px]">
                            <span className="font-mono-ra text-white font-bold text-[11px] uppercase tracking-widest px-2.5 py-1 bg-red-600 rounded">
                              Sold Out
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Event Meta & Title */}
                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 font-mono-ra text-[11px] text-zinc-400 mb-1.5">
                            <span className="text-[#c084fc] font-bold">
                              {event.starts_at ? new Date(event.starts_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase() : 'TBA'}
                            </span>
                            {event.state && (
                              <span className="text-zinc-500 uppercase text-[10px] tracking-wider truncate">
                                {event.state}
                              </span>
                            )}
                          </div>

                          <h3 className="font-ra text-xl font-bold uppercase text-white tracking-tight group-hover:text-[#c084fc] transition-colors line-clamp-2 leading-[1.08] mb-1.5">
                            {event.title}
                          </h3>

                          <p className="text-xs text-zinc-400 font-medium truncate mb-2">
                            {event.venue_name || event.location || 'Lagos, Nigeria'}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between font-mono-ra">
                          <span className="text-sm font-bold text-white">{formatPrice(event)}</span>
                          <span className="text-xs font-bold text-[#a855f7] group-hover:translate-x-1 transition-transform">
                            {isFreeEvent(event) ? 'Get Ticket for Free →' : 'Buy Ticket →'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  to="/organizer/login"
                  className="flex items-center rounded-2xl border border-zinc-800 bg-[#0e0e11] hover:bg-[#15151b] hover:border-[#7c3aed]/50 transition-all duration-300 overflow-hidden group h-28 max-w-sm"
                >
                  <div className="w-24 h-full bg-purple-950/30 flex items-center justify-center shrink-0 border-r border-zinc-800">
                    <div className="w-10 h-10 rounded-full bg-purple-900/40 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                  </div>
                  <div className="p-4 flex-1">
                    <div className="font-mono-ra text-[10px] font-bold text-[#a855f7] uppercase tracking-wider mb-0.5">
                      HOST AN EVENT
                    </div>
                    <h3 className="font-ra text-base font-bold uppercase text-white group-hover:text-purple-400 transition-colors leading-snug">
                      Create Your Event
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">Start selling tickets today</p>
                  </div>
                </Link>
              )}
            </div>

            {/* Popular Events Section — Resident Advisor (RA) Aesthetic */}
            <div className="mb-16">
              {/* RA Style Header */}
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-zinc-800/80 mb-6">
                <div>
                  <div className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#a855f7] mb-1.5 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#a855f7] animate-ping" />
                    <span>Popular &bull; Happening Across Nigeria</span>
                  </div>
                  <h2 className="font-ra text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-none">
                    Popular Events
                  </h2>
                </div>
                
                {/* Filter Pill Controls */}
                <div className="flex items-center gap-2 flex-wrap">
                  {/* Price Filter */}
                  <div className="relative" ref={priceDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setPriceDropdownOpen(!priceDropdownOpen)}
                      className="font-mono-ra rounded-full border border-zinc-800 bg-zinc-950/80 hover:border-zinc-700 px-3.5 py-1.5 text-xs text-zinc-300 font-medium transition-colors flex items-center gap-2"
                    >
                      <span>PRICE: {priceOptions.find(opt => opt.value === priceFilter)?.label.toUpperCase() || 'ALL'}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                    </button>

                    {priceDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-44 bg-[#111] rounded-xl shadow-2xl border border-zinc-800 py-1.5 z-50 text-white font-mono-ra text-xs">
                        {priceOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              setPriceFilter(option.value)
                              setPriceDropdownOpen(false)
                            }}
                            className="block w-full text-left px-3.5 py-2 hover:bg-zinc-800 hover:text-[#a855f7] transition-colors"
                          >
                            {option.label.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Date Filter */}
                  <div className="relative" ref={dateDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setDateDropdownOpen(!dateDropdownOpen)}
                      className="font-mono-ra rounded-full border border-zinc-800 bg-zinc-950/80 hover:border-zinc-700 px-3.5 py-1.5 text-xs text-zinc-300 font-medium transition-colors flex items-center gap-2"
                    >
                      <span>DATE: {dateOptions.find(opt => opt.value === dateFilter)?.label.toUpperCase() || 'ALL'}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-zinc-500" />
                    </button>

                    {dateDropdownOpen && (
                      <div className="absolute right-0 mt-2 w-44 bg-[#111] rounded-xl shadow-2xl border border-zinc-800 py-1.5 z-50 text-white font-mono-ra text-xs">
                        {dateOptions.map((option) => (
                          <button
                            key={option.value}
                            onClick={() => {
                              setDateFilter(option.value)
                              setDateDropdownOpen(false)
                            }}
                            className="block w-full text-left px-3.5 py-2 hover:bg-zinc-800 hover:text-[#a855f7] transition-colors"
                          >
                            {option.label.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <Link
                    to="/events"
                    className="font-mono-ra text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white px-2 py-1 transition-colors hidden md:flex items-center gap-1"
                  >
                    <span>All</span>
                    <span>→</span>
                  </Link>
                </div>
              </div>

              {/* Popular events list (RA Brutalist Editorial Cards) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {loading ? (
                  <div className="py-20 text-center font-mono-ra text-xs text-zinc-500 col-span-full">
                    // LOADING EVENTS DATA...
                  </div>
                ) : error ? (
                  <div className="py-20 text-center font-mono-ra text-xs text-red-400 col-span-full">
                    // {error}
                  </div>
                ) : filteredEvents.length === 0 ? (
                  <Link
                    to="/organizer/login"
                    className="flex flex-col sm:flex-row bg-[#0e0e11] hover:bg-[#15151b] border border-zinc-800 hover:border-[#7c3aed]/50 rounded-xl overflow-hidden transition-all duration-300 group col-span-full max-w-xl"
                  >
                    <div className="w-full sm:w-44 aspect-square relative bg-purple-950/30 flex items-center justify-center shrink-0 border-b sm:border-b-0 sm:border-r border-zinc-800">
                      <div className="w-12 h-12 rounded-full bg-purple-900/40 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="font-mono-ra text-[11px] font-bold text-[#a855f7] uppercase tracking-wider mb-1">
                          HOST AN EVENT
                        </div>
                        <h3 className="font-ra text-2xl font-bold uppercase text-white group-hover:text-purple-400 transition-colors">
                          Create Your Event
                        </h3>
                        <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
                          Be the first to list an underground rave, festival, or club night and start selling verified tickets.
                        </p>
                      </div>
                      <div className="mt-4 font-mono-ra text-xs font-bold text-white flex items-center gap-1.5">
                        <span>Get Started</span>
                        <span>→</span>
                      </div>
                    </div>
                  </Link>
                ) : (
                  filteredEvents.map((event) => (
                    <Link
                      key={event.id}
                      to={getEventPath(event)}
                      className="group flex flex-col sm:flex-row bg-[#0d0d10] hover:bg-[#141419] border border-zinc-800 hover:border-[#7c3aed]/60 rounded-xl overflow-hidden transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-purple-950/20"
                    >
                      {/* Left: Square Poster Artwork */}
                      <div className="w-full sm:w-48 md:w-44 lg:w-48 aspect-square relative bg-zinc-950 shrink-0 overflow-hidden">
                        {getEventImage(event) ? (
                          <img 
                            src={getEventImage(event)} 
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-purple-950/80 to-zinc-900 flex items-center justify-center text-3xl">
                            🎟️
                          </div>
                        )}
                        
                        {event.capacity !== null && event.capacity <= 0 && (
                          <div className="absolute inset-0 bg-black/80 flex items-center justify-center z-10 backdrop-blur-[2px]">
                            <span className="font-mono-ra text-white font-bold text-[11px] uppercase tracking-widest px-2.5 py-1 bg-red-600 rounded">
                              Sold Out
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Right: RA Editorial Event Details */}
                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                        <div>
                          {/* Date & Location Header */}
                          <div className="flex items-center justify-between gap-2 font-mono-ra text-[11px] text-zinc-400 mb-2">
                            <div className="flex items-center gap-1.5 text-[#c084fc] font-bold">
                              <span>
                                {event.starts_at ? new Date(event.starts_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase() : 'TBA'}
                              </span>
                              {event.starts_at && (
                                <>
                                  <span className="text-zinc-600">&bull;</span>
                                  <span className="text-zinc-400 font-normal">
                                    {new Date(event.starts_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}
                                  </span>
                                </>
                              )}
                            </div>
                            {event.state && (
                              <span className="text-zinc-500 uppercase text-[10px] tracking-wider truncate">
                                {event.state}
                              </span>
                            )}
                          </div>

                          {/* Event Title (Heavy RA Headline Typography) */}
                          <h3 className="font-ra text-xl sm:text-2xl font-bold uppercase text-white tracking-tight group-hover:text-[#c084fc] transition-colors line-clamp-2 leading-[1.08] mb-2">
                            {event.title}
                          </h3>

                          {/* Venue & Organizer */}
                          <div className="text-xs text-zinc-400 font-medium mb-2.5 flex items-center gap-1.5 truncate">
                            <span className="text-zinc-300 font-semibold">{event.venue_name || event.location || 'Lagos, Nigeria'}</span>
                            {event.organizer_name && (
                              <>
                                <span className="text-zinc-600">&bull;</span>
                                <span className="text-zinc-500 truncate">{event.organizer_name}</span>
                              </>
                            )}
                          </div>

                          {/* Description snippet */}
                          {event.description && (
                            <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                              {event.description.replace(/<[^>]*>/g, '')}
                            </p>
                          )}
                        </div>

                        {/* Bottom Status & Price Bar */}
                        <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                          <div className="flex items-center gap-2 font-mono-ra text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            <span className="text-zinc-400">Tickets Available</span>
                          </div>
                          <div className="font-mono-ra text-sm font-bold text-white flex items-center gap-1.5">
                            <span className="text-white font-extrabold">
                              {isFreeEvent(event) ? 'Get Ticket for Free' : formatPrice(event)}
                            </span>
                            <span className="text-[#a855f7] group-hover:translate-x-1 transition-transform">→</span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* Verified Resale / Fan-To-Fan Ticket Exchange — Resident Advisor (RA) Aesthetic */}
            <div className="mb-16 pt-6 border-t border-zinc-900">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-zinc-800/80 mb-6">
                <div>
                  <div className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-emerald-400 mb-1.5 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Fan-to-Fan Resale &bull; 100% Admin Verified</span>
                  </div>
                  <h2 className="font-ra text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-none">
                    Verified Resale Tickets
                  </h2>
                </div>
                <Link
                  to="/organizer/login"
                  className="font-mono-ra text-xs font-bold uppercase tracking-wider text-emerald-400 hover:text-white transition-colors flex items-center gap-1.5 shrink-0 bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/30 px-3.5 py-1.5 rounded-full"
                >
                  <span>+ Resell Your Ticket</span>
                </Link>
              </div>

              {/* Resale Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {events.length > 0 ? (
                  events.slice(0, 2).map((event) => (
                    <Link
                      key={`resale-${event.id}`}
                      to={getEventPath(event)}
                      className="group flex flex-col sm:flex-row bg-[#0c0d10] hover:bg-[#12141a] border border-emerald-900/40 hover:border-emerald-500/50 rounded-xl overflow-hidden transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-emerald-950/20"
                    >
                      {/* Left: Square Poster Artwork with Verified Badge */}
                      <div className="w-full sm:w-48 md:w-44 lg:w-48 aspect-square relative bg-zinc-950 shrink-0 overflow-hidden">
                        {getEventImage(event) ? (
                          <img 
                            src={getEventImage(event)} 
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-br from-emerald-950/80 to-zinc-900 flex items-center justify-center text-3xl">
                            🎟️
                          </div>
                        )}
                        <div className="absolute top-3 left-3 bg-emerald-950/90 border border-emerald-500/40 px-2 py-0.5 rounded font-mono-ra text-[9px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                          <span>✓</span> Verified Pass
                        </div>
                      </div>

                      {/* Right: Resale Details */}
                      <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-center justify-between gap-2 font-mono-ra text-[11px] text-zinc-400 mb-2">
                            <div className="flex items-center gap-1.5 text-emerald-400 font-bold">
                              <span>
                                {event.starts_at ? new Date(event.starts_at).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }).toUpperCase() : 'UPCOMING'}
                              </span>
                            </div>
                            <span className="bg-zinc-900 text-zinc-400 text-[10px] font-mono-ra px-2 py-0.5 rounded border border-zinc-800">
                              Fan Listing
                            </span>
                          </div>

                          <h3 className="font-ra text-xl sm:text-2xl font-bold uppercase text-white tracking-tight group-hover:text-emerald-300 transition-colors line-clamp-2 leading-[1.08] mb-1.5">
                            {event.title}
                          </h3>

                          <p className="text-xs text-zinc-400 font-medium truncate mb-2">
                            {event.venue_name || event.location || 'Lagos, Nigeria'}
                          </p>

                          <div className="bg-zinc-950/60 border border-zinc-800/80 rounded-lg p-2 font-mono-ra text-[11px] text-zinc-400 flex items-center gap-2">
                            <span className="text-emerald-400 font-bold">🛡️ Anti-Fraud:</span>
                            <span className="truncate">Admin verified barcode &amp; authenticity</span>
                          </div>
                        </div>

                        {/* Price & Action */}
                        <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between font-mono-ra">
                          <div>
                            <span className="text-[10px] text-zinc-500 block uppercase">Resale Asking Price</span>
                            <span className="text-sm font-bold text-white">{formatPrice(event)}</span>
                          </div>
                          <span className="text-xs font-bold text-emerald-400 group-hover:translate-x-1 transition-transform">
                            {isFreeEvent(event) ? 'Get Ticket for Free →' : 'Buy Verified Ticket →'}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))
                ) : null}

                {/* Resale Callout Billboard Card */}
                <div className="flex flex-col justify-between bg-gradient-to-br from-zinc-950 via-[#0e1217] to-zinc-950 border border-zinc-800 hover:border-emerald-500/40 rounded-xl p-5 sm:p-6 transition-all">
                  <div>
                    <div className="font-mono-ra text-[11px] font-bold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                      <span>⚡ CAN'T ATTEND AN EVENT?</span>
                    </div>
                    <h3 className="font-ra text-2xl sm:text-3xl font-bold uppercase text-white tracking-tight leading-tight mb-2">
                      Sell Any Ticket From Any Platform
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed mb-4">
                      Got a ticket from another platform or promoter you can't use? Upload your ticket, set your price, and our admins will inspect &amp; approve it for instant listing.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-zinc-900">
                    <Link
                      to="/organizer/login"
                      className="font-mono-ra text-xs font-bold uppercase tracking-wider bg-emerald-500 hover:bg-emerald-400 text-black px-5 py-2.5 rounded-lg transition-colors shadow-md"
                    >
                      List My Ticket For Sale →
                    </Link>
                    <span className="font-mono-ra text-[11px] text-zinc-500">
                      0% Scam Guarantee &bull; Direct Bank Payout
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Portfolio Section — Parties Powered by 2DAWN */}
            <div id="portfolio" className="mt-12 mb-14 scroll-mt-24">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-zinc-800/80 mb-7">
                <div>
                  <div className="font-mono-ra text-[11px] font-bold uppercase tracking-widest text-[#a855f7] mb-1.5">
                    2DAWN Portfolio &bull; Track Record
                  </div>
                  <h2 className="font-ra text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-none">
                    Parties Powered by 2DAWN
                  </h2>
                  <p className="text-sm text-zinc-400 mt-2.5 max-w-2xl">
                    Real raves, house parties, and cultural experiences ticketed, split, and checked in on 2DAWN.
                  </p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <Link
                    to="/events/recent"
                    className="font-mono-ra text-xs font-bold uppercase tracking-wider text-zinc-400 hover:text-white transition-colors flex items-center gap-1.5"
                  >
                    <span>Full Archive</span>
                    <span>→</span>
                  </Link>
                  <Link
                    to="/organizer/register"
                    className="px-4 py-2 rounded-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white font-mono-ra text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Host With Us
                  </Link>
                </div>
              </div>

              {/* Trust / Capability Strip */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-7">
                <div className="rounded-xl border border-zinc-800/90 bg-[#0d0d10] px-4 py-3">
                  <p className="font-mono-ra text-[10px] uppercase tracking-widest text-zinc-500">Live &amp; Past</p>
                  <p className="font-ra text-xl font-bold text-white mt-0.5">{recentEvents.length + events.length}+ Events</p>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-[#0d0d10] px-4 py-3">
                  <p className="font-mono-ra text-[10px] uppercase tracking-widest text-zinc-500">Payouts</p>
                  <p className="font-ra text-xl font-bold text-emerald-400 mt-0.5">Auto-Split</p>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-[#0d0d10] px-4 py-3">
                  <p className="font-mono-ra text-[10px] uppercase tracking-widest text-zinc-500">Door Entry</p>
                  <p className="font-ra text-xl font-bold text-white mt-0.5">Instant QR</p>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-[#0d0d10] px-4 py-3">
                  <p className="font-mono-ra text-[10px] uppercase tracking-widest text-zinc-500">Upfront Cost</p>
                  <p className="font-ra text-xl font-bold text-purple-400 mt-0.5">₦0 Setup</p>
                </div>
              </div>

              {recentEvents.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {recentEvents.map((event) => (
                    <Link
                      key={event.id}
                      to={getEventPath(event)}
                      className="group bg-[#0d0d10] hover:bg-[#141419] border border-zinc-800/80 hover:border-[#7c3aed]/50 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col"
                    >
                      <div className="aspect-[4/3] w-full relative bg-zinc-950 overflow-hidden shrink-0">
                        {getEventImage(event) ? (
                          <img
                            src={getEventImage(event)}
                            alt={event.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full h-full bg-zinc-900 flex items-center justify-center text-4xl">
                            🎟️
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                        <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-sm border border-purple-500/40 px-2.5 py-1 rounded-full font-mono-ra text-[10px] font-bold uppercase tracking-wider text-purple-300">
                          Powered by 2DAWN
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2 font-mono-ra text-[11px] text-zinc-400 mb-1.5">
                            <span>
                              {event.starts_at
                                ? new Date(event.starts_at).toLocaleDateString('en-US', {
                                    month: 'short',
                                    day: 'numeric',
                                    year: 'numeric',
                                  }).toUpperCase()
                                : 'HOSTED'}
                            </span>
                            {event.organizer_name && (
                              <span className="text-purple-400 font-semibold truncate">
                                {event.organizer_name}
                              </span>
                            )}
                          </div>

                          <h3 className="font-ra text-xl font-bold uppercase text-white group-hover:text-purple-300 tracking-tight transition-colors line-clamp-2 leading-[1.08] mb-1.5">
                            {event.title}
                          </h3>

                          <p className="text-xs text-zinc-400 font-medium truncate mb-2">
                            {event.venue || event.venue_name || event.location || 'Lagos, Nigeria'}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between font-mono-ra text-xs text-zinc-400">
                          <span className="text-emerald-400 font-bold">Completed</span>
                          <span className="text-zinc-300 group-hover:text-white transition-colors">View Event →</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <Link
                  to="/organizer/login"
                  className="flex items-center rounded-2xl border border-zinc-800 bg-[#0e0e11] hover:bg-[#15151b] hover:border-[#7c3aed]/50 transition-all duration-300 overflow-hidden group h-28 max-w-sm"
                >
                  <div className="w-24 h-full bg-purple-950/30 flex items-center justify-center shrink-0 border-r border-zinc-800">
                    <div className="w-10 h-10 rounded-full bg-purple-900/40 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                    </div>
                  </div>
                  <div className="p-4 flex-1">
                    <div className="font-mono-ra text-[10px] font-bold text-[#a855f7] uppercase tracking-wider mb-0.5">
                      PAST ARCHIVES
                    </div>
                    <h3 className="font-ra text-base font-bold uppercase text-white group-hover:text-purple-400 transition-colors leading-snug">
                      Host Your Next Event
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">Publish your night and build your history</p>
                  </div>
                </Link>
              )}
            </div>

          </div>
        </section>

      {/* Pricing Section */}
        <section id="pricing" className="py-24 bg-white text-gray-900 border-t border-gray-100">
          <div className="max-w-6xl mx-auto px-4 md:px-6">

            {/* Header */}
            <div className="text-center mb-14">
              <p className="text-sm font-semibold uppercase tracking-widest text-[#7c3aed] mb-3">
                Simple &amp; Transparent Pricing
              </p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight font-heading">
                One flat fee. Zero surprises.
              </h2>
              <p className="text-base sm:text-lg text-gray-600 max-w-xl mx-auto">
                We only make money when you sell tickets. No monthly subscriptions, no setup costs, no hidden fees.
              </p>
            </div>

            {/* Main Pricing Card */}
            <div className="max-w-2xl mx-auto mb-14">
              <div className="bg-white border-2 border-gray-900 rounded-3xl overflow-hidden shadow-xl shadow-gray-100">
                {/* Price Header */}
                <div className="px-8 pt-10 pb-8 text-center bg-gray-50/80 border-b border-gray-200">
                  <div className="flex items-baseline justify-center gap-1.5 mb-2">
                    <span className="text-5xl sm:text-6xl font-bold text-gray-900 tracking-tight">7%</span>
                    <span className="text-2xl sm:text-3xl font-bold text-gray-400 mx-2">+</span>
                    <span className="text-5xl sm:text-6xl font-bold text-gray-900 tracking-tight">₦100</span>
                  </div>
                  <p className="text-gray-500 text-sm font-medium">per paid ticket sold</p>
                </div>

                {/* Breakdown Table */}
                <div className="px-8 py-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-4">Example Earnings</p>
                  <div className="space-y-0">
                    <div className="flex justify-between items-center py-3 border-b border-gray-100 text-xs font-semibold uppercase tracking-wider text-gray-400">
                       <span>Ticket Price</span>
                       <span>You Receive</span>
                    </div>
                    <div className="flex justify-between items-center py-3.5 border-b border-gray-100">
                      <span className="text-gray-800 text-sm font-medium">₦1,000</span>
                      <span className="text-gray-900 text-sm font-bold">₦830</span>
                    </div>
                    <div className="flex justify-between items-center py-3.5 border-b border-gray-100">
                      <span className="text-gray-800 text-sm font-medium">₦5,000</span>
                      <span className="text-gray-900 text-sm font-bold">₦4,550</span>
                    </div>
                    <div className="flex justify-between items-center py-3.5 border-b border-gray-100">
                      <span className="text-gray-800 text-sm font-medium">₦10,000</span>
                      <span className="text-gray-900 text-sm font-bold">₦9,200</span>
                    </div>
                    <div className="flex justify-between items-center py-3.5">
                      <span className="text-gray-800 text-sm font-medium">₦50,000</span>
                      <span className="text-gray-900 text-sm font-bold">₦46,400</span>
                    </div>
                  </div>
                </div>

                {/* Free Events Callout */}
                <div className="mx-6 mb-6 px-5 py-4 bg-purple-50 border border-purple-100 rounded-2xl">
                  <div className="flex items-center gap-3">
                    <Ticket className="w-5 h-5 text-[#7c3aed] shrink-0" />
                    <div>
                      <p className="text-gray-900 text-sm font-bold">Free events are 100% free</p>
                      <p className="text-gray-600 text-xs">Host RSVPs and free entry guestlists without paying a single kobo.</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Features Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-14">
              <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 text-center hover:border-purple-300 transition-colors">
                <Zap className="w-6 h-6 text-[#7c3aed] mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900 text-sm mb-1">Instant Setup</h4>
                <p className="text-xs text-gray-500">Go live in under 2 minutes</p>
              </div>
              <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 text-center hover:border-purple-300 transition-colors">
                <Shield className="w-6 h-6 text-[#7c3aed] mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900 text-sm mb-1">Secure Checkout</h4>
                <p className="text-xs text-gray-500">Fast cards, transfer &amp; USSD</p>
              </div>
              <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 text-center hover:border-purple-300 transition-colors">
                <RefreshCw className="w-6 h-6 text-[#7c3aed] mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900 text-sm mb-1">Direct Payouts</h4>
                <p className="text-xs text-gray-500">Straight to your Nigerian bank</p>
              </div>
              <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 text-center hover:border-purple-300 transition-colors">
                <Headphones className="w-6 h-6 text-[#7c3aed] mx-auto mb-3" />
                <h4 className="font-semibold text-gray-900 text-sm mb-1">Organizer Support</h4>
                <p className="text-xs text-gray-500">Live assistance when you need it</p>
              </div>
            </div>

            {/* CTA */}
            <div className="text-center mb-16">
              <Link
                to="/organizer/login"
                className="inline-flex items-center gap-2 bg-[#7c3aed] text-white px-8 py-3.5 rounded-full text-sm sm:text-base font-semibold hover:bg-[#6d28d9] transition-colors shadow-md hover:shadow-lg shadow-purple-500/20"
              >
                Start Selling Tickets
              </Link>
              <p className="text-gray-500 text-xs mt-3">No setup fees &bull; No monthly subscription &bull; Start in minutes</p>
            </div>

            {/* FAQ */}
            <div className="max-w-3xl mx-auto mb-24">
              <h3 className="text-2xl sm:text-3xl font-extrabold text-gray-900 mb-6 text-center font-heading tracking-tight">Frequently Asked Questions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1.5">Is there a monthly subscription fee?</h4>
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">No. You only pay the per-ticket fee when you sell paid tickets. Zero upfront or recurring costs.</p>
                </div>
                <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1.5">When do I receive my payouts?</h4>
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">Payouts are processed after your event ends and deposited directly into your linked Nigerian bank account.</p>
                </div>
                <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1.5">Can I create free events?</h4>
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">Yes! Free ticket events have zero platform fee. You can manage guestlists and RSVPs for free.</p>
                </div>
                <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5">
                  <h4 className="font-semibold text-gray-900 text-sm mb-1.5">Who covers the fee?</h4>
                  <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">The fee is deducted from the ticket price automatically, ensuring your ticket buyers never see unexpected charges at checkout.</p>
                </div>
              </div>
            </div>

            {/* ========================================================================= */}
            {/* BILLBOARD 1: PROMOTER & CREATOR COMMERCE (TICKETS + PRODUCTS + SERVICES)  */}
            {/* ========================================================================= */}
            <div className="bg-black text-white rounded-3xl p-8 sm:p-12 lg:p-14 border border-zinc-800 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-96 h-96 bg-[#7c3aed]/10 rounded-full blur-3xl pointer-events-none" />

              <div className="relative z-10">
                <div className="font-mono-ra text-xs font-bold uppercase tracking-widest text-[#a855f7] mb-3 flex items-center gap-2">
                  <span>// FULL-STACK COMMERCE &amp; PROMOTER INFRASTRUCTURE</span>
                </div>

                <h2 className="font-ra text-3xl sm:text-4xl lg:text-6xl font-bold uppercase tracking-tight leading-[1.02] mb-6 max-w-4xl text-white">
                  Are you a promoter, creator, or brand looking to sell tickets, books, paintings, or merchandise?
                </h2>

                <p className="text-base sm:text-lg text-zinc-400 max-w-3xl leading-relaxed mb-8 font-normal">
                  We provide end-to-end commerce and event execution across Nigeria. Beyond selling out venues, 2DAWN empowers creators, authors, artists, and organizers to sell tickets, physical books, original paintings, exclusive merch drops, and book verified bouncers, food vendors, and sound engineers.
                </p>

                {/* 5 Feature Pillars */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-10">
                  <div className="bg-[#111] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="font-mono-ra text-lg font-bold text-[#a855f7] mb-2">01 / TICKETS</div>
                      <h4 className="font-ra text-lg font-bold uppercase text-white mb-1.5">Direct Ticket Sales</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">Instant payouts, offline QR door scanners, and tiered VIP table bookings.</p>
                    </div>
                  </div>

                  <div className="bg-[#111] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="font-mono-ra text-lg font-bold text-[#a855f7] mb-2">02 / PRODUCTS</div>
                      <h4 className="font-ra text-lg font-bold uppercase text-white mb-1.5">Books, Art &amp; Merch</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">Sell physical books, original paintings, brand merch, and creator goods.</p>
                    </div>
                  </div>

                  <div className="bg-[#111] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="font-mono-ra text-lg font-bold text-[#a855f7] mb-2">03 / SECURITY</div>
                      <h4 className="font-ra text-lg font-bold uppercase text-white mb-1.5">Verified Bouncers</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">Trained security personnel, crowd control units, and VIP protection details.</p>
                    </div>
                  </div>

                  <div className="bg-[#111] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="font-mono-ra text-lg font-bold text-[#a855f7] mb-2">04 / CATERING</div>
                      <h4 className="font-ra text-lg font-bold uppercase text-white mb-1.5">Food &amp; Bar Vendors</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">Access to vetted cocktail mixologists, pop-up stalls, and nightlife vendors.</p>
                    </div>
                  </div>

                  <div className="bg-[#111] border border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between">
                    <div>
                      <div className="font-mono-ra text-lg font-bold text-[#a855f7] mb-2">05 / LOGISTICS</div>
                      <h4 className="font-ra text-lg font-bold uppercase text-white mb-1.5">Stage &amp; Production</h4>
                      <p className="text-xs text-zinc-400 leading-relaxed">Lighting rigs, festival sound systems, and venue coordination support.</p>
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-4">
                  <Link
                    to="/organizer/login"
                    className="font-mono-ra inline-flex items-center gap-2 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-8 py-4 rounded-full text-sm sm:text-base font-bold uppercase tracking-wider transition-all shadow-lg shadow-purple-900/40"
                  >
                    Partner As A Seller &amp; Promoter →
                  </Link>
                  <a
                    href="mailto:partner@2dawn.co"
                    className="font-mono-ra inline-flex items-center gap-2 border border-zinc-700 hover:border-white text-zinc-300 hover:text-white px-6 py-4 rounded-full text-sm font-bold uppercase tracking-wider transition-colors"
                  >
                    Request Services Desk
                  </a>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ========================================================================= */}
        {/* BILLBOARD 2: FULL-WIDTH RESALE MARKETPLACE SECTION                        */}
        {/* ========================================================================= */}
        <section className="w-full bg-[#08090c] text-white border-t border-b border-zinc-800 py-20 lg:py-28 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
            <div className="font-mono-ra text-xs font-bold uppercase tracking-widest text-emerald-400 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>// VERIFIED FAN-TO-FAN SECONDARY MARKETPLACE</span>
            </div>

            <h2 className="font-ra text-4xl sm:text-5xl lg:text-7xl font-bold uppercase tracking-tight leading-[1.02] mb-6 text-white max-w-5xl">
              Looking to resell your tickets? Sell any event pass safely on 2DAWN.
            </h2>

            <p className="text-base sm:text-lg lg:text-xl text-zinc-400 max-w-4xl leading-relaxed mb-10 font-normal">
              Bought a ticket for an event you can no longer make? Even if you didn't buy it on 2DAWN, you can upload your ticket file, set your asking price, and our administrators will review &amp; verify the barcode before it goes live to protect both you and the buyer.
            </p>

            {/* 4 Step Workflow Full-Width Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
              <div className="bg-[#0f1115] border border-zinc-800 rounded-xl p-6 hover:border-emerald-500/40 transition-colors">
                <div className="font-mono-ra text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">STEP 01</div>
                <h4 className="font-ra text-xl font-bold uppercase text-white mb-2">Upload Your Pass</h4>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">Upload any PDF, screenshot, or ticket barcode from any Nigerian event.</p>
              </div>

              <div className="bg-[#0f1115] border border-zinc-800 rounded-xl p-6 hover:border-emerald-500/40 transition-colors">
                <div className="font-mono-ra text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">STEP 02</div>
                <h4 className="font-ra text-xl font-bold uppercase text-white mb-2">Set Your Price</h4>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">You control the asking price. Fair pricing, zero penalty fees for sellers.</p>
              </div>

              <div className="bg-[#0f1115] border border-zinc-800 rounded-xl p-6 hover:border-emerald-500/40 transition-colors">
                <div className="font-mono-ra text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">STEP 03</div>
                <h4 className="font-ra text-xl font-bold uppercase text-white mb-2">Admin Verification</h4>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">Our team inspects &amp; validates authenticity before the ticket is published.</p>
              </div>

              <div className="bg-[#0f1115] border border-zinc-800 rounded-xl p-6 hover:border-emerald-500/40 transition-colors">
                <div className="font-mono-ra text-xs font-bold text-emerald-400 uppercase tracking-widest mb-2">STEP 04</div>
                <h4 className="font-ra text-xl font-bold uppercase text-white mb-2">Instant Bank Payout</h4>
                <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">Once purchased, funds transfer directly to your Nigerian bank account.</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/organizer/login"
                className="font-mono-ra inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-black px-8 py-4 rounded-full text-sm sm:text-base font-bold uppercase tracking-wider transition-all shadow-lg shadow-emerald-950/40"
              >
                List Your Ticket For Resale →
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default Home
