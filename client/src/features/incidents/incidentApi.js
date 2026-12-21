import api from '../../api/http'

export async function listIncidents() {
  const { data } = await api.get('/incidents')
  return data.incidents
}

export async function getIncident(id) {
  const { data } = await api.get(`/incidents/${id}`)
  return data
}

export async function createIncident(values) {
  const { data } = await api.post('/incidents', values)
  return data.incident
}

export async function updateIncident(id, values) {
  const { data } = await api.patch(`/incidents/${id}`, values)
  return data.incident
}

export async function assignIncident(id, assignedTo) {
  const { data } = await api.patch(`/incidents/${id}/assign`, { assignedTo })
  return data.incident
}

export async function listUsers() {
  const { data } = await api.get('/users')
  return data.users
}

export async function listIncidentComments(incidentId, page = 1) {
  const { data } = await api.get(`/incidents/${incidentId}/comments`, { params: { page } })
  return data
}

export async function createIncidentComment(incidentId, body) {
  const { data } = await api.post(`/incidents/${incidentId}/comments`, { body })
  return data.comment
}
