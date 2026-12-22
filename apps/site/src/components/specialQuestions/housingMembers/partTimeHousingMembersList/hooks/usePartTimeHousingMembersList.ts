'use client'

import { useCallback, useEffect, useRef } from 'react'
import type { PartTimeHousingMemberData } from '../../partTimeHousingMember/types'

interface Options {
  members: PartTimeHousingMemberData[]
  onChange: (members: PartTimeHousingMemberData[]) => void
  canAdd?: boolean
}

export function usePartTimeHousingMembersList({
  members,
  onChange,
  canAdd = true,
}: Options) {
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const firstRadioRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const pendingMemberFocusId = useRef<string | null>(null)
  const shouldFocusAddButton = useRef(false)

  useEffect(() => {
    if (shouldFocusAddButton.current) {
      addButtonRef.current?.focus()
      shouldFocusAddButton.current = false
      pendingMemberFocusId.current = null
      return
    }

    const memberId = pendingMemberFocusId.current
    if (!memberId) return

    const input = firstRadioRefs.current[memberId]
    if (input) {
      input.focus()
      pendingMemberFocusId.current = null
    }
  }, [members])

  const addMember = useCallback(() => {
    if (!canAdd) return

    const member = createMember(members)
    pendingMemberFocusId.current = member.id
    shouldFocusAddButton.current = false
    onChange([...members, member])
  }, [canAdd, members, onChange])

  const removeMember = useCallback(
    (memberId: string) => {
      const removedIndex = members.findIndex(({ id }) => id === memberId)
      if (removedIndex === -1) return

      const nextMembers = members.filter(({ id }) => id !== memberId)
      const nextFocusedMember: PartTimeHousingMemberData | undefined =
        nextMembers.length === 0
          ? undefined
          : removedIndex < nextMembers.length
            ? nextMembers[removedIndex]
            : nextMembers[removedIndex - 1]

      pendingMemberFocusId.current = nextFocusedMember
        ? nextFocusedMember.id
        : null
      shouldFocusAddButton.current = !nextFocusedMember
      onChange(nextMembers)
    },
    [members, onChange]
  )

  const changeMember = useCallback(
    (nextMember: PartTimeHousingMemberData) => {
      onChange(
        members.map((member) =>
          member.id === nextMember.id ? nextMember : member
        )
      )
    },
    [members, onChange]
  )

  const getFirstRadioRef = useCallback(
    (memberId: string) => (input: HTMLInputElement | null) => {
      firstRadioRefs.current[memberId] = input
    },
    []
  )

  return {
    addButtonRef,
    getFirstRadioRef,
    canAdd,
    addMember,
    removeMember,
    changeMember,
  }
}

export function createMember(
  members: PartTimeHousingMemberData[]
): PartTimeHousingMemberData {
  const existingIds = new Set(members.map(({ id }) => id))
  let index = 0

  while (existingIds.has(`member-${index}`)) index += 1

  return { id: `member-${index}` }
}
