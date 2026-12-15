import { useState, useEffect, useRef } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, X, Zap, Shield, Headphones, RefreshCw, Ticket, Calendar, MapPin, Images } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getEvents, getTopSellingEvents, getRecentEvents } from '../services/events'
import Header from '../components/Header'
import DancingGirl from '../components/DancingGirl'
import SteppedContourBackground from '../components/SteppedContourBackground'
import Footer from '../components/Footer'
import EventCard from '../components/EventCard'
import { formatPrice, isFreeEvent, getEventPath } from '../utils/price'
import { getEventImage } from '../utils/image'

// Optional extra recap photos per hosted event ID (in addition to the event flyer / API gallery)
const PORTFOLIO_GALLERIES = {
  // Example: 22: ['https://...', 'https://...'],
}

function getPortfolioPhotos(event) {
  if (!event) return []
  const photos = []
  const flyer = getEventImage(event)
  if (flyer) photos.push(flyer)
  if (Array.isArray(event.gallery)) {
    for (const url of event.gallery) if (url && !photos.includes(url)) photos.push(url)
  }
  if (Array.isArray(event.photos)) {
    for (const url of event.photos) if (url && !photos.includes(url)) photos.push(url)
  }
  const extra = PORTFOLIO_GALLERIES[Number(event.id)] || []
  for (const url of extra) if (url && !photos.includes(url)) photos.push(url)
  return photos
}

