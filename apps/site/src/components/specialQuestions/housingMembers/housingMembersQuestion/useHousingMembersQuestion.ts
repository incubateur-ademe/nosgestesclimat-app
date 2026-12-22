'use client'

import useQuestion from '@/hooks/simulation/useQuestion'
import { useAnswerEditor } from '@/providers/form/FormFlowProvider'
import { useSimulator } from '@/providers/simulator/SimulatorProvider'
import type { DottedName } from '@incubateur-ademe/nosgestesclimat'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSpecialQuestionStorage } from '../../shared/useSpecialQuestionStorage'
import type {
  PartTimeHousingMemberData,
  PartTimeHousingMemberFrequency,
} from '../partTimeHousingMember/types'
import {
  calculateHousingMembers,
  canAddPartTimeMember as canAddPartTimeMemberModel,
  formatHousingMembersPersonalShare,
  formatHousingMembersTotal,
  getDisabledPartTimeFrequencies,
  getInitialHousingMembersState,
  getMaxOtherFullTimeMembers,
  isHousingMembersStateWithinCapacity,
  MAX_OTHER_FULL_TIME_MEMBERS,
  type HousingMembersState,
} from './housingMembersModel'
import { HousingMembersStorageSchema } from './housingMembersStorage'

export interface HousingMembersSummaryData {
  status: 'valid' | 'incomplete' | 'inherited'
  totalLabel?: string
  personalShareLabel?: string
}

export function useHousingMembersQuestion(question: DottedName) {
  const simulator = useSimulator()
  const answerEditor = useAnswerEditor()
  const questionProjection = useQuestion(question)
  const publicodesAnswer =
    questionProjection.answer?.kind === 'number'
      ? questionProjection.answer.value
      : undefined

  const {
    value: state,
    updateValue,
    clear,
    hasStoredValue,
  } = useSpecialQuestionStorage<HousingMembersState>({
    question,
    schema: HousingMembersStorageSchema,
    getFallback: () => getInitialHousingMembersState(publicodesAnswer),
  })
  const [isPanelOpen, setIsPanelOpen] = useState(
    () => state.partTimeMembers.length > 0
  )
  const hasInitialized = useRef(false)

  const clearScalar = useCallback(() => {
    answerEditor.writeAnswer(
      question,
      { kind: 'number', value: undefined },
      { fold: false }
    )
    simulator.unfoldQuestions([question])
  }, [answerEditor, question, simulator])

  const syncState = useCallback(
    (nextState: HousingMembersState) => {
      const nextCalculation = calculateHousingMembers(nextState)
      if (!nextCalculation.isComplete) {
        clearScalar()
        return
      }
      answerEditor.edit(question, {
        kind: 'number',
        value: nextCalculation.total,
      })
    },
    [answerEditor, clearScalar, question]
  )

  const applyState = useCallback(
    (nextDetails: HousingMembersState) => {
      const nextState: HousingMembersState = {
        ...nextDetails,
        inheritedTotal: undefined,
      }
      if (!isHousingMembersStateWithinCapacity(nextState)) return

      updateValue(nextState)
      syncState(nextState)
    },
    [syncState, updateValue]
  )

  const changeOtherMembers = useCallback(
    (otherFullTimeMembers: number) => {
      if (
        !Number.isInteger(otherFullTimeMembers) ||
        otherFullTimeMembers < 0 ||
        otherFullTimeMembers > MAX_OTHER_FULL_TIME_MEMBERS
      ) {
        return
      }
      applyState({ ...state, otherFullTimeMembers })
    },
    [applyState, state]
  )

  const changePartTimeMembers = useCallback(
    (partTimeMembers: PartTimeHousingMemberData[]) => {
      applyState({ ...state, partTimeMembers })
    },
    [applyState, state]
  )

  const togglePanel = useCallback(() => {
    setIsPanelOpen((isOpen) => !isOpen)
  }, [])

  const clearQuestion = useCallback(() => {
    clear()
    clearScalar()
  }, [clear, clearScalar])

  useEffect(() => {
    if (hasInitialized.current) return
    hasInitialized.current = true

    if (state.inheritedTotal !== undefined) return

    const calculation = calculateHousingMembers(state)
    if (!calculation.isComplete) {
      clearScalar()
      return
    }
    if (hasStoredValue && calculation.total !== publicodesAnswer) {
      answerEditor.edit(question, {
        kind: 'number',
        value: calculation.total,
      })
    }
    // Mount-only reconciliation of restored state with Publicodes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const calculation = calculateHousingMembers(state)
  const summary: HousingMembersSummaryData =
    state.inheritedTotal !== undefined
      ? {
          status: 'inherited',
          totalLabel: formatHousingMembersTotal(state.inheritedTotal),
          personalShareLabel: formatHousingMembersPersonalShare(
            state.inheritedTotal
          ),
        }
      : calculation.isComplete
        ? {
            status: 'valid',
            totalLabel: formatHousingMembersTotal(calculation.total),
            personalShareLabel: formatHousingMembersPersonalShare(
              calculation.total
            ),
          }
        : { status: 'incomplete' }

  return {
    state,
    summary,
    isPanelOpen,
    togglePanel,
    otherMembersMax: getMaxOtherFullTimeMembers(state),
    canAddPartTimeMember: canAddPartTimeMemberModel(state),
    getDisabledFrequencies: (
      member: PartTimeHousingMemberData
    ): PartTimeHousingMemberFrequency[] =>
      getDisabledPartTimeFrequencies(state, member.id),
    changeOtherMembers,
    changePartTimeMembers,
    clearQuestion,
  }
}
