import { Capacitor } from '@capacitor/core'

export type Position = { lat: number; lng: number }
type Stop = () => void

/**
 * Watch the device position. In the Android/iOS app this uses the native
 * location service (with the system permission prompt); in a browser it uses
 * navigator.geolocation. Returns a function that stops watching.
 */
export function watchPosition(onPosition: (p: Position) => void): Stop {
  if (Capacitor.isNativePlatform()) {
    let stopped = false
    let id: string | undefined
    void import('@capacitor/geolocation').then(async ({ Geolocation }) => {
      try {
        const perm = await Geolocation.requestPermissions({ permissions: ['location'] })
        if (perm.location === 'denied' || stopped) return
        id = await Geolocation.watchPosition({ enableHighAccuracy: true, maximumAge: 10_000 }, (p) => {
          if (p) onPosition({ lat: p.coords.latitude, lng: p.coords.longitude })
        })
        if (stopped) void Geolocation.clearWatch({ id })
      } catch {
        // Location is optional: the app keeps working without it.
      }
    })
    return () => {
      stopped = true
      if (id) void import('@capacitor/geolocation').then(({ Geolocation }) => Geolocation.clearWatch({ id: id! }))
    }
  }
  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return () => {}
  const id = navigator.geolocation.watchPosition(
    (p) => onPosition({ lat: p.coords.latitude, lng: p.coords.longitude }),
    () => {},
    { enableHighAccuracy: true, maximumAge: 10_000 },
  )
  return () => navigator.geolocation.clearWatch(id)
}
