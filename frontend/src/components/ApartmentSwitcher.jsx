import { useEffect, useRef, useState } from 'react'

import { useAuth } from '../context/AuthContext'
import { ChevronDownIcon, HomeIcon } from './Icons'

export default function ApartmentSwitcher({ variant = 'pill', onSelect }) {
  const { apartments, currentApartment, selectApartment } = useAuth()
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  useEffect(() => {
    if (variant === 'menu') return
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [variant])

  if (!apartments.length || !currentApartment) {
    return null
  }

  const canSwitch = apartments.length > 1

  if (variant === 'menu') {
    return (
      <div className="account-apt-section" role="group" aria-label="Căn hộ thao tác">
        <div className="apt-dropdown-header">
          {canSwitch ? 'Chọn căn hộ thao tác' : 'Căn hộ của bạn'}
        </div>
        {apartments.map((apt) => {
          const isSelected = apt.apartment_id === currentApartment.apartment_id
          const optZoneClass = apt.zone === 'Ngọc Trai' ? 'zone-ngoc-trai' : ''
          return (
            <button
              key={apt.apartment_id}
              type="button"
              role="menuitemradio"
              aria-checked={isSelected}
              disabled={!canSwitch}
              className={`apt-option ${isSelected ? 'selected' : ''}`}
              onClick={() => {
                if (!canSwitch) return
                selectApartment(apt.apartment_id)
                onSelect?.()
              }}
            >
              <div className="apt-option-left">
                <HomeIcon size={14} />
                <div>
                  <div className="tabular-nums">{apt.apartment_code}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Tòa {apt.building}
                    {apt.floor ? ` · Tầng ${apt.floor}` : ' · Thấp tầng'}
                  </div>
                </div>
              </div>
              <span className={`apt-zone-tag ${optZoneClass}`}>{apt.zone}</span>
            </button>
          )
        })}
      </div>
    )
  }

  const zoneClass = currentApartment.zone === 'Ngọc Trai' ? 'zone-ngoc-trai' : ''

  return (
    <div className="apt-switcher" ref={containerRef}>
      <button
        type="button"
        className="apt-pill"
        onClick={() => canSwitch && setOpen((prev) => !prev)}
        disabled={!canSwitch}
        aria-expanded={open}
        aria-haspopup="listbox"
        title={canSwitch ? 'Đổi căn hộ đang thao tác' : 'Căn hộ của bạn'}
      >
        <HomeIcon size={15} />
        <span className="tabular-nums">{currentApartment.apartment_code}</span>
        <span className={`apt-zone-tag ${zoneClass}`}>{currentApartment.zone}</span>
        {canSwitch && <ChevronDownIcon size={14} />}
      </button>

      {open && canSwitch && (
        <div className="apt-dropdown" role="listbox" aria-label="Chọn căn hộ">
          <div className="apt-dropdown-header">Chọn căn hộ thao tác</div>
          {apartments.map((apt) => {
            const isSelected = apt.apartment_id === currentApartment.apartment_id
            const optZoneClass = apt.zone === 'Ngọc Trai' ? 'zone-ngoc-trai' : ''
            return (
              <button
                key={apt.apartment_id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`apt-option ${isSelected ? 'selected' : ''}`}
                onClick={() => {
                  selectApartment(apt.apartment_id)
                  setOpen(false)
                }}
              >
                <div>
                  <div className="tabular-nums">{apt.apartment_code}</div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Tòa {apt.building}
                    {apt.floor ? ` · Tầng ${apt.floor}` : ' · Thấp tầng'}
                  </div>
                </div>
                <span className={`apt-zone-tag ${optZoneClass}`}>{apt.zone}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
