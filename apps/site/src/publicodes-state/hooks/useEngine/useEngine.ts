import { SimulatorContext } from '@/publicodes-state/providers/engineProvider/context'
import { useContext } from 'react'

/** The simulator and the model it loaded, undefined on the server. */
export default function useEngine() {
  return useContext(SimulatorContext)
}
