import type { PartialAirplaneTravel } from '@nosgestesclimat/core/features/airplane-travel/types/airplane-travel.type'
import { act, renderHook } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  BCN,
  CDG,
  createAirplaneTravel as createTravel,
} from '@nosgestesclimat/core/features/airplane-travel/fixtures'
import type { AirplaneTravelMode } from '../../types'
import { useAirplaneTravel } from '../useAirplaneTravel'

function useTravelStateHarness({
  initialTravel,
  initialMode = 'edit',
}: {
  initialTravel: PartialAirplaneTravel
  initialMode?: AirplaneTravelMode
}) {
  const [travel, setTravel] = useState(initialTravel)
  const [mode, setMode] = useState<AirplaneTravelMode>(initialMode)
  const onRemove = vi.fn()

  const state = useAirplaneTravel({
    travel,
    mode,
    onChange: setTravel,
    onModeChange: setMode,
    onRemove,
  })

  return { ...state, travel, mode, onRemove }
}

describe('useAirplaneTravel', () => {
  it('stays in edit mode and hides the trip type until both airports are set', () => {
    const { result } = renderHook(() =>
      useTravelStateHarness({ initialTravel: createTravel() })
    )

    expect(result.current.viewMode).toBe('edit')
    expect(result.current.isDisplayingAllFields).toBe(false)
    expect(result.current.route).toBeNull()
  })

  it('falls back to edit mode when minified is requested for an incomplete travel', () => {
    const { result } = renderHook(() =>
      useTravelStateHarness({
        initialTravel: createTravel({ departure: CDG }),
        initialMode: 'minified',
      })
    )

    expect(result.current.viewMode).toBe('edit')
    expect(result.current.route).toBeNull()
  })

  it('builds the minified view model for a complete travel', () => {
    const { result } = renderHook(() =>
      useTravelStateHarness({
        initialTravel: createTravel({
          departure: CDG,
          destination: BCN,
          count: 2,
        }),
        initialMode: 'minified',
      })
    )

    expect(result.current.viewMode).toBe('minified')
    expect(result.current.isDisplayingAllFields).toBe(true)
    expect(result.current.route).toEqual({
      from: 'Paris Charles de Gaulle',
      to: 'Barcelona El Prat',
    })
  })

  it('switches back to edit mode on edit', () => {
    const { result } = renderHook(() =>
      useTravelStateHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
        initialMode: 'minified',
      })
    )

    act(() => result.current.edit())

    expect(result.current.mode).toBe('edit')
    expect(result.current.viewMode).toBe('edit')
  })

  it('requests the removal with the travel id', () => {
    const { result } = renderHook(() =>
      useTravelStateHarness({
        initialTravel: createTravel({ departure: CDG, destination: BCN }),
        initialMode: 'minified',
      })
    )

    act(() => result.current.remove?.())

    expect(result.current.onRemove).toHaveBeenCalledWith('travel-1')
  })

  it('does not expose a removal handler without onRemove', () => {
    const { result } = renderHook(() =>
      useAirplaneTravel({
        travel: createTravel({ departure: CDG, destination: BCN }),
        mode: 'minified',
        onChange: () => undefined,
        onModeChange: () => undefined,
      })
    )

    expect(result.current.remove).toBeUndefined()
  })
})