function Home() {
  const [events, setEvents] = useState([])
  const [topSellingEvents, setTopSellingEvents] = useState([])
  const [recentEvents, setRecentEvents] = useState([])
  const [portfolioModalEvent, setPortfolioModalEvent] = useState(null)
  const [slideIndex, setSlideIndex] = useState(0)
  const touchStartXRef = useRef(null)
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
    if (!portfolioModalEvent) return
    const photos = getPortfolioPhotos(portfolioModalEvent)
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setPortfolioModalEvent(null)
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setSlideIndex((i) => (i + 1) % photos.length)
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setSlideIndex((i) => (i - 1 + photos.length) % photos.length)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [portfolioModalEvent])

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
                Discover &amp; Book Tickets.<br />
                <span className="text-[#7c3aed]">
                  Party Till DAWN.
                </span>
              </h1>

              <p className="text-lg sm:text-xl text-gray-900 max-w-xl mx-auto lg:mx-0 mb-8 leading-relaxed font-bold">
                Your direct ticket plug to discover events, sell out venues, and manage entry for any concert, rave, and festival across Nigeria.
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
                <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4 pt-1 snap-x snap-mandatory">
                  {topSellingEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      badgeLabel="🔥 Top Pick"
                      className="w-[270px] sm:w-[300px] md:w-[320px] shrink-0 snap-start"
                    />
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

              {/* Popular events list (Horizontal Scrollable Row) */}
              {loading ? (
                <div className="py-20 text-center font-mono-ra text-xs text-zinc-500">
                  // LOADING EVENTS DATA...
                </div>
              ) : error ? (
                <div className="py-20 text-center font-mono-ra text-xs text-red-400">
                  // {error}
                </div>
              ) : filteredEvents.length === 0 ? (
                <Link
                  to="/organizer/login"
                  className="flex flex-col sm:flex-row bg-[#0e0e11] hover:bg-[#15151b] border border-zinc-800 hover:border-[#7c3aed]/50 rounded-xl overflow-hidden transition-all duration-300 group max-w-xl"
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
                <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4 pt-1 snap-x snap-mandatory">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      className="w-[270px] sm:w-[300px] md:w-[320px] shrink-0 snap-start"
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Portfolio Section — Parties Powered by 2DAWN */}
            <div id="portfolio" className="mt-12 mb-14 scroll-mt-24">
              <div className="pb-5 border-b border-zinc-800/80 mb-7">
                <h2 className="font-ra text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-white tracking-tight leading-none">
                  Parties Powered by 2DAWN
                </h2>
              </div>

              {recentEvents.filter((event) => Number(event.id) !== 13).length > 0 ? (
                <div className="flex gap-6 overflow-x-auto no-scrollbar pb-4 pt-1 snap-x snap-mandatory">
                  {recentEvents
                    .filter((event) => Number(event.id) !== 13)
                    .map((event) => {
                      const photos = getPortfolioPhotos(event)
                      return (
                    <button
                      key={event.id}
                      type="button"
                      onClick={() => {
                        setSlideIndex(0)
                        setPortfolioModalEvent(event)
                      }}
                      className="group w-[270px] sm:w-[300px] md:w-[320px] shrink-0 snap-start text-left bg-[#0d0d10] hover:bg-[#141419] border border-zinc-800/80 hover:border-[#7c3aed]/50 rounded-2xl overflow-hidden transition-all duration-300 flex flex-col cursor-pointer"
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
                        {photos.length > 1 && (
                          <div className="absolute top-3 right-3 bg-black/75 backdrop-blur-sm px-2 py-0.5 rounded font-mono-ra text-[10px] font-bold text-white flex items-center gap-1">
                            <Images className="w-3 h-3 text-purple-300" />
                            <span>{photos.length}</span>
                          </div>
                        )}
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between w-full">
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
                          <span className="text-zinc-300 group-hover:text-white transition-colors">View Gallery →</span>
                        </div>
                      </div>
                    </button>
                      )
                    })}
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

            {/* Minimal Pricing */}
            <div className="max-w-4xl mx-auto">
              <div className="text-center mb-12">
                <p className="text-xs font-mono font-bold uppercase tracking-widest text-[#7c3aed] mb-2">
                  Pricing
                </p>
                <h2 className="text-3xl sm:text-5xl font-extrabold text-gray-900 tracking-tight font-heading">
                  Simple, transparent fees.
                </h2>
                <p className="text-sm sm:text-base text-gray-500 mt-3 max-w-lg mx-auto">
                  No monthly subscriptions or setup costs. You only pay when you sell paid tickets.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                {/* Free Events */}
                <div className="rounded-2xl border border-gray-200 bg-gray-50/50 p-7 sm:p-8 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-gray-500">
                      Free Events
                    </p>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">₦0</span>
                      <span className="text-sm text-gray-500 font-medium">/ ticket</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-3">
                      Host RSVPs and free-entry guestlists at zero cost.
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm text-gray-700 border-t border-gray-200/80 pt-5">
                      <li>• Unlimited free tickets &amp; RSVPs</li>
                      <li>• Instant QR code pass delivery</li>
                      <li>• Fast QR door check-in scanner</li>
                    </ul>
                  </div>
                </div>

                {/* Paid Events */}
                <div className="rounded-2xl border border-gray-900 bg-white p-7 sm:p-8 flex flex-col justify-between shadow-sm">
                  <div>
                    <p className="text-xs font-mono font-bold uppercase tracking-widest text-[#7c3aed]">
                      Paid Events
                    </p>
                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">5%</span>
                      <span className="text-xl font-bold text-gray-400">+</span>
                      <span className="text-4xl sm:text-5xl font-extrabold text-gray-900 tracking-tight">₦100</span>
                      <span className="text-sm text-gray-500 font-medium">/ ticket</span>
                    </div>
                    <p className="text-sm text-gray-600 mt-3">
                      Pass the fee to buyers or deduct it from your payout.
                    </p>
                    <ul className="mt-6 space-y-2.5 text-sm text-gray-700 border-t border-gray-100 pt-5">
                      <li>• Automatic payouts to your Nigerian bank</li>
                      <li>• Multi-tier tickets &amp; VIP tables</li>
                      <li>• Real-time sales &amp; door check-in analytics</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="text-center">
                <Link
                  to="/organizer/login"
                  className="inline-flex items-center gap-2 bg-[#7c3aed] hover:bg-[#6d28d9] text-white px-7 py-3.5 rounded-full text-sm font-semibold transition-colors"
                >
                  Start Selling Tickets →
                </Link>
              </div>
            </div>

          </div>
        </section>
      </main>
      <Footer />

      {/* Hosted Event Slideshow Modal */}
      {portfolioModalEvent && (() => {
        const photos = getPortfolioPhotos(portfolioModalEvent)
        const currentPhoto = photos[slideIndex] || photos[0] || null
        const hasMultiple = photos.length > 1

        return (
          <div
            role="dialog"
            aria-modal="true"
            onClick={() => setPortfolioModalEvent(null)}
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl bg-[#0b0b0f] border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl text-white"
            >
              {/* Top Bar */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80">
                <div className="min-w-0 pr-4">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-purple-400 font-bold">
                    <span>Powered by 2DAWN</span>
                    {portfolioModalEvent.organizer_name && (
                      <>
                        <span className="text-zinc-600">&bull;</span>
                        <span className="text-zinc-300 truncate">{portfolioModalEvent.organizer_name}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-ra text-xl sm:text-2xl font-bold uppercase text-white truncate mt-0.5">
                    {portfolioModalEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPortfolioModalEvent(null)}
                  className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors shrink-0"
                  aria-label="Close gallery"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Slideshow Viewport */}
              <div
                className="relative bg-black aspect-[16/10] w-full flex items-center justify-center overflow-hidden select-none"
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches?.[0]?.clientX ?? null
                }}
                onTouchEnd={(e) => {
                  if (!hasMultiple || touchStartXRef.current === null) return
                  const endX = e.changedTouches?.[0]?.clientX ?? touchStartXRef.current
                  const diff = touchStartXRef.current - endX
                  if (Math.abs(diff) > 40) {
                    setSlideIndex((i) =>
                      diff > 0 ? (i + 1) % photos.length : (i - 1 + photos.length) % photos.length
                    )
                  }
                  touchStartXRef.current = null
                }}
              >
                {currentPhoto ? (
                  <img
                    src={currentPhoto}
                    alt={`${portfolioModalEvent.title} photo ${slideIndex + 1}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-5xl">🎟️</div>
                )}

                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => (i - 1 + photos.length) % photos.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-black border border-white/15 flex items-center justify-center text-white transition-colors"
                      aria-label="Previous photo"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setSlideIndex((i) => (i + 1) % photos.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/70 hover:bg-black border border-white/15 flex items-center justify-center text-white transition-colors"
                      aria-label="Next photo"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}

                {photos.length > 0 && (
                  <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-black/75 border border-white/15 text-[11px] font-mono text-zinc-200">
                    {slideIndex + 1} / {photos.length}
                  </div>
                )}
              </div>

              {/* Thumbnail Strip (when multiple photos) */}
              {hasMultiple && (
                <div className="px-5 pt-3 pb-1 flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {photos.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setSlideIndex(idx)}
                      className={`w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-all ${
                        idx === slideIndex
                          ? 'border-[#7c3aed] opacity-100 scale-105'
                          : 'border-transparent opacity-50 hover:opacity-80'
                      }`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {/* Footer Details & Actions */}
              <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-zinc-800/80 bg-[#08080b]">
                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400 font-mono">
                  {portfolioModalEvent.starts_at && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-purple-400" />
                      {new Date(portfolioModalEvent.starts_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-purple-400" />
                    {portfolioModalEvent.venue || portfolioModalEvent.venue_name || portfolioModalEvent.location || 'Lagos, Nigeria'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <Link
                    to={getEventPath(portfolioModalEvent)}
                    onClick={() => setPortfolioModalEvent(null)}
                    className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-mono font-bold text-zinc-200 transition-colors"
                  >
                    Event Page →
                  </Link>
                  <Link
                    to="/organizer/register"
                    onClick={() => setPortfolioModalEvent(null)}
                    className="px-4 py-2 rounded-xl bg-[#7c3aed] hover:bg-[#6d28d9] text-xs font-mono font-bold text-white transition-colors"
                  >
                    Host With Us
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}

export default Home
