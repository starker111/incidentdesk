function createIncidentsController({ incidentsService }) {
  return {
    create: async (request, response) => {
      const incident = await incidentsService.create(request.body, request.user)
      response.status(201).json({ incident })
    },
    list: async (_request, response) => {
      const incidents = await incidentsService.list()
      response.status(200).json({ incidents })
    },
    summary: async (_request, response) => {
      const summary = await incidentsService.getSummary()
      response.status(200).json({ summary })
    },
    getById: async (request, response) => {
      const result = await incidentsService.getById(request.params.id)
      response.status(200).json(result)
    },
    update: async (request, response) => {
      const incident = await incidentsService.update(request.params.id, request.body, request.user)
      response.status(200).json({ incident })
    },
    assign: async (request, response) => {
      const incident = await incidentsService.assign(request.params.id, request.body, request.user)
      response.status(200).json({ incident })
    },
  }
}

module.exports = { createIncidentsController }
