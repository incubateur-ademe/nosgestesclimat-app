'use client'

import { useTrackSimulator } from '@/hooks/tracking/useTrackSimulator'
import Form from './_components/Form'
import { useAutoSaveSimulation } from './_hooks/useAutoSaveSimulation'

export default function Page() {
  useTrackSimulator()
  useAutoSaveSimulation()

  return <Form />
}
