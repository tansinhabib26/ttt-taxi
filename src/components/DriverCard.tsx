import type { Driver } from '../domain/types'
import { useI18n } from '../i18n/I18n'

/** The licence details a Finnish taxi passenger should be able to see. */
export function DriverCard({ driver, compact = false }: { driver: Driver; compact?: boolean }) {
  const { t, num } = useI18n()
  return (
    <div className="who">
      <div className="avatar" aria-hidden="true">{driver.name.split(' ').map((s) => s[0]).join('')}</div>
      <div>
        <strong>{driver.name}</strong> <span className="muted">★ {num(driver.rating, 2, 2)}</span>
        <div>{driver.vehicle.model} <span className="plate">{driver.vehicle.plate}</span></div>
        {!compact && (
          <div className="small muted">
            {t('driverLicence')} {driver.licence} · {t('operator')} {driver.operator.name}
          </div>
        )}
      </div>
    </div>
  )
}
