// @vitest-environment jsdom

import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext } from '../../auth/authContext'
import IncidentDetailPage from './IncidentDetailPage'
import { getIncident, listIncidentComments } from './incidentApi'

vi.mock('./incidentApi', () => ({
  assignIncident: vi.fn(),
  getIncident: vi.fn(),
  listIncidentComments: vi.fn(),
  listUsers: vi.fn(),
  updateIncident: vi.fn(),
}))

const engineer = { id: 'engineer-1', name: 'Engineer One', role: 'Engineer' }
const testCases = [
  ['a null assignee', null, 'Unassigned'],
  ['a missing assignee', undefined, 'Unassigned'],
  ['an unpopulated assignee ID', 'engineer-2', 'engineer-2'],
  ['a populated assignee', { id: 'engineer-2', name: 'Engineer Two' }, 'Engineer Two'],
  ['a populated assignee without a name', { _id: 'engineer-2' }, 'engineer-2'],
]

function renderIncident({ assignedTo, createdBy = { id: engineer.id, name: engineer.name } }) {
  getIncident.mockResolvedValue({
    incident: {
      id: 'incident-1',
      title: 'Payment API unavailable',
      description: 'Requests to the primary payment endpoint are failing.',
      severity: 'P2',
      status: 'Open',
      createdBy,
      assignedTo,
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      resolvedAt: null,
    },
    auditLog: [],
  })
  listIncidentComments.mockResolvedValue({
    comments: [],
    pagination: { page: 1, pages: 1 },
  })

  return render(
    <AuthContext.Provider value={{ user: engineer }}>
      <MemoryRouter initialEntries={['/incidents/incident-1']}>
        <Routes>
          <Route path="/incidents/:incidentId" element={<IncidentDetailPage />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  )
}

describe('IncidentDetailPage reference rendering', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => cleanup())

  it.each(testCases)('renders safely with %s', async (_label, assignedTo, expectedName) => {
    renderIncident({ assignedTo })

    expect(await screen.findByRole('heading', { name: 'Payment API unavailable' })).toBeTruthy()
    expect(screen.getByText(`Created by Engineer One · Assigned to ${expectedName}`)).toBeTruthy()
    expect(await screen.findByText('No comments yet.')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Update incident' })).toBeTruthy()
  })

  it('renders safely when the creator reference is missing', async () => {
    renderIncident({ assignedTo: null, createdBy: null })

    expect(await screen.findByText('Created by Unassigned · Assigned to Unassigned')).toBeTruthy()
  })
})
