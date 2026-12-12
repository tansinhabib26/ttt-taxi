import type { Place } from '../domain/types'

export const PLACES: Place[] = [
  { id: 'kamppi', name: 'Kamppi', pos: [60.1690, 24.9320] },
  { id: 'central', name: 'Helsinki Central Station', pos: [60.1710, 24.9414] },
  { id: 'kauppatori', name: 'Kauppatori', pos: [60.1675, 24.9525] },
  { id: 'kallio', name: 'Kallio', pos: [60.1840, 24.9500] },
  { id: 'toolo', name: 'Töölö', pos: [60.1830, 24.9200] },
  { id: 'pasila', name: 'Pasila', pos: [60.1990, 24.9330] },
  { id: 'kalasatama', name: 'Kalasatama', pos: [60.1870, 24.9780] },
  { id: 'lauttasaari', name: 'Lauttasaari', pos: [60.1580, 24.8790] },
  { id: 'otaniemi', name: 'Otaniemi, Espoo', pos: [60.1850, 24.8270] },
  { id: 'itakeskus', name: 'Itäkeskus', pos: [60.2100, 25.0820] },
  { id: 'tikkurila', name: 'Tikkurila, Vantaa', pos: [60.2920, 25.0440] },
  { id: 'airport', name: 'Helsinki Airport', pos: [60.3172, 24.9633] },
]

export const place = (id: string) => PLACES.find((p) => p.id === id)!
