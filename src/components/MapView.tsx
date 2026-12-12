import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, Polyline, TileLayer, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { Driver, LatLng, Place } from '../domain/types'

const carIcon = (state: 'free' | 'busy' | 'me' | 'off') =>
  L.divIcon({
    className: `car car-${state}`,
    html: '<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="27" rx="11" ry="3" opacity=".25"/><rect class="body" x="4" y="11" width="24" height="13" rx="4"/><rect class="roof" x="10" y="6" width="12" height="7" rx="2"/><circle cx="10" cy="24" r="3"/><circle cx="22" cy="24" r="3"/></svg>',
    iconSize: [32, 32],
    iconAnchor: [16, 20],
  })

const ROUTE_STYLE = {
  trip: { color: '#111110', weight: 6, opacity: 0.9 },
  preview: { color: '#111110', weight: 5, dashArray: '2 10', lineCap: 'round' as const },
  approach: { color: '#0047ab', weight: 5, dashArray: '8 8' },
}

const pin = (kind: 'pickup' | 'dropoff') =>
  L.divIcon({ className: `pin pin-${kind}`, html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] })

function Fit({ points }: { points: LatLng[] }) {
  const map = useMap()
  const key = points.map((p) => p.join(',')).join(';')
  useEffect(() => {
    if (points.length === 0) return
    // No animation: an animated zoom that is still running when the user switches
    // screens makes Leaflet throw after the map is removed.
    if (points.length === 1) map.setView(points[0], 14, { animate: false })
    else map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15, animate: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map])
  return null
}

export type MapViewProps = {
  drivers?: Driver[]
  meId?: string
  routes?: { path: LatLng[]; kind: 'trip' | 'approach' | 'preview' }[]
  pickup?: Place
  dropoff?: Place
  fitTo?: LatLng[]
  label: string
}

export function MapView({ drivers = [], meId, routes = [], pickup, dropoff, fitTo, label }: MapViewProps) {
  return (
    <div className="map" role="region" aria-label={label}>
      <MapContainer center={[60.1699, 24.9384]} zoom={12} scrollWheelZoom={false} zoomAnimation={false} markerZoomAnimation={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {routes.map((r, i) => (
          <Polyline key={i} positions={r.path} pathOptions={ROUTE_STYLE[r.kind]} />
        ))}
        {pickup && <Marker position={pickup.pos} icon={pin('pickup')}><Tooltip>{pickup.name}</Tooltip></Marker>}
        {dropoff && <Marker position={dropoff.pos} icon={pin('dropoff')}><Tooltip>{dropoff.name}</Tooltip></Marker>}
        {drivers.map((d) => (
          <Marker
            key={d.id}
            position={d.pos}
            icon={carIcon(d.id === meId ? 'me' : d.status === 'busy' ? 'busy' : d.status === 'offline' ? 'off' : 'free')}
          >
            <Tooltip>{d.name} · {d.vehicle.plate}</Tooltip>
          </Marker>
        ))}
        {fitTo && <Fit points={fitTo} />}
      </MapContainer>
    </div>
  )
}
